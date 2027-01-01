// Barrierefreiheit an der gezeichneten Seite messen: Namen, Tastatur, Fokusrahmen, Kontrast, Ansagen und Bewegung.
// Ersetzt keine Prüfung mit einem echten Screenreader. Was gemessen wird und welche Ausnahmen gelten: docs/barrierefreiheit.md
/** Beim Kontrast ausgenommen: Die Zahl in der Kartenecke wiederholt die große in der Mitte, und Figuren stehen auf ihrem Feld oder hintereinander. */
export const REPEATED = '.kc .cr, .life-field, .life-car';
const FOCUSABLE = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [contenteditable=true]';

// ---------- Kontrast ----------
const collectTexts = ({ rootSelector, skip }) => {
  const measured = window.measuredTexts = []; // für unchangedTexts
  const root = document.querySelector(rootSelector), canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = (color) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const name = (e) => e.localName + [...e.classList].slice(0, 2).map((c) => '.' + c).join(''), texts = [];
  // Deckt ein Bauteil etwas zu? Ein Schleier über dem ganzen Tisch tut das nicht, er gehört zum Hintergrund.
  const covers = (e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return rgba(c.backgroundColor)[3] >= .5 || c.backgroundImage !== 'none' && b.width * b.height < innerWidth * innerHeight / 4; };
  // elementFromPoint soll auch sehen, was keine Klicks annimmt
  const reveal = document.createElement('style'); reveal.textContent = '* { pointer-events: auto !important }'; document.head.append(reveal);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.data.trim(), box = node.parentElement;
    if (!text || !box.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) continue;
    if (/^[\p{Emoji_Presentation}\s]+$/u.test(text)) continue; // Emojis bringen ihre Farben mit
    // Schmuck und Gesperrtes nimmt WCAG 1.4.3 aus
    if (box.closest('script, style, .sr-only, #toast, [aria-hidden=true], :disabled, [aria-disabled=true]') || skip && box.closest(skip)) continue;
    const svg = box instanceof SVGElement, s = getComputedStyle(box), color = rgba(svg ? s.fill : s.webkitTextFillColor || s.color);
    let opacity = 1; const groups = [], clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
    for (let p = box; p; p = p.parentElement) {
      const c = getComputedStyle(p), dimmed = /brightness\(([\d.]+)\)/.exec(c.filter); opacity *= Number(c.opacity);
      if (Number(c.opacity) < 1) groups.unshift([p, Number(c.opacity)]); // von außen nach innen
      if (dimmed) for (const k of [0, 1, 2]) color[k] = Math.min(255, Math.round(color[k] * dimmed[1])); // der Filter trifft auch die Schrift
      if (p === document.body || c.overflow === 'visible') continue;
      const b = p.getBoundingClientRect(), x = b.left + p.clientLeft, y = b.top + p.clientTop;
      clip.l = Math.max(clip.l, x); clip.t = Math.max(clip.t, y); clip.r = Math.min(clip.r, x + (p.clientWidth || b.width)); clip.b = Math.min(clip.b, y + (p.clientHeight || b.height));
    }
    const range = document.createRange(); range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      const l = Math.max(r.left, clip.l), t = Math.max(r.top, clip.t), right = Math.min(r.right, clip.r), b = Math.min(r.bottom, clip.b);
      if (right - l < 3 || b - t < Math.max(5, r.height * .6)) continue; // halb aus dem Bild gescrollt
      // Liegt etwas darüber, etwa eine feste Leiste, gehört die Stelle zu measureText (responsive-measure.js)
      if ([.1, .5, .9].some((x) => [.2, .5, .8].some((y) => {
        for (const above of document.elementsFromPoint(l + (right - l) * x, t + (b - t) * y)) {
          if (above.contains(box) || box.contains(above)) return false;
          if (!above.closest('svg') && covers(above)) return true;
        }
        return false;
      }))) continue;
      const scale = svg && box.getScreenCTM ? Math.abs(box.getScreenCTM().a) || 1 : 1;
      // Ein deutlicher Rand oder Schatten um die Zeichen zählt wie ihr Hintergrund
      const edge = svg ? (s.paintOrder.startsWith('stroke') && parseFloat(s.strokeWidth) >= 2 ? rgba(s.stroke) : null) : s.paintOrder.startsWith('stroke') && parseFloat(s.webkitTextStrokeWidth) >= 1 ? rgba(s.webkitTextStrokeColor) : ((shadow) => (shadow && +shadow[2] >= 1 ? rgba(shadow[1]) : null))(/^(rgba?\([^)]+\)) 0px 0px (\d+)px.*,.*,/.exec(s.textShadow));
      measured.push({ node, data: node.data, at: `${Math.round(r.left)} ${Math.round(r.top)}`, index: [...range.getClientRects()].findIndex((x) => x.left === r.left && x.top === r.top) });
      groups.forEach(([e], i) => { e.dataset.a11yGroup = i + 1; });
      texts.push({ groups: groups.map(([, share]) => share), text: text.slice(0, 30), where: `${name(box)} in ${name(box.parentElement)}`, rect: [l, t, right, b].map(Math.round), color, edge, opacity, large: parseFloat(s.fontSize) * scale >= (Number(s.fontWeight) >= 700 ? 18.66 : 24) });
    }
  }
  reveal.remove();
  return texts;
};
/** Welche Texte stehen nach der Aufnahme noch genauso da? Mitspieler ziehen weiter: Ist ein Schild inzwischen weg oder verrutscht, zeigt das Bild etwas anderes. */
const unchangedTexts = () => window.measuredTexts.map(({ node, data, at, index }) => {
  if (!node.isConnected || node.data !== data) return false;
  const range = document.createRange(); range.selectNodeContents(node); const r = range.getClientRects()[index];
  return !!r && `${Math.round(r.left)} ${Math.round(r.top)}` === at;
});
/** images: das Bild ohne Schrift, danach je Ebene eines ohne die durchscheinenden Bauteile ab dieser Ebene */
const judgeTexts = async ({ texts, images }) => {
  const [ctx, ...behind] = await Promise.all(images.map(async (image) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + image; await img.decode();
    const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0); return ctx;
  })), img = ctx.canvas;
  const linear = Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const light = (r, g, b) => .2126 * linear[r] + .7152 * linear[g] + .0722 * linear[b], ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05), found = new Map();
  for (const { rect: [l, t, r, b], color, edge, opacity, groups, large, text, where } of texts) {
    const w = Math.min(r, img.width) - l, h = Math.min(b, img.height) - t, need = large ? 3 : 4.5;
    if (w < 2 || h < 2) continue;
    const { data } = ctx.getImageData(l, t, w, h), below = groups.map((_, j) => behind[j].getImageData(l, t, w, h).data), alpha = color[3], all = [], step = 4 * Math.max(1, Math.floor(data.length / 6000));
    // Ein durchscheinendes Bauteil mischt seine Schrift mit dem, was hinter ihm liegt, nicht mit seiner eigenen Fläche
    for (let i = 0; i < data.length; i += step) { const mix = [0, 1, 2].map((k) => Math.round(groups.reduce((c, share, j) => c * share + below[j][i + k] * (1 - share), color[k]) * alpha + data[i + k] * (1 - alpha))); all.push(ratio(light(...mix), light(data[i], data[i + 1], data[i + 2]))); }
    all.sort((x, y) => x - y);
    const best = Math.max(all[all.length >> 1], edge && edge[3] > .6 ? ratio(light(...color.slice(0, 3)), light(...edge.slice(0, 3))) : 0);
    if (best < need) found.set(where, `Kontrast ${best.toFixed(2)} statt ${need}: „${text}“ (${where}${opacity < 1 ? `, Deckkraft ${opacity.toFixed(2)}` : ''})`);
  }
  return [...found.values()];
};
async function contrastOnce(page, rootSelector, skip) {
  const texts = await page.evaluate(collectTexts, { rootSelector, skip });
  const style = await page.addStyleTag({ content: '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}#toast{visibility:hidden!important}' });
  const shot = async () => (await page.screenshot({ animations: 'disabled', scale: 'css' })).toString('base64'), images = [await shot()];
  for (let j = 1; j <= Math.max(0, ...texts.map((t) => t.groups.length)); j++) { // clip-path statt opacity: keine weiche Rückkehr
    const hidden = await page.addStyleTag({ content: `[data-a11y-group="${j}"]{clip-path:inset(100%)!important}` });
    images.push(await shot()); await hidden.evaluate((s) => s.remove());
  }
  await style.evaluate((s) => { s.remove(); for (const e of document.querySelectorAll('[data-a11y-group]')) delete e.dataset.a11yGroup; });
  const still = await page.evaluate(unchangedTexts);
  // Die Bildpunkte wertet eine leere Seite aus, damit die Seite unter Prüfung davon nichts merkt
  const judge = await page.context().newPage();
  try { return await judge.evaluate(judgeTexts, { texts: texts.filter((_, i) => still[i]), images }); } finally { await judge.close(); }
}
/** Text, der sich zu wenig vom gezeichneten Hintergrund abhebt (WCAG 1.4.3). Gemessen am Bild ohne Schrift, also auch auf Verläufen und Bildern. */
export async function contrastProblems(page, rootSelector, { skip = '' } = {}) {
  const first = await contrastOnce(page, rootSelector, skip);
  if (!first.length) return [];
  await page.waitForTimeout(700); // bewusst: Was gerade erst einblendet, ist danach gut zu lesen
  const place = (text) => text.replace(/^.* \((.*?)(, Deckkraft .*)?\)$/, '$1'), again = new Set((await contrastOnce(page, rootSelector, skip)).map(place));
  return first.filter((text) => again.has(place(text)));
}

