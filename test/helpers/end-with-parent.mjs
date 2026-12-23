// Mit --import in Testserver geladen: Die Eingabe hängt am Testprozess. Endet er – auch nach Abbruch oder SIGKILL –,
// endet die Eingabe und damit der Server. So bleibt kein Server mit belegtem Port und Speicher zurück.
// Rechenprozesse (Worker) laden --import ebenfalls, haben aber keine Eingabe: Sie blieben sonst sofort stehen.
import { isMainThread } from 'node:worker_threads';

if (isMainThread) process.stdin.on('close', () => process.exit()).resume().unref?.();
