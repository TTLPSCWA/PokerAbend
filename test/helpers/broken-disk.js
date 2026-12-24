// Festplatte mit Fehlern, für Prüfungen in einem eigenen Testprozess: Jeder schreibende Aufruf von node:fs zählt als ein Schritt,
// und ein ausgewählter Schritt wirkt nur zum Teil. So lässt sich jede Stelle prüfen, an der ein Schreibvorgang abbrechen kann.
import { createRequire, syncBuiltinESMExports } from 'node:module';

const fs = createRequire(import.meta.url)('node:fs');
const STEPS = ['mkdirSync', 'writeFileSync', 'writeSync', 'ftruncateSync', 'renameSync', 'copyFileSync', 'unlinkSync', 'rmSync'];

/** Der Teil share (0 bis 1) eines Schritts: beim Schreiben so viele Bytes, sonst nur ganz oder gar nicht. */
function partly(real, name, args, share) {
  if (name === 'writeFileSync') real[name](args[0], args[1].slice(0, Math.floor(args[1].length * share)), ...args.slice(2));
  else if (name === 'writeSync') real[name](args[0], args[1], args[2], Math.floor(args[3] * share), args[4]);
  else if (share === 1) real[name](...args);
}

/**
 * Führt run(disk) aus. Schritt at (ab 0) wirkt nur zum Teil share und wirft, die folgenden lasts - 1 Schritte werfen ohne Wirkung.
 * lasts: Infinity verhält sich wie ein Prozess, der mitten im Schritt stirbt. disk.steps zählt mit, disk.failed: Der Fehler ist eingetreten.
 */
export function brokenDisk({ at = Infinity, share = 0, lasts = 1, code = 'ENOSPC' }, run) {
  const real = Object.fromEntries(STEPS.map((name) => [name, fs[name]])), disk = { steps: 0, failed: false };
  let nested = false; // writeFileSync ruft selbst writeSync auf: Das ist kein eigener Schritt
  for (const name of STEPS) fs[name] = (...args) => {
    if (nested) return real[name](...args);
    const step = disk.steps++;
    nested = true;
    try {
      if (step < at || step >= at + lasts) return real[name](...args);
      disk.failed = true;
      if (step === at) partly(real, name, args, share);
    } finally { nested = false; }
    throw Object.assign(new Error(`${name} scheitert (Schritt ${step})`), { code });
  };
  syncBuiltinESMExports();
  try { run(disk); } finally { Object.assign(fs, real); syncBuiltinESMExports(); }
  return disk;
}
