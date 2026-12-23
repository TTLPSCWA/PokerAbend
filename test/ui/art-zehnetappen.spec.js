// ART-008 Phase 10: Karten mit Papierkante und Glanz, ausgelegte Phasen als echte Kartenreihen, Stapel mit Höhe,
// Tisch mit Struktur. Klassisch, Kurz und Team; die vier Kartenfarben, Joker und Aussetzen bleiben erkennbar.
import { test, expect, openTable, configure } from './card-ux-helpers.js';
import { settled } from './exp-helpers.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { takeShot } from './screens.js';
import { paintCost, expectAffordable } from './paint-cost.js';

const DIR = 'docs/design/art/ART-008';
const capture = (page, info, name) => takeShot(page, info, name, { keep: 'ART_CAPTURE', dir: DIR, projectLast: true, fullPage: false });
const VARIANTS = ['classic', 'short', 'team'];

for (const variant of VARIANTS) {
  test(`ART-008 Phase 10 ${variant}: Karten, Auslagen und Tisch`, async ({ page, browser, app }, info) => {
    test.skip(info.project.name === 'mobil' && variant !== 'classic', 'Handy: Klassisch genügt');
    test.setTimeout(150000);
    const room = await openTable(page, browser, app, info, 'zehnetappen', variant, variant === 'team' ? 4 : 3);
    try {
      // Szene: eigene Phase ausgelegt (Drilling + Folge), gemischte Hand mit Joker und Aussetzen (feste Testkarten).
      await configure(page, app, room.code, { hand: ['y7', 'j0', 'r2', 's0', 'g9', 'b12'], laid: [{ type: 'set', cards: ['r7', 'g7', 'b7'], vals: [7, 7, 7] }, { type: 'run', cards: ['r3', 'g4', 'b5', 'y6'], vals: [3, 4, 5, 6] }] });
      await expect(page.locator('.kg-hand .kc-ze').first()).toBeVisible();
      await settled(page); // Karten und Auslagen sind fertig eingeblendet
      if (process.env.ART_BEFORE) { await capture(page, info, `before-${variant}`); await page.locator('.ze-public').scrollIntoViewIfNeeded(); await settled(page); await capture(page, info, `before-${variant}-laid`); return; }
      await expect(page.locator('.kg-zehnetappen')).toHaveAttribute('data-art-phase10', '');
      // Kartenfront: Glanz auf dem Innenrahmen und mehrlagige Papierkante (keine Bilder aus dem Netz).
      // Karten: Glanz als Hintergrundschicht, mehrlagige Papierkante (an einer ausgelegten Karte).
      const face = await page.locator('.ze-cards .kc-ze').first().evaluate((el) => { const s = getComputedStyle(el); return { gloss: s.backgroundImage, shadow: s.boxShadow }; });
      expect(face.gloss).toMatch(/linear-gradient/);
      expect(face.shadow.split('rgb').length).toBeGreaterThanOrEqual(4);
      // Ausgelegte Phase als Kartenreihe: Karten rücken zusammen, überdecken aber nie die große Zahl.
      const row = await page.locator('.ze-group').nth(1).locator('.ze-cards .kc-ze').evaluateAll((list) => list.map((c) => { const r = c.getBoundingClientRect(), v = c.querySelector('.v').getBoundingClientRect(); return { l: r.left, r: r.right, vl: v.left, vr: v.right }; }));
      expect(row.length).toBe(4);
      for (let i = 1; i < row.length; i++) { expect(row[i].l).toBeLessThan(row[i - 1].r); expect(row[i].l).toBeGreaterThanOrEqual(row[i - 1].vr - 1); }
      // Phasenanzeige als runde Spielsteine, erledigte golden.
      const stones = await page.locator('.ze-progress i').evaluateAll((list) => list.map((i) => ({ r: getComputedStyle(i).borderRadius, done: i.classList.contains('done'), bg: getComputedStyle(i).backgroundImage })));
      expect(stones[0].r).toBe('50%'); expect(stones.find((s) => s.done).bg).toMatch(/radial-gradient/);
      // Tisch mit eigener Struktur.
      expect(await page.locator('.ze-public').evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/\/games\/zehnetappen\/art\/table\.webp/);
      expect(await page.evaluate(() => fetch('/games/zehnetappen/art/table.webp').then((r) => r.status))).toBe(200);
      // Lesbarkeit: Wert und Ecken bleiben sichtbar und groß genug.
      const value = await page.locator('.kg-hand .kc-ze .v').first().evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, o: getComputedStyle(el).opacity }; });
      expect(value.h).toBeGreaterThan(10); expect(Number(value.o)).toBe(1);
      await capture(page, info, `table-${variant}`); await page.locator('.ze-public').scrollIntoViewIfNeeded(); await settled(page); await capture(page, info, `table-${variant}-laid`);
      // Kosten der neuen Optik, während sich alle Karten bewegen
      if (variant === 'classic' && info.project.name === 'desktop') {
        const cost = await paintCost(page, { cards: '.kg-hand .kc-ze, .ze-cards .kc-ze', show: (on) => { const root = document.querySelector('.kg-zehnetappen'); if (on) root.dataset.artPhase10 = ''; else delete root.dataset.artPhase10; } });
        if (process.env.ART_CAPTURE === '1') { mkdirSync(DIR, { recursive: true }); writeFileSync(`${DIR}/fps-desktop.json`, JSON.stringify(cost, null, 2) + '\n'); }
        expectAffordable(cost);
      }
    } finally { await room.close(); }
  });
}
