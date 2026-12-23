// Backlog (games/planned.js): Pflichtfelder, eindeutige IDs, Vollständigkeit der Päckchen, nur das nächste Päckchen auf „next“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, PLANNED, plannedGames, gameEvents } from '../games/index.js';

const CATEGORIES = ['karten', 'wuerfel', 'brett', 'party', 'einzelspieler'];
const PACKAGES = ['4', '5', '6', '7', '7b', '8', '9', 'spaeter', 'gross', 'solo-zukunft'];
const games = PLANNED.filter((e) => e.type !== 'feature');
const features = PLANNED.filter((e) => e.type === 'feature');

function checkGame(g) {
  const w = `${g.id}`;
  assert.match(g.id, /^[a-z0-9-]{1,30}$/, `${w}: id`);
  assert.ok(g.name && g.name.length <= 40 && !/pummel party|machine party/i.test(g.name), `${w}: eigener Name`);
  assert.ok(typeof g.description === 'string' && g.description.length >= 15 && g.description.length <= 200, `${w}: description`);
  assert.ok(CATEGORIES.includes(g.category), `${w}: category`);
  assert.ok(Number.isInteger(g.minPlayers) && Number.isInteger(g.maxPlayers) && g.minPlayers >= 1 && g.minPlayers <= g.maxPlayers && g.maxPlayers <= 18, `${w}: Spielerzahl`);
  assert.ok(Number.isInteger(g.duration) && g.duration > 0 && g.duration <= 180, `${w}: duration`);
  assert.ok(['next', 'planned'].includes(g.status), `${w}: status`);
  assert.ok(PACKAGES.includes(g.paeckchen), `${w}: paeckchen ${g.paeckchen}`);
  assert.ok(Array.isArray(g.rules) && g.rules.length >= 3 && g.rules.length <= 8 && g.rules.every((r) => typeof r === 'string' && r.length >= 15 && r.length <= 260), `${w}: 3–8 Regeln`);
  assert.ok(Array.isArray(g.houseRules) && g.houseRules.every((r) => typeof r === 'string' && r.length >= 5), `${w}: houseRules`);
  assert.match(g.art, /^<svg class="game-art" viewBox="0 0 64 64"[^>]*>.*<\/svg>$/s, `${w}: art`);
  assert.ok(!/<script|on\w+=|href=|<image|<foreignObject/i.test(g.art), `${w}: art ohne Skripte und Bilder`);
  if (g.category === 'party') assert.ok(['A', 'B', 'C'].includes(g.bauart), `${w}: Partyspiele brauchen eine Bauart`);
  else assert.equal(g.bauart, undefined, `${w}: Bauart gibt es nur bei Partyspielen`);
  if (g.vorbild !== undefined) assert.ok(typeof g.vorbild === 'string' && g.vorbild.length > 3, `${w}: vorbild`);
}
function checkFeature(f) {
  assert.match(f.id, /^[a-z0-9-]{1,30}$/);
  assert.ok(f.name && f.type === 'feature' && PACKAGES.includes(f.paeckchen) && ['next', 'planned'].includes(f.status), f.id);
  assert.ok(typeof f.beschreibung === 'string' && f.beschreibung.length >= 30, `${f.id}: beschreibung`);
  assert.ok(!('rules' in f) && !('category' in f), `${f.id}: Funktionen haben keine Spielfelder`);
}

test('Spiel- und Funktions-Einträge haben alle Pflichtfelder', () => {
  assert.equal(games.length, 0, 'BACKLOG-12 hat die letzten drei geplanten Spiele spielbar gemacht');
  assert.equal(features.length, 0, 'Die vier Party-Funktionen sind umgesetzt und aus planned.js entfernt');
  games.forEach(checkGame); features.forEach(checkFeature);
  assert.ok(plannedGames().every((e) => e.type !== 'feature'), 'plannedGames() enthält keine Funktionen');
  assert.equal(plannedGames().length, games.length);
});

// Die Liste ist zurzeit leer. Damit die Prüfregeln für den nächsten Eintrag nicht unbemerkt ausfallen, laufen sie hier an Beispielen.
test('Prüfregeln: ein vollständiger Eintrag besteht, jeder einzelne Fehler fällt auf', () => {
  const game = {
    id: 'beispiel-spiel', name: 'Beispiel', description: 'Ein Beispiel für die Prüfregeln.', category: 'party', bauart: 'A', minPlayers: 2, maxPlayers: 8, duration: 20,
    status: 'planned', paeckchen: 'spaeter', rules: ['Regel eins für das Beispiel.', 'Regel zwei für das Beispiel.', 'Regel drei für das Beispiel.'], houseRules: ['Doppelte Punkte'],
    art: '<svg class="game-art" viewBox="0 0 64 64"><circle r="4"/></svg>',
  };
  const feature = { id: 'beispiel-funktion', name: 'Beispiel', type: 'feature', paeckchen: 'gross', status: 'planned', beschreibung: 'Eine Beispielfunktion für die Prüfregeln.' };
  checkGame(game); checkFeature(feature);
  for (const wrong of [{ id: 'Groß!' }, { name: '' }, { name: 'Pummel Party' }, { description: 'kurz' }, { category: 'sonstiges' }, { minPlayers: 9 }, { duration: 0 }, { status: 'fertig' }, { paeckchen: '99' }, { rules: ['Nur eine Regel im Beispiel.'] },
    { houseRules: null }, { art: '<svg></svg>' }, { art: game.art.replace('<circle', '<script/><circle') }, { bauart: undefined }, { category: 'karten' }, { vorbild: 'x' }]) {
    assert.throws(() => checkGame({ ...game, ...wrong }), assert.AssertionError, JSON.stringify(wrong));
  }
  for (const wrong of [{ id: '' }, { status: 'fertig' }, { beschreibung: 'kurz' }, { rules: [] }]) assert.throws(() => checkFeature({ ...feature, ...wrong }), assert.AssertionError, JSON.stringify(wrong));
});

test('IDs sind eindeutig und kollidieren nicht mit gebauten Spielen oder Spiel-Ereignissen', () => {
  const ids = PLANNED.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'doppelte ID');
  for (const id of ids) {
    assert.ok(!(id in GAMES), `${id} ist schon gebaut – aus planned.js streichen`);
    assert.ok(!gameEvents().includes(id), `${id} ist ein Spiel-Ereignis`);
  }
  assert.equal(new Set(PLANNED.map((e) => e.name)).size, PLANNED.length, 'doppelter Name');
});

test('Alle geplanten Einträge sind umgesetzt; ohne Freigabe kommt keiner dazu', () => {
  assert.deepEqual(PLANNED.map((e) => e.id), []);
});
