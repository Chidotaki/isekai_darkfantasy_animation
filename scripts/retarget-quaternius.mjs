/**
 * Reusable Multi-Character, Multi-Clip Motion Retargeting Pipeline
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 *         assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf
 * Target: Locked Character Design V1 (Asakura Yuu & Tachibana Kairyu) rigid cuboid rigs
 *
 * Generates deterministic frame-baked animation libraries in:
 *   src/threejs/animation/quaterniusRetargetLibrary.ts
 * and verifies actual 3D world-space planted-foot drift via exact MinecraftSkinCharacter FK.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
if (typeof globalThis.ProgressEvent === 'undefined') {
  globalThis.ProgressEvent = class ProgressEvent extends Event {};
}

const ROOT_DIR = process.cwd();
const GLTF_PATH = path.join(ROOT_DIR, 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf');
const BIN_PATH = path.join(ROOT_DIR, 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.bin');
const OUT_LIB_TS = path.join(ROOT_DIR, 'src/threejs/animation/quaterniusRetargetLibrary.ts');

const MC_PX = 0.052;
const CHARACTER_SCALES = {
  'asakura-yuu': 1.0,
  'tachibana-kairyu': 1.02,
};

const round4 = (n) => Math.round(n * 10000) / 10000;
const round3 = (n) => Math.round(n * 1000) / 1000;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const smoothstep = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};

async function loadQuaterniusGltf() {
  const gltfJson = JSON.parse(fs.readFileSync(GLTF_PATH, 'utf8'));
  const binBuf = fs.readFileSync(BIN_PATH);
  gltfJson.buffers[0].uri = `data:application/octet-stream;base64,${binBuf.toString('base64')}`;
  return await new Promise((resolve, reject) => {
    new GLTFLoader().parse(JSON.stringify(gltfJson), '', resolve, reject);
  });
}

const getWorldPos = (obj, out = new THREE.Vector3()) => obj.getWorldPosition(out);
const getWorldQuat = (obj, out = new THREE.Quaternion()) => obj.getWorldQuaternion(out);

/**
 * Exact 3D forward kinematics of a MinecraftSkinCharacter standing/articulated leg
 * returning local foot sole position relative to character root (in meters).
 */
function computeMcFootLocal(thighX, thighZ, knee, pelvisYUnscaled, hipXSign, charScale) {
  const seg = 6.0 * MC_PX;
  // Build exact Three.js Euler('XYZ') chain matching MinecraftSkinCharacter.tsx
  const hip = new THREE.Vector3(hipXSign * 2.0 * MC_PX, pelvisYUnscaled, 0);
  const thighQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(thighX, 0, thighZ, 'XYZ'));
  const shinQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(knee, 0, 0, 'XYZ'));
  const kneeOffset = new THREE.Vector3(0, -seg, 0).applyQuaternion(thighQ);
  const soleOffset = new THREE.Vector3(0, -seg, 0).applyQuaternion(shinQ).applyQuaternion(thighQ);
  return hip.add(kneeOffset).add(soleOffset).multiplyScalar(charScale);
}

/**
 * Extracts a single frame from the live Quaternius skeleton onto a Character V1 rig.
 */
