import reaktorNotfall from './reaktor-notfall/index.js';
import brueckenroulette from './brueckenroulette/index.js';
import schatzgraeber from './schatzgraeber/index.js';
import geschenkdiebe from './geschenkdiebe/index.js';
import fallenbauer from './fallenbauer/index.js';
import turmbauer from './turmbauer/index.js';
import gummibandChallenge from './gummiband-challenge/index.js';
import kistenchaos from './kistenchaos/index.js';
import wortjagd from './wortjagd/index.js';
import puzzlePanik from './puzzle-panik/index.js';
import schubsarena from './schubsarena/index.js';
import scheinwerferFlucht from './scheinwerfer-flucht/index.js';
import minenlauf from './minenlauf/index.js';
import labyrinthChaos from './labyrinth-chaos/index.js';
import geschenkfaenger from './geschenkfaenger/index.js';
import rhythmusRausch from './rhythmus-rausch/index.js';
import stillgestanden from './stillgestanden/index.js';
import bombenDuell from './bomben-duell/index.js';
import jaegerSchatten from './jaeger-schatten/index.js';
import infektionsjagd from './infektionsjagd/index.js';
import letzterSchutzplatz from './letzter-schutzplatz/index.js';
import regelwahnsinn from './regelwahnsinn/index.js';
import stichmeister from './stichmeister/index.js';
import labyrinthBrett from './labyrinth-brett/index.js';
import schatzinsel from './schatzinsel/index.js';
// Alle Spiele der Seite. Ein neues Spiel: Ordner games/<id>/ anlegen und hier eintragen (siehe README).
import poker from './poker/index.js';
import maumau from './maumau/index.js';
import farbenchaos from './farbenchaos/index.js';
import maexchen from './maexchen/index.js';
import schocken from './schocken/index.js';
import huetchen from './huetchen/index.js';
import zehnetappen from './zehnetappen/index.js';
import stapelrennen from './stapelrennen/index.js';
import schwimmen from './schwimmen/index.js';
import schiffe from './schiffe/index.js';
import blackjack from './blackjack/index.js';
import kniffel from './kniffel/index.js';
import viergewinnt from './viergewinnt/index.js';
import shutthebox from './shutthebox/index.js';
import zehntausend from './zehntausend/index.js';
import muehle from './muehle/index.js';
import schaetzmeister from './schaetzmeister/index.js';
import schlagfertig from './schlagfertig/index.js';
import werhatdasgesagt from './werhatdasgesagt/index.js';
import mogeln from './mogeln/index.js';
import praesident from './praesident/index.js';
import durak from './durak/index.js';
import omaha from './omaha/index.js';
import wuerfelpoker from './wuerfelpoker/index.js';
import luegenwuerfel from './luegenwuerfel/index.js';
import chicago from './chicago/index.js';
import reversi from './reversi/index.js';
import dame from './dame/index.js';
import domino from './domino/index.js';
import zahlenzoo from './zahlenzoo/index.js';
import gedaechtnisKueche from './gedaechtnis-kueche/index.js';
import pfeilfieber from './pfeilfieber/index.js';
import sortierstation from './sortierstation/index.js';
import tickendesPaket from './tickendes-paket/index.js';
import werwolf from './werwolf/index.js';
import werBinIch from './wer-bin-ich/index.js';
import kritzelpost from './kritzelpost/index.js';
import bildunterschrift from './bildunterschrift/index.js';
import memeDuell from './meme-duell/index.js';
import malenRaten from './malen-raten/index.js';
import broeckelboden from './broeckelboden/index.js';
import kronenjagd from './kronenjagd/index.js';
import laserHuepfer from './laser-huepfer/index.js';
import sechsNimmt from './sechs-nimmt/index.js';
import monopolyDeal from './monopoly-deal/index.js';
import monopoly from './monopoly/index.js';
import spielDesLebens from './spiel-des-lebens/index.js';
import scotlandYard from './scotland-yard/index.js';
import hex from './hex/index.js';
import wuerfelduell from './wuerfelduell/index.js';
import risikoWuerfeln from './risiko-wuerfeln/index.js';
import storyChaos from './story-chaos/index.js';
import zahlenreihe from './zahlenreihe/index.js';
import wuerfeljagd from './wuerfeljagd/index.js';
import monsterwuerfel from './monsterwuerfel/index.js';
import wuerfelAuktion from './wuerfel-auktion/index.js';
import backgammon from './backgammon/index.js';
import hearts from './hearts/index.js';
import fiveCardDraw from './five-card-draw/index.js';

