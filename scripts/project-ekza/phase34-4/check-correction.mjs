import assert from 'node:assert/strict';
import fs from 'node:fs';
import {T,q,v,deg,loadCPU,player,bind} from '../phase34-2/common.mjs';
import {old,clips,read,min,max} from './library.mjs';
const original='out/phase34-4/review/',latest='out/phase34-4/corrected/';
const range=a=>[min(a),max(a)],summary={};
async function playback(file){
 const model=await loadCPU(file),g=model.scene,seek=player(model),tracks=model.animations[0].tracks;
 const get=name=>g.getObjectByName(name);
 const {soles}=bind(g,'asakura-yuu');
 let minDot=1;
 for(const track of tracks){
  const n=track.getValueSize();
  assert(track.values.every(Number.isFinite));
  for(let i=0;i<track.times.length;i++){
   assert(Math.abs(track.times[i]-i/60)<1e-6);
   if(n===4&&i){
    const a=new T.Quaternion().fromArray(track.values,4*(i-1));
    const b=new T.Quaternion().fromArray(track.values,4*i);
    minDot=Math.min(minDot,a.dot(b));
   }
  }
 }
 const bends=tracks.filter(t=>t.name.startsWith('Bend_'));
 assert(bends.length&&minDot>=0);
 return tick=>{
  seek(tick/60);
  const rot=n=>get(n).getWorldQuaternion(new T.Quaternion()).normalize();
  const pos=n=>get(n).getWorldPosition(new T.Vector3());
  return {knee:get('Calf_R').quaternion.clone().normalize().angleTo(new T.Quaternion())/deg,
    hip:pos('Hips').y,floor:min(soles().map(f=>f.floor)),arm:get('UpperArm_R').quaternion.clone().normalize(),
    forearm:rot('Forearm_R'),wrist:rot('Hand_R'),chest:rot('Chest'),shoulder:pos('UpperArm_R'),
    prop:rot('Weapon_R'),grip:pos('Weapon_R'),root:pos('Root'),minDot};
 };
}
const previous=await playback(original+'Yuu.glb'),after=await playback(latest+'Yuu.glb');
const sheet={};
for(const id of ['M03','M14']){
 const c=clips[id],prop=id==='M14';
 const b=await playback(old+id+'.glb'),iso=await playback(original+id+'.glb'),now=await playback(latest+id+'.glb');
 const start=prop?728:171;
 const stages={B:b,C:iso,D:i=>previous(i+start),isolated:now,E:i=>after(i+start)};
 const diag=summary[id]={},rows=sheet[id]={};
 for(const [name,get] of Object.entries(stages)){
  const points=rows[name]=[];
  for(const fps of [60,30]){
   let last=null;
   for(let i=0;i<c.rows.length;i+=60/fps){
    const p=get(i),r=c.rows[i],j=r.joints;
    const value={i,hip:p.hip,knee:p.knee,floor:p.floor,
      kneeError:Math.abs(p.knee-q(j['Top Leg.R'][1]).angleTo(q(j['Bottom Leg.R'][1]))/deg),
      forearm:p.forearm.angleTo(q(j['Bottom Arm.R'][1]))/deg,
      wristBend:p.forearm.angleTo(p.wrist)/deg,
      chest:p.chest.angleTo(q(j.Torso[1]))/deg,
      shoulder:p.shoulder.clone().sub(p.root.clone().setY(0)).distanceTo(v(j['Top Arm.R'][0])),
      arm:p.arm.toArray(),minDot:p.minDot};
    if(prop){
     const source=c.sourceProp(r),axis=v([0,0,1]).applyQuaternion(source);
     value.angle=p.prop.angleTo(source)/deg;
     value.line=p.grip.clone().sub(p.root.clone().setY(0)).sub(v(r.prop[0])).projectOnPlane(axis).length();
     if(last){
      const delta=p.prop.angleTo(last.p.prop)/deg;
      const src=source.angleTo(last.src)/deg;
      assert(delta>.0001&&Math.abs(delta-src)<.003);
      value.step=delta;
     }
     assert(value.angle<.002&&value.forearm<.002&&value.wristBend<.002);
     last={p,src:source};
    }
    if(fps===60)points.push(value);
    else{
     assert(Math.abs(points[i].hip-p.hip)<.000001);
     if(prop)assert(Math.abs(points[i].angle-value.angle)<.00001);
    }
   }
  }
  const rolls=points.map(t=>q(t.arm).angleTo(q(points[0].arm))/deg);
  diag[name]={hips:range(points.map(t=>t.hip)),knee:range(points.map(t=>t.knee)),floor:range(points.map(t=>t.floor)),
   maxKneeError:max(points.map(t=>t.kneeError)),armExcursion:max(rolls),minDot:points[0].minDot,
   ...(prop?{line:max(points.map(t=>t.line)),angle:max(points.map(t=>t.angle)),shoulder:max(points.map(t=>t.shoulder))}:{})};
 }
}
for(let i=0;i<=924;i++){
 const a=after(i);
 assert(Math.abs(a.floor)<1e-4||a.floor>0);
 if(i>=338&&i<=474){
  const b=previous(i);
  assert(Math.abs(a.knee-b.knee)<.001&&a.arm.angleTo(b.arm)<.0001&&Math.abs(a.hip-b.hip)<.0001);
 }
 if(i>=728&&i<=816){
  const p=sheet.M14.isolated[i-728],b=sheet.M14.E[i-728];
  assert(Math.abs(p.hip-b.hip)<1e-5&&Math.abs(p.line-b.line)<1e-5&&Math.abs(p.angle-b.angle)<.001);
 }
}
assert(summary.M03.D.maxKneeError<.001&&summary.M03.E.knee[0]<summary.M03.D.knee[0]);
assert(summary.M03.E.armExcursion>summary.M03.D.armExcursion&&summary.M14.E.line<summary.M14.D.line);
fs.writeFileSync(latest+'trace.json',JSON.stringify({summary,sheet}));
console.log(JSON.stringify(summary,(_,v)=>typeof v==='number'?+v.toFixed(5):v));
