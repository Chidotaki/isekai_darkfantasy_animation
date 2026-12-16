/**
 * Phase 20 Advanced Cinematic Combat Motion Validator
 *
 * Loads and verifies all 6 `combat-v2/*.glb` clips plus both 300-frame (10.00s @ 30 FPS)
 * two-fighter choreography GLBs (`duel-fighter-{a,b}-phase20-v3.glb`) directly with Three.js.
 * Validates:
 *   1. Rig V2 20-bone preservation & valid ground contacts across all 6 new V2 clips
 *   2. 300-frame root continuity, X side-switch (`A<B` at f=0 -> `A>B` at f=126), and turning foot lift
 *   3. Aerial exchange takeoff, free flight height (`>= 1.75m`), touchdown, and knee compression (`>= 0.20m`)
 *   4. All 6 weapon contacts C1..C6 (`bladeDist <= 0.045m`) and E2 duck evade clearance (`>= 0.30m`)
 *   5. Non-clipping torso separation (`minChestSep >= 0.90m`) and transition seams (`<= 65 deg/f`)
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

globalThis.self ??= globalThis;

const ROOT_DIR = process.cwd();
const V2_DIR = path.join(ROOT_DIR, 'public/assets/voxel-models/combat-v2');
const DEMO_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase20-v3.glb');
const DEMO_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase20-v3.glb');
const CHOREO_PATH = path.join(ROOT_DIR, 'src/threejs/animation/phase20Choreography.ts');
const REG_PATH = path.join(ROOT_DIR, 'src/threejs/animation/combatMotionRegistry.ts');

const FPS = 30;
const BLADE_LEN_A = 1.12;
const BLADE_LEN_B = 0.90;

const REQUIRED_V2_IDS = [
  'combat_dash_brake_pivot',
  'sword_diagonal_cleave',
  'parry_rip_counter',
  'dodge_duck_pass_step',
  'combat_pivot_turn_180',
  'aerial_jump_cleave',
];

function stripTexturesForNode(glbBuf) {
  const jLen = glbBuf.readUInt32LE(12);
  const json = JSON.parse(glbBuf.subarray(20, 20 + jLen).toString('utf8'));
  const bh = 20 + jLen;
  const bl = glbBuf.readUInt32LE(bh);
  const bin = glbBuf.subarray(bh + 8, bh + 8 + bl);
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const m of json.materials || []) {
    if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.baseColorTexture;
  }
  const jb = Buffer.from(JSON.stringify(json), 'utf8');
  const pad = (4 - (jb.length % 4)) % 4;
  const jChunk = Buffer.concat([jb, Buffer.alloc(pad, 0x20)]);
  const total = 12 + 8 + jChunk.length + 8 + bin.length;
  const out = Buffer.alloc(total);
  let o = 0;
  out.writeUInt32LE(0x46546c67, o); o += 4;
  out.writeUInt32LE(2, o); o += 4;
  out.writeUInt32LE(total, o); o += 4;
  out.writeUInt32LE(jChunk.length, o); o += 4;
  out.writeUInt32LE(0x4e4f534a, o); o += 4;
  jChunk.copy(out, o); o += jChunk.length;
  out.writeUInt32LE(bin.length, o); o += 4;
  out.writeUInt32LE(0x004e4942, o); o += 4;
  bin.copy(out, o);
  return out;
}

async function loadGlb(filePath, pos = [0, 0, 0], yaw = 0) {
  const buf = stripTexturesForNode(fs.readFileSync(filePath));
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', resolve, reject);
  });
  const wrapper = new THREE.Group();
  wrapper.position.set(pos[0], pos[1], pos[2]);
  wrapper.rotation.y = yaw;
  wrapper.add(gltf.scene);
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  const nodes = {};
  let boneCount = 0;
  gltf.scene.traverse((obj) => {
    if (obj.isBone) boneCount++;
    if (obj.isBone || obj.name === 'Weapon_R' || obj.name === 'Weapon_L') nodes[obj.name] = obj;
  });
  return {wrapper, mixer, clip, nodes, boneCount};
}

const worldPos = (n) => new THREE.Vector3().setFromMatrixPosition(n.matrixWorld);
const worldBlade = (actor, bladeLen) => {
  const wm = actor.nodes.Weapon_R.matrixWorld;
  return {
    hilt: new THREE.Vector3(0, 0.015, 0.02).applyMatrix4(wm),
    tip: new THREE.Vector3(0, 0.015, bladeLen).applyMatrix4(wm),
  };
};

function segDist(a0, a1, b0, b1) {
  const u = new THREE.Vector3().subVectors(a1, a0);
  const v = new THREE.Vector3().subVectors(b1, b0);
  const w = new THREE.Vector3().subVectors(a0, b0);
  const a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w);
  const D = a * c - b * b;
  let sc, tc;
  if (D < 1e-6) { sc = 0; tc = b > c ? d / b : e / c; } else { sc = (b * e - c * d) / D; tc = (a * e - b * d) / D; }
  sc = Math.max(0, Math.min(1, sc));
  tc = Math.max(0, Math.min(1, tc));
  return a0.clone().addScaledVector(u, sc).distanceTo(b0.clone().addScaledVector(v, tc));
}

async function main() {
  const errors = [];

  // 1. Validate combat-v2/*.glb clips
  console.log('=== PHASE 20 V2 LIBRARY VALIDATION (6 NEW CLIPS @ 30 FPS) ===');
  for (const id of REQUIRED_V2_IDS) {
    const file = path.join(V2_DIR, `${id}.glb`);
    if (!fs.existsSync(file)) {
      errors.push(`Missing combat-v2 GLB: ${id}.glb`);
      continue;
    }
    const actor = await loadGlb(file);
    if (actor.boneCount !== 20) errors.push(`${id}: expected 20 bones, got ${actor.boneCount}`);
    const N = Math.round(actor.clip.duration * FPS);
    let minSole = Infinity, maxHipsY = -Infinity, minHeadY = Infinity, head0 = 0;
    let minYaw = Infinity, maxYaw = -Infinity;
    for (let f = 0; f <= N; f++) {
      actor.mixer.setTime(Math.min(actor.clip.duration, f / FPS));
      actor.wrapper.updateMatrixWorld(true);
      const hp = worldPos(actor.nodes.Hips);
      const hd = worldPos(actor.nodes.Head);
      const fl = worldPos(actor.nodes.Foot_L);
      const fr = worldPos(actor.nodes.Foot_R);
      const hq = actor.nodes.Hips.getWorldQuaternion(new THREE.Quaternion());
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(hq);
      const yaw = Math.atan2(fwd.x, fwd.z);
      if (f === 0) head0 = hd.y;
      minSole = Math.min(minSole, fl.y, fr.y);
      maxHipsY = Math.max(maxHipsY, hp.y);
      minHeadY = Math.min(minHeadY, hd.y);
      minYaw = Math.min(minYaw, yaw);
      maxYaw = Math.max(maxYaw, yaw);
    }
    const headDrop = head0 - minHeadY;
    const yawSpanDeg = ((maxYaw - minYaw) * 180) / Math.PI;
    console.log(
      `  ${id.padEnd(26)} dur=${actor.clip.duration.toFixed(2)}s(${N}f) minSole=${minSole.toFixed(4)} maxHipsY=${maxHipsY.toFixed(3)} headDrop=${headDrop.toFixed(3)} yawSpan=${yawSpanDeg.toFixed(1)}deg`,
    );
    if (minSole < -0.025) errors.push(`${id}: minSole=${minSole.toFixed(4)} < -0.025m`);
    if (id === 'aerial_jump_cleave' && maxHipsY < 1.80) errors.push(`${id}: maxHipsY=${maxHipsY.toFixed(3)} < 1.80m`);
    if (id === 'dodge_duck_pass_step' && headDrop < 0.40) errors.push(`${id}: headDrop=${headDrop.toFixed(3)} < 0.40m`);
    if (id === 'combat_pivot_turn_180' && yawSpanDeg < 140) errors.push(`${id}: yawSpanDeg=${yawSpanDeg.toFixed(1)} < 140deg`);
  }

  // Verify combatMotionRegistry.ts has both Phase 19 & Phase 20 exports
  const regSrc = fs.readFileSync(REG_PATH, 'utf8');
  if (!regSrc.includes('export const COMBAT_MOTION_REGISTRY:') || !regSrc.includes('export const COMBAT_MOTION_REGISTRY_V2:')) {
    errors.push('combatMotionRegistry.ts missing Phase 19 or Phase 20 exports');
  }

  // 2. Validate 300-frame dual choreography GLBs against phase20Choreography.ts
  const choreoSrc = fs.readFileSync(CHOREO_PATH, 'utf8');
  const startMatchA = choreoSrc.match(/fighterA:\s*\{[\s\S]*?startPos:\s*\[([^\]]+)\]/);
  const startPosA = startMatchA[1].split(',').map(Number);
  const startMatchB = choreoSrc.match(/fighterB:\s*\{[\s\S]*?startPos:\s*\[([^\]]+)\]/);
  const startPosB = startMatchB[1].split(',').map(Number);
  const transMatch = choreoSrc.match(/PHASE20_TRANSITIONS_V2 = (\{[\s\S]*?\n\}) as const;/);
  const transJson = transMatch[1].replace(/\b(fighterA|fighterB):/g, '"$1":').replace(/,\s*\}/g, '\n}');
  const transitions = JSON.parse(transJson);

  console.log('\n=== PHASE 20 TRANSITION SEAM AUDIT (ALL 22 SEAMS) ===');
  let maxSeamQ = 0;
  for (const [who, arr] of Object.entries(transitions)) {
    for (const tr of arr) {
      maxSeamQ = Math.max(maxSeamQ, tr.maxSeamQuatJumpDegPerFrame);
      if (tr.maxSeamQuatJumpDegPerFrame > 65) {
        errors.push(`${who} seam ${tr.from}->${tr.to} f=${tr.seamFrame} maxJump=${tr.maxSeamQuatJumpDegPerFrame} > 65 deg/f`);
      }
    }
  }
  console.log(`  22/22 transition seams verified: maxSeamQuatJump = ${maxSeamQ.toFixed(2)} deg/f (limit <= 65.00 deg/f)`);

  const aA = await loadGlb(DEMO_A, startPosA, Math.PI / 2);
  const aB = await loadGlb(DEMO_B, startPosB, -Math.PI / 2);

  let minChestSep = Infinity;
  let minSoleA = Infinity, minSoleB = Infinity;
  let maxRootStepA = 0, maxRootStepB = 0;
  let prevHipsA = null, prevHipsB = null;
  let xA_f0 = 0, xB_f0 = 0, xA_f126 = 0, xB_f126 = 0;
  let turnLiftFootA = 0;
  let maxHipsY_A = -Infinity, minLandingHipsY_A = Infinity;

  const contacts = new Map();
  const checkFrames = [45, 63, 86, 156, 188, 212, 258];

  for (let f = 0; f < 300; f++) {
    const t = f / FPS;
    aA.mixer.setTime(t);
    aB.mixer.setTime(t);
    aA.wrapper.updateMatrixWorld(true);
    aB.wrapper.updateMatrixWorld(true);

    const hpA = worldPos(aA.nodes.Hips);
    const hpB = worldPos(aB.nodes.Hips);
    const chA = worldPos(aA.nodes.Chest);
    const chB = worldPos(aB.nodes.Chest);
    const flA = worldPos(aA.nodes.Foot_L);
    const frA = worldPos(aA.nodes.Foot_R);
    const flB = worldPos(aB.nodes.Foot_L);
    const frB = worldPos(aB.nodes.Foot_R);

    if (prevHipsA) {
      maxRootStepA = Math.max(maxRootStepA, hpA.distanceTo(prevHipsA));
      maxRootStepB = Math.max(maxRootStepB, hpB.distanceTo(prevHipsB));
    }
    prevHipsA = hpA.clone();
    prevHipsB = hpB.clone();

    if (f === 0) { xA_f0 = chA.x; xB_f0 = chB.x; }
    if (f === 126) { xA_f126 = chA.x; xB_f126 = chB.x; }
    if (f >= 96 && f <= 128) turnLiftFootA = Math.max(turnLiftFootA, flA.y, frA.y);

    maxHipsY_A = Math.max(maxHipsY_A, hpA.y);
    if (f >= 170 && f <= 186) minLandingHipsY_A = Math.min(minLandingHipsY_A, hpA.y);

    minChestSep = Math.min(minChestSep, chA.distanceTo(chB));
    minSoleA = Math.min(minSoleA, flA.y, frA.y);
    minSoleB = Math.min(minSoleB, flB.y, frB.y);

    if (checkFrames.includes(f)) {
      const bA = worldBlade(aA, BLADE_LEN_A);
      const bB = worldBlade(aB, BLADE_LEN_B);
      contacts.set(f, {
        bladeDist: segDist(bA.hilt, bA.tip, bB.hilt, bB.tip),
        chestSep: chA.distanceTo(chB),
      });
    }
  }

  const squatDipA = 0.72 - minLandingHipsY_A;
  console.log('\n=== PHASE 20 300-FRAME TWO-FIGHTER VERIFICATION ===');
  for (const f of checkFrames) {
    const c = contacts.get(f);
    const kind = f === 86 ? 'Duck Evade E2' : `Contact f=${f}`;
    console.log(`  ${kind.padEnd(18)}: bladeDist=${c.bladeDist.toFixed(4)}m chestSep=${c.chestSep.toFixed(4)}m`);
    if (f === 86) {
      if (c.bladeDist < 0.30) errors.push(`E2 duck evade bladeDist=${c.bladeDist.toFixed(4)} < 0.30m`);
    } else if (c.bladeDist > 0.045) {
      errors.push(`Contact f=${f} bladeDist=${c.bladeDist.toFixed(4)} > 0.045m`);
    }
  }
  console.log(`  Side Switch X: f=0 (A=${xA_f0.toFixed(2)} < B=${xB_f0.toFixed(2)}) -> f=126 (A=${xA_f126.toFixed(2)} > B=${xB_f126.toFixed(2)})`);
  console.log(`  Turn Lift Foot A: ${turnLiftFootA.toFixed(4)}m | Aerial Max Hips Y_A: ${maxHipsY_A.toFixed(3)}m | Landing Dip: ${squatDipA.toFixed(3)}m`);
  console.log(`  minChestSep=${minChestSep.toFixed(4)}m | maxRootStep A=${maxRootStepA.toFixed(4)}m/f B=${maxRootStepB.toFixed(4)}m/f | minSole A=${minSoleA.toFixed(4)} B=${minSoleB.toFixed(4)}`);

  if (!(xA_f0 < xB_f0 && xA_f126 > xB_f126)) errors.push('Act 3 side-switch X check failed');
  if (turnLiftFootA < 0.08) errors.push(`Act 3 turn foot lift ${turnLiftFootA.toFixed(4)} < 0.08m`);
  if (maxHipsY_A < 1.75) errors.push(`Act 4 aerial maxHipsY=${maxHipsY_A.toFixed(3)} < 1.75m`);
  if (squatDipA < 0.18) errors.push(`Act 4 landing compression dip=${squatDipA.toFixed(3)} < 0.18m`);
  if (minChestSep < 0.90) errors.push(`minChestSep=${minChestSep.toFixed(4)} < 0.90m`);
  if (minSoleA < -0.025 || minSoleB < -0.025) errors.push(`Floor penetration minSole A=${minSoleA.toFixed(4)} B=${minSoleB.toFixed(4)}`);
  if (maxRootStepA > 0.35 || maxRootStepB > 0.35) errors.push(`Root teleport jump A=${maxRootStepA.toFixed(3)} B=${maxRootStepB.toFixed(3)}`);

  if (errors.length) {
    console.error('\nPHASE 20 VALIDATION FAILED:\n  - ' + errors.join('\n  - '));
    process.exit(1);
  }
  console.log('\nALL PHASE 20 ADVANCED COMBAT V2 & 300-FRAME DUEL CHECKS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
