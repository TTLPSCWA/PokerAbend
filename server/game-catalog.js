// Alle Spiele der Seite an einer Stelle: Raumspiele (games/) und Einzelspieler. Liefert Namen und Angaben für /admin, die Listen der
// Startseite und die Antwort auf „Lässt sich das gerade hosten?“. Ob ein Spiel eingeschaltet ist, entscheidet server/features.js.
import { GAMES, SINGLEPLAYER_GAMES, PLANNED, gameList, singleplayerGameList, plannedGames } from '../games/index.js';
import { sortGames } from '../games/game-sort.js';
import { programGames, programDefaults, programOptions } from './party-program.js';
import { msg, refusal, word } from '../public/message.js';

export const GAME_IDS = Object.freeze([...Object.keys(GAMES), ...Object.keys(SINGLEPLAYER_GAMES)]);
// IDs kommen aus dem Netz: nur eigene Einträge zählen, „__proto__“ oder „constructor“ sind keine Spiele
const own = (games, id) => (typeof id === 'string' && Object.hasOwn(games, id) ? games[id] : null);
export const roomGame = (id) => own(GAMES, id);
/** Raum- oder Einzelspiel mit dieser ID? */
export const isGame = (id) => !!(roomGame(id) || own(SINGLEPLAYER_GAMES, id));

/** Angaben zu einem Spiel für die Schalter in /admin */
export function gameMeta(id) {
  const room = roomGame(id);
  if (room) return { name: room.name, category: room.category || 'karten', kind: 'multiplayer', variants: room.variants?.length || 0 };
  return { name: own(SINGLEPLAYER_GAMES, id)?.name || id, category: 'einzelspieler', kind: 'solo' };
}
/** Absage für ein Spiel, das der Betreiber abgeschaltet hat; am Tisch in der Sprache der Seite */
export const gameDisabled = (id) => refusal(msg`${word(gameMeta(id).name)} ist gerade ausgeschaltet`);
export const disabledNotice = (id) => gameDisabled(id).message;

/** Raumspiel, das sich gerade hosten lässt; sonst ein Fehler mit dem Grund für die Anzeige. */
export function hostableGame(id, features) {
  const game = roomGame(id);
  if (!game) throw new Error(PLANNED.some((entry) => entry.id === String(id)) ? 'Das gibt es noch nicht – es steht auf der Liste der geplanten Spiele' : 'Dieses Spiel gibt es nicht');
  if (!features.gameEnabled(game.id)) throw gameDisabled(game.id);
  return game;
}

/** Spielangaben der Startseite (Teil von /me): eingeschaltete Spiele, sortiert, dazu die Vorgaben für den Programm-Planer. */
export function siteCatalog(features) {
  const shown = (list) => sortGames(features.filterGames(list));
  return {
    games: shown(gameList()), singleplayerGames: shown(singleplayerGameList()),
    planned: plannedGames(), partyTeamGames: programGames(true).map((game) => game.id), partyDefaults: programDefaults(),
    programOptions: Object.fromEntries(Object.values(GAMES).map((game) => [game.id, programOptions(game)])),
  };
}
