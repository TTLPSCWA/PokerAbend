// Public capability metadata, independent of accounts, names or strategy internals.
export const BOT_LEVELS=Object.freeze(['easy','medium','hard']);
export const BOT_PILOTS=Object.freeze(['viergewinnt','reversi','backgammon','poker','omaha','farbenchaos','hearts','sechs-nimmt','kniffel','monopoly','scrabble']);
// New game registration, separate from the historical V2-16 pilot evidence.
const WORKER_ALL_VARIANTS = ['exploding-deck','luegenbaron','skat','doppelkopf','stichmeister','labyrinth-brett','schatzinsel','gebietskampf','staedtehandel'];
export const WORKER_MEDIUM_GAMES = Object.freeze(['schach', ...WORKER_ALL_VARIANTS]);
export function botLevels(game,variant='classic',settings={}){
  const classic=!variant||variant==='classic';
  const supported=BOT_PILOTS.includes(game)&&(game==='poker'||game==='omaha'||classic)&&(game!=='monopoly'||!settings.board||settings.board==='default');
  return supported||game==='schach'&&(classic||variant==='chess960')||WORKER_ALL_VARIANTS.includes(game)?[...BOT_LEVELS]:['medium'];
}
// Leicht, schwer und die neueren Spiele rechnen im eigenen Prozess; die mittlere Stufe der übrigen Spiele entscheidet direkt im Raum.
export const usesWorker=(game,level)=>level!=='medium'||WORKER_MEDIUM_GAMES.includes(game);
export const savedBotLevel=p=>BOT_LEVELS.includes(p?.botDifficulty)?p.botDifficulty:'medium';
export const effectiveBotLevel=(room,p)=>botLevels(room.game,room.variant,room.settings).includes(savedBotLevel(p))?savedBotLevel(p):'medium';
export const botMetadata=(room,p)=>({id:p.id,name:p.name,difficulty:effectiveBotLevel(room,p)});
