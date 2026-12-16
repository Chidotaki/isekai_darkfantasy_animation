import fs from 'node:fs';
import * as E from '../../../packages/ekza-engine/dist/index.js';
import {T,rigs,stress,pose,loadCPU,player,bake} from '../seamless/fixtures.mjs';
export {T,E,rigs,pose,loadCPU,player,bake};
export const out='out/phase34-2',assets='public/assets/ekza-phase34-2';
for(const d of [assets,out,...['data','work','films','sheets'].map(n=>out+'/'+n)])fs.mkdirSync(d,{recursive:true});
export const write=(name,data)=>fs.writeFileSync(out+'/data/'+name+'.json',JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(8):v));
export const read=name=>JSON.parse(fs.readFileSync(out+'/data/'+name+'.json'));
export const cases=stress.concat([
 {joint:'Forearm_R',title:'Elbow 135 probe',angles:{Forearm_R:[-135]}},
 {joint:'Calf_R',title:'Knee 143 probe',angles:{Calf_R:[143]}},
 {joint:'Hand_R',title:'Compound wrist',angles:{UpperArm_R:[-24,-15,-19],Forearm_R:[-66],Hand_R:[19,-33,12]}},
 {joint:'Foot_R',title:'Compound ankle',angles:{Foot_R:[23,10,-17]}},
 {joint:'UpperArm_R',title:'Cross body',angles:{UpperArm_R:[-77,50,-4],Forearm_R:[-28],Chest:[15,26]}}
]);
export const file=(rig,style)=> (style==='studio'?assets:out+'/work')+'/'+rig.metadata.id+(style==='studio'?'':'-'+style)+'.glb';
export const v=a=>new T.Vector3(...a),q=a=>new T.Quaternion(...a).normalize();
export const deg=Math.PI/180;
export function bind(root,id){
 const body=root.getObjectByName(id+'_Body'),g=body.geometry;
 const vertices=Array.from({length:g.attributes.position.count},(_,i)=>i);
 const world=i=>body.getVertexPosition(i,new T.Vector3()).applyMatrix4(body.matrixWorld);
 const feet=['R','L'].map(side=>vertices.filter(i=>{
   const a=g.attributes;
   if(Math.abs(a.position.getY(i))>1e-6)return false;
   for(let k=0;k<4;k++)if(a.skinWeight.getComponent(i,k)>.99&&body.skeleton.bones[a.skinIndex.getComponent(i,k)].name===(root.getObjectByName('Hips').userData.bendProfile?'Foot_':'Calf_')+side)return true;
   return false;
 }));
 function soles(){
   return feet.map(ids=>{
     const points=ids.map(world);
     if(!points.length)throw Error('No sole vertices '+id);
     const center=points.reduce((c,p)=>c.add(p),new T.Vector3()).divideScalar(points.length);
     return {center:center.toArray(),floor:Math.min(...points.map(p=>p.y))};
   });
 }
 return {body,g,vertices,world,soles};
}
export function live(root,p){
 for(const b of p.rig.bones){
  const o=root.getObjectByName(b.name);
  o.position.fromArray(p.getLocalPos(b.index));
  o.quaternion.fromArray(p.getLocalQuat(b.index)).normalize();
 }
 if(p.rig.visual.seamless)E.syncSeamlessGLB(T,root);
 else root.updateMatrixWorld(true);
}
