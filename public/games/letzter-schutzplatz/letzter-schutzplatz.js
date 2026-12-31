'use strict';partyArenaGame({id:'letzter-schutzplatz',de:'Letzter Schutzplatz',en:'Last Shelter',tag:'Sturmwarnung',background:'#3c2926',accent:'#e7bd83',
 // Schutzplätze als Windschutz aus Feldsteinen. Der helle Innenrand ist die Grenze des Servers, der Ring außen zeigt die Restzeit.
 paint(ctx,g,{floor,sprite}){
  if(!floor){ctx.fillStyle='#747e61';ctx.fillRect(0,0,900,600);}
  const left=Math.max(0,Math.min(g.dangerAt,g.duration)-Math.max(0,g.elapsed)),span=g.dangerAt/Math.max(1,g.shelterPhase),share=Math.min(1,left/span),late=left<3000;
  if(late){
   const rain=sprite('rain',900,600,c=>{c.strokeStyle='#dbe6e2';c.lineWidth=2.5;c.lineCap='round';c.beginPath();for(let i=0;i<150;i++){const x=(i*197)%880,y=(i*i*31+i*83)%570,l=14+i%4*6;c.moveTo(x,y);c.lineTo(x+l*.7,y+l);}c.stroke();});
   ctx.save();ctx.globalAlpha=.5*(1-left/3000);ctx.drawImage(rain,0,0);ctx.restore();
  }
  const camp=(r)=>sprite('camp'+r,190,190,c=>{const m=95,dot=(x,y,rx,ry,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
   dot(m+8,m+12,r+20,r+18,'#00000038');dot(m,m,r+4,r+4,'#4c5145');
   for(let i=0;i<20;i++){const a=i/20*Math.PI*2-1.4,x=m+Math.cos(a)*(r+9),y=m+Math.sin(a)*(r+9),s=9+i%3;dot(x,y+4,s+1,s-1,'#4f5650');dot(x,y,s+1,s-1,i%2?'#9aa39e':'#a8b0ab');dot(x-2,y-2,s*.55,s*.4,'#bcc4be');}
   dot(m,m,r,r,'#a87a43');c.strokeStyle='#c4965a';c.lineWidth=4;c.lineCap='round';c.beginPath();for(let i=0;i<17;i++){const a=i*2.4,d=9+i*2.3,x=m+Math.cos(a)*d,y=m+Math.sin(a)*d;c.moveTo(x-6,y+2);c.lineTo(x+6,y-3);}c.stroke();
   c.strokeStyle='#ffe3a6';c.lineWidth=5;c.beginPath();c.arc(m,m,r-2.5,0,Math.PI*2);c.stroke();
   c.fillStyle='#2b2420';c.fillRect(m-9,m-r-22,18,4);c.fillStyle='#ffcf62';c.fillRect(m-7,m-r-18,14,16);c.fillStyle='#2b2420';c.fillRect(m-9,m-r-3,18,4);});
  ctx.textAlign='center';
  for(const z of g.zones){
   ctx.drawImage(camp(z.radius),z.x-95,z.y-95);
   ctx.lineWidth=8;ctx.strokeStyle='#2c3329';ctx.beginPath();ctx.arc(z.x,z.y,z.radius+25,0,Math.PI*2);ctx.stroke();
   ctx.lineWidth=late?8:5;ctx.strokeStyle=late?'#ff8a5c':'#ffe3a6';ctx.beginPath();ctx.arc(z.x,z.y,z.radius+25,-Math.PI/2,-Math.PI/2+share*Math.PI*2);ctx.stroke();
   const size=arenaText(20),w=size*1.9,h=size*1.2;ctx.fillStyle='#4a3524';ctx.fillRect(z.x-w/2,z.y+z.radius,w,h+1);ctx.fillStyle='#8a6440';ctx.fillRect(z.x-w/2,z.y+z.radius-3,w,h);ctx.fillStyle='#fff2d1';ctx.font='bold '+size+'px system-ui';ctx.fillText(String(z.id+1),z.x,z.y+z.radius+size*.8);
  }
 },
 brief:['Die Warnung läuft. Suche den nächsten sicheren Kreis.','The warning is counting down. Find the next safe circle.'],rules:[['Zu Beginn gibt es einen Schutzkreis weniger als Mitspieler. Vor jeder Gefahr sind die sicheren Kreise sichtbar.','Initially there is one fewer shelter than players. Safe circles are visible before every danger phase.'],['Liegt dein Mittelpunkt bei Fristablauf außerhalb aller Kreise, scheidest du aus. Mehrere Personen dürfen einen Kreis teilen.','If your centre is outside every circle at the deadline, you are eliminated. Players may share a circle.'],['Nach jeder Gefahr gibt es einen Schutzkreis weniger, mindestens einen. Die Auswahl wechselt.','After each danger phase there is one fewer shelter, with a minimum of one. The selection changes.'],['Der letzte Überlebende gewinnt sofort. Bei Zeitablauf wird die Gefahr geprüft; verbleibende Geschützte teilen den Sieg. Niemand übrig bedeutet unentschieden.','The last survivor wins immediately. At timeout danger is checked; remaining sheltered players share the win. No survivors means a draw.'],['Gesamtzeit und Frist sind einstellbar. Neuladen behält deine Position; Aussteigen bricht ohne Wertung ab.','Total time and warning duration are configurable. Reloading preserves your position; leaving aborts without scoring.']]});
