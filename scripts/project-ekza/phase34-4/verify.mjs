import {T,E,loadCPU,player,bind,v,q,deg} from '../phase34-2/common.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv.includes('--correct')?'out/phase34-4/corrected/':'out/phase34-4/review/';
const data=JSON.parse(fs.readFileSync(dir+'demo.json'));
const gl=await loadCPU(dir+'Yuu.glb'),seek=player(gl),s=gl.scene;
const get=n=>s.getObjectByName(n),prop=get('sword_handle').parent;
const {soles}=bind(s,'asakura-yuu');
let hit=[],low=Infinity,tip=Infinity,gap=0,rot=0,jump=0,previous;
const map={};
for(let i=0;i<=Math.round(data.seconds*60);i++){
 seek(i/60);
 const scan=E.inspectSkinnedSurface(T,s);
 low=Math.min(low,scan.lowest);
 if(Object.values(scan.intersections).some(Boolean)){
  hit.push(i);
  for(const [part,n] of Object.entries(scan.intersections))if(n)map[part]=(map[part]??0)+1;
 }
 const grip=prop.getWorldPosition(new T.Vector3());
 const axis=prop.getWorldQuaternion(new T.Quaternion()).normalize();
 if(previous)jump=Math.max(jump,axis.angleTo(previous)/deg);
 previous=axis;
 tip=Math.min(tip,prop.localToWorld(v([0,0,.94])).y);
 gap=Math.max(gap,grip.distanceTo(get('Hand_R').localToWorld(v([0,-.052,0]))));
 rot=Math.max(rot,get('Root').quaternion.angleTo(new T.Quaternion())/deg);
 if(i<Math.round(data.seconds*60)){
  seek((i+.5)/60);
  low=Math.min(low,...soles().map(f=>f.floor));
 }
}
const playback={low,tip,gap,rot,jump,hits:hit.length,map};
console.log(playback,hit.slice(0,20));
fs.writeFileSync(dir+'playback.json',JSON.stringify({...playback,hit},null,2));
assert(low>-.002&&tip>0&&gap<1e-5&&hit.length===0&&rot<.001);
