// Bildschirmgrößen und Bildnachweise der Browser-Tests an einer Stelle.
import { mkdirSync } from 'node:fs';
import { expect } from './helpers.js';
import { resize } from './responsive-measure.js';

/** Die sechs Größen, die jede Spielansicht bestehen muss (docs/design/RESPONSIVE.md): Rechner, Tablet hoch, zwei Handys, Handy quer. */
export const SCREENS = [[1920, 1080], [1440, 900], [768, 1024], [390, 844], [360, 800], [900, 450]];
export const PHONES = [[390, 844], [360, 800]];

/** Kein seitliches Überlaufen der Seite. */
export const fitsWidth = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

/** Berechnete Schrift- und Hintergrundfarbe eines Elements, für contrast(...colours) aus test/helpers/contrast.js. */
export const textColours = (locator) => locator.evaluate((node) => { const { color, backgroundColor } = getComputedStyle(node); return [color, backgroundColor]; });

/** Die Aktionsleiste liegt vollständig im Fenster. */
export async function expectDockInView(page, selector = '#kg-dock') {
  const dock = await page.locator(selector).boundingBox(), height = page.viewportSize().height;
  expect(dock.y).toBeGreaterThanOrEqual(0); expect(dock.y + dock.height).toBeLessThanOrEqual(height + 1);
}

/** Nacheinander alle Größen einstellen: wartet je Größe auf das fertige Layout, prüft die Breite und ruft check('1920x1080', { width, height }) auf. */
export async function eachScreen(page, check = async () => {}, screens = SCREENS) {
  for (const [width, height] of screens) {
    await resize(page, { width, height });
    expect(await fitsWidth(page), `${width}×${height} ohne seitliches Überlaufen`).toBe(true);
    await check(`${width}x${height}`, { width, height });
  }
}

/**
 * Bildnachweis: landet im Ausgabeordner des Tests. Nur mit gesetzter Umgebungsvariable keep (nicht 0) bleibt er dauerhaft unter dir.
 * name: Dateiname ohne Endung; das Projekt (desktop, mobil) steht davor, mit projectLast dahinter, mit project: false gar nicht.
 * jpeg: Qualität, falls JPEG statt PNG; onlyKept: ohne keep gar kein Bild aufnehmen.
 */
export async function takeShot(target, info, name, { keep, dir, jpeg, fullPage = true, projectLast = false, project = true, onlyKept = false } = {}) {
  const kept = !['', '0', undefined].includes(process.env[keep]), type = jpeg ? 'jpeg' : 'png', file = `${name}.${jpeg ? 'jpg' : 'png'}`;
  if (!kept && onlyKept) return null;
  let path = info.outputPath(file.replaceAll('/', '-'));
  if (kept) {
    mkdirSync(dir, { recursive: true });
    path = `${dir}/${!project ? file : projectLast ? file.replace(/(?=\.\w+$)/, `-${info.project.name}`) : `${info.project.name}-${file}`}`;
  }
  await target.screenshot({ path, type, ...(jpeg ? { quality: jpeg } : {}), ...(fullPage ? { fullPage } : {}) });
  return path;
}
