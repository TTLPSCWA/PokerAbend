// Einige Clients lesen aus dem Zugtext, was passiert ist (Würfelgeräusch bei einer 6, Liste der Ansagen, farbige Treffer).
// Der Text entsteht im Raum. Diese Tests spielen die Züge im echten Raum und prüfen sie mit genau dem Muster, das im Client steht:
// Wer den Wortlaut im Raum oder das Muster im Client ändert, merkt es hier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../games/index.js';
import { ownRoom, rolls } from './helpers/rooms.js';
import { randomFleet } from '../games/schiffe/room.js';
import { atTurn, pokerRoom } from './helpers/poker.js';
import { seedAll, seeded } from './helpers/seeded-random.js';

/** Regulärer Ausdruck aus der Client-Datei: der erste nach der angegebenen Stelle */
function clientPattern(file, place) {
  const source = readFileSync(new URL(`../public/games/${file}`, import.meta.url), 'utf8'), at = source.indexOf(place);
  assert.ok(at >= 0, `${file}: „${place}“ nicht gefunden`);
  const [, pattern, flags] = /\/((?:\\.|[^/\\])+)\/([a-z]*)/.exec(source.slice(at + place.length));
  return new RegExp(pattern, flags);
}
function table(game, settings = {}, names = ['Anna', 'Ben']) {
  const room = ownRoom(GAMES[game].create('TEXTE', { turnTime: 0, ...settings }, () => {}));
  room.game = game;
  const ids = names.map((name) => { const p = room.addPlayer(name, null); p.connected = true; room.sit(p.id); return p.id; });
  return { room, ids, start() { room.start(ids[0]); return room.order; }, texts: () => room.view(ids[0]).moves.map((move) => move.t) };
}

test('Mäxchen: die Liste zeigt Ansagen, Weitergeben, Zweifel und Geltenlassen – das Würfeln nicht', () => {
  const pattern = clientPattern('maexchen/maexchen.js', 'filter: (m) => '), { room, start, texts } = table('maexchen', { blindPass: true, lives: 5 }), [a, b] = start();
  room.roll = rolls(3, 1, 6, 5, 6, 5);
  room.throwDice(a); room.announce(a, 31); room.passBlind(b, 32); room.doubt(a); // Ben hat zu hoch angesagt
  const shown = texts().filter((text) => pattern.test(text));
  assert.deepEqual(shown, ['sagt 31', 'ungesehen: 32', 'zweifelt!']);
  assert.ok(texts().includes('würfelt'));
  const loser = room.currentId, other = loser === a ? b : a;
  room.throwDice(loser); room.announce(loser, 21); room.accept(other);
  assert.deepEqual(texts().filter((text) => pattern.test(text)).slice(3), ['sagt Mäxchen', 'lässt gelten']);
});

test('Mensch ärgere Dich nicht: gewürfelte Augen und das Ziel lösen Klang und Animation aus', () => {
  const pattern = clientPattern('huetchen/experience.js', 'a.text.match('), { room, start, texts } = table('huetchen'), [a] = start();
  room.roll = rolls(6, 1);
  room.throwDice(a);
  assert.equal(texts().at(-1).match(pattern)[1], '6');
  room.move(a, room.options[0]);
  room.pieces[a][0] = room.track - 1;
  room.throwDice(a);
  room.move(a, 0);
  assert.equal(texts().at(-1), 'ins Ziel');
  assert.ok(readFileSync(new URL('../public/games/huetchen/experience.js', import.meta.url), 'utf8').includes("a.text === 'ins Ziel'"));
});

test('Schwimmen: die Liste zeigt jeden Tausch, aber kein Schieben oder Klopfen', (t) => {
  seedAll(t, 1210); // Bekommt beim Geben jemand 31 oder drei Asse, wird sofort neu gegeben und ein anderer fängt an
  const pattern = clientPattern('schwimmen/schwimmen.js', 'filter: (m) => '), { room, start, texts } = table('schwimmen', { passing: true }, ['Anna', 'Ben', 'Cem']), [a, b, c] = start();
  room.hands = { [a]: ['7s', '8h', '9d'], [b]: ['7h', '8d', '9c'], [c]: ['7d', '8c', '9s'] };
  room.middle = ['Ts', 'Qh', '7c'];
  room.swap(a, 0, 0); room.swapAll(b); room.pass(c); room.knock(a);
  assert.deepEqual(texts(), ['tauscht eine', 'tauscht alle drei', 'schiebt', 'klopft!']);
  assert.deepEqual(texts().map((text) => pattern.test(text)), [true, true, false, false]);
});

test('Schiffe versenken: Treffer und versenkte Schiffe bekommen im Protokoll ihre Farbe', () => {
  const source = 'schiffe/schiffe.js', sunk = clientPattern(source, `rows.map((m) => '<li class="' + (`), hit = clientPattern(source, `? 'sunk' : `);
  const { room, start, texts } = table('schiffe', { again: true }), [a, b] = start();
  for (const id of [a, b]) room.place(id, randomFleet(room.fleet(), false, seeded(3)));
  const [ship] = [...room.ships[b]].sort((x, y) => x.size - y.size);
  for (const cell of ship.cells) room.shoot(a, cell);
  const shots = texts().slice(-ship.size);
  assert.deepEqual(shots.map((text) => sunk.test(text)), ship.cells.map((_, i) => i === ship.size - 1));
  assert.deepEqual(shots.map((text) => hit.test(text)), ship.cells.map((_, i) => i < ship.size - 1));
});

test('Poker: die Zeile einer eingeklappten Hand nennt den Gewinner oder die geteilten Töpfe', () => {
  const pattern = clientPattern('poker/poker.js', "e.cat === 'win' && "), { r, host } = pokerRoom(['Anna', 'Ben']);
  const winLines = () => r.log.filter((entry) => entry.cat === 'win').map((entry) => entry.text);
  r.start(host);
  r.act(atTurn(r).id, { type: 'fold' });
  r.table.events.push({ type: 'result', result: { pots: [{ winners: [0, 1], amount: 200, hand: 'Straße' }] } });
  r.flushEvents();
  const lines = winLines();
  assert.equal(lines.length, 2);
  assert.match(lines[0], / gewinnt /);
  assert.match(lines[1], /^Anna & Ben teilen sich 200 mit Straße$/);
  assert.deepEqual(lines.map((text) => pattern.test(text)), [true, true]);
});

test('Kartenspiele: „Zuletzt gelegt“ zeigt gelegte Karten, kein Ziehen', () => {
  const pattern = clientPattern('kit.js', "title: I18n.t('Zuletzt gelegt'), html: lookMoves(S.moves, { filter: (m) => ");
  const { room, start, texts } = table('maumau'), [a, b] = start(), before = texts().length;
  room.pending = 0;
  room.turn = room.order.indexOf(a);
  room.discard = ['8h'];
  room.hands = { [a]: ['9h', 'Kh', 'Qh'], [b]: ['9s', 'Ks', 'Qs'] };
  room.play(a, '9h');
  room.draw(b);
  assert.deepEqual(texts().slice(before).map((text) => pattern.test(text)), [true, false], texts().slice(before).join(' | '));
});
