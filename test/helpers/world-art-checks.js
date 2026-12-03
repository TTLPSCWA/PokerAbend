import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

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

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (rgb) => { const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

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
