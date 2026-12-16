import assert from 'node:assert/strict';
import {T,E,rigs,loadCPU,bake,player,bind,live,file,out,v,q,deg,write} from './common.mjs';
import {studies,evaluate} from './studies.mjs';
import {inspectFrame,describe} from './frame.mjs';
const rig=E.seamlessRig(rigs[0],'studio');
const rigsByStyle={studio:rig,bevel:E.seamlessRig(rigs[0]),rigid:rigs[0]};
const models={};
for(const [style,r] of Object.entries(rigsByStyle)){
 const root=(await loadCPU(file(r,style))).scene;
 models[style]={root,...bind(root,r.metadata.id)};
}
for(const s of studies){
 if(process.argv.length>2&&!process.argv.slice(2).includes(s.id))continue;
 const start=performance.now(),n=Math.round(s.duration*60);
 const times=Array.from({length:n+1},(_,i)=>i/60);
 const raw=times.map((_,i)=>evaluate(rig,s.id,i/n));
 const variants=['studio'];
 if(['old','S1','D4','L2'].includes(s.id))variants.push('bevel','rigid','rigid-fit','bevel-fit','studio-fit');
 const results={};
 for(const variant of variants){
  const [style,fit]=variant.split('-'),r=rigsByStyle[style],m=models[style];
  const adjustments=[];
  const series=raw.map(({p,air=0})=>{
   const f=new E.PoseBuffer(r);
   for(const b of r.bones)f.setLocalQuat(b.index,p.getLocalQuat(b.index));
   const pos=p.getLocalPos(0).slice();f.setLocalPos(0,pos);f.evaluateFK(true);
   live(m.root,f);
   const floor=Math.min(...m.soles().map(f=>f.floor));
   // Main clips use authored heights on all rigs. A second pass independently
   // fits each actor to the requested support/flight clearance.
   const dy=(fit||variants.length===1)?air-floor:0;
   adjustments.push(dy);pos[1]+=dy;f.setLocalPos(0,pos);f.evaluateFK(true);
   return f;
  });
  const path=out+'/work/'+s.id+'-'+variant+'.glb';
  await bake(r,series,times,path);
  const g=await loadCPU(path),seek=player(g),{sample,contractData}=inspectFrame(g.scene,r);
  const rows=times.map((time,i)=>{
   seek(time);
   const row=sample(time),surface=E.inspectSkinnedSurface(T,g.scene);
   const intent=raw[i].intent;
   if(intent&&style==='studio'){
    const grip=v(intent.grip);grip.y+=adjustments[i];
    const orientation=q(intent.orientation);
    row.target={grip:grip.toArray(),orientation:orientation.toArray(),tip:v(contractData.points.tip).applyQuaternion(orientation).add(grip).toArray()};
    row.delta=v(row.tip).distanceTo(v(row.target.tip));row.rollError=q(row.orientation).angleTo(orientation)/deg;
    assert(row.delta<1e-5&&row.rollError<.001);
   }
   row.dy=adjustments[i];row.air=raw[i].air??0;
   row.lowest=surface.lowest;
   row.hits=Object.values(surface.intersections).some(Boolean);
   row.hinges=['Forearm_R','Calf_L','Calf_R'].map(n=>{const a=g.scene.getObjectByName(n).quaternion;return Math.abs(2*Math.atan2(a.x,a.w))/deg;});
   return row;
  });
  const stats={...describe(rows),floor:Math.min(...rows.map(f=>f.lowest)),adjustment:Math.max(...adjustments.map(Math.abs)),
    maxBend:Math.max(...rows.flatMap(f=>f.hinges)),hits:s.prop?rows.filter(r=>r.hits).map(r=>r.time):[],
    soleSupportError:Math.max(...rows.map(f=>Math.abs(Math.min(...f.feet.map(k=>k.floor))-f.air))),
    slip:[0,1].map(j=>Math.max(0,...rows.slice(1).map((r,i)=>{
     const a=rows[i].feet[j],b=r.feet[j];return Math.max(a.floor,b.floor)<.0001?v(a.center).distanceTo(v(b.center)):0;
    })))};
  results[variant]={stats,rows,contractData};
  if(style==='studio'&&!fit)console.log(s.id,...[stats.maxBend,stats.floor*1000,stats.adjustment*1000,Math.max(...stats.slip)*1000,...stats.elevation].map(x=>+x.toFixed(2)),'hits',stats.hits.length);
 }
 write(s.id,{id:s.id,duration:s.duration,name:s.name,plane:s.plane,compileSeconds:(performance.now()-start)/1000,results});
}
