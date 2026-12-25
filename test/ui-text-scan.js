// Liest aus dem Quelltext der Seiten, welche verfassten Texte sie zeigen und ob jeder auf Englisch zu haben ist.
// Texte vom Server liest message-scan.js. Was wirklich auf dem Bildschirm steht, prüfen language.spec.js und language-audit.spec.js.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse, ROOT } from './message-scan.js';

// public/assets/3d entsteht erst mit npm run build:3d
const SKIP = /^public\/(?:i18n|vendor\/|audio-worklet|assets\/3d\/)|\.min\.js$|^public\/games\/[^/]+\/assets\//;
const walk = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.js') && !SKIP.test(`${dir}/${e.name}`) ? [`${dir}/${e.name}`] : []));
export const uiFiles = () => [...walk('public'), 'server/admin/admin.js'];

export const normal = (text) => String(text).replace(/\s+/g, ' ').trim();
const LETTERS = /\p{L}{2,}/u;
/** Kennungen, Klassen und Pfade sind kein Text: spiel-des-lebens, /games/hex/art/, .btn-brass, #start. Ein einzelnes kleines Wort ohne Bindestrich
 *  kann beides sein; solche Kennungen nennt der Test. */
const CODE = (text) => /="|^[a-z]+(?:[A-Z][a-z0-9]*)+$|^[a-z]+[.:][\w.:-]+$|^(?:translate|scale|rotate)\w*\(|\[[\w-]+[\]=]|^%?;--|^\/[\w-]+\?/.test(text)
  || !/[A-ZÄÖÜäöüß„“…·!?]/u.test(text) && (/^[#./]|\/|\.[a-z]/.test(text) || text.split(' ').every((w) => /^[a-z0-9_-]+$/.test(w)) && /[a-z0-9]-(?:[a-z0-9]|$)/.test(text));
/** Übersetzt sein Argument selbst (Name → Stelle des Textes) */
const TRANSLATES = new Map([['I18n.t', 0], ['I18n.html', 0], ['t', 0], ['html', 0], ['named', 0], ['uiText', 0], ['serverText', 0], ['toast', 0], ['refusalText', 1], ['errorText', 1], ['toastFailure', 1], ['announce', 0], ['msg', 0], ['word', 0], ['msgHTML', 0]]);
/** Bekommt beide Sprachen: tx('Zug', 'Turn') */
const PAIR = /(?:^|\.)(?:tx|tt|t|T|content|tr|text|local|pair|say|both|bi|L|_)$/;
const nameOf = (unit, call) => unit.code(call.callee ?? call.tag);
const constant = (node) => (node?.type === 'Literal' && typeof node.value === 'string' ? node.value : node?.type === 'TemplateLiteral' ? node.quasis.map((q) => q.value.cooked).join('{}') : null);

/** Text zwischen den Auszeichnungen und in den drei übersetzten Attributen, wie I18n.html ihn sieht */
export function segments(html) {
  const out = [];
  for (const part of html.split(/(<[^>]*>)/g)) {
    if (!part.startsWith('<')) out.push(part);
    else for (const [, , value] of part.matchAll(/(?<![\w-])(aria-label|title|placeholder|alt)="([^"]*)"/g)) out.push(value);
  }
  return out.map((text) => { let i = 0; return normal(text.replace(/\uE000/g, () => `{${i++}}`)); }).filter((text) => LETTERS.test(text.replace(/\{\d+\}|&\w+;/g, '')));
}

/**
 * known(text, datei): Gibt es dort eine englische Fassung? german(text): Sieht der Text deutsch aus?
 * missing: übersetzbare Stellen ohne englische Fassung. bypass: deutscher Text, der ohne Übersetzung ausgegeben wird. data: deutsche Angaben, die erst ihr Verwender übersetzt.
 */
export function scanTexts({ known: anywhere, german, rulesInEnglish = () => false }, changed = {}) {
  const found = { missing: [], bypass: [], data: [] };
  for (const file of [...new Set([...uiFiles(), ...Object.keys(changed)])]) {
    const unit = parse(file, changed[file] ?? readFileSync(join(ROOT, file), 'utf8')), done = new Set(), known = (text) => anywhere(text, file);
    const game = /^public\/games\/([^/]+)\//.exec(file)?.[1], replaced = rulesInEnglish(game);
    // Die deutschen Regeln eines Spiels ersetzt auf Englisch i18n-rules-en.js als Ganzes
    const isRule = (node) => { for (let p = node; replaced && p; p = p.parent) if (p.type === 'Property' && ['rules', 'short'].includes(p.key.name ?? p.key.value)) return true; return false; };
    const note = (list, node, text) => { if (!isRule(node)) found[list].push({ file, line: node.loc.start.line, text }); };
    const cover = (node) => { done.add(node); for (const key of Object.keys(node)) if (key !== 'parent') for (const child of [node[key]].flat()) if (child?.type && !done.has(child)) cover(child); };
    const outcomes = (node) => (node?.type === 'ConditionalExpression' ? [...outcomes(node.consequent), ...outcomes(node.alternate)] : node?.type === 'LogicalExpression' ? [...outcomes(node.left), ...outcomes(node.right)] : node ? [node] : []);
    const need = (node, html) => { for (const text of segments(html)) if (!known(text) && german(text)) note('missing', node, text); };
    const translated = (argument) => { for (const node of outcomes(argument)) { const text = constant(node); if (text !== null && (node.type === 'Literal' || !node.expressions.length)) { need(node, text); done.add(node); node.quasis?.forEach((q) => done.add(q)); } else if (['ObjectExpression', 'MemberExpression', 'ArrayExpression'].includes(node.type)) table(node); } };
    // I18n.t({ easy: 'Leicht' }[level]): Jeder Eintrag der Tabelle wird übersetzt
    const table = (node) => { const at = node.type === 'MemberExpression' ? node.object : node; if (at.type === 'ObjectExpression') at.properties.forEach((p) => p.value && translated(p.value)); if (at.type === 'ArrayExpression') at.elements.forEach((e) => e && translated(e)); };
    for (const node of unit.nodes) {
      if (node.type === 'TaggedTemplateExpression' && /^(?:(?:I18n\.)?html|msg)$/.test(nameOf(unit, node))) { need(node, node.quasi.quasis.map((q) => q.value.cooked).join('\uE000')); node.quasi.quasis.forEach((q) => done.add(q)); }
      if (node.type === 'ImportDeclaration' || node.type === 'ImportExpression' || node.type === 'ExportNamedDeclaration' && node.source) cover(node.source);
      if (node.type === 'NewExpression' && /Error$/.test(unit.code(node.callee))) translated(node.arguments[0]); // zeigt errorText()
      if (node.type !== 'CallExpression') continue;
      const name = nameOf(unit, node);
      const pair = PAIR.test(name) && node.arguments.length >= 2; // t(text) schlägt nach, t(deutsch, englisch) bringt beides mit
      if (TRANSLATES.has(name) && !pair) translated(node.arguments[TRANSLATES.get(name)]);
      if (name === 'ask' || name === 'copyLink') for (const p of node.arguments.flatMap((a) => (a.type === 'ObjectExpression' ? a.properties : []))) if (['title', 'text', 'ok', 'done'].includes(p.key?.name)) translated(p.value);
      if (/^console\.|^document\.(?:querySelector|createElement)|\.(?:closest|matches|querySelector(?:All)?|addEventListener|setProperty|getPropertyValue|classList\.\w+|startsWith|endsWith|includes|indexOf|split|test)$|^\$\$?$/.test(name)) node.arguments.forEach((a) => a.type !== 'ArrowFunctionExpression' && a.type !== 'FunctionExpression' && cover(a));
      if (pair) { cover(node.arguments[0]); cover(node.arguments[1]); }
    }
    for (const node of unit.nodes) {
      if (done.has(node) || node.parent && done.has(node.parent)) continue;
      const raw = node.type === 'Literal' && typeof node.value === 'string' ? node.value : node.type === 'TemplateElement' ? node.value.cooked : null;
      if (!raw || node.parent.type === 'Property' && node.parent.key === node || node.parent.type === 'MemberExpression') continue;
      if (hasTwin(unit, node, german)) continue;
      if (!known(raw)) for (const text of segments(raw)) if (!CODE(text) && german(text)) note(isOutput(node) ? 'bypass' : 'data', node, text); // Einführungen stehen mit <b> als Ganzes im Wörterbuch
    }
  }
  return found;
}
/** Steht die englische Fassung gleich daneben? { de, en }, { name, nameEn }, ['Rot', 'Red'], language === 'en' ? 'Red' : 'Rot' */
function hasTwin(unit, node, german) {
  for (let p = node.parent; p; p = p.parent) if (['IfStatement', 'ConditionalExpression'].includes(p.type) && /\b(?:language|english)\b/.test(unit.code(p.test))) return true;
  for (let at = node, p = node.parent, up = 0; p && up < 4; at = p, p = p.parent, up++) {
    if (p.type === 'ArrayExpression' || p.type === 'CallExpression') { const list = p.elements || p.arguments, next = constant(list[list.indexOf(at) + 1]); return next !== null && LETTERS.test(next) && !german(next); }
    if (p.type === 'Property') { const name = p.key.name ?? p.key.value; return p.parent.properties.some((q) => { const other = q.key?.name ?? q.key?.value; return name === 'de' ? other === 'en' : [`${name}En`, `${name}_en`, `${name}EN`, `en${name}`].includes(other); }); }
    if (!['TemplateLiteral', 'BinaryExpression', 'ConditionalExpression', 'LogicalExpression'].includes(p.type)) return false;
  }
  return false;
}
/** Steht der Text in einer Ausgabe (Vorlage, Verkettung, Zuweisung an ein Element), nicht in einer Tabelle oder Liste? */
function isOutput(node) {
  for (let at = node, p = node.parent; p; at = p, p = p.parent) {
    if (p.type === 'TemplateLiteral' || p.type === 'BinaryExpression' && p.operator === '+') return true;
    if (p.type === 'AssignmentExpression') return /\.(?:textContent|innerHTML|title|placeholder|innerText|ariaLabel)$/.test(p.left.type === 'MemberExpression' ? '.' + (p.left.property.name || '') : '');
    if (p.type === 'CallExpression') return p.callee.property?.name === 'setAttribute' || p.callee.property?.name === 'insertAdjacentHTML';
    if (!['ConditionalExpression', 'LogicalExpression', 'Property', 'ObjectExpression', 'ArrayExpression', 'ReturnStatement', 'ArrowFunctionExpression', 'MemberExpression'].includes(p.type)) return false;
    if (p.type === 'MemberExpression' && p.object !== at) return false;
  }
  return false;
}
