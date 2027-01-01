// „1 Karten“ und “1 cards” sagt niemand. Deutsche Vorlagen nennen die Mehrzahl, und I18n setzt nach einer 1 die Einzahl ein.
// Englische Vorlagen geben beide Formen an: {0|card|cards}.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { i18nContext } from './i18n-harness.js';
import { ROOT } from './message-scan.js';

const german = i18nContext({}, 'de').I18n, page = i18nContext({}, 'en', { admin: true }), english = page.I18n;
const templates = [page.EN, page.EN_MESSAGES, ...Object.values(page.EN_MESSAGES_BY_GAME)].flatMap((table) => Object.entries(table)).filter(([, text]) => typeof text === 'string' && /\{\d+/.test(text));
/** Der Satz mit einer 1 an Stelle slot und sonst lauter Siebenen */
const filled = (I18n, template, slot, n) => I18n.message({ text: 'Vorlage passt nicht', m: [template, ...Array.from({ length: 12 }, (_, i) => (i === slot ? n : 7))] });

test('nach einer 1 steht die Einzahl, auch in HTML und mit einem Wort dazwischen', () => {
  const one = 1, two = 2;
  assert.equal(german.html`${one} Karten`, '1 Karte');
  assert.equal(german.html`${two} Karten`, '2 Karten');
  assert.equal(german.html`<b>${one}</b> Punkte`, '<b>1</b> Punkt');
  assert.equal(german.html`<p aria-label="${one} verdeckte Lebenskarten">${two} Kredite · ${one} Kinder</p>`, '<p aria-label="1 verdeckte Lebenskarte">2 Kredite · 1 Kind</p>');
  assert.equal(german.html`${one} gewertete Spiele`, '1 gewertetes Spiel');
  assert.equal(german.html`mit ${one} höheren Karten`, 'mit 1 höheren Karte');
  assert.equal(german.message({ text: 'Bot 1 gewinnt mit 1 Punkten', m: ['{0} gewinnt mit {1} Punkten', 'Bot 1', 1] }), 'Bot 1 gewinnt mit 1 Punkt');
  assert.equal(english.message({ text: 'Bot 1 gewinnt mit 1 Punkten', m: ['{0} gewinnt mit {1} Punkten', 'Bot 1', 1] }), 'Bot 1 wins with 1 point');
  assert.deepEqual([1, 2].map((n) => german.count(n, 'Steine in der Kette', 'tile in the chain|tiles in the chain')), ['1 Stein in der Kette', '2 Steine in der Kette']);
  assert.deepEqual([1, 2].map((n) => english.count(n, 'Steine in der Kette', 'tile in the chain|tiles in the chain')), ['1 tile in the chain', '2 tiles in the chain']);
});

test('wo die 1 nichts zählt oder nur im Wert steht, bleibt der Satz, wie er ist', () => {
  const one = 1, three = 3, name = '1 Karten', eleven = 11;
  assert.equal(german.html`${three}/${one} Karten`, '3/1 Karten');
  assert.equal(german.html`${three}–${one} Karten`, '3–1 Karten');
  assert.equal(german.html`${eleven} Karten`, '11 Karten');
  assert.equal(german.html`${name} ist dran`, '1 Karten ist dran', 'Namen und Eingaben ändern sich nie');
  assert.equal(german.message({ text: '1 Karten zieht 2 Karten', m: ['{0} zieht {1} Karten', name, 2] }), '1 Karten zieht 2 Karten');
  assert.equal(german.message({ text: 'Bot zieht 1 Karten' }), 'Bot zieht 1 Karten', 'ohne Vorlage gilt der fertige Satz');
});

// Diese Wörter heißen in Ein- und Mehrzahl gleich
const SAME = /(?:Spieler|Mitspieler|Würfel|Treffer|Fehler|Deckel|Leben|Teilnehmer|Abzeichen|Zeichen|Zähler|Gegner|Ritter|Pkt|Spielstände)\.?$/;
// Hier steht nie eine 1: Im Topf liegt nichts oder mindestens eine gewürfelte 2
const NEVER_ONE = new Set(['{0} würfelt eine 1 und verliert {1} ungesicherte Punkte']);
test('jede Vorlage mit einer Zahl kennt in beiden Sprachen die Einzahl', () => {
  const nouns = /\{\d+\}(?:<[^<>]*>)* (?:(?![a-z]+s )[a-z]+ )?(?:cards|points|pts|chips|games|votes|players|dice|tiles|pieces|tokens|lives|questions|minutes|seconds|loans|children|properties|tricks|armies|entries|comments|rounds)\b/;
  const missing = templates.filter(([key, text]) => key !== text && nouns.test(text)).map(([key, text]) => `englisch: ${key} → ${text}`);
  missing.push(...templates.filter(([, text]) => /[a-z]\((?:s|es)\)/.test(text)).map(([key, text]) => `englisch: ${key} → ${text}: statt „card(s)“ {0|card|cards}`));
  for (const [key, text] of templates) for (const [, slot, one, many] of text.matchAll(/\{(\d+)\|([^|}]*)\|([^|}]*)\}/g)) {
    const word = key.match(new RegExp(`\\{${slot}\\}(?:<[^<>]*>)*\\s(?:<[^<>]*>)*(?:\\p{Ll}+en? )?(\\p{Lu}[\\p{L}-]*)(?![\\p{L}{-])`, 'u'))?.[1];
    if (one === many || !word || SAME.test(word) || NEVER_ONE.has(key)) continue; // „Karte{1}“ bringt die Endung selbst mit
    if (filled(german, key, Number(slot), 1) === key.replace(/\{(\d+)\}/g, (_, i) => (i === slot ? 1 : 7))) missing.push(`deutsch: ${key} (${word})`);
  }
  assert.deepEqual([...new Set(missing)], []);
});

