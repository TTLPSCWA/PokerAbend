// Reproduzierbare lokale Vorher-/Nachher-Bilder; ausschließlich temporäre Testdaten.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { capture } from './capture-page.mjs';

const stage = process.argv[2] || 'after';
if (!['before', 'after'].includes(stage)) throw new Error('Aufruf: node scripts/capture-ui-redesign.mjs before|after');
const root = resolve(import.meta.dirname, '..'), output = join(root, 'artifacts', 'ui-redesign', stage);
mkdirSync(output, { recursive: true });
const errors = [];
await capture(async ({ open }) => {
  for (const [device, width, height] of [['desktop', 1440, 900], ['mobil', 390, 844]]) {
    const { page, context } = await open({ viewport: { width, height }, isMobile: device === 'mobil', hasTouch: device === 'mobil' }, {
      errors, prefs: { sound: false }, beforeLogin: (page) => page.screenshot({ path: join(output, `${device}-login.png`) }),
    });
    await page.screenshot({ path: join(output, `${device}-home.png`), fullPage: true });
    await page.evaluate(() => { location.hash = '#spiele'; }); await page.locator('#games-body [data-id]').first().waitFor();
    await page.screenshot({ path: join(output, `${device}-library.png`), fullPage: true });
    await page.evaluate(() => { location.hash = '#tickets'; }); await page.locator('.ticket-count').waitFor();
    await page.getByRole('button', { name: 'Ticket erstellen', exact: true }).click();
    await page.locator('#ticket-editor').getByLabel('Titel', { exact: true }).fill('Ideen für unseren nächsten Spieleabend');
    await page.locator('#ticket-editor').getByLabel('Beschreibung', { exact: true }).fill('Welche kurzen Spiele passen gut zwischen zwei größeren Runden? Vorschläge sammeln wir hier gemeinsam.');
    await page.locator('#ticket-editor').getByRole('button', { name: 'Ticket erstellen', exact: true }).click();
    await page.locator('.ticket-detail h1').waitFor();
    await page.screenshot({ path: join(output, `${device}-ticket-detail.png`), fullPage: true });
    await page.evaluate(() => { location.hash = '#tickets'; }); await page.locator('.ticket-card').first().waitFor();
    await page.screenshot({ path: join(output, `${device}-tickets.png`), fullPage: true });
    await page.evaluate(() => { location.hash = '#spiele'; }); await page.locator('[data-host="kniffel"]').click();
    await page.locator('#host-form button[type=submit]').click();
    await page.getByRole('button', { name: 'Mitspielen', exact: true }).click();
    for (const event of ['addBot', 'start']) { const r = await page.evaluate((event) => send(event), event); if (!r.ok) throw new Error(r.error); }
    await page.getByRole('button', { name: 'Würfeln', exact: true }).click(); await page.locator('.kn-pick').first().waitFor();
    await page.screenshot({ path: join(output, `${device}-kniffel.png`) });
    if (stage === 'after' && device === 'desktop') {
      await page.evaluate(() => send('closeTable'));
      await page.locator('#hub:not([hidden])').waitFor();
      await page.evaluate(() => { location.hash = '#spiele'; });
      await page.locator('[data-host="poker"]').click();
      await page.locator('#host-form button[type=submit]').click();
      await page.locator('[data-sit]').first().click();
      for (const event of ['addBot', 'start']) { const r = await page.evaluate((event) => send(event), event); if (!r.ok) throw new Error(r.error); }
      await page.setViewportSize({ width: 900, height: 450 });
      await page.screenshot({ path: join(output, 'desktop-poker-landscape.png') });
    }
    await context.close();
  }
  writeFileSync(join(output, 'report.json'), JSON.stringify({ stage, errors, screens: ['login', 'home', 'library', 'tickets', 'ticket-detail', 'kniffel'], temporaryData: true }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`${stage === 'after' ? 13 : 12} Screenshots ohne Browserfehler: ${output}`);
});
