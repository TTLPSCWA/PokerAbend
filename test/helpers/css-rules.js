// Liest die Stylesheets unter public/ als flache Liste von Regeln. Genügt für Architekturprüfungen, ersetzt keinen Browser.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const cssFiles = (dir = 'public') => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'vendor' ? [] : cssFiles(join(dir, e.name))) : e.name.endsWith('.css') ? [join(dir, e.name).replaceAll('\\', '/')] : []));
export const splitSelectors = (text) => text.split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean);

/** Regeln einer Datei: { media, selector, decls: [[Eigenschaft, Wert], …] }. Keyframes und Schriften fehlen, Medienabfragen stehen auch ohne Regel in `queries`. */
export function cssRules(file) {
  const text = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), rules = [], queries = [];
  const read = (from, to, media) => {
    for (let i = from, head = ''; i < to; i++) {
      const c = text[i];
      if (c === '"' || c === "'") { const end = text.indexOf(c, i + 1); head += text.slice(i, end + 1); i = end; continue; }
      if (c === ';') { head = ''; continue; }
      if (c !== '{') { head += c; continue; }
      let end = i + 1; for (let depth = 1; depth; end++) { const d = text[end]; if (d === '"' || d === "'") end = text.indexOf(d, end + 1); else if (d === '{') depth++; else if (d === '}') depth--; }
      const name = head.trim().replace(/\s+/g, ' '); head = '';
      if (/^@(media|supports|layer|container)\b/.test(name)) { queries.push(name); read(i + 1, end - 1, [...media, name]); }
      else if (!name.startsWith('@')) rules.push({ media: media.join(' '), selector: name, decls: declarations(text.slice(i + 1, end - 1)) });
      i = end - 1;
    }
  };
  read(0, text.length, []);
  return { rules, queries };
}
function declarations(body) {
  const out = []; let part = '';
  for (const piece of body.split(';')) { part += (part ? ';' : '') + piece; if ((part.match(/\(/g) || []).length > (part.match(/\)/g) || []).length || (part.match(/"/g) || []).length % 2) continue; const at = part.indexOf(':'); if (at > 0) out.push([part.slice(0, at).trim(), part.slice(at + 1).trim().replace(/\s+/g, ' ')]); part = ''; }
  return out;
}
