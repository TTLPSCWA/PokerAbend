import { cameraRig, createTableView } from '/games/three-d/table.js';
import { CHIP_INKS,chipBreakdown, pokerPresentation } from '/games/three-d/model.js';

const suits = {s:'\u2660',h:'\u2665',d:'\u2666',c:'\u2663'};
const decorate = (B, scene, color) => {
  const material = new B.StandardMaterial('surface',scene);
  material.diffuseColor = B.Color3.FromHexString(color);
  material.specularColor = new B.Color3(.18,.15,.11);
  return material;
};

async function pokerScene({B,scene,canvas,physics,modelAsset,thumbnail,environment,profile,low}) {
  const [tableModel,chipModel,cardModel,reflections,cloth,grain,roughness]=await Promise.all([
    modelAsset('club-poker-table'),modelAsset('club-poker-chip'),modelAsset('club-poker-card'),
    profile.environment?environment('studio-room-reflections'):null,
    thumbnail('cloth-felt-color',{scale:7}),
    profile.detail?thumbnail('cloth-felt-normal',{scale:7,gamma:false}):null,
    profile.detail?thumbnail('cloth-felt-arm',{scale:7,gamma:false}):null,
  ]);
  scene.clearColor=new B.Color4(.038,.052,.049,1);
  scene.environmentTexture=reflections;
  scene.environmentIntensity=.46;
  scene.imageProcessingConfiguration.exposure=1.07;
  const fill=new B.HemisphericLight('cool room fill',new B.Vector3(.27,1,.6),scene);
  fill.diffuse=B.Color3.FromHexString('#c4d8ee');
  fill.groundColor=B.Color3.FromHexString('#6f5645');
  fill.intensity=.66;
  const keyLight=new B.DirectionalLight('warm table light',new B.Vector3(-.68,-1,.43),scene);
  keyLight.diffuse=B.Color3.FromHexString('#ffddaa');
  keyLight.position.set(5,8,-5);
  keyLight.intensity=2.05;
  const shadows=new B.ShadowGenerator(profile.shadows,keyLight);
  shadows.usePercentageCloserFiltering=!low;
  shadows.bias=.0008;
  shadows.normalBias=.045;
  tableModel.addAllToScene();
  const tableRoot=new B.TransformNode('club table model',scene);
  tableRoot.scaling.set(5.26,1.57,6.04);
  tableRoot.position.y=-.098;
  for(const root of tableModel.rootNodes)root.parent=tableRoot;
  for(const mesh of tableModel.meshes){
    mesh.isPickable=false;
    if(!mesh.getTotalVertices())continue;
    mesh.receiveShadows=true;
    if(!profile.detail && mesh.material)mesh.material.bumpTexture=null;
    if(mesh.material?.name==='table-felt'){
      const material=mesh.material;
      material.albedoTexture=cloth;
      material.albedoColor=B.Color3.White();
      material.bumpTexture=grain;
      if(grain)grain.level=.26;
      material.metallicTexture=roughness;
      material.metallic=0;
      material.roughness=.96;
      material.useRoughnessFromMetallicTextureGreen=true;
      material.useRoughnessFromMetallicTextureAlpha=false;
    }
    if(mesh.material?.name==='table-rail')mesh.material.roughness=.56;
  }
  const normal = {alpha:Math.PI/2,beta:.72,radius:low ? 14.2 : 11.4,target:[0,0,0]};
  const rig = cameraRig(B,scene,canvas,normal,{min:2.7,max:23,x:6,z:4});
  let scenery;
  let currentSeat;
  let counter = 0;
  let viewBefore;
  let inspector;
  const framedCards=[];
  const entries = new Map();
  const moving = new Map();
  const pickup = new Map();
  const cards = new Map();
  function shapes(container) {
    container.addAllToScene();
    const parts=container.meshes.filter(mesh=>mesh.getTotalVertices()>0);
    for(const mesh of parts){
      mesh.parent=null;
      mesh.position.set(0,0,0);
      mesh.rotationQuaternion=null;
      mesh.rotation.set(0,0,0);
      mesh.isVisible=false;
      mesh.isPickable=false;
    }
    return parts;
  }
  const chipShapes=shapes(chipModel);
  const cardShapes=shapes(cardModel);
  const editions=new Map();
  const cardEdge=new B.PBRMaterial('pressed card stock',scene);
  cardEdge.albedoColor=B.Color3.FromHexString('#efe3c7').toLinearSpace();
  cardEdge.roughness=.61;
  cardEdge.metallic=0;
  function chipPrint(color,value) {
    const texture=new B.DynamicTexture('chip medallion',{width:256,height:256},scene,true);
    const ctx=texture.getContext();
    ctx.fillStyle=color;
    ctx.fillRect(0,0,256,256);
    ctx.strokeStyle='#e8d0a0';
    const ring=(radius,width)=>{ctx.lineWidth=width;ctx.beginPath();ctx.arc(128,128,radius,0,Math.PI*2);ctx.stroke();};
    ring(108,3);ring(96,2);ring(69,2);
    for(let i=0;i<8;i++){
      ctx.save();ctx.translate(128,128);ctx.rotate(i*Math.PI/4);
      ctx.fillStyle='#e9dab7';ctx.fillRect(-9,-124,18,18);ctx.restore();
    }
    ctx.fillStyle='#15221f';
    ctx.beginPath();ctx.arc(128,128,65,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f0e2bf';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 48px Georgia, serif';
    ctx.fillText(String(value),128,133,115);
    texture.update();
    return texture;
  }
  function chipPrototypes(kind,value) {
    const id=kind+':'+value;
    if(editions.has(id))return editions.get(id).prototypes;
    const color=CHIP_INKS[kind];
    const medallion=chipPrint(color,value);
    const ownedMaps=new Set();
    const prototypes=chipShapes.map(source=>{
      const face=source.name.includes('chip-face');
      const piece=source.clone('chip '+id,null,true);
      const paint=source.material.clone('chip glaze '+id);
      const sourceMaps=new Set(source.material.getActiveTextures());
      for(const texture of paint.getActiveTextures()) if(!sourceMaps.has(texture)) ownedMaps.add(texture);
      paint.albedoColor=face?B.Color3.White():B.Color3.FromHexString(color).toLinearSpace().scale(1.32);
      paint.roughness=.65;
      paint.metallic=.04;
      if(!profile.detail)paint.bumpTexture=null;
      if(face){
        paint.albedoTexture=medallion;
        paint.emissiveColor=B.Color3.FromHexString('#28261c').toLinearSpace();
      }
      piece.material=paint;
      piece.scaling.set(8.86,15.4,8.86);
      piece.isVisible=false;
      return piece;
    });
    editions.set(id,{prototypes,medallion,ownedMaps});
    return prototypes;
  }
  function placeChip(kind,value,pick=null) {
    const group=new B.TransformNode('chip placement',scene);
    for(const base of chipPrototypes(kind,value)){
      const mesh=base.createInstance('inlaid chip');
      mesh.parent=group;
      mesh.isPickable=!!pick;
      if(pick)mesh.metadata={pick};
      mesh.receiveShadows=true;
      if(!low)shadows.addShadowCaster(mesh,false);
    }
    return group;
  }

  function graphic(draw,width,height) {
    const image = new B.DynamicTexture('print',{width,height},scene,true);
    const ctx = image.getContext();
    draw(ctx,width,height);
    image.update();
    const pigment = decorate(B,scene,'#ffffff');
    pigment.diffuseTexture = image;
    pigment.emissiveColor = new B.Color3(.35,.35,.34);
    pigment.backFaceCulling = false;
    pigment.specularColor = B.Color3.Black();
    return { image, pigment };
  }
  function printing(key,draw,width,height) {
    if (!cards.has(key)) cards.set(key,graphic(draw,width,height));
    return cards.get(key).pigment;
  }
  function flat(width,height) {
    const node = B.CreatePlane('table print',{width,height},scene);
    node.rotation.set(Math.PI / 2,Math.PI,0);
    node.isPickable = false;
    return node;
  }
  function landed(node,end,from=null,duration=370) {
    if (!from) { node.position.copyFromFloats(...end); return; }
    node.position.copyFromFloats(...from);
    moving.set(node,{start:performance.now(),duration,from,end});
  }
  function setItem(seen,key,signature,build) {
    seen.add(key);
    const old = entries.get(key);
    if (old?.signature === signature) return;
    if (old) clearEntry(old);
    entries.set(key,{signature,...build()});
  }
  function disposeNode(node) {
    moving.delete(node);
    shadows.removeShadowCaster(node);
    node.dispose();
  }
  function clearEntry(entry) {
    entry.nodes.forEach(disposeNode);
    entry.print?.pigment.dispose(false,true);
  }
  function releaseUnusedEditions() {
    for (const [id,{prototypes,medallion,ownedMaps}] of editions) {
      if (prototypes.some(prototype=>prototype.instances.length)) continue;
      for (const prototype of prototypes) {
        prototype.material.dispose();
        prototype.dispose();
      }
      medallion.dispose();
      for (const texture of ownedMaps) texture.dispose();
      editions.delete(id);
    }
  }
  function card(seen,key,face,pos,preference,animate,index) {
    setItem(seen,key,JSON.stringify([face,pos,preference]),()=>{
      const card=new B.TransformNode(key.startsWith('board-')?'community card':'dealt playing card',scene);
      card.scaling.set(14.12*preference.size,21,13.86*preference.size);
      card.rotation.y=Math.PI;
      const front = printing(String(face) + preference.four,(ctx,w,h)=>{
        ctx.fillStyle = face ? '#f7f3e7' : '#254940';
        ctx.fillRect(0,0,w,h);
        ctx.strokeStyle = face ? '#bfb59d' : '#c3aa70';
        ctx.lineWidth = 5;
        ctx.strokeRect(11,11,w-22,h-22);
        ctx.strokeRect(19,19,w-38,h-38);
        ctx.textAlign = 'center';
        if (face) {
          const suit = face[1], value = face[0] === 'T' ? '10' : face[0];
          ctx.fillStyle = preference.four && suit === 'd' ? '#235ca9' : preference.four && suit === 'c' ? '#235f46' : 'hd'.includes(suit) ? '#961d31' : '#162322';
          ctx.font = '700 77px sans-serif';
          ctx.fillText(value,w/2,105);
          ctx.font = '80px serif';
          ctx.fillText(suits[suit],w/2,201);
        } else {
          ctx.translate(w/2,h/2);
          ctx.rotate(Math.PI/4);
          ctx.lineWidth = 6;
          ctx.strokeRect(-39,-39,78,78);
          ctx.strokeRect(-23,-23,46,46);
        }
      },192,256);
      const back=printing('physical-back',(ctx,w,h)=>{
        ctx.fillStyle='#1b3833';ctx.fillRect(0,0,w,h);
        ctx.strokeStyle='#dec582';ctx.lineWidth=6;ctx.strokeRect(10,10,w-20,h-20);
        ctx.lineWidth=2;
        for(let x=-h;x<w;x+=16){ctx.beginPath();ctx.moveTo(x,14);ctx.lineTo(x+h,h-14);ctx.stroke();}
      },192,256);
      for(const source of cardShapes){
        const piece=source.clone('card sheet',card,true);
        piece.isVisible=true;
        piece.isPickable=false;
        piece.receiveShadows=true;
        piece.material=source.name.includes('card-front')?front:source.name.includes('card-back')?back:cardEdge;
      }
      if (animate) landed(card,pos,[4.8,.24,-1.6],310 + index * 55);
      else landed(card,pos);
      return {nodes:[card]};
    });
  }
  function label(seen,key,pos,text,emphasis=false) {
    setItem(seen,key,JSON.stringify([text,pos,emphasis]),()=>{
      const node = flat(1.73,.44);
      const print = graphic((ctx,w,h) => {
        ctx.fillStyle = emphasis ? '#5b492b' : '#142b25';
        ctx.fillRect(0,0,w,h);
        ctx.strokeStyle = emphasis ? '#ecd18e' : '#7a8f71';
        ctx.lineWidth = 4;
        ctx.strokeRect(2,2,w-4,h-4);
        ctx.fillStyle = '#fff2d3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 32px sans-serif';
        ctx.fillText(text,w/2,h/2,w-20);
      },360,90);
      node.material = print.pigment;
      shadows.addShadowCaster(node);
      node.position.copyFromFloats(...pos);
      return {nodes:[node],print};
    });
  }
  function stack(seen,key,amount,blind,pos,owner,caption,animate=false) {
    const values = chipBreakdown(amount,blind);
    if (!values.length) return;
    const info = {key,amount,values,owner,caption,pos};
    pickup.set(key,info);
    setItem(seen,key,JSON.stringify([amount,blind,pos]),()=>{
      const nodes = [];
      values.forEach(({count,kind,value},index)=>{
        const height = Math.min(low?2:4,1 + Math.floor(Math.log10(count)));
        for (let level=0;level<height;level++) {
          const chip=placeChip(kind,value,key);
          const end=[pos[0]+index*.35,pos[1]+level*.051,pos[2]];
          if (animate) landed(chip,end,[pos[0] - .7,.7,pos[2]+.6],390 + level*35);
          else landed(chip,end);
          nodes.push(chip);
        }
      });
      return {nodes};
    });
  }
  function seatPos(i,view) {
    const seated = view.seats.flatMap((seat,index)=>seat?[index]:[]);
    const own = Math.max(0,seated.indexOf(view.mySeat));
    const angle = Math.PI/2 + (seated.indexOf(i) - own) * Math.PI * 2 / Math.max(1,seated.length);
    return [5.6 * Math.cos(angle),3.24 * Math.sin(angle)];
  }
  let pulse = [];
  function chipsFly(from,to,stamp) {
    const tokens=Array.from({length:3},()=>placeChip(1,20*(viewBefore?.blind||1)));
    pulse.push({tokens,from,to,start:performance.now(),stamp,frames:null});
    physics('chips',[1,2,3]).then(reply => {
      const flight = pulse.find(f => f.stamp === stamp);
      if (flight && reply?.transforms instanceof Float32Array) flight.frames = reply;
    });
  }

  function addFrameCorners(x,y,z,halfWidth,halfDepth) {
    for (const dx of [-halfWidth,halfWidth]) for (const dz of [-halfDepth,halfDepth]) {
      framedCards.push([x+dx,y,z+dz]);
    }
  }

  function containCards() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const {camera}=rig;
    const {alpha,beta,target,fov}=camera;
    const cx=Math.cos(alpha),sx=Math.sin(alpha),cb=Math.cos(beta),sb=Math.sin(beta);
    const vertical=Math.tan(fov/2)*.88;
    const horizontal=vertical*canvas.clientWidth/canvas.clientHeight;
    let minRadius=2.7;
    for(const [px,py,pz] of framedCards){
      const x=px-target.x,y=py-target.y,z=pz-target.z;
      const forward=cx*sb*x+cb*y+sx*sb*z;
      const across=sx*x-cx*z;
      const up=-cx*cb*x+sb*y-sx*cb*z;
      minRadius=Math.max(minRadius,forward+Math.max(Math.abs(across)/horizontal,Math.abs(up)/vertical)+.06);
    }
    camera.lowerRadiusLimit=Math.min(minRadius,camera.upperRadiusLimit);
    camera.radius=Math.max(camera.radius,camera.lowerRadiusLimit);
  }

  return {
    update({view,preference,text}) {
      const signature = JSON.stringify({view,preference,text});
      if (signature === scenery) return false;
      scenery = signature;
      const seen = new Set();
      pickup.clear();
      currentSeat = view.mySeat === null ? null : seatPos(view.mySeat,view);
      const sameRoom = viewBefore?.room === view.room;
      const animate = sameRoom && !view.paused && !document.hidden;
      if (view.paused || !sameRoom) {
        for (const [node,move] of moving) node.position.copyFromFloats(...move.end);
        moving.clear();
        for (const f of pulse) f.tokens.forEach(disposeNode);
        pulse = [];
      }
      scene.environmentIntensity=preference.theme==='night'?.34:.46;
      framedCards.length=0;
      view.board.forEach((face,i)=>{
        if (!face) return;
        const center=(2-i)*1.23;
        addFrameCorners(center,.035,.04,.46*preference.size,.63*preference.size);
        card(seen,'board-'+i,face,[center,.035,.04],preference,
          animate && (viewBefore?.hand !== view.hand || !viewBefore.board[i]),i);
      });
      for (const [i,seat] of view.seats.entries()) {
        if (!seat) continue;
        const [x,z] = seatPos(i,view);
        const inward = [x*.70,z*.63];
        label(seen,'seat-'+i,[x,.035,z],seat.name,i === view.turn);
        if (i === view.button) label(seen,'dealer',[x*.78,.045,z*.78],'D',true);
        if (i === view.mySeat && preference.seatCards && seat.cards.some(Boolean)) {
          addFrameCorners(inward[0],.045,inward[1],.26+.30*preference.size,.41*preference.size);
        }
        if (i !== view.mySeat || preference.seatCards) {
          seat.cards.forEach((face,k)=>card(seen,'seat-card-'+i+'-'+k,face,[inward[0]+(k-.5)*.52,.045,inward[1]],
            {...preference,size:.64 * preference.size},animate && (viewBefore.hand !== view.hand || !viewBefore.seats[i]?.cards.length),k));
        }
        stack(seen,'stack-' + i,seat.stack,view.blind,[x*.79-.12,.015,z*.88],seat.name,text.stack);
        stack(seen,'bet-' + i,seat.bet,view.blind,[x*.51,.015,z*.46],seat.name,text.bet,animate);
        if (animate && viewBefore.hand === view.hand) {
          if (seat.bet > (viewBefore.seats[i]?.bet ?? 0)) chipsFly([x*.78,.16,z*.77],[x*.50,.12,z*.46],++counter);
          else if (view.street !== viewBefore.street && viewBefore.seats[i]?.bet > 0) chipsFly([x*.51,.16,z*.46],[0,.1,-.88],++counter);
          if (view.done && !viewBefore.done && view.winners.includes(i)) chipsFly([0,.2,-.90],[x*.75,.12,z*.82],++counter);
        }
      }
      view.pots.forEach((amount,i)=>{
        const title = i ? text.side + ' ' + i : text.main;
        const pos = [((i%4)-Math.min(3,view.pots.length-1)/2)*1.44,.02,-1.34-Math.floor(i/4)*.62];
        stack(seen,'pot-' + i,amount,view.blind,pos,'',title);
        label(seen,'pot-label-'+i,[pos[0],.02,pos[2]-.28],title,true);
      });
      for (const [key,entry] of entries) if (!seen.has(key)) { clearEntry(entry); entries.delete(key); }
      releaseUnusedEditions();
      viewBefore = view;
    },
    action(name) {
      if (name === 'home') rig.go(normal);
      if (name === 'board') rig.go({...normal,beta:.49,radius:7.4,target:[0,.13,.05]});
      if (name === 'seat' && currentSeat) rig.go({...normal,beta:.87,radius:6.3,target:[currentSeat[0]*.40,.17,currentSeat[1]*.58]});
      if (name === 'pot') rig.go({...normal,beta:.64,radius:6.4,target:[0,.12,-1]});
      if (pickup.has(name)) {
        inspector = pickup.get(name);
        const offset=framedCards.length?.62:1;
        rig.go({...normal,beta:.62,radius:3.9,target:[inspector.pos[0]*offset,.07,inspector.pos[2]*offset]});
      }
    },
    frame(now) {
      const flying=rig.tick(now) || moving.size>0 || pulse.length>0;
      containCards();
      for (const [node,move] of moving) {
        const p = Math.min(1,(now - move.start) / move.duration);
        const t = p * p * (3 - 2 * p);
        const v = move.end.map((value,i)=>move.from[i] + (value-move.from[i])*t + (i===1?Math.sin(Math.PI*t)*.45:0));
        node.position.copyFromFloats(...v);
        if (p === 1) moving.delete(node);
      }
      const previousFlights=pulse.length;
      pulse = pulse.filter(({tokens,from,to,start,frames})=>{
        const p = Math.min(1,(now-start)/560);
        if (p === 1) { tokens.forEach(disposeNode); return false; }
        tokens.forEach((chip,i)=>{
          const offset = frames ? (Math.min(frames.steps-1,Math.floor(p * frames.steps)) * tokens.length + i) * 7 : -1;
          const height = offset >= 0 ? frames.transforms[offset+1] * .33 : Math.sin(Math.PI*p) * .47;
          chip.position.set(from[0]+(to[0]-from[0])*p+i*.12,.105+height,from[2]+(to[2]-from[2])*p);
          chip.rotationQuaternion = offset >= 0 ? B.Quaternion.FromArray(frames.transforms,offset+3) : null;
        });
        return true;
      });
      if(pulse.length!==previousFlights) releaseUnusedEditions();
      return flying;
    },
  };
}

export function pokerView({active,onStatus,onPick}) {
  return createTableView({game:'poker',active,onStatus,onPick,sceneFactory:pokerScene});
}

export function frameForPoker(state, prefs, text) {
  return {
    view:pokerPresentation(state),
    preference:{size:prefs.cardSize==='xl'?1.12:prefs.cardSize==='large'?1.05:1, four:!!prefs.fourColor, theme:prefs.theme, seatCards:!!prefs.seatCards},
    text,
  };
}

export { chipBreakdown as pokerChips };
