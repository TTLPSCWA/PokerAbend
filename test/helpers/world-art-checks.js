import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
export { contrast, hex } from './contrast.js';

export function checkArtwork(dir, files, maxFileBytes = Infinity) {
  let total = 0;
  for (const file of files) {
    const path = join(dir, file);
    const size = statSync(path).size;
    assert.ok(size < maxFileBytes, `${file}: ${size} bytes`);
    total += size;
    if (!file.endsWith('.svg')) continue;
    const svg = readFileSync(path, 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, file);
    assert.doesNotMatch(svg, /<script|on[a-z]+=|href=|https?:\/\/(?!www\.w3\.org)/, file);
  }
  return total;
}


export function colors(value) {
  const values = value?.match(/#[0-9a-f]{6}\b/gi);
  assert.ok(values?.length, `Missing hex color in contrast input: ${value}`);
  return values;
}

export const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
export function selectors(css, { ignoreFontFace = false } = {}) {
  const text = strip(css);
  const rules = ignoreFontFace ? text.replace(/@font-face\s*{[^}]*}/g, '') : text;
  return rules.split('}').map((rule) => rule.split('{')[0].trim()).filter(Boolean);
}

export function variables(css, names) {
  const pattern = new RegExp(`--(${names.source}):\\s*([^;]+);`, 'g');
  return Object.fromEntries([...css.matchAll(pattern)].map(([, name, value]) => [name, value.trim()]));
}
