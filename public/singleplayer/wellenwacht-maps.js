// Karten und Missionen von Wellenwacht. IDs werden nie neu vergeben: Eine inhaltlich geänderte Mission bekommt eine neue ID.
// Gelände: . frei (begehbar und bebaubar)  # Hindernis  ~ Wasser oder Lava  = Weg (nur begehbar)  , Morast (begehbar, bremst)
//          + Bauplatz (nur bebaubar)  ^ Anhöhe (Bauplatz mit mehr Reichweite)  S Eingang  G Basis
const cells=(list)=>(list||'').split(' ').filter(Boolean).flatMap((r)=>{const [x,y,w=1,h=1]=r.split(',').map(Number);return Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]);});
function line(points){
  const out=[],p=points.split(' ').map((v)=>v.split(',').map(Number));
  p.forEach(([x,y],i)=>{if(!i){out.push([x,y]);return;}let [a,b]=p[i-1];while(a!==x||b!==y){a+=Math.sign(x-a);b+=Math.sign(y-b);out.push([a,b]);}});
  return out;
}
function build({size:[width,height]=[14,9],base='.',rock,water,mud,roads=[],plots,high,starts,goals,...rest}){
  const g=Array(width*height).fill(base),at=(x,y)=>y*width+x,put=(list,ch)=>{for(const [x,y]of list)g[at(x,y)]=ch;};
  put(cells(plots),'+');put(cells(rock),'#');put(cells(water),'~');put(cells(mud),',');put(cells(high),'^');for(const r of roads)put(line(r),'=');put(cells(starts),'S');put(cells(goals),'G');
  const list=(chars)=>g.flatMap((ch,i)=>chars.includes(ch)?[i]:[]);
  // walls: weder begehbar noch bebaubar
  return {...rest,width,height,terrain:g.join(''),starts:cells(starts).map(([x,y])=>at(x,y)),goals:cells(goals).map(([x,y])=>at(x,y)),goal:at(...cells(goals)[0]),walls:list('#~')};
}
export const MAPS={
  meadow:build({theme:'meadow',name:['Kupferwiesen','Copper meadows'],starts:'0,4',goals:'13,4',rock:'4,1,1,2 4,6,1,2 9,2,1,2 9,5,1,2'}),
  delta:build({theme:'delta',name:['Zwillingsdelta','Twin delta'],starts:'0,1 0,7',goals:'13,4',water:'3,3,1,3 7,0,1,2 7,7,1,2 10,3 10,5'}),
  birch:build({theme:'forest',name:['Birkenpfad','Birch trail'],base:'#',starts:'0,1',goals:'13,6',roads:['0,1 4,1 4,4 1,4 1,7 7,7 7,2 11,2 11,6 13,6'],plots:'1,2,3,2 5,2,2,5 2,5,3,2 8,3,3,4 8,1,3,1 12,3,1,3'}),
  mire:build({theme:'swamp',name:['Nebelmoor','Mist mire'],starts:'0,2',goals:'13,6',water:'6,0,2,3 6,6,2,3 3,7,2,1 10,0,2,1',mud:'2,3,3,3 9,2,3,3 6,4,2,1'}),
  crossing:build({theme:'delta',size:[16,10],name:['Zwei Brücken','Two bridges'],starts:'0,4',goals:'15,5',water:'7,0,2,10',roads:['7,2 8,2','7,7 8,7'],rock:'3,1 3,8 12,1 12,8'}),
  grove:build({theme:'forest',size:[16,10],name:['Wurzelhain','Root grove'],base:'#',starts:'0,1 0,8',goals:'15,8',roads:['0,1 6,1 6,4 13,4','0,8 6,8 6,6 10,6 10,4','13,4 13,8 15,8'],plots:'2,2,4,2 2,5,3,3 7,5,3,1 7,2,5,2 11,5,2,3 7,7,3,1 14,4,1,3'}),
  pass:build({theme:'mountain',name:['Adlerpass','Eagle pass'],base:'#',starts:'0,4',goals:'13,3',roads:['0,4 3,4 3,1 7,1 7,7 11,7 11,3 13,3'],plots:'1,3,2,1 1,5,3,1 4,2,3,1 4,3,1,3 6,3,1,4 8,2,1,5 10,4,1,3 8,8,3,1 12,4,1,2',high:'5,4,1,2 9,3,1,3 2,2'}),
  quarry:build({theme:'mountain',size:[16,10],name:['Steinbruch','Quarry'],starts:'0,4',goals:'15,5',rock:'4,2,2,2 4,6,2,2 10,2,2,2 10,6,2,2 7,4,2,2',high:'2,1 13,1 2,8 13,8'}),
  dunes:build({theme:'desert',size:[18,11],name:['Dünenmeer','Sea of dunes'],starts:'0,1 0,9 8,0',goals:'17,5',rock:'5,4,1,3 11,2,2,1 11,8,2,1 14,4,1,1 14,6,1,1',mud:'7,4,3,3'}),
  oasis:build({theme:'desert',size:[16,10],name:['Oase','Oasis'],starts:'0,5 15,4 8,0 7,9',goals:'8,5',water:'6,3,1,2 10,3,1,2 6,6,1,2 10,6,1,2',rock:'3,1 12,8 3,8 12,1'}),
  icegate:build({theme:'winter',size:[18,11],name:['Frosttor','Frost gate'],base:'#',starts:'0,1',goals:'17,9',roads:['0,1 15,1 15,4 2,4 2,7 15,7 15,9 17,9'],plots:'2,2,4,2 8,2,5,2 5,5,4,2 11,5,3,2 4,8,4,1 10,8,4,1',high:'7,2 10,5 16,6'}),
  glacier:build({theme:'winter',size:[18,11],name:['Gletscherspalte','Glacier rift'],base:'#',starts:'0,2 0,8',goals:'17,1 17,9',roads:['0,2 7,2 7,4 13,4 13,1 17,1','0,8 5,8 5,6 11,6 11,9 17,9'],plots:'2,3,4,2 1,6,3,1 8,2,4,2 6,7,4,2 12,5,3,2 14,2,3,2 12,7,4,1',high:'7,5 9,5 11,5'}),
  ruins:build({theme:'ruins',size:[16,10],name:['Alte Festung','Old fortress'],starts:'0,1',goals:'15,8',rock:'4,0,1,7 8,3,1,7 12,0,1,7',high:'2,4 6,5 10,4 14,3'}),
  caldera:build({theme:'volcano',size:[18,11],name:['Caldera','Caldera'],base:'#',starts:'0,5',goals:'8,6',roads:['0,5 2,5 2,1 15,1 15,9 4,9 4,4 12,4 12,6 8,6'],plots:'5,2,3,2 11,2,3,2 13,5,2,3 5,7,4,2 10,7,3,2 3,3,1,2 3,6,1,2 5,5,3,1 9,5,3,1',water:'8,2,3,1 9,8,1,1 16,3,2,2 0,8,2,2 5,6,2,1',high:'9,3'}),
  arena:build({theme:'arena',size:[16,10],name:['Sturmarena','Storm arena'],starts:'0,4 15,5',goals:'7,0 8,9',rock:'4,2 4,7 11,2 11,7 7,4,2,2',high:'2,2 13,2 2,7 13,7'}),
};