// ---------- Tastatur und Namen ----------
/** Bedienelemente und Bilder ohne Namen, so wie sie der Browser an Hilfsmittel meldet (nur Chromium) */
async function nameProblems(page, rootSelector) {
  const cdp = await page.context().newCDPSession(page), roles = new Set(['button', 'link', 'textbox', 'searchbox', 'combobox', 'checkbox', 'switch', 'slider', 'spinbutton', 'radio', 'tab', 'menuitem', 'option', 'img', 'image', 'dialog', 'alertdialog', 'progressbar', 'meter']);
  try {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree'), found = [];
    for (const node of nodes) {
      if (node.ignored || !roles.has(node.role?.value) || (node.name?.value || '').trim()) continue;
      const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: node.backendDOMNodeId }).catch(() => ({}));
      if (!object) continue;
      const { result } = await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, arguments: [{ value: rootSelector }], returnByValue: true, functionDeclaration: 'function(root){return this.closest&&this.closest(root)?this.outerHTML.slice(0,140):""}' });
      if (result.value) found.push(`ohne Namen (${node.role.value}): ${result.value}`);
    }
    return found;
  } finally { await cdp.detach(); }
}
const keyboardProblems = async ({ rootSelector, FOCUSABLE }) => {
  const root = document.querySelector(rootSelector), found = new Set(), kinds = new Set();
  const seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && e.getClientRects().length > 0;
  const name = (e) => `${e.localName}${e.id ? '#' + e.id : ''}${[...e.classList].slice(0, 3).map((c) => '.' + c).join('')}`;
  const said = (e) => `${name(e)} „${(e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 24)}“`;
  const usable = (e) => seen(e) && !e.matches(':disabled') && !e.closest('[inert]');
  // Mitspieler ziehen während der Messung weiter: Geht dabei ein Dialog oder das Ergebnis auf, gehört der Rest des Tisches nicht mehr dazu.
  const behind = (e) => { const top = [...document.querySelectorAll('dialog:modal')].pop(); return !e.isConnected || !usable(e) || !!top && !top.contains(e); };
  const controls = [...root.querySelectorAll(FOCUSABLE)].filter((e) => usable(e) && e.tabIndex >= 0);
  // Nur mit der Maus zu bedienen (WCAG 2.1.1)
  const other = (e) => e.closest(FOCUSABLE) || e.closest('label') || e.querySelector(FOCUSABLE);
  for (const e of root.querySelectorAll('[data-g], [data-kit], [data-act], [data-do], [role=button], [onclick]')) if (usable(e) && !other(e)) found.add(`nicht mit der Tastatur erreichbar: ${name(e)}`);
  for (const e of root.querySelectorAll('*')) if (seen(e) && getComputedStyle(e).cursor === 'pointer' && getComputedStyle(e).pointerEvents !== 'none' && !other(e) && getComputedStyle(e.parentElement).cursor !== 'pointer') found.add(`sieht anklickbar aus, ist es für die Tastatur aber nicht: ${name(e)}`);
  for (const e of controls) if (e.tabIndex > 0) found.add(`drängt sich in der Tabulator-Reihenfolge vor: ${said(e)}`); // WCAG 2.4.3
  const ids = new Map(); for (const e of document.querySelectorAll('[id]')) if (seen(e)) ids.set(e.id, (ids.get(e.id) || 0) + 1);
  for (const [id, n] of ids) if (n > 1) found.add(`id doppelt: ${id}`);
  // Felder auf gezeichneten Karten zeigen den Fokus an ihren Formen
  const shapes = (e) => (e instanceof SVGElement ? [...e.querySelectorAll('*')].map((x) => { const s = getComputedStyle(x); return [s.stroke, s.strokeWidth, s.strokeDasharray, s.fill, s.opacity].join(); }).join() : '');
  const look = (e) => { const s = getComputedStyle(e), ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0; return { ring: ring ? `${s.outlineColor} ${s.outlineWidth}` : '', other: s.boxShadow + shapes(e) }; };
  const at = [scrollX, scrollY], scrolled = [...document.querySelectorAll('*')].filter((e) => e.scrollTop || e.scrollLeft).map((e) => [e, e.scrollLeft, e.scrollTop]);
  for (const e of controls) {
    if (!e.isConnected || !usable(e)) continue;
    document.activeElement?.blur?.();
    const before = look(e); e.focus();
    if (document.activeElement !== e) { if (!behind(e)) found.add(`nimmt den Fokus nicht an: ${said(e)}`); continue; }
    // Sichtbarer Rahmen (WCAG 2.4.7), einmal je Bauart
    const kind = name(e);
    if (!kinds.has(kind)) { kinds.add(kind); const after = look(e); if (!after.ring && after.other === before.other) found.add(`Fokus nicht zu sehen: ${said(e)}`); }
    // Nicht ganz unter anderem verborgen (WCAG 2.4.11). Der Browser scrollt beim Fokussieren selbst, manchmal mit einer Bewegung.
    let points = [], free = false;
    for (let frame = 0; frame < 40 && !free; frame++) {
      await new Promise(requestAnimationFrame);
      points = [...e.getClientRects()].filter((r) => r.width > 1 && r.height > 1).flatMap((r) => [.1, .5, .9].flatMap((x) => [.15, .5, .85].map((y) => [r.left + r.width * x, r.top + r.height * y])));
      free = !points.length || points.some(([x, y]) => { const hit = document.elementFromPoint(x, y); return hit && (hit === e || e.contains(hit) || hit.contains(e) && hit !== document.body && hit !== document.documentElement || hit.closest('label')?.control === e); });
    }
    if (!free && !behind(e)) found.add(`mit Fokus verdeckt oder außerhalb des Bildes: ${said(e)}`);
  }
  document.activeElement?.blur?.(); scrollTo(...at); for (const [e, x, y] of scrolled) e.scrollTo(x, y);
  return [...found];
};
/** Bewegt sich trotz „Animationen reduzieren“ noch etwas? (WCAG 2.2.2, 2.3.3) */
async function motionProblems(page, rootSelector) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(300); // bewusst: Übergänge, die gerade enden, zählen nicht
  const found = await page.evaluate((rootSelector) => [...new Set(document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.(rootSelector)).map((a) => `bewegt sich trotz „Animationen reduzieren“: ${a.animationName || a.transitionProperty || 'Animation'} an ${a.effect.target.localName}.${[...a.effect.target.classList].slice(0, 2).join('.')}`))], rootSelector);
  await page.emulateMedia({ reducedMotion: null });
  return found;
}
/** Bereiche, die sich Hilfsmittel vorlesen, obwohl niemand etwas tut: Eine Uhr darf nicht jede Sekunde dazwischenreden (WCAG 4.1.3). */
const chattyRegions = (rootSelector) => new Promise((done) => {
  const spoken = new Map(), region = (node) => { const e = (node.nodeType === 1 ? node : node.parentElement)?.closest('[aria-live], [role=status], [role=alert], [role=log]'); return e && e.getAttribute('aria-live') !== 'off' && e.closest(rootSelector) ? e : null; };
  const before = new Map();
  const watch = new MutationObserver((list) => { for (const e of new Set(list.map((m) => region(m.target)).filter(Boolean))) { const text = e.textContent.trim(); if (before.get(e) !== text) { before.set(e, text); spoken.set(e, (spoken.get(e) || 0) + 1); } } });
  watch.observe(document.querySelector(rootSelector), { childList: true, characterData: true, subtree: true });
  setTimeout(() => { watch.disconnect(); done([...spoken].filter(([, n]) => n > 2).map(([e, n]) => `redet dazwischen (${n}-mal in 3 s): ${e.localName}#${e.id}.${[...e.classList].join('.')}`)); }, 3000);
});

