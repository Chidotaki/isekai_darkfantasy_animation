import { buildSeamlessSkin, updateBendRings } from '../rig/seamless.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { type CompiledCharacterTrack } from '../authoring/compiler.js';
import { quatAngle, quatEnsureHemisphere } from '../math/quat.js';
import { MC_PX, type VoxelRigSpec } from '../rig/voxelRig.js';
import { buildWeaponGripContract } from '../rig/weaponGrip.js';

const THREE_ROOT = process.env.EKZA_THREE_ROOT ?? 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three';

/* eslint-disable @typescript-eslint/no-explicit-any */
type ThreeAny = any;

async function loadThreeModules(): Promise<{
  THREE: ThreeAny;
  GLTFExporter: new () => { parse: (obj: unknown, onDone: (res: ThreeAny) => void, onErr: (e: unknown) => void, opts: unknown) => void };
  GLTFLoader: new () => { parse: (buf: ArrayBuffer, path: string, onDone: (gltf: ThreeAny) => void, onErr: (e: unknown) => void) => void };
}> {
  const threeMod = await import(pathToFileURL(path.join(THREE_ROOT, 'build/three.module.js')).href);
  const expMod = await import(pathToFileURL(path.join(THREE_ROOT, 'examples/jsm/exporters/GLTFExporter.js')).href);
  const loadMod = await import(pathToFileURL(path.join(THREE_ROOT, 'examples/jsm/loaders/GLTFLoader.js')).href);
  return { THREE: threeMod, GLTFExporter: expMod.GLTFExporter, GLTFLoader: loadMod.GLTFLoader };
}

