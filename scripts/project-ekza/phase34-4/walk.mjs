// A single M03 cycle. Keep world travel separate from the actor's local pose.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {E,T,q,v,deg,loadCPU,player} from '../phase34-2/common.mjs';
import {rig,shift,surface} from './library.mjs';

export const dir='out/phase34-4/final-walk/',base='out/phase34-4/corrected/';
fs.mkdirSync(dir,{recursive:true});
const prior=base+'M03-moving.glb';
assert.equal(createHash('sha256').update(fs.readFileSync(prior)).digest('hex'),
  '92f7fcb51b37e2630de872bb13fc08ed8cba518f2930d5e1d5d70af3d4deb269');
const gl=await loadCPU(prior),seek=player(gl);
export const B=Array.from({length:59},(_,i)=>{
  seek(i/60);
  const p=new E.PoseBuffer(rig);
  for(const b of rig.bones){
    const o=gl.scene.getObjectByName(b.name);
    p.setLocalQuat(b.index,o.quaternion.clone().normalize().toArray());
    if(b.index<2)p.setLocalPos(b.index,o.position.toArray());
  }
  p.evaluateFK(true);
  return p;
});
export const distance=B.at(-1).getLocalPos(0)[2];
export const move=(p,z)=>{
  const copy=p.clone();
  shift(copy,0,z-copy.getLocalPos(0)[2]);
  return copy;
};
export const A=B.map(p=>move(p,0)),C=A.map((p,i)=>move(p,distance*i/58));
export const pitch=a=>new T.Quaternion().setFromAxisAngle(v([1,0,0]),a);
export function orient(p,name,world){
  const k=p.indexOf(name),parent=rig.bones[k].parentIndex;
  p.setLocalQuat(k,q(p.getWorldQuat(rig.bones[parent].name)).invert().multiply(world).normalize().toArray());
  p.evaluateFK(true);
}
export async function exportWalk(name,poses,armed=false){
  assert.notEqual(name,'normal','M03 is approved. Use a different revision name.');
  const result=await E.exportCompiledCharacterToGlb({
    track:{id:rig.metadata.id,rig,frames:poses.map(pose=>({pose}))},times:poses.map((_,i)=>i/60),
    outPath:dir+name+'.glb',workspaceRoot:process.cwd(),includeWeapon:armed});
  assert(result.ok&&result.skinMatchesLocked&&result.weaponAttachedToWeaponR===armed);
}

// In each measured stance, follow the rolling contact point instead of
// applying the foot's uneven speed to the entire actor. Keep the knee bend
// and the authored boot orientation. Release the offset into the swing.
export function fitContact(poses,windows){
  const n=poses.length-1,length=poses[n].getLocalPos(0)[2];
  const out=poses.map(p=>p.clone()),feet=poses.map(p=>surface(p).feet);
  let largest=0;
  for(const [k,side] of [...'RL'].entries()){
    const [start,end]=windows[k],index=i=>(i+n)%n;
    const foot='Foot_'+side,leg='Thigh_'+side;
    const displacement=[];
    let roll=0;
    for(let i=start;i<=end;i++){
      const j=index(i);
      const edge=t=>v([0,0,.104]).applyQuaternion(q(poses[index(t)].getWorldQuat(foot)));
      const b=edge(i);
      if(i>start)roll+=(b.y<=0?1:-1)*(b.z-edge(i-1).z);
      displacement.push(feet[j][k].center[2]+Math.floor(i/n)*length+roll);
    }
    const anchor=displacement.reduce((a,b)=>a+b)/displacement.length;
    const offsets=displacement.map(z=>anchor-z);
    const release=(d,x,slope)=>{
      const t=Math.min(d/8,1);
      return (1-t)**2*((1+2*t)*x+d*slope);
    };
    for(let j=0;j<=n;j++){
      const i=index(j-start);
      const d=i<offsets.length?offsets[i]:i<n/2+offsets.length/2?
        release(i-offsets.length+1,offsets.at(-1),offsets.at(-1)-offsets.at(-2)):
        release(n-i,offsets[0],offsets[0]-offsets[1]);
      const p=out[j],ankle=q(p.getWorldQuat(foot));
      const span=v(p.getWorldPos(foot)).sub(v(p.getWorldPos(leg)));
      const angle=z=>Math.asin(z/Math.hypot(span.y,span.z));
      const delta=angle(span.z)-angle(span.z+d);
      largest=Math.max(largest,Math.abs(delta/deg));
      orient(p,leg,pitch(delta).multiply(q(p.getWorldQuat(leg))));
      orient(p,foot,ankle);
    }
  }
  for(const p of out)shift(p,-Math.min(...surface(p).feet.map(f=>f.floor)));
  console.log('Peak thigh pitch adjustment',largest);
  return out;
}
if(process.argv.includes('--isolate')){
  const D=fitContact(C,[[0,30],[29,60]]);
  for(const [name,ps] of Object.entries({A,B,C,D}))await exportWalk(name,ps);
}
