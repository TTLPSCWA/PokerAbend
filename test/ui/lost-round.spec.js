// Nach einem Durchgang zeigen Schwimmen und Würfelpoker, wer verloren hat. Die markierte Zeile gehört in die Liste und nicht über den ganzen Tisch:
// Dort verdeckte sie die Karten der Mitte und die Knöpfe zum Würfeln, Tauschen und Schieben (QC-F-1093).
import { test, expect } from './helpers.js';
import { expectRoomAction as emit } from './room-action.js';
import { mark, nextTick, roomState } from './room-state.js';
import { hostRoom } from './table.js';

const GAMES = {
  schwimmen: { list: '.sw-last', play: (page) => emit(page, 'pass') },
  wuerfelpoker: { list: '.wp-last', play: async (page, { g }) => emit(page, g.throws ? 'stop' : 'throw', g.throws ? {} : { keep: [] }) },
};
test.use({ botDelay: 60, actionTimeout: 10_000 });
for (const [id, { list, play }] of Object.entries(GAMES)) {
  test(`${id}: Nach einem verlorenen Durchgang bleibt der Tisch bedienbar`, async ({ page, app }) => {
    test.setTimeout(90_000);
    await hostRoom(page, app, id, { bots: 2, settings: { turnTime: 0 }, start: true });
    const row = page.locator(`${list} li.lost`).first();
    for (let i = 0; i < 200; i++) { // bis jemand verloren hat und der Mensch wieder dran ist
      await mark(page);
      const s = await roomState(page), shown = await row.count() > 0;
      expect(s.phase, 'die Partie dauert länger als ein Durchgang').toBe('playing');
      if (s.turn !== s.me) await nextTick(page); else if (shown) break; else await play(page, s);
    }
    await expect(row).toBeVisible();
    const [inner, outer] = [await row.boundingBox(), await page.locator(list).boundingBox()];
    expect(inner.y).toBeGreaterThanOrEqual(outer.y - 1); expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1);
    const covered = await page.evaluate(() => {
      const dock = document.querySelector('#kg-dock'), end = dock.getBoundingClientRect().top; // was unter die Leiste gescrollt ist, zählt nicht
      return [...document.querySelectorAll('#kg-dock [data-g]:enabled, .kg-table [data-g]:enabled, #kg-main [data-kit]')].filter((el) => {
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        return r.width && x > 0 && x < innerWidth && y > 0 && y < (dock.contains(el) ? innerHeight : end) && !el.closest('.kg-hand') && !el.contains(document.elementFromPoint(x, y));
      }).map((el) => el.dataset.g || el.dataset.kit);
    });
    expect(covered, 'verdeckte Knöpfe').toEqual([]);
    await page.locator('[data-kit=help]').first().click();
    await expect(page.locator('#help-dlg')).toBeVisible();
  });
}
