import {createHash} from 'node:crypto';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {T,E,deg,bind,loadCPU,player} from '../phase34-2/common.mjs';
import {rig} from './library.mjs';
import {dir,distance,base} from './walk.mjs';
import {verifyLocks,compositionWalk} from './motion-lock.mjs';

const range=a=>[Math.min(...a),Math.max(...a)],abs=a=>Math.max(...a.map(Math.abs));
const diff=(a,fps)=>a.slice(1).map((x,i)=>(x-a[i])*fps);
async function sample(name,fps){
  const gl=await loadCPU(name==='B'?base+'M03-moving.glb':dir+name+'.glb'),seek=player(gl);
  const get=n=>gl.scene.getObjectByName(n),pos=n=>get(n).getWorldPosition(new T.Vector3());
  const {body,g,vertices,world}=bind(gl.scene,rig.metadata.id);
  const corners=[...'RL'].map(s=>vertices.filter(i=>{
    const a=g.attributes;
    return Math.abs(a.position.getY(i))<1e-6&&[0,1,2,3].some(k=>a.skinWeight.getComponent(i,k)>.99&&
      body.skeleton.bones[a.skinIndex.getComponent(i,k)].name==='Foot_'+s);
  }));
  assert(corners.every(c=>c.length>=4));
  const n=29*fps/30,advance=name==='A'?0:distance;
  const rows=[],slip=[],angles=[];
  let prev=null,prevQ=null,seam=0;
  for(const track of gl.animations[0].tracks){
    assert(track.times.length===59&&track.times.every((t,i)=>Math.abs(t-i/60)<1e-6));
    assert(track.values.every(Number.isFinite));
  }
  for(let i=0;i<=5*n;i++){
    const t=i%n,loop=Math.floor(i/n);
    const time=t/fps;
    gl.scene.position.z=loop*advance;seek(time);
    const feet=corners.map(ids=>ids.map(world));
    const floor=feet.map(ps=>Math.min(...ps.map(p=>p.y)));
    const rotations=rig.bones.map(b=>get(b.name).quaternion.clone().normalize());
    if(prev){
      const delta=rotations.map((r,k)=>r.angleTo(prevQ[k])/deg);
      angles.push(Math.max(...delta));
      if(t===0)seam=Math.max(seam,...delta);
      for(let k=0;k<2;k++){
        const a=prev[k],b=feet[k];
        if(Math.max(rows.at(-1).floor[k],floor[k])>=.01)continue;
        // Compare the same material vertex at the loaded edge, even as the boot rolls.
        const low=b.findIndex(p=>p.y<=floor[k]+1e-6);
        slip.push(Math.abs(b[low].z-a[low].z)*1000);
      }
    }
    const bend=n=>get(n).quaternion.clone().normalize().angleTo(new T.Quaternion())/deg;
    const torso=new T.Euler().setFromQuaternion(get('Chest').getWorldQuaternion(new T.Quaternion()));
    rows.push({t:i/fps,z:pos('Root').z,y:pos('Hips').y,hipZ:pos('Hips').z,headZ:pos('Head').z,
      shoulders:['UpperArm_R','UpperArm_L'].map(n=>pos(n).toArray()),floor,knee:[bend('Calf_R'),bend('Calf_L')],ankle:[bend('Foot_R'),bend('Foot_L')],pitch:torso.x/deg,
      toe:feet.map(ps=>ps.reduce((s,p)=>s+p.z,0)/ps.length)});
    prev=feet;prevQ=rotations;
    if(name==='carry'&&loop===0){
      const check=E.inspectSkinnedSurface(T,gl.scene);
      assert(Object.values(check.intersections).every(x=>!x));
    }
  }
  const values=k=>rows.map(r=>r[k]);
  const speed=diff(values('z'),fps),acc=diff(speed,fps),jerk=diff(acc,fps);
  const steps=[];
  for(let i=1;i<rows.length;i++)for(const k of [0,1]){
    if(rows[i].floor[k]<.01&&rows[i-1].floor[k]>=.01)steps.push({i,k,z:rows[i].toe[k]});
  }
  const strides=[0,1].map(k=>diff(steps.filter(s=>s.k===k).map(s=>s.z),1));
  const duration=diff(steps.map(s=>s.i),1/fps);
  const metrics={speed:range(speed),acc:abs(acc),jerk:abs(jerk),pelvis:range(values('y')),vertical:abs(diff(values('y'),fps)),
    body:range(diff(values('hipZ'),fps)),head:range(diff(values('headZ'),fps)),pitch:range(values('pitch')),
    knee:range(values('knee').flat()),ankle:range(values('ankle').flat()),peakSlip:Math.max(...slip),
    meanSlip:slip.reduce((a,b)=>a+b)/slip.length,lowest:Math.min(...values('floor').flat()),seam,peakTurn:abs(angles),
    steps:range(duration),stride:strides.map(range),total:rows.at(-1).z};
  if(name==='normal'||name==='carry'){
    assert(Math.abs(metrics.total-distance*5)<1e-5&&steps.length===10);
    assert(speed.every(s=>s>.9&&s<1.05)&&metrics.peakSlip<1&&metrics.lowest>-.001);
    assert(metrics.seam<10*60/fps&&metrics.peakTurn<16*60/fps);
    assert(abs(diff(speed,fps))<2&&metrics.vertical<.4);
    // Endpoint matches the next cycle with only world travel accumulated.
    seek(0);
    const first=rig.bones.map(b=>get(b.name).quaternion.clone().normalize());
    seek(29/30);
    assert(first.every((r,i)=>r.angleTo(get(rig.bones[i].name).quaternion.clone().normalize())<.0001));
    for(let j=0;j<=5*n;j+=n)assert(Math.abs(rows[j].z-j/n*distance)<1e-5);
  }
  const half=rows[Math.floor(n/2)].z;
  metrics.half=fps===60?[half,advance-half]:null;
  return {metrics,rows};
}
// Confirm that the unarmed baseline reproduces the walk from the rejected film.
const composed=await loadCPU(base+'Yuu.glb'),samplePrior=player(composed);
const root=()=>composed.scene.getObjectByName('Root').position.z;
samplePrior(171/60);
const origin=root();
const result={};
await verifyLocks();
assert.equal(createHash('sha256').update(fs.readFileSync(base+'M04-moving.glb')).digest('hex'),
  '1e4a6a71e0c5a6cb6899a58f027b5d7cae30f35a0ab70a206933f81ade36dc70');