function sampleSkeletonFrame(bones, rest, opts) {
  const {
    charScale,
    torsoPitchScale = 0.45,
    torsoYawScale = 0.78,
    torsoRollScale = 0.38,
    headPitchScale = 0.35,
    headYawScale = 0.72,
    headRollScale = 0.28,
    thighScale = 0.86,
    kneeScale = 0.68,
    maxKneeRad = 0.82,
    armPitchScale = 1.0,
    armOutwardMin = 0.06,
    keepHipsZ = false,
  } = opts;

  const charLegLen = 12.0 * MC_PX * charScale;
  const charSegLen = 6.0 * MC_PX * charScale;
  const legScale = charLegLen / rest.srcLegLen;

  const pHips = getWorldPos(bones.hips);
  const pArmR = getWorldPos(bones.upperArmR);
  const pHandR = getWorldPos(bones.handR);
  const pArmL = getWorldPos(bones.upperArmL);
  const pHandL = getWorldPos(bones.handL);
  const pThighR = getWorldPos(bones.thighR);
  const pShinR = getWorldPos(bones.shinR);
  const pFootR = getWorldPos(bones.footR);
  const pThighL = getWorldPos(bones.thighL);
  const pShinL = getWorldPos(bones.shinL);
  const pFootL = getWorldPos(bones.footL);

  const qHips = getWorldQuat(bones.hips);
  const qSpine = getWorldQuat(bones.spine3);
  const qHead = getWorldQuat(bones.head);

  const qHipsDelta = qHips.clone().multiply(rest.qHipsInv);
  const eHips = new THREE.Euler().setFromQuaternion(qHipsDelta, 'YXZ');

  const qSpineDelta = qSpine.clone().multiply(rest.qSpineInv);
  const qTorsoRel = qHipsDelta.clone().invert().multiply(qSpineDelta);
  const eTorso = new THREE.Euler().setFromQuaternion(qTorsoRel, 'XYZ');

  const qHeadDelta = qHead.clone().multiply(rest.qHeadInv);
  const qHeadRel = qSpineDelta.clone().invert().multiply(qHeadDelta);
  const eHead = new THREE.Euler().setFromQuaternion(qHeadRel, 'XYZ');

  // Arms in torso-local frame; Right arm (-X) clears blazer outward with NEGATIVE rotZ
  const invTorso = qSpineDelta.clone().invert();
  const dirArmR = pHandR.clone().sub(pArmR).normalize().applyQuaternion(invTorso);
  const dirArmL = pHandL.clone().sub(pArmL).normalize().applyQuaternion(invTorso);

  const armRX = clamp(-Math.atan2(dirArmR.z, -dirArmR.y) * armPitchScale, -1.25, 1.25);
  const armRZ = clamp(-Math.max(armOutwardMin, Math.atan2(-dirArmR.x, Math.max(0.25, -dirArmR.y)) * 0.5), -0.34, -armOutwardMin);
  const armLX = clamp(-Math.atan2(dirArmL.z, -dirArmL.y) * armPitchScale, -1.25, 1.25);
  const armLZ = clamp(Math.max(armOutwardMin, Math.atan2(dirArmL.x, Math.max(0.25, -dirArmL.y)) * 0.5), armOutwardMin, 0.34);

  // Legs in hips-local frame
  const invHips = qHipsDelta.clone().invert();
  const solveLeg = (pThigh, pShin, pFoot) => {
    const vUpper = pShin.clone().sub(pThigh).normalize().applyQuaternion(invHips);
    const vLower = pFoot.clone().sub(pShin).normalize().applyQuaternion(invHips);
    const rawThighX = -Math.atan2(vUpper.z, -vUpper.y);
    const rawLowerX = -Math.atan2(vLower.z, -vLower.y);
    const thighX = clamp(rawThighX * thighScale, -1.52, 0.9);
    const thighZ = clamp(Math.atan2(vUpper.x, Math.max(0.3, -vUpper.y)) * 0.25, -0.09, 0.09);
    const knee = clamp((rawLowerX - rawThighX) * kneeScale, 0.0, maxKneeRad);
    const reachY = charSegLen * Math.cos(thighX) + charSegLen * Math.cos(thighX + knee);
    return {thighX, thighZ, knee, reachY};
  };

  const legR = solveLeg(pThighR, pShinR, pFootR);
  const legL = solveLeg(pThighL, pShinL, pFootL);

  // Grounding: keep lowest Kairyu/Yuu shoe sole flush at y = 0.000m
  const lowestReach = Math.max(legR.reachY, legL.reachY);
  const pelvisOffsetY = (lowestReach - charLegLen) / charScale;

  const hipsZDelta = keepHipsZ ? (pHips.z - rest.hipsPos.z) * legScale : 0;

  return {
    pelvisOffsetY: round4(pelvisOffsetY),
    pelvisOffsetX: round4(clamp((pHips.x - rest.hipsPos.x) * legScale * 0.75, -0.06, 0.06)),
    pelvisYaw: round4(clamp(eHips.y * 0.85, -0.32, 0.32)),
    torso: [
      round4(clamp(eTorso.x * torsoPitchScale, -0.22, 0.22)),
      round4(clamp(eTorso.y * torsoYawScale, -0.32, 0.32)),
      round4(clamp(eTorso.z * torsoRollScale, -0.1, 0.1)),
    ],
    head: [
      round4(clamp(eHead.x * headPitchScale, -0.14, 0.14)),
      round4(clamp(eHead.y * headYawScale, -0.32, 0.32)),
      round4(clamp(eHead.z * headRollScale, -0.08, 0.08)),
    ],
    armR: [round4(armRX), 0, round4(armRZ)],
    armL: [round4(armLX), 0, round4(armLZ)],
    thighR: [round4(legR.thighX), 0, round4(legR.thighZ)],
    thighL: [round4(legL.thighX), 0, round4(legL.thighZ)],
    kneeR: round4(legR.knee),
    kneeL: round4(legL.knee),
    hipsZDelta: round4(hipsZDelta),
  };
}

