import assert from 'node:assert/strict';
import {T,v,q,deg} from '../phase34-2/common.mjs';
import {clips,read,surface,shift,writeClip,rig} from './library.mjs';

export function walkStudy(){
 const session=process.env.EKZA_WALK_SESSION??'restricted-ac78rq85';
 assert(/^restricted-[a-z0-9_-]{8}$/.test(session));
 const path='out/phase34-3/private/'+session+'/';
 const inv=read(path+'inventory.json');
 assert(inv.sha256==='d89ffd1f613f8075e8a378c06cb6ced835e844b8487997abfa8702ec2f231385'&&
   inv.fps===24&&inv.version==='4.5.18 LTS'&&inv.background&&!inv.online&&!inv.autoexec&&!inv.autoexecFail);
 const study=read(path+'study.json');
 assert(study.rows.length===61);
 for(const row of study.rows)for(const side of 'RL')for(const key of ['thigh','shin','foot']){
  const a=row[key+'.'+side][1];
  assert(a.length===4&&a.every(Number.isFinite)&&Math.abs(Math.hypot(...a)-1)<.00001);
 }
 return {path,study};
}
function setWorld(p,bone,rotation){
 const i=p.indexOf(bone);
 const parent=rig.bones[rig.bones[i].parentIndex].name;
 p.setLocalQuat(i,q(p.getWorldQuat(parent)).invert().multiply(rotation).toArray());
 p.evaluateFK(true);
}
function alignChest(p,j){
 // A fixed midpoint of trunk angles misses the moving shoulder line in deep twists.
 // Match the direction of the second spine segment without changing Chest or distal world rotations.
 const shoulder=v(j['Top Arm.R'][0]).lerp(v(j['Top Arm.L'][0]),.5);
 const chest=q(p.getWorldQuat('Chest')),spine=q(p.getWorldQuat('Spine'));
 const elevation=rig.bones[p.indexOf('UpperArm_R')].restLocal.t[1];
 const target=shoulder.sub(v([0,elevation,0]).applyQuaternion(chest)).sub(v(p.getWorldPos('Spine'))).normalize();
 const delta=new T.Quaternion().setFromUnitVectors(v([0,1,0]).applyQuaternion(spine),target);
 assert(delta.angleTo(new T.Quaternion())/deg<5);
 setWorld(p,'Spine',spine.premultiply(delta));
 setWorld(p,'Chest',chest);
}
export async function correct(){
 const {study}=walkStudy();
 const walk=clips.M03;
 // The alternate rig snaps through extension near its IK limit. Use its
 // measured stance median as a calibration, retaining Woodplank timing.
 const mid=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 const period=walk.poses.length-1,half=period/2;
 const scale=[...'RL'].map((side,k)=>{
  const ref=study.rows.slice(k*30,k*30+30);
  const stance=walk.poses.slice(k*half,k*half+half);
  return mid(ref.map(row=>q(row['thigh.'+side][1]).angleTo(q(row['shin.'+side][1]))))/
    mid(stance.map(p=>q(p.getLocalQuat(p.indexOf('Calf_'+side))).angleTo(new T.Quaternion())));
 });
 for(const [i,p] of walk.poses.entries()){
  for(const [index,side] of [...'RL'].entries()){
   const thigh=q(p.getWorldQuat('Thigh_'+side)),shin=q(p.getWorldQuat('Calf_'+side));
   const ankle=q(p.getWorldQuat('Foot_'+side));
   // Taper the loaded-knee adjustment across the two contact handoffs.
   const phase=(i+index*half)%period;
   const edge=Math.max(Math.min(phase,half-phase),phase-period);
   const u=Math.min(1,Math.max(0,(edge+7)/14)),load=u*u*(3-2*u);
   const delta=thigh.angleTo(shin)*(scale[index]-1)*load/2;
   const bend=new T.Quaternion().setFromAxisAngle(v([1,0,0]),delta);
   shin.multiply(bend);
   setWorld(p,'Thigh_'+side,thigh.multiply(bend.invert()));
   setWorld(p,'Calf_'+side,shin);
   setWorld(p,'Foot_'+side,ankle);
  }
  const floor=Math.min(...surface(p).feet.map(f=>f.floor));
  shift(p,-floor);
 }
 await writeClip('M03',clips.M03.poses);
 await correctReference();
}
export async function correctReference(){
 const action=clips.M14;
 const offsets=read('out/phase34-4/review/M14.json');
 for(const [i,p] of action.poses.entries()){
  alignChest(p,action.rows[i].joints);
  shift(p,offsets[i].lift);
 }
 await writeClip('M14',action.poses);
}
