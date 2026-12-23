import {randomUUID} from 'node:crypto';
import {TurnRoom} from '../../server/turn-room.js';
import {shuffle} from '../../server/random.js';
import {cardName} from '../french-cards.js';
import {heartsDeck,passOffset,legalCards,trickWinner,penalty,scoreDeal,choosePass,chooseCard} from './rules.js';
import { msg, word } from '../../public/message.js';
export class Room extends TurnRoom {
  static OPTIONS=[{key:'jackBonus',label:'Karo-Bube zählt −10',type:'bool'},{key:'turnTime',label:'Zeit pro Entscheidung in Sekunden (0 = ohne)',type:'number',min:0,max:300}];
  defaultSettings(){return {jackBonus:false,turnTime:45};}
  constructor(code,settings,onChange){super(code,settings,onChange,{minPlayers:3,maxPlayers:5,lowWins:true});this.hands={};this.passes={};this.captured={};this.trick=[];this.revision=0;this.stage=null;this.totals={};this.lastDeal=null;this.lastTrick=null;this.deckFactory=()=>shuffle(heartsDeck(this.order.length));}
  validateStart(ids){if(![3,4,5].includes(ids.length))throw Error('Hearts braucht vier Spieler oder die Hausregel mit drei/fünf Spielern');}
  get currentId(){return this.phase==='playing'&&this.stage==='play'?this.order[this.turn]:null;}
  setupRound(){this.totals=Object.fromEntries(this.order.map(id=>[id,0]));this.dealNo=0;this.lastDeal=null;this.beginDeal();}
  beginDeal(){this.dealNo++;this.dealKey=randomUUID();this.revision++;this.offset=passOffset(this.dealNo,this.order.length);this.stage=this.offset?'pass':'play';this.passes={};this.received={};this.captured=Object.fromEntries(this.order.map(id=>[id,[]]));this.hands=Object.fromEntries(this.order.map(id=>[id,[]]));this.trick=[];this.lastTrick=null;this.trickNo=0;this.broken=false;const deck=this.deckFactory(),valid=new Set(heartsDeck(this.order.length));if(deck.length!==valid.size||new Set(deck).size!==deck.length||deck.some(c=>!valid.has(c)))throw Error('Ungültiges Hearts-Blatt');for(let i=0;i<deck.length;i++)this.hands[this.order[i%this.order.length]].push(deck[i]);this.handSize=deck.length/this.order.length;if(!this.offset)this.beginPlay();}
  onTurnStart(){}
  participant(id,key){if(this.gamePaused)throw Error('Das Spiel ist angehalten');if(this.phase!=='playing'||!this.order.includes(id))throw Error('Du spielst nicht in dieser Partie');if(key!==this.dealKey)throw Error('Dieses Blatt ist nicht mehr aktuell');}
  pass(id,cards,key){this.participant(id,key);if(this.stage!=='pass')throw Error('Gerade wird nicht weitergegeben');if(this.passes[id])throw Error('Deine Karten sind bereits abgegeben');if(!Array.isArray(cards)||cards.length!==3||new Set(cards).size!==3||cards.some(c=>!this.hands[id].includes(c)))throw Error('Genau drei eigene verschiedene Karten auswählen');this.passes[id]=[...cards];this.revision++;this.act(id,'✓ drei Karten verdeckt abgegeben');if(this.order.every(p=>this.passes[p])){for(const p of this.order)this.hands[p]=this.hands[p].filter(c=>!this.passes[p].includes(c));this.received={};this.order.forEach((p,i)=>{const target=this.order[(i+this.offset+this.order.length)%this.order.length];this.hands[target].push(...this.passes[p]);this.received[target]=[...this.passes[p]];});this.beginPlay();}}
  beginPlay(){this.stage='play';this.turn=this.order.findIndex(id=>this.hands[id].includes('2c'));}
  allowed(id){return this.currentId===id?legalCards(this.hands[id],this.trick,this.trickNo,this.broken):[];}
  play(id,card,revision,key){this.participant(id,key);this.requireTurn(id);if(revision!==this.revision)throw Error('Dieser Stich ist nicht mehr aktuell');if(!this.allowed(id).includes(card))throw Error('Diese Karte ist nicht erlaubt: Farbe bedienen, Kreuz 2 und Herz-Regel beachten');this.hands[id].splice(this.hands[id].indexOf(card),1);this.trick.push({id,card});if(card[1]==='h')this.broken=true;this.revision++;this.act(id,msg`spielt ${word(cardName(card))}`);if(this.trick.length===this.order.length){const winner=trickWinner(this.trick),cards=this.trick.map(p=>p.card);this.captured[winner].push(...cards);this.lastTrick={winner,cards:this.trick.map(p=>({...p})),points:cards.reduce((n,c)=>n+penalty(c),0)-(this.settings.jackBonus&&cards.includes('Jd')?10:0)};this.trick=[];this.trickNo++;this.turn=this.order.indexOf(winner);if(this.order.every(p=>!this.hands[p].length))return this.finishDeal();}else this.turn=(this.turn+1)%this.order.length;}
  finishDeal(){const scored=scoreDeal(this.captured,this.settings.jackBonus);for(const id of this.order)this.totals[id]+=scored.points[id];this.lastDeal={no:this.dealNo,...scored};this.stage='deal-over';this.say(scored.moon?msg`${this.name(scored.moon)} schießt den Mond`:'Blatt abgerechnet','win');if(Object.values(this.totals).some(n=>n>=100)){const best=Math.min(...Object.values(this.totals));this.stage='match-over';this.finishRound(this.order.filter(id=>this.totals[id]===best),'Hearts beendet – die wenigsten Punkte gewinnen',{...this.totals});}}
  nextDeal(id){this.requireHost(id);if(this.gamePaused)throw Error('Das Spiel ist angehalten');if(this.phase!=='playing'||this.stage!=='deal-over')throw Error('Dieses Blatt ist noch nicht beendet');this.beginDeal();this.act(id,'Nächstes Blatt');}
  onDropOut(p){this.order=this.order.filter(id=>id!==p.id);this.hands={};this.passes={};this.stage='match-over';this.finishRound([],'Partie wegen Aussteigen abgebrochen – keine Wertung');}
  botDue(){if(this.phase!=='playing')return null;if(this.stage==='pass')return this.order.find(id=>this.players.get(id)?.bot&&!this.passes[id])||null;return this.players.get(this.currentId)?.bot?this.currentId:null;}
  botStep(id){const view=this.gameView(id);if(view.stage==='pass'&&!view.passed)return this.pass(id,choosePass(view.hand),view.dealKey);if(view.stage==='play'&&this.currentId===id)return this.play(id,chooseCard(view),view.revision,view.dealKey);}
  onTimeout(id){if(this.stage==='pass'){for(const p of id?[id]:this.order)if(!this.passes[p])this.botStep(p);}else if(id)this.botStep(id);}
  timerActive(){return this.stage==='play';}
  // Simultaneous passing has no currentId; give it one pause-aware shared timer.
  afterChange() {
    if (this.gamePaused) return;
    if (this.phase === 'playing' && this.stage === 'pass') this.syncGroupTimer('pass:' + this.dealKey);
    else super.afterChange();
  }
  publicPlayer(p){return {cards:this.hands[p.id]?.length||0,matchPoints:this.totals[p.id]||0,taken:this.captured[p.id]?.reduce((n,c)=>n+penalty(c),0)||0,ready:!!this.passes[p.id]};}
  gameView(id){return {stage:this.stage,dealKey:this.dealKey,revision:this.revision,dealNo:this.dealNo,players:this.order.length,handSize:this.handSize,hand:this.hands[id]?[...this.hands[id]]:null,passed:!!this.passes[id],received:this.stage==='play'?[...(this.received?.[id]||[])]:[],offset:this.offset,trick:this.trick.map(p=>({...p})),trickNo:this.trickNo,broken:this.broken,legal:this.allowed(id),totals:{...this.totals},lastTrick:this.lastTrick?structuredClone(this.lastTrick):null,lastDeal:this.lastDeal?structuredClone(this.lastDeal):null};}
  onAbort(){this.hands={};this.passes={};this.trick=[];this.received={};this.stage=null;}
}
