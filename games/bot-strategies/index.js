import {strategy as stichmeister,fallback as stichFallback} from '../stichmeister/bot.js';
import {strategy as labyrinth,fallback as mazeFallback} from '../labyrinth-brett/bot.js';
import {strategy as schatzinsel,fallback as islandFallback} from '../schatzinsel/bot.js';
import {performance} from 'node:perf_hooks';
import {connectFour,reversi,backgammon} from './boards.js';
import {poker,uno,hearts,six} from './cards.js';
import {kniffel} from './dice.js';
import {monopoly,scrabble} from './economy.js';
import {strategy as schach,fallback as schachFallback} from '../schach/bot.js';
import {strategy as explodingDeck,fallback as explodingFallback} from '../exploding-deck/bot.js';
import {strategy as luegenbaron,fallback as bluffFallback} from '../luegenbaron/bot.js';
import {strategy as skat,fallback as skatFallback} from '../skat/bot.js';
import {strategy as doppelkopf,fallback as dkFallback} from '../doppelkopf/bot.js';
import {strategy as gebietskampf,fallback as gebietFallback} from '../gebietskampf/bot.js';
import {strategy as staedtehandel,fallback as staedteFallback} from '../staedtehandel/bot.js';
import {WORKER_MEDIUM_GAMES} from '../bot-levels.js';
const action = (method, args) => ({ method, args });
const pokerFallback = ({ g }) => action('act', [{ type: g.legal.canCheck ? 'check' : 'fold' }]);

const STRATEGIES = new Map([
  ['staedtehandel', [staedtehandel, staedteFallback]],
  ['gebietskampf', [gebietskampf, gebietFallback]],
  ['stichmeister', [stichmeister, stichFallback]],
  ['labyrinth-brett', [labyrinth, mazeFallback]],
  ['schatzinsel', [schatzinsel, islandFallback]],
  ['doppelkopf', [doppelkopf, dkFallback]],
  ['skat', [skat, skatFallback]],
  ['schach', [schach, schachFallback]],
  ['exploding-deck', [explodingDeck, explodingFallback]],
  ['luegenbaron', [luegenbaron, bluffFallback]],
  ['viergewinnt', [connectFour, ({ g }) => {
    let column = 0;
    while (column < 7 && g.board[column] !== null) column++;
    return action('drop', [column]);
  }]],
  ['reversi', [reversi, ({ g }) => action('place', [g.legal[0]])]],
  ['backgammon', [backgammon, ({ g }) => {
    const revision = [g.revision, g.roundKey];
    if (g.pending) return action('answerDouble', [true, ...revision]);
    if (g.stage === 'roll') return action('throwDice', revision);
    const move = g.legal[0];
    return move ? action('move', [move.from, move.to, move.die, ...revision]) : action('confirmTurn', revision);
  }]],
  ['poker', [poker, pokerFallback]],
  ['omaha', [poker, pokerFallback]],
  ['farbenchaos', [uno, ({ g, id }) => {
    if (g.forgot) return action(g.forgot === id ? 'lateCall' : 'catchForgot', []);
    if (g.playable.length) return action('play', [g.playable[0], 'r', true, g.others[0]?.id]);
    return action(g.drawn ? 'pass' : 'draw', []);
  }]],
  ['hearts', [hearts, ({ g }) => g.stage === 'pass'
    ? action('pass', [g.hand.slice(0, 3), g.dealKey]) : action('play', [g.legal[0], g.revision, g.dealKey])]],
  ['sechs-nimmt', [six, ({ g }) => g.stage === 'row' ? action('takeRow', [g.allowed[0]]) : action('choose', [g.hand[0]])]],
  ['kniffel', [kniffel, ({ g }) => g.rolls ? action('score', [Object.keys(g.options)[0]]) : action('throwDice', [[]])]],
  ['monopoly', [monopoly, () => action('onTimeout', [])]],
  ['scrabble', [scrabble, ({ g }) => action(g.stage === 'review' ? 'review' : g.stage === 'vote' ? 'vote' : 'pass', [
    { key: g.key, revision: g.revision, challenge: false, accept: true },
  ])]],
]);

export const BOT_BUDGET_MS=35;
export function seededRandom(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}

export function fallbackAction(observation) {
  const entry = STRATEGIES.get(observation.game);
  return entry ? entry[1](observation) : null;
}
export function chooseBotAction(observation,level,{rng=Math.random,budgetMs=BOT_BUDGET_MS,maxNodes=40000,now=()=>performance.now(),onBest=()=>{}}={}){
  const entry = STRATEGIES.get(observation?.game);
  if((!['easy','hard'].includes(level)&&!(level==='medium'&&WORKER_MEDIUM_GAMES.includes(observation?.game)))||!entry)throw Error('Keine mehrstufige Strategie für dieses Spiel');
  const deadline=now()+Math.max(0,Math.min(100,budgetMs)),stop={},ctx={rng,result:entry[1](observation),nodes:0,action,pick:list=>list[Math.min(list.length-1,Math.floor(rng()*list.length))]};
  ctx.best=action=>{ctx.result=action;onBest(action);};ctx.check=()=>{if(++ctx.nodes>maxNodes||now()>=deadline)throw stop;};
  try{ctx.check();const result=entry[0](observation,level,ctx);if(result)ctx.best(result);}catch(error){if(error!==stop)throw error;}
  return {action:ctx.result,nodes:ctx.nodes};
}
