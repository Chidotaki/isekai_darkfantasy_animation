import {T,E,pose,v,q,deg} from './common.mjs';
import {sequences} from '../seamless/motion.mjs';
const pi=Math.PI, sin=Math.sin, cos=Math.cos,clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>.5-.5*cos(pi*clamp(x));
const rot=(axis,a)=>new T.Quaternion().setFromAxisAngle(new T.Vector3().setComponent(axis,1),a*deg);
const X=a=>rot(0,a),Y=a=>rot(1,a),Z=a=>rot(2,a);
function put(p,name,quat){p.setLocalQuat(p.indexOf(name),quat.toArray())}

// Shape-preserving cubic interpolation with a common derivative across
// breakdowns. Only reversals and held channels have zero interior velocity.
function sample(keys,t){
 const j=Math.max(1,keys.findIndex(k=>k[0]>=clamp(t))),i=j-1;
 const h=keys[j][0]-keys[i][0],u=clamp((t-keys[i][0])/h);
 return keys[i].slice(1).map((a,c)=>{
  const b=keys[j][c+1];
  const slope=k=>(keys[k+1][c+1]-keys[k][c+1])/(keys[k+1][0]-keys[k][0]);
  const m=k=>{
    if(!k||k===keys.length-1)return 0;
    const l=slope(k-1),r=slope(k);
    return l*r<=0?0:2*l*r/(l+r);
  };
  return a+(b-a)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*m(i)-u*m(j));
 });
}
// Single-pass inverse of the V2 leg in its heading frame. No solver memory.
// Targets are ankle centres. Flight and swing phases supply their own height.
function leg(p,side,target,heading,pitch=0){
 const a='Thigh_'+side,b='Calf_'+side,c='Foot_'+side;
 const len=n=>-p.getLocalPos(p.indexOf(n))[1],l=len(b),r=len(c);
 const d=target.clone().sub(v(p.getWorldPos(a))).applyQuaternion(Y(-heading));
 const knee=Math.acos(Math.min(1,Math.max(-1,(d.lengthSq()-l*l-r*r)/(2*l*r))));
 const pitch0=-Math.atan2(d.z,Math.hypot(d.x,d.y))-Math.atan2(r*sin(knee),l+r*cos(knee));
 const thigh=Y(heading).multiply(Z(Math.atan2(d.x,-d.y)/deg)).multiply(X(pitch0/deg));
 put(p,a,q(p.getWorldQuat('Hips')).invert().multiply(thigh));
 put(p,b,X(knee/deg));
 put(p,c,thigh.multiply(X(knee/deg)).invert().multiply(Y(heading)).multiply(X(pitch)));
 p.evaluateFK(true);
}
// u, grip orbit azimuth / elevation / elbow aperture, blade bank / pitch / roll,
// pelvis yaw, total torso yaw, lean, lateral weight, lowering, free arm, gaze.
const hold=[-10,8,18,4,24,-4,0,4,4,-.01,.025,7,2];
const raised=[-12,70,48,15,6,-9,-5,-12,6,-.02,.055,-19,1];
const arcs={
 S1:{name:'Horizontal',direction:[1,0,0],normal:[0,1,0],keys:[
 [0,...raised],[.26,-103,82,54,60,6,-8,-22,-58,5,-.062,.082,-41,0],
 [.39,-134,94,39,82,2,-4,-19,-64,4,-.044,.09,-53,3],
 [.50,-83,92,25,89,0,0,1,-26,6,.002,.082,-31,8],
 [.61,-12,86,15,92,0,1,21,31,8,.049,.073,9,15],
 [.73,39,75,26,96,3,5,25,64,11,.064,.095,31,20],
 [.82,43,66,36,86,7,6,22,59,10,.051,.086,26,18],
 [1,13,39,41,41,14,0,11,28,6,.017,.05,-11,8]]},
 S2:{name:'Descending diagonal',direction:[.76,-.65,0],normal:[.65,.76,0],keys:[
 [0,...raised],[.25,-38,113,48,-19,0,-12,-16,-43,-6,-.05,.055,-54,-5],
 [.40,-49,115,38,-20,-5,-8,-11,-47,-5,-.037,.046,-64,-2],
 [.51,-27,87,25,15,3,-6,8,-4,3,.012,.063,-37,5],
 [.63,6,39,14,56,24,0,22,39,17,.047,.118,21,18],
 [.74,41,20,28,49,31,5,20,55,21,.058,.134,38,24],
 [1,19,43,40,21,18,0,8,26,9,.023,.068,-6,10]]},
 S3:{name:'Vertical descent',direction:[0,-1,0],normal:[1,0,0],keys:[
 [0,...raised],[.27,-9,142,61,-9,-8,-6,-9,-19,-9,-.023,.043,-52,-6],
 [.40,-4,158,49,-5,-6,-4,-5,-13,-12,-.01,.034,-68,-8],
 [.51,3,105,23,0,0,0,6,6,1,.005,.061,-32,4],
 [.61,6,40,12,1,21,0,12,16,17,.015,.12,12,15],
 [.70,8,10,19,0,31,-4,12,18,24,.015,.141,31,23],
 [.79,7,13,29,-4,28,-6,10,17,21,.014,.127,22,21],
 [1,2,47,42,-10,16,-6,5,9,9,0,.058,-9,7]]},
 S4:{name:'Rising diagonal',direction:[.74,.67,0],normal:[-.67,.74,0],keys:[
 [0,...hold],[.25,-42,14,42,-14,31,-9,-18,-43,17,-.053,.124,21,12],
 [.39,-65,18,37,-13,32,-7,-16,-45,21,-.049,.137,35,10],
 [.50,-32,44,18,6,22,-3,3,-12,12,-.004,.098,13,4],
 [.61,12,85,15,28,6,0,19,30,-2,.04,.047,-25,-8],
 [.72,43,98,30,55,0,3,24,52,-9,.054,.052,-52,-15],
 [.82,49,91,39,52,0,1,21,48,-7,.046,.044,-46,-11],
 [1,27,71,42,17,8,-5,10,24,4,.01,.058,-14,1]]}
};
arcs.S6={...arcs.S2,name:'Continuous take',keys:[[0,...hold],[.13,...hold],
 ...arcs.S2.keys.map(([u,...a])=>[.28+u*.72,...a])]};
