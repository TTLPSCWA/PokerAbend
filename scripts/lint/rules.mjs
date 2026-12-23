// Eigene Regeln für Verweise zwischen Dateien. ESLint selbst sieht immer nur eine Datei.
import { relative } from 'node:path';
import { ROOT } from './project-index.mjs';

const fileOf = (context) => relative(ROOT, context.filename).replaceAll('\\', '/');
const keyName = (property) => (property.computed ? null : property.key.name ?? String(property.key.value));
const rule = (messages, create) => ({ meta: { type: 'problem', schema: [], messages }, create });

// Optionen, die ein Baukasten nur in bestimmten Spielen braucht. Das Spiel erkennt man nicht an den übrigen Optionen.
const SOMETIMES = new Set([
  'partyGame.submit', // Spiele mit Textfeld
  'soloGame.payload', // Spiele, die bei Zeitablauf den Stand abgeben (timed)
]);
// Inhaltstabellen, die Server und Client gleich tragen (test/content-parity.test.js): Diese Angaben braucht nur der Server.
const SERVER_FIELDS = ['bauart', 'maxPlayers', 'description', 'enDescription'], TABLES = { challengeGame: SERVER_FIELDS, workshopGame: SERVER_FIELDS };

export const projectRules = (index) => ({
  rules: {
    // Optionen der Baukästen (kitGame, realtimeGame …): Jedes Spiel gibt mit, was der Baukasten ohne Nachfrage verwendet, und nichts, was er nicht kennt.
    'kit-options': rule({
      needed: '{{kit}} braucht die Option „{{option}}“, hier fehlt sie.',
      unread: '{{kit}} kennt die Option „{{option}}“ nicht. Tippfehler oder ein Rest?',
      unused: '{{kit}} liest die Option „{{option}}“, aber kein Spiel gibt sie mit. Fehlt sie im Spiel, oder ist sie hier überflüssig?',
    }, (context) => {
      const file = fileOf(context), own = new Set(); // this.name im selben Objekt: eine eigene Hilfsmethode, keine Option
      const report = (messageId, { loc }, kit, option) => context.report({ loc, messageId, data: { kit: kit.name, option } });
      return {
        'MemberExpression[object.type="ThisExpression"][computed=false]'(node) { own.add(node.property.name); },
        'Program:exit'() {
          for (const kit of index.kits.values()) if (kit.file === file) for (const [option, node] of kit.reads) if (!index.receives(kit.name, option)) report('unused', node, kit, option);
          for (const call of index.calls) if (call.file === file) {
            const kit = index.kits.get(call.kit);
            if (call.complete) for (const option of kit.needs) if (!call.options.has(option) && !SOMETIMES.has(`${kit.name}.${option}`)) report('needed', call.node, kit, option);
            if (!kit.open) for (const [option, { key }] of call.options) if (!kit.reads.has(option) && !call.decided.has(option) && !own.has(option) && !TABLES[kit.name]?.includes(option)) report('unread', key, kit, option);
          }
        },
      };
    }),

    // Gemeinsame Objekte der Seite (I18n, BacklogKit, ThemeWorlds …) und das Ergebnis eines Baukastens (kit): nur Mitglieder, die es gibt.
    'shared-members': rule({ unknown: '{{object}}.{{member}} gibt es nicht.' }, (context) => ({
      'MemberExpression[computed=false][object.type="Identifier"]'(node) {
        const variable = context.sourceCode.getScope(node).references.find((r) => r.identifier === node.object)?.resolved, member = node.property.name;
        const known = !variable?.defs.length || variable.scope.type === 'global' ? index.members.get(node.object.name) : index.resultOf(variable.defs[0].node.init?.callee?.name);
        if (known && !known.has(member) && !(member in Object.prototype)) context.report({ node: node.property, messageId: 'unknown', data: { object: node.object.name, member } });
      },
    })),

    // Importe: Die Datei muss da sein und den Namen exportieren. Im Browser fiele das sonst erst beim Laden auf.
    'module-names': rule({ file: '{{source}} gibt es nicht.', name: '{{source}} exportiert „{{name}}“ nicht.' }, (context) => {
      const file = fileOf(context);
      function check(source, imported) {
        if (typeof source?.value !== 'string') return;
        const target = index.resolveImport(file, source.value), data = { source: source.value };
        if (!target) return;
        if (!index.knows(target)) { context.report({ node: source, messageId: 'file', data }); return; }
        if (!/\.m?js$/.test(target)) return;
        const names = index.exportsOf(target);
        if (!names.includes('*')) for (const [name, node] of imported) if (!names.includes(name)) context.report({ node, messageId: 'name', data: { ...data, name } });
      }
      const listed = (specifiers, key) => specifiers.filter((s) => s[key]).map((s) => [s[key].name ?? s[key].value, s]);
      return {
        ImportDeclaration: (node) => check(node.source, [...listed(node.specifiers, 'imported'), ...node.specifiers.filter((s) => s.type === 'ImportDefaultSpecifier').map((s) => ['default', s])]),
        ExportNamedDeclaration: (node) => node.source && check(node.source, listed(node.specifiers, 'local')),
        ExportAllDeclaration: (node) => check(node.source, []),
        ImportExpression(node) { // const { a, b } = await import('/…')
          const target = node.parent.type === 'AwaitExpression' && node.parent.parent.type === 'VariableDeclarator' && node.parent.parent.id;
          check(node.source, target?.type === 'ObjectPattern' ? target.properties.filter((p) => p.type === 'Property' && !p.computed).map((p) => [keyName(p), p]) : []);
        },
      };
    }),
  },
});
