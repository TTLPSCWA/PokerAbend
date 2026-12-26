// Mitgelieferte Begriffe der Partyspiele auf Deutsch und Englisch: vollständig, beim Raten gleichwertig, nur für die sichtbar, die sie sehen dürfen.
// Was jemand selbst schreibt, bleibt in jeder Sprache, wie es ist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../games/index.js';
import { WORDS, wordKey } from '../games/drawing.js';
import { CATALOG, ENGLISH, normalize } from '../games/wer-bin-ich/room.js';
import { PARTY_ENGLISH } from '../games/party-english.js';
import { german, germanWords, QUESTION_NAMES } from './german.js';

const NAMES = /^(?:Pumuckl|Bibi Blocksberg|Heidi|Hägar the Horrible|Emil of Lönneberga|Leberkäse|Currywurst|Schnitzel|Türkiye|Bratwurst|The Sams|Asterix|Obelix)$/; // heißen im Englischen auch so
function table(game, names, settings = {}) {
  const room = GAMES[game].create('WORTE', settings, () => {}); room.game = game;
  const ids = names.map((name) => { const p = room.addPlayer(name, null); p.connected = true; room.sit(p.id); return p.id; });
  const watcher = room.addPlayer('Zuschauer', null); watcher.connected = true;
  return { room, ids, watcher: watcher.id };
}

test('Fragen und Aufgaben der Partyspiele: Auf Englisch steht außer Eigennamen kein deutsches Wort darin', () => {
  const texts = Object.values(PARTY_ENGLISH).flatMap((table) => Object.values(table)).flatMap(({ en, unitEn }) => [en, unitEn].filter(Boolean));
  assert.ok(texts.length > 423);
  assert.deepEqual([...new Set(texts.flatMap(germanWords))].filter((word) => !QUESTION_NAMES.includes(word)), []);
});

