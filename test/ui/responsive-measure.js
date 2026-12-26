// B24: gemeinsame Viewport-Liste und Layoutmessung für Audit und Regression.
export const VIEWPORTS = [
  { key: '320x568', width: 320, height: 568 },
  { key: '360x800', width: 360, height: 800 },
  { key: '390x844', width: 390, height: 844 },
  { key: '641x720', width: 641, height: 720 },
  { key: '768x1024', width: 768, height: 1024 },
  { key: '900x450', width: 900, height: 450 },
  { key: '1024x768', width: 1024, height: 768 },
  { key: '1280x720', width: 1280, height: 720 },
  { key: '1440x900', width: 1440, height: 900 },
  { key: '1682x864', width: 1682, height: 864 },
  { key: '1920x1080', width: 1920, height: 1080 },
  { key: '2560x1440', width: 2560, height: 1440 },
  { key: '3440x1440', width: 3440, height: 1440 },
  { key: '5120x1440', width: 5120, height: 1440 },
  // 200 % Browser-Zoom halbiert die CSS-Pixel: 1280×720 → 640×360, 1920×1080 → 960×540.
  { key: 'zoom200-640x360', width: 640, height: 360, zoom: true },
  { key: 'zoom200-960x540', width: 960, height: 540, zoom: true },
];

// Größe setzen und auf das neue Layout warten statt einer festen Pause: Fenster hat die Größe, die
// Responsive-Schicht (public/responsive.js, rechnet im nächsten Bild) hat sie übernommen, zwei Bilder sind gezeichnet.
// Zwischen Handy- und Rechner-Anordnung fährt ein Dialog neu ein. Solche Bewegungen enden vor der Messung, höchstens eine Sekunde lang.
export async function resize(page, size) {
  await page.setViewportSize(size);
  await page.waitForFunction(({ width, height }) => innerWidth === width && innerHeight === height
    && (!window.Responsive || (Responsive.width === width && Responsive.height === height)), { width: size.width, height: size.height });
  await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const moving = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime <= 1000);
    if (moving.length) await Promise.race([Promise.allSettled(moving.map((a) => a.finished)), new Promise((r) => setTimeout(r, 1000))]);
  });
}

