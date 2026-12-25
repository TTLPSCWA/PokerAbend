import { Worker } from 'node:worker_threads';
import { BOT_BUDGET_MS, fallbackAction } from '../games/bot-strategies/index.js';

// Ein Rechenprozess erbt die Startoptionen des Servers. Nur --input-type darf er nicht bekommen: die Option gilt für Quelltext von der
// Kommandozeile, nicht für eine Datei.
function workerOptions() {
  const inputType = (arg, i, args) => arg === '--input-type' || arg.startsWith('--input-type=') || args[i - 1] === '--input-type';
  return process.execArgv.some(inputType) ? { execArgv: process.execArgv.filter((...arg) => !inputType(...arg)) } : {};
}

/**
 * Höchstens zwei Rechenprozesse gleichzeitig. Warten, Starten und Rechnen sind zusammen auf wallMs begrenzt; danach gilt der beste bis dahin
 * gemeldete erlaubte Zug – nie ein erfundener, und nie rechnet der Hauptprozess weiter.
 */
export function createDecisionService({ size = 2, budgetMs = BOT_BUDGET_MS, wallMs = 250, workerURL = new URL('./bot-worker.js', import.meta.url) } = {}) {
  const slots = [], queue = [];
  let seq = 0, closed = false;

  function clearSlot(slot) {
    slot.worker?.removeAllListeners();
    slot.worker?.terminate();
    slot.worker = null;
    slot.ready = false;
  }
  function finish(job) {
    if (job.finished) return;
    job.finished = true;
    clearTimeout(job.timer);
    job.signal?.removeEventListener('abort', job.abort);
    if (job.slot) { job.slot.job = null; job.slot.worker?.unref(); }
    job.resolve(job.best);
    pump();
  }
  function receive(slot, message) {
    if (message.ready) { slot.ready = true; pump(); return; }
    const { job } = slot;
    if (!job || message.token !== job.token) return; // Antwort auf einen schon beendeten Auftrag
    if (message.best) job.best = message.best;
    if (!message.done) return;
    if (message.action) job.best = message.action;
    finish(job);
  }
  function spawn(slot) {
    const worker = new Worker(workerURL, workerOptions());
    slot.worker = worker;
    worker.on('message', (message) => receive(slot, message));
    worker.on('error', () => {
      const { job } = slot;
      clearSlot(slot);
      if (job) finish(job); else pump();
    });
    worker.on('exit', () => {
      if (slot.worker !== worker) return;
      slot.worker = null;
      slot.ready = false;
      if (slot.job) finish(slot.job);
    });
    worker.unref(); // ein wartender Prozess hält den Server nicht am Leben
  }
  /** Wartende Aufträge auf freie Prozesse verteilen; ein neuer Prozess meldet sich mit „ready“ und ruft pump() selbst wieder auf */
  function pump() {
    while (!closed && queue.length) {
      let slot = slots.find((s) => !s.job);
      if (!slot && slots.length < size) { slot = { worker: null, ready: false, job: null }; slots.push(slot); }
      if (!slot) return;
      if (!slot.worker) {
        try { spawn(slot); }
        catch (error) { // zum Beispiel, wenn das System keinen weiteren Prozess erlaubt: Der Bot zieht ohne Rechnen weiter
          console.error('Rechenprozess für Bots startet nicht:', error.message);
          const job = queue.shift(); if (job.finished) continue;
          return finish(job); // ruft pump() für den nächsten auf
        }
      }
      if (!slot.ready) return;
      const job = queue.shift();
      if (job.finished) continue;
      slot.job = job;
      job.slot = slot;
      slot.worker.ref();
      slot.worker.postMessage({ token: job.token, observation: job.observation, level: job.level, budgetMs, seed: job.seed });
    }
  }
  /** Zug für diese Beobachtung. Ein Abbruch über signal oder die Zeitgrenze liefert den bisher besten. */
  function decide(observation, level, { signal, seed = Math.floor(Math.random() * 4294967296) } = {}) {
    return new Promise((resolve) => {
      const job = { token: ++seq, observation, level, seed, resolve, best: fallbackAction(observation), finished: false, slot: null, signal };
      if (closed || signal?.aborted) { resolve(job.best); return; }
      job.abort = () => {
        const at = queue.indexOf(job);
        if (at >= 0) queue.splice(at, 1);
        if (job.slot) clearSlot(job.slot);
        finish(job);
      };
      job.timer = setTimeout(job.abort, wallMs);
      signal?.addEventListener('abort', job.abort, { once: true });
      queue.push(job);
      pump();
    });
  }
  function close() {
    closed = true;
    for (const job of [...queue, ...slots.map((slot) => slot.job).filter(Boolean)]) finish(job);
    queue.length = 0;
    for (const slot of slots) clearSlot(slot);
  }
  return { decide, close };
}
