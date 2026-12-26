// Gemeinsames der langen Prüfungen, die nur auf Wunsch und einmal pro Woche laufen (docs/langzeit-qa.md).

/** Auswahl aus einer Umgebungsvariablen wie RELEASE_GAMES=poker,schach. Leer oder nicht gesetzt: alle. */
export function selection(variable) {
  const wanted = (process.env[variable] || '').split(',').map((id) => id.trim()).filter(Boolean);
  return (id) => !wanted.length || wanted.includes(id);
}

/** Was die Messung einer Oberfläche beanstandet, als lesbare Liste. measurements: Ergebnisse von measureLayout je Fenstergröße */
export function layoutProblems(measurements) {
  const found = [];
  for (const m of measurements) {
    if (m.overflow) found.push(`${m.viewport}: breiter als das Fenster (${m.culprits.map((c) => c.el).join(', ') || `${m.scrollWidth} px`})`);
    if (m.taller) found.push(`${m.viewport}: Seite am Spieltisch ${m.taller} px höher als das Fenster`);
    for (const [key, text] of [['clipped', 'abgeschnitten'], ['covered', 'verdeckt'], ['unreachable', 'nicht erreichbar'], ['empty', 'ohne Beschriftung']]) {
      if (m[`${key}Count`]) found.push(`${m.viewport}: ${text}: ${m[key].map((x) => x.label || x.el).join(', ')}`);
    }
    if (m.hidden?.length) found.push(`${m.viewport}: Text verdeckt: ${m.hidden.slice(0, 5).join(', ')}`);
  }
  return found;
}
