import assert from 'node:assert/strict';
import {E,v,q,deg} from '../phase34-2/common.mjs';
import {compositionWalk} from './motion-lock.mjs';
import {correctReference} from './correction.mjs';
import {correction,clips,dir,rig,save,read,writeClip,surface,shift,max,min,grip} from './library.mjs';
const spec=read(new URL('./scene.json',import.meta.url));
const first=process.argv.includes('--draft');
if(first){
 Object.assign(spec.sequence[1],{phase:.10,cycles:4,blend:.35});
 spec.sequence[2].phase=.90;
 Object.assign(spec.sequence[3],{phase:.94,cycles:4});
 spec.sequence[4].blend=.40;
}
assert.equal(spec.character,rig.metadata.id);
assert.equal(spec.prop,E.buildWeaponGripContract(rig,rig.weapons[0]).weaponId);
const time=i=>i/60;
const track=(name,poses)=>({id:name,duration:time(poses.length-1),tracks:rig.bones.map(b=>{
 const tr={bone:b.name,quatKeys:poses.map((p,i)=>({time:time(i),q:p.getLocalQuat(b.index)}))};
 if(b.index<2)for(const [axis,j] of ['posX','posY','posZ'].map((x,k)=>[x,k]))
  tr[axis]=new E.AnimCurve({id:name+b.name+axis,defaultBasis:'linear',keyframes:poses.map((p,i)=>E.makeKeyframe(time(i),p.getLocalPos(b.index)[j]))});
 return tr;
})});
function feet(p){
 const {feet}=surface(p);
 return feet.map((f,k)=>{
  const rot=q(p.getWorldQuat('Foot_'+'RL'[k]));
  const edge=v([0,0,.104]).applyQuaternion(rot);
  return {y:f.floor,z:f.center[2],edge:edge.y<=0?1:-1,dz:edge.z};
 });
}
const motion=(a,b,k)=>a[k].z-b[k].z+b[k].edge*(a[k].dz-b[k].dz);
const support=(a,b)=>[0,1].filter(k=>Math.max(a[k].y,b[k].y)<.01);
const wrap=(i,n)=>(i%n+n)%n;
// Use the backward displacement of the supporting sole. Interpolate velocity
// across unsupported samples rather than extrapolating the swinging limb.
function travel(poses,id){
 const n=poses.length-1,points=poses.map(feet);
 const data=points.slice(1).map((b,i)=>{
  const a=points[i],contact=support(a,b);
  if(!contact.length)return null;
  return Math.max(0,...contact.map(k=>motion(a,b,k)));
 });
 assert(data.some(x=>x>0));
 const speed=data.map((x,i)=>{
  if(x!=null)return x;
  let l=1,r=1;
  while(data[wrap(i-l,n)]==null)l++;
  while(data[wrap(i+r,n)]==null)r++;
  return (data[wrap(i-l,n)]*r+data[wrap(i+r,n)]*l)/(l+r);
 });
 if(correction&&id==='M03'){
  // At double support the old max(0, ...) estimate stalled at each change
  // of foot. Spread measured displacement over the handoff, conserving distance.
  const pad=5;
  return speed.map((_,i)=>{
   let sum=0;
   for(let j=-pad;j<=pad;j++)sum+=speed[wrap(i+j,n)]*(pad+1-Math.abs(j));
   return sum/(pad+1)**2;
  });
 }
 return speed.map((x,i)=>(speed[wrap(i-1,n)]+2*x+speed[wrap(i+1,n)])/4);
}
if(correction)await correctReference();
const bank={},metrics={};
for(const id of ['M03','M04','M14']){
 const approved=correction&&id==='M03'?await compositionWalk(rig):null;
 const ps=approved?.ps??clips[id].poses;
 if(!correction||id==='M04'){
  const rows=read('out/phase34-4/review/'+id+'.json');
  ps.forEach((p,i)=>{shift(p,rows[i].lift);});
 }
 const velocity=approved?.velocity??(id==='M14'?ps.slice(1).map(()=>0):travel(ps,id));
 const travelM=velocity.reduce((a,b)=>a+b,0);
 if(approved)metrics[id]={travelM,source:'M03',baked:true};
 else if(travelM){
  let z=0;
  const moving=ps.map((p,i)=>{const m=p.clone();if(i)z+=velocity[i-1];shift(m,0,z);return m;});
  const replay=await writeClip(id+'-moving',moving);
  const f=moving.map(feet);
  const slip=f.slice(1).flatMap((b,i)=>support(f[i],b).map(k=>Math.abs(motion(f[i],b,k))));
  metrics[id]={travelM,replay,peakContactStep:max(slip),meanContactStep:slip.reduce((a,b)=>a+b,0)/slip.length,
   seamVelocity:60*Math.abs(velocity[0]-velocity.at(-1)),speed:[min(velocity)*60,max(velocity)*60]};
 }
 // One authored socket orientation for the whole scene, including the unarmed gait sources.
 ps.forEach(p=>p.setLocalQuat(9,grip));
 // A moving unarmed forearm put the rigid prop through the body in the draft.
 // Retain the full M14 carry when running. During the corrected walk mix
 // the authored arm swing and carry equally. Keep the same socket throughout.
 if(!first&&travelM){
  for(const p of ps)for(const name of Object.keys(E.RIGHT_ARM_MASK)){
   const i=p.indexOf(name),carry=clips.M14.poses[0].getLocalQuat(i);
   if(correction&&id==='M03'&&name!=='Weapon_R'){
    p.setLocalQuat(i,q(carry).slerp(q(p.getLocalQuat(i)),.5).toArray());
   }else p.setLocalQuat(i,carry);
  }
 }
 bank[id]={ps,velocity};
}
const timeline=new E.NLATimeline();
let cursor=0;
const strips=[];
for(const [i,item] of spec.sequence.entries()){
 const id=item.play??item.hold,{ps,velocity}=bank[id],n=ps.length-1;
 const phase=Math.round((item.phase??0)*n);
 const sequence=item.hold?[ps[0],ps[0]]:phase?Array.from({length:n+1},(_,k)=>ps[wrap(k+phase,n)]):ps;
 const length=item.hold?Math.round(item.seconds*60):Math.round((item.cycles??1)*n);
 const blend=Math.round(60*(item.blend??0));
 const start=cursor-blend;
 const strip={id:(item.hold?'hold-':'')+id+'-'+i,trackIndex:0,startTime:time(start),duration:time(length),
  clip:track(id,sequence),loop:!!item.cycles,blendInSec:time(blend),blendOutSec:time(Math.round((spec.sequence[i+1]?.blend??0)*60))};
 timeline.addStrip(strip);
 cursor=start+length;
 strips.push({strip,start,end:cursor,blend,phase,velocity});
}
const poses=[],rows=[];
let z=0;
for(let i=0;i<=cursor;i++){
 const p=new E.PoseBuffer(rig);
 const {activeStripIds}=timeline.evaluate(time(i),p);
 assert(activeStripIds.length);
 let dz=0,weight=0;
 for(const {strip,start,phase,velocity} of strips){
  const w=timeline.stripWeightAt(strip,time(i-.5));
  dz+=w*velocity[wrap(i-start-1+phase,velocity.length)];weight+=w;
 }
 // Identical M14 endpoints also overlap on one tick. They are not gait blends.
 const blend=activeStripIds.length>1&&strips.some(s=>s.blend&&i>=s.start&&i<=s.start+s.blend);
 if(!first&&blend){
  // After blending, only lift out of the plane. Match the weighted
  // authored support clearance instead of grounding the flight phase.
  const sole=min(feet(p).map(f=>f.y));
  let clearance=0;
  for(const {strip,start,phase} of strips){
   const w=timeline.stripWeightAt(strip,time(i));
   if(!w||!strip.loop)continue;
   const points=bank[strip.clip.id].ps;
   clearance+=w*min(feet(points[wrap(i-start+phase,points.length-1)]).map(f=>f.y));
  }
  shift(p,clearance-sole);
 }
 if(!first&&blend){
  // The support foot of a blended pose moves differently from either source.
  const a=rows.at(-1).feet,b=feet(p);
  const k=b[0].y<b[1].y?0:1;
  if(Math.max(a[k].y,b[k].y)<.012){
   const measured=motion(a,b,k)-z;
   dz=Math.max(0,measured);
  }
 }
 if(i)z+=dz/weight;
 shift(p,0,z);
 const f=feet(p);
 const sole=min(f.map(a=>a.y));
 const tip=v([0,0,.94]).applyQuaternion(q(p.getWorldQuat('Weapon_R'))).add(v(p.getWorldPos('Weapon_R')));
 const step=i?max(rig.bones.map(b=>q(p.getLocalQuat(b.index)).angleTo(q(poses.at(-1).getLocalQuat(b.index)))/deg)):0;
 const slip=i?support(rows.at(-1).feet,f).map(k=>Math.abs(motion(rows.at(-1).feet,f,k))):[];
 rows.push({i,z,speed:dz*60,sole,step,slip:max([0,...slip]),tip:tip.y,feet:f,activeStripIds});
 poses.push(p);
}
if(!first){
  const finalHold=strips.at(-1);
  assert(rows[finalHold.start].z===rows[finalHold.start-1].z);
  assert(rows.every((row,i)=>!i||row.z>=rows[i-1].z-1e-7));
 }
 const replay=await writeClip('Yuu',poses);
const windows=strips.map(({strip,start,end,blend})=>{
 const slice=rows.slice(start,start+blend+1);
 return {id:strip.id,start,end,blend,low:min(slice.map(r=>r.sole)),high:max(slice.map(r=>r.sole)),slip:max(slice.map(r=>r.slip)),step:max(slice.map(r=>r.step))};
});
const summary={metrics,seconds:cursor/60,z,replay,low:min(rows.map(r=>r.sole)),tip:min(rows.map(r=>r.tip)),windows};
save('timeline',rows);save('demo',summary);
console.log(JSON.stringify(summary,(_,v)=>typeof v==='number'?+v.toFixed(5):v));
