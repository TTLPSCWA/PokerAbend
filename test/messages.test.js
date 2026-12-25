// Meldungen des Servers auf Deutsch und Englisch: Sprechblasen, Verlauf, Zuglisten, Rundenende, abgelehnte Aktionen.
// Der erste Teil liest den Quelltext (message-scan.js) und findet jede Meldung, auch eine neue. Der zweite prüft die Darstellung.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { botLevels } from '../games/bot-levels.js';
import { variantOf } from '../games/variants.js';
import { filled, joined, msg, number, pair, restored, spoken, word } from '../public/message.js';
import { CARDS } from '../public/games/monopoly-deal/cards.js';
import { BOARD, CHEST, EVENTS, JUNIOR_BOARD, PROPERTIES } from '../public/games/monopoly/data.js';
import { lifeBoard } from '../public/games/spiel-des-lebens/data.js';
import { themeRegistry } from '../public/games/theme-worlds/registry.js';
import { cardName as frenchName } from '../games/french-cards.js';
import * as doppelkopf from '../games/doppelkopf/rules.js';
import * as skat from '../games/skat/rules.js';
import { describe as skatGame } from '../games/skat/room.js';
import { allWildDeck, cardName as unoName, flipDeck, mercyDeck } from '../games/farbenchaos/variants.js';
import { Room as Uno } from '../games/farbenchaos/room.js';
import { VALUES, valueName } from '../games/maexchen/room.js';
import { rankName as cheatRank } from '../games/mogeln/room.js';
import { DEFAULT_SETTINGS as POKER } from '../games/poker/room.js';
import { rankName as presidentRank } from '../games/praesident/room.js';
import { judge } from '../games/schocken/room.js';
import { CATEGORIES } from '../games/tickendes-paket/room.js';
import { DEV_NAMES } from '../games/staedtehandel/rules.js';
import { phaseText } from '../games/zehnetappen/room.js';
import { addBot } from '../server/bots.js';
import { createRoomSwitch } from '../server/room-switch.js';
import { TICKET_STATUS, TICKET_TYPES } from '../server/tickets.js';
import { cardMarkup } from './helpers/client-helpers.js';
import { ownRoom } from './helpers/rooms.js';
import { after, playOut } from './helpers/play.js';
import { seedAll } from './helpers/seeded-random.js';
import { i18nContext, pokerChips } from './i18n-harness.js';
import { scanMessages } from './message-scan.js';

const context = i18nContext({}, 'en'), { I18n, EN_MESSAGES, EN_MESSAGES_BY_GAME } = context;
I18n.configureGames(Object.values(GAMES).map((game) => ({ ...game })));
const german = i18nContext({}, 'de').I18n;
const NONE = '∅'; // fehlende Übersetzung
const english = (text, game) => I18n.message({ text }, { game, fallback: NONE });
// Diese Dienste sprechen nur mit der Verwaltungsseite; sie lädt ihr eigenes Wörterbuch dazu
const ADMIN = /^server\/(?:admin|admin-tools|backup|features|meme-pack-library)\.js$/, office = i18nContext({}, 'en', { admin: true }).I18n;
/** Meldung so, wie sie beim Client ankommt */
const sent = (message) => JSON.parse(JSON.stringify(spoken(message)));
const en = (message, options) => I18n.message(sent(message), { fallback: NONE, ...options });
const unique = (list) => [...new Set(list.filter(Boolean))];

