// V2-09 Sicherheitsdurchgang: Kein Leck fremder Karten, Würfel, Rollen oder Geheimnisse in Spieleransichten – automatisch für ALLE registrierten Spiele.
// Verfahren (Differenztest): Für zwei Mitspieler P und Q wird die Spielansicht (view.g) an mehreren Punkten einer echten, von Bots gespielten Runde verglichen.
// Privat ist, was in P's Ansicht an einem Pfad steht, wo Q etwas anderes sieht. Diese Werte dürfen weder in Q's noch in der Zuschaueransicht
// an einem Pfad auftauchen, an dem sich die Ansichten unterscheiden (an öffentlichen, bei P und Q gleichen Pfaden dürfen sie stehen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { nextBot } from '../server/bots.js';
import { stepBot } from '../server/bot-play.js';
import { seeded, setup, audit, PUBLIC_PATHS, MUST_HAVE_SECRETS, secretsSeen } from './helpers/leak-audit.js';
import { seedAll } from './helpers/seeded-random.js';

for (const game of Object.values(GAMES)) {
  test(`Kein Leck privater Daten in den Ansichten: ${game.name}`, (t) => {
    seedAll(t, 1234 + game.id.length * 7);
    const { r, ids, spectator } = setup(game);
    const names = [...r.players.values()].map((p) => p.name).concat([...r.players.keys()]);
    r.start(r.hostId);
    const problems = [];
    secretsSeen.current = 0;
    const rng = seeded(7);
    const check = (label) => {
      for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) if (i !== j) {
        try { problems.push(...audit(label, r, ids[i], ids[j], spectator, names)); } catch (error) { problems.push(`${label}: Ansicht nicht berechenbar (${error.message})`); }
      }
    };
    check('Start');
    for (let step = 0; step < 60; step++) {
      const id = nextBot(r);
      if (!id) break;
      stepBot(r, id, { rng });
      if (step % 4 === 3) check(`Schritt ${step + 1}`);
    }
    check('Ende der Prüfung');
    const unique = [...new Set(problems)].filter((p) => !(PUBLIC_PATHS[game.id] || []).some((x) => p.includes(x)));
    assert.deepEqual(unique.slice(0, 8), [], `${game.id}: ${unique.length} mögliche Lecks`);
    if (MUST_HAVE_SECRETS.includes(game.id)) assert.ok(secretsSeen.current > 0, `${game.id}: der Test hat keine privaten Daten gefunden (läuft leer)`);
  });
}

// ---- Gegenprobe: Der Test erkennt ein absichtlich eingebautes Leck ----
test('Gegenprobe: ein eingebautes Leck (fremde Hand in der Ansicht) wird erkannt', () => {
  const { r, ids, spectator } = setup(GAMES.maumau);
  r.start(r.hostId);
  const original = r.gameView.bind(r);
  r.gameView = (id) => ({ ...original(id), verraten: r.hands[ids.find((x) => x !== id)] });
  const names = [...r.players.values()].map((p) => p.name).concat([...r.players.keys()]);
  const found = audit('Gegenprobe', r, ids[0], ids[1], spectator, names);
  assert.ok(found.length > 0, 'das eingebaute Leck blieb unentdeckt');
});

// ---- Werwolf und Exploding-Deck: gezielte Prüfung der oben ausgenommenen Pfade ----
test('Werwolf: Lebende sehen nur die eigene Rolle, nie die Rollenliste oder das Nachtprotokoll; Zuschauer sehen weder noch', (t) => {
  const rng = seedAll(t, 3), { r, spectator } = setup(GAMES.werwolf);
  r.start(r.hostId);
  let living = 0, dead = 0;
  for (let step = 0; r.phase === 'playing'; step++) {
    assert.ok(step < 200, 'die Partie endet nicht');
    for (const id of r.order) {
      const g = r.view(id).g;
      assert.equal(g.role, r.roles[id], 'die eigene Rolle');
      if (!r.alive.has(id)) { dead++; continue; } // Tote sehen alle Rollen: Regel, kein Leck
      assert.equal(g.roles ?? null, null, 'Lebende sehen keine Rollenliste'); assert.equal(g.nightLog ?? null, null, 'Lebende sehen kein Nachtprotokoll');
      living++;
    }
    const watch = r.view(spectator).g;
    for (const key of ['role', 'roles', 'nightLog']) assert.equal(watch[key] ?? null, null, `Zuschauer: ${key}`);
    const id = nextBot(r);
    if (id) stepBot(r, id, { rng }); else r.next(r.hostId); // am Tag beendet der Host die Diskussion
  }
  assert.ok(living > 20 && dead > 0, `zu wenig geprüft: ${living} lebende, ${dead} tote Ansichten`);
});
test('Exploding-Deck: die Ansicht enthält nur die eigene Hand, bei anderen nur Anzahlen', () => {
  const { r, ids: [me, other], spectator } = setup(GAMES['exploding-deck']);
  r.start(r.hostId);
  assert.deepEqual(r.view(me).g.hand, r.hands[me]); assert.equal(r.view(spectator).g.hand ?? null, null);
  for (const viewer of [me, spectator]) {
    const { hand: _own, ...open } = r.view(viewer).g, entry = JSON.stringify(open.people?.[other] ?? open.people?.find?.((p) => p.id === other) ?? {});
    assert.ok(!/"hand"|"kind"/.test(entry), 'bei Mitspielern stehen keine Karten');
    for (const card of r.hands[other]) assert.ok(!JSON.stringify(open).includes(JSON.stringify(card)), 'fremde Karte in der Ansicht');
  }
});
