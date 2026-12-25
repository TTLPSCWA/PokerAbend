import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Use the real browser catalogue/runtime in isolated UI unit tests.
/** admin: mit dem Wörterbuch der Verwaltung, das nur /admin lädt */
export function i18nContext(globals = {}, initial = 'de', { admin = false } = {}) {
  const saved = new Map([['poker:language', JSON.stringify(initial)]]);
  const listeners = new Map();
  const context = vm.createContext({
    document: { addEventListener() {}, querySelectorAll: () => [], documentElement: { lang: 'de' } },
    localStorage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) },
    addEventListener: (name, fn) => listeners.set(name, fn),
    dispatchEvent: (event) => listeners.get(event.type)?.(event),
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options?.detail; } },
    ...globals,
  });
  context.window = context;
  for (const file of ['i18n-en.js', 'i18n-messages-en.js', 'i18n-rules-en.js', ...(admin ? ['i18n-admin-en.js'] : []), 'i18n.js']) vm.runInContext(readFileSync(new URL('../public/' + file, import.meta.url), 'utf8'), context);
  context.messageText ??= (entry, fallback) => context.I18n.message(entry, { fallback }); // in core.js mit Spiel und Kartenblatt des offenen Tisches
  // Die echten Zeilen aus core.js, soweit ein Test sie nicht ersetzt. serverText braucht dazu esc aus globals
  const core = readFileSync(new URL('../public/core.js', import.meta.url), 'utf8');
  for (const name of ['serverText', 'refusalText']) if (!context[name]) vm.runInContext(core.match(new RegExp(`const ${name} = .*;`))[0].replace('const ', 'window.'), context);
  return context;
}

/** Der gemeinsame Baustein der Pokerspiele (Chips, Handnamen) in einer Sprache */
export function pokerChips(language) {
  const context = i18nContext({}, language);
  vm.runInContext(readFileSync(new URL('../public/games/five-card-draw/poker-chips.js', import.meta.url), 'utf8'), context);
  return context.PokerChips;
}
