// Spielwechsel im selben Raum und die Stationen des Abendprogramms: Code, Personen, Plätze, Host und Verlauf bleiben, das Spiel ist neu.
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { savedBotLevel } from '../games/bot-levels.js';
import { variantOf, scoreKey } from '../games/variants.js';
import { survivors, attachSurvival } from '../games/survival-abend/index.js';
import { programDefaults, programSeats, validateProgramPlayers } from './party-program.js';
import { joined, msg, word } from '../public/message.js';

/** Abendstand als eine Zeile für den Verlauf: Poker mit Plus und Minus, Rundenspiele mit Punkten und Siegen. */
const standingsLine = (room) => joined(room.standingsList()
  .map((s) => ('net' in s ? msg`${s.name} ${s.net > 0 ? '+' : ''}${s.net}` : msg`${s.name} ${s.score} (${s.wins} gewonnen)`)), ', ');
/** „UNO Flip“: Spiel und Variante als übersetzbare Wörter */
function gameTitle(game, id = 'classic') {
  if (id === 'classic') return word(game.name);
  const { displayName, name } = variantOf(game.id, id);
  return displayName ? word(displayName) : msg`${word(game.name)} ${word(name)}`;
}

/** Wer am Tisch saß, in Sitzreihenfolge. */
const seatedAt = (room) => (room.seats ? [...room.seats]
  : [...room.players.values()].filter((p) => p.seat !== null && !p.kicked).sort((a, b) => a.seat - b.seat).map((p) => p.id));

/** Gleiche IDs und Tokens, damit die Wiederverbindung weiter klappt. Entfernte Personen kommen nicht mit. */
function movePeople(old, next) {
  for (const p of old.players.values()) {
    if (p.kicked) continue;
    next.players.set(p.id, {
      ...next.playerFields(p), id: p.id, token: p.token, name: p.name, avatar: p.avatar, bot: !!p.bot, ...(p.bot ? { botDifficulty: savedBotLevel(p) } : {}),
      connected: p.connected, socketId: p.socketId, offlineSince: p.offlineSince,
      ...(p.accountId ? { accountId: p.accountId, accountBindingDetectedAt: p.accountBindingDetectedAt } : {}),
    });
  }
  next.hostId = next.players.has(old.hostId) ? old.hostId : [...next.players.keys()][0];
}

/** Menschen zuerst hinsetzen, in alter Reihenfolge. Wer keinen Platz bekommt, schaut zu; Bots ohne Platz verlassen den Raum. */
function seatPeople(next, order) {
  const isBot = (id) => !!next.players.get(id)?.bot;
  let seat = 0;
  for (const id of [...order.filter((id) => !isBot(id)), ...order.filter(isBot)]) {
    if (isBot(id) && !BOTS[next.game]) continue;
    try { if (next.table) next.sit(id, seat++); else next.sit(id); } catch { /* Tisch voll: schaut zu */ }
  }
  const seated = new Set(programSeats(next));
  for (const p of [...next.players.values()]) if (p.bot && !seated.has(p.id)) next.players.delete(p.id);
}

/**
 * rooms, codes, bots: gemeinsame Bestände des Servers; onChange(room, kind, data): Meldungen eines Raums; worldOf(game, id): Themenwelt eines Spiels;
 * snapshotOf(room): Stand zum Speichern; archive(room): Abend-Rückblick; save(): Speichern vormerken.
 */
