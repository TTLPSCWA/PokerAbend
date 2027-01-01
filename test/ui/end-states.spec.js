// Spielende und kurze Effekte ohne Zufall: Der Test spielt jedes Spiel mit Bots und festem Startwert im eigenen Prozess zu Ende und zeigt der Seite
// nur den letzten Übergang. Die Uhr für setTimeout steht dabei, deshalb bleiben Zustände stehen, die sonst nach 1 bis 3 s weg sind (Werwolf 3.50.1).
// Immer: Spiele mit Erlebnis-Paket. Alle anderen mit A11Y_AUDIT=1 und einmal pro Woche (docs/langzeit-qa.md).
import { readFileSync } from 'node:fs';
import { GAMES } from '../../games/index.js';
import { BOTS } from '../../games/bots.js';
import { addBot } from '../../server/bots.js';
import { EXPERIENCES } from '../../public/games/experience-index.js';
import { after, playOut } from '../helpers/play.js';
import { seedAll } from '../helpers/seeded-random.js';
import { test, expect } from './helpers.js';
import { REPEATED, contrastProblems } from './a11y-measure.js';
import { selection } from './long-audit.js';
import { holdStates } from './room-state.js';
import { drawn, hostRoom } from './table.js';

const OWN_TABLE = ['poker', 'omaha']; // eigene Oberfläche, geprüft in release-regressions.spec.js
const only = selection('A11Y_GAMES');
const ids = Object.keys(GAMES).filter((id) => BOTS[id] && !OWN_TABLE.includes(id) && only(id));

/** Entstehen nur im echten letzten Schritt (Felder sind dann gesperrt) und kommen dort ohnehin dran */
const ONLY_AT_THE_END = { schach: ['matt'] };

/** Die letzte Ansicht der laufenden Partie und die erste danach, gesehen vom Gastgeber */
function lastStep(id, seed) {
  const undo = [], rng = seedAll({ after: (f) => undo.push(f) }, seed), game = GAMES[id];
  const short = Object.fromEntries((game.options || []).filter((o) => o.type === 'number' && ['rounds', 'cycles', 'matchPoints', 'pointsToWin'].includes(o.key)).map((o) => [o.key, o.min])); // kurze Partien
  const room = game.create('ENDE1', { turnTime: 0, ...short }, () => {}); room.game = id;
  try {
    const host = room.addPlayer('Gastgeber', null); host.connected = true; room.hostId = host.id;
    const seats = Array.from({ length: Math.max(game.minPlayers || 2, Math.min(4, game.maxPlayers || 4)) }, () => addBot(room, host.id).id), me = seats[0];
    room.start(host.id); after(room);
    const views = [], look = () => { const view = JSON.parse(JSON.stringify(room.view(me))); view.hostId = me; view.you.isHost = true; if (view.phase === 'over' && views.at(-1)?.phase === 'over') return; if (view.phase === 'playing') views.length = 0; views.push(view); };
    look();
    const { outcome } = playOut(room, { hostId: room.hostId, rng, limit: 2500, onStep: look });
    look();
    expect([outcome, views.map((v) => v.phase)], `${id} ist zu Ende gespielt`).toEqual(['over', ['playing', 'over']]);
    return views;
  } finally { room.dispose?.(); for (const f of undo) f(); }
}
/** Effekte, die nur über data-xp am Tisch oder an einem Bereich wirken, aus der Stildatei des Spiels. Endliche Animationen sind für die Aufnahme am Ende. */
const effects = (id) => (EXPERIENCES.includes(id) ? [...new Set([...readFileSync(`public/games/${id}/experience.css`, 'utf8').matchAll(/([^\s,{}>]*)\[data-xp='([\w-]+)'\]/g)].map((m) => `${m[1] || '.kp'}|${m[2]}`))].map((x) => x.split('|')).filter(([, name]) => !ONLY_AT_THE_END[id]?.includes(name)) : []);

for (const id of ids) test.describe(() => {
  test.skip(process.env.A11Y_AUDIT !== '1' && !EXPERIENCES.includes(id), 'Ohne Erlebnis-Paket nur im langen Lauf; mit A11Y_AUDIT=1 aktivieren.');
  test(`Spielende ${id}: Texte und Knöpfe bleiben lesbar, auch während des Effekts`, async ({ page, app }) => {
    test.setTimeout(90_000);
    const [before, over] = lastStep(id, 4711), found = [], check = async (where) => {
      // Endliche Bewegungen auf ihren Endstand, damit Messung und Aufnahme denselben Moment zeigen
      await page.evaluate(() => { for (const a of document.getAnimations()) if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish(); });
      found.push(...(await contrastProblems(page, '#game-root', { skip: REPEATED })).map((text) => `${where}: ${text}`));
    };
    await hostRoom(page, app, id); await drawn(page); await holdStates(page);
    await page.evaluate(() => {
      // Alles ab 200 ms läuft erst, wenn der Test die Uhr weiterdreht
      const real = window.setTimeout, stop = window.clearTimeout, waiting = new Map(); let now = 0, last = 1e6;
      window.setTimeout = (f, ms = 0, ...rest) => { if (ms < 200) return real(f, ms, ...rest); waiting.set(++last, { at: now + ms, run: () => f(...rest) }); return last; };
      window.clearTimeout = (key) => { waiting.delete(key); stop(key); };
      window.advance = (ms) => { for (const end = now + ms; ;) { const next = [...waiting].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) { now = end; return; } waiting.delete(next[0]); now = next[1].at; next[1].run(); } };
      window.present = (view) => { view.code = session.code; lastState = view; current.onState(view); };
    });
    await page.evaluate((view) => window.present(view), before);
    for (const [selector, name] of effects(id)) {
      const shown = await page.evaluate(([selector, name]) => { const all = document.querySelectorAll(selector); for (const e of all) e.dataset.xp = name; return all.length; }, [selector, name]);
      if (shown) await check(`Effekt „${name}“`);
      await page.evaluate((selector) => { for (const e of document.querySelectorAll(selector)) delete e.dataset.xp; }, selector);
    }
    await page.evaluate((view) => window.present(view), over);
    await check('Moment des Spielendes');
    await page.evaluate(() => window.advance(6000));
    await expect(page.locator('#kg .kg-over')).toBeVisible();
    await check('Ergebnis');
    await page.locator('#kg [data-kit=closeResult]').evaluate((e) => e.click());
    await expect(page.locator('#kg .kg-over')).toHaveCount(0);
    await check('Tisch nach dem Ergebnis');
    expect([...new Set(found)], id).toEqual([]);
  });
});
