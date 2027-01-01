// Welche Texte der Sprachrundgang (ui/language-audit.spec.js) meldet, ohne Browser und ohne Zufall: Eine Meldung, die in beiden Sprachen gleich
// lautet, fällt dort erst auf, wenn sie zufällig erscheint. Hier steht sie sofort im Test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../games/bots.js';
import { Position } from '../games/schach/rules.js';
import { seeded } from './helpers/seeded-random.js';
import { i18nContext } from './i18n-harness.js';
import { SAME_MESSAGE, STAYS_GERMAN, staysEnglish } from './ui/page-language.js';

const page = i18nContext({}, 'en'), english = page.I18n, german = i18nContext({}, 'de').I18n;
const reported = (text, game) => /\p{L}{3}/u.test(text) && staysEnglish(text, STAYS_GERMAN[game], game);

// Gleichlautende Meldungen, die kein Spielname oder Pokerbegriff sind, einzeln beurteilt: das Spiel, in dem page-language.js sie zulässt, oder der Grund,
// warum der Rundgang sie nie allein liest
const JUDGED = {
  'Kniffel!': { game: 'kniffel' },
  'Debt Collector': { game: 'monopoly-deal' }, 'It\'s My Birthday': { game: 'monopoly-deal' },
  Karlchen: { why: 'Sonderpunkt beim Doppelkopf, steht immer mit „Sonderpunkt“ oder der Partei in einer Zeile' },
  Salvo: { why: 'Name einer Variante, der Rundgang eröffnet die klassische' }, Chess960: { why: 'Name einer Variante, der Rundgang eröffnet die klassische' },
  'Chess960: 0–959': { why: 'Absage bei ungültiger Nummer, erscheint an keinem Tisch' },
};
test('Jede Meldung, die auf Deutsch und Englisch gleich lautet und beim Umschalten auffiele, ist beurteilt', () => {
  const found = new Set();
  for (const [game, table] of [[undefined, page.EN_MESSAGES], ...Object.entries(page.EN_MESSAGES_BY_GAME)]) for (const template of Object.keys(table)) {
    const message = { text: template, m: [template, ...Array(12).fill(7)] }, [de, en] = [german, english].map((I18n) => I18n.message(message, { game }));
    if (de === en && reported(de, game)) found.add(template);
  }
  assert.deepEqual([...found].sort(), Object.keys(JUDGED).sort(), 'übersetzen (public/i18n-messages-en.js) oder, wenn sie zu Recht gleich lautet, mit Grund in SAME_MESSAGE (test/ui/page-language.js) und hier aufnehmen');
  for (const [text, { game }] of Object.entries(JUDGED)) if (game) assert.equal(reported(text, game), false, `${game}: ${text}`);
});

test('Ausnahmen gelten nur für den ganzen Text und nur in ihrem Spiel', () => {
  for (const text of ['Kniffel!', 'Bxb7', '12. exd8=Q+']) assert.ok(reported(text, 'schocken') && reported(text), text);
  for (const text of ['Kniffel! Nice throw', 'Nice throw! Kniffel!', 'Kniffel!!', 'Another Kniffel!', 'Threes 9']) assert.ok(reported(text, 'kniffel'), text);
  for (const text of ['Bxb7 throws', 'Bxb', 'Knight throws']) assert.ok(reported(text, 'schach'), text);
  for (const text of ['Slila wins', 'Throw', 'Slilalilali']) assert.ok(reported(text, 'tickendes-paket'), text);
  assert.deepEqual(Object.keys(SAME_MESSAGE), ['kniffel', 'schach'], 'neue Ausnahme: hier zeigen, dass sie eng ist');
});

test('Schachzüge und die ausgedachten Wörter im Tickenden Paket sind in beiden Sprachen gleich, welche auch immer fallen', () => {
  const random = seeded(22), moves = new Set(), words = new Set();
  for (let game = 0; game < 4; game++) {
    const position = new Position();
    for (let i = 0; i < 90; i++) {
      const legal = position.legal();
      if (!legal.length) break;
      for (const { san } of legal) moves.add(san);
      position.play(legal[Math.floor(random() * legal.length)]);
    }
  }
  assert.ok([...moves].some((san) => /^[KQRBN]x/.test(san)) && [...moves].some((san) => /^[a-h]x/.test(san)));
  assert.deepEqual([...moves].flatMap((san) => [san, `12. ${san}`]).filter((text) => reported(text, 'schach')), []);
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') for (let i = 0; i < 20; i++) BOTS['tickendes-paket']({ prompt: { letter }, answer(id, word) { words.add(word); if (word.length < 6) throw new Error('schon genannt'); } }, 'bot', random);
  assert.ok(words.size > 500);
  assert.deepEqual([...words].filter((text) => reported(text, 'tickendes-paket')), []);
});