// ---------- Namen, die erst zur Laufzeit entstehen: Datei → Ausdruck → alle möglichen Werte ----------
const rooms = () => Object.entries(GAMES).map(([id, game]) => Object.assign(ownRoom(game.create('WORTE', {}, () => {})), { game: id }));
const gameNames = Object.values(GAMES).map((game) => game.name), labels = Object.values(GAMES).flatMap((game) => game.options || []).map((option) => option.label);
const variants = Object.values(GAMES).flatMap((game) => (game.variants || []).flatMap(({ id }) => { const v = variantOf(game.id, id); return [v.name, v.displayName]; }));
const deck = (suits, ranks) => [...suits].flatMap((s) => [...ranks].map((r) => r + s)), FULL = '23456789TJQKA';
const dice = [1, 2, 3, 4, 5, 6], throws = dice.flatMap((a) => dice.flatMap((b) => dice.map((c) => judge([a, b, c]).name)));
const uno = [...flipDeck(), ...mercyDeck(), ...allWildDeck()].flatMap((card) => card.faces).map(unoName);
const unoClassic = [...deck('rygb', '0123456789SRD'), 'Ww', 'Fw'].map((c) => Uno.prototype.cardName(c));
const skatNames = deck('cshd', '789TJQKA').map(skat.cardName), dkNames = doppelkopf.dkDeck(true).map(doppelkopf.cardName), french = deck('cshd', FULL).map(frenchName);
const skatGames = [{ type: 'null' }, { type: 'grand' }, ...[...'cshd'].map((suit) => ({ type: 'suit', suit }))].flatMap((g) => [{}, { hand: true }, { ouvert: true }, { schwarz: true }, { schneider: true }].map((more) => skatGame({ ...g, ...more })));
const worlds = themeRegistry().worldsFor('monopoly').map((world) => world.texts).filter(Boolean), notOwned = (names) => names.filter((_, i) => !PROPERTIES.includes(i));
const fields = [...notOwned(BOARD.map((f) => f.name)), ...worlds.flatMap((w) => notOwned(BOARD.map((f) => w.fields?.[f.index])))], levels = ['re', 'kontra'].flatMap((party) => [1, 2, 3, 4, 5].map((l) => doppelkopf.levelName(party, l)));
const monopolyCards = [...EVENTS, ...CHEST].map((card) => card.text).concat(worlds.flatMap((w) => Object.values(w.cards || {}).flat())).map((text) => { let n = 0; return text.replace(/\{field:\d+\}/g, () => `{${n++}}`); });
const OWN = []; // steht schon an anderer Stelle fest oder ist kein deutsches Wort
// Fehler im Programm oder beim Start des Servers: Sie stehen im Protokoll und erscheinen an keinem Tisch
const INTERNAL = new Set(['Ungültige Konfiguration für den lokalen Restore-Test', 'leaderboard.json wurde von außen verändert', 'rate', 'Unsolvable warehouse', 'Invalid warehouse certificate', 'Keine Aufgabe erzeugt', 'Ungültige Computeraktion', 'site-access-expired',
  'TRUST_PROXY_PEERS benötigt einzelne IPv4- oder IPv6-Adressen.', 'Keine freie Game-ID gefunden', 'Ungültige Konto-ID', 'Ungültige externe Identität', 'unerwartete Struktur', // Start, Konten, Antwort von Discord
  // Prüfung gespeicherter Dateien beim Start: Die Datei bleibt liegen, die Seite meldet nur „nicht lesbar“
  'Planungsdatei ist nicht lesbar; vorhandene Datei bleibt erhalten', 'Ungültige Planungsdatei', 'Ungültiger Plan', 'Ungültige Termine', 'Ungültige Spiele', 'Ungültiger Vorschlag', 'Ungültige Stimmen', 'Ungültige Festlegung',
  'Ticket-Datei ist nicht lesbar; vorhandene Datei bleibt erhalten', 'Ticket-Datei ist ungültig; vorhandene Datei bleibt erhalten', 'Ungültiges Rückblick-Archiv', 'Ungültiger Abend-Rückblick', 'Ungültige Spielwertung', 'Ungültiger Teilnehmer',
  'Doppelte Spielwertung', 'Doppelte Archiv-ID', 'Ungültige Meme-Paketdatei', 'kein Protokoll', 'Journal ist zu kurz', 'Runde fehlt im Abzeichenstand']), STARTUP = /^`Spiel \$\{id\}: Ereignisse /; // server/socket-actions.js
const LOCAL = /^server\/private-monopoly-theme\.js$/; // Vorschau eines eigenen Designs am eigenen Rechner, nie im Betrieb
const SOURCES = {
  'server/achievements.js': { 'g.name': gameNames },
  'server/base-room.js': { 'lines[pick]': POKER.nudgeLines },
  'server/game-catalog.js': { 'gameMeta().name': gameNames },
  'server/party-program.js': { 'game.name': gameNames, 'option.label': labels },
  'server/room-switch.js': { 'game.name': gameNames, 'games[old.game].name': gameNames, 'old.game': OWN, displayName: variants, name: variants },
  'server/turn-room.js': { 'this.variantLabel': variants, 'this.variant': OWN, 'this.opts.scoreLabel': () => rooms().map((room) => room.opts?.scoreLabel) },
  'games/blackjack/room.js': { 'this.cardText()': deck('cdhs', FULL).map((c) => GAMES.blackjack.create('WORTE', {}, () => {}).cardText(c)) },
  'games/doppelkopf/room.js': { 'cardName()': dkNames },
  'games/doppelkopf/rules.js': { name: ['unter 90', 'unter 60', 'unter 30', 'keine 90', 'keine 60', 'keine 30', 'schwarz'], 'levelName()': levels, t: OWN },
  'games/farbenchaos/variants.js': { 'cardName()': uno },
  'games/hearts/room.js': { 'cardName()': french },
  'games/maexchen/room.js': { 'valueName()': VALUES.map(valueName) },
  'games/maumau/room.js': { 'this.cardName()': deck('cshd', '789TJQKA').map(frenchName).concat(unoClassic), // UNO baut auf Mau-Mau auf
    'this.opts.scoreLabel': ['Punkte'] },
  'games/modifikatoren/index.js': { 'o.label': labels, text: OWN },
  'games/mogeln/room.js': { 'rankName()': [...FULL].map(cheatRank) },
  'games/monopoly/junior.js': { 'f.name': JUNIOR_BOARD.filter((f) => !f.price).map((f) => f.name) },
  'games/monopoly/room.js': { 'p.reason': OWN, 'this.board.title': ['Spieleabend-Stadt'], 'this.fieldName()': fields, 'this.worldTexts().tokens[token]': worlds.flatMap((w) => Object.values(w.tokens || {})),
    'themeRegistry().get().presentation.tokenNames[token]': OWN, 'template.replace()': monopolyCards },
  'games/monopoly-deal/room.js': { 'c.name': Object.values(CARDS).filter((c) => c.kind === 'property' ? c.colors.length > 1 : c.kind !== 'money').map((c) => c.name) },
  'games/poker/room.js': { 'pot.hand': OWN }, // PokerChips.handText, geprüft in release-language.test.js
  'games/praesident/room.js': { 'rankName()': [...FULL].map(presidentRank) },
  'games/schocken/room.js': { 'judge().name': throws, 'j.name': throws },
  'games/skat/room.js': { 'describe()': skatGames.flatMap((text) => text.data.l.map(([part]) => part)), 'cardName()': skatNames },
  'games/party-room.js': { 'this.unit': () => rooms().map((room) => room.unit) },
  'games/solo-room.js': { 'res.detail': OWN, 'this.unit': () => rooms().map((room) => room.unit) },
  'games/staedtehandel/room.js': { 'R.DEV_NAMES[card]': Object.values(DEV_NAMES) },
  'games/stichmeister/room.js': { 'cardName()': french },
  'games/tickendes-paket/room.js': { 'this.prompt.cat': CATEGORIES },
  'games/zehnetappen/room.js': { 'phaseText()': Array.from({ length: 11 }, (_, i) => phaseText(i + 1)) },
};

// Feste Namen, die eine Seite mit messageText({ text, game }) zeigt, ohne sie in eine Meldung zu setzen
const special = (plays, winner = 'a') => doppelkopf.specialPoints([{ winner, points: 40, plays }], (id) => (id === 'a' ? 're' : 'kontra'), {}).list.map((x) => x.text);
const ON_TABLE = {
  tickets: [...Object.values(TICKET_STATUS), ...Object.values(TICKET_TYPES)],
  poker: POKER.foldLines,
  doppelkopf: [...special([{ id: 'a', card: 'Jc0' }, { id: 'b', card: 'Ad0' }]), 'Karlchen'],
  'spiel-des-lebens': lifeBoard().fields.map((f) => f.name),
};
const { DECK } = cardMarkup({ deck: 'de' }), acorns = { maumau: [...'cshd'].map((s) => frenchName('7' + s).split(' ')[0]).concat(deck('cshd', '789TJQKA').map(frenchName)), skat: SOURCES['games/skat/room.js']['describe()'].concat(skatNames), doppelkopf: scanMessages().words.filter((x) => /solo$/.test(x.text)).map((x) => x.text).concat(dkNames) };

const gameOf = (file) => (file === 'server/achievements.js' ? 'erfolge' : /^(?:public\/)?games\/([^/]+)\//.exec(file)?.[1]);
const slots = (text) => unique([...text.matchAll(/\{(\d+)\}/g)].map(([, i]) => i)).sort().join();
/** Vergleicht einen Quelltextstand mit dem Wörterbuch. changed: siehe scanMessages(). */
function review(changed) {
  const found = scanMessages(changed), problems = [], used = new Map(), internal = new Set(), stale = new Set(Object.entries(SOURCES).flatMap(([file, list]) => Object.keys(list).map((source) => `${file}: ${source}`)));
  const need = (text, game, where) => {
    if (INTERNAL.has(text)) return internal.add(text);
    const admin = ADMIN.test(where.split(':')[0]);
    if (!admin) used.set(text, (used.get(text) || new Set()).add(game));
    const translation = admin ? office.message({ text }, { fallback: NONE }) : english(text, game);
    if (translation === NONE) problems.push(`${where}: „${text}“ hat keine englische Fassung (public/i18n-messages-en.js)`);
    else if (slots(translation) !== slots(text)) problems.push(`${where}: „${text}“ und „${translation}“ setzen verschiedene Werte ein`);
  };
  for (const { file, line, code, why } of found.raw) if (!STARTUP.test(code)) problems.push(`${file}:${line}: ${why}: ${code}`);
  for (const { file, line, text } of [...found.templates, ...found.words, ...found.fixed]) if (!LOCAL.test(file)) need(text, gameOf(file), `${file}:${line}`);
  for (const { file, line, source } of found.open) {
    if (LOCAL.test(file)) continue;
    const values = SOURCES[file]?.[source];
    stale.delete(`${file}: ${source}`);
    if (!values) { problems.push(`${file}:${line}: Welche Texte liefert ${source}? In SOURCES (test/messages.test.js) eintragen`); continue; }
    for (const value of unique(typeof values === 'function' ? values() : values)) need(value, gameOf(file), `${file}:${line}`);
  }
  for (const [game, texts] of Object.entries(ON_TABLE)) for (const text of unique(texts)) need(text, game, game);
  for (const [game, names] of Object.entries(acorns)) for (const name of unique(names)) need(DECK.translate(name), game, `${game}, deutsches Blatt`);
  return { ...found, problems, used, stale: [...stale, ...[...INTERNAL].filter((text) => !internal.has(text))] };
}

test('Jede Meldung des Servers hat eine englische Fassung mit denselben Werten', (t) => {
  const { problems, stale, templates, words, fixed, used } = review();
  assert.deepEqual(problems, []);
  assert.deepEqual(stale, [], 'überholter Eintrag in SOURCES oder INTERNAL');
  // Im Wörterbuch steht nichts, was kein Spiel mehr sagt
  assert.deepEqual(Object.keys(EN_MESSAGES).filter((text) => !used.has(text)), [], 'niemand verwendet diese Einträge');
  assert.deepEqual(Object.entries(EN_MESSAGES_BY_GAME).flatMap(([game, own]) => Object.keys(own).filter((text) => !used.get(text)?.has(game)).map((text) => `${game}: ${text}`)), []);
  t.diagnostic(`${unique(templates.map((x) => x.text)).length} Vorlagen, ${unique(words.map((x) => x.text)).length} Wörter im Quelltext, ${unique(fixed.map((x) => x.text)).length} feste Sätze, zusammen mit Karten- und Spielnamen ${used.size} Texte`);
});

const GERMAN = /(?<!\p{L})(?:und|oder|der|das|den|dem|des|ein|eine|einen|einem|mit|nicht|noch|ist|sind|haben|wird|zieht|legt|setzt|spielt|gewinnt|gewinnen|verliert|würfelt|bekommt|passt|Punkte|Karten?|Runde|Spieler|von|vom|zum|zur|aus|auf|für|kein|keine|alle)(?!\p{L})|[äöüß]/iu;
const NAMES = /Schock aus|Städtehandel/g; // heißt auch im Englischen so
test('Jede Meldung ergibt mit Werten einen vollständigen Satz: kein Wert geht verloren, kein deutsches Wort bleibt stehen', () => {
  const wrong = [];
  for (const [text, games] of review().used) for (const game of games) {
    const marks = Array.from({ length: slots(text) ? Math.max(...slots(text).split(',')) + 1 : 0 }, (_, i) => `⟦${i}⟧`), full = String(filled(text, marks));
    for (const values of [marks, marks.map(() => 1), marks.map(() => 2)]) {
      const message = sent(filled(text, values)), translated = I18n.message(message, { game, fallback: NONE });
      // Nach einer 1 zeigt der Browser die Einzahl, der Satz des Servers nennt die Mehrzahl (number-forms.test.js)
      if (values[0] !== 1 && german.message(message) !== message.text) wrong.push(`${message.text}: Vorlage und Satz weichen im Deutschen ab`);
      if (values === marks && marks.some((mark) => full.split(mark).length > 1 && !translated.includes(mark))) wrong.push(`${full} → ${translated}`);
      if (/[{}|∅]| {2}|undefined/.test(translated) || GERMAN.test(translated.replace(NAMES, ''))) wrong.push(`${full} → ${translated}`);
    }
  }
  assert.deepEqual(unique(wrong), []);
});

/* eslint-disable no-template-curly-in-string -- Quelltext, den der Scan lesen soll */
test('Eine neue Meldung ohne englische Fassung fällt auf: Vorlage, Umweg über eine eigene Methode, Tabelle, zusammengeklebter Satz, unmarkiertes Wort, loser Text in der Ansicht, Absage, Antwort eines Dienstes', () => {
  const room = 'games/hex/room.js', jobs = 'public/games/spiel-des-lebens/data.js', read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const probe = ['cheer(id, text) { this.act(id, text); }', 'probe(id) {', 'this.say(msg`${this.name(id)} jubelt ${this.size}-mal`);', 'this.act(id, `${this.size} Jubelrufe`);', "this.say('Jubel von ' + this.name(id));",
    "this.act(id, msg`{0} ${this.size > 9 ? 'großer Jubel' : ''}`);", "this.cheer(id, this.size > 9 ? 'jubelt laut' : 'jubelt leise');", "const text = msg`Jubel ${word('ohne Ende')}`; this.finishRound([id], text, {});",
    'this.say(this.players.get(id).motto);', 'throw refusal(msg`Höchstens ${this.size} Jubelrufe`);', "this.settle('Jubel ohne Sieger');", "this.card = { text: 'Jubelkarte' };",
    "if (id) throw new Error(this.size > 9 ? 'Hier wird nicht gejubelt' : `Erst ab ${this.size} Jubelnden`); this.forbid('Der Jubel ist vorbei');", '}', 'forbid(why) { throw Error(why); }',
    "settle(reason) { const text = reason || 'stiller Jubel'; this.finishRound([], text, {}); }"].join('\n');
  const source = read(room).replace(/(export class Room extends TurnRoom ?\{)/, `$1\n${probe}\n`), data = read(jobs);
  assert.ok(source.includes('Jubel') && data.includes("'Stadtgärtnerin'"));
  const { problems } = review({ [room]: source, [jobs]: data.replace("'Stadtgärtnerin'", "'Jubelbeauftragte'") }), all = problems.join('\n');
  for (const expected of ['„{0} jubelt {1}-mal“ hat keine englische Fassung', 'Meldung mit eingesetzten Werten ohne msg: `${this.size} Jubelrufe`', "Meldung mit eingesetzten Werten ohne msg: 'Jubel von ' + this.name(id)", "Wort ohne word(): 'großer Jubel'",
    '„jubelt laut“ hat keine', '„jubelt leise“ hat keine', '„Jubel {0}“ hat keine', '„ohne Ende“ hat keine', 'Welche Texte liefert this.players.get().motto?', '„Höchstens {0} Jubelrufe“ hat keine', '„Jubelbeauftragte“ hat keine',
    '„Jubel ohne Sieger“ hat keine', '„stiller Jubel“ hat keine', "Text ohne spoken(): 'Jubelkarte'", '„Hier wird nicht gejubelt“ hat keine', 'ohne msg: `Erst ab ${this.size} Jubelnden`', '„Der Jubel ist vorbei“ hat keine']) assert.ok(all.includes(expected), expected);
  assert.equal(problems.length, 17, all);

  // Dienste des Hubs und der Verwaltung: eigener Helfer, geworfener Grund, direkte Antwort, Funktion, die den Grund zurückgibt
  const swap = (file, from, to) => { const text = read(file); assert.ok(text.includes(from), `${file}: ${from}`); return [file, text.replace(from, () => to)]; };
  const hub = review(Object.fromEntries([
    swap('server/evening-plans.js', "fail('Ungültige Terminantwort')", "fail('Kein Jubel am Dienstag')"), swap('server/tickets.js', "refused(404, 'Ticket nicht gefunden')", 'refused(404, `Ticket ${id} jubelt nicht`)'),
    swap('server/plan-api.js', "{ error: 'Die Anfrage ist zu groß' }", "{ error: 'Zu viel Jubel' }"), swap('server/settings.js', "'Ungültige Einstellungen'", "'Jubel lässt sich nicht einstellen'"),
    swap('server/leaderboard.js', "error: 'Diesen alten Namen gibt es nicht'", "error: 'Dieser Name jubelt nicht'"), swap('server/admin-tools.js', "refused(400, 'Das ist dieselbe Person')", "refused(400, 'Das ist derselbe Jubel')"),
  ])).problems.join('\n');
  for (const expected of ['„Kein Jubel am Dienstag“ hat keine', 'ohne msg: `Ticket ${id} jubelt nicht`', '„Zu viel Jubel“ hat keine', '„Jubel lässt sich nicht einstellen“ hat keine', '„Dieser Name jubelt nicht“ hat keine', '„Das ist derselbe Jubel“ hat keine']) assert.ok(hub.includes(expected), `${expected}\n${hub}`);
});
/* eslint-enable no-template-curly-in-string */

// ---------- Darstellung ----------
test('Werte bleiben unverändert: Namen aus dem Wörterbuch, mit Platzhaltern, Sonderzeichen, HTML und Überlänge', () => {
  for (const name of ['Rot', 'Bank', 'zieht', 'setzt aus', '{0}', '{1|a|b}', '$& $1', '<img src=x onerror=alert(1)>', 'Zoë „Ü“ & Söhne', '🦊', 'x'.repeat(400), '__proto__', '']) {
    assert.equal(en(msg`${name} zieht ${2} Karten`), `${name} draws 2 cards`);
    assert.equal(german.message(sent(msg`${name} zieht ${2} Karten`)), `${name} zieht 2 Karten`);
    assert.equal(en(msg`${name}: „${name}“`), `${name}: “${name}”`);
  }
});

test('Einzahl und Mehrzahl, Zahlen, Aufzählungen, Wörter und verschachtelte Teile', () => {
  assert.deepEqual([1, 2, 0].map((n) => en(msg`${'Anna'} zieht ${n} Karten`)), ['Anna draws 1 card', 'Anna draws 2 cards', 'Anna draws 0 cards']);
  assert.deepEqual([['Anna'], ['Anna', 'Ben'], ['Anna', 'Ben', 'Cem']].map((names) => en(msg`${joined(names, ' und ')} gewinnen`)), ['Anna win', 'Anna and Ben win', 'Anna, Ben and Cem win']);
  const stack = msg`${'Anna'} schenkt ${'Ben'} ${number(12500)} Chips`;
  assert.deepEqual([String(stack), en(stack)], ['Anna schenkt Ben 12.500 Chips', 'Anna gives Ben 12,500 chips']);
  const odds = msg`Chancen – ${joined([msg`${'Flop'}: ${joined([msg`${'Anna'} ${number(62.5)} %`, msg`${'Ben'} ${number(37.5)} %`], ', ')}`], ' · ')}`;
  assert.deepEqual([String(odds), en(odds)], ['Chancen – Flop: Anna 62,5 %, Ben 37,5 %', 'Odds – Flop: Anna 62.5 %, Ben 37.5 %']);
  assert.equal(en(msg`${word('Kartenwelt')}: ${pair('Wintermarkt', 'Winter market')}`), 'Card world: Winter market');
  assert.equal(en(filled('Treffpunkt {0}. Falls du dabei Los passierst, gibt es den Startbonus.', ['Küstenbahn Nord'])), 'Meet at Küstenbahn Nord. If you pass Go on the way, you collect the starting bonus.');
  // Dasselbe Wort bedeutet je Spiel etwas anderes
  assert.deepEqual(['muehle', 'maumau'].map((game) => en(msg`${'Anna'} zieht`, { game })), ['Anna moves', 'Anna draws']);
  assert.deepEqual(['blackjack', 'domino'].map((game) => I18n.message({ text: 'setzt aus' }, { game })), ['sits out', 'skips a turn']);
});

test('Fehlende Werte, unbekannte Vorlagen, alte Einträge und unlesbare Formen: immer ein verständlicher Satz, nie ein Absturz', () => {
  const draw = { text: 'Anna zieht 2 Karten', m: ['{0} zieht {1} Karten', 'Anna', 2] };
  assert.equal(I18n.message({ ...draw, m: ['{0} zieht {1} Karten', 'Anna'] }), draw.text, 'ein Satz mit Lücke wäre schlechter als der deutsche');
  assert.equal(I18n.message({ text: 'Anna tanzt', m: ['{0} tanzt', 'Anna'] }), 'Anna tanzt', 'neuerer Server, älteres Wörterbuch');
  assert.equal(I18n.message({ text: 'Anna tanzt', m: ['{0} tanzt', 'Anna'] }, { fallback: 'Anna wins' }), 'Anna wins');
  assert.equal(I18n.message({ text: 'Anna zieht 2 Karten' }), 'Anna zieht 2 Karten', 'Eintrag aus einem Spielstand vor 3.35');
  assert.equal(I18n.message({ text: 'klopft!' }), 'knocks!');
  for (const m of [null, 5, 'x', {}, [], [5], [null, 'Anna'], [['{0}']]]) assert.equal(I18n.message({ ...draw, m }), draw.text, JSON.stringify(m));
  assert.doesNotThrow(() => I18n.message({ ...draw, m: ['{0} zieht {1} Karten', { l: 5 }, {}] }));
  assert.deepEqual([undefined, null, {}, { text: null }].map((entry) => I18n.message(entry)), ['', '', '', '']);
  for (const entry of [draw, { text: 'Anna tanzt', m: ['{0} tanzt', 'Anna'] }, { text: 'alt' }]) assert.equal(german.message(entry), entry.text);
});

test('Deutsches Blatt: umbenannt werden die Karten, nicht die Mitspieler', () => {
  const words = (name) => DECK.translate(name), played = msg`${'Karo Dame'} spielt ${word('Pik Dame')}`;
  assert.equal(german.message(sent(played), { words }), 'Karo Dame spielt Grün Ober');
  assert.equal(en(played, { game: 'maumau', words }), 'Karo Dame plays Ober of Leaves');
  assert.equal(german.message({ text: 'Karo spielt Pik Dame' }, { words }), 'Karo spielt Pik Dame', 'alter Eintrag bleibt, wie er gespeichert ist');
});

test('Gespeicherter Verlauf: Vorlagen überstehen das Speichern, fremde oder veränderte Vorlagen gelten nicht', () => {
  const good = sent(msg`${'Anna'} zahlt ${200} an ${word('Bank')} · ${msg`Miete ${'Mondallee'}`}`);
  assert.deepEqual(restored(good), good);
  assert.deepEqual(restored({ text: 'Runde #3' }), { text: 'Runde #3' });
  for (const m of [['{0} zahlt {1} an {2}', 'Anna', 200, 'Ben'], ['{0}', good.text + ' und verrät seine Rolle'], 'x', { l: ['Anna'] }, [['{0}'], 'Anna'], Array(50).fill('{0}')]) assert.deepEqual(restored({ text: good.text, m }), { text: good.text }, JSON.stringify(m).slice(0, 60));
  const room = ownRoom(GAMES.maumau.create('ALTER', {}, () => {}));
  room.say(msg`${'Anna'} zieht ${3} Karten`);
  const saved = JSON.parse(JSON.stringify(room.log)), next = ownRoom(GAMES.maumau.create('ALTER', {}, () => {}));
  next.loadHistory([{ n: 1, text: 'Anna zieht 2 Karten', kind: 'info', hand: 1, at: 1 }, ...saved]); // der erste stammt aus einer Version ohne Vorlagen
  assert.deepEqual(next.view(null).log.map((entry) => I18n.message(entry)), ['Anna zieht 2 Karten', 'Anna draws 3 cards']);
  assert.deepEqual(next.historyAfter(0).map(({ text, m }) => [text, !!m]), [['Anna zieht 2 Karten', false], ['Anna zieht 3 Karten', true]]);
  // Nach einem Spielwechsel am Tisch steht der frühere Verlauf weiter mit den Worten seines Spiels da
  const rooms = new Map([['ALTER', ownRoom(GAMES.muehle.create('ALTER', {}, () => {}))]]), old = rooms.get('ALTER');
  old.game = 'muehle'; old.say(msg`${'Anna'} zieht`);
  const { switchRoom } = createRoomSwitch({ rooms, codes: { retag() {} }, bots: { stop() {} }, onChange() {}, worldOf: () => null, snapshotOf: (r) => r.snapshot(), archive() {}, save() {} });
  const uno = ownRoom(switchRoom(old, GAMES.farbenchaos)); uno.say(msg`${'Anna'} zieht`);
  assert.deepEqual(JSON.parse(JSON.stringify(uno.log)).filter((entry) => /zieht/.test(entry.text)).map((entry) => I18n.message(entry, { game: entry.game || 'farbenchaos' })), ['Anna moves', 'Anna draws']);
});

// ---------- Ganze Partien ----------
const { handText: pokerHand } = pokerChips('en');
/** Alles, was Namen, Eingaben und Zahlen sind: Diese Werte stehen in jeder Sprache gleich im Satz. */
const rawValues = (data) => (Array.isArray(data) ? data.slice(1).flatMap(rawValues) : data?.l ? data.l.flatMap(rawValues) : typeof data === 'string' ? [data] : data?.en ? [data.en] : []);
/** Nach einer 1 zeigt der Browser die Einzahl („1 Punkt“), der Satz des Servers nennt die Mehrzahl. Verglichen wird deshalb ohne dieses eine Wort. */
const withoutOne = (text) => text.replace(/(?<![\d.,/–-])1 (?:\p{Ll}+ )?\p{Lu}[\p{L}-]*/gu, '1');
/** Meldungen einer Ansicht: Sprechblasen, Züge, Verlauf, Ergebnis und was einzelne Spiele daneben zeigen */
function messagesIn(view) {
  const g = view.g || {}, details = (texts, templates) => Object.entries(texts || {}).map(([key, text]) => ({ text, m: templates?.[key] ?? undefined }));
  return [...Object.values(view.acts || {}), ...(view.moves || []).map(({ t: text, m }) => ({ text, m })), ...(view.log || []), ...[view.result, g.card, g.debt && { text: g.debt.reason, m: g.debt.m }, g.spin && { text: g.spin.reason, m: g.spin.m }].filter((x) => x?.text),
    ...details(view.result?.detail, view.result?.detailM), ...details(g.detail, g.detailM), ...details(g.nightLog, g.nightLogM), ...(g.lastDeal?.breakdown || []), ...(g.reveal?.results || []).filter((x) => x.detail).map(({ detail: text, m }) => ({ text, m }))];
}

test('Alle Spiele: jede Meldung einer Partie steht in beiden Sprachen richtig da, für Mitspieler und Zuschauer gleich', (t) => {
  let count = 0;
  const templates = new Set();
  for (const [id, game] of Object.entries(GAMES)) {
    const rng = seedAll(t, 4100 + id.length * 7), r = ownRoom(game.create('REDEN', { turnTime: 0 }, () => {})), checked = new Set();
    r.game = id;
    const host = r.addPlayer('Rot <b>Bank</b>', null); host.connected = true; r.hostId = host.id;
    const seated = Array.from({ length: Math.max(game.minPlayers || 2, BOTS[id] ? 2 : 3) }, (_, i) => {
      if (BOTS[id]) return addBot(r, host.id, botLevels(id, r.variant, r.settings)[0]).id;
      const p = r.addPlayer(`Mensch ${i + 1}`, null); p.connected = true; r.sit(p.id); return p.id;
    });
    const watcher = r.addPlayer('Zuschauer', null).id, options = { game: id, fallback: NONE, words: /^(?:poker|omaha)$/.test(id) ? pokerHand : undefined };
    const check = () => {
      const [own, watching] = [seated[0], watcher].map((viewer) => JSON.parse(JSON.stringify(r.view(viewer))));
      assert.deepEqual([watching.acts, watching.moves, watching.result], [own.acts, own.moves, own.result], id);
      for (const { text, m } of [...messagesIn(own), ...messagesIn(watching)]) {
        const key = JSON.stringify([text, m]);
        if (checked.has(key)) continue;
        checked.add(key); count++; if (m) templates.add(m[0]);
        assert.deepEqual(restored({ text, m }), m ? { text, m } : { text }, `${id}: Die Vorlage sagt etwas anderes als der Satz ${text}`); // also auch nie mehr
        assert.equal(withoutOne(german.message({ text, m })), withoutOne(text));
        const translated = I18n.message({ text, m }, options);
        assert.notEqual(translated, NONE, `${id}: ${text}`);
        const rest = rawValues(m).sort((a, b) => b.length - a.length).reduce((left, value) => left.replaceAll(value || NONE, ''), translated);
        assert.doesNotMatch(rest.replace(NAMES, ''), GERMAN, `${id}: ${text} → ${translated}`);
      }
    };
    r.start(host.id); after(r); check();
    playOut(r, { hostId: host.id, rng, limit: 260, onStep(step) { if (step % 12 === 0) check(); } });
    check();
    assert.ok(checked.size >= 2, `${id}: keine Meldungen gesehen`);
    // Neustart: Verlauf und gesicherte Partie sagen danach dasselbe
    const saved = JSON.parse(JSON.stringify({ room: r.snapshot(), log: r.log, result: r.saveRound?.() ? r.result : null })), back = ownRoom(game.restore(saved.room, () => {}));
    back.loadHistory(saved.log);
    assert.deepEqual(JSON.parse(JSON.stringify([back.log, back.result ?? null])), [saved.log, saved.result], id);
  }
  t.diagnostic(`${count} verschiedene Meldungen aus ${templates.size} Vorlagen in ${Object.keys(GAMES).length} Spielen`);
  assert.ok(count > 3000 && templates.size > 250, `${count} Meldungen, ${templates.size} Vorlagen`);
});