/** HTML-Zeichen, die als Text dastehen („&nbsp;“): zweimal maskiert oder als reiner Text zurückgeschrieben */
const literalEntities = (rootSelector) => (document.querySelector(rootSelector)?.innerText.match(/.{0,20}&(?:#\d+|[a-z]{2,8});.{0,20}/gi) || []).map((text) => `HTML-Zeichen als Text: „${text}“`);

/** Alles, was an einer Oberfläche stört, als lesbare Liste */
export async function a11yProblems(page, rootSelector, { skipContrast = '', live = true, motion = true } = {}) {
  return [
    ...await page.evaluate(literalEntities, rootSelector),
    ...await nameProblems(page, rootSelector),
    ...await contrastProblems(page, rootSelector, { skip: skipContrast }),
    ...(live ? await page.evaluate(chattyRegions, rootSelector) : []),
    ...(motion ? await motionProblems(page, rootSelector) : []),
    ...(await page.keyboard.press('Shift'), await page.evaluate(keyboardProblems, { rootSelector, FOCUSABLE })),
  ];
}

/** Bedienelemente am Spieltisch, die den Fokus verlieren oder verschieben, wenn derselbe Stand noch einmal gezeichnet wird */
export const redrawProblems = (page) => page.evaluate(async (FOCUSABLE) => {
  const root = document.querySelector('#game-root'), found = [];
  const list = () => [...root.querySelectorAll(FOCUSABLE)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.disabled && e.tabIndex >= 0);
  const sign = (e) => [e.localName, e.id, ...[...e.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}=${a.value}`).sort(), e.getAttribute('aria-label') || e.textContent.trim().slice(0, 60)].join(' ');
  const all = list().map(sign), wanted = all.map((s, i) => [s, all.slice(0, i).filter((x) => x === s).length]);
  for (const [s, nth] of wanted.slice(0, 80)) {
    const e = list().filter((x) => sign(x) === s)[nth];
    if (!e) continue;
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    e.focus({ preventScroll: true });
    if (document.activeElement !== e) continue;
    applyRoomView(structuredClone(lastState)); await new Promise((r) => setTimeout(r));
    const a = document.activeElement;
    if (!list().some((x) => sign(x) === s)) continue; // Inzwischen hat ein Mitspieler gezogen
    if (!a || a === document.body) found.push(`Fokus nach dem Neuzeichnen weg: ${s.slice(0, 90)}`);
    else if (sign(a) !== s || list().filter((x) => sign(x) === s).indexOf(a) !== nth) found.push(`Fokus nach dem Neuzeichnen verschoben: ${s.slice(0, 70)} → ${sign(a).slice(0, 70)}`);
  }
  return found;
}, FOCUSABLE);