// Läuft im Browser (page.evaluate). Muss in sich geschlossen bleiben.
// overflow:  horizontales Seiten-Scrollen
// clipped:   sichtbare, bedienbare Elemente, die über den Viewport-Rand oder
//            einen nicht scrollbaren, abschneidenden Vorfahren hinausragen
// covered:   Elemente im Bild, deren Mittelpunkt von etwas Fremdem überdeckt ist
// unreachable: Elemente in fixierten Ebenen (Dialoge, Leisten), die unterhalb
//            oder oberhalb des Viewports liegen und nicht erscrollbar sind
export function measureLayout() {
  const W = innerWidth, H = innerHeight, doc = document.documentElement;
  const SEL = 'button,a[href],input:not([type=hidden]),select,textarea,[role=button],[tabindex]:not([tabindex="-1"])';
  const visible = (e) => {
    if (!e.getClientRects().length) return false;
    // checkVisibility erkennt auch Inhalte geschlossener <details> (content-visibility).
    if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || +s.opacity === 0) return false;
    const r = e.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.value || e.className || e.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 40);
  const path = (e) => {
    const parts = [];
    for (let n = e; n && n !== document.body && parts.length < 4; n = n.parentElement) {
      parts.unshift(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList[0] ? '.' + n.classList[0] : ''));
    }
    return parts.join('>');
  };
  const scrollable = (n) => {
    const s = getComputedStyle(n);
    const x = /(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 1;
    const y = /(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1;
    return { x, y, any: /(auto|scroll)/.test(s.overflowX + s.overflowY) };
  };
  const inFixedLayer = (e) => {
    for (let n = e; n; n = n.parentElement) {
      if (n.tagName === 'DIALOG' && n.open) return n;
      const p = getComputedStyle(n).position;
      if (p === 'fixed' || p === 'sticky') return n;
    }
    return null;
  };
  const clipped = [], covered = [], unreachable = [], empty = [];
  const root = document.querySelector('dialog[open]') || document.body;
  for (const e of root.querySelectorAll(SEL)) {
    if (!visible(e) || e.disabled || e.closest('[inert],[aria-hidden=true]')) continue;
    const r = e.getBoundingClientRect();
    // leer: sichtbarer Knopf ohne sichtbaren Text und ohne sichtbares Symbol/Bild
    if (e.matches('.btn,.nav-btn,.icon-btn,.tab-item') && !(e.innerText ?? e.textContent ?? '').trim() && ![...e.querySelectorAll('svg,img,canvas,i,span,b')].some((c) => { const b = c.getBoundingClientRect(); return b.width > 4 && b.height > 4 && getComputedStyle(c).visibility !== 'hidden'; }) && !/(kc|die|vg-col|cell|tile|disc|field|pt|sq|square)/.test(e.className.baseVal ?? e.className) && !getComputedStyle(e).backgroundImage.includes('url') && !['::before', '::after'].some((p) => { const s = getComputedStyle(e, p); return s.content !== 'none' && s.content !== 'normal' && (parseFloat(s.width) > 4 || s.content.length > 2 || s.backgroundImage !== 'none' || s.maskImage !== 'none'); })) empty.push({ el: path(e), label: label(e) });
    // horizontal am Viewport abgeschnitten (ohne scrollbaren Vorfahren)
    let scrollX = false, scrollY = false, clipBox = { l: -1, r: W + 1, t: -Infinity, b: Infinity }, clipBy = 'viewport';
    for (let n = e.parentElement; n && n !== doc; n = n.parentElement) {
      const sc = scrollable(n);
      if (sc.any) { scrollX ||= sc.x; scrollY ||= sc.y; if (sc.x || sc.y) break; }
      const s = getComputedStyle(n);
      if (/(hidden|clip)/.test(s.overflowX + s.overflowY) && !sc.any) {
        const b = n.getBoundingClientRect();
        const before = JSON.stringify(clipBox);
        if (/(hidden|clip)/.test(s.overflowX)) { clipBox.l = Math.max(clipBox.l, b.left - 1); clipBox.r = Math.min(clipBox.r, b.right + 1); }
        if (/(hidden|clip)/.test(s.overflowY)) { clipBox.t = Math.max(clipBox.t, b.top - 1); clipBox.b = Math.min(clipBox.b, b.bottom + 1); }
        if (JSON.stringify(clipBox) !== before && (r.left < clipBox.l - 2 || r.right > clipBox.r + 2 || r.top < clipBox.t - 2 || r.bottom > clipBox.b + 2) && clipBy === 'viewport') clipBy = path(n);
      }
    }
    const tol = 2;
    const outX = !scrollX && (r.left < clipBox.l - tol || r.right > clipBox.r + tol);
    const outY = !scrollY && (r.top < clipBox.t - tol || r.bottom > clipBox.b + tol);
    if (outX || outY) clipped.push({ el: path(e), label: label(e), by: clipBy, box: [clipBox.l, clipBox.t, clipBox.r, clipBox.b].map((v) => (Number.isFinite(v) ? Math.round(v) : null)), r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    // fixierte Ebenen: unter-/oberhalb des Viewports, ohne Scrollmöglichkeit
    const layer = inFixedLayer(e);
    if (layer && !scrollY && (r.bottom > H + tol || r.top < -tol)) unreachable.push({ el: path(e), label: label(e), r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    // überdeckt (nur Elemente im sichtbaren Bereich)
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // In einem scrollbaren Vorfahren nur aus dem Bild gescrollt? Dann nicht „verdeckt“.
    let inView = true;
    for (let n = e.parentElement; n && n !== doc && inView; n = n.parentElement) {
      if (!scrollable(n).any) continue;
      const b = n.getBoundingClientRect();
      inView = cx >= b.left && cx <= b.right && cy >= b.top && cy <= b.bottom;
    }
    if (inView && cx > 0 && cx < W && cy > 0 && cy < H) {
      const hit = document.elementFromPoint(cx, cy);
      if (hit && hit !== e && !e.contains(hit) && !hit.contains(e)) {
        const hitLayer = inFixedLayer(hit);
        if (hitLayer && hitLayer !== layer && !hit.closest('.toast,#toast,[role=tooltip]')) {
          // Nur dauerhaft verdeckt zählt: lässt sich das Element unter der
          // fixierten Leiste hervorscrollen, ist es erreichbar.
          const lb = hitLayer.getBoundingClientRect(), sc = document.scrollingElement;
          const below = sc.scrollHeight - (sc.scrollTop + H), above = sc.scrollTop;
          const needDown = r.bottom - lb.top, needUp = lb.bottom - r.top;
          const fixable = (lb.top > H / 2 && below >= needDown) || (lb.bottom < H / 2 && above >= needUp);
          if (!fixable) covered.push({ el: path(e), label: label(e), by: path(hit) });
        }
      }
    }
  }
  const overflow = Math.max(doc.scrollWidth, document.body.scrollWidth) > W + 1;
  const culprits = [];
  if (overflow) {
    for (const e of document.body.querySelectorAll('*')) {
      if (culprits.length >= 6 || !e.getClientRects().length) continue;
      const r = e.getBoundingClientRect();
      if (r.right <= W + 1 || r.width < 2) continue;
      let contained = false;
      for (let n = e.parentElement; n && n !== doc; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (!/visible/.test(s.overflowX)) { contained = true; break; }
      }
      if (!contained && !(e.parentElement && e.parentElement.getBoundingClientRect().right > W + 1)) culprits.push({ el: path(e), right: Math.round(r.right) });
    }
  }
  // Der Spieltisch füllt genau das Fenster. Ragt darunter etwas heraus, auch unsichtbar, steht unter Windows rechts eine Bildlaufleiste.
  const taller = document.querySelector('#game-root:not([hidden])') ? Math.max(0, doc.scrollHeight - H) : 0;
  return {
    overflow, culprits, taller,
    scrollWidth: Math.max(doc.scrollWidth, document.body.scrollWidth),
    clipped: clipped.slice(0, 15), clippedCount: clipped.length,
    covered: covered.slice(0, 10), coveredCount: covered.length,
    unreachable: unreachable.slice(0, 10), unreachableCount: unreachable.length,
    empty: empty.slice(0, 10), emptyCount: empty.length,
  };
}

// Läuft im Browser (page.evaluate). Sichtbarer Text am Spieltisch, über dem etwas Fremdes liegt, als „Text unter Element“.
// So lagen das Schild „Nicht gewertet“ und das „?“ über Überschriften, Stationsnummern und Restzeiten (QC-F-1146, QC-F-1147).
// Figuren und Karten auf beschrifteten Feldern, Sprechblasen und der Richtungspfeil gehören zum Spiel und zählen nicht.
export function measureText() {
  const PLAY = '.ch-piece, .ch-cell svg, .mo-token, .mo-theme-token, .life-car, .kc, .card, .die, .fan, .ks-bubble, .kt-dir';
  const CHROME = 'dialog, .toast, #toast, .scene-backdrop, .rank-chip, .sr-only, script, style';
  const root = document.querySelector('#game-root'), found = new Set();
  if (!root?.getClientRects().length) return [];
  // Auch was keine Klicks annimmt, kann Text verdecken: elementsFromPoint sieht es nur so.
  const reveal = document.createElement('style');
  reveal.textContent = '#game-root * { pointer-events: auto !important }';
  document.head.append(reveal);
  const seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
  // Malt das Element an dieser Stelle etwas, oder ist es nur ein durchsichtiger Kasten?
  const paints = (e) => {
    const s = getComputedStyle(e);
    if (+s.opacity < .35) return false;
    if (e instanceof SVGElement) return !['svg', 'g'].includes(e.tagName) && (e.tagName === 'text' || (s.fill !== 'none' && !/, 0\)$/.test(s.fill) && +s.fillOpacity > .35));
    if (['IMG', 'CANVAS'].includes(e.tagName)) return true;
    const alpha = /rgba\(.*, ([\d.]+)\)/.exec(s.backgroundColor);
    return (alpha ? +alpha[1] > .5 : s.backgroundColor !== 'transparent') || /gradient/.test(s.backgroundImage) || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const box = node.parentElement, text = node.data.trim();
    if (!text || !seen(box) || box.closest(CHROME) || box.closest(PLAY)) continue;
    // Was Scrollbereiche und abschneidende Kästen vom Text übrig lassen
    const clip = { l: 0, t: 0, r: innerWidth, b: innerHeight };
    for (let e = box; e && e !== document.body; e = e.parentElement) {
      if (getComputedStyle(e).overflow === 'visible') continue;
      const r = e.getBoundingClientRect(), l = r.left + e.clientLeft, t = r.top + e.clientTop;
      clip.l = Math.max(clip.l, l); clip.t = Math.max(clip.t, t); clip.r = Math.min(clip.r, l + (e.clientWidth || r.width)); clip.b = Math.min(clip.b, t + (e.clientHeight || r.height));
    }
    const range = document.createRange(); range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      const l = Math.max(r.left, clip.l), t = Math.max(r.top, clip.t), right = Math.min(r.right, clip.r), b = Math.min(r.bottom, clip.b);
      if (right - l < 3 || b - t < 5) continue;
      for (const x of [l + 2, (l + right) / 2, right - 2]) {
        const above = [];
        for (const e of document.elementsFromPoint(x, (t + b) / 2)) { if (e === box || box.contains(e) || e.contains(box)) break; above.push(e); }
        // Endet die Partie, legt sich das Ergebnis wie ein Dialog über den Tisch
        const cover = above.find((e) => !e.closest(CHROME) && !e.closest(PLAY) && (!e.closest('.kg-over') || box.closest('.kg-over')) && paints(e));
        if (cover) found.add(`„${text.slice(0, 30)}“ (${name(box)}) unter ${name(cover)}`);
      }
    }
  }
  reveal.remove();
  return [...found];
}
