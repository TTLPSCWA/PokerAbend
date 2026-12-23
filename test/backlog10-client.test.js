import test from 'node:test';import assert from 'node:assert/strict';import {roomClient,i18nFor} from './helpers/client-helpers.js';
function client(id, english = true) {
  const messages = [], sent = [], g = { runId: 'live', round: 1, commandSeq: 0, bodies: [{ id: 'me', finished: false }] };
  const S = { phase: 'over', you: { id: 'me', inRound: true }, g, result: { text: 'Die höchste Punktzahl gewinnt.' } };
  const definition = roomClient(id, { language: english ? 'en' : 'de', kits: ['challenge-kit'], kit: { S }, globals: {
    send: async (event, data) => { sent.push({ event, data }); return { ok: false, error: 'Ungültiges Feld' }; }, toast: (text) => messages.push(text),
  } });
  return { definition, S, messages, sent, bind: () => definition.bind(S, { canvas: null, frame: () => g, active: () => true, fit() {}, pump() {} }) };
}
test('BACKLOG-10 client: every approved world localises the result and replay action in German and English',()=>{for(const id of ['puzzle-panik','wortjagd','kistenchaos','gummiband-challenge'])for(const en of [false,true]){const c=client(id,en);c.bind();assert.equal(c.definition.resultTitle(c.S),en?'The highest score wins.':'Die höchste Punktzahl gewinnt.');assert.equal(c.definition.resultTitle({result:{text:'Runde abgebrochen'}}),null,'sonst nennt kit.js die Sieger');assert.equal(i18nFor(en?'en':'de').t('Nochmal'),en?'Play again':'Nochmal');assert.ok(c.definition.rules.length>200);}});
test('BACKLOG-10 client: a failed referee action is reported once by send(), while spectators never submit commands',async()=>{const c=client('kistenchaos');c.S.phase='playing';c.bind();c.definition.onClick({dataset:{g:'ch-reset'}});await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(c.messages,[],'send() meldet den Fehler übersetzt (client-shared-helpers.test.js), das Spiel nicht noch einmal');assert.equal(c.sent[0].event,'expeditionAction');assert.equal(c.sent[0].data.action,'reset');assert.equal(c.sent[0].data.seq,1);c.S.you.inRound=false;c.definition.onClick({dataset:{g:'ch-reset'}});await new Promise(resolve=>setImmediate(resolve));assert.equal(c.sent.length,1);});
