import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { inspectLocalGlb } from '../graphics/3d/glb.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = 'public/assets/3d/manifest.json';
const assetPath = /^\/(?:assets\/3d\/|games\/poker\/art\/)(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(webp|png|glb|env)$/;
const licenses = new Set(['LicenseRef-SpieleAbend-Own', 'CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0']);
const games = new Set(['poker', 'kniffel']);
const category = new Set(['materials', 'cards', 'chips', 'dice', 'tables']);
const quality = new Set(['low', 'medium', 'high', 'shared']);

function webpSize(data) {
  if (data.length < 30 || data.toString('ascii', 0, 4) !== 'RIFF' ||
      data.readUInt32LE(4) + 8 !== data.length || data.toString('ascii', 8, 12) !== 'WEBP') return null;
  switch (data.toString('ascii', 12, 16)) {
    case 'VP8X': return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
    case 'VP8L': {
      if (data[20] !== 0x2f) return null;
      const bits = data.readUInt32LE(21);
      return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
    }
    case 'VP8 ':
      return data[23] === 0x9d && data[24] === 1 && data[25] === 0x2a
        ? [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff] : null;
    default: return null;
  }
}

function imageSize(format, data) {
  if (format === 'webp') return webpSize(data);
  if (data.length >= 24 && data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
      data.readUInt32BE(8) === 13 && data.toString('ascii', 12, 16) === 'IHDR') {
    return [data.readUInt32BE(16), data.readUInt32BE(20)];
  }
  return null;
}

function jpegSize(data) {
  if (data.readUInt16BE(0) !== 0xffd8) return null;
  for (let offset = 2; offset + 8 < data.length;) {
    if (data[offset++] !== 0xff) return null;
    const marker = data[offset++];
    if (marker === 0xff) { offset--; continue; }
    if ([0xc0,0xc1,0xc2,0xc3].includes(marker)) return [data.readUInt16BE(offset+5),data.readUInt16BE(offset+3)];
    if (marker === 0xda || marker === 0xd9) return null;
    const length = data.readUInt16BE(offset);
    if (length < 2) return null;
    offset += length;
  }
  return null;
}

export function modelStatistics(data) {
  const document=inspectLocalGlb(data);
  const offset=28+data.readUInt32LE(12);
  const triangles=(document.meshes||[]).flatMap(mesh=>mesh.primitives).reduce((sum,part)=>{
    const count=document.accessors?.[part.indices ?? part.attributes?.POSITION]?.count;
    if ((part.mode ?? 4)!==4 || !Number.isInteger(count) || count<3 || count%3) throw Error('invalid triangle mesh');
    return sum+count/3;
  },0);
  const texturePixels=(document.images||[]).reduce((sum,image)=>{
    const area=document.bufferViews?.[image.bufferView];
    if (!area || area.byteLength<12) throw Error('invalid embedded image view');
    const start=offset+(area.byteOffset??0);
    const bytes=data.subarray(start,start+area.byteLength);
    const size=image.mimeType==='image/jpeg'?jpegSize(bytes):imageSize('png',bytes);
    if (!size || size.some(n=>n<1||n>1024)) throw Error('invalid embedded image size');
    return sum+size[0]*size[1];
  },0);
  return {triangles,materials:document.materials?.length??0,texturePixels};
}

function environmentWidth(data) {
  if (!data.subarray(0,8).equals(Buffer.from('86168796f6d69636','hex'))) return 0;
  const end=data.indexOf(0,8);
  if (end<=8) return 0;
  const info=JSON.parse(data.toString('utf8',8,end));
  if (![1,2].includes(info.version)||!Array.isArray(info.specular?.mipmaps)) return 0;
  if (!info.specular.mipmaps.every(mip=>Number.isSafeInteger(mip.position) && Number.isSafeInteger(mip.length) &&
      mip.position>=0 && mip.length>0 && end+1+mip.position+mip.length<=data.length)) return 0;
  return info.width;
}

export function verify3dAssets({ repo = root, manifest = JSON.parse(readFileSync(join(repo, manifestPath), 'utf8')) } = {}) {
  if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.assets) || !manifest.assets.length) {
    throw new Error('3D asset manifest must contain assets with schema version 1');
  }
  const publicDir = realpathSync(join(repo, 'public'));
  const ids = new Set();
  for (const asset of manifest.assets) {
    const fail = reason => { throw new Error('3D asset ' + String(asset?.id ?? '(missing ID)') + ': ' + reason); };
    if (typeof asset?.id !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(asset.id) || ids.has(asset.id)) fail('invalid or duplicate ID');
    ids.add(asset.id);
    if (asset.licenseStatus !== 'approved' || !licenses.has(asset.license) ||
        typeof asset.author !== 'string' || !asset.author.trim() || typeof asset.sourceVersion !== 'string' || !asset.sourceVersion.trim() ||
        typeof asset.verifiedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(asset.verifiedAt)) fail('invalid or unapproved license');
    if (typeof asset.requiresAttribution !== 'boolean' || typeof asset.attributionText !== 'string' ||
        (asset.license.startsWith('CC-BY-') && !asset.requiresAttribution) ||
        (asset.requiresAttribution && !asset.attributionText.trim())) fail('missing attribution');
    let source;
    try { source = new URL(asset.sourceUrl); } catch { fail('missing source URL'); }
    if (source.protocol !== 'https:' || source.username || source.password || /(?:^|\.)(?:invalid|localhost)$/.test(source.hostname) ||
        typeof asset.licenseEvidence !== 'string' || !/^docs\/design\/[A-Z0-9_]+\.md$/.test(asset.licenseEvidence) ||
        !readFileSync(join(repo, asset.licenseEvidence)).length) fail('invalid provenance');
    if (!category.has(asset.category) || !quality.has(asset.quality) ||
        !Array.isArray(asset.gameScope) || !asset.gameScope.length || new Set(asset.gameScope).size !== asset.gameScope.length ||
        !asset.gameScope.every(id => games.has(id))) fail('invalid game scope or category');
    if (asset.kind === 'procedural') {
      const generator = asset.generator;
      if (asset.format !== 'generator' || asset.uri !== undefined || asset.mimeType !== undefined ||
          asset.license !== 'LicenseRef-SpieleAbend-Own' || generator?.path !== 'graphics/3d/geometry.js' ||
          !['buildDie','buildPokerChip','buildPokerTable','buildWoodTexture'].includes(generator.entry) ||
          !Number.isSafeInteger(asset.triangles) || asset.triangles < 0 || asset.triangles > 4000 ||
          !Number.isSafeInteger(asset.materials) || asset.materials < 0 || asset.materials > 8 ||
          !Number.isSafeInteger(asset.texturePixels) || asset.texturePixels < 0 || asset.texturePixels > 512 * 512) fail('invalid procedural asset');
      const source = Buffer.from(readFileSync(join(repo,generator.path),'utf8').replace(/\r\n/g,'\n'));
      if (source.length !== asset.bytes || !source.toString('utf8').includes('export function ' + generator.entry + '(') ||
          createHash('sha256').update(source).digest('hex') !== asset.sha256) fail('generator fingerprint mismatch');
      continue;
    }
    const extension = typeof asset.uri === 'string' && asset.uri.match(assetPath)?.[1];
    const kind={glb:'model',env:'environment'}[extension]||'texture';
    const mime={glb:'model/gltf-binary',env:'application/octet-stream'}[extension]||'image/'+extension;
    if (!extension || asset.kind!==kind || extension!==asset.format || asset.mimeType!==mime) fail('invalid local URI or MIME type');
    if (asset.license!=='LicenseRef-SpieleAbend-Own' && (!/^https:\/\//.test(asset.licenseUrl||'') ||
        !/^https:\/\//.test(asset.downloadUrl||'') || !/^[0-9a-f]{64}$/.test(asset.sourceSha256||'') ||
        !asset.changes || !Array.isArray(asset.channels))) fail('missing external provenance');
    const file = realpathSync(join(publicDir, asset.uri.slice(1)));
    const rel = relative(publicDir, file);
    if (!rel || rel.startsWith('..') || isAbsolute(rel)) fail('file resolves outside public');
    const data = readFileSync(file);
    const limit=kind==='model'?768*1024:256*1024;
    if (data.length < 1 || data.length > limit || data.length !== asset.bytes) fail('invalid byte size');
    if (createHash('sha256').update(data).digest('hex') !== asset.sha256) fail('SHA-256 mismatch');
    if (kind==='model') {
      const stats=modelStatistics(data);
      if (stats.triangles<1 || stats.triangles>10000 || stats.materials>12 ||
          Object.keys(stats).some(key=>stats[key]!==asset[key])) fail('invalid model statistics');
      continue;
    }
    if (kind==='environment') {
      const width=environmentWidth(data);
      if (![32,64,128,256].includes(width)||width*width*6!==asset.texturePixels||
          asset.triangles!==0||asset.materials!==0) fail('invalid environment dimensions');
      continue;
    }
    const size = imageSize(extension, data);
    if (!size || size.some(n => n < 1 || n > 1024) || size[0] * size[1] !== asset.texturePixels ||
        asset.triangles !== 0 || asset.materials !== 0) fail('invalid texture data or dimensions');
  }
  return ids.size;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('3D assets verified: ' + verify3dAssets());
}
