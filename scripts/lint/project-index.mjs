// Was die Dateien der Webseite einander bereitstellen: gemeinsame Namen, Optionen der Baukästen, Mitglieder gemeinsamer Objekte, Exporte der Module.
// Alles wird aus dem Quelltext gelesen. Verschwindet ein Name, fehlt er hier sofort, und die Prüfung meldet jede Stelle, die ihn noch braucht.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Linter } from 'eslint';

export const ROOT = resolve(import.meta.dirname, '../..');
const parser = new Linter();

/** Ruft fn(node) für jeden Knoten auf. */
function eachNode({ node, keys }, fn) {
  fn(node);
  for (const key of keys[node.type] || []) {
    const child = node[key];
    if (Array.isArray(child)) { for (const one of child) if (one) eachNode({ node: one, keys }, fn); } else if (child?.type) eachNode({ node: child, keys }, fn);
  }
}
const nameOf = (property) => (property.computed ? null : property.key.name ?? String(property.key.value));

/** changed: { Pfad: Inhalt } ersetzt Dateien, damit Tests einen Fehler einbauen können, ohne eine Datei zu ändern. */
export function projectIndex(changed = {}) {
  const read = (file) => changed[file] ?? readFileSync(join(ROOT, file), 'utf8');
  const parsed = new Map();
  function parse(file, sourceType) {
    if (!parsed.has(file)) {
      const [fatal] = parser.verify(read(file), { languageOptions: { sourceType, ecmaVersion: 'latest' } }).filter((m) => m.fatal);
      if (fatal) return null; // den Schreibfehler meldet ESLint selbst
      const { ast, visitorKeys, scopeManager } = parser.getSourceCode();
      parsed.set(file, { file, node: ast, keys: visitorKeys, scopes: scopeManager });
    }
    return parsed.get(file);
  }

  // Klassische Skripte teilen sich einen Namensraum: die Liste in index.html und je Spiel ein Skript, das die Seite bei Bedarf nachlädt.
  const page = [...read('public/index.html').matchAll(/<script src="\/([^"]+)"/g)].map((m) => 'public/' + m[1]).filter((file) => !file.startsWith('public/socket.io/'));
  const games = readdirSync(join(ROOT, 'public/games'), { withFileTypes: true }).filter((entry) => entry.isDirectory())
    .map(({ name }) => `public/games/${name}/${name}.js`).filter((file) => existsSync(join(ROOT, file)) && !page.includes(file));
  const scriptFiles = new Set([...page, ...games]), scripts = [...scriptFiles].map((file) => parse(file, 'script')).filter(Boolean);

  const windowNames = ({ node, keys }) => {
    const found = [];
    eachNode({ node, keys }, (n) => { if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && ['window', 'globalThis'].includes(n.left.object.name)) found.push([n.left.property.name, n.right]); });
    return found;
  };
  /** Namen, die Browser-Tests und Module selbst auf die Seite legen: window.wsFrame = … */
  const testNames = () => {
    const walk = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.js$/.test(e.name) ? [`${dir}/${e.name}`] : []));
    const files = [...walk('test/ui'), ...walk('games').filter((file) => /spec\.js$|cases\.js$/.test(file)), ...walk('public').filter((file) => !scriptFiles.has(file) && !/\/(?:vendor|assets)\//.test(file))];
    return new Set(files.flatMap((file) => [...read(file).matchAll(/\b(?:window|globalThis)\.([A-Za-z_$][\w$]*)\s*(?:\|\||\?\?)?=(?!=)/g)].map((m) => m[1])));
  };
  /** Namen, die ein Skript allen anderen gibt: oberste Ebene und window.X = … */
  const onWindow = new Map(scripts.map((script) => [script.file, windowNames(script).map(([name]) => name)]));
  const names = new Map(scripts.map((script) => [script.file, new Set([...script.scopes.globalScope.variables.filter((v) => v.defs.length).map((v) => v.name), ...onWindow.get(script.file)])]));

  // ---------- Feste Form eines Objekts: Literal, Object.freeze(…), sofort ausgeführte Funktion mit einem return ----------
  function shape(value, body, depth = 0) {
    if (!value || depth > 6) return null;
    if (value.type === 'ObjectExpression') return value.properties.some((p) => p.type === 'SpreadElement' || p.computed) ? null : new Set(value.properties.map(nameOf));
    if (value.type === 'CallExpression' && value.callee.property?.name === 'freeze') return shape(value.arguments[0], body, depth + 1);
    if (value.type === 'CallExpression' && /Function/.test(value.callee.type)) {
      if (value.callee.body.type !== 'BlockStatement') return shape(value.callee.body, null, depth + 1);
      const inner = value.callee.body.body, returns = inner.filter((s) => s.type === 'ReturnStatement');
      return returns.length === 1 ? shape(returns[0].argument, inner, depth + 1) : null;
    }
    if (value.type !== 'Identifier') return null;
    const declared = (body || []).filter((s) => s.type === 'VariableDeclaration' && s.kind === 'const').flatMap((s) => s.declarations).find((d) => d.id.name === value.name);
    return declared ? shape(declared.init, body, depth + 1) : null;
  }
  const members = new Map();
  for (const script of scripts.filter(({ file }) => page.includes(file))) {
    const constants = script.node.body.filter((s) => s.type === 'VariableDeclaration' && s.kind === 'const').flatMap((s) => s.declarations).map((d) => [d.id.name, d.init]);
    for (const [name, value] of [...constants, ...windowNames(script)]) { const known = shape(value, script.node.body); if (name && known?.size) members.set(name, known); }
  }
  // Nachträge: X.neu = … und Object.assign(X, { neu })
  for (const script of scripts) eachNode(script, (n) => {
    const target = n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' ? n.left.object : n.type === 'CallExpression' && n.callee.property?.name === 'assign' && n.callee.object.name === 'Object' ? n.arguments[0] : null;
    const object = target?.type === 'MemberExpression' && ['window', 'globalThis'].includes(target.object.name) ? target.property.name : target?.name;
    if (!members.has(object)) return;
    if (n.type === 'AssignmentExpression') { if (n.left.computed) members.delete(object); else members.get(object).add(n.left.property.name); return; }
    for (const part of n.arguments.slice(1)) { const known = shape(part); if (!known) { members.delete(object); return; } known.forEach((name) => members.get(object).add(name)); }
  });

  // ---------- Baukästen: Funktionen der Seite, die ein Optionsobjekt annehmen ----------
  const kits = new Map();
  for (const script of scripts.filter(({ file }) => page.includes(file))) for (const fn of script.node.body) {
    if (fn.type !== 'FunctionDeclaration' || fn.params.length !== 1) continue;
    // reads: gelesene Optionen, needs: ohne sie bricht der Baukasten ab, handsOver: if (opts.x) return andererBaukasten(opts)
    const [param] = fn.params, kit = { name: fn.id.name, file: script.file, body: fn.body.body, reads: new Map(), needs: new Set(), handsOver: [], open: false };
    if (param.type === 'ObjectPattern') param.properties.forEach((p) => { if (p.type === 'RestElement') kit.open = true; else kit.reads.set(nameOf(p), p); });
    const checked = new Set();
    for (const { identifier } of param.type === 'Identifier' ? script.scopes.getDeclaredVariables(fn).find((v) => v.name === param.name).references : []) {
      const { parent } = identifier, use = parent.parent;
      if (parent.type === 'MemberExpression' && !parent.computed) {
        const option = parent.property.name;
        if (!kit.reads.has(option)) kit.reads.set(option, parent.property);
        const breaks = !use.optional && ((use.type === 'CallExpression' && use.callee === parent) || (use.type === 'MemberExpression' && use.object === parent) || (use.type === 'SpreadElement' && use.parent.type !== 'ObjectExpression'));
        if (breaks) kit.needs.add(option); else if (use.type !== 'Property') checked.add(option);
      } else if (parent.type === 'CallExpression' && use.type === 'ReturnStatement' && use.parent.type === 'IfStatement' && use.parent.test.object?.name === param.name) kit.handsOver.push({ option: use.parent.test.property.name, to: parent.callee.name });
      else if (!['getOwnPropertyDescriptor', 'defineProperty', 'call'].includes(parent.callee?.property?.name)) kit.open = true; // liest auf andere Weise, etwa options[name] oder { ...options }
    }
    checked.forEach((option) => kit.needs.delete(option)); // fragt vorher nach, ob es sie gibt
    kits.set(kit.name, kit);
  }
  const calls = scripts.flatMap((script) => {
    const found = [];
    eachNode(script, (n) => {
      if (n.type !== 'CallExpression' || !kits.has(n.callee.name) || n.arguments[0]?.type !== 'ObjectExpression') return;
      const { properties } = n.arguments[0], options = new Map(properties.filter((p) => p.type === 'Property' && !p.computed).map((p) => [nameOf(p), p]));
      const call = { file: script.file, node: n.callee, kit: n.callee.name, options, complete: options.size === properties.length, decided: new Set() };
      for (let next; (next = kits.get(call.kit)?.handsOver.find(({ option }) => options.has(option)));) { call.decided.add(next.option); call.kit = next.to; }
      found.push(call);
    });
    return found;
  });
  // Nur wer irgendwo ein ausgeschriebenes Optionsobjekt bekommt, ist ein Baukasten.
  for (const name of [...kits.keys()]) if (!calls.some((call) => call.kit === name)) kits.delete(name);
  /** Gibt irgendein Aufruf diese Option mit? */
  const receives = (kit, option) => calls.some((call) => (call.kit === kit && (!call.complete || call.options.has(option))) || call.decided.has(option));
  /** Was ein Baukasten zurückgibt: Nach const kit = kitGame({ … }) gibt es kit.on, kit.render … null: nicht feststellbar */
  function resultOf(name) {
    const body = kits.get(name)?.body, value = body?.findLast((s) => s.type === 'ReturnStatement')?.argument;
    const from = (node) => {
      if (node?.type !== 'Identifier') return shape(node, body);
      const init = body.filter((s) => s.type === 'VariableDeclaration').flatMap((s) => s.declarations).find((d) => d.id.name === node.name)?.init;
      return init?.type === 'CallExpression' && kits.has(init.callee.name) ? resultOf(init.callee.name) : shape(node, body);
    };
    if (value?.type !== 'CallExpression' || value.callee.property?.name !== 'assign') return from(value);
    const parts = value.arguments.map(from); // Object.assign(kit, { dazu })
    return parts.includes(null) ? null : new Set(parts.flatMap((part) => [...part]));
  }

  // ---------- Module ----------
  const exportsOf = (file, seen = new Set()) => {
    if (seen.has(file)) return [];
    seen.add(file);
    const module = parse(file, 'module');
    return module?.node.body.flatMap((s) => {
      if (s.type === 'ExportDefaultDeclaration') return ['default'];
      if (s.type === 'ExportAllDeclaration') { const target = resolveImport(file, s.source.value); return s.exported ? [s.exported.name] : target ? exportsOf(target, seen).filter((name) => name !== 'default') : ['*']; }
      if (s.type !== 'ExportNamedDeclaration') return [];
      if (!s.declaration) return s.specifiers.map((x) => x.exported.name ?? x.exported.value);
      return module.scopes.getDeclaredVariables(s.declaration).map((v) => v.name).concat(s.declaration.declarations?.flatMap((d) => module.scopes.getDeclaredVariables(d)).map((v) => v.name) ?? []);
    }) ?? ['*'];
  };
  /** Datei hinter einem Import, '/…' meint die ausgelieferte Seite. null: Paket oder beim Bauen erzeugte Datei */
  function resolveImport(from, source) {
    const path = source.split('?')[0];
    if (!/^\.{0,2}\//.test(path) || /\/generated\//.test(path)) return null;
    return path.startsWith('/') ? 'public' + path : join(dirname(from), path).replaceAll('\\', '/');
  }

  return {
    page, games, names, testNames, members, kits, calls, receives, resultOf, resolveImport, exportsOf,
    knows: (file) => file in changed || existsSync(join(ROOT, file)),
    /** Namen, auf die sich ein Skript verlassen kann. Die selbst definierten fehlen, damit eine zweite Definition auffällt. */
    sharedNames: (file) => new Set([...names].filter(([other]) => other !== file && page.includes(other)).flatMap(([, list]) => [...list]).concat(onWindow.get(file) ?? [])),
  };
}