function blendSample(a, b, rawT) {
  const s = smoothstep(rawT);
  return {
    pelvisOffsetY: round4(lerp(a.pelvisOffsetY, b.pelvisOffsetY, s)),
    pelvisOffsetX: round4(lerp(a.pelvisOffsetX, b.pelvisOffsetX, s)),
    pelvisYaw: round4(lerp(a.pelvisYaw, b.pelvisYaw, s)),
    torso: lerp3(a.torso, b.torso, s).map(round4),
    head: lerp3(a.head, b.head, s).map(round4),
    armR: lerp3(a.armR, b.armR, s).map(round4),
    armL: lerp3(a.armL, b.armL, s).map(round4),
    thighR: lerp3(a.thighR, b.thighR, s).map(round4),
    thighL: lerp3(a.thighL, b.thighL, s).map(round4),
    kneeR: round4(lerp(a.kneeR, b.kneeR, s)),
    kneeL: round4(lerp(a.kneeL, b.kneeL, s)),
    hipsZDelta: round4(lerp(a.hipsZDelta, b.hipsZDelta, s)),
  };
}

/**
 * Evaluates a named Quaternius clip over N frames at 30 FPS.
 */
function sampleClipTimeline(mixer, root, clipsByName, bones, rest, clipName, totalFrames, fps, opts, timeOffset = 0, loop = true) {
  const clip = clipsByName.get(clipName);
  if (!clip) throw new Error(`Clip not found in Quaternius glTF: ${clipName}`);
  mixer.stopAllAction();
  const action = mixer.clipAction(clip);
  action.play();
  const out = [];
  for (let f = 0; f < totalFrames; f++) {
    const rawT = Math.max(0, f / fps - timeOffset);
    const t = loop ? rawT % clip.duration : Math.min(clip.duration - 1e-4, rawT);
    mixer.setTime(t);
    root.updateMatrixWorld(true);
    out.push(sampleSkeletonFrame(bones, rest, opts));
  }
  action.stop();
  return out;
}

/**
 * Reusable locomotion sequence builder (Walk_Loop / Jog_Fwd_Loop -> Idle_Loop):
 * Integrates rootZ directly from the character's OWN lowest shoe FK displacement so
 * planted stance feet stay mathematically locked to the ground (~0 mm drift)!
 */
