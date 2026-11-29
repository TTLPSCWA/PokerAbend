import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { inspectLocalGlb, loadLocalGlb } from '../graphics/3d/glb.js';

function triangleGlb(change = () => {}) {
  const model = {
    asset: {version: '2.0'},
    scene: 0,
    scenes: [{nodes: [0]}],
    nodes: [{name: 'test triangle', mesh: 0}],
    meshes: [{name: 'test triangle', primitives: [{attributes: {POSITION: 0}, indices: 1}]}],
    buffers: [{byteLength: 42}],
    bufferViews: [{buffer: 0, byteOffset: 0, byteLength: 36}, {buffer: 0, byteOffset: 36, byteLength: 6}],
    accessors: [
      {bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0]},
      {bufferView: 1, componentType: 5123, count: 3, type: 'SCALAR'},
    ],
  };
  change(model);
  const json = Buffer.from(JSON.stringify(model));
  const padded = Math.ceil(json.length / 4) * 4;
  const bytes = Buffer.alloc(20 + padded + 8 + 44);
  bytes.write('glTF', 0);
  bytes.writeUInt32LE(2, 4);
  bytes.writeUInt32LE(bytes.length, 8);
  bytes.writeUInt32LE(padded, 12);
  bytes.write('JSON', 16);
  bytes.fill(0x20, 20, 20 + padded);
  json.copy(bytes, 20);
  bytes.writeUInt32LE(44, 20 + padded);
  bytes.write('BIN', 24 + padded);
  const positions = [0,0,0, 1,0,0, 0,1,0];
  positions.forEach((value, index) => bytes.writeFloatLE(value, 28 + padded + index * 4));
  [0,1,2].forEach((value, index) => bytes.writeUInt16LE(value, 64 + padded + index * 2));
  return bytes;
}

test('the local GLB loader imports a real unattached mesh and releases it with its container', async t => {
  const uri = '/assets/3d/test-triangle.glb';
  const bytes = triangleGlb();
  const engine = new NullEngine();
  const scene = new Scene(engine);
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, uri);
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.redirect, 'error');
    return new Response(bytes);
  });
  try {
    const container = await loadLocalGlb(uri, scene);
    assert.equal(scene.meshes.length, 0);
    assert.equal(container.meshes.find(mesh => mesh.name === 'test triangle').getTotalVertices(), 3);
    container.addAllToScene();
    assert.equal(scene.meshes.some(mesh => mesh.name === 'test triangle'), true);
    container.dispose();
    assert.equal(scene.meshes.length, 0);
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

test('GLB inspection rejects incomplete files, wider-scene data and external model resources', () => {
  const bytes = triangleGlb();
  assert.equal(inspectLocalGlb(bytes).asset.version, '2.0');
  assert.throws(() => inspectLocalGlb(bytes.subarray(0, -1)), /header/);
  assert.throws(() => inspectLocalGlb(triangleGlb(glb => { glb.buffers[0].uri = 'model.bin'; })), /embedded binary/);
  assert.throws(() => inspectLocalGlb(triangleGlb(glb => { glb.images = [{uri: 'texture.png'}]; })), /embedded PNG/);
  assert.throws(() => inspectLocalGlb(triangleGlb(glb => { glb.extensionsRequired = ['KHR_draco_mesh_compression']; })), /extension/);
  assert.throws(() => inspectLocalGlb(triangleGlb(glb => { glb.cameras = [{}]; })), /camera/);
});

test('GLB loading rejects outside paths, aborted requests and over-budget responses', async t => {
  const bytes = triangleGlb();
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(bytes));
  const uri = '/assets/3d/test-triangle.glb';
  await assert.rejects(loadLocalGlb('//elsewhere.test/model.glb', null), /outside/);
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(loadLocalGlb(uri, null, {signal: abort.signal}), {name: 'AbortError'});
  assert.equal(fetch.mock.callCount(), 0);
  await assert.rejects(loadLocalGlb(uri, null, {maxBytes: bytes.length - 1}), /size limit/);
});
