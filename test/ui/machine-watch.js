// Warum war ein Test so langsam? Läuft bei jedem Browser-Test nebenher und meldet sich nur, wenn er seiner Zeitgrenze nahe kam.
// Anlass ist QC-F-1103: Ein Test brauchte einmal 90 statt 9 Sekunden, und hinterher war nicht zu sehen, ob die Seite oder der Rechner hing.
// Die Meldung steht im Protokoll des Laufs („[langsam] …“), in der Zusammenfassung und als Anhang im Bericht.
import { readFileSync } from 'node:fs';
import { cpus, freemem, loadavg } from 'node:os';
import { monitorEventLoopDelay } from 'node:perf_hooks';

const NEAR = Number(process.env.WATCH_NEAR ?? 0.6); // Anteil der Zeitgrenze, ab dem ein Test als knapp gilt. 0: jeden Test melden
const EVERY = 5000;
const read = (file) => { try { return readFileSync(file, 'utf8'); } catch { return ''; } }; // nur Linux kennt diese Dateien

/** Zähler des Rechners in Sekunden. „fremd“ ist Zeit, die der Rechner an andere Maschinen auf derselben Hardware abgeben musste (steal). */
export function counters() {
  const [user = 0, nice = 0, system = 0, idle = 0, iowait = 0, irq = 0, softirq = 0, steal = 0] = (/^cpu +(.+)$/m.exec(read('/proc/stat'))?.[1] || '').split(' ').map((n) => Number(n) / 100);
  const stalled = (kind) => Number(/^some .*total=(\d+)/m.exec(read(`/proc/pressure/${kind}`))?.[1] || 0) / 1e6;
  return { all: user + nice + system + idle + iowait + irq + softirq + steal, busy: user + nice + system + irq + softirq, disk: iowait, steal, memory: stalled('memory'), io: stalled('io') };
}
const share = (from, to, key) => (to.all > from.all ? Math.round((100 * (to[key] - from[key])) / (to.all - from.all)) : null);
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;

export function machineWatch() {
  const first = counters(), started = performance.now(), delay = monitorEventLoopDelay({ resolution: 20 }), timeline = [], marks = [];
  let before = first, last = started;
  delay.enable();
  const timer = setInterval(() => { const now = counters(); timeline.push(`${share(before, now, 'busy')}/${share(before, now, 'steal')}`); before = now; }, EVERY);
  timer.unref();
  return {
    /** Ein Abschnitt des Tests ist fertig. Die Meldung nennt, wie lange er dauerte. */
    mark(name) { const now = performance.now(); marks.push([name, now - last]); last = now; },
    stop() { clearInterval(timer); delay.disable(); },
    describe(duration, limit) {
      const now = counters();
      return [
        `${secs(duration)} von ${secs(limit)}`,
        now.all > first.all ? `Prozessor belegt ${share(first, now, 'busy')} %, an fremde Maschinen abgegeben ${share(first, now, 'steal')} %, Warten auf Platte ${share(first, now, 'disk')} %` : null,
        `Last ${loadavg()[0].toFixed(1)} auf ${cpus().length} Kernen, frei ${Math.round(freemem() / 1048576)} MB`,
        now.memory - first.memory >= 0.1 || now.io - first.io >= 0.1 ? `gestockt wegen Speicher ${(now.memory - first.memory).toFixed(1)} s, Platte ${(now.io - first.io).toFixed(1)} s` : null,
        `längste Pause des Testprozesses ${secs(delay.max / 1e6)}`,
        timeline.length ? `belegt/fremd je ${EVERY / 1000} s: ${timeline.join(' ')}` : null,
        marks.length ? `Abschnitte: ${marks.map(([name, ms]) => `${name} ${secs(ms)}`).join(', ')}` : null,
      ].filter(Boolean).join(' · ');
    },
  };
}

/** Fixture für jeden Browser-Test: misst mit und meldet nur knappe Tests */
export async function watchTest(use, info) {
  const watch = machineWatch();
  await use(watch);
  watch.stop();
  if (info.duration < NEAR * info.timeout && info.status !== 'timedOut') return;
  const line = `[langsam] ${info.project.name} › ${info.title}: ${watch.describe(info.duration, info.timeout)}`;
  console.log(line);
  await info.attach('rechner.txt', { body: line, contentType: 'text/plain' });
}