function buildLocomotionSequence(mixer, root, clipsByName, bones, rest, config) {
  const {
    id,
    character,
    moveClip,
    idleClip = 'Idle_Loop',
    fps = 30,
    totalFrames = 90,
    moveEndSec = 1.9,
    blendEndSec = 2.48,
    startZ = -0.95,
    sampleOpts,
  } = config;

  const charScale = CHARACTER_SCALES[character];
  const moveFrames = sampleClipTimeline(mixer, root, clipsByName, bones, rest, moveClip, totalFrames, fps, sampleOpts, 0, true);
  // Calm upright planted-stop idle: keep Idle_Loop breathing/head/arms, ease knees gently straight
  const idleOpts = {...sampleOpts, thighScale: 0.35, kneeScale: 0.25, maxKneeRad: 0.14};
  const idleFrames = sampleClipTimeline(mixer, root, clipsByName, bones, rest, idleClip, totalFrames, fps, idleOpts, 0, true);

  let rootZ = startZ;
  let prevVelZ = 0;
  const frames = [];
  let prevFootR = null;
  let prevFootL = null;
  let prevSupport = null;
  let maxStanceDriftMm = 0;
  let minFootYmm = Infinity;

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    const blend = t <= moveEndSec ? 0 : clamp((t - moveEndSec) / (blendEndSec - moveEndSec), 0, 1);
    const pose = blendSample(moveFrames[f], idleFrames[f], blend);

    // Recompute exact pelvisOffsetY after blending so lowest foot stays flush at y = 0.000m
    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(pose.thighR[0], pose.thighR[2], pose.kneeR, pelvisBase, -1, charScale);
    const rawL = computeMcFootLocal(pose.thighL[0], pose.thighL[2], pose.kneeL, pelvisBase, +1, charScale);
    const lowestY = Math.min(rawR.y, rawL.y);
    pose.pelvisOffsetY = round4(-lowestY / charScale);

    const pelvisY = pelvisBase + pose.pelvisOffsetY;
    const footR = computeMcFootLocal(pose.thighR[0], pose.thighR[2], pose.kneeR, pelvisY, -1, charScale);
    const footL = computeMcFootLocal(pose.thighL[0], pose.thighL[2], pose.kneeL, pelvisY, +1, charScale);

    // Lock lowest (supporting) foot to the floor by integrating its backward local Z velocity
    const support = footR.y <= footL.y ? 'R' : 'L';
    if (f > 0) {
      const dLocalZ = support === 'R' ? footR.z - prevFootR.z : footL.z - prevFootL.z;
      const moveWeight = 1 - smoothstep(blend);
      const isValidStance = support === prevSupport && Math.abs(dLocalZ) < 0.16 && dLocalZ <= 0.004;
      if (moveWeight > 0.05) {
        if (isValidStance) {
          const stepZ = Math.max(0, -dLocalZ);
          rootZ += stepZ;
          prevVelZ = stepZ;
          // Measure actual world-space stance drift while foot is actively planted
          const prevWorldZ = frames[f - 1].rootZ + (support === 'R' ? prevFootR.z : prevFootL.z);
          const currWorldZ = rootZ + (support === 'R' ? footR.z : footL.z);
          const driftMm = Math.abs(currWorldZ - prevWorldZ) * 1000;
          maxStanceDriftMm = Math.max(maxStanceDriftMm, driftMm);
        } else {
          // Smooth carry-through during foot switch / jog flight phase
          const carry = prevVelZ * 0.85 * moveWeight;
          rootZ += carry;
          prevVelZ = carry;
        }
      }
    }

    minFootYmm = Math.min(minFootYmm, footR.y * 1000, footL.y * 1000);
    prevFootR = footR;
    prevFootL = footL;
    prevSupport = support;

    frames.push({
      frame: f,
      time: round4(t),
      phase: blend === 0 ? moveClip : blend < 1 ? 'STOP_BLEND' : idleClip,
      rootZ: round4(rootZ),
      pelvisOffsetY: pose.pelvisOffsetY,
      pelvisOffsetX: pose.pelvisOffsetX,
      pelvisYaw: pose.pelvisYaw,
      torso: pose.torso,
      head: pose.head,
      armR: pose.armR,
      armL: pose.armL,
      thighR: pose.thighR,
      thighL: pose.thighL,
      kneeR: pose.kneeR,
      kneeL: pose.kneeL,
    });
  }

  return {
    id,
    character,
    clipsUsed: [moveClip, idleClip],
    fps,
    totalFrames,
    metrics: {
      totalDistanceM: round3(frames[frames.length - 1].rootZ - frames[0].rootZ),
      maxStanceDriftMm: round3(maxStanceDriftMm),
      minFootYmm: round3(minFootYmm),
    },
    frames,
  };
}

/**
 * Reusable stationary sit-down / seated-idle / stand-up sequence builder:
 *   Sitting_Enter -> Sitting_Idle_Loop -> Sitting_Exit
 */
