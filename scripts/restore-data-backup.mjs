// Offline-Restore von manifestgeprüften Sicherungsverzeichnissen.
import { resolve } from 'node:path';
import { recoverDataRestore, restoreDataBackup, verifyBackup } from '../server/backup.js';

const [data, source, ...flags] = process.argv.slice(2);
const recovery = source === '--resume' || source === '--rollback';
if (!data || !source || (!recovery && source.startsWith('--')) || flags.length > 1 ||
    (flags.length && flags[0] !== (recovery ? '--worker-stopped' : '--ja'))) {
  console.error('Aufruf: node scripts/restore-data-backup.mjs <Datenordner> <Sicherung> [--ja]\n' +
    'Oder: node scripts/restore-data-backup.mjs <Datenordner> --resume|--rollback [--worker-stopped]');
  process.exit(2);
}
try {
  const dataDir = resolve(data);
  if (!recovery && !flags.length) {
    const files = verifyBackup(resolve(source));
    console.log(`Sicherung geprüft: ${files.length} Datei(en), alle SHA-256-Summen stimmen. Zur Wiederherstellung Server stoppen und --ja angeben.`);
  } else {
    const done = recovery
      ? recoverDataRestore(dataDir, { rollback: source === '--rollback', workerStopped: flags[0] === '--worker-stopped' })
      : restoreDataBackup(dataDir, resolve(source));
    if (done.cancelledPreparation) {
      console.log('Unterbrochene Vorbereitung beendet. Aktive Daten unverändert. Für einen neuen Versuch die Sicherung erneut mit --ja wählen.');
    } else {
      console.log(`Wiederhergestellt und geprüft: ${done.restored} Datei(en). Vorsicherung: ${done.previous}`);
    }
  }
} catch (error) {
  console.error('Abgebrochen:', error.message);
  process.exitCode = 1;
}
