// Only numeric data from the restricted worker crosses the interchange boundary.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {E,T,rigs,pose,bind,live,loadCPU,bake,player,v,q,deg} from '../phase34-2/common.mjs';

const session=process.argv[2], base='out/phase34-3/private/';
assert(/^restricted-[a-z0-9_-]{8}$/.test(session));
const dir=base+session+'/';
const read=name=>JSON.parse(fs.readFileSync(dir+name+'.json','utf8'));
const save=(name,value)=>fs.writeFileSync(dir+name+'.json',JSON.stringify(value,null,2));
const info=read('inventory');
assert(info.sha256==='8aeee72c8ad67f69ef5dd9b02f6fd52608367dfb71225eee3720d403ac5fe8f6' &&
 info.background && !info.online && !info.autoexec && !info.autoexecFail && info.fps===30);
const rig=E.seamlessRig(rigs[0],'studio');
const mapping={Root:'Root',Hips:'Hip',Chest:'Torso',Head:'Head'};
for(const side of 'RL')for(const [t,b] of Object.entries({Thigh:'Top Leg',Calf:'Bottom Leg',Foot:'Fancy Feet',UpperArm:'Top Arm',Forearm:'Bottom Arm',Hand:'Hand'}))
 mapping[t+'_'+side]=b+'.'+side;
