// Local UI text only. Never translate player input, protocol values or room state wholesale.
'use strict';
window.I18n = (() => {
  const key = 'poker:language';
  let language = 'de', wanted = 'de';
  try { wanted = JSON.parse(localStorage.getItem(key)) === 'en' ? 'en' : 'de'; } catch { /* German remains the default. */ }

  // ---------- Englische Wörterbücher: Sie sind groß, deshalb lädt sie nur, wer Englisch liest ----------
  // Welche eine Seite braucht, steht an ihrem Skript: <script src="/i18n.js" data-en="/i18n-en.js …">. Jede dieser Dateien meldet sich am Ende mit loaded().
  // Bis alle da sind, bleibt die Seite deutsch; dann wechselt sie als Ganzes. Lädt eine Datei nicht, bleibt es bei Deutsch.
  const missing = new Set(window.EN ? [] : (document.currentScript?.dataset.en || '').split(' ').filter(Boolean)); // window.EN: schon vorher geladen
  const early = missing.size > 0 && wanted === 'en'; // schon beim Öffnen Englisch
  let loading = null, turn = 0, catalog = [], done = null;
  window.EN ??= {};
  if (!missing.size) language = wanted;
  // Noch vor den übrigen Skripten laden, damit gleich der erste Bildschirm stimmt
  else if (early) for (const file of missing) document.write(`<script src="${file}"></${'script'}>`);
  function loaded(file) {
    missing.delete(file);
    if (missing.size) return;
    if (early && document.readyState === 'loading') language = 'en';
    configureGames();
    done?.();
  }
  /** Fehlende Wörterbücher holen. Nach einem Fehlschlag versucht es der nächste Aufruf von vorn. */
  function load() {
    if (!missing.size) return Promise.resolve();
    return loading ??= new Promise((resolve, reject) => {
      done = resolve;
      for (const file of missing) {
        const script = Object.assign(document.createElement('script'), { src: file, onerror: () => { script.remove(); reject(new Error(file)); } });
        document.head.append(script);
      }
    }).finally(() => { loading = done = null; });
  }

  const normal = (s) => String(s).replace(/\s+/g, ' ').trim();
  // Ohne Wörterbuch ist noch offen, was sich übersetzen lässt: Dann merkt sich die Seite jeden verfassten Text, um später umschalten zu können.
  // Sie schreibt ihn als reinen Text zurück, ein HTML-Zeichen wie &nbsp; stünde dann buchstäblich da.
  const known = (text) => !/&#?\w+;/.test(text) && (missing.size ? /\p{L}/u.test(text) : Object.hasOwn(window.EN, normal(text)));
  const t = (source) => {
    if (language !== 'en' || !Object.hasOwn(window.EN, normal(source))) return source;
    const text = String(source);
    return text.match(/^\s*/)[0] + window.EN[normal(source)] + text.match(/\s*$/)[0];
  };
  function configureGames(games = catalog) {
    catalog = games;
    if (missing.size) return; // folgt mit loaded()
    for (const game of games) {
      const english = window.EN_GAMES?.[game.id];
      if (english) for (const field of ['name', 'description']) if (game[field]) window.EN[normal(game[field])] = english[field]; // die Verwaltung kennt nur den Namen
      // „Phase 10 Kurze Partie“ → „Phase 10 (Short game)“, so wie der Server die Namen zusammensetzt
      for (const { id, name, displayName } of game.variants || []) if (id !== 'classic' && !displayName) window.EN[normal(`${game.name} ${name}`)] = `${english?.name || game.name} (${window.EN[normal(name)] || name})`;
      if (game.workPackage?.startsWith('SOLO-') && game.english) {
        for (const field of ['description','mechanics','design']) if (typeof game.english[field] === 'string') window.EN[normal(game[field])] = game.english[field];
        for (const field of ['features','dependencies','acceptance']) (game[field] || []).forEach((text, i) => { if (typeof game.english[field]?.[i] === 'string') window.EN[normal(text)] = game.english[field][i]; });
      }
    }
  }
  // ---------- Einzahl ----------
  // Deutsche Vorlagen nennen die Mehrzahl. Kommt als Zahl genau eine 1 hinein, steht das Wort dahinter in der Einzahl: „1 Karte“, „1 verdeckte Lebenskarte“.
  // Hier stehen die Wortenden. Englische Vorlagen geben beide Formen selbst an: {0|card|cards}.
  const ONE = { karten: 'karte', punkte: 'punkt', punkten: 'punkt', chips: 'chip', spiele: 'spiel', spielen: 'spiel', partien: 'partie', runden: 'runde', züge: 'zug', paare: 'paar', schübe: 'schub', zügen: 'zug',
    stiche: 'stich', stichen: 'stich', steine: 'stein', steinen: 'stein', augen: 'auge', würfe: 'wurf', würfen: 'wurf', würfeln: 'würfel', stimmen: 'stimme', fragen: 'frage',
    antworten: 'antwort', beiträge: 'beitrag', sätze: 'satz', begriffe: 'begriff', folgen: 'folge', felder: 'feld', feldern: 'feld', schiffe: 'schiff', klappen: 'klappe', striche: 'strich',
    strichen: 'strich', grundstücke: 'grundstück', häuser: 'haus', hotels: 'hotel', kredite: 'kredit', kinder: 'kind', truppen: 'truppe', gebiete: 'gebiet', phasen: 'phase', etappen: 'etappe',
    hornochsen: 'hornochse', widersprüche: 'widerspruch', wölfe: 'wolf', händen: 'hand', decks: 'deck', siege: 'sieg', siegen: 'sieg', plätze: 'platz', tische: 'tisch', stationen: 'station',
    varianten: 'variante', vorschläge: 'vorschlag', einsprüche: 'einspruch', verstecke: 'versteck', minen: 'mine', straßen: 'straße', hilfen: 'hilfe', linien: 'linie', formen: 'form', wege: 'weg', nachbarn: 'nachbar', schilde: 'schild', ziffern: 'ziffer', kommentare: 'kommentar', einträge: 'eintrag', konten: 'konto', erfolge: 'erfolg', sekunden: 'sekunde', minuten: 'minute', stunden: 'stunde' };
  const FEMININE = /(?:e|antwort|station|hand|ziffer|form)$/i, NEUTER = /(?:spiel|haus|hotel|kind|gebiet|feld|grundstück|konto|deck|versteck|schiff)$/i;
  const PLURAL = new RegExp(`(?:${Object.keys(ONE).join('|')})$`, 'i');
  const single = (noun) => noun.replace(PLURAL, (many) => (many === noun ? many[0] + ONE[many.toLowerCase()].slice(1) : ONE[many]));
  /** Der Text hinter einem eingesetzten Wert. before: das Zeichen davor, denn in „3/1 Karten“ oder „2–1 Punkte“ zählt die 1 nichts */
  const afterValue = (value, rest, before = '') => (language === 'en' || String(value) !== '1' || /[\d.,/–-]/.test(before) ? rest
    : rest.replace(/^((?:<[^<>]*>)*\s+(?:<[^<>]*>)*)(\p{Ll}+en?)?( ?)(\p{Lu}[\p{L}-]*)/u, (all, gap, adjective = '', space, noun) => {
      const one = single(noun);
      if (!adjective || adjective.endsWith('en') || FEMININE.test(one)) return gap + adjective + space + one; // „1 offene Karte“, „mit 1 verlorenen Punkt“
      return NEUTER.test(one) ? `${gap}${adjective}s ${one}` : all; // „1 gewertetes Spiel“. „1 offener Zug“ oder „1 offenen Zug“ sagt die Stelle selbst
    }));
  /** Zahl und Wort ohne Vorlage: count(1, 'Karten', 'card|cards') → „1 Karte“ oder “1 card” */
  const count = (n, source, english) => `${n}${language === 'en' ? ` ${english.split('|')[Number(n) === 1 ? 0 : 1]}` : afterValue(n, ` ${source}`)}`;

  // Translate the authored template before inserting values. Names, chat, custom prompts,
  // HTML-escaped user input and data attributes are never dictionary lookup candidates.
  const html = (parts, ...values) => {
    if (typeof parts === 'string') return fragment(parts);
    const source = parts.reduce((s, part, i) => s + part + (i < values.length ? `\uE000${i}\uE001` : ''), '');
    return fragment(source).replace(/\uE002\uE000(\d+)\uE001\|([^|]*)\|([^\uE003]*)\uE003/g, (_, i, one, many) => (String(values[Number(i)]) === '1' ? one : many))
      .replace(/\uE000(\d+)\uE001([^\uE000]*)/g, (_, i, rest, at, all) => { const value = String(values[Number(i)] ?? ''); return value + afterValue(value, rest, all[at - 1]); });
  };
  function phrase(source) {
    const slots = [];
    const canonical = source.replace(/\uE000\d+\uE001/g, (slot) => `{${slots.push(slot) - 1}}`);
    const result = t(canonical);
    // {0|card|cards} wählt nach der Zahl in Wert 0, wie bei den Meldungen des Servers
    return result === canonical ? source : String(result).replace(/\{(\d+)(\|[^|}]*\|[^|}]*)?\}/g, (_, i, forms) => (forms ? `\uE002${slots[Number(i)]}${forms}\uE003` : slots[Number(i)] ?? ''));
  }
  const attrEscape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  function fragment(source) {
    source = source.replace(/<([a-z][\w-]*)(\s[^<>]*?)?>([^<>\uE000]+)<\/\1>/gi, (all, tag, attrs = '', text) =>
      known(text) && !/\bdata-i18n/.test(attrs)
        ? `<${tag}${attrs} data-i18n-source="${attrEscape(text)}">${text}</${tag}>` : all);
    return source.split(/(<[^>]*>)/g).map((part) => part.startsWith('<')
      ? part.replace(/(?<![\w-])(aria-label|title|placeholder)="([^"]*)"/g, (_, attr, value) => `${attr}="${phrase(value)}"${!value.includes('\uE000') && known(value) ? ` data-i18n-${attr}="${attrEscape(value)}"` : ''}`)
      : phrase(part)).join('');
  }
  const originals = new WeakMap(), originalAttributes = new WeakMap();
  function staticText(root) {
    const elements = (selector) => [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)];
    for (const el of elements('[data-i18n-source]')) { const text = t(el.dataset.i18nSource); if (el.textContent !== text) el.textContent = text; }
    for (const attr of ['aria-label', 'title', 'placeholder']) for (const el of elements(`[data-i18n-${attr}]`)) el.setAttribute(attr, t(el.getAttribute(`data-i18n-${attr}`)));
    for (const el of elements('[data-i18n]')) {
      if (!originals.has(el)) originals.set(el, el.textContent);
      const text = t(originals.get(el)); if (el.textContent !== text) el.textContent = text;
    }
    for (const el of elements('[data-i18n-attrs]')) {
      let saved = originalAttributes.get(el);
      if (!saved) { saved = Object.fromEntries(el.dataset.i18nAttrs.split(' ').map((a) => [a, el.getAttribute(a)])); originalAttributes.set(el, saved); }
      for (const [attr, value] of Object.entries(saved)) el.setAttribute(attr, t(value));
    }
  }
  const mirror = () => document.querySelectorAll('[data-language]').forEach((el) => { el.value = language; });
  function apply(value, persist) {
    language = wanted = value;
    if (persist) try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* usable without storage */ }
    document.documentElement.lang = value;
    staticText(document);
    mirror();
    window.dispatchEvent(new CustomEvent('languagechange', { detail: value }));
    return true;
  }
  /** Sprache wechseln, sofort oder sobald das Wörterbuch da ist. Lädt es nicht, bleibt die bisherige, „languageerror“ sagt Bescheid, und mit der
   *  nächsten Verbindung klappt es von selbst. */
  function select(value, persist = true) {
    if (!['de', 'en'].includes(value)) return Promise.resolve(false);
    const mine = ++turn; wanted = value;
    if (value === 'de' || !missing.size) return Promise.resolve(apply(value, persist));
    return load().then(() => mine === turn && apply(value, persist), () => {
      if (mine !== turn) return false; // inzwischen anders entschieden
      mirror(); window.dispatchEvent(new CustomEvent('languageerror'));
      return false;
    });
  }
  document.addEventListener('change', (event) => { if (event.target.matches('[data-language]')) select(event.target.value); });
  // Wer zur Sprachwahl greift, wechselt wahrscheinlich gleich: Bis er gewählt hat, ist das Wörterbuch da.
  for (const type of ['pointerover', 'focusin']) document.addEventListener(type, (event) => { if (event.target.matches?.('[data-language]')) load().catch(() => { /* der Wechsel selbst meldet es */ }); });
  window.addEventListener('online', () => { if (wanted !== language) select(wanted, false); });
  window.addEventListener('storage', (event) => { if (event.key === key) { let value; try { value = JSON.parse(event.newValue); } catch { return; } select(value === 'en' ? 'en' : 'de', false); } });
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.lang = language; staticText(document); mirror();
    if (early && missing.size) select('en', false); // nicht geladen: noch einmal versuchen
    // Only explicitly marked, authored copy is refreshed. Never inspect arbitrary text.
    const observer = new MutationObserver((changes) => {
      for (const change of changes) for (const node of change.addedNodes) if (node.nodeType === 1) staticText(node);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  const selector = () => `<label class="language-choice"><span>${language === 'en' ? 'Language' : 'Sprache'}</span><select data-language aria-label="${language === 'en' ? 'Language' : 'Sprache'}"><option value="de"${language === 'de' ? ' selected' : ''}>Deutsch</option><option value="en"${language === 'en' ? ' selected' : ''}>English (Beta)</option></select></label>`;
  function number(value, lang = language) {
    if (lang !== 'en') return value;
    const text = String(value).trim().replace(/\u2212/g, '-');
    if (!/^[+-]?(?:\d+(?:\.\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?)$/.test(text)) return null;
    const result = Number(text.replaceAll(',', ''));
    return Number.isFinite(result) ? result : null;
  }
  function numberDraft(value, from, to) {
    if (from === to || !value.trim() || /[.,]$/.test(value.trim())) return value;
    let result;
    if (from === 'en') result = number(value, 'en');
    else {
      // Match the German estimate parser, including grouped thousands and signs.
      let text = value.replace(/[\s\u00a0'’]/g, '').replace(/^\+/, '').replace(/^−/, '-');
      if (!/^-?[\d.,]+$/.test(text) || text.length > 30 || !/\d/.test(text)) return value;
      text = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text) ? text.replaceAll('.', '').replace(',', '.') : text.replace(',', '.');
      result = Number(text);
    }
    if (result === null || !Number.isFinite(result) || Math.abs(result) > 1e15) return value;
    // String() emits exponent notation for small values, which estimate inputs reject.
    const text = result.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 21 });
    return to === 'de' ? text.replace('.', ',') : text;
  }
  const locale = () => language === 'en' ? 'en-GB' : 'de-DE';
  const numberFormats = new Map();
  function formatNumber(value) {
    const key = locale();
    if (!numberFormats.has(key)) numberFormats.set(key, new Intl.NumberFormat(key));
    return numberFormats.get(key).format(Number(value || 0));
  }
  const content = (source, english) => language === 'en' && typeof english === 'string' ? english : source;

  // ---------- Meldungen vom Server: { text, m } ----------
  // text ist der fertige deutsche Satz, m seine Vorlage mit den eingesetzten Werten (Aufbau: message.js). Übersetzt werden nur Vorlagen und
  // ausdrücklich markierte Wörter, nie ein Spielername oder eine Eingabe. Das Ergebnis ist reiner Text; wer es in HTML setzt, maskiert es.
  const own = (table, key) => (table && Object.hasOwn(table, key) ? table[key] : undefined);
  const english = (source, game) => own(own(window.EN_MESSAGES_BY_GAME, game), source) ?? own(window.EN_MESSAGES, source) ?? own(window.EN, source)
    ?? (/\p{L}/u.test(source.replace(/\{\d+\}/g, '')) ? undefined : source); // „{0} → {1}“ gilt in jeder Sprache
  const amount = (value) => (typeof value === 'number' ? value : value?.n ?? value?.l?.length ?? 1);
  function build(data, say) {
    if (Array.isArray(data)) return say(data[0], data.length === 1).replace(/\{(\d+)(?:\|([^|}]*)\|([^|}]*))?\}([^{]*)/g, (_, i, one, many, rest, at, all) => {
      const value = data[Number(i) + 1];
      if (value === undefined) throw new Error('Wert fehlt'); // dann gilt der fertige Satz
      const shown = one === undefined ? build(value, say) : amount(value) === 1 ? one : many;
      return shown + afterValue(shown, rest, all[at - 1]);
    });
    if (typeof data !== 'object') return String(data);
    if (!data.l) return data.de === undefined ? formatNumber(data.n) : content(data.de, data.en);
    const items = data.l.map((item) => build(item, say));
    return language === 'en' && data.s === ' und ' && items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items.join(data.s);
  }
  /** words(wort) nennt markierte Wörter anders, z. B. Karten beim deutschen Blatt. fallback steht statt des deutschen Satzes, wenn die Übersetzung fehlt. */
  function message(entry, { game, words = null, fallback } = {}) {
    const text = String(entry?.text ?? '');
    try {
      const m = Array.isArray(entry?.m) && typeof entry.m[0] === 'string' ? entry.m : null, named = (source, isWord) => (isWord && words ? words(source) : source);
      if (language !== 'en') return m ? build(m, named) : text;
      if (!m) return english(text, game) ?? fallback ?? text; // fester Satz oder Eintrag aus einem älteren Spielstand
      if (m.length > 1 && english(m[0], game) === undefined) return fallback ?? text;
      return build(m, (source, isWord) => { const name = named(source, isWord); return english(name, game) ?? name; });
    } catch { return text; } // unbekannte Form: Der fertige Satz stimmt immer
  }
  return { t, html, count, message, loaded, load, select, selector, staticText, configureGames, content, number, numberDraft, formatNumber, get language() { return language; }, get locale() { return locale(); }, /** auch wenn das Wörterbuch dafür noch fehlt */ get chosen() { return wanted; } };
})();