export function createRoomSwitch({ rooms, codes, bots, onChange, worldOf, snapshotOf, archive, save, games = GAMES }) {
  /** Anderes Spiel oder andere Variante. prepare(next) stellt den neuen Raum fertig; scheitert das, bleibt der alte unverändert in Betrieb. */
  function switchRoom(old, game, settings = {}, prepare = null) {
    const before = games[old.game]?.name || old.game, standings = standingsLine(old);
    const next = game.create(old.code, settings, (kind, data) => onChange(next, kind, data));
    next.game = game.id;
    next.loadHistory(old.log.map((entry) => ({ game: old.game, ...entry }))); // „zieht“ heißt in der Mühle auf Englisch etwas anderes als bei UNO
    movePeople(old, next);
    next.unlisted = !!old.unlisted;
    next.cardWorld = worldOf(game.id, old.cardWorld)?.id || null; // Winterwelten gelten in allen drei Kartenspielen
    next.openedAt = old.openedAt || Date.now();
    next.say(msg`Jetzt: ${gameTitle(game, next.variant)} (vorher ${word(before)}${String(standings) ? msg` – ${standings}` : ''})`, 'summary');
    seatPeople(next, seatedAt(old));
    try { prepare?.(next); } catch (error) { next.dispose(); throw error; }
    bots.stop(old);
    old.dispose();
    rooms.set(old.code, next);
    codes.retag(old.code, game.id);
    return next;
  }

  const keep = (room) => { room.lastSnapshot = snapshotOf(room); };
  const begin = (room, hostId) => { keep(room); room.start(hostId); save(); return room; }; // auch der Beginn einer Station überlebt einen Neustart

  /** Raum der nächsten Station: eigene Einstellungen des Spiels an diesem Abend, darüber die des Programms. */
  function openStation(room, program, entry) {
    const { mode } = program.config, evening = ['abend', 'survival-abend', 'party-brett'].includes(mode), extra = room.saveExtra?.();
    program.saved[scoreKey(room.game, room.variant || 'classic')] = { settings: { ...room.settings }, extra: !evening ? extra : extra?.custom ? { custom: extra.custom } : null };
    const saved = program.saved[scoreKey(entry.game, entry.variant || 'classic')], poker = ['poker', 'omaha'].includes(entry.game);
    const settings = { ...(poker ? programDefaults()[entry.game] : saved?.settings || {}), ...entry.settings, variant: entry.variant || 'classic', ...(poker ? { autoNext: false, rebuy: 'off', gifts: false } : {}) };
    return switchRoom(room, games[entry.game], settings, (next) => {
      if (saved?.extra) next.loadExtra(saved.extra);
      next.partyProgram = program;
      attachSurvival(next);
      if (mode === 'survival-abend') { // Ausgeschiedene schauen zu
        const alive = new Set(survivors(program));
        if (next.table) { for (const id of programSeats(next)) if (!alive.has(id)) next.stand(id); }
        else next.seats = next.seats.filter((id) => alive.has(id));
      }
      if (!next.table) next.roundNo = Number.isInteger(room.roundNo) ? room.roundNo : 0;
      validateProgramPlayers(next, { ...program.config, entries: [entry] }, programSeats(next));
      next.validateStart?.(programSeats(next));
    });
  }

  /** Mit dem Programm weitermachen. Liefert den Raum, in dem es weitergeht (am Ende denselben). */
  function startProgramStep(room, hostId, program) {
    if (program.status === 'done') { room.partyProgram = program; keep(room); archive(room); return room; }
    const entry = program.plan[program.index], announced = program.ruleAnnouncement;
    const alreadyAnnounced = announced?.index === program.index && announced.game === entry.game;
    // Zweiter Start des Hosts: Die Zusatzregel dieser Station steht schon in der Lobby
    if (program.awaitingRule && alreadyAnnounced && room.game === entry.game && room.rulePreview === announced.rule) {
      room.partyProgram = program;
      program.awaitingRule = false;
      return begin(room, hostId);
    }
    const next = openStation(room, program, entry);
    if (next.hasPartyRules?.()) {
      // Zusatzregeln stehen erst in der Lobby, bevor der Host startet. Eine abgebrochene Station behält ihre Ansage.
      if (alreadyAnnounced) next.rulePreview = announced.rule;
      program.ruleAnnouncement = { index: program.index, game: entry.game, rule: next.rulePreview };
      program.awaitingRule = true;
      keep(next);
      save();
      return next;
    }
    program.awaitingRule = false;
    return begin(next, hostId);
  }
  return { switchRoom, startProgramStep };
}
