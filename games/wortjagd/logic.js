import { readFileSync } from 'node:fs';
// DE: enz/german-wordlist, CC0-1.0. EN: dwyl/english-words, Unlicense.
// Full notices and pinned upstream commits: LICENSE-*.txt and SOURCES.json.
export const normalize = (word) => word.normalize('NFC').toUpperCase().replaceAll('ß', 'SS');

// Loading another game must not allocate a million dictionary entries. Cache
// only the language actually selected, once, before its round clock starts.
const LANGUAGES = ['de', 'en'], lists = new Map(), sets = new Map(), candidates = new Map();
function wordList(lang) {
  if (!lists.has(lang)) lists.set(lang, readFileSync(new URL(`words-${lang}.txt`, import.meta.url), 'utf8').trim().split('\n'));
  return lists.get(lang);
}
export const WORDS = Object.defineProperties({}, Object.fromEntries(LANGUAGES.map((lang) => [lang, { enumerable: true, get: () => wordList(lang) }])));
function wordSet(lang) {
  if (!sets.has(lang)) sets.set(lang, new Set(WORDS[lang]));
  return sets.get(lang);
}
export const inDictionary = (lang, word) => LANGUAGES.includes(lang) && wordSet(lang).has(word);

export const neighbours = (i, size) => Array.from({ length: size * size }, (_, n) => n)
  .filter((n) => n !== i && Math.abs(n % size - i % size) <= 1 && Math.abs(Math.floor(n / size) - Math.floor(i / size)) <= 1);

/** Kommt jeder Buchstabe des Wortes oft genug auf dem Feld vor? Erspart die Wegsuche für die meisten falschen Eingaben. */
function lettersAvailable(board, word) {
  const counts = new Map();
  for (const letter of board) counts.set(letter, (counts.get(letter) || 0) + 1);
  for (const letter of word) {
    const left = counts.get(letter) || 0;
    if (!left) return false;
    counts.set(letter, left - 1);
  }
  return true;
}
/** Weg über benachbarte Felder, jedes höchstens einmal; null ohne Weg oder nach 30 000 Schritten. */
export function wordPath(board, size, word) {
  if (!word.length || word.length > board.length || !lettersAvailable(board, word)) return null;
  const links = board.map((_, i) => neighbours(i, size));
  let budget = 30000;
  function follow(i, pos, used, path) {
    if (--budget < 0 || board[i] !== word[pos]) return null;
    const way = [...path, i], visited = used | 1n << BigInt(i);
    if (pos === word.length - 1) return way;
    for (const next of links[i]) {
      const found = visited & 1n << BigInt(next) ? null : follow(next, pos + 1, visited, way);
      if (found) return found;
    }
    return null;
  }
  for (let i = 0; i < board.length; i++) {
    const found = follow(i, 0, 0n, []);
    if (found) return found;
  }
  return null;
}

/** Beginnt ein Wort der sortierten Liste so? (binäre Suche) */
function hasPrefix(list, prefix) {
  let from = 0, to = list.length;
  while (from < to) {
    const middle = (from + to) >> 1;
    if (list[middle] < prefix) from = middle + 1; else to = middle;
  }
  return list[from]?.startsWith(prefix) === true;
}
/** Wörter auf dem Feld mit ihrem Weg, begrenzt nach Schritten und Rechenzeit (für Computer-Mitspieler) */
export function boardWords(board, size, lang, { nodes = 12000, ms = 8 } = {}) {
  const found = new Map(), list = WORDS[lang], start = performance.now(), links = board.map((_, i) => neighbours(i, size));
  let count = 0;
  function extend(i, text, used, path) {
    if (++count > nodes || performance.now() - start > ms) return;
    const word = text + board[i];
    if (!hasPrefix(list, word)) return;
    const way = [...path, i], visited = used | 1n << BigInt(i);
    if (word.length >= 3 && inDictionary(lang, word)) found.set(word, way);
    if (word.length >= 16) return;
    for (const next of links[i]) if (!(visited & 1n << BigInt(next))) extend(next, word, visited, way);
  }
  for (let i = 0; i < board.length; i++) extend(i, '', 0n, []);
  return found;
}

// Buchstaben etwa so häufig wie in der Sprache
const LETTERS = {
  de: 'EEEEEEEEENNNNNNIIIIIRRRRRSSSSSTTTTTAAAAADDDHHHUUULLLCCGGMMOOBBWWFFKKZZPJVÄÖÜ',
  en: 'EEEEEEEEETTTTTTAAAAAAOOOOOIIIIINNNNNSSSSHHHHRRRRDDDLLLCCUUMMWFFGYPBVKJXQZ',
};
/** Buchstabenfeld, dessen oberste Zeile sicher ein Wort ist */
export function letterfield(lang = 'de', size = 4, rng = Math.random) {
  const key = lang + size;
  if (!candidates.has(key)) candidates.set(key, WORDS[lang].filter((word) => word.length === size));
  const list = candidates.get(key), word = list[Math.floor(rng() * list.length)];
  wordSet(lang); // jetzt aufbauen: das dauert, und die Rundenuhr läuft noch nicht
  const letters = LETTERS[lang === 'de' ? 'de' : 'en'], board = Array.from({ length: size * size }, () => letters[Math.floor(rng() * letters.length)]);
  for (let i = 0; i < size; i++) board[i] = word[i];
  return { board, size, guaranteed: word };
}

export const wordPoints = (word) => (word.length <= 4 ? 1 : word.length === 5 ? 2 : word.length === 6 ? 3 : word.length === 7 ? 5 : 11);
/** Punkte je Person. Wörter, die mehrere gefunden haben, zählen nur, wenn duplicates erlaubt ist. */
export function tally(submissions, duplicates = false) {
  const counts = new Map();
  for (const words of Object.values(submissions)) for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
  return Object.fromEntries(Object.entries(submissions).map(([id, words]) => [id, words.map((word) => (
    { word, points: duplicates || counts.get(word) === 1 ? wordPoints(word) : 0, duplicate: counts.get(word) > 1 }))]));
}
