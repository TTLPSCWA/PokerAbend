// Tastaturfokus über das Neuzeichnen hinweg (public/keep-focus.js). Zuerst der Baustein an einer Prüfseite mit gestellter Uhr, danach echte Tische.
/* global draw */ // aus pages/focus/keep-focus-page.js
import { test, expect, login, openRoomPeer, openTestPage } from './helpers.js';
import { expectRoomAction as command } from './room-action.js';
import { hostRoom, openTable, watch, winFourInARow } from './table.js';
import { mark, nextState, roomState } from './room-state.js';

const active = (page) => page.evaluate(() => { const el = document.activeElement; return el === document.body ? null : el.dataset.card || el.id || el.dataset.kitPanel || el.dataset.kit || el.dataset.g || el.textContent.trim(); });
const clicks = (page) => page.evaluate(() => clicks);
async function hold(page, key, times = 5) { for (let i = 0; i < times; i++) await page.keyboard.down(key); await page.keyboard.up(key); }

test.describe('Baustein', () => {
  test.beforeEach(async ({ page, app }) => {
    await login(page, app);
    await page.clock.install(); await openTestPage(page, app, 'focus/keep-focus.html');
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    await page.keyboard.press('Tab'); // ab jetzt ist die Tastatur dran
  });
  const at = (page, value) => page.locator(`[data-card="${value}"]`);

  test('Fokus Neuzeichnen: derselbe Knopf behält den Fokus, auch wenn er ein neues Element ist', async ({ page }) => {
    await at(page, '8h').focus();
    await page.evaluate(() => { window.before = document.activeElement; draw({ cards: ['6h', '7h', '8h', '9h'] }); });
    expect(await active(page)).toBe('8h');
    expect(await page.evaluate(() => before.isConnected)).toBe(false);
    expect(await clicks(page)).toEqual([]);
  });

  test('Fokus Karte gespielt: Er rückt auf die Karte, die jetzt dort liegt, und die gehaltene Taste spielt sie nicht mit', async ({ page }) => {
    await page.evaluate(() => { window.onPlay = (b) => draw({ cards: ['7h', '8h', '9h', 'Th'].filter((c) => !clicks.includes(c) && c !== b.dataset.card) }); });
    await at(page, '8h').focus();
    await hold(page, 'Enter');
    expect(await clicks(page)).toEqual(['8h']);
    expect(['7h', '9h']).toContain(await active(page));
    await page.keyboard.press('Enter'); // zu schnell nach dem Wechsel: gilt noch nicht
    expect(await clicks(page)).toHaveLength(1);
    await page.clock.runFor(400);
    await page.keyboard.press('Enter');
    expect(await clicks(page)).toHaveLength(2);
  });

  test('Fokus gesperrt: Er wartet auf dem Bereich und kehrt zurück, sobald der Knopf wieder geht', async ({ page }) => {
    await at(page, '9h').focus();
    await page.evaluate(() => draw({ off: true }));
    await page.clock.runFor(50);
    await page.evaluate(() => draw());
    await page.clock.runFor(150);
    expect(await active(page), 'kurze Sperre').toBe('9h');
    await page.evaluate(() => draw({ off: true }));
    await page.clock.runFor(300);
    expect(await active(page), 'lange Sperre').toBe('dock');
    await page.evaluate(() => draw());
    await page.clock.runFor(150);
    expect(await active(page)).toBe('9h');
    await page.keyboard.press('Space'); // kam gerade erst zurück
    expect(await clicks(page)).toEqual([]);
    await page.clock.runFor(400);
    await page.keyboard.press('Space');
    expect(await clicks(page)).toEqual(['9h']);
  });

  test('Fokus selbst bewegt: Wer nach dem Wechsel mit Tabulator, Pfeiltaste oder Maus weitergeht, dessen nächste Taste gilt sofort', async ({ page }) => {
    // Pfeiltasten bewegen den Fokus in der Hand wie an den echten Kartentischen
    await page.evaluate(() => addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') document.activeElement.previousElementSibling?.focus(); }));
    const back = async () => { // gesperrt, wieder frei: Der Fokus kommt von selbst auf 9h zurück
      await page.evaluate(() => draw({ off: true })); await page.clock.runFor(300);
      await page.evaluate(() => draw()); await page.clock.runFor(120);
      expect(await active(page)).toBe('9h');
    };
    await at(page, '9h').focus();
    await back(); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    expect(await clicks(page), 'Tabulator').toEqual(['Th']);
    await page.clock.runFor(400); await at(page, '9h').focus();
    await back(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Space');
    expect(await clicks(page), 'Pfeiltaste').toEqual(['Th', '8h']);
    await page.clock.runFor(400); await at(page, '9h').focus();
    await back(); await page.mouse.click(5, page.viewportSize().height - 5); await at(page, '7h').focus(); await page.keyboard.press('Enter');
    expect(await clicks(page), 'Maus').toEqual(['Th', '8h', '7h']);
    // Eine Taste, die den Fokus nicht bewegt, hebt nichts auf
    await page.clock.runFor(400); await at(page, '9h').focus();
    await back(); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
    expect(await clicks(page), 'andere Taste').toHaveLength(3);
  });

  test('Fokus Ergebnis: Wer beim Rundenende noch auf die Leertaste drückt, schließt es nicht, danach und nach eigenem Weitergehen schon', async ({ page }) => {
    const result = '<button type="button" id="closeResult">Schließen</button>';
    const appear = (hidden) => page.evaluate(([more, ms]) => { draw({ more }); KeepFocus.arrive(document.getElementById('closeResult'), ms); }, [result, hidden]);
    /** Drückt im Takt weiter und liefert, nach wie vielen Millisekunden das Ergebnis zuging */
    const closedAfter = async (rhythm, until = 6000) => {
      for (let t = rhythm; t <= until; t += rhythm) {
        await page.clock.runFor(rhythm); await page.keyboard.press('Space');
        if (t === 2 * rhythm) await page.evaluate((more) => draw({ more }), result); // der Server schickt das Ende mehrmals
        if ((await clicks(page)).length) return t;
      }
      return null;
    };
    const fresh = async (hidden) => { await page.clock.runFor(4000); await page.evaluate(() => { clicks.length = 0; }); await at(page, '9h').focus(); await page.clock.runFor(50); await appear(hidden); };
    await fresh(); expect(await closedAfter(1100), 'eine Sekunde später').toBe(1100);
    for (const rhythm of [100, 300, 650]) { await fresh(); expect(await closedAfter(rhythm), `im Takt von ${rhythm} ms`).toBeGreaterThanOrEqual(3000); } // höchstens drei Sekunden, sonst ginge es nie zu
    await fresh(1900); expect(await closedAfter(2500), 'noch unsichtbar hinter einem Highlight').toBe(5000);
    await fresh(); await closedAfter(300, 900); await page.clock.runFor(1050); await page.keyboard.press('Enter'); // kurz innehalten genügt
    expect(await clicks(page)).toEqual(['closeResult']);
    await fresh(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter'); // wer selbst weitergeht, muss nicht warten
    expect(await clicks(page)).toEqual(['Th']);
    await fresh(); await closedAfter(400, 800); // Startet gleich die nächste Runde, gilt die Taste dort sofort, auch wenn das Spiel den Fokus setzt
    await page.evaluate(() => { draw({ more: '<button type="button" id="answer">Antworten</button>' }); document.getElementById('answer').focus(); }); await page.clock.runFor(100); await page.keyboard.press('Enter');
    expect(await clicks(page)).toEqual(['answer']);
  });

  test('Fokus gesperrt: Die Tabulatortaste geht vom Bereich aus weiter, und wer weitergeht, bleibt dort', async ({ page }) => {
    await at(page, '9h').focus();
    await page.evaluate(() => draw({ off: true, more: '<button type="button" id="sort">Sortieren</button>' }));
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('sort');
    await page.evaluate(() => draw({ more: '<button type="button" id="sort">Sortieren</button>' }));
    await page.clock.runFor(500);
    expect(await active(page)).toBe('sort');
    expect(await page.evaluate(() => document.querySelector('#dock').hasAttribute('tabindex')), 'der Bereich ist danach wieder kein Ziel').toBe(false);
  });

  test('Fokus entfernt: Ein Knopf mit anderer Aufgabe bekommt ihn nicht', async ({ page }) => {
    await page.evaluate(() => draw({ more: '<button type="button" data-kit="start">Starten</button><button type="button" data-kit="stand">Zuschauen</button>' }));
    await page.locator('[data-kit=start]').focus();
    await page.evaluate(() => draw({ more: '<button type="button" data-kit="stand">Zuschauen</button>' }));
    await page.clock.runFor(300);
    expect(await active(page)).toBe('dock');
  });

  test('Fokus Seitenleiste und Dialog: Beim Schließen kommt er zurück zu dem Knopf, der sie geöffnet hat', async ({ page }) => {
    await page.locator('[data-kit-panel]').focus();
    await page.evaluate(() => { document.getElementById('panel').hidden = false; });
    await page.locator('[data-kit=close]').focus();
    await page.evaluate(() => { document.getElementById('panel').hidden = true; });
    await expect.poll(() => active(page)).toBe('rules');
    await at(page, '8h').focus();
    await page.evaluate(() => { document.getElementById('ask').showModal(); draw(); }); // der Tisch zeichnet sich hinter dem Dialog neu
    expect(await active(page)).toBe('OK');
    await page.keyboard.press('Escape');
    await expect.poll(() => active(page)).toBe('8h');
  });

  test('Fokus gehaltene Taste: ein Knopf löst einmal aus, ein geöffneter Dialog wird nicht mitbestätigt, Pfeiltasten wiederholen', async ({ page }) => {
    await at(page, '7h').focus();
    await hold(page, 'Enter'); await hold(page, 'Space');
    expect(await clicks(page)).toEqual(['7h', '7h']);
    await page.evaluate(() => { window.onPlay = () => document.getElementById('ask').showModal(); });
    await hold(page, 'Enter');
    expect(await page.evaluate(() => document.getElementById('ask').open)).toBe(true);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { document.activeElement.blur(); window.keys = []; addEventListener('keydown', (e) => keys.push([e.key, e.repeat, e.defaultPrevented])); });
    await hold(page, 'ArrowRight', 3); await hold(page, 'Space', 3);
    expect(await page.evaluate(() => keys)).toEqual([['ArrowRight', false, false], ['ArrowRight', true, false], ['ArrowRight', true, false], [' ', false, false], [' ', true, false], [' ', true, false]]);
  });

  test('Fokus Maus: Wer klickt, dessen Fokus springt beim Neuzeichnen nirgendwohin', async ({ page }) => {
    await at(page, '8h').click();
    await page.evaluate(() => draw());
    await page.clock.runFor(500);
    expect(await active(page)).toBe(null);
  });

  test('Fokus Textfeld: Nimmt die Seite ihn absichtlich weg, bleibt er weg; beim Neuzeichnen bleiben Feld, Text, Schreibmarke und Auswahl', async ({ page }) => {
    const more = '<input id="answer" aria-label="Antwort">';
    // Wie am Tisch: Die Seite merkt sich jede Eingabe und zeichnet das Feld mit dem bisherigen Text neu
    const field = (html) => page.evaluate((html) => {
      window.typed = ''; window.redraw = () => { draw({ more: html }); document.getElementById('answer').value = window.typed; };
      document.addEventListener('input', (e) => { window.typed = e.target.value; }); window.redraw();
    }, html);
    const redraw = () => page.evaluate(() => { const before = document.activeElement; window.redraw(); return before.isConnected; });
    for (const html of [more, '<textarea id="answer" aria-label="Notiz"></textarea>']) {
      await field(html); await page.locator('#answer').focus();
      await page.keyboard.type('Tr'); expect(await redraw()).toBe(false); await page.keyboard.type('e');
      expect(await active(page)).toBe('answer');
      await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await redraw(); await page.keyboard.type('i');
      await expect(page.locator('#answer')).toHaveValue('Tire');
      await page.keyboard.press('Shift+ArrowRight'); await page.keyboard.press('Shift+ArrowRight'); await redraw(); await page.keyboard.type('er');
      await expect(page.locator('#answer'), 'die Auswahl wird überschrieben').toHaveValue('Tier');
    }
    await field('<input id="answer" type="number" aria-label="Einsatz">'); await page.locator('#answer').focus();
    await page.keyboard.type('12'); await redraw(); await page.keyboard.type('5');
    await expect(page.locator('#answer')).toHaveValue('125');
    await page.evaluate((more) => draw({ more }), more);
    await page.locator('#answer').focus();
    await page.evaluate((more) => { document.activeElement.blur(); setTimeout(() => draw({ more }), 50); }, more);
    await page.clock.runFor(600);
    expect(await active(page)).toBe(null);
  });

  test('Fokus Ansicht: Sie folgt dem Fokus, außer man hat sie selbst mit Rad oder Finger woandershin geschoben', async ({ page }) => {
    await page.evaluate(() => {
      Object.assign(document.getElementById('dock').style, { display: 'block', height: '160px', overflow: 'auto' });
      window.long = () => draw({ cards: Array.from({ length: 40 }, (_, i) => `K${i}`), more: '<style>#dock .hand { display: grid; } #dock button { height: 44px; }</style>' }); window.long();
    });
    const top = () => page.evaluate(() => document.getElementById('dock').scrollTop), scroll = (to) => page.evaluate((to) => { document.getElementById('dock').scrollTop = to; }, to);
    await at(page, 'K2').focus(); await page.evaluate(() => window.long());
    const home = await top();
    await scroll(900); await expect.poll(top).toBe(900);
    await page.clock.runFor(50); await page.evaluate(() => new Promise((done) => { document.getElementById('dock').addEventListener('scroll', done, { once: true }); document.getElementById('dock').scrollTop = 901; })); // das Ereignis kommt erst mit dem nächsten Bild
    for (let i = 0; i < 3; i++) await page.evaluate(() => window.long());
    expect([await active(page), await top()]).toEqual(['K2', 901]);
    await page.keyboard.press('Tab'); // weiter mit der Tastatur: Die Ansicht kommt wieder mit
    expect(await active(page)).toBe('K3');
    expect(Math.abs(await top() - home)).toBeLessThan(200);
    const seen = await top(); await page.evaluate(() => window.long());
    expect(await top()).toBe(seen);
  });
});

// ---------- Am echten Tisch ----------
/** Bedienelement mit der Tastatur ansteuern und merken: So zeigt sich danach, ob es wirklich neu gezeichnet wurde. */
async function take(page, selector) {
  await page.keyboard.press('Tab');
  await page.locator(selector).first().focus();
  await page.evaluate(() => { window.__taken = document.activeElement; });
}
const redrawn = (page) => page.evaluate(() => !window.__taken.isConnected);
/** Zählt, was die Seite ab jetzt an den Server schickt. */
async function countSent(page) {
  await page.evaluate(() => { window.__sent = []; const emit = socket.emit.bind(socket); socket.emit = (event, ...rest) => { window.__sent.push(event); return emit(event, ...rest); }; });
  return (event) => page.evaluate((event) => window.__sent.filter((x) => x === event).length, event);
}

test.describe('Tisch', () => {
  test.use({ seed: 11 });

  for (const late of [false, true]) test(`Tastatur Handy: Nach „Senden“ auf der Bildschirmtastatur bleibt sie zu, am Computer bleibt der Fokus am Tisch${late ? ', auch wenn der neue Stand nach der Bestätigung kommt' : ''}`, async ({ page, app }, info) => {
    await hostRoom(page, app, 'schaetzmeister', { name: 'Anna', bots: 2, start: true });
    if (late) await page.evaluate(() => { const handlers = socket.listeners('state'); socket.off('state'); socket.on('state', (...state) => setTimeout(() => handlers.forEach((handle) => handle(...state)), 60)); });
    const field = page.locator('#pk-in'), touch = info.project.name === 'mobil';
    if (touch) await field.tap(); else await field.focus();
    await page.keyboard.type('42'); await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => lastState.g.mine ?? null)).not.toBe(null);
    await page.waitForTimeout(500); // bewusst: Negativnachweis, der Fokus darf auch nach dem nächsten Neuzeichnen nicht zurückkommen
    expect(await page.evaluate(() => (document.activeElement === document.body ? 'nirgends' : document.activeElement.matches('input, textarea') ? 'Eingabefeld' : 'Tisch'))).toBe(touch ? 'nirgends' : 'Eingabefeld');
  });

  test('Tastatur Blackjack: Setzt jemand anderes, während man seinen Einsatz tippt, stimmt die Zahl trotzdem', async ({ page, app, browser }) => {
    const table = await openTable(page, app, browser, 'blackjack', { guests: ['Ben'] }), [ben] = table.others, field = page.locator('[data-g="amount"]');
    await command(page, 'start');
    await field.click(); await field.press('ControlOrMeta+a'); await page.keyboard.type('1'); // noch unter dem Mindesteinsatz
    await field.evaluate((el) => { window.__taken = el; });
    await ben.locator('[data-g="bet"]').click();
    await expect.poll(() => redrawn(page)).toBe(true);
    await page.keyboard.type('25');
    await expect(field).toHaveValue('125'); await expect(page.locator('[data-g="bet"]')).toHaveText('Setzen: 125');
    await page.locator('[data-g="bet"]').click(); // gleich aus dem Feld heraus
    await expect.poll(() => page.evaluate(() => lastState.g.bets[lastState.you.id])).toBe(125);
    await table.close();
  });

  for (const [game, id, settings] of [['schlagfertig', '#pk-in'], ['wer-bin-ich', '#wb-in', { mode: 'mutual' }], ['wortjagd', '#ch-word']]) test(`Tastatur ${game}: Setzt sich jemand dazu oder wechselt die Sprache, bleibt der halb getippte Text stehen`, async ({ page, app, browser }) => {
    const table = await openTable(page, app, browser, game, { guests: ['Ben', 'Cem'], settings }), { watcher, close } = await watch(page, app, browser), field = page.locator(id);
    const redraw = async (cause) => { await field.evaluate((el) => { window.__taken = el; }); await cause(); await expect.poll(() => redrawn(page)).toBe(true); };
    await command(page, 'start');
    await field.click(); await page.keyboard.type('Hal');
    await redraw(() => watcher.locator('#kg-dock [data-kit="sit"]').click());
    await page.keyboard.type('lo');
    await expect(field).toHaveValue('Hallo');
    await redraw(() => page.evaluate(() => I18n.select('en')));
    await expect(field).toHaveValue('Hallo');
    if (game === 'schlagfertig') await expect(page.locator('#pk-len')).toHaveText('5');
    await close(); await table.close();
  });

  test('Tastatur Mau-Mau: Züge der anderen, die eigene gespielte Karte und eine gehaltene Taste', async ({ page, app, browser }) => {
    const table = await openTable(page, app, browser, 'maumau', { guests: ['Ben'] });
    try {
      await expectStart(page);
      const [ben] = table.others, sent = await countSent(page);
      // Ben zieht: Der Tisch zeichnet sich neu, die Tastatur bleibt auf „Sortieren“
      const benPasses = async () => { if ((await roomState(page)).turn === (await roomState(page)).me) return; await command(ben, 'draw'); if (await ben.evaluate(() => lastState.turnId === lastState.you.id)) await command(ben, 'pass'); };
      if ((await roomState(page)).turn === (await roomState(page)).me) { await command(page, 'draw'); await command(page, 'pass'); }
      await take(page, '#kg-dock [data-kit=sort]');
      await mark(page); await benPasses(); await nextState(page);
      expect(await redrawn(page)).toBe(true);
      await expect(page.locator('#kg-dock [data-kit=sort]')).toBeFocused();
      // Eigener Zug: eine Karte ohne Sonderregel, die Taste bleibt liegen
      await expect.poll(async () => { const s = await roomState(page); return s.turn === s.me; }).toBe(true);
      const card = await page.evaluate(() => lastState.g.playable.find((c) => !/^[J78]/.test(c)) ?? null);
      expect(card, 'spielbare Karte bei diesem Startwert').not.toBeNull();
      await take(page, `#kg-dock [data-card="${card}"]`);
      for (let i = 0; i < 6; i++) { await page.keyboard.down('Enter'); await page.evaluate(() => new Promise(requestAnimationFrame)); }
      await page.keyboard.up('Enter');
      await expect.poll(async () => (await roomState(page)).turn).not.toBe((await roomState(page)).me);
      expect(await sent('play')).toBe(1);
      await expect(page.locator('#kg-dock')).toBeFocused(); // alle Karten sind gesperrt, der Fokus wartet auf der Leiste
      await benPasses();
      await expect(page.locator('#kg-dock [data-g=card]:focus')).toHaveCount(1); // und kehrt mit dem eigenen Zug zu den Karten zurück
      expect(await sent('play')).toBe(1);
    } finally { await table.close(); }
  });

  test('Tastatur Rundenende: Der Fokus geht zum Ergebnis, die gehaltene Taste startet keine neue Runde, Escape schließt es', async ({ page, app, browser }) => {
    const table = await openTable(page, app, browser, 'viergewinnt', { guests: ['Ben'] });
    try {
      await expectStart(page);
      await winFourInARow(table.pages);
      await command(page, 'start'); // zweite Runde: jetzt gewinnt der Zug mit der Tastatur
      const ids = await Promise.all(table.pages.map(async (p) => (await roomState(p)).me)), first = table.pages[ids.indexOf((await roomState(page)).turn)], other = table.pages.find((p) => p !== first);
      for (let i = 0; i < 3; i++) { await command(first, 'drop', { col: 0 }); await command(other, 'drop', { col: 1 }); }
      await expect.poll(async () => (await roomState(first)).turn).toBe((await roomState(first)).me);
      const sent = await countSent(first);
      await first.evaluate(() => new MutationObserver((_, o) => { // ein neuer Tastendruck, sobald das Ergebnis da ist
        if (!document.querySelector('.kg-over')) return;
        const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }), button = document.activeElement; o.disconnect(); button.dispatchEvent(e);
        window.early = [button.dataset.kit, e.defaultPrevented];
      }).observe(document.body, { childList: true, subtree: true }));
      await take(first, '[data-g=col][data-c="0"]');
      for (let i = 0; i < 25; i++) { await first.keyboard.down('Enter'); await first.evaluate(() => new Promise(requestAnimationFrame)); }
      await first.keyboard.up('Enter');
      await expect(first.locator('.kg-over .btn:focus')).toHaveCount(1);
      expect((await roomState(first)).phase).toBe('over');
      expect(await sent('drop')).toBe(1); expect(await sent('start')).toBe(0);
      expect(await first.evaluate(() => early), 'das Ergebnis nimmt noch keine Taste an').toEqual(['closeResult', true]);
      await first.keyboard.press('Escape');
      await expect(first.locator('.kg-over')).toHaveCount(0);
    } finally { await table.close(); }
  });

  test('Tastatur Seitenleiste, Rückfrage und Sprache: Der Fokus kommt zurück, auch wenn sich der Tisch dahinter ändert', async ({ page, app, browser }) => {
    const table = await openTable(page, app, browser, 'maumau', { guests: ['Ben'] });
    try {
      const [ben] = table.others, change = async (action) => { await mark(page); await command(ben, action); await nextState(page); };
      const host = page.locator('#kg [data-kit-panel=host]'), close = page.locator('#kg-panel .icon-btn');
      await take(page, '#kg [data-kit-panel=host]');
      await page.keyboard.press('Enter');
      await close.focus(); await page.keyboard.press('Enter');
      await expect(host).toBeFocused();
      await page.keyboard.press('Enter');
      const fresh = page.locator('#kg-panel [data-kit=newGame]');
      await fresh.focus(); await change('stand');
      await expect(fresh).toBeFocused(); // Ben steht auf, die Leiste zeichnet sich neu
      await page.keyboard.press('Enter');
      await expect(page.locator('#dlg-cancel')).toBeFocused();
      await change('sit'); // während der Rückfrage noch einmal
      await page.keyboard.press('Escape');
      await expect(fresh).toBeFocused();
      // Rückfrage ohne Gefahr: „Wechseln“ ist vorausgewählt. Die gehaltene Taste darf sie nur öffnen.
      await page.locator('#kg-panel [data-switch-game]').focus();
      for (let i = 0; i < 6; i++) { await page.keyboard.down('Enter'); await page.evaluate(() => new Promise(requestAnimationFrame)); }
      await page.keyboard.up('Enter');
      await expect(page.locator('#dlg')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#kg-panel [data-switch-game]')).toBeFocused();
      expect((await roomState(page)).code).toBe(table.code);
      await page.keyboard.press('Escape');
      await expect(host).toBeFocused();
      // Sprache: Die Auswahl selbst und jeder andere Knopf behalten den Fokus
      await page.locator('#kg [data-kit-panel=me]').focus(); await page.keyboard.press('Enter');
      const language = page.locator('#kg-panel [data-language]');
      await language.focus(); await language.selectOption('en');
      await expect(page.locator('#kg-panel-title')).toHaveText('Me');
      await expect(language).toBeFocused();
      await take(page, '#kg-dock [data-kit=stand]');
      await page.evaluate(() => I18n.select('de')); // in einem zweiten Tab umgestellt
      await expect(page.locator('#kg-dock [data-kit=stand]')).toHaveText('Zuschauen');
      expect(await redrawn(page)).toBe(true);
      await expect(page.locator('#kg-dock [data-kit=stand]')).toBeFocused();
      // Verbindung weg und wieder da
      await page.evaluate(() => socket.disconnect()); await expect(page.locator('#offline')).toBeVisible();
      await mark(page); await page.evaluate(() => socket.connect()); await nextState(page);
      await expect(page.locator('#kg-dock [data-kit=stand]')).toBeFocused();
    } finally { await table.close(); }
  });

  test('Tastatur Startseite und Tisch: Zurück und Vor landen dort, wo man war, die Tischliste nimmt den Fokus nicht weg', async ({ page, app, browser }) => {
    await login(page, app);
    await page.evaluate(() => { location.hash = '#spiele'; });
    await take(page, '[data-host=maumau]');
    await page.keyboard.press('Enter');
    await page.locator('#host-form button[type=submit]').focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#kg-main')).toBeFocused(); // neue Ansicht: am Anfang des Tisches
    await page.locator('#kg-dock [data-kit=sit]').focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#kg-dock [data-kit=stand]')).toBeVisible();
    await page.locator('#kg-dock [data-kit=stand]').focus();
    await page.goBack();
    await expect(page.locator('#hub')).toBeVisible();
    await expect(page.locator('[data-host=maumau]')).toBeFocused();
    await page.goForward();
    await expect(page.locator('#kg-dock [data-kit=stand]')).toBeFocused();
    // Offene Tische: Ein zweiter kommt dazu, während die Tastatur auf dem ersten steht
    const context = await browser.newContext(), third = await browser.newContext(), other = await context.newPage();
    try {
      await login(other, app, 'Ben');
      await other.evaluate(() => { location.hash = '#tische'; });
      const join = other.locator(`[data-join="${(await roomState(page)).code}"]`).first();
      await expect(join).toBeVisible();
      await other.keyboard.press('Tab'); await join.focus();
      const cards = await other.locator('[data-tables] .table-card').count();
      await hostRoom(await third.newPage(), app, 'viergewinnt', { name: 'Carla' });
      await expect(other.locator('[data-tables] .table-card')).toHaveCount(cards + 1);
      await expect(join).toBeFocused();
    } finally { await context.close(); await third.close(); }
  });

  test('Tastatur „Zum Inhalt springen“: erster Halt auf jeder Seite, führt an Navigation und Kopfleiste vorbei, in beiden Sprachen', async ({ page, app }) => {
    await login(page, app);
    const skip = page.locator('#skip'), inside = (area) => page.evaluate((area) => !!document.activeElement.closest(area), area);
    const jump = async (area) => {
      await page.evaluate(() => { document.activeElement.blur(); document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); }); // wie nach dem Laden
      await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
      expect(await skip.evaluate((e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e; }), 'zu sehen').toBe(true);
      await page.keyboard.press('Enter');
      await expect(page.locator(area)).toBeFocused();
      await page.keyboard.press('Tab');
      expect(await inside(area)).toBe(true);
    };
    await expect(skip).toHaveText('Zum Inhalt springen');
    const hash = await page.evaluate(() => location.hash);
    await jump('#hub-main');
    expect(await page.evaluate(() => location.hash), 'die Startseite bleibt, wo sie war').toBe(hash);
    await hostRoom(page, app, 'viergewinnt', { bots: 1, start: true });
    await page.evaluate(() => I18n.select('en'));
    await expect(skip).toHaveText('Skip to content');
    await expect(page.locator('#kg-main')).toHaveAttribute('aria-label', 'Game table');
    await jump('#kg-main');
  });

  test('Tastatur Poker: Ein Kürzel gilt gehalten nur einmal, Alt+F gehört dem Browser, der Fokus bleibt am Tisch', async ({ page, app, browser }) => {
    const code = await hostRoom(page, app, 'poker', { sit: { seat: 0 }, settings: { turnTime: 0 } });
    const { page: ben, context } = await openRoomPeer(browser, app, { code, name: 'Ben' });
    try {
      await command(ben, 'sit', { seat: 1 });
      await command(page, 'start');
      const mine = () => page.evaluate(() => !!lastState.legal);
      if (!await mine()) { await command(ben, 'action', { type: 'call', id: 'a1' }); await expect.poll(mine).toBe(true); }
      const sent = await countSent(page);
      await page.keyboard.press('Alt+f');
      expect(await sent('action')).toBe(0);
      const street = () => page.evaluate(() => lastState.hand.street), before = await street();
      await page.keyboard.down('c');
      await expect.poll(mine).toBe(false);
      for (let i = 0; i < 40 && !(await mine()); i++) {
        await page.keyboard.down('c'); // die Taste liegt weiter, während Ben an der Reihe ist
        if (await ben.evaluate(() => !!lastState.legal)) await command(ben, 'action', { type: await ben.evaluate(() => (lastState.legal.canCheck ? 'check' : 'call')), id: 'b' + i });
      }
      for (let i = 0; i < 5; i++) await page.keyboard.down('c');
      await page.keyboard.up('c');
      expect(await street()).not.toBe(before);
      expect(await sent('action')).toBe(1);
      await take(page, '#dock [data-act=fold]');
      await page.evaluate(() => applyRoomView(structuredClone(lastState))); // derselbe Stand noch einmal, wie nach einer Regung eines Zuschauers
      expect(await redrawn(page)).toBe(true);
      await expect(page.locator('#dock [data-act=fold]')).toBeFocused();
      expect(await sent('action')).toBe(1);
    } finally { await context.close(); }
  });
});
const expectStart = async (page) => { await command(page, 'start'); await expect.poll(async () => (await roomState(page)).phase).toBe('playing'); };
