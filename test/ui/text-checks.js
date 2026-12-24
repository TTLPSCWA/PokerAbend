// Texte am Tisch lesen, wie sie wirklich dastehen: Ist etwas trotz vorhandener Übersetzung deutsch, hebt sich etwas kaum vom Hintergrund ab?

/** Sichtbare Texte auf Englisch, zu denen es eine englische Fassung gibt, die aber deutsch dastehen. Namen der Mitspieler zählen nicht. */
export const untranslated = (page, scope = '#game-root') => page.evaluate((scope) => {
  const normal = (text) => text.replace(/\s+/g, ' ').trim(), names = new Set((lastState?.players || []).map((p) => p.name)), found = new Set();
  const english = (text) => [window.EN, window.EN_MESSAGES].map((words) => (Object.hasOwn(words, text) ? words[text] : undefined)).find((word) => word !== undefined);
  const see = (value) => { const text = normal(value); if (text !== 'Standard' && /\p{L}{2}/u.test(text) && !names.has(text) && (english(text) ?? text).toLowerCase() !== text.toLowerCase()) found.add(`${text} → ${english(text)}`); };
  const root = document.querySelector(scope), shown = (el) => el.getClientRects().length && !el.closest('.language-choice, script, style');
  for (const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); walker.nextNode();) if (shown(walker.currentNode.parentElement)) see(walker.currentNode.textContent);
  for (const name of ['aria-label', 'title', 'placeholder']) for (const el of root.querySelectorAll(`[${name}]`)) if (shown(el)) see(el.getAttribute(name));
  return [...found];
}, scope);

/**
 * Sichtbare Texte mit weniger als 3:1 Kontrast (WCAG verlangt für große Schrift mindestens so viel). Der Hintergrund entsteht aus allen Flächen
 * darunter. Bei einem Verlauf genügt eine lesbare Farbe, vor Bildern und auf Spielkarten misst der Test nichts.
 */
export const faintText = (page, scope = '#game-root') => page.evaluate((scope) => {
  const parse = (color) => { const [r, g, b, a = 1] = (color.match(/[\d.]+/g) || []).map(Number); return { rgb: [r, g, b], a }; };
  const over = ({ rgb, a }, under) => rgb.map((v, i) => v * a + under[i] * (1 - a));
  const luminance = (rgb) => { const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (light + 0.05) / (dark + 0.05); };
  /** Mögliche Hintergrundfarben hinter dem Element; null, wenn ein Bild dazwischen liegt */
  const behind = (el) => {
    const layers = [];
    for (let node = el, solid = false; node && !solid; node = node.parentElement) {
      const style = getComputedStyle(node), image = style.backgroundImage;
      if (image.includes('url(')) return null;
      const stops = image === 'none' ? [] : [...image.matchAll(/rgba?\([^)]*\)/g)].map(([color]) => parse(color)), fill = parse(style.backgroundColor);
      if (stops.length) layers.push(stops);
      if (fill.a) layers.push([fill]);
      solid = layers.at(-1)?.every(({ a }) => a === 1) ?? false;
    }
    return layers.reverse().reduce((colors, layer) => colors.flatMap((under) => layer.map((top) => over(top, under))).slice(0, 64), [[16, 28, 24]]);
  };
  const found = new Set();
  for (const walker = document.createTreeWalker(document.querySelector(scope), NodeFilter.SHOW_TEXT); walker.nextNode();) {
    const text = walker.currentNode.textContent.trim(), el = walker.currentNode.parentElement, style = getComputedStyle(el);
    if (!/[\p{L}\d]{2}/u.test(text) || !el.getClientRects().length || style.visibility !== 'visible' || el.closest('.kc, svg, option, .sr-only, :disabled, [aria-disabled=true]')) continue;
    let opacity = 1; for (let node = el; node; node = node.parentElement) opacity *= getComputedStyle(node).opacity;
    if (opacity < 0.9) continue; // blendet gerade ein oder ist absichtlich zurückgenommen
    const best = Math.max(...(behind(el) || [[]]).map((under) => (under.length ? contrast(over(parse(style.color), under), under) : 21)));
    if (best < 3) found.add(`„${text.slice(0, 40)}“ ${best.toFixed(1)}:1 (${el.className || el.tagName})`);
  }
  return [...found];
}, scope);
