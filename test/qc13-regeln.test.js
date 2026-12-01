// QC-13: Regressionstests für eindeutig nachgewiesene Regel- und Zustandsfehler (Klassen A und B). Bewusste Varianten (UNO-7/0, Doppelagent-Raten, Bankkredite jederzeit) bleiben unverändert.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { GAMES } = await import('../games/index.js');
const { Room: Domino } = await import('../games/domino/room.js');
const { Room: Agent } = await import('../games/doppelagent/room.js');
const { Room: Schocken } = await import('../games/schocken/room.js');
const R = await import('../games/staedtehandel/rules.js');
const { Room: Blast } = await import('../games/exploding-deck/room.js');

// ---- gemeinsame Helfer ----
function table(make, names, t) {
  const r = make();
  const ids = names.map((n) => { const p = r.addPlayer(n, null); p.connected = true; r.sit(p.id); return p.id; });
  t.after(() => r.dispose());
  r.start(ids[0]);
  return { r, ids };
}
const create = (game, settings = {}) => () => GAMES[game].create('QC13X', settings, () => {});

test('QC-13 Domino: blockierte Partie zu dritt – Gewinner erhält die Summe der Unterschiede', (t) => {
  const { r, ids: [a, b, c] } = table(() => new Domino('QC13X', {}, () => {}), ['Anna', 'Ben', 'Carla'], t);
  r.chain = [[5, 5]]; r.stock = []; r.hands[a] = ['0-1']; r.hands[b] = ['1-2']; r.hands[c] = ['3-4'];
  for (let i = 0; i < 3; i++) r.pass(r.currentId);
  assert.deepEqual(r.result.winners, [a]);
  assert.deepEqual(r.result.points, { [a]: (3 - 1) + (7 - 1) });
});

test('QC-13 Spiel des Lebens: Ausstieg des Aktiven überspringt Ruheständler', (t) => {
  const { r, ids: [a, b, c] } = table(create('spiel-des-lebens', { turnTime: 60 }), ['Anna', 'Ben', 'Carla'], t);
  for (const id of [a, b, c]) r.people[id].started = true;
  r.people[b].retired = true; r.turn = r.order.indexOf(a); r.onTurnStart();
  r.stand(a);
  assert.equal(r.phase, 'playing');
  assert.equal(r.currentId, c);
  r.spinValue = () => 1;
  r.throwWheel(c); // darf nicht „Du bist gerade nicht aktiv“ werfen
});

test('QC-13 Spiel des Lebens: Bankgeschäfte starten die Zuguhr des Aktiven nicht neu', (t) => {
  const { r, ids } = table(create('spiel-des-lebens', { turnTime: 60 }), ['Anna', 'Ben'], t);
  r.afterChange();
  const key = r.timerKey, deadline = r.deadline, other = ids.find((x) => x !== r.currentId);
  r.borrow(other, 1); r.afterChange();
  r.repay(other, 1); r.afterChange();
  r.borrow(r.currentId, 1); r.afterChange();
  assert.equal(r.timerKey, key);
  assert.equal(r.deadline, deadline);
  assert.equal(r.people[other].loans, 0);
});

test('QC-13 Doppelagent: Aussteiger zählt nicht für Partiewertung und Sieger', (t) => {
  const { r, ids } = table(() => { const x = new Agent('QC13X', { rounds: 2 }, () => {}); x.game = 'doppelagent'; let s = 1; x.randomInt = (n) => (s++ * 7) % n; return x; }, ['P0', 'P1', 'P2', 'P3'], t);
  const spy = r.spy;
  r.guess(spy, { key: r.key, location: r.location.id }); // Agent +4
  r.next(ids[0]);
  r.stand(spy);
  if (r.stage !== 'reveal') r.guess(r.spy, { key: r.key, location: r.location.id });
  r.next(ids[0]);
  assert.equal(r.phase, 'over');
  assert.ok(!(spy in r.result.points));
  assert.ok(r.result.winners.length > 0);
  assert.ok(!r.result.winners.includes(spy));
});

function agentTable(t,count){
  const events=[];
  const tableState=table(()=>{
    const r=new Agent('QC13X',{rounds:3},kind=>events.push(kind));
    r.game='doppelagent';
    let seed=1;
    r.randomInt=n=>(seed++*7)%n;
    return r;
  },Array.from({length:count},(_,i)=>'Agent'+i),t);
  return {...tableState,events};
}

