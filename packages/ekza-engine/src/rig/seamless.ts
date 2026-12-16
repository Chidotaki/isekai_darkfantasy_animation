import { MC_PX, PoseBuffer, type VoxelRigSpec } from './voxelRig.js';

export type BendProfile = 'sharp' | 'bevel' | 'smooth' | 'studio';

// Retain all animation channel names. Only the distal bind pivots move.
// The original palm centre and the four sole corners stay fixed in bind space.
export function seamlessRig(source: VoxelRigSpec, profile: BendProfile = 'bevel'): VoxelRigSpec {
  const p = MC_PX * source.metadata.scale;
  if (source.visual.modelType !== 'classic-4px') throw new Error('Expected classic four-pixel limbs');
  const bones = source.bones.map(b => {
    const offset = b.name.startsWith('Hand_') ? -4.5 : b.name.startsWith('Foot_') ? -4.5 :
      b.name.startsWith('Weapon_') ? -0.7 : undefined;
    if (offset === undefined) return b;
    return {...b, restLocal: {...b.restLocal, t: [0, offset * p, 0] as [number, number, number]}};
  });
  return {...source, bones, visual: {...source.visual, seamless: profile, twoSegmentLimbs: false},
    metadata: {...source.metadata, footSoleOffsetY: 1.5*p, legReachM: 10.5*p, handReachM: 8.5*p}};
}

export function retargetSeamless(source: PoseBuffer, target: VoxelRigSpec) {
  if (!target.visual.seamless) throw new Error('Expected seamless target');
  const result = new PoseBuffer(target);
  const ratio = target.metadata.scale / source.rig.metadata.scale;
  for (const b of target.bones) {
    const i = source.indexOf(b.name);
    result.setLocalQuat(b.index, source.getLocalQuat(i));
    if (b.name === 'Root' || b.name === 'Hips') {
      const [x,y,z] = source.getLocalPos(i);
      result.setLocalPos(b.index, [x*ratio,y*ratio,z*ratio]);
    }
  }
  result.evaluateFK(true);
  return result;
}

// Draw the two rails of a rectangular hinge in its local YZ plane. Their
// intersection with the half-angle plane gives the exact hard miter. A
// quadratic corner replaces that cusp for the other profiles. Its end tangents
// match the straight shaft. The inside rail has very little room at 120°.
export function rail(angle: number, z: number, t: number, profile: BendProfile) {
  const reach = 3.5;
  const a = Math.max(-2*Math.PI/3, Math.min(2*Math.PI/3, angle));
  // A four-pixel section has only 3.5 - 2 tan(60°) pixels left on
  // its inner tangent at 120°. Recess the inner rail at BOTH tangencies
  // before the miter pinches. Keep the outside edge at its bind radius.
  const relief = Math.max(0, (Math.abs(a)-Math.PI*0.4)/(Math.PI*4/15));
  if (profile==='studio' && a*z<0) z *= 1 - 0.22*relief**2;
  const start = [reach, z] as const;
  const end = [-reach*Math.cos(a)-z*Math.sin(a), -reach*Math.sin(a)+z*Math.cos(a)] as const;
  // Ease the inside crease before the two inner tangents coincide.
  const fold = Math.max(0, (Math.abs(a)-Math.PI/2)/(Math.PI/6));
  const creaseZ = a*z<0 && profile!=='studio' ? z*(1-0.095*fold*fold) : z;
  const corner = [-creaseZ*Math.tan(a/2), creaseZ] as const;
  const softness = profile === 'sharp' ? 0 : profile === 'bevel' ? 0.54 : profile === 'studio' ? 0.50 : 0.92;
  return start.map((v, i) => {
    const hard = v*Math.max(1-2*t,0) + corner[i]!*(1-Math.abs(2*t-1)) + end[i]!*Math.max(2*t-1,0);
    const curve = v*(1-t)**2 + 2*(1-t)*t*corner[i]! + t*t*end[i]!;
    return hard + (curve-hard)*softness;
  }) as [number, number];
}

