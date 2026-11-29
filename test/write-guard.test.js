// QC-FULL-AUDIT-REFACTOR-01 (QC-01): der gemeinsame Schreibschutz verhält sich genau wie die sechs vorherigen Einzelkopien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rejectUnsafeWrite } from '../server/security.js';

const req = (method, headers = {}, json = true) => ({ method, headers: { host: 'spiele.example', ...headers }, is: (t) => json && t === 'application/json' });
const res = () => { const r = { code: 0, body: null, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
const own = { origin: 'https://spiele.example', 'x-requested-with': 'spieleabend' };

test('Lesen ist immer frei; Schreiben verlangt eigene Seite und Kennung', () => {
  for (const m of ['GET', 'HEAD']) { const r = res(); assert.equal(rejectUnsafeWrite(req(m, {}, false), r), false); assert.equal(r.code, 0); }
  for (const headers of [{}, { origin: 'https://spiele.example' }, { ...own, origin: 'https://boese.example' }, { ...own, 'x-requested-with': 'XMLHttpRequest' }, { ...own, origin: 'kaputt' }]) {
    const r = res(); assert.equal(rejectUnsafeWrite(req('POST', headers), r), true); assert.equal(r.code, 403);
    assert.equal(r.body.error, 'Diese Aktion muss von der Spieleabend-Seite kommen');
  }
  const ok = res(); assert.equal(rejectUnsafeWrite(req('POST', own), ok), false); assert.equal(ok.code, 0);
  const noOrigin = res(); assert.equal(rejectUnsafeWrite(req('POST', { 'x-requested-with': 'spieleabend' }), noOrigin), false, 'Nicht-Browser ohne Origin wie bisher');
});

test('JSON-Pflicht, eigene Meldung und rumpflose Methoden', () => {
  const r = res(); assert.equal(rejectUnsafeWrite(req('PUT', own, false), r), true); assert.equal(r.code, 415); assert.equal(r.body.error, 'Bitte JSON senden');
  const del = res(); assert.equal(rejectUnsafeWrite(req('DELETE', own, false), del, { bodyless: ['DELETE'] }), false);
  const strict = res(); assert.equal(rejectUnsafeWrite(req('DELETE', own, false), strict), true); assert.equal(strict.code, 415);
  const admin = res(); rejectUnsafeWrite(req('POST', {}), admin, { message: 'Diese Aktion muss von der Admin-Seite kommen' });
  assert.equal(admin.body.error, 'Diese Aktion muss von der Admin-Seite kommen');
});

test('alle JSON-Schnittstellen nutzen den gemeinsamen Schutz statt eigener Kopien', () => {
  for (const file of ['admin', 'identity-api', 'profile', 'settings-api', 'ticket-api', 'plan-api']) {
    const src = readFileSync(new URL(`../server/${file}.js`, import.meta.url), 'utf8');
    assert.match(src, /rejectUnsafeWrite\(req, res/, file);
    assert.doesNotMatch(src, /x-requested-with'\] !== 'spieleabend'/, `${file}: keine eigene Kopie mehr`);
  }
});
