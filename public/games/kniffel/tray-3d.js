import { cameraRig, createTableView } from '/games/three-d/table.js';
import { DIE_FACES, rollChanged } from '/games/three-d/model.js';

function surface(B,scene,name,color,roughness,metallic=0) {
  const material=new B.PBRMaterial(name,scene);
  material.albedoColor=B.Color3.FromHexString(color).toLinearSpace();
  material.roughness=roughness;
  material.metallic=metallic;
  return material;
}

async function diceScene({B,scene,canvas,physics,modelAsset,thumbnail,environment,profile,low,fail}) {
  const [tray,die,cloth,grain,roughness,reflections]=await Promise.all([
    modelAsset('kniffel-studio-tray'),modelAsset('kniffel-resin-die'),
    thumbnail('cloth-felt-color',{scale:6}),
    profile.detail?thumbnail('cloth-felt-normal',{scale:6,gamma:false}):null,
    profile.detail?thumbnail('cloth-felt-arm',{scale:6,gamma:false}):null,
    profile.environment?environment('studio-room-reflections'):null,
  ]);
  scene.clearColor=new B.Color4(.042,.064,.055,1);
  scene.environmentTexture=reflections;
  scene.environmentIntensity=.42;
  const fill=new B.HemisphericLight('cool room fill',new B.Vector3(.3,1,.43),scene);
  fill.diffuse=B.Color3.FromHexString('#d3e4f6');
  fill.intensity=.74;
  const key=new B.DirectionalLight('warm window light',new B.Vector3(-.65,-1,.43),scene);
  key.position.set(4,7,-5);
  key.diffuse=B.Color3.FromHexString('#ffdfb3');
  key.intensity=1.73;
  const shadows=new B.ShadowGenerator(profile.shadows,key);
  shadows.usePercentageCloserFiltering=!low;
  shadows.bias=.0008;
  shadows.normalBias=.033;
  tray.addAllToScene();
  const furniture=new B.TransformNode('walnut tray model',scene);
  furniture.scaling.set(21.836,5.4,16.475);
  for(const root of tray.rootNodes)root.parent=furniture;
  for(const mesh of tray.meshes){mesh.isPickable=false;mesh.receiveShadows=true;}
  const felt=surface(B,scene,'wool playing surface','#ffffff',.96);
  felt.albedoTexture=cloth;
  felt.bumpTexture=grain;
  if(grain)grain.level=.24;
  felt.metallicTexture=roughness;
  felt.useRoughnessFromMetallicTextureGreen=true;
  felt.useRoughnessFromMetallicTextureAlpha=false;
  const pad=felt.clone('soft holding shelf');
  pad.albedoColor=B.Color3.FromHexString('#a1ac92');
  const brass=surface(B,scene,'brushed brass','#c5a072',.50,.46);
  function box(name,width,height,depth,position,material) {
    const mesh=B.CreateBox(name,{width,height,depth},scene);
    mesh.position.copyFromFloats(...position);
    mesh.material=material;
    mesh.isPickable=false;
    mesh.receiveShadows=true;
  }
  box('wool lining',9.08,.042,4.52,[0,-.014,0],felt);
  box('holding shelf',8.90,.052,1.48,[0,.018,-1.38],pad);
  box('shelf edge',8.96,.077,.069,[0,.037,-.555],brass);
  const dieMesh=die.meshes.find(mesh=>mesh.getTotalVertices()>0);
  const printed=dieMesh.material;
  printed.roughness=.48;
  printed.metallic=0;
  if(!profile.detail)printed.bumpTexture=null;
  const blank=surface(B,scene,'unrolled ivory','#e9dab8',.48);
  const dice=Array.from({length:5},(_,i)=>{
    const shell=new B.Mesh('ivory die',scene);
    shell.isPickable=false;
    const copy=die.instantiateModelsToScene(name=>name+' '+i,false,{doNotInstantiate:true});
    for(const root of copy.rootNodes)root.parent=shell;
    const mesh=shell.getChildMeshes().find(part=>part.getTotalVertices()>0);
    mesh.metadata={pick:i+1};
    mesh.isPickable=true;
    shadows.addShadowCaster(mesh,false);
    return {shell,showFaces(value){mesh.material=value?printed:blank;}};
  });
  const up=new Map(DIE_FACES.map(face=>[face.value,B.Quaternion.RotationAxis(new B.Vector3(...face.axis),face.angle)]));
  const defaults={alpha:Math.PI/2,beta:.73,radius:low ? 10.2 : 8.25,target:[0,0,-.2]};
  const rig=cameraRig(B,scene,canvas,defaults,{min:6,max:16,x:3,z:1.4});
  let model, generation=0, animation=null, pending=false;
  function rest(index,held,value) {
    return {
      position:new B.Vector3((2-index)*1.51,held ? .48 : .41,held ? -1.43 : .72),
      rotation:(up.get(value)||B.Quaternion.Identity()).clone(),
    };
  }
  function applyRest(next,retain=new Set()) {
    dice.forEach(({shell,showFaces},i)=>{
      if(retain.has(i))return;
      const pose=rest(i,next.held[i],next.values[i]);
      shell.position.copyFrom(pose.position);
      shell.rotationQuaternion=pose.rotation;
      showFaces(next.values[i]>0);
    });
  }
  return {
    update(next) {
      const same=!!model && model.room===next.room && model.round===next.round &&
        model.turn===next.turn && model.rolls===next.rolls;
      if(same && !next.paused) {
        model=next;
        if(!animation&&!pending)applyRest(next);
        return;
      }
      const animate=rollChanged(model,next)&&!next.paused&&!document.hidden;
      model=next;
      const stamp=++generation;
      animation=null;pending=false;
      const indices=animate?next.held.flatMap((held,i)=>held?[]:[i]):[];
      if(!indices.length){applyRest(next);return;}
      applyRest(next,new Set(indices));
      pending=true;
      physics('dice',indices).then(reply=>{
        if(stamp!==generation)return;
        pending=false;
        if(!reply?.transforms||reply.transforms.length!==reply.steps*indices.length*7){fail(reply?.error || 'physics-output');return;}
        for(const i of indices)dice[i].showFaces(true);
        animation={reply,indices,start:null,stamp};
      });
    },
    frame(now) {
      const moving=rig.tick(now);
      if(!animation)return moving;
      animation.start ??= now;
      const {reply,indices,start,stamp}=animation;
      if(stamp!==generation){animation=null;return;}
      const elapsed=now-start;
      const flightTime=780;
      const blend=Math.max(0,Math.min(1,(elapsed-flightTime)/210));
      const sample=Math.min(reply.steps-1,Math.floor(Math.min(1,elapsed/flightTime)*reply.steps));
      for(const [j,index] of indices.entries()){
        const offset=(sample*indices.length+j)*7;
        const pose=rest(index,model.held[index],model.values[index]);
        const simulated=B.Vector3.FromArray(reply.transforms,offset);
        simulated.x=-simulated.x;
        const orientation=B.Quaternion.FromArray(reply.transforms,offset+3);
        orientation.y=-orientation.y;
        orientation.z=-orientation.z;
        const {shell}=dice[index];
        shell.position.copyFrom(B.Vector3.Lerp(simulated,pose.position,blend));
        shell.rotationQuaternion=B.Quaternion.Slerp(orientation,pose.rotation,blend);
      }
      if(blend===1){animation=null;applyRest(model);}
      return true;
    },
    action(name) {
      if(name==='near')rig.go({...defaults,beta:.57,radius:7.1});
      if(name==='home')rig.go(defaults);
    },
    dispose(){generation++;animation=null;},
  };
}

export const kniffelView=({active,onPick,onStatus})=>createTableView({game:'kniffel',active,onPick,onStatus,sceneFactory:diceScene,composite:true});
