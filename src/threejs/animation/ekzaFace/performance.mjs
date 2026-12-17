// Seconds on the scene clock. Left and right refer to the actor.
// Openness, brow height, inner-end lift, mouth width, opening, corners,
// then independent overrides. Lengths use original head texels.
const pose=(eye,lift,tilt,width,open,corner,extra={})=>({
  eyeL:eye,eyeR:eye,browL:lift,browR:lift,angleL:tilt,angleR:tilt,
  width,open,cornerL:corner,cornerR:corner,teeth:0,tongue:0,
  round:0,tear:0,tension:0,arch:0,iris:1,...extra
});
export const expressions={
  neutral:pose(.94,-.01,-.075,1.76,0,0,{tension:.14,arch:.025,iris:1.02}),
  soft_smile:pose(.89,.02,.04,2.45,.02,.32,{cornerR:.2}),
  happy:pose(.69,.1,.07,2.88,.56,.43,{teeth:.33,tongue:.23,arch:.13}),
  serious:pose(.78,-.12,-.15,1.97,0,-.045,{tension:.5}),
  angry:pose(.76,-.06,-.37,2.48,.41,-.23,{teeth:.92,tension:1}),
  sad:pose(.58,.04,.31,1.87,.05,-.33,{angleL:.25}),
  surprised:pose(1.41,.23,.03,1.24,.86,0,{round:.86,iris:.77,tongue:.16}),
  worried:pose(1.03,.03,.23,2.02,.27,-.17,{eyeL:.86,browL:.08,cornerL:-.28}),
  afraid:pose(1.3,.09,.29,1.78,.46,-.27,{iris:.64,teeth:.4,eyeL:1.17,cornerL:-.15}),
  pain:pose(0,-.04,.24,2.37,.48,-.33,{eyeL:.12,arch:.17,teeth:.8,angleR:.38,cornerL:.03}),
  annoyed:pose(.48,-.12,-.03,1.91,0,-.19,{cornerL:.05,angleR:-.23,browL:.1,eyeL:.68}),
  confused:pose(.64,-.06,-.14,1.61,.24,-.08,{eyeR:1.12,browR:.24,angleR:.18,cornerR:.12,cornerL:-.31}),
  suspicious:pose(.33,-.14,-.16,1.66,0,-.03,{eyeL:.49,angleL:.03,browL:-.19,tension:.56,cornerL:-.17}),
  tired:pose(.31,-.05,.08,1.63,.18,-.1,{eyeL:.21,browL:-.14,cornerR:-.18}),
  determined:pose(.61,-.12,-.27,2.48,.11,.075,{cornerR:.005,tension:.9,eyeR:.74}),
  laughing:pose(0,.14,.1,3.22,1.19,.47,{teeth:.29,tongue:.32,arch:.34}),
  crying:pose(0,.07,.33,2.24,.57,-.42,{arch:-.13,tear:1,tongue:.25}),
  panicked:pose(1.46,.13,.27,2.49,1.22,-.14,{round:.62,teeth:.22,tongue:.28,iris:.49,angleR:.09,browL:.04})
};
export const library=Object.keys(expressions).map((name,i)=>({
  id:'E'+String(i+1).padStart(2,'0')+'_'+name.toUpperCase(),name,status:'PENDING_HUMAN_REVIEW'
}));
export const profiles={
  'asakura-yuu':{gain:1,lift:1,smile:.9,neutral:expressions.neutral},
  'tachibana-kairyu':{gain:1.08,lift:1.28,smile:1.12,
    neutral:pose(1.04,.025,-.025,1.98,0,0,{eyeR:1,browR:.065,angleL:-.06,iris:.97,arch:.02})}
};
export const mouths={closed:[1.9,0],open:[1.94,.72],wide:[2.92,.62],rounded:[1.16,.82,.86],narrow:[1.28,.21],relaxed:[1.85,.14]};
export const directions={forward:[0,0],center:[0,0],left:[1,0],right:[-1,0],up:[0,1],down:[0,-1]};
const sat=x=>Math.min(1,Math.max(0,x));
const ease=x=>sat(x)**2*(3-2*sat(x));
const mix=(a,b,t)=>a+(b-a)*sat(t);
function blend(a,b,t){
  const p={...a};
  for(const key of Object.keys(a))if(key in b)p[key]=mix(a[key],b[key],t);
  return p;
}
export function expressionPose(actor,c){
  const base=profiles[actor].neutral;
  const name=(c.expression??'neutral').toLowerCase().replace(/^e\d\d_/,'');
  if(!Object.hasOwn(expressions,name))throw Error('Unknown expression '+name);
  return blend(base,name==='neutral'?base:expressions[name],c.intensity??1);
}
function gaze(value){
  const point=typeof value==='string'?directions[value]:value.direction?directions[value.direction]:[value.x??0,value.y??0];
  if(!point)throw Error('Unknown gaze');
  return {x:point[0],y:point[1]};
}
export function blinkAt(elapsed,duration=.18){
  const t=elapsed/duration;
  return t<0||t>=1?0:t<.36?ease(t/.36):1-ease((t-.42)/.58);
}
// Evaluate from the original cues on every seek. A cue may own just one layer.
export function evaluateFace(actor,face,seconds=0){
  const profile=profiles[actor];
  if(!profile)throw Error('No approved voxel face for '+actor);
  let p=profile.neutral,look={x:0,y:0},blinkL=0,blinkR=0;
  const events=Array.isArray(face)?face:[face??{}];
  for(const c of events){
    const dt=seconds-(c.at??0);
    if(dt<0)continue;
    const w=c.transition?ease(dt/c.transition):1;
    if(c.expression)p=blend(p,expressionPose(actor,c),w);
    if(c.gaze)look=blend(look,gaze(c.gaze),w);
    if(c.controls)p=blend(p,c.controls,w);
    if(c.blink){
      const b=c.blink,amount=blinkAt(dt,b.duration)*(b.amount??1);
      if(b.eye!=='right')blinkL=Math.max(blinkL,amount);
      if(b.eye!=='left')blinkR=Math.max(blinkR,amount);
    }
  }
  for(const c of events){
    const t=seconds-(c.at??0);
    if(c.reaction&&t>=0&&t<c.duration){
      const fade=c.transition||.12;
      p=blend(p,expressionPose(actor,{expression:c.reaction,intensity:c.intensity}),ease(t/fade)*ease((c.duration-t)/fade));
    }
  }
  // Articulation owns aperture, width and rounding only. Corners retain emotion.
  for(const c of events)if(c.mouth&&seconds>=(c.at??0)){
    const t=seconds-(c.at??0),fade=c.transition||0;
    const w=(c.weight??1)*(fade?ease(t/fade):1)*(c.duration==null?1:fade?ease((c.duration-t)/fade):Number(t<c.duration));
    const [width,open,round=0]=mouths[c.mouth];
    p=blend(p,{width,open,round},w);
  }
  const result={...p,...look};
  for(const side of ['L','R']){
    const blink=side==='L'?blinkL:blinkR;
    result['eye'+side]=Math.max(0,1+(p['eye'+side]-1)*profile.gain)*(1-sat(blink));
    result['brow'+side]*=profile.lift;
    result['angle'+side]*=profile.gain;
    result['corner'+side]*=p['corner'+side]>0?profile.smile:profile.gain;
  }
  return result;
}
