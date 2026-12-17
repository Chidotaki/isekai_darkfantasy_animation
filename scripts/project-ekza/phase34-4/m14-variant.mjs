// Isolated pose edit of the reviewed M14. No edits to the library or composition.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {E,T,v,q,deg,loadCPU,player,bake} from '../phase34-2/common.mjs';
import {rig,clips} from './library.mjs';

const dir='out/phase34-4/m14-experiment/',source='out/phase34-4/corrected/M14.glb';
fs.mkdirSync(dir,{recursive:true});
assert.equal(createHash('sha256').update(fs.readFileSync(source)).digest('hex'),
  '08167ec75c89eaa7d50fe9be848d9e8bc1afb284325e165a6bcee165979463bb');
const ref=clips.M14;
const B=await loadCPU(source),sampleB=player(B);
const get=(g,name)=>g.scene.getObjectByName(name);
const pos=(g,name)=>get(g,name).getWorldPosition(new T.Vector3());

// Authored frames at 30 Hz. Degrees added in the local joint chain.
// Frame, spine turn, chest turn, head counterturn, shoulder sweep, arm roll, elbow opening, free arm drop.
const keys=[
  [17,  0, 0,  0, 0,  0, 0,  0],
  [19,  3, 4, -5, 5, -2, 2, -6],
  [21, 10,14,-19,18, -9, 8,-24],
  [24, 16,22,-30,30,-19,13,-35],
  [27, 16,22,-30,31,-23,13,-36],
  [30, 15,21,-29,30,-22,12,-35],
  [32, 13,18,-25,27,-14,10,-30],
  [35,  6, 8,-11,14, -2, 4,-14],
  [38,  0, 0,  0, 0,  0, 0,  0]
];
const channels=keys[0].slice(1).map((_,j)=>new E.AnimCurve({
  id:'M14-'+j,keyframes:keys.map(row=>E.makeKeyframe(row[0],row[j+1]))
}));
const turn=(axis,angle)=>new T.Quaternion().setFromAxisAngle(v(axis),angle*deg);
const yaw=angle=>turn([0,1,0],angle);
const poses=ref.rows.map(({frame})=>{
  sampleB(frame/30);
  const p=new E.PoseBuffer(rig);
  for(const {name,index} of rig.bones){
    const bone=get(B,name);
    p.setLocalQuat(index,bone.quaternion.clone().normalize().toArray());
    if(name==='Root'||name==='Hips')p.setLocalPos(index,bone.position.toArray());
  }
  const [spine,chest,head,sweep,roll,open,drop]=channels.map(c=>c.evaluate(frame));
  function edit(name,before,after=new T.Quaternion()){
    const k=p.indexOf(name);
    p.setLocalQuat(k,before.multiply(q(p.getLocalQuat(k))).multiply(after).normalize().toArray());
  }
  edit('Spine',yaw(spine));
  edit('Chest',yaw(chest));
  edit('Head',yaw(head));
  edit('UpperArm_R',yaw(sweep),yaw(roll));
  // Keep the free hand clear of the head silhouette in the three-quarter view.
  edit('UpperArm_L',turn([Math.SQRT1_2,0,Math.SQRT1_2],drop));
  edit('Forearm_R',turn([1,0,0],open));
  p.evaluateFK(true);
  return p;
});
const file=dir+'M14-cinematic.glb';
await bake(rig,poses,ref.rows.map(r=>r.frame/30),file);
const C=await loadCPU(file),sampleC=player(C);

// Track the far face of each visible mesh, independent of the grip origin.
function wood(i){
  const r=ref.rows[i],mesh=ref.mesh(i,7),axis=v([0,0,1]).applyQuaternion(q(r.prop[1]));
  const points=Array.from({length:mesh.length/3},(_,k)=>v(mesh.slice(3*k,3*k+3)));
  const end=Math.max(...points.map(p=>p.dot(axis)));
  const cap=points.filter(p=>end-p.dot(axis)<1e-4);
  assert.equal(cap.length,4);
  const tip=cap.reduce((p,b)=>p.add(b),new T.Vector3()).multiplyScalar(.25);
  return record(tip,v(r.joints['Hand.R'][0]),v(r.joints.Pelvis[0]),q(r.joints.Hip[1]));
}
function ekza(g){
  const mesh=get(g,'sword_blade_tip'),box=mesh.geometry.boundingBox;
  const tip=mesh.localToWorld(box.getCenter(new T.Vector3()).setZ(box.max.z));
  return record(tip,pos(g,'Hand_R'),pos(g,'Hips'),get(g,'Hips').getWorldQuaternion(new T.Quaternion()));
}
function record(tip,hand,hips,rotation){
  const relative=p=>p.clone().sub(hips).applyQuaternion(rotation.clone().invert()).toArray();
  return {tip:tip.toArray(),hand:hand.toArray(),tipAtHips:relative(tip),handAtHips:relative(hand)};
}
const frames=[];
let hits=0,minGap=Infinity;
for(let j=0;j<=176;j++){
  sampleB(j/120);sampleC(j/120);
  for(const {name} of rig.bones){
    const b=get(B,name),c=get(C,name);
    assert(b.position.distanceTo(c.position)<1e-5,name);
    if(j<=68||j>=152||!['Spine','Chest','Head','UpperArm_R','UpperArm_L','Forearm_R'].includes(name))
      assert(b.quaternion.clone().normalize().angleTo(c.quaternion.clone().normalize())<1e-4,name);
  }
  const grip=get(C,'Weapon_R');
  assert.equal(grip.parent,get(C,'Hand_R'));
  assert.equal(get(C,'sword_blade_tip').parent.parent,grip);
  const check=E.inspectSkinnedSurface(T,C.scene);
  hits+=Object.values(check.intersections).reduce((a,b)=>a+b,0);
  minGap=Math.min(minGap,check.guardGap);
  if(j%2===0)frames.push({frame:j/4,A:wood(j/2),B:ekza(B),C:ekza(C)});
}
fs.writeFileSync(dir+'motion.json',JSON.stringify({units:'m',fps:30,checks:177,hits,minGap,frames},null,2));
console.log({hits,minGap});
// Regression guard for the reviewed finish. No sample feeds the pose edits.
const at=frame=>frames[frame*2];
assert(at(19).C.tipAtHips[0]<0);
for(const f of [24,27,30]){
  const {A,B,C}=at(f);
  assert(A.tipAtHips[0]<0&&B.tipAtHips[0]<0);
  assert(C.tipAtHips[0]>0&&C.tip[0]>C.hand[0]&&C.hand[0]>0);
}
assert(!hits&&minGap>0);
