import { botLevels } from '../games/bot-levels.js';

// Je Spiel ein Eintrag: Was ein Computer-Mitspieler in den Rechenprozess mitnimmt (view) und welche Züge er zurückgeben darf (moves).
// Nur eigene Karten und ausdrücklich öffentliche Angaben überqueren diese Grenze – nie der Raum, Stapel, fremde Hände, Konten, Tokens oder Rollen.
const PROGRESS_GAMES = new Set(['monopoly', 'gebietskampf', 'staedtehandel']);
const own = (g) => g; // die persönliche Spielansicht (gameView) enthält schon nur, was dieser Platz sehen darf
const only = (...keys) => (g) => Object.fromEntries(keys.map((key) => [key, g[key]]));
const pokerSeat = (_g, room, id) => {
  const { hand } = room.table, { seat } = room.players.get(id);
  return {
    own: hand.players[seat].cards, board: hand.board, legal: room.table.legal(seat), pot: hand.seats.reduce((sum, i) => sum + hand.players[i].total, 0),
    opponents: hand.seats.filter((i) => i !== seat && !hand.players[i].folded).length,
  };
};
const SEATS = {
  poker: { view: pokerSeat, moves: ['act'] },
  omaha: { view: pokerSeat, moves: ['act'] },
  viergewinnt: { view: only('board'), moves: ['drop'] },
  reversi: { view: only('board', 'legal'), moves: ['place'] },
  backgammon: { view: own, moves: ['throwDice', 'confirmTurn', 'move', 'answerDouble'] },
  schach: { view: only('key', 'revision', 'position', 'legal'), moves: ['move'] },
  farbenchaos: {
    view: (g, room, id) => ({ ...g, others: room.order.filter((other) => other !== id).map((other) => ({ id: other, cards: room.publicPlayer(room.players.get(other)).cards })) }),
    moves: ['play', 'draw', 'pass', 'lateCall', 'catchForgot'],
  },
  hearts: { view: own, moves: ['pass', 'play'] },
  'sechs-nimmt': { view: own, moves: ['choose', 'takeRow'] },
  skat: { view: own, moves: ['bid', 'ramschChoice', 'pickup', 'discard', 'declare', 'play'] },
  doppelkopf: { view: own, moves: ['reserve', 'announce', 'play'] },
  stichmeister: { view: own, moves: ['bid', 'play'] },
  kniffel: {
    view: (g, room, id) => ({ ...only('dice', 'rolls', 'options')(g), sheet: g.sheets[id], joker: !!room.settings.joker }),
    moves: ['throwDice', 'score'],
  },
  scrabble: { view: own, moves: ['pass', 'place', 'review', 'vote'] },
  'exploding-deck': {
    view: only('key', 'revision', 'stage', 'actor', 'alive', 'turnsLeft', 'underAttack', 'deckCount', 'hand', 'future', 'people', 'pending', 'canInsert', 'canGive'),
    moves: ['playCard', 'drawCard', 'insertBomb', 'giveCard', 'nope', 'passReaction'],
  },
  luegenbaron: { view: only('key', 'q', 'stage', 'questionId', 'type', 'prompt', 'promptEn', 'mine', 'options'), moves: ['answer', 'vote'] },
  monopoly: {
    view: (g, room, id) => ({
      ...only('owned', 'possible', 'step', 'debt', 'auction', 'trade', 'turnNo')(g), traded: room.traded[id] === g.turnNo,
      people: Object.fromEntries(Object.entries(g.people).map(([person, { money, position, jail, out, free }]) => [person, { money, position, jail, out, freeCount: free.length }])),
    }),
    moves: ['onTimeout', 'bid', 'passAuction', 'respondTrade', 'buy', 'leaveJail', 'throwDice', 'manage', 'proposeTrade', 'endTurn'],
  },
  'labyrinth-brett': { view: own, moves: ['shift', 'movePawn'] },
  schatzinsel: { view: own, moves: ['placeTreasures', 'dig'] },
  gebietskampf: { view: own, moves: ['gkPlace', 'gkTrade', 'gkNext', 'gkAttack', 'gkOccupy', 'gkFortify', 'gkEnd'] },
  staedtehandel: { view: own, moves: ['ssRoll', 'ssDiscard', 'ssRobber', 'ssSteal', 'ssBuild', 'ssBuyDev', 'ssPlay', 'ssEndRoads', 'ssBank', 'ssOffer', 'ssRespond', 'ssConfirm', 'ssCancel', 'ssEnd'] },
};

/** Kopie dessen, was dieser Platz wissen darf; null, wenn das Spiel nur eine Bot-Stufe hat und im Raum entscheidet. */
export function botObservation(room, id) {
  const seat = SEATS[room.game];
  if (!seat || botLevels(room.game, room.variant, room.settings).length === 1) return null;
  return structuredClone({
    game: room.game, id, variant: room.variant || 'classic', foe: room.order?.find((other) => other !== id) || null,
    epoch: { round: room.roundNo, move: room.moveNo, hand: room.table?.handNo },
    // Maßgeblich sind die spielenden Plätze. Ein menschlicher Zuschauer ändert die Bot-Stufe nicht.
    ...(PROGRESS_GAMES.has(room.game) ? { onlyBots: room.order.length > 0 && room.order.every((playerId) => room.players.get(playerId)?.bot === true) } : {}),
    g: seat.view(room.table ? null : room.gameView(id), room, id),
  });
}

/** Führt den Zug aus dem Rechenprozess im Raum aus; nur die für das Spiel freigegebenen Methoden */
export function applyBotAction(room, id, action) {
  if (!action || !SEATS[room.game]?.moves.includes(action.method) || !Array.isArray(action.args)) throw new Error('Ungültige Computeraktion');
  if (room.game === 'monopoly' && action.method === 'proposeTrade') room.traded[id] = room.turnNo; // höchstens ein Angebot je Zug
  return room[action.method](id, ...action.args);
}
