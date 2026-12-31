// Jeder verfasste Text der Seiten ist auf Englisch zu haben: Startseite, Tische, Einzelspiele, Anmeldung und Verwaltung.
// Gelesen wird der Quelltext (ui-text-scan.js), also auch, was ein Rundgang im Browser nie öffnet. Meldungen des Servers prüft messages.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GAMES, SINGLEPLAYER_GAMES } from '../games/index.js';
import { german } from './german.js';
import { i18nContext } from './i18n-harness.js';
import { ROOT } from './message-scan.js';
import { normal, scanTexts, segments } from './ui-text-scan.js';

const NONE = '∅', games = Object.values(GAMES).map((game) => ({ ...game }));
/** Schlägt so nach wie eine Seite: feste Beschriftung, Wort oder Satz vom Server, Kartentext mit Feldnamen */
function dictionary(options) {
  const c = i18nContext({}, 'en', options); c.I18n.configureGames(games);
  return (text) => { let slot = 0; return [text, text.replace(/\{field:\d+\}/g, () => `{${slot++}}`)].some((t) => Object.hasOwn(c.EN, normal(t)) || c.I18n.message({ text: t }, { fallback: NONE }) !== NONE || Object.values(c.EN_MESSAGES_BY_GAME).some((own) => own[t])); };
}
const hub = dictionary(), office = dictionary({ admin: true }), known = (text, file) => (file.startsWith('server/admin/') ? office : hub)(text);
const rules = i18nContext({}, 'en').EN_RULES, rulesInEnglish = (id) => !!rules[id];

// ---------- Was deutsch bleiben darf, mit Grund ----------
const STREET = /(?:gasse|weg|platz|straße|allee|ring|höhe|ufer|winkel|bogen|hof|steg|pfad|halt|werk)$/;
const KEEPS = [
  ['public/games/monopoly/data.js', STREET, 'Straßennamen sind Eigennamen'], ['public/games/monopoly-deal/cards.js', STREET, 'Straßennamen sind Eigennamen'],
  ['public/games/theme-worlds/tw-01.js', /^[\p{Lu}\d][\p{L}-]+(?: \p{L}+){0,3}$/u, 'Orte der Themenwelt sind Eigennamen'],
  ['public/games/card-worlds/worlds.js', /^[\p{L}\d][\p{L}\d– ]+$/u, 'Farbnamen im Entwurf der Welt, die Seite zeigt nur die Farbe'],
  ['public/games/monopoly-deal/cards.js', /^Grundstücke für einen Satz\.$/, 'cardText() setzt den Satz in der Sprache der Seite zusammen'],
  ['public/games/zahlenzoo/logic.js', /./, 'Frage aus festen Teilen, questionText() in zahlenzoo.js übersetzt sie'],
  ['public/games/gedaechtnis-kueche/logic.js', /^\p{L}+$/u, 'Zutaten, die englischen Namen stehen in derselben Reihenfolge in ENGLISH'],
  ['public/games/labyrinth-brett/labyrinth-brett.js', /^\p{L}+$/u, 'Schätze, die englischen Namen stehen in derselben Reihenfolge in english'],
  ['public/games/maumau/maumau.js', /^ein(?:e|en)? /, 'Teile eines deutschen Satzes, playHint() hat daneben einen englischen'],
  ['public/games/kit.js', /^(?:Unter|Ober|König)$/, 'Karten des deutschen Blatts, erst als „Eichel Unter“ übersetzt (acorns in messages.test.js)'],
  ['public/datenschutz.js', /^Datenschutz · /, 'Seitentitel, der englische steht daneben'],
  ['public/singleplayer/', /\|[\p{Lu}\d][^|]+$/u, 'Levelzeilen: Der Name steht darin auf Deutsch und danach auf Englisch'],
  ['server/admin/admin.js', /^BESTENLISTE ZURÜCKSETZEN$/, 'Bestätigungstext, den der Server genau so verlangt'],
  ['public/games/monopoly/themes.js', /./, 'Prüfung einer Design-Datei, steht nur in der Konsole'], ['public/games/monopoly/theme-manifest.js', /./, 'Prüfung einer Design-Datei, steht nur in der Konsole'],
  ['public/games/theme-worlds/registry.js', /./, 'Prüfung einer Design-Datei, steht nur in der Konsole'], ['public/material/index.js', /./, 'Namen und Fehler der Materialbibliothek, nur im Code'],
];
// Ein kleines Wort kann Kennung oder Text sein. Diese sind Kennungen: Seiten, Reiter, Klassen, Effekte, Klänge, Browserereignisse
const IDS = new Set((`abend altstadt amor anklage anzeige auftauchen aussehen aussetzen auto bedienung bestenliste betrieb blindmode brett danach daten datenschutz eieruhr einstellungen einzelspieler erfindung erfolge favoriten fehler festnahme feuer
  bauplatz dach falle flamme froh hieb kiste parcours schutz weh wolken
  frosch funktion funktionen gerettet ghosthunt grandhand grassblock hase hashchange hexe highpass hochzeit holz jahrmarkt jetzt kamin karten katze kneipe komfort korn kupfer lichtshow liebende matt monopol nacht oder plakette planung pointercancel
  pointerdown pointermove pyramide rausch regeln ritter ruhig schlaf schwall settingschange siegpunkt sonne spiel spiele stadtregen stammtisch stapel strassenbau stylesheet tabindex thronsaal tische ton touchstart verlauf vollmond voxel weg weiss wolle
  zeit zeitwechsel zugestellt`).split(/\s+/).concat(Object.keys(GAMES), Object.keys(SINGLEPLAYER_GAMES)));