const files = readdirSync(join(ROOT, 'public'), { recursive: true }).map((file) => file.replaceAll('\\', '/')).filter((file) => file.endsWith('.js') && !/^(?:assets|vendor)\//.test(file));
// Eine Mehrzahl, die direkt hinter einer Zahl im Quelltext steht, kennt keine Einzahl. Hier kommt nie eine 1 vor: Für eine Minute und ein Haus steht
// daneben ein eigener Text, Startchips sind immer viele, eine Etappe verlangt mindestens zwei Karten je Gruppe. Ziele in 2048 und Snake nennen immer mehr als eins.
const ALWAYS_MANY = { 'games/monopoly/monopoly.js': 1, 'games/poker/poker.js': 1, 'games/zehnetappen/zehnetappen.js': 2, 'ops.js': 1, 'singleplayer/2048-view.js': 2, 'singleplayer/snake-view.js': 2 };
test('Englische Texte im Quelltext der Seiten schreiben hinter eine Zahl nie einfach die Mehrzahl', () => {
  const found = {};
  for (const file of files) {
    const hits = readFileSync(join(ROOT, 'public', file), 'utf8').match(/\$\{[^`{}]*\} (?:cards|points|pts|chips|games|votes|players|dice|tiles|pieces|tokens|lives|questions|minutes|seconds|loans|children|houses|properties|tricks|armies|entries|comments|rounds|turns)\b/g);
    if (hits) found[file] = hits.length;
  }
  assert.deepEqual(found, ALWAYS_MANY);
});

test('I18n.count bekommt an jeder Stelle beide englischen Formen und ein Wort, dessen Einzahl bekannt ist', () => {
  const wrong = [];
  let calls = 0;
  for (const file of files) for (const [, before, noun, forms] of readFileSync(join(ROOT, 'public', file), 'utf8').matchAll(/I18n\.count\(((?:[^'()]|\((?:[^()]|\([^()]*\))*\))*), ?(?:'([^']*)', ?'([^']*)'\))?/g)) {
    calls++;
    if (!noun || forms.split('|').length !== 2) wrong.push(`${file}: count(${before}, … braucht 'Mehrzahl', 'one|many'`);
    else if (german.count(1, noun) === `1 ${noun}` && !SAME.test(noun.split(' ')[0])) wrong.push(`${file}: Einzahl von „${noun}“ fehlt in ONE (public/i18n.js)`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(calls > 50, `nur ${calls} Aufrufe gefunden`);
});
