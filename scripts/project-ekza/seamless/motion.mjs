import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as E from '../../../packages/ekza-engine/dist/index.js';
import {T,out,rigs,bake,loadCPU,player,pose} from './fixtures.mjs';

const pi=Math.PI;
const ease=t=>.5-.5*Math.cos(pi*Math.max(0,Math.min(1,t)));
const mix=(a,b,t)=>a+(b-a)*t;
function gait(t,run){
  const cycle=run?.70:1.06;
  const phase=2*pi*t/cycle;
  const angles={Chest:[run?12:4,9*Math.cos(phase)],Head:[run?-9:-3,-4*Math.cos(phase)],
    Hips:[0,-5*Math.cos(phase),2*Math.sin(phase)]};
  for(const [side,sign] of [['R',1],['L',-1]]){
    const q=phase+(sign===1?0:pi);
    const swing=Math.max(0,-Math.sin(q));
    const knee=7+(run?88:49)*swing**1.6+(run?24:10)*Math.max(0,Math.sin(q));
    const thigh=-(run?44:26)*Math.cos(q)-knee*.55-(run?6:0);
    angles['Thigh_'+side]=[thigh,0,-sign*3];
    angles['Calf_'+side]=[knee];
    angles['Foot_'+side]=[Math.max(-32,Math.min(29,-thigh-knee+15*swing))];
    angles['UpperArm_'+side]=[(run?45:24)*Math.cos(q)+(run?22:4),0,-sign*(run?12:6)];
    angles['Forearm_'+side]=[run?-78-12*Math.sin(q):-16-8*Math.sin(q)];
  }
  return {angles,z:(run?2.75:1.39)*t,air:run?.075*Math.max(0,Math.cos(2*phase))**2:0};
}
function body(t){
  const depth=ease(t/.85)-ease((t-1.12)/.85);
  const jump=ease((t-2.05)/.36)-ease((t-2.41)/.22)+.74*(ease((t-3.12)/.23)-ease((t-3.35)/.47));
  const flight=Math.max(0,Math.min(1,(t-2.63)/.49));
  const bend=depth+0.64*jump, air=1.76*flight*(1-flight);
  const turn=ease((t-3.94)/1.95);
  const step=Math.sin(turn*6*pi);
  const angles={Root:[0,360*turn],Chest:[20*bend,12*Math.sin(turn*2*pi)],Spine:[14*bend],
    Head:[-26*bend,14*Math.sin(turn*2*pi)]};
  for(const [side,s] of [['L',1],['R',-1]]){
    const lift=Math.max(0,step*s);
    angles['Thigh_'+side]=[-4-73*bend-22*lift-27*air,0,s*(4+6*bend)];
    angles['Calf_'+side]=[8+97*bend+32*lift+52*air];
    angles['Foot_'+side]=[-4-24*bend-10*lift-16*air];
    angles['UpperArm_'+side]=[-6-68*depth+42*jump-200*air,0,s*(8+22*air)];
    angles['Forearm_'+side]=[-12-24*bend-20*air];
  }
  return {angles,air};
}
// Single-performer prop studies. Both playback speeds sample the same key poses.
const keys=[
  [0, -13,-32, -14,-9,-14,-24,  4,  0],
  [.29,-24,-48,-34,-12,-22,-43,  6,-12],
  [.50,-19,-42,-53,-23,-34,-36,-10, -9],
  [.68, 22, 28,-63, 24,-18,-18,  8, 16],
  [.83, 31, 37,-41, 35, -9,-26, 16, 21],
  [1,    9, 14,-26, 10,-15,-36,  8,  8],
];
function sample(keys,u){
  const j=keys.findIndex(k=>k[0]>=u);
  if(j<1)return keys[j===0?0:keys.length-1];
  const a=keys[j-1],b=keys[j];
  return a.map((x,i)=>mix(x,b[i],ease((u-a[0])/(b[0]-a[0]))));
}
function prop(t,draw){
  const [_,hip,chest,arm,yaw,roll,elbow,wrist,twist]=sample(draw?[
    [0,9,8,30,-10,-10,-18,12,0],[.22,11,14,24,-18,-17,-28,9,-6],
    [.56,-6,-14,-12,-21,-32,-54,-8,-10],[.85,-10,-23,-38,-13,-28,-58,-13,-26],
    [1,-9,-19,-28,-10,-20,-54,-9,-12]]:keys,t);
  return {angles:{Hips:[0,hip],Spine:[6,chest*.42],Chest:[5,chest*.58],Head:[-7,-(hip+chest)*.65],
    UpperArm_R:[arm,yaw,roll],Forearm_R:[elbow],Hand_R:[wrist,twist,3],
    UpperArm_L:[-18,-14,27],Forearm_L:[-47],Thigh_R:[-14,0,-12],Calf_R:[23],Foot_R:[-9],
    Thigh_L:[-9,0,12],Calf_L:[18],Foot_L:[-9]}};
}
export const sequences=[
  {id:'walk',frames:96,title:'Walk',angle:-55,actor:'Yuu',caption:()=> 'Walk  /  tracking view',sample:t=>gait(t,false)},
  {id:'run',frames:84,title:'Run',angle:-67,actor:'Kairyu',caption:()=> 'Run  /  tracking view',sample:t=>gait(t,true)},
  {id:'body',frames:180,title:'Whole-body range',angle:-38,actor:'Yuu',caption:i=>i<33?'Deep crouch':i<61?'Rise':i<94?'Jump':i<118?'Landing':'360° turn',sample:body},
  {id:'draw',frames:90,title:'Draw and raise',angle:-33,actor:'Kairyu',prop:true,caption:()=> 'Draw from low carry  /  raise',sample:t=>prop(t/3,true)},
  {id:'slash',frames:144,title:'One arc, two playback speeds',angle:-34,actor:'Yuu',prop:true,caption:i=>i<96?'Slow  /  0.5×':'Normal  /  1×',sample:t=>prop(t<3.2?t/3.2:(t-3.2)/1.6,false)},
];
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const metrics={};
  for(const seq of sequences){
    const source=rigs[seq.actor==='Yuu'?0:1],target=E.seamlessRig(source);
    const times=Array.from({length:seq.frames},(_,i)=>i/30);
    const series=times.map(t=>{
      const {angles,z=0,air=0}=seq.sample(t);
      const frame=pose(source,angles,[0,0,z]);
      // Define authoring height from both support surfaces ONCE, then pass
      // exactly the same root translation to the two unassisted control tracks.
      const v2=E.retargetSeamless(frame,target);
      const floor=Math.min(...['L','R'].map(s=>E.evaluateFootSoleGeometry(v2,s).minCornerY));
      frame.setLocalPos(0,[0,air-floor,z]);frame.evaluateFK(true);
      return frame;
    });
    const result={};
    for(const [variant,rig] of [['rigid',source],['bevel',target]]){
      const file=out+'/'+seq.id+'-'+variant+'.glb';
      await bake(rig,series,times,file);
      const gltf=await loadCPU(file),seek=player(gltf);
      const frames=[];
      for(const [i,t] of times.entries()){
        seek(t);
        const audit=E.inspectSkinnedSurface(T,gltf.scene);
        const wrist=gltf.scene.getObjectByName('Hand_R'),ankle=gltf.scene.getObjectByName('Foot_R');
        for(const b of rig.bones){
          const q=gltf.scene.getObjectByName(b.name).quaternion.clone().normalize();
          const expected=new T.Quaternion().fromArray(series[i].getLocalQuat(b.index));
          if(q.angleTo(expected)>.0001)throw Error('Unexpected FK difference at '+i+' '+b.name);
        }
        frames.push({i,lowest:audit.lowest,intersections:seq.prop?audit.intersections:null,
          wrist:wrist.quaternion.toArray(),ankle:ankle.quaternion.toArray()});
      }
      result[variant]={minFloor:Math.min(...frames.map(f=>f.lowest)),clippedFrames:frames.filter(f=>f.intersections&&Object.values(f.intersections).some(Boolean)).map(f=>f.i),frames};
    }
    if(result.bevel.minFloor < -0.0005 || result.bevel.clippedFrames.length)
      throw new Error('Rendered mesh clearance failed for '+seq.id);
    metrics[seq.id]=result;
    console.log(seq.id,result.bevel.minFloor,result.bevel.clippedFrames);
  }
  fs.writeFileSync(out+'/dynamic.json',JSON.stringify(metrics,null,2));
}
