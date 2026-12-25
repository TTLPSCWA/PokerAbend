// Sieht ein Text deutsch aus? Grundlage sind die beiden freien Wortlisten von Wortjagd (Herkunft: games/wortjagd/SOURCES.json).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './message-scan.js';

const list = (language) => new Set(readFileSync(join(ROOT, `games/wortjagd/words-${language}.txt`), 'utf8').split('\n'));
const de = list('de'), en = list('en'), seen = new Map();
// Heißt im Englischen auch so oder ist ein Name
const BOTH = new Set('COOLDOWN HANDHELD KNOCKBACK LEADERBOARD ROADMAP SUDOKU MEME INDIE CHECKBOX CREATOR SPIELEABEND WELLENWACHT DOPPELKOPF KONTRA RAMSCH STAMMTISCH GEBIETSKAMPF WORDLIST SMARTPHONE LETTERBOX GUMMI PROSECCO BREMEN HOLLE SNOWBOARD TRIATHLON MINIGOLF PLAYLIST MINIGAME CHANGELOG FRONTMOST MULTIPLAYER'.split(' '));
/** „Kartenrunde“ steht in keiner Liste, „Karten“ und „Runde“ schon */
const compound = (word) => { for (let i = 3; i <= word.length - 3; i++) if (de.has(word.slice(0, i)) && (de.has(word.slice(i)) || word[i] === 'S' && de.has(word.slice(i + 1)))) return true; return false; };
function isGerman(word) {
  const w = word.toUpperCase().replaceAll('ß', 'SS');
  if (!seen.has(w)) seen.set(w, !BOTH.has(w) && (/[ÄÖÜ]/.test(w) || !en.has(w) && !(w.endsWith('S') && (en.has(w.slice(0, -1)) || BOTH.has(w.slice(0, -1)))) && (de.has(w) || w.length > 7 && compound(w))));
  return seen.get(w);
}
/** Die deutschen Wörter eines Textes (ab drei Buchstaben; was auch englisch sein kann, zählt nicht) */
export const germanWords = (text) => (String(text).match(/\p{L}{3,}/gu) || []).filter(isGerman);
export const german = (text) => germanWords(text).length > 0;
/** Kein einziges Wort des Textes ist deutsch */
export const foreign = (text) => { const words = String(text).match(/\p{L}{3,}/gu) || []; return words.length > 0 && words.every((word) => !de.has(word.toUpperCase().replaceAll('ß', 'SS'))); };
/** Eigennamen in den mitgelieferten Fragen und Aufgaben der Partyspiele, auf Englisch heißen sie genauso */
export const QUESTION_NAMES = ['Zugspitze', 'Brocken', 'Harz', 'Feldberg', 'Matterhorn', 'Nürburgring', 'Nordschleife', 'Fürth', 'Bundesliga', 'Deutschmark', 'Google', 'Tagesschau', 'Tatort', 'Duckburg'];
