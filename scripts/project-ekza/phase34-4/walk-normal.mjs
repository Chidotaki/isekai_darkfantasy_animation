import {E,q,deg,T} from '../phase34-2/common.mjs';
import {clips} from './library.mjs';
import {B,distance,move,orient,pitch,fitContact,exportWalk} from './walk.mjs';

// Local offsets on the measured Woodplank cycle at 60 samples/s. Straighten
// the loaded knee, let the heel arrive earlier and ease the toe roll.
const curve=(id,keys)=>new E.AnimCurve({id,keyframes:keys.map(([t,a])=>E.makeKeyframe(t,a*deg))});
const extend=curve('load',[[0,5],[5,3],[14,11],[20,8],[25,4],[30,4],[36,0],[49,0],[58,5]]);
const boot=curve('roll',[[0,-4],[6,-1],[14,0],[19,-3],[24,-10],[27,-9],[31,2],[37,0],[51,0],[58,-4]]);
const prepared=B.map((p,i)=>{
  // Retain a small amount of the measured cadence, with equal travel per step.
  const j=i%29;
  const residual=(B[j].getLocalPos(0)[2]+B[j+29].getLocalPos(0)[2]-B[29].getLocalPos(0)[2])/2-j*distance/58;
  const pose=move(p,i*distance/58+.07*residual);
  const opposite=B[(i+29)%58];
  for(const side of 'RL'){
    const other=side==='R'?'L':'R';
    // Average the source's two sagittal leg performances half a cycle apart.
    for(const name of ['Thigh','Calf','Foot']){
      const joint=name+'_'+side;
      const a=q(p.getWorldQuat(joint)),b=q(opposite.getWorldQuat(name+'_'+other));
      orient(pose,joint,a.slerp(b,.5));
    }
    const t=(i+(side==='L'?29:0))%58,open=extend.evaluate(t);
    const ankle=q(pose.getWorldQuat('Foot_'+side)),shin=q(pose.getWorldQuat('Calf_'+side));
    orient(pose,'Thigh_'+side,pitch(open/2).multiply(q(pose.getWorldQuat('Thigh_'+side))));
    orient(pose,'Calf_'+side,pitch(-open/2).multiply(shin));
    orient(pose,'Foot_'+side,pitch(boot.evaluate(t)).multiply(ankle));
    // Reduce the high bent-elbow action for a relaxed unarmed delivery.
    for(const [name,weight] of [['UpperArm_',.73],['Forearm_',.43]]){
      const k=p.indexOf(name+side);
      pose.setLocalQuat(k,new T.Quaternion().slerp(q(p.getLocalQuat(k)),weight).toArray());
    }
    pose.evaluateFK(true);
  }
  return pose;
});
const normal=fitContact(prepared,[[0,31],[29,60]]);
if(process.argv.includes('--carry')){
  // Compare the existing right-arm-only scene mask without editing the unarmed poses.
  const carry=clips.M14.poses[0];
  const armed=normal.map(p=>{
    const held=p.clone();
    for(const name of Object.keys(E.RIGHT_ARM_MASK)){
      const i=p.indexOf(name);
      held.setLocalQuat(i,q(carry.getLocalQuat(i)).slerp(q(p.getLocalQuat(i)),name==='Weapon_R'?0:.5).toArray());
    }
    held.evaluateFK(true);
    return held;
  });
  await exportWalk('carry',armed,true);
}else await exportWalk('walk-experiment',normal);
