// RF-19: Die englischen Wörterbücher laden nur, wenn jemand Englisch liest. Der Wechsel klappt sofort, der erste Bildschirm steht gleich richtig da,
// und ohne Netz bleibt die Seite benutzbar und holt den Wechsel nach. Die Regeln dazu prüft test/i18n-loading.test.js ohne Browser.
import { test, expect, login } from './helpers.js';
import { german } from '../german.js';
import { hostRoom } from './table.js';

const FILES = /\/i18n-(?:en|messages-en|rules-en|admin-en)\.js(?:\?|$)/;
const watch = (page) => { const files = []; page.on('request', (request) => { if (FILES.test(request.url())) files.push(new URL(request.url()).pathname); }); return files; };

test('Auf Deutsch wird kein englisches Wörterbuch geladen, auch nicht am Tisch', async ({ page, app }) => {
  const files = watch(page);
  await hostRoom(page, app, 'maumau', { bots: 1, start: true });
  await page.evaluate(() => { parkRoom(); location.hash = '#einstellungen/anzeige'; });
  await expect(page.locator('#hub-main [data-set]').first()).toBeVisible();
  expect(files).toEqual([]);
  await page.evaluate(() => I18n.select('en')); await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(files.sort()).toEqual(['/i18n-en.js', '/i18n-messages-en.js', '/i18n-rules-en.js']);
  await page.evaluate(() => I18n.select('de')); await page.evaluate(() => I18n.select('en'));
  expect(files, 'geladen wird einmal').toHaveLength(3);
});

test('Wer Englisch gewählt hat, sieht nie zuerst Deutsch', async ({ page, app }) => {
  await login(page, app); await page.evaluate(() => I18n.select('en'));
  // Bei jeder Zeichnung mitschreiben, was zu sehen ist, von der ersten an
  await page.addInitScript(() => {
    window.__seen = new Set();
    const note = () => {
      for (const walker = document.createTreeWalker(document.body || document, NodeFilter.SHOW_TEXT); walker.nextNode();) {
        const el = walker.currentNode.parentElement, text = walker.currentNode.textContent.replace(/\s+/g, ' ').trim();
        if (text && el && !el.closest('script, style, .language-choice, #skip:not(:focus)') && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) window.__seen.add(text); // #skip zeigt sich erst mit dem Fokus
      }
      requestAnimationFrame(note);
    };
    requestAnimationFrame(note);
  });
  await page.reload(); await expect(page.getByRole('heading', { name: 'Game library', exact: true })).toBeVisible();
  const seen = await page.evaluate(() => [...window.__seen]);
  expect(seen).toContain('Game library'); expect(seen.filter(german)).toEqual([]);
});

test('Ohne Netz bleibt die Seite deutsch, sagt Bescheid und wechselt, sobald die Verbindung zurück ist', async ({ page: first, app }) => {
  await login(first, app);
  const page = await first.context().newPage(); await page.goto(app.url); await expect(page.locator('#hub')).toBeVisible(); // eigene Seite: Der Ladefehler steht in ihrer Konsole
  const fail = (route) => route.abort('internetdisconnected');
  await page.route(FILES, fail);
  await page.evaluate(() => { location.hash = '#start'; });
  await page.locator('#hub-language select').selectOption('en');
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de'); await expect(page.locator('#hub-language select')).toHaveValue('de');
  await expect(page.getByRole('heading', { name: 'Spielebibliothek', exact: true })).toBeVisible();
  await page.unroute(FILES, fail);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Game library', exact: true })).toBeVisible();
});
