// Abgelehnte Anfragen an die Schnittstellen des Hubs. Der Satz ist deutsch. Setzt er Werte ein, reist wie bei den Meldungen am Tisch seine
// Vorlage mit, damit die Seite ihn übersetzen kann.
import { refusal } from '../public/message.js';

/** throw refused(404, 'Planung nicht gefunden') oder mit Werten: refused(409, msg`Höchstens ${n} Termine`) */
export const refused = (status, text, more) => Object.assign(refusal(text), { status }, more);
/** Antwort an die Seite: { error, m } */
export const explain = (error) => ({ error: error.message, ...error.extra });
