// Echte Berührungen (über CDP) und Tasten, Felder auf der Zeichenfläche, mitgeschriebene Serverbilder der Echtzeitspiele.
import { expect } from './helpers.js';

const KEYS = { up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' };
const TILT = { up: [0, -34], right: [34, 0], down: [0, 34], left: [-34, 0] };

async function touchDown(page, point) {
  const cdp = await page.context().newCDPSession(page), touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [point]);
  return Object.assign(async () => { try { await touch('touchEnd'); } finally { await cdp.detach(); } }, { moveTo: (x, y) => touch('touchMove', [{ x, y }]) });
}
/** Wischen vom Punkt { x, y } aus um dx und dy, in steps kleinen Schritten. */
export async function swipe(page, { x, y }, { dx = 0, dy = 0, steps = 8 }) {
  const release = await touchDown(page, { x, y });
  for (let i = 1; i <= steps; i++) await release.moveTo(x + dx * i / steps, y + dy * i / steps);
  await release();
}
// Mitte des Elements; der Punkt muss wirklich auf ihm liegen, sonst träfe die Berührung etwas anderes
async function pointOn(target, [dx, dy] = [0, 0]) {
  await target.scrollIntoViewIfNeeded(); await expect(target).toBeVisible();
  const box = await target.boundingBox(), point = { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy };
  expect(await target.evaluate((node, { x, y }) => node.contains(document.elementFromPoint(x, y)), point)).toBe(true);
  return point;
}

/** Element mit dem Finger antippen, mit hold gedrückt halten. Die Rückgabe lässt los. */
export async function touchElement(page, selector, { hold = false } = {}) {
  const release = await touchDown(page, await pointOn(page.locator(selector).first()));
  if (!hold) await release();
  return release;
}

/** Richtung halten: am Rechner die Pfeiltaste, am Handy der Steuerknüppel des Spiels oder sonst seine Richtungstaste. Die Rückgabe lässt los. */
export async function holdDirection(page, direction, touch) {
  if (!touch) { await page.keyboard.down(KEYS[direction]); return () => page.keyboard.up(KEYS[direction]); }
  const stick = page.locator('[data-ex-stick], [data-ws-stick]').first(), tilt = await stick.count() && await stick.isVisible();
  return touchDown(page, tilt ? await pointOn(stick, TILT[direction]) : await pointOn(page.locator(`[data-rt-dir=${direction}]`)));
}

/** Feld auf der Zeichenfläche antippen; cols und rows kommen aus dem Spielstand. share: Anteil der Höhe, den das Spielfeld einnimmt. */
export async function tapCell(page, cell, { cols, rows }, touch, share = 1) {
  const canvas = page.locator('#rt-canvas'), box = await canvas.boundingBox();
  const position = { x: (cell % cols + 0.5) * box.width / cols, y: (Math.floor(cell / cols) + 0.5) * box.height / rows * share };
  if (touch) await canvas.tap({ position }); else await canvas.click({ position });
}

/** Serverbilder mitschreiben: window.wsFrame ist das neueste, window.wsPackets hält die letzten 150. */
export const recordFrames = (page) => page.evaluate(() => {
  window.wsFrame = lastState.g; window.wsPackets = [];
  socket.on('arena', (g) => { wsFrame = g; wsPackets.push(g); if (wsPackets.length > 150) wsPackets.shift(); });
});
/** Neuester bekannter Stand: das letzte Serverbild oder der Raumzustand, falls er neuer ist. */
export const latestFrame = (page) => page.evaluate(() => (!window.wsFrame || lastState.g.runId !== wsFrame.runId || lastState.g.tick >= wsFrame.tick ? lastState.g : wsFrame));
