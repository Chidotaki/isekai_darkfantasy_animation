// Private comparison only. Moo-Ack control called "foot" is not the
// deformed ankle. The source has a single lower-leg block down to the sole.
import {walkStudy} from './correction.mjs';
import {E,q} from '../phase34-2/common.mjs';
import {rig,surface,shift} from './library.mjs';
import {exportWalk,orient,fitContact} from './walk.mjs';
const {study}=walkStudy();
const poses=study.rows.map((r,i)=>{
  const p=new E.PoseBuffer(rig),rot=key=>q(r[key][1]);
  const hip=r.hips[0],root=r.MAIN[0];
  p.setLocalPos(0,[0,0,i*1.16/60]);
  p.setLocalPos(1,[hip[0]*.74,.624,(hip[2]-root[2]-.05)*.74]);
  p.evaluateFK(true);
  orient(p,'Hips',rot('hips'));
  orient(p,'Spine',rot('hips').slerp(rot('upperBody'),.5));
  orient(p,'Chest',rot('upperBody'));
  orient(p,'Head',rot('neck'));
  for(const s of 'RL'){
    for(const [bone,key] of Object.entries({UpperArm:'upper',Forearm:'lower',Thigh:'thigh',Calf:'shin'}))
      orient(p,bone+'_'+s,rot(key+'.'+s));
  }
  shift(p,-Math.min(...surface(p).feet.map(f=>f.floor)));
  return p;
});
await exportWalk('moo',fitContact(poses,[[0,30],[30,60]]));
