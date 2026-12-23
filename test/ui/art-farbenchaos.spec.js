// ART-004 UNO: Karten mit Glanz, Papierrand und Kartenkante, Ablage- und Nachziehstapel mit sichtbarer Stapelhöhe,
// Spieltisch mit Struktur. Alle fünf Welten (Classic, Flip, No Mercy, All Wild, Spuknacht) behalten ihre Farben.
import { test, expect, openTable, drawn } from './card-ux-helpers.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { takeShot } from './screens.js';
import { paintCost, expectAffordable } from './paint-cost.js';

const DIR = 'docs/design/art/ART-004';
const capture = (page, info, name) => takeShot(page, info, name, { keep: 'ART_CAPTURE', dir: DIR, projectLast: true, fullPage: false });
const VARIANTS = ['classic', 'flip', 'no-mercy', 'all-wild', 'halloween-ghosthunt'];

for (const variant of VARIANTS) {
  test(`ART-004 UNO ${variant}: Karten, Stapel und Tisch`, async ({ page, browser, app }, info) => {
    test.skip(info.project.name === 'mobil' && !['classic', 'flip'].includes(variant), 'Handy: zwei Welten genügen');
    test.setTimeout(150000);
    const room = await openTable(page, browser, app, info, 'farbenchaos', variant, 3);
    try {
      await expect(page.locator('.kg-hand .kc-fc').first()).toBeVisible();
      await drawn(page);
      if (process.env.ART_BEFORE) { await capture(page, info, `before-${variant}`); return; }
      await expect(page.locator('.kg-farbenchaos')).toHaveAttribute('data-art-uno', '');
      // Kartenfront: Glanz auf dem Innenrahmen und mehrlagige Papierkante (keine Bilder aus dem Netz).
      // Geprüft an der Ablage: Handkarten tragen beim Auswählen eigene Markierungen (Kartenbedienung).
      const face = await page.locator('.kg-discard .kc-fc').first().evaluate((el) => {
        const s = getComputedStyle(el), border = el.querySelector('.fc-card-border');
        return { gloss: border ? getComputedStyle(border).backgroundImage : '', shadow: s.boxShadow };
      });
      expect(face.gloss).toMatch(/gradient/);
      expect(face.shadow.split('rgb').length).toBeGreaterThanOrEqual(4); // mehrere Kartenkanten statt einer
      // Ablagestapel und Nachziehstapel zeigen Stapelhöhe.
      const piles = await page.locator('.kg-piles .kg-pile').evaluateAll((list) => list.map((el) => getComputedStyle(el, '::before').content));
      expect(piles.filter((c) => c && c !== 'none').length).toBeGreaterThanOrEqual(1);
      // Spieltisch mit eigener Struktur.
      expect(await page.locator('.kg-piles').evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/\/games\/farbenchaos\/art\/table\.webp/);
      expect(await page.evaluate(() => fetch('/games/farbenchaos/art/table.webp').then((r) => r.status))).toBe(200);
      // Lesbarkeit: Wert und Ecken bleiben sichtbar und groß genug.
      const value = await page.locator('.kg-hand .kc-fc .v').first().evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, o: getComputedStyle(el).opacity }; });
      expect(value.h).toBeGreaterThan(10); expect(Number(value.o)).toBe(1);
      await capture(page, info, `table-${variant}`);
      // Kosten der neuen Optik, während sich alle Karten bewegen
      if (variant === 'classic' && info.project.name === 'desktop') {
        const cost = await paintCost(page, { cards: '.kg-hand .kc-fc, .kg-discard .kc-fc', show: (on) => { const root = document.querySelector('.kg-farbenchaos'); if (on) root.dataset.artUno = ''; else delete root.dataset.artUno; } });
        if (process.env.ART_CAPTURE === '1') { mkdirSync(DIR, { recursive: true }); writeFileSync(`${DIR}/fps-desktop.json`, JSON.stringify(cost, null, 2) + '\n'); }
        expectAffordable(cost);
      }
    } finally { await room.close(); }
  });
}
