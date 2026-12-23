// Farbkontrast nach WCAG 2. Farben als '#rrggbb', als berechneter CSS-Wert ('rgb(…)', 'rgba(…)') oder als [r, g, b].
export const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const channels = (color) => (Array.isArray(color) ? color : color.startsWith('#') ? hex(color) : color.match(/[\d.]+/g).slice(0, 3).map(Number));

export function luminance(color) {
  const [r, g, b] = channels(color).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