// Ziele: hold = alle Wellen überstehen, towers = höchstens so viele Türme, hoard = Münzvorrat anlegen,
// storm = Wellen kommen von selbst, guard = der Endgegner darf nicht durchkommen
const M=(map,waves,coins,lives,towers,pool,more={})=>({id:`ww-${map}`,map,waves,coins,lives,towers:towers.split(' '),pool:pool.split(' ').map((p)=>{const [kind,from,weight=1]=p.split(':');return {kind,from:+from,weight:+weight};}),goal:{type:'hold'},bosses:{},...more});
export const MISSIONS=[
  M('meadow',20,190,20,'bolt cannon frost','crawler:1:3 sprinter:3:2 swarm:5:2 armored:8:2',{bosses:{20:'colossus'}}),
  M('delta',20,240,20,'bolt cannon frost arc','crawler:1:2 swarm:2:3 sprinter:4:2 armored:8:1 splitter:10:2',{power:1.1,bosses:{20:'brood'}}),
  M('birch',22,200,18,'bolt cannon lance','crawler:1:2 sprinter:3:2 armored:6:2 shell:9:2 splitter:14:1',{power:1.6,bosses:{22:'colossus'}}),
  M('mire',24,220,18,'bolt frost venom cannon','crawler:1:2 armored:4:2 shell:7:2 mender:10:1 swarm:6:2',{power:1.35,bosses:{12:'colossus',24:'brood'}}),
  M('crossing',24,260,18,'bolt cannon arc lance','sprinter:1:2 crawler:1:2 swarm:4:2 glider:7:2 armored:8:2',{power:1.35,bosses:{24:'kite'}}),
  M('grove',25,340,16,'cannon lance venom frost arc','crawler:1:2 splitter:4:2 shell:8:2 mender:10:1 sprinter:3:2',{power:2,goal:{type:'towers',max:12},bosses:{25:'brood'}}),
  M('pass',26,300,16,'bolt lance arc frost beacon','crawler:1:2 glider:3:3 sprinter:5:2 shell:9:2 armored:7:1',{power:1.5,bosses:{13:'kite',26:'kite'}}),
  M('quarry',28,260,16,'bolt cannon venom beacon','crawler:1:2 armored:3:2 shell:6:3 splitter:9:2 mender:14:1',{power:1.1,goal:{type:'hoard',coins:2600},bosses:{14:'colossus',28:'colossus'}}),
  M('dunes',28,380,16,'bolt cannon frost arc lance','sprinter:1:3 swarm:2:3 ember:5:2 glider:9:2 armored:10:1',{power:1.5,bosses:{14:'brood',28:'kite'}}),
  M('oasis',30,420,15,'bolt cannon frost arc venom','crawler:1:2 swarm:3:2 sprinter:4:2 ember:7:2 splitter:10:2 shell:13:1',{power:1.4,bosses:{15:'brood',30:'colossus'}}),
  M('icegate',32,280,15,'cannon arc lance venom beacon','ember:1:2 crawler:1:1 armored:5:2 shell:8:2 mender:11:1 glider:14:1',{power:1.7,bosses:{16:'colossus',32:'colossus'}}),
  M('glacier',34,420,15,'bolt cannon frost lance venom beacon','crawler:1:2 sprinter:3:2 ember:6:2 glider:9:2 shell:11:2 splitter:13:1',{power:1.4,bosses:{17:'kite',34:'brood'}}),
  M('ruins',36,300,14,'bolt cannon frost arc lance venom beacon','crawler:1:1 shell:4:2 armored:5:2 mender:9:1 splitter:10:2 ember:12:2 glider:16:1',{power:1.35,goal:{type:'guard'},bosses:{12:'brood',24:'kite',36:'colossus'}}),
  M('caldera',40,360,14,'bolt cannon frost arc lance venom beacon','ember:1:3 sprinter:3:2 swarm:4:2 shell:8:2 glider:12:2 mender:14:1',{power:1.15,goal:{type:'storm',rest:8},bosses:{13:'colossus',26:'kite',40:'brood'}}),
  M('arena',50,850,16,'bolt cannon frost arc lance venom beacon','crawler:1:1 sprinter:2:1 swarm:3:1 armored:5:1 splitter:7:1 shell:9:1 ember:11:1 glider:13:1 mender:15:1',{power:.7,bosses:{10:'colossus',20:'brood',30:'kite',40:'colossus',50:'kite'}}),
];
export const CHAPTERS=[
  {id:'river',name:['Grenzland','Borderland'],text:['Offenes Land: Deine Türme bestimmen, welchen Weg die Angreifer nehmen.','Open land: your towers decide which way the attackers walk.'],maps:['meadow','delta','birch']},
  {id:'moor',name:['Moor und Wald','Moor and forest'],text:['Morast, Brücken und wenig Platz. Gepanzerte Gegner brauchen schwere Treffer.','Mud, bridges and little room. Armoured enemies call for heavy hits.'],maps:['mire','crossing','grove']},
  {id:'heights',name:['Höhen und Sand','Heights and sand'],text:['Anhöhen geben Reichweite. Segler fliegen über alles hinweg.','High ground adds range. Gliders fly over everything.'],maps:['pass','quarry','dunes']},
  {id:'ice',name:['Hitze und Eis','Heat and ice'],text:['Angriffe aus vielen Richtungen. Glutläufer lassen sich nicht bremsen.','Attacks from many sides. Ember runners cannot be slowed.'],maps:['oasis','icegate','glacier']},
  {id:'storm',name:['Letzte Bastion','Last bastion'],text:['Lange Belagerungen mit mehreren Endgegnern.','Long sieges with several bosses.'],maps:['ruins','caldera','arena']},
];
export const mission=(id)=>MISSIONS.find((m)=>m.id===id);
