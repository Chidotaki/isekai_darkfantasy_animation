import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {directions,mouths,library,evaluateFace,profiles,expressions} from '../../../src/threejs/animation/ekzaFace/performance.mjs';
import {verifyLocks} from '../phase34-4/motion-lock.mjs';
import {acting} from './cues.mjs';

const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
assert.equal(sha('out/phase34-4/corrected/M04-moving.glb'),'1e4a6a71e0c5a6cb6899a58f027b5d7cae30f35a0ab70a206933f81ade36dc70');
assert.equal(sha('public/assets/voxel-skins/asakura-yuu.png'),'3d7657caffff92f6763fb55439f28c559c3218a0e7ed086ffc5f1be2e0d00a6a');
assert.equal(sha('public/assets/voxel-skins/tachibana-kairyu.png'),'3d5d84638568f19905f6579e50329dfd3d17fc9b02f784bee3ed5efd78868db7');
await verifyLocks();
assert.equal(library.length,18);
assert.equal(library[14].id,'E15_DETERMINED');
for(const id of Object.keys(profiles)){
  const face=(spec,t=0)=>evaluateFace(id,spec,t);
  const rest=face({});
  assert.equal(rest.open,0);
  assert.equal(rest.cornerL,0);
  assert.equal(rest.cornerR,0);
  assert(rest.eyeL>face({expression:'serious'}).eyeL);
  assert(!('detail' in rest));
  for(const {id:expression,status,name} of library){
    assert.equal(status,'PENDING_HUMAN_REVIEW');
    assert.deepEqual(face({expression,intensity:0}),rest);
    const full=face({expression});
    for(const intensity of [0,.1,.25,.5,.75,1]){
      const pose=face({expression,intensity});
      for(const key in rest){
        let end=full[key];
        // Account for Kairyu reaching full closure before the last sample.
        if(key.startsWith('eye')&&name!=='neutral')end=1+(expressions[name][key]-1)*profiles[id].gain;
        const expected=rest[key]+(end-rest[key])*intensity;
        assert(Math.abs((key.startsWith('eye')?Math.max(0,expected):expected)-pose[key])<1e-9,id+' '+expression+' '+key);
      }
    }
    for(const gaze of Object.keys(directions)){
      const cue={expression,gaze,blink:{eye:'left'}};
      const mid=face(cue,.07),start=face(cue);
      assert.equal(mid.eyeL,0);assert.equal(mid.eyeR,start.eyeR);
      assert.deepEqual(face(cue,.24),start);
      assert(Object.values(mid).every(Number.isFinite));
    }
  }
  for(const mouth of Object.keys(mouths)){
    const a=face({expression:'soft_smile'}),b=face({expression:'soft_smile',mouth});
    assert.equal(a.cornerL,b.cornerL);assert.equal(a.eyeR,b.eyeR);
  }
  const cues=[{expression:'serious'},{at:.5,reaction:'afraid',duration:.5}];
  assert.deepEqual(face(cues,.4),face(cues,1.1));
  assert.notDeepEqual(face(cues,.4),face(cues,.7));
  const at=face(acting,4.14);face(acting,9.2);assert.deepEqual(face(acting,4.14),at);
  for(const [from,to] of [['neutral','soft_smile'],['soft_smile','neutral'],['neutral','serious'],['serious','surprised'],
    ['surprised','worried'],['worried','sad'],['neutral','determined']]){
    const seq=[{expression:from},{at:.5,expression:to,transition:.5}];
    for(const key of ['eyeL','eyeR','cornerL','browR','open']){
      const a=face(seq,.5)[key],b=face(seq,1)[key];
      assert(Math.abs(face(seq,.75)[key]-(a+b)/2)<.02);
    }
  }
}
console.log('Face contract, timing, speech layering, identity and motion checks passed');
