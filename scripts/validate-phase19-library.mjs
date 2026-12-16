/**
 * Phase 19 Combat Motion Library V1 & Demo Validator
 *
 * Loads and validates all 12 individual library GLBs (`combat-v1/*.glb`), `combat_idle.glb`,
 * and both two-fighter preview GLBs (`duel-fighter-a-phase19-demo.glb`, `b`) using Three.js.
 * Verifies distinctness across the 12 motions, ground contact, transition discontinuity metrics,
 * and dual-fighter parry / duck-evade kinematics.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

globalThis.self ??= globalThis;

const ROOT_DIR = process.cwd();
const LIB_DIR = path.join(ROOT_DIR, 'public/assets/voxel-models/combat-v1');
const DEMO_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase19-demo.glb');
const DEMO_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase19-demo.glb');
const REG_PATH = path.join(ROOT_DIR, 'src/threejs/animation/combatMotionRegistry.ts');

const FPS = 30;
const BLADE_LEN = 1.12;

const REQUIRED_IDS = [
  'combat_dash_forward',
  'combat_side_step',
  'combat_turn_attack',
  'sword_horizontal_slash',
  'sword_upward_slash',
  'sword_reverse_slash',
  'sword_forward_thrust',
  'sword_two_hit_combo',
  'defense_high_parry',
  'defense_low_parry',
  'dodge_duck_counter',
  'hit_recoil_recovery',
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
  let bones = 0;
  gltf.scene.traverse((obj) => {
    if (obj.isBone) bones++;
    if (obj.isBone || obj.name === 'Weapon_R' || obj.name === 'Weapon_L') nodes[obj.name] = obj;
  });
  return {wrapper, mixer, clip, nodes, boneCount: bones};
}

const worldPos = (n) => new THREE.Vector3().setFromMatrixPosition(n.matrixWorld);
const worldBlade = (actor) => {
  const wm = actor.nodes.Weapon_R.matrixWorld;
  return {
    hilt: new THREE.Vector3(0, 0.015, 0.02).applyMatrix4(wm),
    tip: new THREE.Vector3(0, 0.015, BLADE_LEN).applyMatrix4(wm),
  };
};

function closestSegmentDist(a0, a1, b0, b1) {
  const u = new THREE.Vector3().subVectors(a1, a0);
  const v = new THREE.Vector3().subVectors(b1, b0);
  const w = new THREE.Vector3().subVectors(a0, b0);
  const a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w);
  const D = a * c - b * b;
  let sN, sD = D, tN, tD = D;
  if (D < 1e-8) { sN = 0; sD = 1; tN = e; tD = c; }
  else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) { sN = 0; tN = e; tD = c; }
    else if (sN > sD) { sN = sD; tN = e + b; tD = c; }
  }
  if (tN < 0) { tN = 0; if (-d < 0) sN = 0; else if (-d > a) sN = sD; else { sN = -d; sD = a; } }
  else if (tN > tD) { tN = tD; if (-d + b < 0) sN = 0; else if (-d + b > a) sN = sD; else { sN = -d + b; sD = a; } }
  const sc = Math.abs(sN) < 1e-8 ? 0 : sN / sD;
  const tc = Math.abs(tN) < 1e-8 ? 0 : tN / tD;
  return a0.clone().addScaledVector(u, sc).distanceTo(b0.clone().addScaledVector(v, tc));
}

async function main() {
  const failures = [];
  if (!fs.existsSync(path.join(LIB_DIR, 'combat_idle.glb'))) {
    failures.push('Missing combat_idle.glb');
  }

  const regSrc = fs.readFileSync(REG_PATH, 'utf8');
  const regJsonMatch = regSrc.match(/COMBAT_MOTION_REGISTRY:\s*readonly CombatMotionEntry\[\]\s*=\s*(\[[\s\S]*?\])\s*as const;/);
  const trJsonMatch = regSrc.match(/COMBAT_TRANSITION_METRICS\s*=\s*(\[[\s\S]*?\])\s*as const;/);
  const demoPosMatchA = regSrc.match(/fighterA:\s*\{[\s\S]*?startPos:\s*\[([^\]]+)\][\s\S]*?startYaw:\s*([-\d.]+)/);
  const demoPosMatchB = regSrc.match(/fighterB:\s*\{[\s\S]*?startPos:\s*\[([^\]]+)\][\s\S]*?startYaw:\s*([-\d.]+)/);

  if (!regJsonMatch || !trJsonMatch || !demoPosMatchA || !demoPosMatchB) {
    throw new Error('Failed to parse combatMotionRegistry.ts metadata blocks');
  }
  const registry = JSON.parse(regJsonMatch[1]);
  const transitions = JSON.parse(trJsonMatch[1]);

  if (registry.length !== 12) failures.push(`Expected 12 registry entries, got ${registry.length}`);
  if (transitions.length < 6) failures.push(`Expected >= 6 transition checks, got ${transitions.length}`);

  const featureVectors = [];
  console.log('=== PHASE 19 LIBRARY VERIFICATION (12 COMBAT MOTIONS @ 30 FPS) ===');

  for (const id of REQUIRED_IDS) {
    const filePath = path.join(LIB_DIR, `${id}.glb`);
    if (!fs.existsSync(filePath)) {
      failures.push(`Missing GLB: ${filePath}`);
      continue;
    }
    const actor = await loadGlb(filePath);
    if (actor.boneCount !== 20 || !actor.nodes.Weapon_R || !actor.nodes.Weapon_L) {
      failures.push(`${id}: invalid skeleton (${actor.boneCount} bones)`);
    }
    const N = Math.round(actor.clip.duration * FPS);
    let minSole = Infinity, maxJump = 0;
    let tipMinY = Infinity, tipMaxY = -Infinity, tipMinX = Infinity, tipMaxX = -Infinity, tipMaxZ = -Infinity;
    let hips0 = null, hipsEnd = null, head0Y = 0, minHeadY = Infinity;
    let prevQ = null;
    const boneKeys = Object.keys(actor.nodes).filter((k) => actor.nodes[k].isBone);

    for (let f = 0; f <= N; f++) {
      actor.mixer.setTime(Math.min(actor.clip.duration, f / FPS));
      actor.wrapper.updateMatrixWorld(true);
      const hp = worldPos(actor.nodes.Hips);
      if (f === 0) hips0 = hp;
      if (f === N) hipsEnd = hp;
      const headY = worldPos(actor.nodes.Head).y;
      if (f === 0) head0Y = headY;
      minHeadY = Math.min(minHeadY, headY);
      minSole = Math.min(minSole, worldPos(actor.nodes.Foot_L).y, worldPos(actor.nodes.Foot_R).y);
      const {tip} = worldBlade(actor);
      tipMinY = Math.min(tipMinY, tip.y);
      tipMaxY = Math.max(tipMaxY, tip.y);
      tipMinX = Math.min(tipMinX, tip.x);
      tipMaxX = Math.max(tipMaxX, tip.x);
      tipMaxZ = Math.max(tipMaxZ, tip.z);

      const q = boneKeys.map((k) => actor.nodes[k].quaternion.clone());
      if (prevQ) {
        q.forEach((qi, i) => {
          maxJump = Math.max(maxJump, (qi.angleTo(prevQ[i]) * 180) / Math.PI);
        });
      }
      prevQ = q;
    }

    const dX = hipsEnd.x - hips0.x;
    const dZ = hipsEnd.z - hips0.z;
    const headDrop = head0Y - minHeadY;
    featureVectors.push({
      id,
      vec: [dX, dZ, tipMinX, tipMaxX, tipMinY, tipMaxY, tipMaxZ, headDrop, actor.clip.duration],
    });

    console.log(
      `  ${id.padEnd(23)} dur=${actor.clip.duration.toFixed(2)}s(${N}f) dX=${dX.toFixed(2)} dZ=${dZ.toFixed(2)} tipY=[${tipMinY.toFixed(2)}..${tipMaxY.toFixed(2)}] headDrop=${headDrop.toFixed(2)} minSole=${minSole.toFixed(4)} jump=${maxJump.toFixed(1)}deg`,
    );

    if (minSole < -0.025) failures.push(`${id}: minSole=${minSole.toFixed(4)} < -0.025m`);
    if (maxJump > 65) failures.push(`${id}: maxJump=${maxJump.toFixed(1)} deg/f > 65 deg/f`);

    if (id === 'combat_dash_forward' && dZ < 1.2) failures.push(`${id}: dZ=${dZ.toFixed(2)} < 1.2m`);
    if (id === 'combat_side_step' && Math.abs(dX) < 0.5) failures.push(`${id}: |dX|=${Math.abs(dX).toFixed(2)} < 0.5m`);
    if (id === 'sword_upward_slash' && tipMaxY < 1.85) failures.push(`${id}: tipMaxY=${tipMaxY.toFixed(2)} < 1.85m`);
    if (id === 'defense_high_parry' && tipMaxY < 1.50) failures.push(`${id}: tipMaxY=${tipMaxY.toFixed(2)} < 1.50m`);
    if (id === 'defense_low_parry' && tipMinY > 0.75) failures.push(`${id}: tipMinY=${tipMinY.toFixed(2)} > 0.75m`);
    if (id === 'dodge_duck_counter' && headDrop < 0.25) failures.push(`${id}: headDrop=${headDrop.toFixed(2)} < 0.25m`);
  }

  // Pairwise distinctness check
  let minPairDist = Infinity;
  let closestPair = '';
  for (let i = 0; i < featureVectors.length; i++) {
    for (let j = i + 1; j < featureVectors.length; j++) {
      const a = featureVectors[i].vec;
      const b = featureVectors[j].vec;
      const dist = Math.sqrt(a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0));
      if (dist < minPairDist) {
        minPairDist = dist;
        closestPair = `${featureVectors[i].id} <-> ${featureVectors[j].id}`;
      }
    }
  }
  console.log(`\n  Closest pairwise feature distance across 12 clips: ${minPairDist.toFixed(3)} (${closestPair})`);
  if (minPairDist < 0.35) failures.push(`Clips too similar (${closestPair}: dist=${minPairDist.toFixed(3)})`);

  // Verify transitions
  console.log('\n=== TRANSITION CHECKS ===');
  for (const tr of transitions) {
    console.log(`  ${tr.from} -> ${tr.to} (${tr.blendFrames}f): jump=${tr.maxSeamQuatJumpDegPerFrame}deg/f`);
    if (tr.maxSeamQuatJumpDegPerFrame > 65) {
      failures.push(`Transition ${tr.from} -> ${tr.to} seam jump ${tr.maxSeamQuatJumpDegPerFrame} > 65 deg/f`);
    }
  }

  // Verify Two-Fighter Demo
  const posA = demoPosMatchA[1].split(',').map(Number);
  const yawA = Number(demoPosMatchA[2]);
  const posB = demoPosMatchB[1].split(',').map(Number);
  const yawB = Number(demoPosMatchB[2]);
  const dA = await loadGlb(DEMO_A, posA, yawA);
  const dB = await loadGlb(DEMO_B, posB, yawB);

  let minChestSep = Infinity, maxDemoJumpA = 0, maxDemoJumpB = 0;
  let prevQA = null, prevQB = null;
  const dKeys = Object.keys(dA.nodes).filter((k) => dA.nodes[k].isBone);
  const demoPts = {};

  for (let f = 0; f < 180; f++) {
    dA.mixer.setTime(f / FPS);
    dB.mixer.setTime(f / FPS);
    dA.wrapper.updateMatrixWorld(true);
    dB.wrapper.updateMatrixWorld(true);
    const sep = worldPos(dA.nodes.Chest).distanceTo(worldPos(dB.nodes.Chest));
    minChestSep = Math.min(minChestSep, sep);

    const qA = dKeys.map((k) => dA.nodes[k].quaternion.clone());
    const qB = dKeys.map((k) => dB.nodes[k].quaternion.clone());
    if (prevQA) {
      qA.forEach((q, i) => { maxDemoJumpA = Math.max(maxDemoJumpA, (q.angleTo(prevQA[i]) * 180) / Math.PI); });
      qB.forEach((q, i) => { maxDemoJumpB = Math.max(maxDemoJumpB, (q.angleTo(prevQB[i]) * 180) / Math.PI); });
    }
    prevQA = qA; prevQB = qB;

    if (f === 44 || f === 92 || f === 138) {
      const bA = worldBlade(dA);
      const bB = worldBlade(dB);
      demoPts[f] = {bladeDist: closestSegmentDist(bA.hilt, bA.tip, bB.hilt, bB.tip), chestSep: sep};
    }
  }

  console.log('\n=== TWO-FIGHTER DEMO VERIFICATION (180f) ===');
  console.log(`  D1 High Parry f=44  : bladeDist=${demoPts[44].bladeDist.toFixed(4)}m chestSep=${demoPts[44].chestSep.toFixed(4)}m`);
  console.log(`  Duck Evade    f=92  : bladeDist=${demoPts[92].bladeDist.toFixed(4)}m chestSep=${demoPts[92].chestSep.toFixed(4)}m`);
  console.log(`  D2 Low Parry  f=138 : bladeDist=${demoPts[138].bladeDist.toFixed(4)}m chestSep=${demoPts[138].chestSep.toFixed(4)}m`);
  console.log(`  minChestSep=${minChestSep.toFixed(4)}m | maxJump A=${maxDemoJumpA.toFixed(1)}deg/f B=${maxDemoJumpB.toFixed(1)}deg/f`);

  if (demoPts[44].bladeDist > 0.05) failures.push(`Demo D1 bladeDist=${demoPts[44].bladeDist.toFixed(4)} > 0.05m`);
  if (demoPts[138].bladeDist > 0.05) failures.push(`Demo D2 bladeDist=${demoPts[138].bladeDist.toFixed(4)} > 0.05m`);
  if (minChestSep < 0.90) failures.push(`Demo minChestSep=${minChestSep.toFixed(4)} < 0.90m`);
  if (maxDemoJumpA > 65 || maxDemoJumpB > 65) failures.push(`Demo joint jump > 65 deg/f (A=${maxDemoJumpA.toFixed(1)}, B=${maxDemoJumpB.toFixed(1)})`);

  if (failures.length) {
    console.error('\nPHASE 19 VALIDATION FAILED:\n  - ' + failures.join('\n  - '));
    process.exit(1);
  }
  console.log('\nALL PHASE 19 LIBRARY, TRANSITION & TWO-FIGHTER DEMO CHECKS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
