import {Euler,Quaternion,Vector3,MathUtils} from 'three';
import {evaluateFace} from './performance.mjs';

const {clamp,lerp,degToRad}=MathUtils;
const ease=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)};

// Absolute seconds and independent keyed channels. Hold the last key on either side.
function track(keys,t){
  const i=keys.findIndex(k=>k[0]>t);
  if(i<0)return keys.at(-1).slice(1);
  if(!i)return keys[0].slice(1);
  const [a,...p]=keys[i-1],[b,...q]=keys[i];
  return p.map((x,j)=>lerp(x,q[j],ease((t-a)/(b-a))));
}

// Vowel families give width, aperture and rounding. RMS supplies the actual rhythm.
const vowels={a:[2.11,.84,.06],e:[2.32,.51,.04],o:[1.47,.72,.68],u:[1.41,.52,.73]};
export function articulate(pose,line,seconds){
  const t=seconds-line.from/30,f=t*30-.5;
  if(t<0||seconds>=line.to/30)return pose;
  const read=i=>line.envelope[i]??0;
  const smooth=i=>.22*read(i-1)+.53*read(i)+.25*read(i+1);
  const i=Math.floor(f),energy=lerp(smooth(i),smooth(i+1),f-i);
  let [width,height,round]=[1.95,.71,.24],seal=0;
  for(const word of line.words??[]){
    if(t<word.at-.06)break;
    const w=ease((t-word.at+.06)/.12);
    const [x,y,z]=vowels[word.vowel];
    width=lerp(width,x,w);height=lerp(height,y,w);round=lerp(round,z,w);
    if(word.closed)seal=Math.max(seal,1-ease(Math.abs(t-word.at)/.055));
  }
  const jaw=clamp((energy-.045)*1.38,0,1)*(1-seal);
  const shape=ease(jaw*2.4);
  // Preserve emotional corners, teeth and the actor's resting aperture in pauses.
  pose.width=lerp(pose.width,width,shape*.85);
  pose.round=lerp(pose.round,round,shape);
  pose.open=lerp(pose.open,height,jaw);
  const reveal=ease((pose.open-.23)/.23)*shape;
  pose.tongue=Math.max(pose.tongue,.23*reveal);
  // Keep the enamel band continuous on the pixel grid at partial openings.
  pose.enamel=(1-round)*ease((pose.open-.35)/.23);
  return pose;
}

// Call after the body mixer with an unmodified local pose for this frame.
// Only write head rotation. Read both actors' eye positions after applying both turns.
export function createSpeaker(actor,{head,face},score,speech){
  const eyeOffset=new Vector3(0,.18,.21);
  const offset=new Quaternion(),euler=new Euler(),eye=new Vector3(),local=new Vector3();
  const lines=speech.filter(c=>c.actor===actor);
  return {
    turn(t,base){
      const [yaw,pitch,roll]=track(score.head,t);
      euler.set(degToRad(pitch),degToRad(yaw),degToRad(roll),'YXZ');
      head.quaternion.copy(base).multiply(offset.setFromEuler(euler));
      return head.localToWorld(eye.copy(eyeOffset));
    },
    perform(t,target){
      const p=evaluateFace(actor,score.face,t);
      const [l,r]=track(score.brows,t);
      p.browL+=l;p.browR+=r;
      // Compute the residual partner direction in the animated head's frame.
      const [contact]=track(score.contact,t);
      head.worldToLocal(local.copy(target)).sub(eyeOffset);
      const yaw=Math.atan2(local.x,local.z);
      const pitch=Math.atan2(local.y,Math.hypot(local.x,local.z));
      p.x=lerp(p.x,clamp(yaw*.91,-.85,.85),contact);
      p.y=lerp(p.y,clamp(pitch*1.8,-.55,.55),contact);
      const line=lines.find(c=>t>=c.from/30&&t<c.to/30);
      if(line)articulate(p,line,t);
      return face.drawPose(p);
    }
  };
}
