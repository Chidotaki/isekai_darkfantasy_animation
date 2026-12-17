// Only numeric data from the restricted worker crosses the interchange boundary.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {E,T,rigs,pose,v,q} from '../phase34-2/common.mjs';

export const rig=E.seamlessRig(rigs[0],'studio');
export const mapping={Root:'Root',Hips:'Hip',Chest:'Torso',Head:'Head'};
for(const side of 'RL')for(const [t,b] of Object.entries({Thigh:'Top Leg',Calf:'Bottom Leg',Foot:'Fancy Feet',UpperArm:'Top Arm',Forearm:'Bottom Arm',Hand:'Hand'}))
 mapping[t+'_'+side]=b+'.'+side;

const within=(a,n,limit=5)=>assert(Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<limit));
const checkQ=a=>{within(a,4);assert(Math.abs(Math.hypot(...a)-1)<.00001);};
export function validate({rows,topology,scale},bin,end,prop){
 assert(rows.length===end*2+1&&scale>0&&scale<2&&topology.length===(prop?8:7));
 let count=0;
 for(const [n,indices] of topology){
  assert(Number.isInteger(n)&&n>0&&n<10000&&indices.length%3===0&&indices.length<100000);
  assert(indices.every(i=>Number.isInteger(i)&&i>=0&&i<n));
  count+=n;
 }
 assert(bin.length===rows.length*count*12);
 assert(new Float32Array(bin.buffer,bin.byteOffset,bin.length/4).every(x=>Number.isFinite(x)&&Math.abs(x)<5));
 for(const [i,r] of rows.entries()){
  assert(r.frame===i/2);within(r.floor,2);
  for(const name of [...Object.values(mapping),'Pelvis']){
   const [head,orientation,tail]=r.joints[name];within(head,3);checkQ(orientation);within(tail,3);
  }
  if(prop){within(r.prop[0],3);checkQ(r.prop[1]);}
 }
}
export function mapped(rows,prop){
 // The source prop is long in local +Z, with a symmetric guard across X.
 // The Ekza mesh's guard is across Y. Choose +X for the ambiguous positive side.
 const basis=new T.Quaternion().setFromAxisAngle(v([0,0,1]),-Math.PI/2);
 const sourceProp=r=>q(r.prop[1]).multiply(basis);
 const socket=prop?q(rows[0].joints['Hand.R'][1]).invert().multiply(sourceProp(rows[0])):new T.Quaternion();
 const poses=[];
 for(const [i,r] of rows.entries()){
  const p=pose(rig,{}),j=r.joints,world=[];
  const src=n=>q(j[n][1]);
  for(const b of rig.bones){
   const parent=world[b.parentIndex]??new T.Quaternion();
   let rot=mapping[b.name]?src(mapping[b.name]):parent.clone();
   // Middle of the lower/upper trunk transition on the shorter Ekza spine.
   if(b.name==='Spine')rot=src('Pelvis').slerp(src('Torso'),.5);
   if(b.name==='Weapon_R')rot=parent.clone().multiply(socket);
   world.push(rot);
   const local=parent.clone().invert().multiply(rot).normalize();
   const sign=i&&local.dot(q(poses[i-1].getLocalQuat(b.index)))<0?-1:1;
   p.setLocalQuat(b.index,local.toArray().map(x=>x*sign));
  }
  const root=v(j.Root[0]);
  p.setLocalPos(0,root.toArray());
  p.setLocalPos(1,v(j.Pelvis[0]).sub(root).applyQuaternion(world[0].clone().invert()).toArray());
  p.evaluateFK(true);poses.push(p);
 }
 return {poses,sourceProp};
}
