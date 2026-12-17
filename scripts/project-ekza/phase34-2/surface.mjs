import fs from 'node:fs';
import assert from 'node:assert/strict';
import {T,E,rigs,pose,bake,loadCPU,player,cases,write,file,bind,deg} from './common.mjs';
const report={};
for(const source of rigs){
 const id=source.metadata.id;
 report[id]={};
 const poses=cases.map(c=>pose(source,c.angles)),times=poses.map((_,i)=>i);
 for(const style of ['rigid','bevel','studio']){
  const rig=style==='rigid'?source:E.seamlessRig(source,style);
  const path=file(source,style);
  await bake(rig,poses,times,path);
  const buf=fs.readFileSync(path),end=20+buf.readUInt32LE(12),json=JSON.parse(buf.subarray(20,end));
  const view=json.bufferViews[json.images[0].bufferView], start=end+8+view.byteOffset;
  assert(buf.subarray(start,start+view.byteLength).equals(fs.readFileSync(source.visual.skinPath)));
  assert.equal(json.samplers[0].minFilter,9728);assert.equal(json.samplers[0].magFilter,9728);
  if(style==='rigid')continue;
  const gltf=await loadCPU(path),root=gltf.scene,seek=player(gltf);
  const {body,g,vertices,world,soles}=bind(root,id);
  const a=g.attributes,idx=g.index;
  const region=vertices.map(i=>{
   const n=body.skeleton.bones[a.skinIndex.getX(i)].name;
   return /_R|_L/.test(n)?(/Arm|Hand|Forearm/.test(n)?'arm':'leg')+n.match(/_[LR]/)[0]:n==='Head'?'head':'torso';
  });
  const key=i=>region[i]+new T.Vector3().fromBufferAttribute(a.position,i).toArray().map(x=>x.toFixed(6)).join('/');
  const welded=new Map(),edges=new Map(),faces=[];
  for(const i of vertices){
   if(!welded.has(key(i)))welded.set(key(i),i);
  }
  for(let j=0;j<idx.count;j+=3){
   const f=[0,1,2].map(k=>idx.getX(j+k));faces.push(f);
   f.forEach((i,k)=>{
    const b=f[(k+1)%3],name=[key(i),key(b)].sort().join('|');
    const e=edges.get(name)??{i,b,count:0};e.count++;edges.set(name,e);
   });
  }
  for(const e of edges.values())assert.equal(e.count,2);
  let rest,vol0;
  const rows=report[id][style]=[];
  for(const [index,c] of cases.entries()){
   seek(index);
   const p=vertices.map(world);rest??=p;
   const volume={},flips={},min={},max={};
   let seam=0;
   for(const i of vertices)seam=Math.max(seam,p[i].distanceTo(p[welded.get(key(i))]));
   for(const {i,b} of edges.values()){
    const r=region[i],ratio=p[i].distanceTo(p[b])/rest[i].distanceTo(rest[b]);
    min[r]=Math.min(min[r]??Infinity,ratio);max[r]=Math.max(max[r]??0,ratio);
   }
   for(const [i,j,k] of faces){
    const r=region[i],normal=new T.Triangle(p[i],p[j],p[k]).getNormal(new T.Vector3());
    volume[r]=(volume[r]??0)+p[i].dot(p[j].clone().cross(p[k]))/6;
    // The two lateral faces keep their X normals for isolated X hinges.
    const nx=new T.Triangle(rest[i],rest[j],rest[k]).getNormal(new T.Vector3()).x;
    if(/^(Elbow|Knee)/.test(c.title)&&Math.abs(nx)>.99 && nx*normal.x<=0)flips[r]=(flips[r]??0)+1;
   }
   vol0??=volume;
   const ratios=Object.fromEntries(Object.keys(volume).map(r=>[r,volume[r]/vol0[r]]));
   const audit=E.inspectSkinnedSurface(T,root);
   E.syncSeamlessGLB(T,root);
   const drift=Math.max(...vertices.map(i=>p[i].distanceTo(world(i))));
   assert(seam<1e-6&&drift<1e-5);
   rows.push({index,title:c.title,min,max,ratios,flips,seam,drift,soles:soles(),hits:audit.intersections});
   if(id===rigs[0].metadata.id&&/^(Elbow|Knee)/.test(c.title)){
    const r=c.joint==='Forearm_R'?'arm_R':'leg_R';
    console.log(style,c.title,...[min[r],max[r],ratios[r]].map(n=>n.toFixed(4)),flips[r]??0);
   }
  }
 }
 for(const n of [8,9]){
  const k=n===8?'arm_R':'leg_R',a=report[id].bevel[n],b=report[id].studio[n];
  assert(b.min[k]>a.min[k]&&!b.flips[k]);
 }
}
write('surface',report);
const legacy=[];
for(const name of ['combat_idle','combat_dash_forward','sword_horizontal_slash']){
 const clip=(await loadCPU('public/assets/voxel-models/combat-v1/'+name+'.glb')).animations[0];
 for(const rig of rigs)for(const style of ['bevel','studio']){
  const id=rig.metadata.id,root=(await loadCPU(file(rig,style))).scene;
  const mixer=new T.AnimationMixer(root),action=mixer.clipAction(clip);
  action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
  const times=[...new Set(clip.tracks.flatMap(t=>Array.from(t.times)))].sort((a,b)=>a-b);
  const {soles}=bind(root,id);
  let min=Infinity,worst={},hits=0;
  const rows=times.map(time=>{
    mixer.setTime(time);E.syncSeamlessGLB(T,root);
    const audit=E.inspectSkinnedSurface(T,root),feet=soles();
    min=Math.min(min,...feet.map(f=>f.floor));
    if(Object.values(audit.intersections).some(Boolean))hits++;
    for(const n of ['Calf_L','Calf_R','Forearm_L','Forearm_R']){
      const q=root.getObjectByName(n).quaternion;
      const angle=Math.abs(2*Math.atan2(q.x,q.w))/deg;
      if(angle>(worst.angle??0))worst={n,time,angle,vectorAngle:new T.Vector3(0,-1,0).applyQuaternion(q).angleTo(new T.Vector3(0,-1,0))/deg,q:q.toArray()};
    }
    return {time,feet,lowest:audit.lowest,root:root.getObjectByName('Root').position.toArray(),hips:root.getObjectByName('Hips').position.toArray()};
  });
  legacy.push({id,style,name,min,worst,hits,translations:clip.tracks.filter(t=>t.name.endsWith('.position')).map(t=>t.name),rows});
 }
}
write('legacy',legacy);
