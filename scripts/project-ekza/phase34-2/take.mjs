import fs from 'node:fs';
import assert from 'node:assert/strict';
import {T,E,out,write,read,rigs,bake,loadCPU,player} from './common.mjs';
import {studies,evaluate} from './studies.mjs';
import {inspectFrame} from './frame.mjs';

const candidates=studies.filter(s=>s.plane);
const verification=read('verification');
const catalog=candidates.map(s=>{
 const data=read(s.id),rows=data.results.studio.rows;
 assert(verification[s.id]&&data.results.studio.stats.hits.length===0);
 return {action:s.id,category:s.name,rig:'studio',actor:'asakura-yuu',duration:s.duration,
  entry:s.plane.keys[0].slice(1),exit:s.plane.keys.at(-1).slice(1),root:'in place with weight shift',
  contacts:'bilateral',prop:'PixelSword',plane:verification[s.id].plane,
  retarget:'scale from character metadata and revalidate geometry before reuse',
  keyframes:s.plane.keys.map(([u])=>{
   const f=rows[Math.round(u*(rows.length-1))];return {u,sampledAt:f.time,grip:f.grip,orientation:f.orientation};
  }),technical:'sampled on Yuu',humanAcceptance:'pending'};
});
write('catalog',catalog);
const spec=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):{actor:'asakura-yuu',action:'S2',yaw:90,duration:1.6};
const actor=rigs.find(r=>r.metadata.id===spec.actor),study=candidates.find(c=>c.id===spec.action);
assert(actor&&study,'Expected Yuu or Kairyu and a registered action');
const duration=spec.duration??study.duration,yaw=spec.yaw??0;
assert(Number.isFinite(duration)&&duration>0&&Number.isFinite(yaw));
const start=performance.now(),rig=E.seamlessRig(actor,'studio');
const count=Math.ceil(duration*60),times=Array.from({length:count+1},(_,i)=>duration*i/count);
const poses=times.map((_,i)=>evaluate(rig,spec.action,i/count,yaw).p);
const file=out+'/work/take.glb';
await bake(rig,poses,times,file);
const elapsed=(performance.now()-start)/1000;
const g=await loadCPU(file),seek=player(g),{sample}=inspectFrame(g.scene,rig);
const rows=times.map(t=>{seek(t);const f=sample(t),surface=E.inspectSkinnedSurface(T,g.scene);
 return {t,tip:f.tip,orientation:f.orientation,offset:f.offset,floor:surface.lowest,hits:surface.intersections};
});
const result={spec,bytes:Buffer.byteLength(JSON.stringify(spec)),compileSeconds:elapsed,
 hitFrames:rows.filter(f=>Object.values(f.hits).some(Boolean)).length,floor:Math.min(...rows.map(f=>f.floor))};
console.log(result);
write('take-'+actor.metadata.id,{...result,rows});
assert(result.hitFrames===0&&result.floor>=-1e-5);
