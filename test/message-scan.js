// Liest aus dem Quelltext, welche Meldungen der Server an die Tische schickt: Vorlagen, übersetzbare Wörter und feste Sätze.
// Eine neue Meldung taucht hier von selbst auf; messages.test.js verlangt für jede eine englische Fassung.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { Linter } from 'eslint';

export const ROOT = resolve(import.meta.dirname, '..');
const parser = new Linter();
const NO_SOURCE = /\.(?:test|spec)\.js$|cases\.js$|playwright\.config\.js$|^games\/(?:.+\/bot|bots|.+\/build-catalog)\.js$/; // Bots der Spiele rufen nur Züge auf
const walk = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? (/^(?:fixtures|admin|idle)$/.test(e.name) ? [] : walk(`${dir}/${e.name}`)) : e.name.endsWith('.js') && !NO_SOURCE.test(`${dir}/${e.name}`) ? [`${dir}/${e.name}`] : []));
/** Server, Spielräume und die Solo-Logik, die Browser und Server gemeinsam nutzen */
export const messageFiles = () => [...['server', 'games'].flatMap(walk), ...readdirSync(join(ROOT, 'public/games')).map((id) => `public/games/${id}/logic.js`).filter((file) => existsSync(join(ROOT, file)))];

// Hier wird ein Text zur Meldung bzw. zum übersetzbaren Wort. Was einen Text nur weiterreicht (say, act, finishRound …), findet der Scan selbst.
// Error, refusal() und refused(status, …) sind der Grund einer abgelehnten Aktion oder Anfrage. „1:fixed“: der zweite Parameter ist die Meldung.
const SINKS = { spoken: '0:fixed', refusal: '0:fixed', refused: '1:fixed', word: '0:words', Error: '0:fixed' };
const isCall = (node) => node.callee?.name === 'Error' || node.type === 'CallExpression';
const TEXT_MAKERS = new Set(['msg', 'word', 'number', 'joined', 'pair', 'filled']);
const LETTER = /\p{L}/u;

export function parse(file, text) {
  const [fatal] = parser.verify(text, { languageOptions: { sourceType: 'module', ecmaVersion: 'latest' } }).filter((m) => m.fatal);
  if (fatal) throw new Error(`${file}: ${fatal.message}`);
  const { ast, visitorKeys, scopeManager } = parser.getSourceCode(), nodes = [];
  (function visit(node, parent) {
    node.parent = parent; nodes.push(node);
    for (const key of visitorKeys[node.type] || []) for (const child of [node[key]].flat()) if (child?.type) visit(child, node);
  })(ast, null);
  return { file, nodes, scopes: scopeManager, code: (node) => text.slice(...node.range) };
}
const isFunction = (node) => /Function/.test(node?.type || '');
const calledName = (call) => (call.callee.type === 'MemberExpression' ? call.callee.property.name : call.callee.name);
/** Name, unter dem eine Funktion aufgerufen wird: Methode, Funktionsdeklaration, const f = (…) => … */
const nameOf = (fn) => fn.id?.name ?? (['MethodDefinition', 'Property'].includes(fn.parent.type) ? fn.parent.key.name : fn.parent.type === 'VariableDeclarator' ? fn.parent.id.name : null);
const functionOf = (node) => { let at = node.parent; while (at && !isFunction(at)) at = at.parent; return at; };
const keyOf = (property) => (property.computed ? null : property.key?.name ?? String(property.key?.value));
/** a ? b : c, a || b: jeder mögliche Ausgang */
export const outcomes = (node) => (node.type === 'ConditionalExpression' ? [...outcomes(node.consequent), ...outcomes(node.alternate)]
  : node.type === 'LogicalExpression' ? [...(node.operator === '&&' ? [] : outcomes(node.left)), ...outcomes(node.right)]
    : node.type === 'AssignmentPattern' ? outcomes(node.right) : [node]);
/** Kurzname einer Textquelle: judge(this.dice[id]).name → judge().name */
const sourceOf = (unit, node) => (node.type === 'ChainExpression' ? sourceOf(unit, node.expression)
  : node.type === 'CallExpression' ? `${sourceOf(unit, node.callee)}()`
    : node.type !== 'MemberExpression' ? unit.code(node) : sourceOf(unit, node.object) + (node.computed ? `[${unit.code(node.property)}]` : `.${node.property.name}`));
const template = ({ quasis }) => quasis.map((q) => q.value.cooked).reduce((text, part, i) => `${text}{${i - 1}}${part}`);

const parsed = new Map(); // Datei → gelesener Quelltext, für alle Durchgänge desselben Tests