function ensureNodeFileReader(): void {
  const g = globalThis as Record<string, unknown>;
  if (!g['FileReader']) {
    g['FileReader'] = class {
      public result: unknown = null;
      public onloadend?: () => void;
      public onload?: (e: { target: unknown }) => void;
      readAsArrayBuffer(blob: Blob): void {
        blob.arrayBuffer().then((b) => {
          this.result = b;
          this.onloadend?.();
          this.onload?.({ target: this });
        });
      }
      readAsDataURL(blob: Blob): void {
        blob.arrayBuffer().then((b) => {
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(b).toString('base64')}`;
          this.onloadend?.();
          this.onload?.({ target: this });
        });
      }
    };
  }
  if (!g['self']) g['self'] = globalThis;
}

function buildRigidSkinBox(
  THREE: ThreeAny,
  opts: {
    wPx: number;
    hPx: number;
    dPx: number;
    ox: number;
    oy: number;
    inflatePx?: number;
    yStartPx?: number;
    yEndPx?: number | null;
    bottomIsEnd?: boolean;
    localCenter: [number, number, number];
    boneIndex: number;
    scale: number;
  },
): ThreeAny {
  const s = opts.scale;
  const inf = opts.inflatePx ?? 0;
  const yStartPx = opts.yStartPx ?? 0;
  const fullSegH = opts.yEndPx == null ? opts.hPx : opts.yEndPx - yStartPx;
  const geom = new THREE.BoxGeometry(
    (opts.wPx + inf * 2) * MC_PX * s,
    (opts.hPx + inf * 2) * MC_PX * s,
    (opts.dPx + inf * 2) * MC_PX * s,
  );
  const sideY = opts.oy + opts.dPx + yStartPx;
  const bottomFace =
    opts.bottomIsEnd !== false
      ? [opts.ox + opts.dPx + opts.wPx, opts.oy, opts.wPx, opts.dPx]
      : [opts.ox + opts.dPx, opts.oy, opts.wPx, opts.dPx];

  const faces = [
    [opts.ox + opts.dPx + opts.wPx, sideY, opts.dPx, fullSegH],
    [opts.ox, sideY, opts.dPx, fullSegH],
    [opts.ox + opts.dPx, opts.oy, opts.wPx, opts.dPx],
    bottomFace,
    [opts.ox + opts.dPx, sideY, opts.wPx, fullSegH],
    [opts.ox + opts.dPx + opts.wPx + opts.dPx, sideY, opts.wPx, fullSegH],
  ];

  const uv = geom.attributes['uv']!;
  faces.forEach(([x, y, w, h], faceIdx) => {
    const u0 = x! / 64;
    const u1 = (x! + w!) / 64;
    const vTop = y! / 64;
    const vBot = (y! + h!) / 64;
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, vTop);
    uv.setXY(base + 1, u1, vTop);
    uv.setXY(base + 2, u0, vBot);
    uv.setXY(base + 3, u1, vBot);
  });
  uv.needsUpdate = true;

  geom.translate(opts.localCenter[0] * s, opts.localCenter[1] * s, opts.localCenter[2] * s);

  const count = geom.attributes['position']!.count;
  const si = new Uint16Array(count * 4);
  const sw = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    si[i * 4] = opts.boneIndex;
    sw[i * 4] = 1.0;
  }
  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return geom;
}

function mergeSkinnedBoxes(THREE: ThreeAny, geoms: ThreeAny[]): ThreeAny {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geoms) {
    totalVerts += g.attributes['position']!.count;
    totalIdx += g.index!.count;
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
    const n = g.attributes['position']!.count;
    pos.set(g.attributes['position']!.array as Float32Array, vOff * 3);
    norm.set(g.attributes['normal']!.array as Float32Array, vOff * 3);
    uv.set(g.attributes['uv']!.array as Float32Array, vOff * 2);
    si.set(g.attributes['skinIndex']!.array as Uint16Array, vOff * 4);
    sw.set(g.attributes['skinWeight']!.array as Float32Array, vOff * 4);
    const idx = g.index!.array;
    for (let k = 0; k < idx.length; k++) indices[iOff + k] = idx[k]! + vOff;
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

function resolveSkinAbsolutePath(skinPath: string, workspaceRoot = 'D:/AnimationEngineProject'): string {
  return path.isAbsolute(skinPath) ? skinPath : path.join(workspaceRoot, skinPath);
}

/**
 * Builds a rigid pixel-voxel sword mesh positioned by the authoritative 6-DOF `WeaponGripContract`
 * (`glbExporter.ts` attaches it under `Weapon_R`, with handle spanning the palm grasp volume and crossguard/blade
 * emerging strictly ahead of the 4x4 fist front face with 0mm burial).
 */
function buildPixelSwordMesh(
  THREE: ThreeAny,
  rig: VoxelRigSpec,
  bladeColorHex: number,
  edgeColorHex: number,
  hiltColorHex: number,
): ThreeAny {
  const g = new THREE.Group();
  g.name = `${rig.metadata.id}_PixelSword`;
  const contract = buildWeaponGripContract(rig, rig.weapons[0]);
  const s = contract.scale;
  const [h0, h1] = contract.handleSpanLocal;
  const handleLen = Math.max(0.05, h1[2] - h0[2]);
  const handleCenterZ = (h0[2] + h1[2]) * 0.5;

  const cg = contract.crossguardBoundsLocal;
  const cgW = cg.max[0] - cg.min[0];
  const cgH = cg.max[1] - cg.min[1];
  const cgD = cg.max[2] - cg.min[2];
  const cgCenterZ = (cg.min[2] + cg.max[2]) * 0.5;

  const baseZ = contract.bladeBaseLocal[2];
  const tipZ = contract.bladeTipLocal[2];
  const bladeLen = Math.max(0.20, tipZ - baseZ);
  const tipCapLen = 0.085 * s;
  const mainLen = Math.max(0.15, bladeLen - tipCapLen * 0.5);

  const gripMat = new THREE.MeshStandardMaterial({ name: 'sword_hilt', color: hiltColorHex, roughness: 0.65, metalness: 0.35 });
  const bladeMat = new THREE.MeshStandardMaterial({ name: 'sword_blade', color: bladeColorHex, roughness: 0.28, metalness: 0.85 });
  const edgeMat = new THREE.MeshStandardMaterial({
    name: 'sword_edge',
    color: edgeColorHex,
    emissive: edgeColorHex,
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.75,
  });

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.030 * s, 0.034 * s, handleLen), gripMat);
  handle.name = 'sword_handle';
  handle.position.set(0, 0, handleCenterZ);
  g.add(handle);

  // Subtle pommel cap behind the -Z back of fist so grasp reads cleanly
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.042 * s, 0.046 * s, 0.026 * s), gripMat);
  pommel.name = 'sword_pommel';
  pommel.position.set(0, 0, h0[2] - 0.006 * s);
  g.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(cgW, cgH, cgD), gripMat);
  guard.name = 'sword_crossguard';
  guard.position.set(0, 0, cgCenterZ);
  g.add(guard);

  // Tapered voxel blade core + bright cutting edge strip strictly starting at bladeBaseLocal[2] (> +1.96px fist face!)
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.018 * s, 0.056 * s, mainLen), bladeMat);
  core.name = 'sword_blade_core';
  core.position.set(0, 0.008 * s, baseZ + mainLen * 0.5);
  g.add(core);

  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.022 * s, 0.022 * s, mainLen), edgeMat);
  edge.name = 'sword_blade_edge';
  edge.position.set(0, 0.042 * s, baseZ + mainLen * 0.5);
  g.add(edge);

  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.018 * s, 0.036 * s, tipCapLen), edgeMat);
  tip.name = 'sword_blade_tip';
  tip.position.set(0, 0.014 * s, tipZ - tipCapLen * 0.5);
  g.add(tip);

  return g;
}

export interface GlbExportOptions {
  readonly outPath: string;
  readonly track: CompiledCharacterTrack;
  readonly times: readonly number[];
  readonly workspaceRoot?: string;
  readonly includeMesh?: boolean;
  readonly includeWeapon?: boolean;
  readonly verifyChecksum?: boolean;
}

export interface GlbRoundTripReport {
  readonly ok: boolean;
  readonly path: string;
  readonly byteLength: number;
  readonly boneCount: number;
  readonly missingBones: readonly string[];
  readonly weaponAttachedToWeaponR: boolean;
  readonly skinSha256: string;
  readonly skinMatchesLocked: boolean;
  readonly clipCount: number;
  readonly maxSampleRotErrorDeg: number;
  readonly maxSamplePosErrorM: number;
}

/**
 * Exports a CompiledCharacterTrack directly into a Three.js & Ekza-compatible GLB with
 * verified Character Design V1 locked 64x64 skin, 20-bone rigid cuboid skeleton, pixel sword on Weapon_R,
 * and baked hemisphere-continuous animation clip.
 */
export async function exportCompiledCharacterToGlb(opts: GlbExportOptions): Promise<GlbRoundTripReport> {
  ensureNodeFileReader();
  const { THREE, GLTFExporter } = await loadThreeModules();
  const rig = opts.track.rig;
  const s = rig.metadata.scale;
  const skinAbs = resolveSkinAbsolutePath(rig.visual.skinPath, opts.workspaceRoot);
  const skinPng = fs.readFileSync(skinAbs);
  const actualSha = crypto.createHash('sha256').update(skinPng).digest('hex').toUpperCase();
  const skinMatchesLocked = actualSha === rig.visual.skinSha256.toUpperCase();
  if (opts.verifyChecksum !== false && !skinMatchesLocked) {
    throw new Error(`Locked skin SHA-256 mismatch for ${rig.metadata.id}: expected ${rig.visual.skinSha256}, got ${actualSha}`);
  }

  // Construct Three.js Bone hierarchy matching rig.bones order exactly
  const threeBones: ThreeAny[] = [];
  for (const b of rig.bones) {
    const bone = new THREE.Bone();
    bone.name = b.name;
    bone.position.set(b.restLocal.t[0], b.restLocal.t[1], b.restLocal.t[2]);
    threeBones.push(bone);
  }
  for (const b of rig.bones) {
    if (b.parentIndex >= 0) threeBones[b.parentIndex]!.add(threeBones[b.index]!);
  }

  const rootGroup = new THREE.Group();
  rootGroup.name = `${rig.metadata.id}_EkzaRig`;
  rootGroup.add(threeBones[0]!);
  rootGroup.updateMatrixWorld(true);

  let skin: ReturnType<typeof buildSeamlessSkin> | undefined;
  if (opts.includeMesh !== false) {
    const worldPosOf = (name: string): [number, number, number] => {
      const idx = rig.boneIndexByName.get(name)!;
      const v = new THREE.Vector3();
      threeBones[idx]!.getWorldPosition(v);
      return [v.x / s, v.y / s, v.z / s];
    };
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

    const limbParts = (p: {
      ox: number;
      oy: number;
      wUpper: [number, number, number];
      wLower: [number, number, number];
      upperBone: string;
      lowerBone: string;
      upperCenterDeltaPx: number;
    }) => [
      buildRigidSkinBox(THREE, {
        wPx: 4, hPx: 6.3, dPx: 4, ox: p.ox, oy: p.oy, yStartPx: 0, yEndPx: 6, bottomIsEnd: false,
        localCenter: [p.wUpper[0], p.wUpper[1] + p.upperCenterDeltaPx * MC_PX, p.wUpper[2]],
        boneIndex: rig.boneIndexByName.get(p.upperBone)!, scale: s,
      }),
      buildRigidSkinBox(THREE, {
        wPx: 3.74, hPx: 2.6, dPx: 3.74, ox: p.ox, oy: p.oy, yStartPx: 4.5, yEndPx: 7.0, bottomIsEnd: false,
        localCenter: [p.wLower[0], p.wLower[1], p.wLower[2]],
        boneIndex: rig.boneIndexByName.get(p.upperBone)!, scale: s,
      }),
      buildRigidSkinBox(THREE, {
        wPx: 3.92, hPx: 6.25, dPx: 3.92, ox: p.ox, oy: p.oy, yStartPx: 6, yEndPx: 12, bottomIsEnd: true,
        localCenter: [p.wLower[0], p.wLower[1] - 2.875 * MC_PX, p.wLower[2]],
        boneIndex: rig.boneIndexByName.get(p.lowerBone)!, scale: s,
      }),
    ];

    const baseParts = [
      buildRigidSkinBox(THREE, {
        wPx: 8, hPx: 8, dPx: 8, ox: 0, oy: 0,
        localCenter: [wHead[0], wHead[1] + 4 * MC_PX, wHead[2]],
        boneIndex: rig.boneIndexByName.get('Head')!, scale: s,
      }),
      buildRigidSkinBox(THREE, {
        wPx: 8, hPx: 12, dPx: 4, ox: 16, oy: 16,
        localCenter: [wChest[0], wChest[1] - 2 * MC_PX, wChest[2]],
        boneIndex: rig.boneIndexByName.get('Chest')!, scale: s,
      }),
      ...limbParts({ ox: 40, oy: 16, wUpper: wUAR, wLower: wFAR, upperBone: 'UpperArm_R', lowerBone: 'Forearm_R', upperCenterDeltaPx: -1.15 }),
      ...limbParts({ ox: 32, oy: 48, wUpper: wUAL, wLower: wFAL, upperBone: 'UpperArm_L', lowerBone: 'Forearm_L', upperCenterDeltaPx: -1.15 }),
      ...limbParts({ ox: 0, oy: 16, wUpper: wTR, wLower: wCR, upperBone: 'Thigh_R', lowerBone: 'Calf_R', upperCenterDeltaPx: -3.15 }),
      ...limbParts({ ox: 16, oy: 48, wUpper: wTL, wLower: wCL, upperBone: 'Thigh_L', lowerBone: 'Calf_L', upperCenterDeltaPx: -3.15 }),
    ];

    const overlayParts = [
      buildRigidSkinBox(THREE, {
        wPx: 8, hPx: 8, dPx: 8, ox: 32, oy: 0, inflatePx: 0.45,
        localCenter: [wHead[0], wHead[1] + 4 * MC_PX, wHead[2]],
        boneIndex: rig.boneIndexByName.get('Head')!, scale: s,
      }),
      buildRigidSkinBox(THREE, {
        wPx: 8, hPx: 12, dPx: 4, ox: 16, oy: 32, inflatePx: 0.25,
        localCenter: [wChest[0], wChest[1] - 2 * MC_PX, wChest[2]],
        boneIndex: rig.boneIndexByName.get('Chest')!, scale: s,
      }),
    ];

    if (rig.visual.seamless) {
      skin = buildSeamlessSkin(THREE, rig, threeBones);
      threeBones[rig.boneIndexByName.get('Hips')!].userData.bendProfile = skin.profile;
      for (const parts of [baseParts, overlayParts]) parts.splice(1).forEach(g => g.dispose());
      baseParts.push(...skin.body);
      overlayParts.push(...skin.overlay);
      rootGroup.updateMatrixWorld(true);
    }
    const skeleton = new THREE.Skeleton(threeBones);
    const matBase = new THREE.MeshStandardMaterial({ name: `${rig.metadata.id}_base`, roughness: 0.88, metalness: 0.04 });
    const matOverlay = new THREE.MeshStandardMaterial({
      name: `${rig.metadata.id}_overlay`,
      roughness: 0.88,
      metalness: 0.04,
      transparent: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    const meshBase = new THREE.SkinnedMesh(mergeSkinnedBoxes(THREE, baseParts), matBase);
    meshBase.name = `${rig.metadata.id}_Body`;
    meshBase.bind(skeleton, new THREE.Matrix4());
    const meshOverlay = new THREE.SkinnedMesh(mergeSkinnedBoxes(THREE, overlayParts), matOverlay);
    meshOverlay.name = `${rig.metadata.id}_Overlay`;
    meshOverlay.bind(skeleton, new THREE.Matrix4());
    rootGroup.add(meshBase);
    rootGroup.add(meshOverlay);

    // Attach crisp voxel sword on Weapon_R when includeWeapon !== false
    if (opts.includeWeapon !== false && rig.weapons.length > 0) {
      const isYuu = rig.metadata.id === 'asakura-yuu';
      const sword = buildPixelSwordMesh(
        THREE,
        rig,
        isYuu ? 0x9fb8d8 : 0xc29a8c,
        isYuu ? 0x38bdf8 : 0xf43f5e,
        isYuu ? 0x1e293b : 0x78350f,
      );
      threeBones[rig.boneIndexByName.get('Weapon_R')!]!.add(sword);
    }
  }

  // Bake animation clip tracks (Root position + Hips position + all bone quaternions with hemisphere alignment)
  const timesArr = Float32Array.from(opts.times);
  const keyTracks: ThreeAny[] = [];

  for (const b of rig.bones) {
    if (b.name === 'Root' || b.name === 'Hips') {
      const pVals = new Float32Array(opts.times.length * 3);
      for (let fi = 0; fi < opts.times.length; fi++) {
        const p = opts.track.frames[fi]!.pose.getLocalPos(b.index);
        pVals[fi * 3] = p[0];
        pVals[fi * 3 + 1] = p[1];
        pVals[fi * 3 + 2] = p[2];
      }
      keyTracks.push(new THREE.VectorKeyframeTrack(`${b.name}.position`, timesArr, pVals));
    }

    const qVals = new Float32Array(opts.times.length * 4);
    let prevQ: [number, number, number, number] = [0, 0, 0, 1];
    for (let fi = 0; fi < opts.times.length; fi++) {
      const rawQ = opts.track.frames[fi]!.pose.getLocalQuat(b.index);
      const aligned = fi === 0 ? rawQ : quatEnsureHemisphere(prevQ, rawQ);
      prevQ = [aligned[0], aligned[1], aligned[2], aligned[3]];
      qVals[fi * 4] = aligned[0];
      qVals[fi * 4 + 1] = aligned[1];
      qVals[fi * 4 + 2] = aligned[2];
      qVals[fi * 4 + 3] = aligned[3];
    }
    keyTracks.push(new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, timesArr, qVals));
  }

  if (skin) {
    const data = skin.rings.map(() => ({p: [] as number[], q: [] as number[], s: [] as number[]}));
    for (const frame of opts.track.frames) {
      for (const b of rig.bones) threeBones[b.index].quaternion.fromArray(frame.pose.getLocalQuat(b.index));
      updateBendRings(THREE, skin);
      skin.rings.forEach(({bone}, i) => {
        const sample = data[i]!;
        sample.p.push(...bone.position.toArray());
        sample.q.push(...bone.quaternion.toArray());
        sample.s.push(...bone.scale.toArray());
      });
    }
    skin.rings.forEach(({bone,control,t}, i) => {
      const {p,q,s} = data[i]!;
      keyTracks.push(new THREE.VectorKeyframeTrack(bone.name+'.position', timesArr, p),
        new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion', timesArr, q),
        new THREE.VectorKeyframeTrack(bone.name+'.scale', timesArr, s));
      bone.position.copy(control.position);
      bone.position.y += (0.5-t)*7*skin!.px;
      bone.quaternion.identity();
      bone.scale.setScalar(1);
    });
    for (const b of rig.bones) threeBones[b.index].quaternion.identity();
    rootGroup.updateMatrixWorld(true);
  }
  const clip = new THREE.AnimationClip(`${opts.track.id}_EkzaCombat`, timesArr[timesArr.length - 1] ?? 0, keyTracks);

  // Serialize to glTF JSON & manually inject exact PNG skin bufferView for base & overlay materials
  const exporter = new GLTFExporter();
  const gltfJson = (await new Promise<ThreeAny>((resolve, reject) => {
    exporter.parse(rootGroup, (res: ThreeAny) => resolve(res), reject, {
      binary: false,
      onlyVisible: true,
      animations: [clip],
    });
  })) as {
    buffers: Array<{ uri?: string; byteLength: number }>;
    bufferViews: Array<{ buffer: number; byteOffset: number; byteLength: number }>;
    images?: unknown[];
    samplers?: unknown[];
    textures?: unknown[];
    materials?: Array<{ name?: string; pbrMetallicRoughness?: Record<string, unknown>; alphaMode?: string; alphaCutoff?: number; doubleSided?: boolean }>;
  };

  const origBin = Buffer.from(gltfJson.buffers[0]!.uri!.split(',')[1]!, 'base64');
  const pad4 = (n: number) => (4 - (n % 4)) % 4;
  const origPad = pad4(origBin.length);
  const pngOffset = origBin.length + origPad;
  const pngPad = pad4(skinPng.length);
  const combinedBin = Buffer.concat([origBin, Buffer.alloc(origPad, 0), skinPng, Buffer.alloc(pngPad, 0)]);

  delete gltfJson.buffers[0]!.uri;
  gltfJson.buffers[0]!.byteLength = combinedBin.length;

  if (opts.includeMesh !== false) {
    const pngViewIdx = gltfJson.bufferViews.length;
    gltfJson.bufferViews.push({ buffer: 0, byteOffset: pngOffset, byteLength: skinPng.length });
    gltfJson.images = [{ bufferView: pngViewIdx, mimeType: 'image/png', name: rig.metadata.id }];
    gltfJson.samplers = [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }];
    gltfJson.textures = [{ sampler: 0, source: 0, name: rig.metadata.id }];
    for (const mat of gltfJson.materials ?? []) {
      if (mat.name === `${rig.metadata.id}_base` || mat.name === `${rig.metadata.id}_overlay`) {
        mat.pbrMetallicRoughness = mat.pbrMetallicRoughness ?? {};
        mat.pbrMetallicRoughness['baseColorTexture'] = { index: 0 };
        if (mat.name === `${rig.metadata.id}_overlay`) {
          mat.alphaMode = 'MASK';
          mat.alphaCutoff = 0.5;
          mat.doubleSided = true;
        }
      }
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

  fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });
  fs.writeFileSync(opts.outPath, glb);

  return verifyGlbRoundTrip(opts.outPath, opts.track, opts.times, actualSha, skinMatchesLocked);
}

/** Re-imports the exported GLB via Three.js GLTFLoader and measures sample fidelity vs compiled frames. */
export async function verifyGlbRoundTrip(
  glbPath: string,
  expectedTrack: CompiledCharacterTrack,
  times: readonly number[],
  skinSha256: string,
  skinMatchesLocked: boolean,
): Promise<GlbRoundTripReport> {
  const { THREE, GLTFLoader } = await loadThreeModules();
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const loader = new GLTFLoader();
  const gltf = (await new Promise<ThreeAny>((resolve, reject) => {
    loader.parse(ab, '', resolve, reject);
  })) as { scene: ThreeAny; animations: ThreeAny[] };

  const foundBones = new Map<string, ThreeAny>();
  gltf.scene.traverse((obj: ThreeAny) => {
    if (obj.isBone) foundBones.set(obj.name, obj);
  });

  const missingBones = expectedTrack.rig.bones
    .map((b) => b.name)
    .filter((name) => !foundBones.has(name));

  const weaponR = foundBones.get('Weapon_R');
  const weaponAttachedToWeaponR = Boolean(weaponR && weaponR.children.length > 0);

  let maxRotErrDeg = 0;
  let maxPosErrM = 0;
  if (gltf.animations.length > 0 && missingBones.length === 0) {
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const action = mixer.clipAction(gltf.animations[0]!);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();

    // Verify 12 evenly distributed timestamps across the clip
    const step = Math.max(1, Math.floor(times.length / 12));
    for (let fi = 0; fi < times.length; fi += step) {
      mixer.setTime(times[fi]!);
      gltf.scene.updateMatrixWorld(true);
      const expPose = expectedTrack.frames[fi]!.pose;
      for (const b of expectedTrack.rig.bones) {
        const obj = foundBones.get(b.name)!;
        const qExp = expPose.getLocalQuat(b.index);
        const qGot: [number, number, number, number] = [obj.quaternion.x, obj.quaternion.y, obj.quaternion.z, obj.quaternion.w];
        const errDeg = (quatAngle(qExp, qGot) * 180) / Math.PI;
        if (errDeg > maxRotErrDeg) maxRotErrDeg = errDeg;

        if (b.name === 'Root' || b.name === 'Hips') {
          const pExp = expPose.getLocalPos(b.index);
          const posErr = Math.hypot(obj.position.x - pExp[0], obj.position.y - pExp[1], obj.position.z - pExp[2]);
          if (posErr > maxPosErrM) maxPosErrM = posErr;
        }
      }
    }
  }

  return {
    ok: missingBones.length === 0 && maxRotErrDeg < 0.5 && maxPosErrM < 0.002,
    path: glbPath,
    byteLength: buf.length,
    boneCount: foundBones.size,
    missingBones,
    weaponAttachedToWeaponR,
    skinSha256,
    skinMatchesLocked,
    clipCount: gltf.animations.length,
    maxSampleRotErrorDeg: Number(maxRotErrDeg.toFixed(4)),
    maxSamplePosErrorM: Number(maxPosErrM.toFixed(6)),
  };
}
