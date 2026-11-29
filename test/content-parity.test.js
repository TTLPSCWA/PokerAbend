// QC-03 (QC-FULL-AUDIT-REFACTOR-01): Workshop- und Challenge-Spiele tragen ihre Inhaltstabelle bewusst doppelt – im Server-Modul
// (games/<id>/index.js, CONTENT) und im statischen Client-Skript ohne Build-Schritt (public/games/<id>/<id>.js). Damit die Kopien nicht
// auseinanderlaufen, prüft dieser Test, dass beide Tabellen inhaltlich identisch sind. Ändert jemand nur eine Seite, wird der Test rot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const clientTable = (id) => {
  const src = readFileSync(new URL(`public/games/${id}/${id}.js`, root), 'utf8');
  const start = src.search(/(workshopGame|challengeGame)\(\{/);
  if (start < 0) return null;
  const open = src.indexOf('{', start);
  let depth = 0, end = open;
  for (; end < src.length; end++) { if (src[end] === '{') depth++; else if (src[end] === '}' && --depth === 0) break; }
  return JSON.parse(src.slice(open, end + 1));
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
