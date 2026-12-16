import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import * as E from '../../../packages/ekza-engine/dist/index.js';

export const out='out/phase34-1';
export const assets='public/assets/ekza-seamless-v2';
export const threeRoot=process.env.EKZA_THREE_ROOT??path.resolve('../threejs-voxel-poc/node_modules/three');
process.env.EKZA_THREE_ROOT=threeRoot;
export const T=await import(pathToFileURL(path.join(threeRoot,'build/three.module.js')));
export const {GLTFLoader}=await import(pathToFileURL(path.join(threeRoot,'examples/jsm/loaders/GLTFLoader.js')));
globalThis.self??=globalThis;
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(assets,{recursive:true});
const deg=Math.PI/180;
export const rigs=[E.createYuuVoxelRig(),E.createKairyuVoxelRig()].map(r=>({...r,visual:{...r.visual,skinPath:r.visual.skinPath.replace('out/threejs-voxel-poc/','')}}));
const poses=[];
const add=(joint,title,angles)=>poses.push({joint,title,angles});
for(const angle of [0,30,60,90,120]){
  add('Forearm_R','Elbow '+angle,{Forearm_R:[-angle]});
  add('Calf_R','Knee '+angle,{Calf_R:[angle]});
}
for(const sign of [-1,1]){
  for(const [i,axis] of ['pitch','yaw','roll'].entries()){
    const v=[0,0,0];v[i]=sign*(i===1?55:28);
    add('Hand_R','Wrist '+axis+' '+v[i],{UpperArm_R:[-65,0,-16],Hand_R:v});
  }
  add('Foot_R','Ankle pitch '+sign*28,{Foot_R:[sign*28]});
  add('Foot_R','Ankle roll '+sign*22,{Foot_R:[0,0,sign*22]});
  add('Spine','Torso bend '+sign*40,{Spine:[sign*24],Chest:[sign*16]});
  add('Chest','Torso twist '+sign*60,{Spine:[0,sign*30],Chest:[0,sign*30]});
}
add('UpperArm_R','Shoulder lift 130',{UpperArm_R:[0,0,-130]});
add('UpperArm_R','Shoulder rotate 70',{UpperArm_R:[-95,70,-15]});
add('Hips','Compound',{Spine:[18,20],Chest:[-8,18],UpperArm_R:[-52,0,-25],Forearm_R:[-95],Hand_R:[12,18,-10],Thigh_R:[-58],Calf_R:[103],Foot_R:[-28],Thigh_L:[-26],Calf_L:[42],Foot_L:[-16]});
add('Hips','Mirrored chain',{UpperArm_L:[-42,0,25],Forearm_L:[-112],Hand_L:[-20,-25,15],Thigh_L:[-62],Calf_L:[112],Foot_L:[-25,0,8]});
export const stress=poses;
export function pose(rig,angles,root=[0,0,0]){
  const p=new E.PoseBuffer(rig);
  for(const [name,[x=0,y=0,z=0]] of Object.entries(angles))
    p.setLocalQuat(p.indexOf(name),E.quatFromEuler(x*deg,y*deg,z*deg,'ZYX'));
  p.setLocalPos(0,root);
  p.evaluateFK(true);
  return p;
}
export async function bake(rig,poses,times,file){
  const frames=poses.map(source=>({pose:rig.visual.seamless?E.retargetSeamless(source,rig):source}));
  const result=await E.exportCompiledCharacterToGlb({track:{id:rig.metadata.id,rig,frames},times,outPath:file,workspaceRoot:process.cwd()});
  assert(result.ok&&result.skinMatchesLocked&&result.weaponAttachedToWeaponR,JSON.stringify(result));
  return result;
}
export async function loadCPU(file){
  // Node has no ImageBitmap. Decode geometry and animation only, checking
  // the embedded PNG separately. Browser renders the complete, unmodified GLB.
  const buf=fs.readFileSync(file),end=20+buf.readUInt32LE(12);
  const json=JSON.parse(buf.subarray(20,end));
  const bin=buf.subarray(end+8);
  delete json.images;delete json.textures;
  for(const mat of json.materials??[])delete mat.pbrMetallicRoughness?.baseColorTexture;
  json.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64');
  globalThis.ProgressEvent??=class{};
  return new GLTFLoader().parseAsync(JSON.stringify(json),'');
}
export function player(gltf){
  const mixer=new T.AnimationMixer(gltf.scene);
  const action=mixer.clipAction(gltf.animations[0]);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
  return time=>{action.reset().play();mixer.setTime(time);gltf.scene.updateMatrixWorld(true);};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const summary=[];
  for(const original of rigs){
    const series=stress.map(test=>pose(original,test.angles));
    for(const style of ['rigid','sharp','bevel','smooth']){
      const rig=style==='rigid'?original:E.seamlessRig(original,style);
      const file=style==='bevel'?assets+'/'+rig.metadata.id+'.glb':out+'/'+rig.metadata.id+'-'+style+'.glb';
      summary.push(await bake(rig,series,series.map((_,i)=>i),file));
    }
  }
  fs.writeFileSync(out+'/export.json',JSON.stringify(summary,null,2));
  console.log('Round trips',summary.map(r=>[r.path,r.boneCount,r.ok]));
}