test('Doppelagent retries the same case after an investigator leaves without scoring', t=>{
  const {r,ids,events}=agentTable(t,5);
  r.guess(r.spy,{key:r.key,location:r.location.id});
  const completed=structuredClone(r.reveals);
  const points={...r.gamePts};
  r.next(ids[0]);
  const leaving=ids.find(id=>id!==r.spy&&id!==ids[0]);
  const key=r.key;
  r.accuse(ids[0],{key,revision:r.revision,target:leaving});
  r.stand(leaving);
  assert.equal(r.phase,'playing');
  assert.equal(r.stage,'ask');
  assert.equal(r.q,2);
  assert.notEqual(r.key,key);
  assert.equal(r.voteState,null);
  assert.deepEqual(r.reveals,completed);
  assert.deepEqual(r.gamePts,points);
  assert.ok(!r.order.includes(leaving));
  assert.equal(r.gameView(leaving).secret,null);
  assert.throws(()=>r.ask(r.asker,{key,revision:r.revision,target:r.order.find(id=>id!==r.asker)}),/nicht mehr aktuell/);
  assert.equal(events.filter(kind=>kind==='result').length,0);
  assert.equal(events.filter(kind=>kind==='roundStart').length,1);
});

test('Doppelagent disconnect grace keeps the case; permanent expiry triggers the same neutral retry',t=>{
  const {r,ids}=agentTable(t,4);
  const leaving=ids.find(id=>id!==r.spy&&id!==ids[0]);
  const p=r.players.get(leaving), key=r.key;
  p.connected=false;p.offlineSince=1000;
  assert.equal(r.dropAway(5000,5999),0);
  assert.equal(r.key,key);
  p.connected=true;
  assert.equal(r.dropAway(5000,6000),0);
  assert.equal(r.key,key);
  p.connected=false;p.offlineSince=10000;
  assert.equal(r.dropAway(5000,15000),1);
  assert.notEqual(r.key,key);
  assert.equal(r.q,1);
  assert.equal(r.order.length,3);
  assert.deepEqual(r.reveals,[]);
});

test('Doppelagent queued administrative exits cancel without fake winners below minimum',t=>{
  const {r,ids,events}=agentTable(t,4);
  r.guess(r.spy,{key:r.key,location:r.location.id});
  const completed=structuredClone(r.reveals);
  const points={...r.gamePts};
  r.next(r.hostId);
  const key=r.key;
  const leaving=ids.filter(id=>id!==r.spy&&id!==r.hostId).slice(0,2);
  assert.equal(leaving.length,2);
  r.setGamePaused(r.hostId,true);
  for(const id of leaving)r.remove(id);
  assert.equal(r.key,key);
  assert.equal(r.order.length,4);
  r.setGamePaused(r.hostId,false);
  assert.equal(r.phase,'lobby');
  assert.equal(r.turnTimer?.native??null,null);
  assert.equal(r.key,null);
  assert.equal(r.result,null);
  assert.deepEqual(r.reveals,completed);
  assert.deepEqual(r.gamePts,points);
  assert.deepEqual(r.scores,{});
  assert.deepEqual(r.wins,{});
  assert.equal(events.filter(kind=>kind==='roundAbort').length,1);
  assert.equal(events.filter(kind=>kind==='result').length,0);
});

test('QC-13 Schocken: steigt der Letzte eines Durchgangs aus, wird sofort ausgewertet', (t) => {
  const { r } = table(() => new Schocken('QC13X', {}, () => {}), ['Anna', 'Ben', 'Carla'], t);
  const dice = [2, 3, 4, 5, 5, 6]; r.roll = () => dice.shift();
  const first = r.currentId; r.throwDice(first); r.stop(first);
  const second = r.currentId; r.throwDice(second);
  r.stand(r.currentId);
  assert.ok(r.lastPass, 'Durchgang ausgewertet');
  assert.equal(r.lastPass.worst, second);
  assert.equal(r.currentId, second); // Verlierer beginnt den neuen Durchgang
  assert.equal(r.done.size, 0);
});

