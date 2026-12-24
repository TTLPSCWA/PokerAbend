// Bringt die Bestenliste bei gestopptem Server in eine einzige Datei, die auch jede ältere Version vollständig liest.
// Nötig nur, wenn der Server mit LEADERBOARD_JOURNAL=on abgestürzt ist, nicht mehr startet und eine Version vor 3.36.0 einspringen soll:
// Nach regulärem Beenden ist leaderboard.json schon vollständig, und jede neuere Version übernimmt das Journal beim Start von selbst.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createLeaderboard } from '../server/leaderboard.js';
import { createJournal } from '../server/leaderboard-journal.js';

const [data, ...more] = process.argv.slice(2);
if (!data || more.length) {
  console.error('Aufruf bei gestopptem Server: node scripts/leaderboard-journal.mjs <Datenordner>');
  process.exit(2);
}
try {
  const dir = resolve(data), { journal } = JSON.parse(readFileSync(join(dir, 'leaderboard.json'), 'utf8'));
  if (!journal) console.log('leaderboard.json ist schon vollständig, es gibt kein Journal.');
  else {
    if (createJournal(dir).read(journal).problem) process.exitCode = 1; // Was fehlt, meldet createLeaderboard.
    const board = createLeaderboard(dir);
    board.close();
    console.log(`${board.recovered} Runden aus dem Journal übernommen. leaderboard.json ist jetzt vollständig: ${board.roundCount()} Runden.`);
  }
} catch (error) {
  console.error('Abgebrochen:', error.message);
  process.exitCode = 1;
}
