// ART-009 Skip-Bo: Karten mit Papierkante und Glanz, Bau-, Ablage- und Spielstapel mit sichtbarer Stapelhöhe,
// Werkbank mit Struktur. Klassisch und Team-Variante; die Farbcodierung 1–4 blau, 5–8 grün, 9–12 rot bleibt.
import { test, expect, openTable, configure } from './card-ux-helpers.js';
import { settled } from './exp-helpers.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { takeShot } from './screens.js';
import { paintCost, expectAffordable } from './paint-cost.js';

const DIR = 'docs/design/art/ART-009';
const capture = (page, info, name) => takeShot(page, info, name, { keep: 'ART_CAPTURE', dir: DIR, projectLast: true, fullPage: false });
const VARIANTS = ['classic', 'team'];

for (const variant of VARIANTS) {
  test(`ART-009 Skip-Bo ${variant}: Karten, Stapel und Werkbank`, async ({ page, browser, app }, info) => {
    test.skip(info.project.name === 'mobil' && variant !== 'classic', 'Handy: Klassisch genügt');
    test.setTimeout(150000);
    const room = await openTable(page, browser, app, info, 'stapelrennen', variant, variant === 'team' ? 4 : 3);
    try {
      // Szene mit belegten Baureihen, eigenen Ablagen und Spielstapel (feste Testkarten).
      await configure(page, app, room.code, { hand: [1, 2, 8, 0, 12], build: [3, 1, 7, 11] });
      await expect(page.locator('.kg-hand .kc-st').first()).toBeVisible();
      await settled(page); // Karten und Auslagen sind fertig eingeblendet
      if (process.env.ART_BEFORE) { await capture(page, info, `before-${variant}`); await page.locator('.st-mine').scrollIntoViewIfNeeded(); await settled(page); await capture(page, info, `before-${variant}-mine`); return; }
      await expect(page.locator('.kg-stapelrennen')).toHaveAttribute('data-art-skipbo', '');
      // Kartenfront: Glanz auf dem Innenrahmen und mehrlagige Papierkante (keine Bilder aus dem Netz).
      // Karten: Glanz als Hintergrundschicht, mehrlagige Papierkante (an einer Baureihe, nicht gewählt).
      const face = await page.locator('.st-build .kc-st').first().evaluate((el) => { const s = getComputedStyle(el); return { gloss: s.backgroundImage, shadow: s.boxShadow }; });
      expect(face.gloss).toMatch(/linear-gradient/);
      expect(face.shadow.split('rgb').length).toBeGreaterThanOrEqual(4);
      // Stapelhöhe: Baureihe mit 11 Karten zeigt mehr Kanten als die mit 1 Karte.
      const edges = await page.locator('.st-build').evaluateAll((list) => list.map((b) => ({ depth: b.dataset.depth, n: getComputedStyle(b.querySelector('.kc-st') || b).boxShadow.split('rgb').length })));
      expect(edges.map((e) => e.depth)).toEqual(['1', '0', '3', '3']); // 3, 1, 7, 11 Karten
      expect(edges[3].n).toBeGreaterThan(edges[1].n);
      expect(await page.locator('.st-goal-stock').getAttribute('data-depth')).toBe('2');
      // Werkbank mit eigener Struktur.
      expect(await page.locator('.st-shared').evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/\/games\/stapelrennen\/art\/table\.webp/);
      expect(await page.evaluate(() => fetch('/games/stapelrennen/art/table.webp').then((r) => r.status))).toBe(200);
      // Lesbarkeit: Wert und Ecken bleiben sichtbar und groß genug.
      const value = await page.locator('.kg-hand .kc-st .v').first().evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, o: getComputedStyle(el).opacity }; });
      expect(value.h).toBeGreaterThan(10); expect(Number(value.o)).toBe(1);
      await capture(page, info, `table-${variant}`); await page.locator('.st-mine').scrollIntoViewIfNeeded(); await settled(page); await capture(page, info, `table-${variant}-mine`);
      // Kosten der neuen Optik, während sich alle Karten bewegen
      if (variant === 'classic' && info.project.name === 'desktop') {
        const cost = await paintCost(page, { cards: '.kg-hand .kc-st, .st-build .kc-st', show: (on) => { const root = document.querySelector('.kg-stapelrennen'); if (on) root.dataset.artSkipbo = ''; else delete root.dataset.artSkipbo; } });
        if (process.env.ART_CAPTURE === '1') { mkdirSync(DIR, { recursive: true }); writeFileSync(`${DIR}/fps-desktop.json`, JSON.stringify(cost, null, 2) + '\n'); }
        expectAffordable(cost);
      }
    } finally { await room.close(); }
  });
}