test('QC-13 Städtehandel: verlassen alle möglichen Opfer, endet die Phase steal', () => {
  const s = R.newGame({ players: ['a', 'b', 'c', 'd'] }, () => 0.5);
  Object.assign(s, { stage: 'steal', cur: 'a', after: 'main', victims: ['b', 'c'] });
  R.leaveGame(s, 'b');
  assert.equal(s.stage, 'steal'); // ein Opfer bleibt wählbar
  R.leaveGame(s, 'c');
  assert.equal(s.stage, 'main');
  assert.deepEqual(s.victims, []);
});

test('QC-13 Wer bin ich: Ausstieg des Fragenden mit nur noch einem Ratenden beendet die Runde', (t) => {
  const { r } = table(create('wer-bin-ich', { mode: 'category', cats: ['tiere'], qSecs: 0 }), ['Anna', 'Ben', 'Carla', 'Dora'], t);
  const solved = [];
  for (let k = 0; k < 2; k++) { const x = r.currentId; solved.push(x); r.guess(x, r.words[x]); }
  r.stand(r.currentId);
  assert.equal(r.phase, 'over');
  assert.deepEqual(r.result.winners, [solved[0]]);
});

test('QC-13 Werwolf: toter Jäger steigt im Schuss-Schritt aus – es geht sofort weiter', (t) => {
  const { r, ids } = table(create('werwolf'), ['W', 'J', 'D1', 'D2', 'D3', 'D4'], t);
  const [w, j] = ids;
  r.roles = Object.fromEntries(ids.map((x) => [x, 'dorf'])); r.roles[w] = 'wolf'; r.roles[j] = 'jaeger';
  r.alive = new Set(ids); r.lovers = null;
  r.killAll([j], 'abstimmung'); r.afterHunter = 'night'; r.enterHunter();
  assert.equal(r.stage, 'hunter');
  r.stand(j);
  assert.equal(r.hunter, null);
  assert.equal(r.stage, 'night');
});

test('QC-13 Zehn Etappen Team: Partner des Aussteigers gewinnt nicht mit', (t) => {
  const { r, ids: [a, b, c, d] } = table(create('zehnetappen', { variant: 'team' }), ['A', 'B', 'C', 'D'], t);
  assert.equal(r.partner(b), d);
  r.stand(b);
  assert.equal(r.phase, 'over');
  assert.deepEqual([...r.result.winners].sort(), [a, c].sort());
});

test('QC-13 Gebietskampf: der erste Zug ist Zug 1', (t) => {
  const { r } = table(create('gebietskampf', { turnTime: 0 }), ['A', 'B', 'C'], t);
  assert.equal(r.s.turnNo, 1);
  r.next(1); // nächster Spieler
  assert.equal(r.s.turnNo, 2);
});

test('QC-13 Exploding Deck: letzter fehlender Reagierer steigt aus – Aktion löst sofort auf', (t) => {
  const { r, ids } = table(() => { const x = new Blast('QC13X', { turnTime: 0 }, () => {}); x.game = 'exploding-deck'; return x; }, ['A', 'B', 'C'], t);
  const actor = r.currentId;
  let card;
  for (const l of [r.deck, ...Object.values(r.hands)]) { const i = l.findIndex((c) => c.kind === 'future'); if (i >= 0) { [card] = l.splice(i, 1); r.hands[actor].push(card); break; } }
  r.playCard(actor, { key: r.key, revision: r.revision, cards: [card.id] });
  const p = r.pending, others = ids.filter((x) => x !== actor);
  for (const id of [actor, others[0]]) r.passReaction(id, { key: r.key, actionId: p.id, chain: 0 });
  r.stand(others[1]);
  assert.equal(r.pending, null);
  assert.equal(r.stage, 'turn');
});

for (const game of ['sechs-nimmt', 'monopoly-deal']) test(`QC-13 ${game}: Abbruch setzt die Zuguhr zurück, Neustart bekommt wieder eine Uhr`, (t) => {
  const { r, ids } = table(create(game), ['A', 'B', 'C'], t);
  r.afterChange();
  assert.ok(r.turnTimer);
  r.abortRound(ids[0]);
  assert.equal(r.turnTimer, null);
  assert.equal(r.timerKey, null);
  r.start(ids[0]); r.afterChange();
  assert.ok(r.turnTimer, 'Zuguhr der neuen Runde läuft');
});