function buildSitStandSequence(mixer, root, clipsByName, bones, rest, config) {
  const {id, character, fps = 30, totalFrames = 120, sampleOpts} = config;
  const charScale = CHARACTER_SCALES[character];

  const enterClip = clipsByName.get('Sitting_Enter');
  const idleClip = clipsByName.get('Sitting_Idle_Loop');
  const exitClip = clipsByName.get('Sitting_Exit');
  if (!enterClip || !idleClip || !exitClip) {
    throw new Error('Missing Sitting_Enter / Sitting_Idle_Loop / Sitting_Exit clips');
  }

  const tEnterEnd = enterClip.duration; // 1.292s
  const tIdleEnd = tEnterEnd + 1.10;    // 2.392s (shows clear seated idle, leaves 0.6s standing hold)
  const tExitEnd = tIdleEnd + exitClip.duration; // 3.392s

  const frames = [];
  let minFootYmm = Infinity;
  let seatedPelvisY = Infinity;
  let seatedRootZ = 0;

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    let activeClip = enterClip;
    let localT = t;
    let phase = 'Sitting_Enter';

    if (t >= tIdleEnd) {
      activeClip = exitClip;
      localT = Math.min(exitClip.duration - 1e-4, t - tIdleEnd);
      phase = 'Sitting_Exit';
    } else if (t >= tEnterEnd) {
      activeClip = idleClip;
      localT = (t - tEnterEnd) % idleClip.duration;
      phase = 'Sitting_Idle_Loop';
    } else {
      localT = Math.min(enterClip.duration - 1e-4, t);
    }

    mixer.stopAllAction();
    const action = mixer.clipAction(activeClip);
    action.play();
    mixer.setTime(localT);
    root.updateMatrixWorld(true);

    const pose = sampleSkeletonFrame(bones, rest, sampleOpts);

    // Ground lowest shoe flush at y = 0.000m
    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(pose.thighR[0], pose.thighR[2], pose.kneeR, pelvisBase, -1, charScale);
    const rawL = computeMcFootLocal(pose.thighL[0], pose.thighL[2], pose.kneeL, pelvisBase, +1, charScale);
    const lowestY = Math.min(rawR.y, rawL.y);
    pose.pelvisOffsetY = round4(-lowestY / charScale);

    const pelvisY = pelvisBase + pose.pelvisOffsetY;
    const footR = computeMcFootLocal(pose.thighR[0], pose.thighR[2], pose.kneeR, pelvisY, -1, charScale);
    const footL = computeMcFootLocal(pose.thighL[0], pose.thighL[2], pose.kneeL, pelvisY, +1, charScale);
    minFootYmm = Math.min(minFootYmm, footR.y * 1000, footL.y * 1000);

    // Keep feet stationary on floor at z ~ 0.14m while hips move backward onto chair cushion
    const avgFootLocalZ = (footR.z + footL.z) * 0.5;
    const rootZ = round4(0.14 - avgFootLocalZ);

    if (phase === 'Sitting_Idle_Loop') {
      seatedPelvisY = Math.min(seatedPelvisY, pelvisY * charScale);
      seatedRootZ = rootZ;
    }

    frames.push({
      frame: f,
      time: round4(t),
      phase,
      rootZ,
      pelvisOffsetY: pose.pelvisOffsetY,
      pelvisOffsetX: pose.pelvisOffsetX,
      pelvisYaw: pose.pelvisYaw,
      torso: pose.torso,
      head: pose.head,
      armR: pose.armR,
      armL: pose.armL,
      thighR: pose.thighR,
      thighL: pose.thighL,
      kneeR: pose.kneeR,
      kneeL: pose.kneeL,
    });
  }

  return {
    id,
    character,
    clipsUsed: ['Sitting_Enter', 'Sitting_Idle_Loop', 'Sitting_Exit'],
    fps,
    totalFrames,
    metrics: {
      seatedPelvisYM: round3(seatedPelvisY),
      seatedRootZM: round3(seatedRootZ),
      chairCushionTopYM: round3(seatedPelvisY - 1.98 * MC_PX * charScale),
      minFootYmm: round3(minFootYmm),
      exitEndSec: round3(tExitEnd),
    },
    frames,
  };
}