test('Begriffe: jeder mitgelieferte Begriff hat eine englische Fassung, und kein deutsches Wort bleibt darin stehen', () => {
  const lists = JSON.parse(readFileSync(new URL('../games/wer-bin-ich/begriffe-en.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(lists), Object.keys(CATALOG));
  for (const [cat, { words }] of Object.entries(CATALOG)) assert.equal(lists[cat].length, words.length, cat);
  const all = [...ENGLISH.values()].flat().concat(WORDS.flatMap(([, en]) => en.split('/')));
  assert.ok(all.length > 700);
  assert.deepEqual(all.filter((text) => !text.trim() || text !== text.trim() || german(text) && !NAMES.test(text)), []);
});

test('Wer bin ich: Wer einen anderen Begriff nennt, liegt daneben, auch wenn er in einer Sprache fast gleich klingt; Tippfehler zählen weiter', () => {
  const { room, ids: [a, b, c] } = table('wer-bin-ich', ['Anna', 'Ben', 'Cem'], { mode: 'category', cats: ['tiere'] }), wrong = [];
  const guess = (note, text) => {
    room.english = {}; for (const id of [a, b, c]) room.give(id, note);
    room.solved = []; room.q = room.gv = null; room.sub = 'ask'; room.turn = room.order.indexOf(a);
    room.guess(a, text); return room.solved.includes(a);
  };
  try {
    room.start(a);
    for (const { words } of Object.values(CATALOG)) for (const note of words) {
      for (const name of [note, ...ENGLISH.get(note)]) assert.ok(guess(note, name), `${note}: „${name}“ gilt`);
      for (const other of words) if (other !== note && !ENGLISH.get(note).some((en) => normalize(en) === normalize(other))) for (const name of [other, ENGLISH.get(other)[0]]) if (guess(note, name) && ![note, ...ENGLISH.get(note)].some((text) => normalize(text) === normalize(name))) wrong.push(`${note} ← ${name}`);
    }
    assert.deepEqual(wrong, [], 'gilt als erraten, obwohl es ein anderer Begriff ist');
    assert.equal(guess('Polen', 'Irland'), false); assert.equal(guess('Banane', 'Ananas'), false);
    for (const [note, typo] of [['Elefant', 'Elefannt'], ['Schmetterling', 'Schmeterling'], ['Polen', 'Polandd'], ['Schmetterling', 'buterfly']]) assert.ok(guess(note, typo), `${typo} für ${note}`);
  } finally { room.dispose(); }
});

test('Wer bin ich: Auf einem selbst geschriebenen Zettel zählt der fast gleiche Begriff aus dem Katalog, ein leerer Tipp nie', () => {
  const guess = (note, text, settings = {}, own = []) => {
    const { room, ids: [a, b, c] } = table('wer-bin-ich', ['Anna', 'Ben', 'Cem'], { mode: 'mutual', ...settings });
    try {
      room.custom = own; room.start(a);
      if (room.stage === 'words') { for (const id of [a, b, c]) room.drafts[id] = 'Hase'; room.assignWords(); }
      room.words[a] = note; room.solved = []; room.q = room.gv = null; room.sub = 'ask'; room.turn = room.order.indexOf(a);
      room.guess(a, text); return room.solved.includes(a);
    } finally { room.dispose(); }
  };
  const written = [['Elefanten', 'Elefant'], ['Giraffee', 'Giraffe'], ['Harry Poter', 'Harry Potter'], ['Banane', 'Banana'], ['Schildkröten', 'Schildkröte'], ['Giraffe', 'Giraffen']];
  for (const [note, text] of written) assert.ok(guess(note, text), `${text} für ${note}`);
  for (const [note, text] of [['Polen', 'Irland'], ['Москва', 'Кошка'], ['Москва', '??'], ['東京', '大阪'], ['🦄🦄', '!!']]) assert.equal(guess(note, text), false, `${text} für ${note}: Das entscheiden die anderen`);
  const list = ['Elefanten', 'Opa Heinz', 'Oma Heinz', 'Kermit'];
  assert.ok(guess('Elefanten', 'Elefant', { mode: 'custom' }, list), 'die eigene Liste kennt nur „Elefanten“');
  assert.equal(guess('Opa Heinz', 'Oma Heinz', { mode: 'custom' }, list), false, 'zwei verschiedene von der eigenen Liste');
});

test('Wer bin ich: englischer Zettel für alle, die ihn sehen dürfen, und Raten in beiden Sprachen', () => {
  const { room, ids: [a, b, c], watcher } = table('wer-bin-ich', ['Anna', 'Ben', 'Cem'], { mode: 'category', cats: ['tiere'] });
  try {
    room.start(a);
    const hedgehog = CATALOG.tiere.words.indexOf('Igel');
    for (const [id, text] of [[a, 'Igel'], [b, 'Hase'], [c, 'Eule']]) room.give(id, text);
    assert.ok(hedgehog >= 0);
    assert.deepEqual([room.view(a).g.words[a], room.view(a).g.wordsEn], [null, { [b]: 'Hare', [c]: 'Owl' }], 'der eigene Zettel fehlt in beiden Sprachen');
    assert.ok(!/Igel|Hedgehog/i.test(JSON.stringify(room.view(a))));
    assert.deepEqual(room.view(watcher).g.wordsEn, { [a]: 'Hedgehog', [b]: 'Hare', [c]: 'Owl' });
    room.turn = room.order.indexOf(a);
    room.guess(a, 'the hedgehog');
    assert.deepEqual(room.solved, [a]);
    assert.equal(room.view(a).g.wordsEn[a], 'Hedgehog');
    const said = room.log.find((entry) => entry.text.includes('hat es erraten'));
    assert.ok(said.text.includes('„Igel“') && JSON.stringify(said.m).includes('Hedgehog'));
    room.turn = room.order.indexOf(b);
    room.guess(b, 'Rabbit');
    assert.deepEqual(room.solved, [a, b], 'auch eine zweite englische Bezeichnung gilt');
  } finally { room.dispose(); }
});

test('Wer bin ich: selbst geschriebene Begriffe bekommen keine Übersetzung, auch nicht, wenn sie im Katalog stehen', () => {
  const { room, ids, watcher } = table('wer-bin-ich', ['Anna', 'Ben', 'Cem'], { mode: 'mutual' });
  try {
    room.start(ids[0]);
    for (const id of ids) room.word(id, 'Elefant');
    assert.deepEqual(room.view(watcher).g.wordsEn, {});
    assert.equal(room.view(watcher).g.words[ids[0]], 'Elefant');
  } finally { room.dispose(); }
});

test('Wer bin ich, „Gegenseitig“: Springt der Computer ein, bleiben die geschriebenen Begriffe, und niemand sieht, welcher Zettel von ihm ist', () => {
  for (const how of ['Uhr', 'Host', 'geht']) {
    const { room, ids, watcher } = table('wer-bin-ich', ['Anna', 'Ben', 'Cem', 'Dora'], { mode: 'mutual' }), slow = ids[2], wrote = {};
    try {
      room.start(ids[0]);
      for (const id of ids) if (id !== slow) { wrote[room.targetOf[id]] = `Zettel ${ids.indexOf(id)}`; room.word(id, wrote[room.targetOf[id]]); }
      if (how === 'geht') { delete wrote[slow]; room.remove(slow); } else if (how === 'Host') GAMES['wer-bin-ich'].events.next(room, room.players.get(ids[0]), {}); else room.expire();
      assert.equal(room.stage, 'play', how);
      for (const [target, text] of Object.entries(wrote)) assert.equal(room.words[target], text, how);
      assert.equal(room.order.filter((id) => !wrote[id]).length, 1); assert.ok(room.order.every((id) => room.words[id]));
      for (const id of [...room.order, watcher]) assert.deepEqual(room.view(id).g.wordsEn, {}, how);
    } finally { room.dispose(); }
  }
});

test('Malen & Raten: Begriff in beiden Sprachen nur für die zeichnende Person, jede Bezeichnung zählt, eigene Begriffe bleiben', () => {
  const { room, ids: [artist, one, two], watcher } = table('malen-raten', ['Anna', 'Ben', 'Cem'], { rounds: 1 });
  try {
    room.start(artist);
    assert.equal(room.artist, artist);
    room.cur = room.catalog().find((word) => word.q === 'Taschenlampe');
    assert.deepEqual([room.view(artist).g.prompt, room.view(artist).g.promptEn], ['Taschenlampe', 'Torch']);
    for (const id of [one, two, watcher]) { assert.equal(room.view(id).g.prompt, null); assert.ok(!/Taschenlampe|Torch|Flashlight/.test(JSON.stringify(room.view(id)))); }
    room.answer(one, room.stateKey, 'flashlight');
    assert.deepEqual(room.guessed, [one]);
    room.cur = { id: 'x1', q: 'Omas Kuchen' };
    assert.equal('promptEn' in room.view(artist).g, false);
  } finally { room.dispose(); }
  assert.equal(new Set(WORDS.map(([de]) => wordKey(de))).size, WORDS.length);
  const keys = WORDS.map(([, en]) => en.split('/').map(wordKey));
  assert.deepEqual(keys.flatMap((own, i) => own.filter((key) => keys.some((other, j) => i !== j && other.includes(key)))), [], 'kein englisches Wort passt zu zwei Begriffen');
});

test('Story-Chaos: Sätze vom Computer auf Deutsch und Englisch, Sätze der Mitspieler unverändert', () => {
  const { room, ids: [a, b, c] } = table('story-chaos', ['Anna', 'Ben', 'Cem'], { cycles: 1 });
  try {
    room.start(a);
    room.write(room.currentId, 'Es war einmal ein Igel.', 0, room.roundNo, room.roundKey);
    room.botStep(room.currentId, () => 0);
    assert.deepEqual(room.sentences.map((s) => s.en), [undefined, 'Suddenly a penguin knocked on the door.']);
    assert.equal(room.sentences[1].text, 'Plötzlich klopfte ein Pinguin an die Tür.');
    assert.ok([a, b, c].includes(room.currentId));
  } finally { room.dispose(); }
});
