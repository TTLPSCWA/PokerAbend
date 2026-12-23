import { test, expect } from './helpers.js';
import { roomState } from './room-state.js';
import { openTable, hostRoom } from './table.js';
import { takeShot } from './screens.js';
import { expectRoomAction as ok } from './room-action.js';
const resultShot = (page, info, game) => takeShot(page, info, 'result', { keep: 'BACKLOG05_CAPTURE', dir: `docs/design/screenshots/${game}` });
test.describe(() => {
  test.use({ botDelay: 60 }); // nur das Ende zählt; Reaktions- und Zugfristen bleiben echt
  test('Exploding-Deck: two real easy worker bots finish a complete normal game and show the survivor result', async ({ page, app }, info) => {
    test.setTimeout(180000);
    await hostRoom(page, app, 'exploding-deck', { sit: false });
    for (let i = 0; i < 2; i++) await ok(page, 'addBot', { difficulty: 'easy' });
    await ok(page, 'settings', { reactionSecs: 3, turnTime: 3 });
    await ok(page, 'start');
    await expect.poll(() => page.evaluate(() => lastState.phase), { timeout: 165000, intervals: [250] }).toBe('over');
    await expect(page.locator('.kg-over')).toBeVisible();
    expect(await page.evaluate(() => lastState.result.winners.length)).toBe(1);
    await resultShot(page, info, 'exploding-deck');
  });
});
// Beide Enden einer Runde: Ein Mensch ist der Doppelagent und rät den Ort, oder der Bot ist es und wird enttarnt.
for (const { seed, humanSpy } of [{ seed: 1, humanSpy: true }, { seed: 3, humanSpy: false }]) test.describe(() => {
  test.use({ seed });
  test(`Doppelagent: a bot and two real human views end with ${humanSpy ? 'the guessed place' : 'the exposed bot'} and show the final totals`, async ({ page, app, browser }, info) => {
    test.setTimeout(90000);
    const { others: [other], close } = await openTable(page, app, browser, 'doppelagent', { guests: ['Ben'], settings: { rounds: 1 } });
    try {
      await ok(page, 'addBot'); await ok(page, 'start'); await expect(other.locator('.da-secret')).toBeVisible();
      const secrets = await Promise.all([page, other].map((p) => p.evaluate(() => lastState.g.secret)));
      expect(secrets.some((secret) => secret.spy)).toBe(humanSpy);
      const { key, revision } = (await roomState(page)).g;
      if (humanSpy) {
        const place = secrets.find((secret) => !secret.spy).location.de, spy = secrets[0].spy ? page : other;
        await ok(spy, 'guess', { key, revision, location: (await roomState(spy)).g.locations.find((l) => l.de === place).id });
      } else {
        await ok(page, 'accuse', { key, revision, target: (await roomState(page)).players.find((p) => p.bot).id });
        await expect.poll(async () => (await roomState(other)).g.stage).toBe('vote');
        await ok(other, 'agentVote', { key, voteId: (await roomState(other)).g.vote.id, agree: true });
      }
      await expect.poll(async () => (await roomState(page)).g.stage).toBe('reveal'); await expect(page.locator('.da-reveal')).toBeVisible();
      await ok(page, 'next'); await expect(page.locator('.kg-over')).toBeVisible();
      expect(await page.evaluate(() => Object.values(lastState.result.points).some((n) => n > 0))).toBe(true);
      if (humanSpy) await resultShot(page, info, 'doppelagent');
    } finally { await close(); }
  });
});
