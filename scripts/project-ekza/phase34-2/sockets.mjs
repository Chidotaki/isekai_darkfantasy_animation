import assert from 'node:assert/strict';
import {T,loadCPU,player,bind,file,rigs,cases,write,out,E} from './common.mjs';

// Socket overlap is intentional. Look for separation in the actual skinned
// surface by testing all proximal vertices against the trunk triangles.
const data={};
for(const r of rigs)for(const style of ['bevel','studio']){
 const g=await loadCPU(file(r,style)),seek=player(g);
 const {body,vertices,world}=bind(g.scene,r.metadata.id),a=body.geometry.attributes;
 const index=body.geometry.index;
 const joint=i=>body.skeleton.bones[a.skinIndex.getX(i)].name;
 const trunk=[];
 for(let i=0;i<index.count;i+=3){
  const f=[0,1,2].map(k=>index.getX(i+k));
  if(/Chest|Spine|Hips/.test(joint(f[0])))trunk.push(f);
 }
 const overlay=g.scene.getObjectByName(r.metadata.id+'_Overlay'),pos=overlay.geometry.attributes.position;
 const borders=new Map();
 for(let i=0;i<pos.count;i++){
  const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].join(',');
  if(!borders.has(key))borders.set(key,[]);
  borders.get(key).push(i);
 }
 const samples=[];
 for(const [i,c] of cases.entries()){
  seek(i);
  const points=vertices.map(world);
  const triangles=trunk.map(f=>new T.Triangle(...f.map(k=>points[k])));
  const stats={title:c.title};
  for(const bone of ['UpperArm_R','Thigh_R']){
   const proximalVertex=k=>joint(k)===bone||joint(k).startsWith(bone==='UpperArm_R'?'Bend_Forearm_R_':'Bend_Calf_R_')&&Number(joint(k).split('_').at(-1))<=11;
   const nearest=new T.Vector3();
   let gap=Infinity;
   for(const j of vertices.filter(proximalVertex))
    for(const tri of triangles)gap=Math.min(gap,tri.closestPointToPoint(points[j],nearest).distanceTo(points[j]));
   stats[bone]=gap;
   // A vertex can be deep inside the torso. Confirm surface crossing
   // independently with two-sided ray tests limited to each mesh edge.
   let crossing=false;
   const ray=new T.Ray(),hit=new T.Vector3();
   for(let j=0;j<index.count && !crossing;j+=3){
    const ids=[0,1,2].map(k=>index.getX(j+k));
    if(!ids.some(proximalVertex))continue;
    for(let k=0;k<3&&!crossing;k++){
     const origin=points[ids[k]],end=points[ids[(k+1)%3]];
     ray.set(origin,end.clone().sub(origin).normalize());
     crossing=triangles.some(t=>ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&origin.distanceTo(hit)<=origin.distanceTo(end)+1e-7);
    }
   }
   if(!crossing){
    const proximal=[];
    for(let j=0;j<index.count;j+=3){
     const f=[0,1,2].map(k=>index.getX(j+k));
     if(f.some(proximalVertex))proximal.push(new T.Triangle(...f.map(k=>points[k])));
    }
    for(const f of trunk)for(let j=0;j<3&&!crossing;j++){
     const origin=points[f[j]],end=points[f[(j+1)%3]];
     ray.set(origin,end.clone().sub(origin).normalize());
     crossing=proximal.some(t=>ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&origin.distanceTo(hit)<=origin.distanceTo(end)+1e-7);
    }
   }
   stats[bone+'Crossing']=crossing;
  }
  const ov=i=>overlay.getVertexPosition(i,new T.Vector3()).applyMatrix4(overlay.matrixWorld);
  stats.seam=Math.max(...Array.from(borders.values(),ids=>Math.max(...ids.map(i=>ov(i).distanceTo(ov(ids[0]))))));
  assert(stats.seam<1e-6);
  samples.push(stats);
 }
 data[r.metadata.id+style]=samples;
 console.log(r.metadata.id,style,samples.filter(s=>!s.UpperArm_RCrossing).map(s=>s.title),...['UpperArm_R','Thigh_R','seam'].map(n=>Math.max(...samples.map(s=>s[n]))));
}
for(const id of ['S1','S2','S3','S4','S6']){
 const g=await loadCPU(out+'/work/'+id+'-studio.glb'),seek=player(g);
 const rows=[];
 const frames=Math.round(g.animations[0].duration*60);
 for(let i=0;i<frames;i++){
  seek((i+.5)/60);
  const a=E.inspectSkinnedSurface(T,g.scene);
  rows.push({time:(i+.5)/60,lowest:a.lowest,hits:a.intersections});
 }
 data[id]=rows;
 console.log(id,Math.min(...rows.map(r=>r.lowest)),rows.filter(r=>Object.values(r.hits).some(Boolean)).length);
}
write('sockets',data);