const carry=[-41,39,34,3,15,-6,-5,-19,4,-.035,.049,-20,3];
const weapons={
 W1:[[0,...hold],[.55,-13,12,21,8,22,-5,-4,1,5,-.028,.038,4,1],[1,...hold]],
 W2:[[0,...hold],[.36,...carry],[.78,10,51,45,14,8,-8,9,21,6,.032,.051,-3,7],[1,8,34,36,13,15,-5,6,15,4,.01,.04,-9,4]],
 W3:[[0,...hold],[.25,...carry],[.75,...raised],[1,-10,67,46,12,8,-8,-4,-10,5,-.015,.048,-16,2]],
 W4:[[0,...raised],[.32,-31,63,35,-24,22,9,-9,-19,7,-.03,.05,-17,0],
  [.72,-14,74,49,54,-9,-16,3,4,3,.01,.043,-6,2],[1,...raised]]};
weapons.S0=weapons.W4;
export const studies=[
 ...['Elbow and wrist','Knee and ankle','Shoulder and torso','Compound pose'].map((name,i)=>({id:'D'+(i+1),name})),
 ...['Walk','Run','Crouch and rise','Jump and land','Quarter turn'].map((name,i)=>({id:'L'+(i+1),name})),
 ...['Quiet hold','Reposition','Raise','Compound wrist'].map((name,i)=>({id:'W'+(i+1),name})),
 {id:'S0',name:'Grasp frame'},...Object.entries(arcs).map(([id,a])=>({id,name:a.name})),
 {id:'old',name:'34.1 controls'}].map(s=>({...s,duration:({L1:2.2,L2:1.4,L3:2,L4:1.8,L5:2,S6:2.6})[s.id]??1.6,plane:arcs[s.id],prop:/^[WS]|old/.test(s.id)}));