/** Texte ohne englische Fassung; changed ersetzt Dateien, damit der Test einen Fehler einbauen kann */
function gaps(changed) {
  const found = scanTexts({ known, german, rulesInEnglish }, changed), used = new Set(), ids = new Set();
  const keeps = ({ file, text }) => KEEPS.some((entry) => file.startsWith(entry[0]) && entry[1].test(text) && used.add(entry));
  const list = [...found.missing, ...found.bypass, ...found.data].filter((x) => !(found.missing.includes(x) ? false : known(x.text, x.file))).filter((x) => {
    if (IDS.has(x.text) && !found.missing.includes(x)) return !ids.add(x.text);
    return !keeps(x);
  });
  return { list: [...new Set(list.map((x) => `${x.file}:${x.line}: „${x.text}“${found.bypass.includes(x) ? ' wird ohne Übersetzung ausgegeben (I18n.t, I18n.html oder uiText)' : ' hat keine englische Fassung'}`))], stale: [...KEEPS.filter((entry) => !used.has(entry)).map(([file, , why]) => `${file}: ${why}`)] };
}
test('Jeder verfasste Text einer Seite hat eine englische Fassung und wird durch sie ersetzt', () => {
  const { list, stale } = gaps();
  assert.deepEqual(list, [], 'Übersetzung in public/i18n-en.js (Verwaltung: i18n-admin-en.js) ergänzen; eine Kennung gehört in IDS, ein Eigenname in KEEPS');
  assert.deepEqual(stale, [], 'überholte Ausnahme in KEEPS');
});

/* eslint-disable no-template-curly-in-string -- Quelltext, den der Scan lesen soll */
test('Eine neue Lücke fällt auf: Beschriftung, Vorlage, Tabelle, Direktausgabe, Dialog, Attribut und kleines Wort', () => {
  const file = 'public/evening-plans.js', text = readFileSync(join(ROOT, file), 'utf8');
  const probe = ["toast(I18n.t('Kartoffelsuppe ist fertig'));", 'I18n.html`<b>${n} Kartoffeln geschält</b>`;', "const TOPF = { klein: 'Kleiner Topf', gross: 'Großer Kessel' };", "element.innerHTML = '<p>Suppe wird warm</p>';",
    "ask({ title: 'Suppe umrühren?', text: name });", 'element.innerHTML = `<button aria-label="Deckel abnehmen">x</button>`;', "chip('gewürzt');"].join('\n');
  const all = gaps({ [file]: `${text}\n${probe}\n` }).list.join('\n');
  for (const [part, how] of [['Kartoffelsuppe ist fertig', 'hat keine'], ['{0} Kartoffeln geschält', 'hat keine'], ['Kleiner Topf', 'hat keine'], ['Großer Kessel', 'hat keine'], ['Suppe wird warm', 'wird ohne'], ['Suppe umrühren?', 'hat keine'], ['Deckel abnehmen', 'wird ohne'], ['gewürzt', 'hat keine']]) {
    assert.ok(all.includes(`„${part}“ ${how}`), `${part}\n${all}`);
  }
  assert.equal(all.split('\n').length, 8, all);
});
/* eslint-enable no-template-curly-in-string */

