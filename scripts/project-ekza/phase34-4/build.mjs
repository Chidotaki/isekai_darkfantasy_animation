import {clips,dir,rig,ids,raw,heights,save,writeClip,surface,shift,max,min} from './library.mjs';
import {v,q,deg} from '../phase34-2/common.mjs';
const all={};
for(const [id,c] of Object.entries(clips)){
 const gait=id==='M03'||id==='M04';
 const stats=[];
 for(const [i,p] of c.poses.entries()){
  const r=c.rows[i],s=surface(p,true),foot=heights(id,i);
  let lift=Math.max(0,min(r.floor))-min(s.feet.map(f=>f.floor));
  if(!raw){
   if(gait){
    // M04's second support is biased above the plane. Preserve the flight crest.
    let y=Math.max(0,min(foot));
    if(id==='M03')y=0;
    else if(foot[1]<foot[0]&&i>=18&&i<=28){
     const bias=min(Array.from({length:9},(_,j)=>heights(id,18+j)[1]));
     y=Math.max(0,y-bias*Math.min(1,(i-18)/2,(28-i)/2));
    }
    lift=y-min(s.feet.map(f=>f.floor));
   }else if(['M17','M18','M19'].includes(id)){
    const srcLow=min(c.topology.slice(0,6).map((_,k)=>min(c.mesh(i,k).filter((x,j)=>j%3===1))));
    lift=Math.max(0,srcLow)-s.bottom;
   }
   lift=Math.max(lift,-s.bottom);
  }
  shift(p,lift);
  const actual=s.feet.map(f=>f.floor+lift);
  const diff=actual.map((y,k)=>Math.abs(y-Math.max(0,foot[k])));
  const a={foot,leg:r.floor,actual,diff,lowest:s.bottom+lift,legLow:s.legs.map(y=>y+lift),centers:s.feet.map(f=>f.center),lift};
  if(id==='M14'){
   const axis=v([0,0,1]).applyQuaternion(c.sourceProp(r));
   a.error=v(p.getWorldPos('Weapon_R')).sub(v(r.prop[0])).projectOnPlane(axis).length();
   a.orientation=q(p.getWorldQuat('Weapon_R')).angleTo(c.sourceProp(r))/deg;
  }
  stats.push(a);
 }
 const replay=await writeClip(id,c.poses);
 const start=c.poses[0],end=c.poses.at(-1);
 const result={low:min(stats.map(s=>s.lowest)),high:max(stats.map(s=>s.lowest)),
   maxDiff:max(stats.flatMap(s=>s.diff)),rms:Math.sqrt(stats.flatMap(s=>s.diff).reduce((a,x)=>a+x*x,0)/stats.length/2),
   grip:id==='M14'?max(stats.map(s=>s.error)):null,prop:id==='M14'?max(stats.map(s=>s.orientation)):null,
   seam:max(rig.bones.map(b=>q(start.getLocalQuat(b.index)).angleTo(q(end.getLocalQuat(b.index)))/deg)),
   replay};
 all[id]=result;save(id,stats);
 console.log(id,...Object.values(result).slice(0,-1).map(n=>n?.toFixed(5)));
}
save('stats',all);
