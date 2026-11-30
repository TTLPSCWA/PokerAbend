// QC-07: Auswertungen über alle Tische (server/admin-rooms.js) – Adminübersicht und Update-Ablauf ohne laufenden Server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { roomOverview, onlinePlayers, roundInProgress, updateDrain } from '../server/admin-rooms.js';

const person = (name, extra = {}) => ({ id: name, name, bot: false, connected: true, kicked: false, ...extra });
const room = (code, people, extra = {}) => ({ code, game: 'maumau', players: new Map(people.map((p) => [p.id, p])), lastActivity: 0, busy: false, ...extra });
const GAMES = { maumau: { name: 'Mau-Mau' } };

test('Adminübersicht: zählt Menschen, Verbundene und Bots ohne Entfernte, zuletzt aktive Tische zuerst', () => {
  const rooms = new Map([
    ['AAAAA', room('AAAAA', [person('Anna'), person('Ben', { connected: false }), person('Bot', { bot: true }), person('Weg', { kicked: true })], { lastActivity: 10, unlisted: true })],
    ['BBBBB', room('BBBBB', [person('Cara')], { lastActivity: 20, game: 'unbekannt', busy: true, gamePaused: true })],
  ]);
  const list = roomOverview(rooms, GAMES, 5);
  assert.deepEqual(list.map((r) => r.code), ['BBBBB', 'AAAAA']);
  assert.deepEqual(list[1], { code: 'AAAAA', game: 'maumau', gameName: 'Mau-Mau', private: true, humans: 2, online: 1, bots: 1, names: ['Anna', 'Ben'], openedAt: 5, lastActivity: 10, busy: false, paused: false });
  assert.equal(list[0].gameName, 'unbekannt'); assert.equal(list[0].busy, true); assert.equal(list[0].paused, true);
  // Wie bisher in server/index.js: verbundene Menschen einschließlich Entfernter, die bis zum Rundenende noch verbunden sind
  assert.equal(onlinePlayers(rooms), 3);
});

test('Update-Ablauf: beendet ohne laufende Runde sofort, sonst erst nach der Nachfrist', () => {
  const idle = new Map([['A', room('A', [person('Anna')])]]);
  const running = new Map([['A', room('A', [person('Anna')], { busy: true })]]);
  const botsOnly = new Map([['A', room('A', [person('Anna', { connected: false }), person('Bot', { bot: true })], { busy: true })]]);
  assert.equal(roundInProgress(idle), false); assert.equal(roundInProgress(running), true); assert.equal(roundInProgress(botsOnly), false, 'ohne verbundene Menschen wartet niemand');
  assert.deepEqual(updateDrain(idle, { due: 1000, now: 1000, drainMs: 500 }), { shutdown: true, reason: 'keine Runde mehr aktiv' });
  assert.equal(updateDrain(running, { due: 1000, now: 1499, drainMs: 500 }).shutdown, false);
  assert.deepEqual(updateDrain(running, { due: 1000, now: 1500, drainMs: 500 }), { shutdown: true, reason: 'Frist für laufende Runden abgelaufen' });
});
