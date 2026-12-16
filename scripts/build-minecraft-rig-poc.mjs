/**
 * Phase 17 Rig Compatibility Test: Pure Three.js Rigid-Cuboid Skinned Minecraft Rig Builder
 *
 * Builds an experimental humanoid `THREE.SkinnedMesh` GLB for `duel-fighter-a` from scratch
 * (zero AnimStudio code; pure Three.js) preserving:
 *   - 100% exact Character V1 proportions (`MC_PX = 0.052`, scale `1.08`)
 *   - Bit-for-bit `public/assets/voxel-skins/duel-fighter-a.png` (`NEAREST` / `flipY = false` UVs)
 *   - Rigid cuboid limbs with hard `1.0` single-bone skinning (zero soft rubbery bending)
 *   - Concealed neck, elbow, and knee segment overlaps + `Weapon_R` / `Weapon_L` hand sockets
 *
 * Output: `out/phase17-anim-research/duel-fighter-a-rig-poc.glb`
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = b;
      this.onloadend?.();
      this.onload?.({target: this});
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((b) => {
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`;
      this.onloadend?.();
      this.onload?.({target: this});
    });
  }
};
globalThis.self ??= globalThis;

const ROOT_DIR = process.cwd();
const SKIN_PATH = path.join(ROOT_DIR, 'public/assets/voxel-skins/duel-fighter-a.png');
const OUT_DIR = path.join(ROOT_DIR, 'out/phase17-anim-research');
const OUT_GLB = path.join(OUT_DIR, 'duel-fighter-a-rig-poc.glb');

const MC_PX = 0.052;
const SCALE = 1.08;

/**
 * Creates a Minecraft box geometry with glTF 2.0 top-left UV origin (`flipY = false`)
 * and binds 100% of vertices cleanly to `boneIndex` (`weight = 1.0`).
 */
function buildRigidSkinBox({wPx, hPx, dPx, ox, oy, inflatePx = 0, yStartPx = 0, yEndPx = null, bottomIsEnd = true, localCenter, boneIndex}) {
  const fullSegH = yEndPx === null ? hPx : yEndPx - yStartPx;
  const geom = new THREE.BoxGeometry(
    (wPx + inflatePx * 2) * MC_PX * SCALE,
    (hPx + inflatePx * 2) * MC_PX * SCALE,
    (dPx + inflatePx * 2) * MC_PX * SCALE,
  );
  const sideY = oy + dPx + yStartPx;
  const bottomFace = bottomIsEnd ? [ox + dPx + wPx, oy, wPx, dPx] : [ox + dPx, oy, wPx, dPx];

  // BoxGeometry face order: +X (left), -X (right), +Y (top), -Y (bottom), +Z (front), -Z (back)
  const faces = [
    [ox + dPx + wPx, sideY, dPx, fullSegH],
    [ox, sideY, dPx, fullSegH],
    [ox + dPx, oy, wPx, dPx],
    bottomFace,
    [ox + dPx, sideY, wPx, fullSegH],
    [ox + dPx + wPx + dPx, sideY, wPx, fullSegH],
  ];

  const uv = geom.attributes.uv;
  faces.forEach(([x, y, w, h], faceIdx) => {
    const u0 = x / 64;
    const u1 = (x + w) / 64;
    // glTF 2.0 PNG UV origin is top-left (`v = 0` at image top) when flipY = false
    const vTop = y / 64;
    const vBot = (y + h) / 64;
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, vTop);
    uv.setXY(base + 1, u1, vTop);
    uv.setXY(base + 2, u0, vBot);
    uv.setXY(base + 3, u1, vBot);
  });
  uv.needsUpdate = true;

  geom.translate(
    localCenter[0] * SCALE,
    localCenter[1] * SCALE,
    localCenter[2] * SCALE,
  );

  const count = geom.attributes.position.count;
  const si = new Uint16Array(count * 4);
  const sw = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    si[i * 4] = boneIndex;
    sw[i * 4] = 1.0;
  }
  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return geom;
}

