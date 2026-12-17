import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as E from '../../../packages/ekza-engine/dist/index.js';
import {T,assets,rigs,out,loadCPU} from './fixtures.mjs';

// Independent live playback of existing animation data without the baked
// Bend_* channels. Retain every source key, including extreme wrist angles.
const results=[];
for(const name of ['combat_idle','combat_dash_forward','sword_horizontal_slash']){
  const clip=(await loadCPU('public/assets/voxel-models/combat-v1/'+name+'.glb')).animations[0];
  for(const rig of rigs){
    const root=(await loadCPU(assets+'/'+rig.metadata.id+'.glb')).scene;
    const mixer=new T.AnimationMixer(root);
    for(const t of clip.tracks)assert(root.getObjectByName(t.name.split('.')[0]));
    const action=mixer.clipAction(clip);
    action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
    const times=[...new Set(clip.tracks.flatMap(t=>Array.from(t.times)))].sort((a,b)=>a-b);
    let minY=Infinity,maxHinge=0,propHits=0;
    for(const time of times){
      mixer.setTime(time);E.syncSeamlessGLB(T,root);
      const sample=E.inspectSkinnedSurface(T,root);
      assert(Number.isFinite(sample.lowest));
      minY=Math.min(minY,sample.lowest);
      if(Object.values(sample.intersections).some(Boolean))propHits++;
      for(const joint of ['Calf_L','Calf_R','Forearm_L','Forearm_R']){
        const q=root.getObjectByName(joint).quaternion;
        maxHinge=Math.max(maxHinge,Math.abs(2*Math.atan2(q.x,q.w))*180/Math.PI);
      }
    }
    results.push({name,id:rig.metadata.id,samples:times.length,minY,maxHinge,propHits});
  }
}
console.table(results);
fs.writeFileSync(out+'/legacy.json',JSON.stringify(results,null,2));
