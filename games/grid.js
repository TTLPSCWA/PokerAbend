// Kleine Rechenhelfer der Spielregeln für Arena und Raster. Ohne Zufall und ohne Zustand.

/** Fläche aller Echtzeitspiele in Bildpunkten. Figuren sind Kreise mit diesem Radius. */
export const ARENA = { width: 900, height: 600, radius: 18, tile: 60, cols: 15, rows: 10 };
const CENTER = { x: ARENA.width / 2, y: ARENA.height / 2 };

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Richtung zum Ziel auf einer Achse: −1, 0 oder 1. Näher als `slack` gilt als angekommen. */
export const toward = (d, slack) => (Math.abs(d) > slack ? Math.sign(d) : 0);
/** Punkt so begrenzen, dass eine Figur dort ganz auf der Fläche steht. */
export const inArena = (x, y) => ({ x: clamp(x, ARENA.radius, ARENA.width - ARENA.radius), y: clamp(y, ARENA.radius, ARENA.height - ARENA.radius) });
/** Punkt auf einer Ellipse um die Mitte: Startplätze, Schlüssel, Scheinwerfer. */
export const aroundCenter = (angle, rx, ry = rx) => ({ x: CENTER.x + Math.cos(angle) * rx, y: CENTER.y + Math.sin(angle) * ry });
/** Mitte eines Rasterfelds, wenn das Raster die ganze Fläche füllt. */
export const cellCenter = (cell, cols, rows) => ({ x: (cell % cols + .5) * ARENA.width / cols, y: (Math.floor(cell / cols) + .5) * ARENA.height / rows });

/** Nachbarn oben, rechts, unten, links. Die Reihenfolge entscheidet, welchen von mehreren kürzesten Wegen ein Bot nimmt. */
export const neighbours = (cell, cols, rows) => {
  const x = cell % cols, y = Math.floor(cell / cols);
  return [y > 0 && cell - cols, x < cols - 1 && cell + 1, y < rows - 1 && cell + cols, x > 0 && cell - 1].filter((n) => n !== false);
};

/** Kürzester Weg samt Startfeld (Breitensuche). goal(feld) sagt, ob das Ziel erreicht ist, next(feld) nennt die erreichbaren Nachbarn. */
export function path(start, goal, next) {
  const queue = [start], previous = new Map([[start, null]]);
  for (let i = 0; i < queue.length; i++) {
    if (goal(queue[i])) {
      const out = [];
      for (let cell = queue[i]; cell !== null; cell = previous.get(cell)) out.unshift(cell);
      return out;
    }
    for (const n of next(queue[i])) if (!previous.has(n)) { previous.set(n, queue[i]); queue.push(n); }
  }
  return null;
}
