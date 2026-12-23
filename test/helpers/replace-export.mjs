// Für Testserver: ersetzt eine Funktion eines Servermoduls, bevor es geladen wird. Das Modul selbst und alle übrigen Exporte bleiben unverändert.
import { register } from 'node:module';

/** file ab dem Projektordner; body ist der Quelltext der neuen Funktion und kennt original (die echte) und options (ihr Argument). */
export function replaceExport(file, name, body) {
  const url = new URL('../../' + file, import.meta.url).href, original = JSON.stringify(url + '?original');
  const source = `export * from ${original}; import { ${name} as original } from ${original}; export function ${name}(options) { ${body} }`;
  const loader = `export function load(url, context, next) { return url === ${JSON.stringify(url)} ? { format: "module", source: ${JSON.stringify(source)}, shortCircuit: true } : next(url, context); }`;
  register('data:text/javascript,' + encodeURIComponent(loader), import.meta.url);
}

/** Bots denken TEST_BOT_DELAY ms statt 800 ms nach. Regeln, Fristen und Entscheidungen bleiben gleich. */
export function shortenBotDelay() {
  if (Number(process.env.TEST_BOT_DELAY)) replaceExport('server/bots.js', 'createBotRunner', `return original({ ...options, delay: ${Number(process.env.TEST_BOT_DELAY)} });`);
}