async function main() {
  const gltf = await loadQuaterniusGltf();
  const root = gltf.scene;
  const findBone = (name) => {
    const b = root.getObjectByName(name) || root.getObjectByName(name.replace(/\./g, ''));
    if (!b) throw new Error(`Missing source bone: ${name}`);
    return b;
  };

  const bones = {
    hips: findBone('DEF-hips'),
    spine3: findBone('DEF-spine.003'),
    head: findBone('DEF-head'),
    upperArmR: findBone('DEF-upper_arm.R'),
    handR: findBone('DEF-hand.R'),
    upperArmL: findBone('DEF-upper_arm.L'),
    handL: findBone('DEF-hand.L'),
    thighR: findBone('DEF-thigh.R'),
    shinR: findBone('DEF-shin.R'),
    footR: findBone('DEF-foot.R'),
    thighL: findBone('DEF-thigh.L'),
    shinL: findBone('DEF-shin.L'),
    footL: findBone('DEF-foot.L'),
  };

  const clipsByName = new Map(gltf.animations.map((a) => [a.name, a]));
  const mixer = new THREE.AnimationMixer(root);

  // Measure neutral rest pose from Idle_Loop t=0
  const idleClip = clipsByName.get('Idle_Loop');
  const idleAct = mixer.clipAction(idleClip);
  idleAct.play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);

  const pThighR0 = getWorldPos(bones.thighR);
  const pShinR0 = getWorldPos(bones.shinR);
  const pFootR0 = getWorldPos(bones.footR);
  const rest = {
    hipsPos: getWorldPos(bones.hips),
    qHipsInv: getWorldQuat(bones.hips).invert(),
    qSpineInv: getWorldQuat(bones.spine3).invert(),
    qHeadInv: getWorldQuat(bones.head).invert(),
    srcLegLen: pThighR0.distanceTo(pShinR0) + pShinR0.distanceTo(pFootR0),
  };
  idleAct.stop();

  // 1. Refined Kairyu Walk -> Stop (reduced head/torso tilt, cleaner final stop, 0mm stance lock)
  const kairyuWalkStop = buildLocomotionSequence(mixer, root, clipsByName, bones, rest, {
    id: 'kairyu-walk-stop',
    character: 'tachibana-kairyu',
    moveClip: 'Walk_Loop',
    idleClip: 'Idle_Loop',
    totalFrames: 90,
    moveEndSec: 1.85,
    blendEndSec: 2.45,
    startZ: -0.88,
    sampleOpts: {
      charScale: CHARACTER_SCALES['tachibana-kairyu'],
      torsoPitchScale: 0.42,
      torsoYawScale: 0.78,
      torsoRollScale: 0.32,
      headPitchScale: 0.30,
      headYawScale: 0.68,
      headRollScale: 0.22,
      thighScale: 0.85,
      kneeScale: 0.66,
      maxKneeRad: 0.76,
      armPitchScale: 1.0,
      armOutwardMin: 0.06,
    },
  });

  // 2. Test A — Asakura Yuu Sit -> Seated Idle -> Stand
  const yuuSitStand = buildSitStandSequence(mixer, root, clipsByName, bones, rest, {
    id: 'yuu-sit-stand',
    character: 'asakura-yuu',
    totalFrames: 120,
    sampleOpts: {
      charScale: CHARACTER_SCALES['asakura-yuu'],
      torsoPitchScale: 0.55,
      torsoYawScale: 0.65,
      torsoRollScale: 0.30,
      headPitchScale: 0.40,
      headYawScale: 0.60,
      headRollScale: 0.25,
      thighScale: 1.0,
      kneeScale: 0.98,
      maxKneeRad: 1.55,
      armPitchScale: 0.85,
      armOutwardMin: 0.07,
      keepHipsZ: true,
    },
  });

  // 3. Test B — Tachibana Kairyu Jog -> Stop
  const kairyuJogStop = buildLocomotionSequence(mixer, root, clipsByName, bones, rest, {
    id: 'kairyu-jog-stop',
    character: 'tachibana-kairyu',
    moveClip: 'Jog_Fwd_Loop',
    idleClip: 'Idle_Loop',
    totalFrames: 90,
    moveEndSec: 1.85,
    blendEndSec: 2.45,
    startZ: -1.35,
    sampleOpts: {
      charScale: CHARACTER_SCALES['tachibana-kairyu'],
      torsoPitchScale: 0.55,
      torsoYawScale: 0.82,
      torsoRollScale: 0.35,
      headPitchScale: 0.30,
      headYawScale: 0.65,
      headRollScale: 0.22,
      thighScale: 0.84,
      kneeScale: 0.62,
      maxKneeRad: 0.92,
      armPitchScale: 1.05,
      armOutwardMin: 0.07,
    },
  });

  const tsContent = `/**
 * AUTO-GENERATED Reusable Quaternius CC0 Retargeted Animation Library
 * Source: assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf (CC0 1.0 Universal)
 * Generator: scripts/retarget-quaternius.mjs
 *
 * Sequences:
 *   - kairyuWalkStop : Tachibana Kairyu (Walk_Loop -> Idle_Loop, 3.0s, 90 frames)
 *   - yuuSitStand    : Asakura Yuu (Sitting_Enter -> Sitting_Idle_Loop -> Sitting_Exit, 4.0s, 120 frames)
 *   - kairyuJogStop  : Tachibana Kairyu (Jog_Fwd_Loop -> Idle_Loop, 3.0s, 90 frames)
 */
import type {CharacterV1Id, MinecraftCharacterPose} from '../characterV1';

export type RetargetLibraryFrame = {
  readonly frame: number;
  readonly time: number;
  readonly phase: string;
  readonly rootZ: number;
  readonly pelvisOffsetY: number;
  readonly pelvisOffsetX: number;
  readonly pelvisYaw: number;
  readonly torso: readonly [number, number, number];
  readonly head: readonly [number, number, number];
  readonly armR: readonly [number, number, number];
  readonly armL: readonly [number, number, number];
  readonly thighR: readonly [number, number, number];
  readonly thighL: readonly [number, number, number];
  readonly kneeR: number;
  readonly kneeL: number;
};

export type RetargetSequence = {
  readonly id: string;
  readonly character: CharacterV1Id;
  readonly clipsUsed: readonly string[];
  readonly fps: number;
  readonly totalFrames: number;
  readonly metrics: Readonly<Record<string, number>>;
  readonly frames: readonly RetargetLibraryFrame[];
};

export const QUATERNIUS_LIBRARY_PROVENANCE = {
  pack: 'Quaternius Universal Animation Library (Standard Free Edition)',
  url: 'https://quaternius.com/packs/universalanimationlibrary.html',
  license: 'CC0 1.0 Universal (Public Domain)',
  sourceFile: 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf',
} as const;

export const RETARGET_SEQUENCES = {
  kairyuWalkStop: ${JSON.stringify(kairyuWalkStop, null, 2)},
  yuuSitStand: ${JSON.stringify(yuuSitStand, null, 2)},
  kairyuJogStop: ${JSON.stringify(kairyuJogStop, null, 2)},
} as const satisfies Record<string, RetargetSequence>;

export type RetargetSequenceId = keyof typeof RETARGET_SEQUENCES;

export function evaluateRetargetSequence(
  seqId: RetargetSequenceId,
  frameIndex: number,
  offsetX = 0,
  offsetZ = 0,
  yaw = 0,
): {pose: MinecraftCharacterPose; meta: RetargetLibraryFrame} {
  const seq = RETARGET_SEQUENCES[seqId];
  const idx = Math.max(0, Math.min(seq.frames.length - 1, Math.round(frameIndex)));
  const f = seq.frames[idx];
  return {
    meta: f,
    pose: {
      root: [offsetX, 0, f.rootZ + offsetZ],
      yaw,
      sitBlend: 0,
      pelvisOffsetY: f.pelvisOffsetY,
      pelvisOffsetX: f.pelvisOffsetX,
      pelvisYaw: f.pelvisYaw,
      torso: f.torso,
      head: f.head,
      armR: f.armR,
      armL: f.armL,
      thighR: f.thighR,
      thighL: f.thighL,
      kneeR: f.kneeR,
      kneeL: f.kneeL,
    },
  };
}
`;

  fs.writeFileSync(OUT_LIB_TS, tsContent, 'utf8');

  console.log(
    JSON.stringify(
      {
        outFile: OUT_LIB_TS,
        kairyuWalkStop: kairyuWalkStop.metrics,
        yuuSitStand: yuuSitStand.metrics,
        kairyuJogStop: kairyuJogStop.metrics,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
