// Steht auf einer englischen Seite noch Deutsch, oder irgendwo „1 Karten“? Gelesen wird, was wirklich zu sehen oder zu hören ist:
// Texte, Beschriftungen, Tooltips, Platzhalter. Den Quelltext prüfen ui-texts.test.js, messages.test.js und number-forms.test.js.
import { readFileSync } from 'node:fs';
import { TERRITORIES } from '../../games/gebietskampf/map.js';
import { GAMES, SINGLEPLAYER_GAMES } from '../../games/index.js';
import { decide } from '../../games/luegenbaron/bot.js';
import { PLACEHOLDERS } from '../../games/party-room.js';
import { CATALOG } from '../../games/wer-bin-ich/room.js';
import { foreign, germanWords, QUESTION_NAMES } from '../german.js';
import { i18nContext } from '../i18n-harness.js';

const { EN_GAMES } = i18nContext({}, 'en');
// Eigennamen gelten in beiden Sprachen: Spiele, die im Englischen genauso heißen, die Karten des deutschen Blatts, Würfe beim Schocken und die Orte der Spielbretter
const NAMES = new Set(Object.keys({ ...GAMES, ...SINGLEPLAYER_GAMES }).flatMap((id) => germanWords(EN_GAMES[id]?.name || '')).map((word) => word.toLowerCase()).concat('unter', 'ober', 'schock'));
const STREETS = /\p{Lu}[\p{L}-]*(?:gasse|weg|platz|straße|allee|ring|höhe|ufer|winkel|bogen|hof|steg|pfad|halt|werk)(?!\p{L})/gu;

// Was in einem Spiel deutsch bleibt, mit Grund
const WORDS = [/(?<!\p{L})\p{Lu}{2,}(?!\p{L})/gu];
export const STAYS_GERMAN = {
  scrabble: WORDS, wortjagd: WORDS, // gelegt und gesucht werden deutsche Wörter
  schaetzmeister: [/^Source: .*/gu, ...QUESTION_NAMES], // Name der Quelle, Berge und Sender
  schlagfertig: [...PLACEHOLDERS, ...QUESTION_NAMES], werhatdasgesagt: PLACEHOLDERS, // Antworten der Computer: Eine mitgeschickte Übersetzung würde verraten, von wem sie sind
  gebietskampf: TERRITORIES.map((t) => t.name), // Orte der erfundenen Karte
  'wer-bin-ich': [new RegExp(`(?<!\\p{L})(?:${CATALOG.tiere.words.join('|')})(?!\\p{L})`, 'gu')], // was der Computer auf leere Zettel schreibt: Eine Übersetzung würde verraten, welcher von ihm ist
  luegenbaron: JSON.parse(readFileSync(new URL('../../games/luegenbaron/facts.json', import.meta.url), 'utf8')).flatMap(({ quelle, truth }) => [quelle.title, ...(truth.de === truth.en ? [truth.en] : [])]) // Quellen und Lösungen wie „Cassini“
    .concat(['name', 'place', 'thing'].flatMap((type) => Array.from({ length: 30 }, (_, i) => decide({ stage: 'write', type }, 'bot', 'easy', () => 0, i).args[0])).filter(({ text, textEn }) => text === textEn).map(({ text }) => text)), // Lügen der Computer wie „Chile“
  'monopoly-deal': ['Deal Breaker', 'Just Say No', 'Sly Deal', 'Forced Deal', 'Debt Collector', 'It\'s My Birthday', 'Pass Go', 'Double the Rent'], // so heißen die Aktionskarten in jeder Sprache
  'omaha-hi-lo': ['8-or-better', 'High', 'Low'], // die beiden Pots
  'tickendes-paket': [/(?<!\p{L})\p{Lu}(?:ba|ro|li|mu|ta|ne|so|ki|pe|du|la|ri){2,3}(?!\p{L})/gu], // ausgedachte Wörter der Computer wie „Slila“ (games/bots.js)
};

/** Sichtbare Texte unter scope, dazu die Attribute, die ein Bildschirmleser oder ein Tooltip zeigt. Ausgenommen: Sprachwahl, Stellen mit lang="de"
 *  und Einblendungen (.xp-layer), die nach zwei Sekunden verschwinden und bis dahin die Sprache behalten, in der sie kamen */
export const read = (page, scope) => page.evaluate((scope) => {
  const found = new Map(), shown = (el) => el.getClientRects().length > 0 && !el.closest('.language-choice, [data-language], .xp-layer, script, style, template, [lang=de]:not(html)');
  const see = (value, el) => { const text = (value || '').replaceAll('\u00ad', '').replace(/\s+/g, ' ').trim(); if (/\p{L}{3}/u.test(text) && !found.has(text)) found.set(text, (el.closest('[id], [class]')?.id || el.closest('[class]')?.getAttribute('class') || el.tagName).slice(0, 40)); };
  for (const root of document.querySelectorAll(scope)) {
    for (const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); walker.nextNode();) { const el = walker.currentNode.parentElement; if (shown(el.closest('option') ? el.closest('select') : el)) see((el.querySelector(':scope > .mo-br') ? el : walker.currentNode).textContent, el); } // .mo-br: Trennstelle mitten im Straßennamen
    for (const name of ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext', 'aria-description']) for (const el of root.querySelectorAll(`[${name}]`)) if (shown(el)) see(el.getAttribute(name), el);
  }
  return [...found];
}, scope);