const max=a=>Math.max(...a),rms=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);
const within=(a,n,limit=5)=>assert(Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<limit));
const checkQ=a=>{within(a,4);assert(Math.abs(Math.hypot(...a)-1)<.00001);};
function validate({rows,topology,scale},bin,end,prop){
 assert(rows.length===end*2+1&&scale>0&&scale<2&&topology.length===(prop?8:7));
 let count=0;
 for(const [n,indices] of topology){
  assert(Number.isInteger(n)&&n>0&&n<10000&&indices.length%3===0&&indices.length<100000);
  assert(indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
  count+=n;
 }
 assert(bin.length===rows.length*count*12);
 assert(new Float32Array(bin.buffer,bin.byteOffset,bin.length/4).every(x=>Number.isFinite(x)&&Math.abs(x)<5));
 for(const [i,r] of rows.entries()){
  assert(r.frame===i/2);within(r.floor,2);
  for(const name of [...Object.values(mapping),'Pelvis']){
   const [head,orientation,tail]=r.joints[name];within(head,3);checkQ(orientation);within(tail,3);
  }
  if(prop){within(r.prop[0],3);checkQ(r.prop[1]);}
 }
}
const reference=await loadCPU('out/phase34-2/work/L1-studio.glb');
const {soles}=bind(reference.scene,rig.metadata.id);
const result={};
for(const [id,end] of Object.entries({M03:29,M04:20,M14:44})){
 const data=read(id),{rows}=data,prop=id==='M14';
 validate(data,fs.readFileSync(dir+id+'.bin'),end,prop);
 // The source prop is long in local +Z, with a symmetric guard across X.
 // The Ekza mesh's guard is across Y. Choose +X for the ambiguous positive side.
 const basis=new T.Quaternion().setFromAxisAngle(v([0,0,1]),-Math.PI/2);
 const sourceProp=r=>q(r.prop[1]).multiply(basis);
 const socket=prop?q(rows[0].joints['Hand.R'][1]).invert().multiply(sourceProp(rows[0])):new T.Quaternion();
 const poses=[],times=[],diag=[];
 for(const [i,r] of rows.entries()){
  const p=pose(rig,{}),j=r.joints,world=[];
  const src=n=>q(j[n][1]);
  for(const b of rig.bones){
   const parent=world[b.parentIndex]??new T.Quaternion();
   let rot=mapping[b.name]?src(mapping[b.name]):parent.clone();
   // Middle of the lower/upper trunk transition on the shorter Ekza spine.
   if(b.name==='Spine')rot=src('Pelvis').slerp(src('Torso'),.5);
   if(b.name==='Weapon_R')rot=parent.clone().multiply(socket);
   world.push(rot);
   const local=parent.clone().invert().multiply(rot).normalize();
   const sign=i&&local.dot(q(poses[i-1].getLocalQuat(b.index)))<0?-1:1;
   p.setLocalQuat(b.index,local.toArray().map(x=>x*sign));
  }
  const root=v(j.Root[0]);
  p.setLocalPos(0,root.toArray());
  p.setLocalPos(1,v(j.Pelvis[0]).sub(root).applyQuaternion(world[0].clone().invert()).toArray());
  p.evaluateFK(true);live(reference.scene,p);
  const floor=soles().map(s=>s.floor);
  // Preserve source flight. Only correct the rigid vertical offset caused by
  // different ankle pivots, stopping at the ground for negative source minima.
  const lift=Math.max(0,Math.min(...r.floor))-Math.min(...floor);
  root.y+=lift;p.setLocalPos(0,root.toArray());p.evaluateFK(true);
  diag.push({frame:r.frame,sourceFloor:r.floor,rawFloor:floor,lift});
  poses.push(p);times.push(i/60);
 }
 const file=dir+id+'.glb';
 await bake(rig,poses,times,file);
 const gl=await loadCPU(file),seek=player(gl),scene=gl.scene;
 const node=n=>scene.getObjectByName(n),pos=n=>node(n).getWorldPosition(new T.Vector3()),
       rot=n=>node(n).getWorldQuaternion(new T.Quaternion()).normalize();
 const mesh=node('sword_handle').parent;
 assert(mesh.parent===node('Weapon_R')&&mesh.parent.parent===node('Hand_R'));
 const {soles:playSoles,vertices,world}=bind(scene,rig.metadata.id);
 const startPose={},lastPose={};
 for(const [i,r] of rows.entries()){
  seek(times[i]);
  const d=diag[i],j=r.joints;
  d.fkError=max(rig.bones.map(b=>pos(b.name).distanceTo(v(poses[i].getWorldPos(b.name)))));
  d.angularError=max(Object.entries(mapping).map(([t,s])=>rot(t).angleTo(q(j[s][1]))/deg));
  d.landmarks={};
  for(const [t,s] of Object.entries(mapping)){
   if(t==='Root'||t==='Hips'||t==='Chest')continue;
   // Compare homologous points, compensating for target distal pivot depth.
   const expected=v(j[s][0]);
   if(/^(Hand|Foot)/.test(t))expected.add(v([0,.078,0]).applyQuaternion(q(j[(t.startsWith('Hand')?'Bottom Arm.':'Bottom Leg.')+t.at(-1)][1])));
   d.landmarks[t]=pos(t).distanceTo(expected);
  }
  d.floor=playSoles().map(f=>f.floor);
  d.footError=max(d.floor.map((x,k)=>Math.abs(x-r.floor[k])));
  d.minY=Math.min(...vertices.map(k=>world(k).y));
  assert(Number.isFinite(d.minY));
  if(i===0||i===rows.length-1)for(const b of rig.bones)(i?lastPose:startPose)[b.name]=rot(b.name);
  if(prop){
   const actual=mesh.getWorldQuaternion(new T.Quaternion()).normalize();
   d.propDegrees=actual.angleTo(sourceProp(r))/deg;
   d.gripError=mesh.getWorldPosition(new T.Vector3()).distanceTo(node('Hand_R').localToWorld(v([0,-.0364,0])));
   d.wrist=rot('Forearm_R').angleTo(rot('Hand_R'))/deg;
   d.forearmError=rot('Forearm_R').angleTo(q(j['Bottom Arm.R'][1]))/deg;
   d.intersections=E.inspectSkinnedSurface(T,scene).intersections;
   const grip=mesh.getWorldPosition(new T.Vector3());
   const ref=v(r.prop[0]),axis=v([0,0,1]).applyQuaternion(sourceProp(r));
   d.gripLineError=grip.sub(ref).projectOnPlane(axis).length();
  }
 }
 const peak=k=>max(diag.map(d=>d[k]));
 const summary={samples:rows.length,seconds:end/30,scale:data.scale,
  rootTravel:max(rows.map(r=>v(r.joints.Root[0]).distanceTo(v(rows[0].joints.Root[0])))),
  maxWorldAngleDeg:peak('angularError'),maxPlaybackM:peak('fkError'),
  rmsLandmarkM:rms(diag.flatMap(d=>Object.values(d.landmarks))),
  maxLandmarkM:max(diag.flatMap(d=>Object.values(d.landmarks))),
  minSourceM:Math.min(...diag.flatMap(d=>d.sourceFloor)),minBodyM:Math.min(...diag.map(d=>d.minY)),
  maxLiftM:max(diag.map(d=>Math.abs(d.lift))),maxFootDifferenceM:peak('footError'),
  maxAirM:max(diag.map(d=>Math.min(...d.floor))),seamDeg:max(Object.keys(startPose).map(k=>startPose[k].angleTo(lastPose[k])/deg))};
 if(prop)Object.assign(summary,{maxPropDeg:peak('propDegrees'),gripErrorM:peak('gripError'),
  maxGripLineM:peak('gripLineError'),maxWristDeg:peak('wrist'),maxForearmDeg:peak('forearmError'),
  intersectSamples:diag.filter(d=>Object.values(d.intersections).some(Boolean)).length});
 console.log(id,summary);
 assert(summary.maxPlaybackM<.0001&&summary.maxWorldAngleDeg<.01);
 if(prop)assert(summary.gripErrorM<.0001&&summary.maxPropDeg<.01);
 save(id+'-diagnostics',diag);
 result[id]=summary;
}
save('metrics',result);