for(const name of ['A','B','C','D','normal',...(process.argv.includes('--carry')?['carry']:[])]){
  const a=result[name]=await sample(name,60);
  console.log(name,JSON.stringify(a.metrics,(_,x)=>typeof x==='number'?+x.toFixed(4):x));
  if(['normal','B','carry'].includes(name)){
    const b=await sample(name,30);
    for(const [i,r] of b.rows.entries())assert.deepEqual(r,a.rows[i*2]);
    a.at30=b.metrics;
  }
}
for(let i=0;i<=116;i++){
  samplePrior((171+i)/60);
  assert(Math.abs(root()-origin-result.B.rows[i].z)<1e-5);
  const hip=composed.scene.getObjectByName('Hips').getWorldPosition(new T.Vector3());
  assert(Math.abs(hip.y-result.B.rows[i].y)<1e-5);
}
// Recompose the approved cycle from the very same bank the timeline uses.
const {ps,velocity}=await compositionWalk(rig);
let travel=0;
for(const [i,row] of result.normal.rows.entries()){
  const phase=i%velocity.length;
  assert(Math.abs(travel+ps[phase].getLocalPos(0)[2]-row.z)<1e-5);
  assert(Math.abs(travel+ps[phase].getWorldPos('Hips')[2]-row.hipZ)<1e-5);
  travel+=velocity[phase];
}
assert(result.B.metrics.speed[0]<.4&&result.C.metrics.meanSlip>result.B.metrics.meanSlip);
assert(result.normal.metrics.meanSlip<result.B.metrics.meanSlip);
assert(result.normal.metrics.vertical<result.D.metrics.vertical);
if(result.carry)assert.deepEqual(result.normal.rows,result.carry.rows);
fs.writeFileSync(dir+'measured.json',JSON.stringify(result));
