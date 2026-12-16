import assert from 'node:assert/strict';
import {T,E,v,q,deg,bind} from './common.mjs';

// Infer the frame from the local box vertices. The bright strip disambiguates
// roll. The cap is offset from the grip line, so its centroid is not the axis.
export function inspectFrame(root,rig){
 root.updateMatrixWorld(true);
 const get=n=>root.getObjectByName(n),prop=get('sword_handle').parent;
 const box=name=>{
  const mesh=get('sword_'+name);assert.equal(mesh.parent,prop);
  const g=mesh.geometry;g.computeBoundingBox();
  return g.boundingBox.clone().applyMatrix4(mesh.matrix);
 };
 const parts=Object.fromEntries(['handle','pommel','crossguard','blade_core','blade_edge','blade_tip'].map(n=>[n,box(n)]));
 const center=n=>parts[n].getCenter(new T.Vector3());
 const sizes=parts.blade_core.getSize(new T.Vector3()).toArray();
 const z=new T.Vector3().setComponent(sizes.indexOf(Math.max(...sizes)),1);
 if(z.dot(center('blade_tip').sub(center('crossguard')))<0)z.negate();
 const y=center('blade_edge').sub(center('blade_core')).projectOnPlane(z).normalize();
 const x=y.clone().cross(z).normalize();
 assert(Math.abs(new T.Matrix4().makeBasis(x,y,z).determinant()-1)<1e-7);
 const basis=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 const contract=E.buildWeaponGripContract(rig,rig.weapons[0]);
 const grip=v(contract.weaponGripLocal.t);
 assert(parts.handle.containsPoint(grip));
 function end(n,sign){
  const half=parts[n].getSize(new T.Vector3()).multiplyScalar(.5);
  return center(n).addScaledVector(z,sign*Math.abs(z.dot(half)));
 }
 const base=end('blade_core',-1),tip=end('blade_tip',1);
 const local={origin:new T.Vector3(),grip,handle:center('handle'),guard:center('crossguard'),pommel:center('pommel'),
  base,mid:base.clone().lerp(end('blade_core',1),.5),tip};
 assert(Math.abs(base.dot(z)-contract.bladeBaseLocal[2])<1e-6&&Math.abs(tip.dot(z)-contract.bladeTipLocal[2])<1e-6);
 const xyz=obj=>Object.fromEntries(Object.entries(obj).map(([n,p])=>[n,p.toArray()]));
 const contractData={points:xyz(local),axes:xyz({face:x,edge:y,long:z}),parts,characterGripLocal:contract.characterGripLocal,
  weaponGripLocal:contract.weaponGripLocal,proxyRadius:contract.bladeRadiusM};
 const {soles}=bind(root,rig.metadata.id);
 const bone=n=>({p:get(n).getWorldPosition(new T.Vector3()).toArray(),q:get(n).getWorldQuaternion(new T.Quaternion()).toArray(),local:get(n).quaternion.toArray()});
 const sample=time=>{
  const bones=Object.fromEntries(['Root','Hips','Chest','Head','UpperArm_R','Forearm_R','Hand_R','Weapon_R'].map(n=>[n,bone(n)]));
  const hand=bones.Hand_R;
  const expected=E.computeWeaponWorldTransform({t:hand.p,q:hand.q,s:[1,1,1]},contract);
  const rot=prop.getWorldQuaternion(new T.Quaternion()).normalize(),world=prop.getWorldPosition(new T.Vector3());
  const offset=world.distanceTo(v(expected.t)),error=rot.angleTo(q(expected.q))/deg;
  assert(offset<1e-5&&error<.001);
  const points=Object.fromEntries(Object.entries(local).map(([n,p])=>[n,prop.localToWorld(p.clone()).toArray()]));
  const axis=a=>a.clone().applyQuaternion(rot).toArray();
  return {time,bones,...points,orientation:rot.clone().multiply(basis).toArray(),long:axis(z),edge:axis(y),face:axis(x),
    offset,error,feet:soles()};
 };
 return {sample,contractData};
}
export function describe(rows){
 const dist=(a,b)=>v(a).distanceTo(v(b));
 const path=fn=>rows.slice(1).reduce((s,b,i)=>s+dist(fn(b),fn(rows[i])),0);
 const rotation=fn=>rows.slice(1).reduce((s,b,i)=>s+q(fn(b)).angleTo(q(fn(rows[i])))/deg,0);
 const range=nums=>[Math.min(...nums),Math.max(...nums)];
 return {gripM:path(f=>f.grip),tipM:path(f=>f.tip),relativeTipM:path(f=>v(f.tip).sub(v(f.grip)).toArray()),
  elevation:range(rows.map(f=>Math.asin(f.long[1])/deg)),maxSpread:Math.max(...rows.map(a=>Math.max(...rows.map(b=>v(a.long).angleTo(v(b.long))/deg)))),
  rotation:rotation(f=>f.orientation),local:Object.fromEntries(['Hips','Chest','UpperArm_R','Forearm_R','Hand_R','Weapon_R'].map(n=>[n,rotation(f=>f.bones[n].local)]))};
}
