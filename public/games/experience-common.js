// Kleinteile, die mehrere Erlebnis-Module (experience.js) brauchen. Nur Darstellung, keine Spiellogik.
// Immer relativ einbinden (from '../experience-common.js'): So laden auch die Node-Tests die Module ohne Browser.

/** Textpaar in der gewählten Sprache. Dieselbe Umsetzung wie auf der Seite (I18n.content); ohne Browser gilt Deutsch. */
export const t = (de, en) => (globalThis.I18n ? globalThis.I18n.content(de, en) : de);

/**
 * Speicher für einmal gemalte Bilder: sprite(key, breite, höhe, malen) malt nur beim ersten Mal.
 * Ist er voll, fällt das am längsten nicht gebrauchte Bild heraus. Eine große Kulisse, die jedes Bild gebraucht wird,
 * bleibt damit erhalten, auch wenn laufend neue kleine Bilder (z. B. Punktestände) dazukommen.
 */
export function spriteCache(limit = 40) {
  const sprites = new Map();
  return (key, width, height, draw) => {
    let canvas = sprites.get(key);
    if (canvas) sprites.delete(key);
    else {
      canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      draw(canvas.getContext('2d'));
      if (sprites.size >= limit) sprites.delete(sprites.keys().next().value);
    }
    sprites.set(key, canvas); // zuletzt gebraucht steht hinten
    return canvas;
  };
}
