// Erzeugt docs/design/DESIGN_BESTAND.md aus design-bestand.json. Aufruf: node scripts/build-design-bestand.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
const ort = (p) => new URL('../docs/design/' + p, import.meta.url);
const daten = JSON.parse(readFileSync(ort('design-bestand.json'), 'utf8')), z = (t) => String(t ?? '–').replaceAll('|', '/');
const summe = (s) => Object.values(s || {}).reduce((a, b) => a + (b || 0), 0), offen = (s) => Object.values(s || {}).filter((v) => v === null).length;
const geprueft = (p) => { const alle = Object.values(p.punkte).flat(), w = alle.filter((x) => x !== null); return `${w.reduce((a, b) => a + b, 0)} von ${w.length * 5} (${alle.length - w.length} von ${alle.length} Kriterien nicht geprüft)`; };
const KATEGORIEN = { karten: 'Karten', wuerfel: 'Würfel', brett: 'Brett und Strategie', party: 'Party, Arena und Geschick', einzelspieler: 'Einzelspieler' };
const text = `# Design-Bestand aller Spiele

Erzeugt aus [design-bestand.json](design-bestand.json) mit \`node scripts/build-design-bestand.mjs\`. Nicht von Hand ändern.

${daten.hinweise.map((h) => `- ${h}`).join('\n')}

## Pakete

| Paket | Inhalt | Spiele |
| --- | --- | --- |
${daten.pakete.map((p) => `| ${p.id} | ${z(p.inhalt)} | ${p.id === 'DESIGN-R01' ? daten.spiele.length : daten.spiele.filter((s) => s.paket === p.id).length || '–'} |`).join('\n')}

${Object.entries(KATEGORIEN).map(([k, name]) => { const spiele = daten.spiele.filter((s) => s.kategorie === k); return `## ${name} (${spiele.length})

| Spiel | VIS | Priorität | Paket | Banner vorher | SVQS-Schätzung | Stand |
| --- | --- | --- | --- | --- | --- | --- |
${spiele.map((s) => `| ${z(s.name)} (\`${s.id}\`) | ${s.vis} | ${s.prioritaet} | ${s.paket} | ${s.banner} | ${summe(s.svqs_schaetzung)}${offen(s.svqs_schaetzung) ? ` (${offen(s.svqs_schaetzung)} offen)` : ''} | ${z(s.stand)} |`).join('\n')}

${spiele.map((s) => `### ${s.name}

${s.prioritaet}: ${s.prioritaet_grund}

Vorher (3.49.0):

- Hintergrund: ${s.hintergrund}
- Spielfeld: ${s.spielfeld}
- Oberfläche: ${s.oberflaeche}
- Spielobjekte: ${s.spielobjekte}
- Bewegung: ${s.animation}
- Ton: ${s.ton}
- Themenwelten: ${s.themenwelten.join(', ') || 'keine'}
- Erhalten: ${s.erhalten.join('; ')}
- Schwächen: ${s.schwaechen.join('; ')}
- Fehlt: ${s.fehlende_assets.join('; ') || 'nichts'}
- Empfehlung: ${s.empfehlung.join('; ')}
- Neues Banner: ${s.bannermotiv}
- **Umgesetzt:** ${s.briefing.leitidee} Ort: ${s.briefing.ort}
- **Prüfung** (${s.pruefung.durch}, ${s.pruefung.datum}): ${geprueft(s.pruefung)}. ${s.pruefung.beleg}
- Danach behoben: ${s.pruefung.behoben.join('; ') || 'nichts'}
- Bewusst so belassen: ${s.pruefung.bewusst?.join('; ') || 'nichts'}
- Noch offen: ${s.pruefung.offen.join('; ') || 'nichts'}
`).join('\n')}`; }).join('\n')}`;
const ziel = ort('DESIGN_BESTAND.md');
if (!process.argv.includes('--check')) writeFileSync(ziel, text);
else if (readFileSync(ziel, 'utf8').replaceAll('\r\n', '\n') !== text) { console.error('DESIGN_BESTAND.md ist veraltet: node scripts/build-design-bestand.mjs'); process.exitCode = 1; }
