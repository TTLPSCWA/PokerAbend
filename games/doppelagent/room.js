import {randomInt,randomUUID} from 'node:crypto';
import {TurnRoom} from '../../server/turn-room.js';
import {cleanAnswer} from '../party-room.js';
import {LOCATIONS} from './locations.js';
import {decide} from './bot.js';
import { msg } from '../../public/message.js';
export class Room extends TurnRoom{
  static OPTIONS=[{key:'rounds',label:'Anzahl Runden',type:'number',min:1,max:15},{key:'minutes',label:'Minuten pro Agentenrunde',type:'number',min:5,max:10},{key:'voteSecs',label:'Zeit für eine Anklage in Sekunden',type:'number',min:15,max:90}];
  defaultSettings(){return {rounds:5,minutes:8,voteSecs:30};}
  constructor(code,settings,onChange){super(code,settings,onChange,{minPlayers:3,maxPlayers:10,winPoints:1});this.excluded=[];this.gamePts={};this.stage=null;this.revision=0;this.randomInt=randomInt;this.q=0;this.roles={};this.transcript=[];this.reveals=[];}
  validateStart(){if(!this.available().length)throw Error('Mindestens ein Ort muss bleiben');}
  available(){return LOCATIONS.filter(x=>!this.excluded.includes(x.id));}
  setLocations(id,ids){this.requireHost(id);if(this.busy)throw Error('Orte nur zwischen den Partien ändern');if(!Array.isArray(ids)||ids.some(x=>!LOCATIONS.some(l=>l.id===x))||new Set(ids).size!==ids.length||ids.length>=LOCATIONS.length)throw Error('Wähle gültige Orte und lasse mindestens einen übrig');this.excluded=[...ids];}
  setupRound(){this.gamePts=Object.fromEntries(this.order.map(id=>[id,0]));this.q=0;this.reveals=[];this.begin();}
  begin(repeat=false){this.key=randomUUID();if(!repeat)this.q++;const places=this.available();this.location=places[this.randomInt(places.length)];this.spy=this.order[this.randomInt(this.order.length)];const roles=[...this.location.roles];for(let i=roles.length-1;i>0;i--){const j=this.randomInt(i+1);[roles[i],roles[j]]=[roles[j],roles[i]];}let n=0;this.roles=Object.fromEntries(this.order.filter(id=>id!==this.spy).map(id=>[id,roles[n++%roles.length]]));this.asker=this.order[(this.q-1)%this.order.length];this.previous=null;this.target=null;this.transcript=[];this.accusers=new Set();this.voteState=null;this.stage='ask';this.revision++;this.deadline=this.clock.now()+this.settings.minutes*60000;this.summary=null;this.act(null,msg`Agentenrunde ${this.q}`);}
  get currentId(){return this.phase==='playing'?(this.stage==='ask'?this.asker:this.stage==='answer'?this.target:null):null;}
  onTurnStart(){}
  guard(id,d,stage=null){if(this.gamePaused)throw Error('Das Spiel ist angehalten');if(this.phase!=='playing'||!this.order.includes(id)||this.stage==='reveal')throw Error('Du spielst gerade nicht mit');if(d?.key!==this.key)throw Error('Diese Runde ist nicht mehr aktuell');if(this.deadline&&this.clock.now()>=this.deadline)throw Error('Die Zeit ist abgelaufen');if(stage&&this.stage!==stage)throw Error('Diese Stufe ist beendet');}
  current(id,d,stage){this.guard(id,d,stage);if(this.currentId!==id)throw Error('Du bist nicht dran');if(d.revision!==this.revision)throw Error('Dieser Spielstand ist nicht mehr aktuell');}
  ask(id,d){this.current(id,d,'ask');if(!this.order.includes(d.target)||d.target===id||d.target===this.previous)throw Error('Frage jemanden außer dir und dem vorigen Fragenden');const text=cleanAnswer(d.text)||'(Frage per Sprache)',textEn=cleanAnswer(d.textEn)||(!cleanAnswer(d.text)?'(Question by voice)':null);this.target=d.target;this.transcript.push({kind:'ask',from:id,to:d.target,text,textEn});this.stage='answer';this.revision++;}
  answer(id,d){this.current(id,d,'answer');this.transcript.push({kind:'answer',from:id,to:this.asker,text:cleanAnswer(d.text)||'(Antwort per Sprache)',textEn:cleanAnswer(d.textEn)||(!cleanAnswer(d.text)?'(Answer by voice)':null)});this.previous=this.asker;this.asker=id;this.target=null;this.stage='ask';this.revision++;this.transcript=this.transcript.slice(-120);}
  accuse(id,d){this.guard(id,d);if(this.stage==='vote'||!this.order.includes(d.target)||id===d.target||this.accusers.has(id))throw Error('Jeder darf einmal eine andere Person beschuldigen');if(d.revision!==this.revision)throw Error('Dieser Spielstand ist nicht mehr aktuell');this.accusers.add(id);this.voteState={id:randomUUID(),target:d.target,by:id,votes:{[id]:true},resume:this.stage,remaining:Math.max(0,this.deadline-this.clock.now())};this.stage='vote';this.deadline=this.clock.now()+this.settings.voteSecs*1000;this.revision++;this.checkVote();}
  vote(id,d){this.guard(id,d,'vote');const v=this.voteState;if(d.voteId!==v.id||id===v.target||Object.hasOwn(v.votes,id)||typeof d.agree!=='boolean')throw Error('Diese Stimme ist nicht erlaubt');v.votes[id]=d.agree;this.revision++;this.checkVote();}
  checkVote(){const v=this.voteState;if(!v)return;if(Object.values(v.votes).includes(false))return this.resume();if(this.order.filter(id=>id!==v.target).every(id=>v.votes[id]===true))this.resolve(v.target===this.spy?'caught':'wrong',v.by);}
  resume(){const v=this.voteState;this.stage=v.resume;this.deadline=this.clock.now()+v.remaining;this.voteState=null;this.revision++;}
  guess(id,d){this.guard(id,d);if(id!==this.spy||!this.available().some(l=>l.id===d.location))throw Error('Nur der Agent darf einen gültigen Ort raten');this.resolve(d.location===this.location.id?'guess':'failed');}
  resolve(reason,accuser=null){if(this.stage==='reveal'||this.phase!=='playing')return;const spyWins=['timeout','guess','wrong'].includes(reason),points=Object.fromEntries(this.order.map(id=>[id,spyWins?(id===this.spy?(reason==='timeout'?2:4):0):(id===this.spy?0:1+(id===accuser?1:0))]));for(const [id,n]of Object.entries(points))this.gamePts[id]=(this.gamePts[id]||0)+n;this.summary={reason,spy:this.spy,location:{id:this.location.id,de:this.location.de,en:this.location.en},roles:structuredClone(this.roles),points};this.reveals.push(structuredClone(this.summary));this.stage='reveal';this.voteState=null;this.deadline=this.clock.now()+15000;this.revision++;this.act(null,'Die Rollen werden aufgedeckt');}
  next(id){this.requireHost(id);if(this.gamePaused)throw Error('Das Spiel ist angehalten');if(this.phase!=='playing'||this.stage!=='reveal')throw Error('Erst die Runde auflösen');if(this.q>=this.settings.rounds)return this.finishGame();this.begin();}
  finishGame(){const pts=Object.fromEntries(this.order.map(id=>[id,this.gamePts[id]||0])),best=Math.max(...Object.values(pts));this.stage=null;this.deadline=null;this.finishRound(this.order.filter(id=>pts[id]===best),'Die Agentenbilanz steht fest',pts);}
  afterChange(){if(!this.gamePaused)this.syncTimer();}
  syncTimer(){const key=this.phase==='playing'?`${this.key}:${this.stage}:${this.deadline}`:null;if(this.timerKey===key)return;this.clock.clearTimeout(this.turnTimer);this.timerKey=key;if(!key)return;this.turnTimer=this.clock.setTimeout(()=>{if(this.timerKey!==key)return;this.expire();this.syncTimer();this.onChange('state');},Math.max(0,this.deadline-this.clock.now()));this.turnTimer.unref?.();}
  expire(){if(this.stage==='vote')this.resume();else if(this.stage==='reveal'){if(this.q>=this.settings.rounds)this.finishGame();else this.begin();}else this.resolve('timeout');}
  botDue(){if(this.phase!=='playing'||this.stage==='reveal')return null;if(this.stage==='vote')return this.order.find(id=>id!==this.voteState.target&&this.players.get(id)?.bot&&!Object.hasOwn(this.voteState.votes,id))||null;return this.players.get(this.currentId)?.bot?this.currentId:null;}
  botStep(id,rng=Math.random){const a=decide(this.gameView(id),id,rng);return this[a.method](id,...a.args);}
  publicPlayer(p){return {pts:this.gamePts[p.id]||0,ready:this.stage==='vote'&&Object.hasOwn(this.voteState?.votes||{},p.id)};}
  gameView(id){const playing=this.phase==='playing'&&this.order.includes(id),reveal=this.stage==='reveal'||this.phase==='over';return {key:this.key,revision:this.revision,stage:this.stage,q:this.q,of:this.settings.rounds,asker:this.asker,target:this.target,previous:this.previous,people:[...this.order],locations:this.available().map(({id,de,en})=>({id,de,en})),excluded:[...this.excluded],excludedPlaces:LOCATIONS.filter(l=>[...this.excluded].includes(l.id)).map(({id,de,en})=>({id,de,en})),secret:playing&&!reveal?(id===this.spy?{spy:true}:{spy:false,location:{de:this.location.de,en:this.location.en},role:{...this.roles[id]},cue:{...this.location.cue}}):null,accused:this.accusers?.has(id)||false,transcript:structuredClone(this.transcript),vote:this.voteState?{id:this.voteState.id,target:this.voteState.target,by:this.voteState.by,mine:this.voteState.votes[id]??null,count:Object.keys(this.voteState.votes).length,canVote:playing&&id!==this.voteState.target&&!Object.hasOwn(this.voteState.votes,id)}:null,summary:reveal?structuredClone(this.summary):null,past:structuredClone(this.reveals.slice(0,this.stage==='reveal'?-1:undefined)),points:{...this.gamePts}};}
  saveExtra(){return {excluded:[...this.excluded]};}loadExtra(extra){this.excluded=(extra?.excluded||[]).filter(id=>LOCATIONS.some(l=>l.id===id)).slice(0,LOCATIONS.length-1);}
  view(id){const v=super.view(id);if(!v.g)v.g=this.gameView(id);return v;}
  dropOut(player,message){
    if(!this.order.includes(player.id))return;
    if(message)this.say(message);
    const departed=this.order.filter(id=>id===player.id||this.players.get(id)?.kicked);
    const investigatorLeft=departed.some(id=>id!==this.spy);
    if(!investigatorLeft&&this.stage!=='reveal')this.resolve('failed');
    this.order=this.order.filter(id=>!departed.includes(id));
    if(!investigatorLeft){
      if(this.order.length<this.opts.minPlayers)this.finishGame();
      return;
    }
    const unfinished=this.stage!=='reveal';
    if(this.order.length>=this.opts.minPlayers){
      if(unfinished){
        this.say('Die Agentenrunde wird ohne Wertung neu begonnen','warn');
        this.begin(true);
        this.syncTimer();
      }
      return;
    }
    this.phase='lobby';
    this.stage=this.deadline=this.key=this.summary=this.voteState=null;
    this.location=this.spy=this.asker=this.target=this.previous=null;
    this.roles={};this.transcript=[];this.accusers=new Set();this.revision++;
    this.syncTimer();
    this.onChange('roundAbort');
    this.say('Agentenpartie abgebrochen: Es fehlen Mitspieler','warn');
  }
  onAbort(){this.stage=null;this.deadline=null;this.roles={};this.spy=null;this.location=null;this.gamePts={};this.summary=null;this.transcript=[];this.reveals=[];this.voteState=null;}
}
