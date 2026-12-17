import fs from 'node:fs';
import assert from 'node:assert/strict';
import {T,E,q,v,deg,loadCPU,bind,live,bake,player} from '../phase34-2/common.mjs';
import {rig as standard,mapped,validate} from '../phase34-3/mapping.mjs';
const original=process.env.EKZA_BASE_SESSION??'restricted-ql2vluy8';
assert(/^restricted-[a-z0-9_-]{8}$/.test(original));
export const old='out/phase34-3/private/'+original+'/';
const session=process.argv[2];
assert(/^restricted-[a-z0-9_-]{8}$/.test(session));
const next='out/phase34-3/private/'+session+'/';
export const correction=process.argv.includes('--correct');
export const raw=process.argv.includes('--first'), dir='out/phase34-4/'+(correction?'corrected':raw?'first':'review')+'/';
fs.mkdirSync(dir,{recursive:true});
export const ids={M03:29,M04:20,M14:44,M11:60,M16:60,M17:75,M18:55,M19:47};
export const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
export const save=(file,x)=>fs.writeFileSync(dir+file+'.json',JSON.stringify(x,null,2));
export const pathOf=id=>Object.keys(ids).slice(0,3).includes(id)?old:next;
export const max=a=>Math.max(...a),min=a=>Math.min(...a);
const grasp=E.buildWeaponGripContract(standard,standard.weapons[0]).palmInHand;
const palmY=(grasp.min[1]+grasp.max[1])/2;
export const rig=raw?standard:{...standard,bones:standard.bones.map(b=>b.name==='Weapon_R'?
 {...b,restLocal:{...b.restLocal,t:[0,palmY,0]}}:b.name.startsWith('Foot_')?
 {...b,restLocal:{...b.restLocal,t:[0,b.restLocal.t[1]-.052,0]}}:b)};
const fit=dir+'calibration.glb';
if(!raw&&!fs.existsSync(fit)){
 const rest=new E.PoseBuffer(rig);rest.evaluateFK(true);
 await bake(rig,[rest,rest],[0,1],fit);
}
export const asset=await loadCPU(raw?old+'M03.glb':fit);
const {soles,world,vertices,body,g}=bind(asset.scene,rig.metadata.id);
const leg=['R','L'].map(side=>vertices.filter(i=>{
 const n=body.skeleton.bones[g.attributes.skinIndex.getX(i)].name;
 return n.endsWith('_'+side)&&/Thigh|Calf|Foot/.test(n)||n.startsWith('Bend_Calf_'+side+'_');
}));
export function surface(p,full=false){
 p.evaluateFK(true);live(asset.scene,p);
 const feet=soles();
 const bottom=full?min(vertices.map(i=>world(i).y)):min(feet.map(f=>f.floor));
 return {feet,bottom,legs:full?leg.map(vs=>min(vs.map(i=>world(i).y))):null};
}
export function shift(p,y,z=0){
 const a=p.getLocalPos(0);p.setLocalPos(0,[a[0],a[1]+y,a[2]+z]);p.evaluateFK(true);
}
export function loadSource(id){
 const path=pathOf(id),inv=read(path+'inventory.json');
 assert(inv.sha256==='8aeee72c8ad67f69ef5dd9b02f6fd52608367dfb71225eee3720d403ac5fe8f6'&&
  inv.background&&!inv.online&&!inv.autoexec&&!inv.autoexecFail&&inv.fps===30);
 const data=read(path+id+'.json'),buf=fs.readFileSync(path+id+'.bin');
 validate(data,buf,ids[id],id==='M14');
 const n=data.topology.map(x=>x[0]),stride=n.reduce((a,b)=>a+b);
 const xyz=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
 function mesh(i,k){
  const start=3*(stride*i+n.slice(0,k).reduce((a,b)=>a+b,0));
  return xyz.subarray(start,start+n[k]*3);
 }
 const m=mapped(data.rows,id==='M14');
 if(!raw)m.poses=m.poses.map(p=>E.retargetSeamless(p,rig));
 return {...data,mesh,...m};
}
export const clips=Object.fromEntries(Object.keys(ids).map(id=>[id,loadSource(id)]));
// Identify the actual bottom face using the upright reference mesh in the same topology.
const ref=clips.M14;
const face=[4,5].map(k=>Array.from(ref.mesh(0,k).keys()).filter(i=>i%3===1&&ref.mesh(0,k)[i]<.003));
assert(face.every(f=>f.length===25));
export function heights(id,i){
 const d=clips[id];
 return face.map((f,k)=>{
  if(i===0){
   // Blender can flip a quad's diagonal as the leg bends.
   const quads=([n,a])=>Array.from({length:a.length/6},(_,j)=>[...new Set(a.slice(j*6,j*6+6))].sort());
   assert.deepEqual(quads(d.topology[k+4]),quads(ref.topology[k+4]));
  }
  const a=d.mesh(i,k+4);return min(f.map(j=>a[j]));
 });
}
export const grip=ref.poses[0].getLocalQuat(9);
export async function writeClip(name,poses,model=rig){
 const times=poses.map((_,i)=>i/60),file=dir+name+'.glb';
 const armed=name==='M14'||name==='Yuu';
 const result=await E.exportCompiledCharacterToGlb({track:{id:model.metadata.id,rig:model,frames:poses.map(pose=>({pose}))},
  times,outPath:file,workspaceRoot:process.cwd(),includeWeapon:armed});
 assert(result.ok&&result.skinMatchesLocked&&result.weaponAttachedToWeaponR===armed);
 const gl=await loadCPU(file),seek=player(gl);
 let error=0,angle=0,drift=0;
 const get=n=>gl.scene.getObjectByName(n),sword=get('sword_handle')?.parent;
 if(armed)assert(sword.parent===get('Weapon_R')&&sword.parent.parent===get('Hand_R'));
 const offset=v(model.bones[9].restLocal.t);
 for(const [i,p] of poses.entries()){
  seek(times[i]);
  for(const b of model.bones){
   const node=get(b.name);
   error=Math.max(error,node.getWorldPosition(new T.Vector3()).distanceTo(v(p.getWorldPos(b.name))));
   angle=Math.max(angle,node.quaternion.clone().normalize().angleTo(q(p.getLocalQuat(b.index)))/deg);
  }
  if(armed)drift=Math.max(drift,sword.getWorldPosition(new T.Vector3()).distanceTo(get('Hand_R').localToWorld(offset.clone())));
 }
 assert(error<.0001&&angle<.001&&drift<.00001);
 return {error,angle,drift};
}