function mergeSkinnedBoxes(geoms) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geoms) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index.count;
  }
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const si = new Uint16Array(totalVerts * 4);
  const sw = new Float32Array(totalVerts * 4);
  const indices = new Uint16Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (const g of geoms) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, vOff * 3);
    norm.set(g.attributes.normal.array, vOff * 3);
    uv.set(g.attributes.uv.array, vOff * 2);
    si.set(g.attributes.skinIndex.array, vOff * 4);
    sw.set(g.attributes.skinWeight.array, vOff * 4);
    const idx = g.index.array;
    for (let k = 0; k < idx.length; k++) indices[iOff + k] = idx[k] + vOff;
    vOff += n;
    iOff += idx.length;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

async function exportGlbWithEmbeddedPng(rootObj, pngBuffer) {
  const exporter = new GLTFExporter();
  const gltfJson = await new Promise((resolve, reject) => {
    exporter.parse(rootObj, (res) => resolve(res), reject, {binary: false, onlyVisible: true});
  });

  const origBin = Buffer.from(gltfJson.buffers[0].uri.split(',')[1], 'base64');
  const pad4 = (n) => (4 - (n % 4)) % 4;
  const origPad = pad4(origBin.length);
  const pngOffset = origBin.length + origPad;
  const pngPad = pad4(pngBuffer.length);
  const combinedBin = Buffer.concat([
    origBin,
    Buffer.alloc(origPad, 0),
    pngBuffer,
    Buffer.alloc(pngPad, 0),
  ]);

  delete gltfJson.buffers[0].uri;
  gltfJson.buffers[0].byteLength = combinedBin.length;

  const pngViewIdx = gltfJson.bufferViews.length;
  gltfJson.bufferViews.push({buffer: 0, byteOffset: pngOffset, byteLength: pngBuffer.length});
  gltfJson.images = [{bufferView: pngViewIdx, mimeType: 'image/png', name: 'duel-fighter-a'}];
  gltfJson.samplers = [{magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071}];
  gltfJson.textures = [{sampler: 0, source: 0, name: 'duel-fighter-a'}];

  for (const mat of gltfJson.materials || []) {
    mat.pbrMetallicRoughness = mat.pbrMetallicRoughness || {};
    mat.pbrMetallicRoughness.baseColorTexture = {index: 0};
    if (mat.name === 'duel_overlay') {
      mat.alphaMode = 'MASK';
      mat.alphaCutoff = 0.5;
      mat.doubleSided = true;
    }
  }

  const jsonBytes = Buffer.from(JSON.stringify(gltfJson), 'utf8');
  const jsonChunk = Buffer.concat([jsonBytes, Buffer.alloc(pad4(jsonBytes.length), 0x20)]);
  const totalLength = 12 + 8 + jsonChunk.length + 8 + combinedBin.length;
  const glb = Buffer.alloc(totalLength);
  let off = 0;
  glb.writeUInt32LE(0x46546c67, off); off += 4;
  glb.writeUInt32LE(2, off); off += 4;
  glb.writeUInt32LE(totalLength, off); off += 4;
  glb.writeUInt32LE(jsonChunk.length, off); off += 4;
  glb.writeUInt32LE(0x4e4f534a, off); off += 4;
  jsonChunk.copy(glb, off); off += jsonChunk.length;
  glb.writeUInt32LE(combinedBin.length, off); off += 4;
  glb.writeUInt32LE(0x004e4942, off); off += 4;
  combinedBin.copy(glb, off);
  return glb;
}

