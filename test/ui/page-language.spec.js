// Die Regeln des Sprachrundgangs (page-language.js) an vorgegebenen Zuständen statt an zufälligen Würfen: Welche Meldung darf beim Umschalten
// stehen bleiben, welche nicht? Der Rundgang selbst ist language-audit.spec.js, das ganze Wörterbuch prüft ../page-language.test.js.
import { test, expect } from './helpers.js';
import { GAMES } from '../../games/index.js';
import { FIELDS } from '../../games/kniffel/room.js';
import { settled } from './exp-helpers.js';
import { germanTexts, leftovers, read } from './page-language.js';
import { holdStates } from './room-state.js';
import { drawn, hostRoom } from './table.js';

const TABLE = '#game-root, dialog[open]', OWN = ['Wolfgang'];
/** Was der Spielraum nach diesem Eintrag an den Platz schickt: { text, m, n } */
function entered(dice, field) {
  const room = GAMES.kniffel.create('WURF', { turnTime: 0 }, () => {});
  try {
    for (const name of ['Anna', 'Ben']) { const p = room.addPlayer(name, null); p.connected = true; room.sit(p.id); room.hostId ??= p.id; }
    room.start(room.hostId);
    const id = room.currentId;
    Object.assign(room, { dice, rolls: 1 }); room.score(id, field);
    expect(FIELDS).toContain(field);
    return JSON.parse(JSON.stringify(room.view(id).acts[id]));
  } finally { room.dispose(); }
}
/** Zeigt je Platz eine Meldung (die letzte ist „fresh“), liest Englisch und schaltet auf Deutsch um wie der Rundgang */
async function switched(page, messages) {
  await page.evaluate(async (messages) => {
    await I18n.select('en');
    const acts = Object.fromEntries(lastState.players.slice(0, messages.length).map((p, i) => [p.id, { ...messages[i], n: 100 + i }]));
    current.onState({ ...lastState, acts });
  }, messages);
  const shown = () => page.locator('#kg :is(.kp-act, .ks-bubble)').allTextContents(), english = await shown();
  await settled(page);
  const german = await germanTexts(page, TABLE, OWN), before = await read(page, TABLE);
  await page.evaluate(() => I18n.select('de')); await settled(page);
  return { english, german, before, deutsch: await shown() };
}

test('Kniffel: „Kniffel!“ heißt in beiden Sprachen so, jede andere Meldung am Platz muss beim Umschalten wechseln', async ({ page, app }) => {
  await hostRoom(page, app, 'kniffel', { name: 'Wolfgang', settings: { turnTime: 0 }, bots: 3, start: true });
  await drawn(page); await holdStates(page);

  const real = [entered([3, 3, 3, 1, 2], 'threes'), entered([2, 2, 5, 5, 5], 'fullHouse'), entered([1, 2, 2, 4, 6], 'largeStraight'), entered([5, 5, 5, 5, 5], 'kniffel')];
  const { english, german, before, deutsch } = await switched(page, real);
  expect(deutsch).toEqual(['Dreier 9', 'Full House 25', 'Große Straße gestrichen', 'Kniffel!']);
  expect(english).toEqual(['Threes 9', 'Full house 25', 'Large straight crossed out', 'Kniffel!']);
  expect(german, 'kein Deutsch auf der englischen Seite').toEqual([]);
  expect(await leftovers(page, TABLE, before, OWN, 'kniffel')).toEqual([]);
  expect(await leftovers(page, TABLE, before, OWN, 'schocken'), 'nur bei Kniffel erlaubt').toEqual([expect.stringMatching(/^„Kniffel!“ \((?:kp-act|ks-bubble) fresh\) bleibt auf Deutsch englisch$/)]);

  // Gegenprobe: Eine Meldung ohne deutsche Fassung fällt am selben Platz weiter auf, auch wenn „Kniffel!“ darin vorkommt
  const wrong = ['Threes 9', 'Nice throw!', 'Kniffel! Nice throw', 'Kniffel'], next = await switched(page, wrong.map((text) => ({ text })));
  expect(next.deutsch).toEqual(wrong);
  const reported = (await leftovers(page, TABLE, next.before, OWN, 'kniffel')).join('\n');
  for (const text of wrong.slice(0, 3)) expect(reported).toContain(`„${text}“`);
  expect(reported.split('\n')).toHaveLength(3); // „Kniffel“ allein ist der Name des Spiels
});

test('Nach einer 1 steht an diesen Tischen die Einzahl, auf Deutsch und auf Englisch', async ({ page, app }) => {
  /** Zeigt den veränderten Stand in beiden Sprachen und liefert den Text des Tischs, Leerraum zusammengefasst */
  const shown = async (change) => {
    await page.evaluate(change);
    const texts = {};
    for (const language of ['de', 'en']) { await page.evaluate((language) => I18n.select(language), language); texts[language] = (await page.locator('#kg').innerText()).replace(/\s+/g, ' '); }
    return texts;
  };
  await hostRoom(page, app, 'schocken', { bots: 1, start: true }); await drawn(page); await holdStates(page);
  const pub = await shown(() => current.onState({ ...lastState, players: lastState.players.map((p) => ({ ...p, deckel: 1 })), g: { ...lastState.g, stack: 1 } }));
  expect(pub.de).toMatch(/\b1 Deckel in der Mitte/i); expect(pub.en).toMatch(/\b1 coaster in the middle/i); expect(pub.en).toMatch(/\b1 token\b/i); expect(pub.en).not.toMatch(/\b1 (?:tokens|coasters)/i);

  await page.goto(app.url); await hostRoom(page, app, 'sortierstation', { bots: 1, start: true }); await drawn(page); await holdStates(page);
  const score = await shown(() => current.onState({ ...lastState, g: { ...lastState.g, mine: { pts: 1, ok: true } } }));
  expect(score.de).toContain('Deine Wertung: 1 Punkt '); expect(score.en).toContain('Your score: 1 point ');

  await page.goto(app.url); await hostRoom(page, app, 'staedtehandel', { bots: 2, start: true }); await drawn(page); await holdStates(page);
  const island = await shown(() => current.onState({ ...lastState, turnId: lastState.you.id, players: lastState.players.map((p) => ({ ...p, knights: 1 })), g: { ...lastState.g, stage: 'roadbuilding', roadsLeft: 1, dev: ['ritter'] } }));
  for (const text of ['1 Ritter', 'noch 1 Straße gratis', '1 Karte']) expect(island.de).toContain(text);
  for (const text of ['1 knight', '1 free road left', '1 Card']) expect(island.en).toContain(text);
  expect(island.en).not.toMatch(/\b1 (?:knights|free roads|Cards)/);
});