import scrabble from './scrabble/index.js';

import omahaHiLo from './omaha-hi-lo/index.js';

import shortDeck from './short-deck/index.js';

import sevenCardStud from './seven-card-stud/index.js';

import schach from './schach/index.js';
import explodingDeck from './exploding-deck/index.js';
import doppelagent from './doppelagent/index.js';
import luegenbaron from './luegenbaron/index.js';
import skat from './skat/index.js';
import doppelkopf from './doppelkopf/index.js';
import gebietskampf from './gebietskampf/index.js';
import staedtehandel from './staedtehandel/index.js';
import { withModifiers } from './modifikatoren/index.js';

export const GAMES = Object.fromEntries([poker, maumau, farbenchaos, maexchen, schocken, huetchen, zehnetappen, stapelrennen, schwimmen, blackjack, kniffel, schiffe, viergewinnt, shutthebox, zehntausend, muehle, schaetzmeister, schlagfertig, werhatdasgesagt, mogeln, praesident, durak, omaha, wuerfelpoker, luegenwuerfel, chicago, reversi, dame, domino, zahlenzoo, gedaechtnisKueche, pfeilfieber, sortierstation, tickendesPaket, werwolf, werBinIch, kritzelpost, bildunterschrift, memeDuell, malenRaten, broeckelboden, kronenjagd, laserHuepfer, sechsNimmt, monopolyDeal, monopoly, spielDesLebens, scotlandYard, hex, wuerfelduell, risikoWuerfeln, storyChaos, zahlenreihe, wuerfeljagd, monsterwuerfel, wuerfelAuktion, backgammon, hearts, fiveCardDraw, scrabble, omahaHiLo, shortDeck, sevenCardStud, schach, explodingDeck, doppelagent, luegenbaron, skat, doppelkopf, gebietskampf, staedtehandel, stichmeister, labyrinthBrett, schatzinsel, jaegerSchatten, infektionsjagd, letzterSchutzplatz, regelwahnsinn, geschenkfaenger, rhythmusRausch, stillgestanden, bombenDuell, schubsarena, scheinwerferFlucht, minenlauf, labyrinthChaos, puzzlePanik, wortjagd, kistenchaos, gummibandChallenge, turmbauer, fallenbauer, geschenkdiebe, schatzgraeber, brueckenroulette, reaktorNotfall].map((g) => [g.id, withModifiers(g)]));
export const DEFAULT_GAME = 'poker'; // alte Spielstände ohne Spielart sind Poker
export { SINGLEPLAYER_GAMES, singleplayerGameList } from './singleplayer/index.js';
import { SINGLEPLAYER_GAMES } from './singleplayer/index.js';
export const PLAYABLE_GAMES = { ...GAMES, ...SINGLEPLAYER_GAMES };

// Voreinstellungen je Variante für die Startseite. Sie hängen nur vom festen Spielkatalog ab: einmal ermitteln, nicht bei jedem Seitenaufruf neue Wegwerf-Räume anlegen.
let variantDefaults = null;
const defaultsOf = (game, variant) => {
  variantDefaults ||= new Map(Object.values(GAMES).flatMap(({ id, create, variants = [] }) => variants.map((v) => {
    const room = create('META', { variant: v.id }, () => {}), settings = Object.freeze({ ...room.settings });
    room.dispose();
    return [`${id}~${v.id}`, settings];
  })));
  return variantDefaults.get(`${game}~${variant}`);
};
// Was die Startseite über die Spiele wissen muss
export const gameList = () => Object.values(GAMES).map(({ id, name, description, players, category = 'karten', minPlayers, maxPlayers, duration, art, createFields, createChoices, createHint, variants, options = [] }) => ({
  id, name, description, players, category, minPlayers, maxPlayers, duration, art, createFields, ...(createChoices ? { createChoices } : {}), createHint, options,
  ...(variants ? { variants: variants.map((v) => ({ ...v, defaults: defaultsOf(id, v.id) })) } : {}),
}));
export { PLANNED, plannedGames } from './planned.js';
// Kategorien der Startseite, in dieser Reihenfolge
export const CATEGORIES = [['karten', 'Kartenspiele'], ['wuerfel', 'Würfelspiele'], ['brett', 'Brettspiele'], ['party', 'Party Spiele'], ['einzelspieler', 'Einzelspieler']];

// Ereignisnamen aller Spiele – die Plattform meldet sie einmal pro Verbindung an
export const gameEvents = () => [...new Set(Object.values(GAMES).flatMap((g) => Object.keys(g.events)))];
