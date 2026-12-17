import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../../../packages/ekza-engine/dist/index.js';
import {T,loadCPU,player,rigs,stress,pose,out,assets} from './fixtures.mjs';

const report={};
for(const source of rigs){
  const rig=E.seamlessRig(source), id=source.metadata.id;
  const file=assets+'/'+id+'.glb';
  const buf=fs.readFileSync(file),end=20+buf.readUInt32LE(12),json=JSON.parse(buf.subarray(20,end));
  const view=json.bufferViews[json.images[0].bufferView], start=end+8+view.byteOffset;
  assert(buf.subarray(start,start+view.byteLength).equals(fs.readFileSync(source.visual.skinPath)));
  assert.equal(json.samplers[0].minFilter,9728);
  const gltf=await loadCPU(file),root=gltf.scene,seek=player(gltf);
  const body=root.getObjectByName(id+'_Body'),g=body.geometry;
  const attr=g.attributes,idx=g.index;
  const vertex=i=>body.getVertexPosition(i,new T.Vector3()).applyMatrix4(body.matrixWorld);
  const stats={id,frames:[],maxSeamM:0,maxSoleErrorM:0,maxLiveBakeErrorM:0,minEdgeRatio:Infinity,maxEdgeRatio:0};
  const regions=new Map();
  const key=i=>{
    const name=body.skeleton.bones[attr.skinIndex.getX(i)].name;
    const region=name==='Head'?'Head':/Spine|Hips|Chest/.test(name)?'Torso':(/Arm|Hand|Forearm/.test(name)?'Arm':'Leg')+name.match(/_[LR]/)[0];
    return region+':'+new T.Vector3().fromBufferAttribute(attr.position,i).toArray().map(x=>x.toFixed(6)).join(',');
  };
  const keys=Array.from({length:attr.position.count},(_,i)=>key(i));
  const edges=new Map(),influence=new Map();
  for(let i=0;i<keys.length;i++){
    let sum=0;
    for(let k=0;k<4;k++){
      const w=attr.skinWeight.getComponent(i,k);sum+=w;
      const name=body.skeleton.bones[attr.skinIndex.getComponent(i,k)].name;
      influence.set(name,(influence.get(name)??0)+w);
    }
    assert(Math.abs(sum-1)<1e-6);
    if(!regions.has(keys[i]))regions.set(keys[i],[]);
    regions.get(keys[i]).push(i);
  }
  for(const n of ['Hand_R','Foot_R','Hand_L','Foot_L'])assert(influence.get(n)>0);
  for(let i=0;i<idx.count;i+=3)for(let j=0;j<3;j++){
    const a=idx.getX(i+j),b=idx.getX(i+(j+1)%3);
    const edge=[keys[a],keys[b]].sort().join('/');
    const e=edges.get(edge)??{a,b,count:0};
    e.count++;edges.set(edge,e);
  }
  // Every geometric edge has exactly two incident faces after UV seam welding.
  for(const [id,e] of edges)assert.equal(e.count,2,id);
  let rest;
  for(const [frame,test] of stress.entries()){
    seek(frame);
    const v=keys.map((_,i)=>vertex(i));
    if(frame===0)rest=v;
    const model=E.retargetSeamless(pose(source,test.angles),rig);
    const audit=E.inspectSkinnedSurface(T,root);
    for(const side of ['L','R']){
      const expected=E.evaluateFootSoleGeometry(model,side).minCornerY;
      stats.maxSoleErrorM=Math.max(stats.maxSoleErrorM,Math.abs(expected-audit.soles['Foot_'+side]));
    }
    const segment=E.getWeaponSegmentWorld(model);
    const tip=root.getObjectByName('sword_blade_tip');tip.geometry.computeBoundingBox();
    const tipWorld=tip.localToWorld(new T.Vector3(0,-tip.position.y,tip.geometry.boundingBox.max.z));
    assert(tipWorld.distanceTo(new T.Vector3(...segment.b))<1e-5,'socket drift');
    for(const vs of regions.values())for(const i of vs)stats.maxSeamM=Math.max(stats.maxSeamM,v[i].distanceTo(v[vs[0]]));
    let min=Infinity,max=0;
    for(const {a,b} of edges.values()){
      const ratio=v[a].distanceTo(v[b])/rest[a].distanceTo(rest[b]);
      min=Math.min(min,ratio);max=Math.max(max,ratio);
    }
    stats.frames.push({frame,title:test.title,min,max,...audit});
    stats.minEdgeRatio=Math.min(stats.minEdgeRatio,min);stats.maxEdgeRatio=Math.max(stats.maxEdgeRatio,max);
    E.syncSeamlessGLB(T,root);
    v.forEach((p,i)=>stats.maxLiveBakeErrorM=Math.max(stats.maxLiveBakeErrorM,p.distanceTo(vertex(i))));
    if(test.joint.startsWith('Hand'))assert.equal(audit.intersections.sword_crossguard,0,test.title);
  }
  assert(stats.maxSeamM<1e-6&&stats.maxSoleErrorM<1e-5&&stats.maxLiveBakeErrorM<1e-5,JSON.stringify({...stats,frames:[]}));
  assert(stats.minEdgeRatio>0&&stats.maxEdgeRatio<3);
  const planted=pose(rig,{Foot_R:[25,0,12]});
  E.applyFootPlantingToPose(planted,0,[]);
  assert(E.evaluateFootSoleGeometry(planted,'R').minCornerY>=-.00051);
  report[id]=stats;
  console.log({...stats,frames:stats.frames.length});
}
fs.writeFileSync(out+'/surfaces.json',JSON.stringify(report,null,2));
