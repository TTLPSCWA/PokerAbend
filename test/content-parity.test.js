// QC-03 (QC-FULL-AUDIT-REFACTOR-01): Workshop- und Challenge-Spiele tragen ihre Inhaltstabelle bewusst doppelt – im Server-Modul
// (games/<id>/index.js, CONTENT) und im statischen Client-Skript ohne Build-Schritt (public/games/<id>/<id>.js). Damit die Kopien nicht
// auseinanderlaufen, prüft dieser Test, dass beide Tabellen inhaltlich identisch sind. Ändert jemand nur eine Seite, wird der Test rot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
/** Führt das Client-Skript mit einem Ersatz für das Kit aus und liefert die Tabelle ohne die Zeichenfunktionen */
const clientTable = (id) => {
  let table = null; const take = (def) => { table = def; };
  runInNewContext(readFileSync(new URL(`public/games/${id}/${id}.js`, root), 'utf8'), { workshopGame: take, challengeGame: take });
  return table && JSON.parse(JSON.stringify(table));
};

test('Inhaltstabellen von Server und Client sind identisch (keine Drift zwischen den Kopien)', async () => {
  const ids = readdirSync(new URL('games/', root)).filter((id) => existsSync(new URL(`games/${id}/index.js`, root)) && existsSync(new URL(`public/games/${id}/${id}.js`, root)) && /export const CONTENT=/.test(readFileSync(new URL(`games/${id}/index.js`, root), 'utf8')));
  assert.ok(ids.length >= 7, 'alle Spiele mit doppelter Inhaltstabelle gefunden: ' + ids.join(', '));
  for (const id of ids) {
    const { CONTENT } = await import(new URL(`games/${id}/index.js`, root));
    const client = clientTable(id);
    assert.ok(client, `${id}: Client-Tabelle nicht gefunden`);
    assert.deepEqual(client, CONTENT, `${id}: Client- und Server-Inhalt weichen voneinander ab`);
  }
});
