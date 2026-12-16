import assert from 'node:assert/strict';
import {T,E,rigs,read,write,out,file,loadCPU,player,live,q,v,deg} from './common.mjs';
import {studies,evaluate} from './studies.mjs';
import {planeFor} from './debug.mjs';

const rig=E.seamlessRig(rigs[0],'studio');
const reference=(await loadCPU(file(rig,'studio'))).scene;
function geometry(root){
 const vertices=[];
 root.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  for(let i=0;i<m.geometry.attributes.position.count;i++)vertices.push(m.getVertexPosition(i,new T.Vector3()).applyMatrix4(m.matrixWorld));
 });
 return vertices;
}
const diff=(a,b)=>Math.max(...a.map((v,i)=>v.distanceTo(b[i])));
const metrics={};
for(const s of studies){
 const {id,duration}=s,d=read(id),rows=d.results.studio.rows;
 const g=await loadCPU(out+'/work/'+id+'-studio.glb'),seek=player(g);
 const m=metrics[id]={keys:0,intermediate:0,seek:0,yaw:0,yawAngle:0,weight:0,overlap:0,plant:0,step:0,plane:planeFor(id)};
 const last=rows.length-1;
 let prev;
 for(const [i,row] of rows.entries()){
  const p=evaluate(rig,id,i/last).p;
  const pos=p.getLocalPos(0).slice();pos[1]+=row.dy;p.setLocalPos(0,pos);p.evaluateFK(true);
  live(reference,p);seek(i/60);
  m.keys=Math.max(m.keys,diff(geometry(reference),geometry(g.scene)));
  if(i)m.step=Math.max(m.step,q(row.orientation).angleTo(q(rows[i-1].orientation))/deg);
  if(!s.plane)continue;
  for(const yaw of [0,90,180,270]){
    const rotated=evaluate(rig,id,i/last,yaw).p;
    const turn=new T.Quaternion().setFromAxisAngle(v([0,1,0]),yaw*deg);
    for(const name of ['Hand_R','Foot_L','Foot_R','Weapon_R','Head']){
     m.yaw=Math.max(m.yaw,v(p.getWorldPos(name)).applyQuaternion(turn).distanceTo(v(rotated.getWorldPos(name))));
     m.yawAngle=Math.max(m.yawAngle,turn.clone().multiply(q(p.getWorldQuat(name))).angleTo(q(rotated.getWorldQuat(name)))/deg);
    }
  }
  for(const stage of ['weight','overlap','plant']){
    const test=p.clone();
    if(stage==='weight')E.applyWeightTransferAssist(test,.45);
    if(stage==='overlap'&&prev)E.applyMomentumOverlap(prev,test,1/60,{overlapStrength:.5});
    if(stage==='plant')E.applyFootPlantingToPose(test,row.time,[]);
    test.evaluateFK(true);
    m[stage]=Math.max(m[stage],v(E.getWeaponSegmentWorld(test).b).distanceTo(v(E.getWeaponSegmentWorld(p).b)));
  }
  prev=p;
 }
 // Compare independently evaluated authored curves against interpolated
 // baked joints, including armature, head, clothing and distal skin.
 for(const u of [.71391,.4073,.0357,.9191,.5405,.2537,.6613,.5055]){
  const {p}=evaluate(rig,id,u),i=Math.floor(u*last),f=u*last-i;
  const pos=p.getLocalPos(0).slice();pos[1]+=rows[i].dy*(1-f)+rows[i+1].dy*f;
  p.setLocalPos(0,pos);p.evaluateFK(true);live(reference,p);
  seek(duration*u);const first=geometry(g.scene);
  m.intermediate=Math.max(m.intermediate,diff(geometry(reference),first));
  seek(duration);seek(0);seek(duration*u);
  m.seek=Math.max(m.seek,diff(first,geometry(g.scene)));
 }
 if(s.plane){
  const lo=id==='S6'?.56:.39,hi=id==='S6'?.81:.74;
  const cross=rows.filter((_,i)=>i/last>=lo&&i/last<=hi);
  const delta=v(cross.at(-1).tip).sub(v(cross[0].tip));
  const n=v(m.plane.normal).normalize();
  const tipSpeed=cross.slice(1).map((r,i)=>v(r.tip).sub(v(cross[i].tip)));
  m.travel=delta.toArray();m.projected=delta.dot(v(m.plane.direction).normalize());
  m.normalExcursion=Math.max(...cross.map(r=>Math.abs(v(r.tip).sub(v(m.plane.origin)).dot(n))));
  m.brightLeading=tipSpeed.filter((a,i)=>a.dot(v(cross[i].edge))>0).length/tipSpeed.length;
  assert(m.projected>0&&m.yaw<1e-5&&m.yawAngle<.001);
  assert(rows.every(r=>!r.hits&&r.lowest>=-1e-5));
 }
 console.log(id,...[m.keys*1000,m.intermediate*1000,m.seek,m.yaw,m.step,m.weight*1000,m.overlap*1000,m.plant*1000,m.brightLeading??0].map(x=>+x.toFixed(4)));
 assert(m.keys<1e-5&&m.seek===0);
 if(id!=='old')assert(d.results.studio.stats.maxBend<=120.001);
}
write('verification',metrics);
