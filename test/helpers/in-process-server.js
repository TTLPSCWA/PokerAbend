// Server im Testprozess statt als Kindprozess: Nur so sieht die Abdeckungsmessung seinen Code (beendete Kindprozesse liefern unter
// Windows keine Messdaten). server/index.js liest seine Umgebung beim Import, deshalb je Testdatei genau ein Aufruf im before()-Haken.
import { after } from 'node:test';
import { once } from 'node:events';

let http = null;
// Takte des Servers hielten den Prozess sonst fest. exit() ohne Zahl: Der Ergebniscode des Testlaufs bleibt erhalten.
after(() => { http?.closeAllConnections?.(); http?.close(); setTimeout(() => process.exit(), 50).unref(); });

/** Startet den Server mit sicheren Vorgaben und env (mindestens DATA_DIR) und liefert seine Adresse. Endet mit der Testdatei. */
export async function inProcessServer(env) {
  Object.assign(process.env, { POKER_NO_DOTENV: '1', PORT: '0', CREATE_LIMIT: '500', ...env });
  ({ http } = await import('../../server/index.js'));
  if (!http.listening) await once(http, 'listening');
  return `http://localhost:${http.address().port}`;
}