async function main() {
  fs.mkdirSync(OUT_DIR, {recursive: true});

  // Build Humanoid Bone Hierarchy matching standard glTF humanoid naming
  const makeBone = (name, x, y, z, parent = null) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x * SCALE, y * SCALE, z * SCALE);
    if (parent) parent.add(b);
    return b;
  };

  const Root = makeBone('Root', 0, 0, 0);
  const Hips = makeBone('Hips', 0, 12 * MC_PX, 0, Root);
  const Spine = makeBone('Spine', 0, 4 * MC_PX, 0, Hips);
  const Chest = makeBone('Chest', 0, 4 * MC_PX, 0, Spine);
  const Neck = makeBone('Neck', 0, 4 * MC_PX, 0, Chest);
  const Head = makeBone('Head', 0, 0.001, 0, Neck);

  const UpperArmR = makeBone('UpperArm_R', -6 * MC_PX, 2 * MC_PX, 0, Chest);
  const ForearmR = makeBone('Forearm_R', 0, -4 * MC_PX, 0, UpperArmR);
  const HandR = makeBone('Hand_R', 0, -5.2 * MC_PX, 0, ForearmR);
  const WeaponR = makeBone('Weapon_R', 0, 0, 0, HandR);

  const UpperArmL = makeBone('UpperArm_L', 6 * MC_PX, 2 * MC_PX, 0, Chest);
  const ForearmL = makeBone('Forearm_L', 0, -4 * MC_PX, 0, UpperArmL);
  const HandL = makeBone('Hand_L', 0, -5.2 * MC_PX, 0, ForearmL);
  const WeaponL = makeBone('Weapon_L', 0, 0, 0, HandL);

  const ThighR = makeBone('Thigh_R', -2 * MC_PX, 0, 0, Hips);
  const CalfR = makeBone('Calf_R', 0, -6 * MC_PX, 0, ThighR);
  const FootR = makeBone('Foot_R', 0, -6 * MC_PX, 0, CalfR);

  const ThighL = makeBone('Thigh_L', 2 * MC_PX, 0, 0, Hips);
  const CalfL = makeBone('Calf_L', 0, -6 * MC_PX, 0, ThighL);
  const FootL = makeBone('Foot_L', 0, -6 * MC_PX, 0, CalfL);

  const bones = [
    Root, Hips, Spine, Chest, Neck, Head,
    UpperArmR, ForearmR, HandR, WeaponR,
    UpperArmL, ForearmL, HandL, WeaponL,
    ThighR, CalfR, FootR,
    ThighL, CalfL, FootL,
  ];
  const idxOf = new Map(bones.map((b, i) => [b.name, i]));

  const rootObj = new THREE.Group();
  rootObj.name = 'DuelFighterA_RigidRig';
  rootObj.add(Root);
  rootObj.updateMatrixWorld(true);

  const worldPosOf = (name) => {
    const v = new THREE.Vector3();
    bones[idxOf.get(name)].getWorldPosition(v);
    return [v.x / SCALE, v.y / SCALE, v.z / SCALE];
  };

  // All boxes built in rest model space (`localCenter` relative to world origin, then weighted to exact bone!)
  const wHead = worldPosOf('Head');
  const wChest = worldPosOf('Chest');
  const wUAR = worldPosOf('UpperArm_R');
  const wFAR = worldPosOf('Forearm_R');
  const wUAL = worldPosOf('UpperArm_L');
  const wFAL = worldPosOf('Forearm_L');
  const wTR = worldPosOf('Thigh_R');
  const wCR = worldPosOf('Calf_R');
  const wTL = worldPosOf('Thigh_L');
  const wCL = worldPosOf('Calf_L');

  const baseParts = [
    // Head bound to Head bone (center +4px above Neck collar)
    buildRigidSkinBox({wPx: 8, hPx: 8, dPx: 8, ox: 0, oy: 0, localCenter: [wHead[0], wHead[1] + 4 * MC_PX, wHead[2]], boneIndex: idxOf.get('Head')}),
    // Torso bound rigidly to Chest bone (extends Hips..Neck cleanly)
    buildRigidSkinBox({wPx: 8, hPx: 12, dPx: 4, ox: 16, oy: 16, localCenter: [wChest[0], wChest[1] - 2 * MC_PX, wChest[2]], boneIndex: idxOf.get('Chest')}),
    // Right Arm (two concealed rigid segments: UpperArm_R & Forearm_R)
    buildRigidSkinBox({wPx: 4, hPx: 6.8, dPx: 4, ox: 40, oy: 16, yStartPx: 0, yEndPx: 6, bottomIsEnd: false, localCenter: [wUAR[0], wUAR[1] - 1.4 * MC_PX, wUAR[2]], boneIndex: idxOf.get('UpperArm_R')}),
    buildRigidSkinBox({wPx: 4, hPx: 7.6, dPx: 4, ox: 40, oy: 16, yStartPx: 6, yEndPx: 12, bottomIsEnd: true, localCenter: [wFAR[0], wFAR[1] - 2.2 * MC_PX, wFAR[2]], boneIndex: idxOf.get('Forearm_R')}),
    // Left Arm
    buildRigidSkinBox({wPx: 4, hPx: 6.8, dPx: 4, ox: 32, oy: 48, yStartPx: 0, yEndPx: 6, bottomIsEnd: false, localCenter: [wUAL[0], wUAL[1] - 1.4 * MC_PX, wUAL[2]], boneIndex: idxOf.get('UpperArm_L')}),
    buildRigidSkinBox({wPx: 4, hPx: 7.6, dPx: 4, ox: 32, oy: 48, yStartPx: 6, yEndPx: 12, bottomIsEnd: true, localCenter: [wFAL[0], wFAL[1] - 2.2 * MC_PX, wFAL[2]], boneIndex: idxOf.get('Forearm_L')}),
    // Right Leg (Thigh_R & Calf_R with exact concealed knee overlap)
    buildRigidSkinBox({wPx: 4, hPx: 6.8, dPx: 4, ox: 0, oy: 16, yStartPx: 0, yEndPx: 6, bottomIsEnd: false, localCenter: [wTR[0], wTR[1] - 3.4 * MC_PX, wTR[2]], boneIndex: idxOf.get('Thigh_R')}),
    buildRigidSkinBox({wPx: 4, hPx: 7.6, dPx: 4, ox: 0, oy: 16, yStartPx: 6, yEndPx: 12, bottomIsEnd: true, localCenter: [wCR[0], wCR[1] - 2.2 * MC_PX, wCR[2]], boneIndex: idxOf.get('Calf_R')}),
    // Left Leg
    buildRigidSkinBox({wPx: 4, hPx: 6.8, dPx: 4, ox: 16, oy: 48, yStartPx: 0, yEndPx: 6, bottomIsEnd: false, localCenter: [wTL[0], wTL[1] - 3.4 * MC_PX, wTL[2]], boneIndex: idxOf.get('Thigh_L')}),
    buildRigidSkinBox({wPx: 4, hPx: 7.6, dPx: 4, ox: 16, oy: 48, yStartPx: 6, yEndPx: 12, bottomIsEnd: true, localCenter: [wCL[0], wCL[1] - 2.2 * MC_PX, wCL[2]], boneIndex: idxOf.get('Calf_L')}),
  ];

  const overlayParts = [
    buildRigidSkinBox({wPx: 8, hPx: 8, dPx: 8, ox: 32, oy: 0, inflatePx: 0.45, localCenter: [wHead[0], wHead[1] + 4 * MC_PX, wHead[2]], boneIndex: idxOf.get('Head')}),
    buildRigidSkinBox({wPx: 8, hPx: 12, dPx: 4, ox: 16, oy: 32, inflatePx: 0.25, localCenter: [wChest[0], wChest[1] - 2 * MC_PX, wChest[2]], boneIndex: idxOf.get('Chest')}),
  ];

  const skinPng = fs.readFileSync(SKIN_PATH);
  const matBase = new THREE.MeshStandardMaterial({name: 'duel_base', roughness: 0.88, metalness: 0.04});
  const matOverlay = new THREE.MeshStandardMaterial({name: 'duel_overlay', roughness: 0.88, metalness: 0.04, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide});

  const skeleton = new THREE.Skeleton(bones);
  const meshBase = new THREE.SkinnedMesh(mergeSkinnedBoxes(baseParts), matBase);
  meshBase.name = 'DuelFighterA_Body';
  meshBase.bind(skeleton, new THREE.Matrix4());

  const meshOverlay = new THREE.SkinnedMesh(mergeSkinnedBoxes(overlayParts), matOverlay);
  meshOverlay.name = 'DuelFighterA_Overlay';
  meshOverlay.bind(skeleton, new THREE.Matrix4());

  rootObj.add(meshBase);
  rootObj.add(meshOverlay);
  rootObj.updateMatrixWorld(true);

  const glbBuf = await exportGlbWithEmbeddedPng(rootObj, skinPng);

  fs.writeFileSync(OUT_GLB, glbBuf);
  console.log(`Exported rigid-skinned Minecraft GLB: ${OUT_GLB} (${glbBuf.length} bytes, ${bones.length} bones)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
