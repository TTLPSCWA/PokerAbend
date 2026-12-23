// Meldungen an den Tisch: Sprechblase, Zugliste, Verlauf und Rundenende.
// Jede besteht aus einer deutschen Vorlage und ihren Werten: msg`${name} zieht ${n} Karten` → ['{0} zieht {1} Karten', 'Anna', 3].
// Der Server schickt den fertigen deutschen Satz wie bisher (text) und zusätzlich diese Vorlage (m). Der Client übersetzt die Vorlage und
// setzt die Werte ein (I18n.message). In m steht damit nie mehr, als der Satz schon verrät.
//
// Werte: Text und Zahlen erscheinen unverändert, also auch Spielernamen und alles, was jemand getippt hat. Übersetzt wird nur, was
// ausdrücklich als Wort markiert ist: word('Rot 7') → ['Rot 7']. number(1500) → 1.500 oder 1,500, joined(namen, ' und ') → Aufzählung,
// pair(de, en) für Inhalte, die beide Sprachen mitbringen.
class Piece {
  constructor(data) { this.data = data; }
  toJSON() { return this.data; }
  toString() { return german(this.data); }
}
const plain = (value) => (value instanceof Piece ? value.data : typeof value === 'number' ? value : String(value));

export const msg = (parts, ...values) => new Piece([parts.reduce((text, part, i) => `${text}{${i - 1}}${part}`), ...values.map(plain)]);
export const word = (text) => (text instanceof Piece ? text : new Piece([String(text)]));
export const number = (n) => new Piece({ n });
export const joined = (items, separator) => new Piece({ l: items.map(plain), s: separator });
/** Wie msg, wenn die Vorlage erst zur Laufzeit feststeht: Kartentext mit {0} für einen Feldnamen */
export const filled = (template, values) => new Piece([template, ...values.map(plain)]);
/** Inhalt, der seine Übersetzung selbst mitbringt: Name einer Themenwelt, Text einer Ereigniskarte */
export const pair = (de, en) => new Piece({ de: String(de), en: String(en) });

function german(data) {
  if (Array.isArray(data)) return data[0].replace(/\{(\d+)\}/g, (_, i) => german(data[Number(i) + 1]));
  if (typeof data === 'object') return data.l ? data.l.map(german).join(data.s) : data.de ?? data.n.toLocaleString('de-DE');
  return String(data);
}

/** So steht eine Meldung im Raumstand: { text } für feste Sätze, { text, m } mit eingesetzten Werten; m beginnt immer mit einer Vorlage. */
export const spoken = (text) => (text instanceof Piece ? { text: String(text), m: Array.isArray(text.data) ? text.data : ['{0}', text.data] } : { text });
/** Abgelehnte Aktion mit eingesetzten Werten: throw refusal(msg`Mindesteinsatz ${n}`). Die Vorlage reist neben dem Fehlertext mit. */
export const refusal = (text) => { const { text: message, m } = spoken(text); return Object.assign(new Error(message), { extra: { m } }); };

const valid = (data, depth = 0) => {
  if (typeof data === 'string') return data.length <= 1000;
  if (typeof data === 'number') return Number.isFinite(data);
  if (!data || typeof data !== 'object' || depth > 10) return false;
  if (Array.isArray(data)) return typeof data[0] === 'string' && data.length <= 40 && data.every((value) => valid(value, depth + 1));
  if (Array.isArray(data.l)) return typeof data.s === 'string' && data.l.length <= 40 && data.l.every((value) => valid(value, depth + 1));
  return typeof data.de === 'string' ? typeof data.en === 'string' : Number.isFinite(data.n);
};
/** Vorlage aus einer gespeicherten Datei. Passt sie nicht zum Satz daneben, gilt allein der Satz. */
export const restored = ({ text, m }) => (Array.isArray(m) && valid(m) && german(m) === text ? { text, m } : { text });