const CODES = /(?<![\p{L}\d])(?:[A-Z2-9]{5}|#[A-Z2-9]{4,6})(?![\p{L}\d])/gu; // Raumcode und Game-ID: zufällige Buchstaben, darunter auch einmal ein Wort
/** Der Text ohne das, was in beiden Sprachen gleich dastehen soll. own: Namen, Eingaben und Wortspiele des Tests (Text oder regulärer Ausdruck) */
const plain = (text, own) => own.reduce((rest, part) => rest.replaceAll(part, ' '), text.replace(CODES, ' ')).replace(STREETS, ' '); // zuerst die Codes: Eine Zahl aus own träfe sonst auch die Ziffer darin
export async function germanTexts(page, scope, own = []) {
  const words = (text) => germanWords(plain(text, own));
  return (await read(page, scope)).filter(([text]) => words(text).some((word) => !NAMES.has(word.toLowerCase()))).map(([text, where]) => `„${text.slice(0, 160)}“ (${where}: ${words(text).slice(0, 4).join(', ')})`);
}

// Heißt auf beiden Seiten gleich: Spiele, Kartenwelten, Pokerbegriffe, Marken. Dazu unten die Nummern von Rätseln
const EVERYWHERE = new Set([...Object.values({ ...GAMES, ...SINGLEPLAYER_GAMES }).flatMap((game) => [game.name, game.name.toUpperCase()]), ...`Baker Street|Dungeon|Memes Against Humanity|Meme Creator|No Mercy|All Wild|Pop Out|Lucky Sevens|GitHub|UNO!|STOP|Max|
Fold|Check|Call|Raise|Bet|All-in|Pot|Blinds|Preflop|Flop|Turn|River|Showdown|3rd Street|4th Street|5th Street|6th Street|7th Street|High|Low|Bring-in|Flush|Full House|Straight Flush|Royal Flush|Gebietskampf`.replace('\n', '').split('|')]);
// Meldungen, die auf Deutsch und Englisch Zeichen für Zeichen gleich lauten, je Spiel und mit Grund. Es zählt nur der ganze Text und nur in diesem Spiel:
// „Kniffel!“ an einem anderen Tisch oder „Kniffel! Nice throw“ fällt weiter auf. Neue Fälle nennt page-language.test.js, ohne dass sie zufällig erscheinen müssen.
export const SAME_MESSAGE = {
  kniffel: ['Kniffel!'], // Ausruf beim Eintragen des Kniffels. Spiel und Feld heißen auch auf Englisch „Kniffel“
  schach: [/^(?:\d+\. )?(?:[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|(?:[a-h]x)?[a-h][1-8](?:=[QRBN])?)[+#]?$/], // Zug in internationaler Notation wie „12. Bxb7“
};
/** Ist dieser Text für eine deutsche Seite auffällig, wenn er vorher genauso auf der englischen stand? game: Spiel am Tisch */
export const staysEnglish = (text, own = [], game) => !EVERYWHERE.has(text) && !/^[a-z]+-\d+$/.test(text) && !SAME_MESSAGE[game]?.some((same) => (typeof same === 'string' ? same === text : same.test(text))) && foreign(plain(text, own));
/** Was nach dem Umschalten auf Deutsch genauso dasteht wie vorher auf Englisch, obwohl kein Wort davon deutsch ist. before: read() der englischen Seite, game: Spiel am Tisch */
export async function leftovers(page, scope, before, own = [], game) {
  const now = new Map(await read(page, scope));
  // Ein Anstupser verschwindet nach 3,5 Sekunden und behält bis dahin seine Sprache, wie jede kurze Einblendung (docs/languages.md)
  return before.filter(([text, where]) => where !== 'nudge-message' && now.has(text) && staysEnglish(text, own, game)).map(([text, where]) => `„${text.slice(0, 160)}“ (${where}) bleibt auf Deutsch englisch`);
}

const PLURALS = ['Karten|Punkten?|Chips|Spielen?|Partien|Runden|Zügen?|Stichen?|Steinen?|Augen|Würfen?|Stimmen|Fragen|Antworten|Beiträge|Sätze|Feldern?|Schiffe|Grundstücke|Häuser|Kredite|Kinder|Truppen|Gebiete|Hornochsen|Siegen?|Plätze|Sekunden|Minuten',
  'cards|points|pts|chips|games|rounds|turns|tricks|tiles|pieces|discs|dice|rolls|votes|questions|answers|contributions|sentences|spaces|ships|properties|houses|loans|children|armies|territories|bulls|lives|players|entries|seconds|minutes'];
/** „1 Karten“ oder “1 cards”. Ein Wort darf dazwischenstehen; Brüche, Ergebnisse und Nummern wie „3/1“, „2:1“, „Runde 1“ und „1 von 1“ zählen nicht. */
export async function wrongNumbers(page, scope) {
  const texts = await page.evaluate((scope) => {
    const all = new Set();
    for (const root of document.querySelectorAll(scope)) for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!el.getClientRects().length || el.matches('script, style, template')) continue;
      if (el.childElementCount <= 4) all.add(el.textContent.replace(/\s+/g, ' ').trim());
      for (const name of ['aria-label', 'title']) if (el.hasAttribute(name)) all.add(el.getAttribute(name));
    }
    return [...all].filter((text) => text.length < 400);
  }, scope);
  const wrong = new RegExp(`(?<![\\d.,:×/–-] ?|\\p{L}|(?:Bot|Mitspieler|von|of|Runde|Round|Phase|Station|Stop|Platz|Place|Stufe|Level|Blatt|Deal|Hand|Spiel|Game|Feld|Space) )1 (?:\\p{Ll}+ )?(?:${PLURALS.join('|')})(?!\\p{L})`, 'u');
  return [...new Set(texts.map((text) => text.match(wrong)?.[0]).filter(Boolean))].map((part) => `„${part}“`);
}
