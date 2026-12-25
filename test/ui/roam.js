// Ein Roboter spielt mit: Er drückt irgendetwas Bedienbares und meldet jeden Bildschirm, auf dem etwas Neues zu sehen ist.
// So kommen auch Phasen und Zustände dran, die es am Anfang einer Partie noch nicht gibt.
/** Was der Roboter in Felder schreibt */
export const TYPED = ['Apfel', 'Boot', 'Zebra', 'Haus'];
const AREAS = '#game-root :is(#kg-main, #kg-dock, #dock, .table-wrap)';

/** Einmal etwas drücken. Die Zufallszahlen kommen vom Test, damit sich ein Lauf mit seinem Startwert wiederholen lässt. */
const press = ({ areas, dice, typed }) => {
  let at = 0;
  const random = () => dice[at++ % dice.length], one = (list) => list[Math.floor(random() * list.length)];
  const usable = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getClientRects().length && !e.matches(':disabled') && !e.closest('[inert]');
  for (const dialog of document.querySelectorAll('dialog[open]')) {
    const buttons = [...dialog.querySelectorAll('button')].filter(usable);
    if (buttons.length && random() < .7) { one(buttons).click(); return true; }
    dialog.close();
  }
  for (const field of document.querySelectorAll(`${areas} :is(input[type=text], input:not([type]), input[type=number], textarea)`)) {
    if (!usable(field) || field.value) continue;
    field.value = field.type === 'number' || field.inputMode === 'numeric' ? String(Math.ceil(random() * 90)) : one(typed);
    for (const type of ['input', 'change']) field.dispatchEvent(new Event(type, { bubbles: true }));
  }
  const leaves = /verlassen|leave|anhalten|pause/i;
  const targets = [...document.querySelectorAll(`${areas} :is(button, [data-g], [role=button])`)].filter((e) => usable(e) && !leaves.test(e.textContent + (e.getAttribute('aria-label') || '')));
  if (!targets.length) return false;
  const target = one(targets), box = target.getBoundingClientRect(), at2 = { bubbles: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
  if (target instanceof SVGElement) for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) target.dispatchEvent(new MouseEvent(type, at2));
  else target.click();
  return true;
};
/** Woran ein neuer Bildschirm zu erkennen ist: an Bauteilen, die es bisher nicht gab, und an der Phase des Spiels */
const parts = (areas) => [...new Set([...document.querySelectorAll(`${areas} *, #game-root #kg-players *`)]
  .filter((e) => e.classList.length && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
  .flatMap((e) => [...e.classList].map((name) => `${e.localName}.${name}`)))]
  .concat(`Phase ${lastState?.phase} ${lastState?.g?.phase ?? lastState?.g?.step ?? ''}`);

/** Was gerade vorn liegt: ein Dialog, die Seitenleiste über dem Tisch, sonst der ganze Tisch. Was dahinter liegt, kommt wieder dran, wenn sie zu ist. */
const front = () => {
  const dialog = [...document.querySelectorAll('dialog:modal')].pop(), panel = [...document.querySelectorAll('#panel, #kg-panel')].find((e) => !e.hidden && getComputedStyle(e).position !== 'relative');
  return dialog ? 'dialog:modal' : panel ? '#' + panel.id : '#game-root';
};

export async function roam(page, { seconds, random, onScreen, others = [] }) {
  const known = new Set(), end = Date.now() + seconds * 1000, dice = () => ({ areas: AREAS, typed: TYPED, dice: Array.from({ length: 12 }, random) });
  let screens = 0;
  while (Date.now() < end) {
    const now = await page.evaluate(parts, AREAS), fresh = now.some((part) => !known.has(part));
    if (fresh) { for (const part of now) known.add(part); await page.waitForTimeout(250); screens++; await onScreen(await page.evaluate(front)); continue; } // bewusst: Einblenden abwarten
    const pressed = await page.evaluate(press, dice());
    for (const other of others) await other.evaluate(press, dice());
    await page.waitForTimeout(pressed ? 130 : 300); // bewusst: so schnell drückt ein Mensch
  }
  return screens;
}