const pair=[['R',-1],['L',1]];
function propPose(rig,id,u,yaw){
 const [az,lift,elbow,bank,pitch,roll,hip,chest,lean,shift,drop,free,gaze]=sample(arcs[id]?.keys??weapons[id],u);
 const scale=rig.metadata.scale,heading=Y(yaw);
 const root=v([shift,-drop,drop*.25]).multiplyScalar(scale).applyQuaternion(heading);
 const p=pose(rig,{Root:[0,yaw],Hips:[0,hip],Spine:[lean*.44,(chest-hip)*.42],
  Chest:[lean*.56,(chest-hip)*.58],Head:[gaze-lean,-chest*.68],
  UpperArm_L:[free,6,24+Math.abs(free)*.26],Forearm_L:[-30+free*.32]},root.toArray());
 for(const [s,sign] of pair)leg(p,s,v([sign*.181,.078,sign*.086]).multiplyScalar(scale).applyQuaternion(heading),yaw+sign*8);
 // Reach coordinates in the actor frame. Bank is divided between upper
 // arm and wrist, leaving a pure hinge in the deformation region.
 const orbit=heading.clone().multiply(Y(az)).multiply(X(-lift));
 const upper=orbit.clone().multiply(Y(bank*.69)).multiply(X(elbow));
 const intended=orbit.clone().multiply(Y(bank)).multiply(X(pitch)).multiply(Z(roll));
 const fore=upper.clone().multiply(X(-elbow));
 const grip=v(p.getWorldPos('UpperArm_R'));
 for(const [frame,bone] of [[upper,'Forearm_R'],[fore,'Hand_R'],[intended,'Weapon_R']])
  grip.add(v(p.getLocalPos(p.indexOf(bone))).applyQuaternion(frame));
 put(p,'UpperArm_R',q(p.getWorldQuat('Chest')).invert().multiply(upper));
 put(p,'Forearm_R',X(-elbow));put(p,'Hand_R',fore.invert().multiply(intended));p.evaluateFK(true);
 return {p,intent:{grip:grip.toArray(),orientation:intended.toArray()}};
}
export function evaluate(rig,id,u,yaw=0){
 if(id==='old')return {p:pose(rig,sequences.find(s=>s.id==='slash').sample(u*1.6).angles)};
 if(arcs[id]||weapons[id])return propPose(rig,id,u,yaw);
 const w=sin(pi*u)**2,t=2*pi*u,a=sin(t);
 const angles={UpperArm_R:[4,0,-13],UpperArm_L:[4,0,13],Forearm_R:[-13],Forearm_L:[-13]};
 const scale=rig.metadata.scale;
 let root=[0,-.022,0],air=0,turn=0;
 const feet=[];
 if(id==='D1')Object.assign(angles,{UpperArm_R:[-34*w,0,-27],Forearm_R:[-120*w],Hand_R:[24*a,38*sin(t*2),-12*w]});
 if(id==='D2')Object.assign(angles,{Thigh_R:[-25-48*w,0,-10],Calf_R:[46+74*w],Foot_R:[-21-4*w-21*a*w,0,16*sin(2*t)*w]});
 if(id==='D3')Object.assign(angles,{UpperArm_R:[-45*a,47*a,-12-122*w],Spine:[9*w,22*a],Chest:[7*w,23*a],Head:[-10*w,-26*a]});
 if(id==='D4')Object.assign(angles,{Spine:[13*w,16*w],Chest:[9*w,24*w],UpperArm_R:[-58*w,11*w,-31],Forearm_R:[-84*w],Hand_R:[14*w,22*a],UpperArm_L:[33*w,0,38*w],Head:[-14*w,-25*w]});
 if(id==='L1'||id==='L2'){
  const run=id==='L2',stride=run?1.34:.77,stance=run?.32:.53;
  const ph=u*2,cycle=ph%.5,flight=run?clamp((cycle-stance)/(.5-stance)):0;
  air=run?.048*4*flight*(1-flight):0;
  root=[.021*sin(2*pi*(ph+.1)),(run?-.104:-.066)+(run?.031:-.014)*cos(4*pi*(ph-stance/2))*(run?-1:1),stride*(ph-1)];
  const swing=cos(2*pi*ph);
  Object.assign(angles,{Chest:[run?14:5,12*swing],Hips:[0,-6*swing],Head:[run?-11:-4,-5*swing]});
  for(const [s,sign] of pair){
   const z=ph+(sign===1?.5:0),f=z%1,r=clamp((f-stance)/(1-stance));
   const h=sin(pi*r)**2,pitch=(run?29:17)*sin(2*pi*r)*sin(pi*r);
   const footZ=root[2]+stride*(stance/2-f+ease(r));
   feet.push([s,[sign*.123,.078+(run?.124:.094)*h+.105*Math.abs(sin(pitch*deg)),footZ],0,pitch]);
   angles['UpperArm_'+s]=[-sign*(run?42:24)*swing+(run?22:6),0,sign*(run?15:8)];
   angles['Forearm_'+s]=[run?-77+sign*10*a:-19+sign*7*swing];
  }
 }else if(id==='L5'){
  turn=90*ease((u-.08)/.83);root=[.035*a,-.058,0];
  angles.Root=[0,turn];angles.Head=[0,26*w];angles.Chest=[3,12*w];
  for(const [s,sign] of pair){
   const phase=clamp((u-(sign>0?.07:.46))/.41),h=sin(pi*phase)**2,angle=90*ease(phase);
   feet.push([s,v([sign*.158,.078+.119*h,0]).applyQuaternion(Y(angle)).toArray(),angle,0]);
   angles['UpperArm_'+s]=[sign*25*a,0,sign*17];
  }
 }else{
  const f=clamp((u-.36)/.3),jump=id==='L4';
  const depth=jump?(ease(u/.22)-ease((u-.22)/.14)+.86*(ease((u-.66)/.11)-ease((u-.77)/.23))):id==='L3'?ease(u/.41)-ease((u-.56)/.44):id==='D4'?.54*w:0;
  // Ease the derivative over the last fraction of takeoff and landing.
  const edge=clamp(Math.min(f,1-f)/.14);
  air=jump?1.28*f*(1-f)*edge*(2-edge):0;
  root=[0,-.023-.213*depth+1.03*air,-.09*depth];
  if(jump||id==='L3'){
   angles.Spine=[17*depth];angles.Chest=[16*depth];angles.Head=[-25*depth];
   for(const [s,sign] of pair)angles['UpperArm_'+s]=[(jump?47:-74)*depth-327*air,0,sign*(12+45*air)];
  }
  for(const [s,sign] of pair)if(!angles['Calf_'+s])feet.push([s,[sign*.146,.078+air,-.23*air],sign*5,0]);
 }
 const p=pose(rig,angles,root.map(x=>x*scale));
 for(const [s,point,heading,pitch] of feet)leg(p,s,v(point).multiplyScalar(scale),heading,pitch);
 return {p,air:air*scale};
}
