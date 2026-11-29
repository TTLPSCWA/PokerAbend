const modelPath = /^\/assets\/3d\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.glb$/;
const supportedExtensions = new Set([
  'KHR_materials_clearcoat', 'KHR_materials_emissive_strength', 'KHR_materials_ior',
  'KHR_materials_sheen', 'KHR_materials_specular', 'KHR_materials_unlit',
  'KHR_mesh_quantization', 'KHR_texture_transform',
]);

// GLB files in this application carry their whole model and all images inline.
export function inspectLocalGlb(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 28) throw new Error('GLB is incomplete');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== view.byteLength) throw new Error('Invalid GLB header');
  const jsonLength = view.getUint32(12, true);
  const binaryHeader = 20 + jsonLength;
  if (!jsonLength || jsonLength % 4 || view.getUint32(16, true) !== 0x4e4f534a ||
      binaryHeader + 8 > view.byteLength) throw new Error('Invalid GLB JSON chunk');
  const binaryLength = view.getUint32(binaryHeader, true);
  if (!binaryLength || binaryLength % 4 || view.getUint32(binaryHeader + 4, true) !== 0x004e4942 ||
      binaryHeader + 8 + binaryLength !== view.byteLength) throw new Error('Invalid GLB binary chunk');

  const document = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(20, binaryHeader)));
  const buffer = document.buffers?.[0];
  if (document.asset?.version !== '2.0' || document.buffers?.length !== 1 || !buffer ||
      'uri' in buffer || !Number.isSafeInteger(buffer.byteLength) ||
      buffer.byteLength < binaryLength - 3 || buffer.byteLength > binaryLength) {
    throw new Error('GLB must use one embedded binary buffer');
  }
  if ((document.images ?? []).some(image => !image || 'uri' in image ||
      !Number.isInteger(image.bufferView) || !['image/png', 'image/jpeg'].includes(image.mimeType))) {
    throw new Error('GLB images must be embedded PNG or JPEG');
  }
  if ([...(document.extensionsUsed ?? []), ...(document.extensionsRequired ?? [])]
    .some(name => !supportedExtensions.has(name))) throw new Error('Unsupported GLB extension');
  if (document.cameras?.length) throw new Error('GLB scene props must not provide a camera');
  return document;
}

export function enableLocalImageBitmaps(engine) {
  // Embedded images are decoded from Blobs without using blob: image URLs.
  if (typeof globalThis.createImageBitmap !== 'function') throw new Error('ImageBitmap unavailable');
  engine._features.forceBitmapOverHTMLImageElement = true;
}

export async function loadLocalGlb(uri, scene, {signal, maxBytes = 4 * 1024 * 1024} = {}) {
  if (typeof uri !== 'string' || !modelPath.test(uri)) throw new Error('GLB URL outside the local asset catalogue');
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 28) throw new Error('Invalid GLB size limit');
  signal?.throwIfAborted();
  const response = await fetch(uri, {signal, mode: 'same-origin', redirect: 'error'});
  if (!response.ok || Number(response.headers.get('content-length')) > maxBytes) {
    throw new Error('GLB response unavailable or too large');
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > maxBytes) throw new Error('GLB exceeds size limit');
  const model = inspectLocalGlb(bytes);
  const [{LoadAssetContainerAsync}] = await Promise.all([
    import('@babylonjs/core/Loading/sceneLoader.js'),
    import('./gltf-plugin.js'),
  ]);
  signal?.throwIfAborted();
  if (scene.isDisposed) throw new Error('GLB scene is disposed');
  if (model.images?.length) enableLocalImageBitmaps(scene.getEngine());
  const container = await LoadAssetContainerAsync(bytes, scene, {pluginExtension: '.glb'});
  if (signal?.aborted || scene.isDisposed) {
    container.dispose();
    signal?.throwIfAborted();
    throw new Error('GLB scene is disposed');
  }
  return container;
}
