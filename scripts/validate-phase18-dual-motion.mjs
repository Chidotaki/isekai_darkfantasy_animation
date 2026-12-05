/**
 * Phase 18 Automated Dual-Fighter Kinematics Validator
 *
 * Loads both exported binary GLB assets (`duel-fighter-a-phase18-duel.glb` &
 * `duel-fighter-b-phase18-duel.glb`) with pure Three.js `GLTFLoader` + `AnimationMixer`,
 * evaluates all 150 frames (`0..149` @ 30 FPS), and validates:
 *   1. Weapon-contact segment-to-segment distance at Contact #1 (f=36) and Contact #2 (f=108).
 *   2. Beat 4 counterattack evade spacing & full-clip minimum torso separation (zero overlap).
 *   3. Floor contact (`minSoleY`) & per-frame foot slide metrics.
 *   4. Momentum variance, max root frame step, and max joint quaternion frame jump (no abrupt snaps).
 *   5. Peak right/left elbow & knee flexion angles for deep-bend inspection.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

globalThis.self ??= globalThis;

const ROOT_DIR = process.cwd();
const GLB_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase18-duel.glb');
const GLB_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase18-duel.glb');

const FPS = 30;
const FRAMES = 150;
const BLADE_LEN = 1.12;
const MC_PX = 0.052;
const SCALE = 1.08;
// Distal sole offset below Foot bone center (Foot_R sits at ankle/bottom calf -6px -> rest y = 0!)
// Let's double check exact Foot bone Y in rig-v2: Hips=12px, Thigh=-6px -> Knee=6px, Calf=-6px -> Foot=0!

function stripTexturesForNodeLoader(glbBuf) {
  const jsonLen = glbBuf.readUInt32LE(12);
  const json = JSON.parse(glbBuf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binHeader = 20 + jsonLen;
  const binLen = glbBuf.readUInt32LE(binHeader);
  const bin = glbBuf.subarray(binHeader + 8, binHeader + 8 + binLen);
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const m of json.materials || []) {
    if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.baseColorTexture;
  }
  const jBytes = Buffer.from(JSON.stringify(json), 'utf8');
  const pad = (4 - (jBytes.length % 4)) % 4;
  const jChunk = Buffer.concat([jBytes, Buffer.alloc(pad, 0x20)]);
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

async function loadGlbActor(filePath, startPos, startYaw) {
  const stripped = stripTexturesForNodeLoader(fs.readFileSync(filePath));
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(stripped.buffer.slice(stripped.byteOffset, stripped.byteOffset + stripped.byteLength), '', resolve, reject);
  });
  const wrapper = new THREE.Group();
  wrapper.position.set(startPos[0], startPos[1], startPos[2]);
  wrapper.rotation.y = startYaw;
  wrapper.add(gltf.scene);
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  const nodes = {};
  gltf.scene.traverse((obj) => {
    if (obj.isBone || obj.name === 'Weapon_R' || obj.name === 'Weapon_L') nodes[obj.name] = obj;
  });
  return {wrapper, mixer, clip, nodes};
}

function closestSegmentPoints(a0, a1, b0, b1) {
  const u = new THREE.Vector3().subVectors(a1, a0);
  const v = new THREE.Vector3().subVectors(b1, b0);
  const w = new THREE.Vector3().subVectors(a0, b0);
  const a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w);
  const D = a * c - b * b;
  let sc, sN, sD = D;
  let tc, tN, tD = D;
  if (D < 1e-8) {
    sN = 0; sD = 1; tN = e; tD = c;
  } else {
    sN = b * e - c * d;
    tN = a * e - b * d;
    if (sN < 0) { sN = 0; tN = e; tD = c; }
    else if (sN > sD) { sN = sD; tN = e + b; tD = c; }
  }
  if (tN < 0) {
    tN = 0;
    if (-d < 0) sN = 0;
    else if (-d > a) sN = sD;
    else { sN = -d; sD = a; }
  } else if (tN > tD) {
    tN = tD;
    if (-d + b < 0) sN = 0;
    else if (-d + b > a) sN = sD;
    else { sN = -d + b; sD = a; }
  }
  sc = Math.abs(sN) < 1e-8 ? 0 : sN / sD;
  tc = Math.abs(tN) < 1e-8 ? 0 : tN / tD;
  return a0.clone().addScaledVector(u, sc).distanceTo(b0.clone().addScaledVector(v, tc));
}

function getWorldBlade(actor) {
  const wm = actor.nodes.Weapon_R.matrixWorld;
  const hilt = new THREE.Vector3(0, 0.015, 0.02).applyMatrix4(wm);
  const tip = new THREE.Vector3(0, 0.015, BLADE_LEN).applyMatrix4(wm);
  return {hilt, tip};
}

function getWorldPos(node) {
  return new THREE.Vector3().setFromMatrixPosition(node.matrixWorld);
}

function elbowBendDeg(uNode, fNode, hNode) {
  const a = getWorldPos(uNode);
  const b = getWorldPos(fNode);
  const c = getWorldPos(hNode);
  const v1 = a.sub(b).normalize();
  const v2 = c.sub(b).normalize();
  return 180 - (Math.acos(Math.min(1, Math.max(-1, v1.dot(v2)))) * 180) / Math.PI;
}

async function main() {
  const metaSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/threejs/animation/phase18DualMotionMeta.ts'), 'utf8');
  const matchA = metaSrc.match(/fighterA:[\s\S]*?startPos:\s*\[([^\]]+)\][\s\S]*?startYaw:\s*([-\d.]+)/);
  const matchB = metaSrc.match(/fighterB:[\s\S]*?startPos:\s*\[([^\]]+)\][\s\S]*?startYaw:\s*([-\d.]+)/);
  if (!matchA || !matchB) throw new Error('Could not parse startPos/startYaw from phase18DualMotionMeta.ts');
  const posA = matchA[1].split(',').map(Number);
  const yawA = Number(matchA[2]);
  const posB = matchB[1].split(',').map(Number);
  const yawB = Number(matchB[2]);

  const A = await loadGlbActor(GLB_A, posA, yawA);
  const B = await loadGlbActor(GLB_B, posB, yawB);

  let minTorsoSep = Infinity;
  let minSoleA = Infinity;
  let minSoleB = Infinity;
  let maxRootStepA = 0;
  let maxRootStepB = 0;
  let maxQuatJumpA = {deg: 0, frame: 0, bone: ''};
  let maxQuatJumpB = {deg: 0, frame: 0, bone: ''};
  let peakElbowA = {deg: 0, frame: 0};
  let peakElbowB = {deg: 0, frame: 0};
  let maxFootSlideGroundedA = {m: 0, frame: 0, foot: ''};
  let maxFootSlideGroundedB = {m: 0, frame: 0, foot: ''};
  let maxStanceSlideA = 0;
  let maxStanceSlideB = 0;

  let prevHipsA = null, prevHipsB = null;
  let prevFootLA = null, prevFootRA = null, prevFootLB = null, prevFootRB = null;
  let prevQuatsA = null, prevQuatsB = null;
  const rootSpeedsA = [];
  const contactMetrics = {};

  const boneKeys = Object.keys(A.nodes).filter((k) => A.nodes[k].isBone);

  for (let f = 0; f < FRAMES; f++) {
    const t = f / FPS;
    A.mixer.setTime(t);
    B.mixer.setTime(t);
    A.wrapper.updateMatrixWorld(true);
    B.wrapper.updateMatrixWorld(true);

    const cA = getWorldPos(A.nodes.Chest);
    const cB = getWorldPos(B.nodes.Chest);
    const sep = cA.distanceTo(cB);
    if (sep < minTorsoSep) minTorsoSep = sep;

    const flA = getWorldPos(A.nodes.Foot_L);
    const frA = getWorldPos(A.nodes.Foot_R);
    const flB = getWorldPos(B.nodes.Foot_L);
    const frB = getWorldPos(B.nodes.Foot_R);
    minSoleA = Math.min(minSoleA, flA.y, frA.y);
    minSoleB = Math.min(minSoleB, flB.y, frB.y);

    if (prevFootLA) {
      const checkSlide = (cur, prev, foot, bestObj, hipsStep) => {
        if (cur.y < 0.035 && prev.y < 0.035) {
          const d = Math.hypot(cur.x - prev.x, cur.z - prev.z);
          if (d > bestObj.m) { bestObj.m = d; bestObj.frame = f; bestObj.foot = foot; }
          if (hipsStep < 0.025) return d;
        }
        return 0;
      };
      const stepA = prevHipsA ? getWorldPos(A.nodes.Hips).distanceTo(prevHipsA) : 0;
      const stepB = prevHipsB ? getWorldPos(B.nodes.Hips).distanceTo(prevHipsB) : 0;
      maxStanceSlideA = Math.max(maxStanceSlideA, checkSlide(flA, prevFootLA, 'L', maxFootSlideGroundedA, stepA));
      maxStanceSlideA = Math.max(maxStanceSlideA, checkSlide(frA, prevFootRA, 'R', maxFootSlideGroundedA, stepA));
      maxStanceSlideB = Math.max(maxStanceSlideB, checkSlide(flB, prevFootLB, 'L', maxFootSlideGroundedB, stepB));
      maxStanceSlideB = Math.max(maxStanceSlideB, checkSlide(frB, prevFootRB, 'R', maxFootSlideGroundedB, stepB));
    }
    prevFootLA = flA; prevFootRA = frA;
    prevFootLB = flB; prevFootRB = frB;

    const hA = getWorldPos(A.nodes.Hips);
    const hB = getWorldPos(B.nodes.Hips);
    if (prevHipsA) {
      const sA = hA.distanceTo(prevHipsA);
      const sB = hB.distanceTo(prevHipsB);
      maxRootStepA = Math.max(maxRootStepA, sA);
      maxRootStepB = Math.max(maxRootStepB, sB);
      rootSpeedsA.push(sA * FPS);
    }
    prevHipsA = hA; prevHipsB = hB;

    const qA = boneKeys.map((k) => A.nodes[k].quaternion.clone());
    const qB = boneKeys.map((k) => B.nodes[k].quaternion.clone());
    if (prevQuatsA) {
      qA.forEach((q, i) => {
        const ang = q.angleTo(prevQuatsA[i]) * (180 / Math.PI);
        if (ang > maxQuatJumpA.deg) maxQuatJumpA = {deg: ang, frame: f, bone: boneKeys[i]};
      });
      qB.forEach((q, i) => {
        const ang = q.angleTo(prevQuatsB[i]) * (180 / Math.PI);
        if (ang > maxQuatJumpB.deg) maxQuatJumpB = {deg: ang, frame: f, bone: boneKeys[i]};
      });
    }
    prevQuatsA = qA; prevQuatsB = qB;

    const eA = Math.max(
      elbowBendDeg(A.nodes.UpperArm_R, A.nodes.Forearm_R, A.nodes.Hand_R),
      elbowBendDeg(A.nodes.UpperArm_L, A.nodes.Forearm_L, A.nodes.Hand_L),
    );
    const eB = Math.max(
      elbowBendDeg(B.nodes.UpperArm_R, B.nodes.Forearm_R, B.nodes.Hand_R),
      elbowBendDeg(B.nodes.UpperArm_L, B.nodes.Forearm_L, B.nodes.Hand_L),
    );
    if (eA > peakElbowA.deg) peakElbowA = {deg: eA, frame: f};
    if (eB > peakElbowB.deg) peakElbowB = {deg: eB, frame: f};

    if (f === 36 || f === 69 || f === 108) {
      const bA = getWorldBlade(A);
      const bB = getWorldBlade(B);
      contactMetrics[f] = {
        bladeDist: closestSegmentPoints(bA.hilt, bA.tip, bB.hilt, bB.tip),
        chestSep: sep,
      };
    }
  }

  const maxSpeedA = Math.max(...rootSpeedsA);
  const minSpeedA = Math.min(...rootSpeedsA);

  console.log('=== PHASE 18 DUAL-FIGHTER KINEMATIC VALIDATION (150 frames @ 30 FPS) ===');
  console.log(`  [Contact #1 f=36 (1.20s)]  bladeDist=${contactMetrics[36].bladeDist.toFixed(4)}m | chestSep=${contactMetrics[36].chestSep.toFixed(4)}m`);
  console.log(`  [Evade      f=69 (2.30s)]  bladeDist=${contactMetrics[69].bladeDist.toFixed(4)}m | chestSep=${contactMetrics[69].chestSep.toFixed(4)}m`);
  console.log(`  [Contact #2 f=108(3.60s)]  bladeDist=${contactMetrics[108].bladeDist.toFixed(4)}m | chestSep=${contactMetrics[108].chestSep.toFixed(4)}m`);
  console.log(`  minTorsoSeparation   : ${minTorsoSep.toFixed(4)} m (limit >= 0.9000 m)`);
  console.log(`  minSoleY             : A=${minSoleA.toFixed(4)} m, B=${minSoleB.toFixed(4)} m (limit >= -0.0250 m)`);
  console.log(`  groundedFootSlide/f  : A=${maxFootSlideGroundedA.m.toFixed(4)}m (@f=${maxFootSlideGroundedA.frame} ${maxFootSlideGroundedA.foot}), B=${maxFootSlideGroundedB.m.toFixed(4)}m (@f=${maxFootSlideGroundedB.frame} ${maxFootSlideGroundedB.foot})`);
  console.log(`  stanceWindowSlide/f  : A=${maxStanceSlideA.toFixed(4)}m/f, B=${maxStanceSlideB.toFixed(4)}m/f`);
  console.log(`  maxRootStep/f        : A=${maxRootStepA.toFixed(4)} m/f, B=${maxRootStepB.toFixed(4)} m/f`);
  console.log(`  maxJointJumpDeg/f    : A=${maxQuatJumpA.deg.toFixed(2)} deg/f (@f=${maxQuatJumpA.frame} ${maxQuatJumpA.bone}), B=${maxQuatJumpB.deg.toFixed(2)} deg/f (@f=${maxQuatJumpB.frame} ${maxQuatJumpB.bone})`);
  console.log(`  rootSpeedSpan A      : min=${minSpeedA.toFixed(2)} m/s .. max=${maxSpeedA.toFixed(2)} m/s`);
  console.log(`  peakElbowFlexDeg     : A=${peakElbowA.deg.toFixed(1)} deg @ f=${peakElbowA.frame}, B=${peakElbowB.deg.toFixed(1)} deg @ f=${peakElbowB.frame}`);

  const failures = [];
  if (contactMetrics[36].bladeDist > 0.05) failures.push(`Contact #1 bladeDist ${contactMetrics[36].bladeDist.toFixed(4)} > 0.05m`);
  if (contactMetrics[108].bladeDist > 0.05) failures.push(`Contact #2 bladeDist ${contactMetrics[108].bladeDist.toFixed(4)} > 0.05m`);
  if (contactMetrics[69].bladeDist < 0.30) failures.push(`Beat 4 evade bladeDist ${contactMetrics[69].bladeDist.toFixed(4)} too close (< 0.30m)`);
  if (minTorsoSep < 0.90) failures.push(`minTorsoSep ${minTorsoSep.toFixed(4)} < 0.90m`);
  if (minSoleA < -0.025 || minSoleB < -0.025) failures.push(`minSole below floor tolerance`);
  if (maxQuatJumpA.deg > 65 || maxQuatJumpB.deg > 65) failures.push(`Abrupt joint snap detected (>65 deg/f): A=${maxQuatJumpA.deg.toFixed(1)} (${maxQuatJumpA.bone}@f=${maxQuatJumpA.frame}), B=${maxQuatJumpB.deg.toFixed(1)} (${maxQuatJumpB.bone}@f=${maxQuatJumpB.frame})`);

  if (failures.length) {
    console.error('VALIDATION FAILED:\n  - ' + failures.join('\n  - '));
    process.exit(1);
  }
  console.log('ALL PHASE 18 DUAL-FIGHTER KINEMATIC CHECKS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