/** changed: { Pfad: Inhalt } ersetzt Dateien, damit der Test einen Fehler einbauen kann. */
export function scanMessages(changed = {}) {
  const edited = new Map(Object.entries(changed).map(([file, text]) => [file, parse(file, text)]));
  const unitOf = (file) => { if (edited.has(file)) return edited.get(file); if (!parsed.has(file)) parsed.set(file, parse(file, readFileSync(join(ROOT, file), 'utf8'))); return parsed.get(file); };
  const files = messageFiles().map(unitOf), found = { templates: [], words: [], fixed: [], open: [], raw: [] };
  const note = (list, unit, node, more) => found[list].push({ file: unit.file, line: node.loc.start.line, code: unit.code(node), ...more });
  const shared = (file) => file.startsWith('server/') || /^games\/[^/]+\.js$/.test(file);

  // Interne Quellenschlüssel verwenden auf jeder Plattform dieselben Repository-Pfade.
  const importedFile = (unit, source) => relative(ROOT, resolve(ROOT, dirname(unit.file), source)).split(sep).join('/');
  const imports = (unit, name, from) => unit.nodes.some((n) => n.type === 'ImportDeclaration' && n.source.value.startsWith('.') && importedFile(unit, n.source.value) === from && n.specifiers.some((s) => s.local.name === name));
  function variableOf(unit, id) {
    for (let node = id; node; node = node.parent) {
      const scope = unit.scopes.acquire(node, true) || unit.scopes.acquire(node);
      for (let at = scope; at; at = at.upper) if (at.set.has(id.name)) return at.set.get(id.name);
    }
    return null;
  }
  /** Werte, die ein Name haben kann, auch über import hinweg: [Datei, Ausdruck] */
  function valuesOf(unit, id) {
    const variable = variableOf(unit, id), def = variable?.defs[0];
    if (def?.type === 'ImportBinding' && def.node.type === 'ImportSpecifier' && def.parent.source.value.startsWith('.')) {
      const home = unitOf(importedFile(unit, def.parent.source.value));
      const there = home.scopes.globalScope.childScopes[0].set.get(def.node.imported.name);
      return (there?.references || []).filter((r) => r.writeExpr && !r.partial).map((r) => [home, r.writeExpr]);
    }
    return (variable?.references || []).filter((r) => r.writeExpr && !r.partial).map((r) => [unit, r.writeExpr]);
  }
  /** Einträge einer festen Tabelle: NAMEN[x], BERUFE.find(…).name, { ja: 'Ja' }[antwort] */
  function entries(unit, node, depth = 0) {
    if (depth > 8) return [];
    const inner = (part) => entries(unit, part, depth + 1);
    if (['ObjectExpression', 'ArrayExpression', 'Literal', 'TemplateLiteral'].includes(node.type)) return [[unit, node]];
    if (node.type === 'Identifier') return valuesOf(unit, node).flatMap(([home, value]) => entries(home, value, depth + 1));
    if (node.type === 'LogicalExpression' || node.type === 'ConditionalExpression') return outcomes(node).flatMap(inner);
    if (node.type === 'CallExpression') {
      if (calledName(node) === 'freeze') return inner(node.arguments[0]);
      return calledName(node) === 'find' ? inner(node.callee.object).flatMap(([home, list]) => (list.elements || []).map((one) => [home, one])) : [];
    }
    if (node.type !== 'MemberExpression') return [];
    return inner(node.object).flatMap(([home, table]) => {
      if (table.type === 'ArrayExpression') return node.computed ? table.elements.map((one) => [home, one]) : [];
      if (table.type !== 'ObjectExpression') return [];
      return table.properties.filter((p) => node.computed || keyOf(p) === node.property.name).map((p) => [home, p.value]);
    });
  }

  // ---------- Funktionen, die einen Parameter als Meldung weiterreichen: finish(winners, text), dropOut(p, message) … ----------
  // Datei → Funktion → Set aus „Stelle:Art“, zum Beispiel finishRound → 1:fixed
  const sinks = new Map(files.map((f) => [f.file, new Map(Object.entries(SINKS).map(([name, entry]) => [name, new Set([entry])]))]));
  const ownMethods = new Map(files.map((f) => [f.file, new Set(f.nodes.filter((n) => n.type === 'MethodDefinition').map((n) => n.key.name))]));
  // Gleichnamige Methoden anderer Objekte (tickets.remove) sind keine Meldungen, ebenso wenig Aufrufe mit einem Datenobjekt (act(id, { type })).
  const sinkAt = (unit, call) => {
    const { object, type } = call.callee;
    if (type !== 'Identifier' && SINKS[calledName(call)]) return [];
    const room = type === 'Identifier' || ['ThisExpression', 'Super'].includes(object?.type) || /^(?:room|next|r)$/.test(object?.name);
    const own = sinks.get(unit.file), name = calledName(call);
    return [...(room && ((object?.type === 'Super' && own.get(`super.${name}`)) || own.get(name))) || []].map((entry) => entry.split(':')).filter(([at]) => call.arguments[at] && call.arguments[at].type !== 'ObjectExpression');
  };
  const paramOf = (unit, id) => {
    const def = variableOf(unit, id)?.defs[0];
    const at = def?.type === 'Parameter' ? def.node.params.findIndex((p) => (p.type === 'AssignmentPattern' ? p.left : p) === def.name) : -1;
    return at < 0 ? null : { fn: def.node, at };
  };
  /** Parameter, die in einem Ausdruck stecken, auch über eine Zwischenvariable: const text = reason || … */
  const paramsIn = (unit, node, seen = new Set()) => outcomes(node).flatMap((part) => {
    if (part.type !== 'Identifier' || seen.has(part.name)) return [];
    const param = paramOf(unit, part);
    if (param) return [param];
    seen.add(part.name);
    return valuesOf(unit, part).flatMap(([home, value]) => (home === unit ? paramsIn(unit, value, seen) : []));
  });
  for (let again = true; again;) {
    again = false;
    for (const unit of files) for (const call of unit.nodes) if (isCall(call)) for (const [at, kind] of sinkAt(unit, call)) for (const param of paramsIn(unit, call.arguments[at])) {
      const name = nameOf(param.fn);
      if (!name) continue;
      // Eine Methode rufen alle Räume auf, eine einfache Funktion nur ihre eigene Datei und wer sie importiert
      const reach = param.fn.parent.type !== 'MethodDefinition' ? files.filter((f) => f === unit || imports(f, name, unit.file)) : shared(unit.file) ? files.filter((f) => f.file.startsWith('games/') || unit.file.startsWith('server/')) : [unit];
      for (const target of reach) {
        // Ersetzt ein Spiel die Methode, gilt für sie nur, was das Spiel selbst mit dem Parameter macht
        const key = target !== unit && ownMethods.get(target.file).has(name) ? `super.${name}` : name;
        const own = sinks.get(target.file), known = own.get(key) || new Set(), entry = `${param.at}:${kind}`;
        if (!known.has(entry)) { own.set(key, known.add(entry)); again = true; }
      }
    }
  }

  // ---------- Welche Texte ein Ausdruck liefern kann ----------
  function texts(unit, node, use, seen = new Set()) {
    if (seen.has(node)) return;
    seen.add(node);
    for (const part of outcomes(node)) {
      if (part.type === 'Literal') { if (typeof part.value === 'string') use.text(unit, part, part.value); }
      else if (part.type === 'TemplateLiteral' && !part.expressions.length) use.text(unit, part, part.quasis[0].value.cooked);
      else if (part.type === 'TemplateLiteral' || part.type === 'BinaryExpression') use.glued(unit, part);
      else if (part.type === 'TaggedTemplateExpression' && part.tag.name === 'msg') continue;
      else if (part.type === 'CallExpression' && TEXT_MAKERS.has(part.callee.name)) continue;
      else if (part.type === 'Identifier') {
        if (part.name === 'undefined') continue;
        const param = paramOf(unit, part), values = valuesOf(unit, part);
        for (const [home, value] of values) texts(home, value, use, seen);
        if (param ? !(use.param && nameOf(param.fn)) : !values.length) use.open(unit, part);
      } else if (part.type === 'CallExpression' && ['ThisExpression', 'Super'].includes(part.callee.object?.type)) methodTexts(unit, part, use, seen);
      else if (part.type === 'CallExpression' && functionTexts(unit, part, use, seen)) continue;
      else {
        const list = part.type === 'MemberExpression' ? entries(unit, part) : [];
        if (!list.length) use.open(unit, part);
        for (const [home, value] of list) if (value) texts(home, value, use, seen);
      }
    }
  }
  /** Eigene oder importierte Funktion, die einen Text zurückgibt: patchProblem(…). Ohne auffindbare Rückgabe bleibt die Stelle offen. */
  function functionTexts(unit, call, use, seen) {
    if (call.callee.type !== 'Identifier') return false;
    const def = variableOf(unit, call.callee)?.defs[0];
    let home = unit, fn = def?.type === 'FunctionName' ? def.node : def?.type === 'Variable' ? def.node.init : null;
    if (def?.type === 'ImportBinding' && def.parent.source.value.startsWith('.')) {
      home = unitOf(importedFile(unit, def.parent.source.value));
      const there = home.scopes.globalScope.childScopes[0].set.get(def.node.imported?.name)?.defs[0];
      fn = there?.type === 'FunctionName' ? there.node : there?.node.init;
    }
    if (!isFunction(fn) || fn.body.type !== 'BlockStatement') return false; // einzeilige Umrechner wie cardName(c) stehen in SOURCES
    const returned = home.nodes.filter((n) => n.type === 'ReturnStatement' && n.argument && functionOf(n) === fn);
    // Nur wer ausschließlich feste Sätze und msg`…` zurückgibt, ist damit gelesen
    if (!returned.length || !returned.every((n) => outcomes(n.argument).every((part) => part.type === 'Literal' || part.type === 'TaggedTemplateExpression' && part.tag.name === 'msg'))) return false;
    for (const { argument } of returned) texts(home, argument, use, seen);
    return true;
  }
  // this.winText(…): Unterklassen dürfen die Methode ersetzen, deshalb zählt jede Methode dieses Namens
  function methodTexts(unit, call, use, seen) {
    const isIt = (n) => isFunction(n) && n.parent.type === 'MethodDefinition' && nameOf(n) === calledName(call);
    const returned = files.flatMap((home) => home.nodes.filter((n) => n.type === 'ReturnStatement' && n.argument && isIt(functionOf(n))).map((n) => [home, n.argument]));
    if (!returned.length) use.open(unit, call);
    const open = () => use.open(unit, call);
    for (const [home, value] of returned) texts(home, value, { ...use, param: false, open, glued: use.glued === use.open ? open : use.glued }, seen);
  }

  for (const unit of files) for (const node of unit.nodes) {
    // Absage ohne Ausnahme: cb({ ok: false, error: 'Grund' }), res.status(404).json({ error: 'Grund' }), return { ok: false, error: 'Grund' }
    if (node.type === 'Property' && keyOf(node) === 'error' && unit.file.startsWith('server/')) for (const part of outcomes(node.value)) {
      if (part.type === 'Literal' && typeof part.value === 'string') note('fixed', unit, part, { text: part.value });
      if (part.type === 'TemplateLiteral' || part.type === 'BinaryExpression') note('raw', unit, part, { why: 'Meldung mit eingesetzten Werten ohne msg' });
    }
    // { text: 'Satz' } in einer Ansicht geht an spoken() vorbei (außer der englische Satz steht gleich daneben)
    if (node.type === 'Property' && !node.computed && keyOf(node) === 'text' && unit.file.startsWith('games/') && !node.parent.properties.some((p) => p.type === 'Property' && keyOf(p) === 'textEn')) {
      const german = (part) => (part.type === 'Literal' ? typeof part.value === 'string' && LETTER.test(part.value) : part.type === 'TemplateLiteral' && part.quasis.some((q) => LETTER.test(q.value.cooked)));
      for (const part of outcomes(node.value).filter(german)) note('raw', unit, part, { why: 'Text ohne spoken()' });
    }
    if (node.type === 'TaggedTemplateExpression' && node.tag.name === 'msg') {
      note('templates', unit, node, { text: template(node.quasi) });
      // Ein Wort in einer Lücke muss als solches markiert sein, sonst bliebe es im englischen Satz deutsch.
      for (const part of node.quasi.expressions.flatMap(outcomes)) {
        if (part.type === 'Literal' && typeof part.value === 'string' && LETTER.test(part.value)) note('raw', unit, part, { why: 'Wort ohne word()' });
        if (part.type === 'TemplateLiteral' && part.quasis.some((q) => LETTER.test(q.value.cooked))) note('raw', unit, part, { why: 'Text ohne msg' });
      }
    }
    if (!isCall(node)) continue;
    const open = (where, at) => note('open', where, at, { by: calledName(node), source: sourceOf(where, at) });
    if (node.callee.name === 'filled') open(unit, node.arguments[0]); // Vorlage steht erst zur Laufzeit fest
    for (const [at, kind] of sinkAt(unit, node)) texts(unit, node.arguments[at], {
      param: true, open, text: (where, part, text) => note(kind, where, part, { text }),
      glued: kind === 'words' ? open : (where, part) => note('raw', where, part, { why: 'Meldung mit eingesetzten Werten ohne msg' }),
    });
  }
  return { ...found, sinks };
}