// ---------- Spielekatalog ----------
const SAME_NAME = new Set(['Schocken', '6 nimmt!', 'Städtehandel']); // heißen auch auf Englisch so
test('Name, Beschreibung, Varianten, Einstellungen und die Felder beim Eröffnen gibt es für jedes Spiel auf Englisch', () => {
  const { I18n } = i18nContext({}, 'en'), all = [...Object.values(GAMES), ...Object.values(SINGLEPLAYER_GAMES)];
  I18n.configureGames(all.map((game) => ({ ...game })));
  const options = (list = []) => list.flatMap((o) => [o.label, o.hint, o.help, ...(o.values || []).map((v) => v.label)]);
  const texts = (g) => [g.name, g.description, g.createHint, ...options(g.options), ...options(g.createFields), ...(g.variants || []).flatMap((v) => [v.name, v.description, v.note, ...options(v.options)])];
  const missing = all.flatMap((g) => texts(g).filter((text) => text && !SAME_NAME.has(text) && german(text) && I18n.t(text) === text).map((text) => `${g.id}: ${text}`));
  assert.deepEqual([...new Set(missing)], []);
});

// ---------- Fester Text in den HTML-Dateien ----------
const SAME = new Set(['Spieleabend', 'Admin', 'Admin · Spieleabend', 'Tickets', 'Community', 'Trending', 'Deutsch', 'English', 'English (Beta)', 'Status', 'Filter', 'Meme-Duell', 'Omaha', 'Poker', 'Texas Hold’em', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'features.json', '.env', 'Navigation', 'Version', 'GitHub', 'Avatar', 'OK']);
// Diese Stellen füllt ein Skript vor dem ersten Anzeigen und nach jedem Sprachwechsel neu (hub.js: renderProfileChip, openProfile, Seitenleiste)
const FILLED = new Set(['Profil ändern', 'Seitenleiste ausklappen', 'Wie heißt du?']);
/** Alles, was in einer Seite steht, bevor ein Skript läuft, trägt eine Marke, sonst bliebe es beim Umschalten deutsch */
function unmarked(html) {
  const out = [], open = [];
  for (const [, tag, close, name, attributes, text] of html.replace(/<!doctype[^>]*>|<!--[\s\S]*?-->|<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, '').matchAll(/(<(\/?)([a-z][\w-]*)((?:\s[^<>]*)?)>)|([^<]+)/gi)) {
    if (tag) {
      if (close) { while (open.length && open.pop().name !== name); continue; }
      const marked = (/data-i18n-attrs="([^"]*)"/.exec(attributes)?.[1] || '').split(' ');
      for (const [, attribute, value] of attributes.matchAll(/(?<![\w-])(aria-label|title|placeholder|alt)="([^"]*)"/g)) if (segments(`<i title="${value}">`).length && !SAME.has(value)) out.push(marked.includes(attribute) ? { value } : { value, why: `${attribute} ohne data-i18n-attrs` });
      if (!/\/$/.test(attributes) && !/^(?:br|hr|img|input|link|meta|source)$/.test(name)) open.push({ name, marked: /\bdata-i18n(?![\w-])/.test(attributes) });
    } else {
      const value = normal(text.replaceAll('&amp;', '&').replaceAll('&nbsp;', ' '));
      if (/\p{L}{2,}/u.test(value.replace(/\{\{\w+\}\}/g, '')) && !SAME.has(value)) out.push(open.at(-1)?.marked ? { value } : { value, why: 'ohne data-i18n' });
    }
  }
  return out;
}
test('HTML-Dateien: Jeder feste Text ist markiert und auf Englisch da', () => {
  for (const [file, translate] of [['public/index.html', hub], ['server/login.html', hub], ['server/admin/admin.html', office]]) {
    const found = unmarked(readFileSync(join(ROOT, file), 'utf8'));
    assert.ok(found.length > 2, file);
    assert.deepEqual(found.filter((x) => (x.why || !translate(x.value)) && !FILLED.has(x.value)).map((x) => `${x.value}: ${x.why || 'ohne englische Fassung'}`), [], file);
  }
  assert.deepEqual(unmarked('<p>Suppe</p><p data-i18n>Topf</p><input placeholder="Salz"><b title="Pfeffer" data-i18n-attrs="title">1</b>').filter((x) => x.why).map((x) => x.value), ['Suppe', 'Salz']);
});
