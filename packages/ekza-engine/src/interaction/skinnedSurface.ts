// Evaluate the same indexed triangles and bone matrices as the Three renderer.
// This opt-in narrow phase is intended for V2 validation after animation sampling.
type ThreeObject = any;
export function inspectSkinnedSurface(T: ThreeObject, root: ThreeObject, floorY=0) {
  root.updateMatrixWorld(true);
  const guard=root.getObjectByName('sword_crossguard');
  const surfaces: ThreeObject[]=[];
  root.traverse((o: ThreeObject)=>{if(o.isSkinnedMesh) surfaces.push(o);});
  const colliders=['sword_crossguard','sword_blade_core','sword_blade_edge','sword_blade_tip'].map(name=>{
    const mesh=root.getObjectByName(name);
    if(!mesh)return null;
    mesh.geometry.computeBoundingBox();
    return {name,box:mesh.geometry.boundingBox,inverse:mesh.matrixWorld.clone().invert(),hits:0};
  }).filter(Boolean);
  const soles: Record<string,number>={Foot_L:Infinity,Foot_R:Infinity};
  let lowest=Infinity, guardGap=Infinity;
  const triangle=new T.Triangle();
  for(const mesh of surfaces){
    const g=mesh.geometry, idx=g.index, joints=g.attributes.skinIndex, weights=g.attributes.skinWeight;
    mesh.skeleton.update();
    const world=[];
    for(let i=0;i<joints.count;i++){
      const v=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);
      world.push(v);
      lowest=Math.min(lowest,v.y);
      for(let k=0;k<4;k++){
        if(weights.getComponent(i,k)<.999)continue;
        const name=mesh.skeleton.bones[joints.getComponent(i,k)].name;
        if(name in soles && Math.abs(g.attributes.position.getY(i))<1e-6)soles[name]=Math.min(soles[name]!,v.y-floorY);
        if(guard&&name==='Hand_R'){
          const point=guard.worldToLocal(v.clone());
          guardGap=Math.min(guardGap,guard.geometry.boundingBox.min.z-point.z);
        }
      }
    }
    for(const collider of colliders){
      const local=world.map(v=>v.clone().applyMatrix4(collider!.inverse));
      for(let i=0;i<idx.count;i+=3){
        triangle.set(local[idx.getX(i)],local[idx.getX(i+1)],local[idx.getX(i+2)]);
        if(collider!.box.intersectsTriangle(triangle))collider!.hits++;
      }
    }
  }
  return {soles,lowest:lowest-floorY,guardGap:guard?guardGap:null,
    intersections:Object.fromEntries(colliders.map(c=>[c!.name,c!.hits]))};
}