type Three = any; // Same dynamically loaded Three instance as the Ekza GLB exporter.
type Ring = {bone: Three; control: Three; t: number};
export function buildSeamlessSkin(T: Three, rig: VoxelRigSpec, bones: Three[]) {
  const profile = rig.visual.seamless!;
  const px = MC_PX * rig.metadata.scale;
  const index = (name: string) => rig.boneIndexByName.get(name)!;
  const rings: Ring[] = [];
  function tube(name: string, cx: number, top: number, atlasX: number, atlasY: number, overlay = false) {
    const torso = name === 'Chest', arm = name.startsWith('Forearm');
    const parent = torso ? 'Chest' : bones[index(name)].parent.name;
    const end = torso ? 'Hips' : (arm ? 'Hand_' : 'Foot_') + name.slice(-1);
    const w = torso ? 8 : 4, pad = overlay ? 0.25 : 0;
    // Redistribute the same 13 joints across the whole bend (including
    // its tangencies). The adjacent rigid bands absorb the small inset.
    const studio = profile==='studio', redistribute=studio && !torso;
    const g = new T.BoxGeometry(w+2*pad,12+2*pad,4+2*pad,1,redistribute?22:24,1);
    const pos = g.attributes.position, uv = g.attributes.uv;
    const ids: number[] = [], weights: number[] = [];
    const map = new Map<number, number>();
    // Six planar UV islands, identical position/weight tuples on coincident
    // borders. No cap or separate box anywhere inside the twelve-pixel span.
    for (const group of g.groups) {
      const face = group.materialIndex;
      const x = [4+w,0,4,4+w,4,8+w][face]!;
      const y = face === 2 || face === 3 ? 0 : 4;
      const used = new Set<number>();
      for (let j=group.start; j<group.start+group.count; j++) {
        const i = g.index.getX(j);
        if (used.has(i)) continue;
        used.add(i);
        uv.setXY(i,(atlasX+x+uv.getX(i)*(face<2?4:w))/64,
          (atlasY+y+(1-uv.getY(i))*(y===0?4:12))/64);
      }
    }
    for (let i=0;i<pos.count;i++) {
      const row = Math.round((6-pos.getY(i)*6/(6+pad))*(redistribute?11/6:2));
      const d = !redistribute || row<5 ? row/2 : row>17 ? (row+2)/2 : 2.5+(row-5)*7/12;
      if (redistribute) {
        pos.setY(i,6-d);
        if (row>0 && row<22) uv.setY(i,(atlasY+4+d)/64);
      }
      const radius = torso ? 1 : 1-0.02*Math.max(0,Math.min(1,(d-5)/2));
      // Slightly bury the medial sleeve edge within the shoulder socket.
      const medial = cx*pos.getX(i)<0;
      const shoulder = arm && medial ? -Math.sign(cx)*0.20*Math.max(0,1-Math.abs(d-2)/2) : 0;
      pos.setXYZ(i,(cx+pos.getX(i)*radius+shoulder)*px,(top-6+pos.getY(i))*px,pos.getZ(i)*radius*px);
      let a=index(parent), b=index(name), mix=0;
      if (torso) {
        a=index(d<=6?'Chest':'Spine'); b=index(d<=6?'Spine':'Hips');
        mix=Math.min(1,Math.max(0,(d-(d<=6?2:6))/4));
      } else if (redistribute && d<=2 && (medial || !arm)) {
        // Blend the inner socket to its carrier. Avoid pinning the
        // outside shoulder to the chest when the arm is raised.
        b=index(arm?'Chest':'Hips');
        mix=arm ? 0.35*(1-Math.abs(d-1.25)/1.75) : 0.22*(1-d/2);
      } else if (redistribute ? d>=2.5 && d<=9.5 : d>2.5 && d<9.5) {
        if (!map.has(d)) {
          const bone = new T.Bone();
          bone.name = 'Bend_'+name+'_'+(redistribute?row+1:Math.round(d*2));
          const control = bones[index(name)];
          control.parent.add(bone);
          bone.position.copy(control.position);
          bone.position.y += (6-d)*px;
          const id = bones.push(bone)-1;
          rings.push({bone,control,t:(d-2.5)/7});
          map.set(d,id);
        }
        a=b=map.get(d)!;
        // Let the boot turn before the cuff can become the lowest point.
        if (redistribute && !arm && d>8.5) {
          b=index(end);
          mix=(d-8.5)/3;
        }
      } else if (d>=9.5) {
        a=index(name); b=index(end);
        mix=Math.min(1,Math.max(0,redistribute && !arm ? (d-8.5)/3 : (d-9.5)/(studio?2:1.5)));
        // Linear falloff avoids concentrating most of the twist in one quad.
      }
      ids.push(a,b,0,0); weights.push(1-mix,mix,0,0);
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    g.computeVertexNormals();
    return g;
  }
  const body = [tube('Chest',0,24,16,16),tube('Forearm_R',-6,24,40,16),tube('Forearm_L',6,24,32,48),
    tube('Calf_R',-2,12,0,16),tube('Calf_L',2,12,16,48)];
  const overlay = [tube('Chest',0,24,16,32,true)];
  return {body,overlay,rings,px,profile};
}

// Additional skin joints carry TRS only. No custom GPU program, extra
// animator controls, or per-frame vertex buffer uploads are needed.
export function updateBendRings(T: Three, skin: ReturnType<typeof buildSeamlessSkin>) {
  const x = new T.Vector3(1,0,0);
  for (const {bone,control,t} of skin.rings) {
    const q=control.quaternion.clone().normalize();
    if (q.w<0) q.set(-q.x,-q.y,-q.z,-q.w);
    const angle = Math.max(-2*Math.PI/3,Math.min(2*Math.PI/3,2*Math.atan2(q.x,q.w)));
    const [ya,za]=rail(angle,-2,t,skin.profile), [yb,zb]=rail(angle,2,t,skin.profile);
    const residual = q.multiply(new T.Quaternion().setFromAxisAngle(x,-angle));
    const twist = new T.Quaternion().slerp(residual,t);
    bone.position.set(0,(ya+yb)*skin.px/2,(za+zb)*skin.px/2).applyQuaternion(twist).add(control.position);
    bone.quaternion.copy(twist).multiply(new T.Quaternion().setFromAxisAngle(x,Math.atan2(ya-yb,zb-za)));
    // Allow a small lateral bulge where the rounded corner loses volume.
    const spread = skin.profile==='studio' ? 0.075*(angle/(2*Math.PI/3))**2*Math.sin(Math.PI*t) : 0;
    bone.scale.set(1+spread,1,Math.hypot(yb-ya,zb-za)/4);
  }
}

// Rebind controls from a GLB loaded by GLTFLoader for live, unbaked clips.
const bindings = new WeakMap<object,Ring[]>();
function bindRings(root: Three) {
  const rings: Ring[] = [];
  root.traverse((bone: Three) => {
    const match=/^Bend_((?:Calf|Forearm)_[LR])_(\d+)$/.exec(bone.name);
    if (match) rings.push({bone,control:root.getObjectByName(match[1]!),t:root.getObjectByName('Hips').userData.bendProfile==='studio'
      ? (Number(match[2])-6)/12 : (Number(match[2])-5)/14});
  });
  if (rings.length!==52) throw new Error('Incomplete V2 ring skeleton');
  bindings.set(root,rings);
  return rings;
}
export function syncSeamlessGLB(T: Three, root: Three, profile?: BendProfile) {
  const rings=bindings.get(root) ?? bindRings(root);
  const px=Math.abs(root.getObjectByName('Calf_R').position.y)/6;
  const settings=root.getObjectByName('Hips').userData;
  updateBendRings(T,{rings,px,body:[],overlay:[],profile:profile??settings.bendProfile??'bevel'});
  root.updateMatrixWorld(true);
}
