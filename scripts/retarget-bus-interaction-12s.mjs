/**
 * Phase 3: 12-Second Canonical Bus Interaction Retargeter (360 frames @ 30 FPS)
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 *         assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf
 * Clips used:
 *   - Asakura Yuu (seated by window): Sitting_Idle_Loop + restrained head/torso notice
 *   - Unnamed Male Classmate (aisle): Walk_Loop -> Idle_Loop -> Idle_Talking_Loop (subtle hesitation) -> Walk_Loop
 *
 * Output: src/threejs/animation/busInteraction12sData.ts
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/busInteraction12sData.ts');

const MC_PX = 0.052;
const YUU_SCALE = 1.0;
const CLASSMATE_SCALE = 1.01;
const BUS_SEAT_TOP_Y = 0.490; // Exact cushion top in BusInterior.tsx

const FPS = 30;
const TOTAL_FRAMES = 360; // 12.00s

const round4 = (n) => Math.round(n * 10000) / 10000;
const round3 = (n) => Math.round(n * 1000) / 1000;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const smoothstep = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
const beat = (t, a, b) => smoothstep((t - a) / Math.max(1e-5, b - a));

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

function computeMcFootLocal(thighX, thighZ, knee, pelvisYUnscaled, hipXSign, charScale) {
  const seg = 6.0 * MC_PX;
  const hip = new THREE.Vector3(hipXSign * 2.0 * MC_PX, pelvisYUnscaled, 0);
  const thighQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(thighX, 0, thighZ, 'XYZ'));
  const shinQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(knee, 0, 0, 'XYZ'));
  const kneeOffset = new THREE.Vector3(0, -seg, 0).applyQuaternion(thighQ);
  const soleOffset = new THREE.Vector3(0, -seg, 0).applyQuaternion(shinQ).applyQuaternion(thighQ);
  return hip.add(kneeOffset).add(soleOffset).multiplyScalar(charScale);
}

function sampleSkeletonFrame(bones, rest, opts) {
  const {
    charScale,
    torsoPitchScale = 0.42,
    torsoYawScale = 0.78,
    torsoRollScale = 0.32,
    headPitchScale = 0.30,
    headYawScale = 0.68,
    headRollScale = 0.22,
    thighScale = 0.85,
    kneeScale = 0.66,
    maxKneeRad = 0.76,
    armPitchScale = 1.0,
    armOutwardMin = 0.06,
  } = opts;

  const charLegLen = 12.0 * MC_PX * charScale;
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

  const invTorso = qSpineDelta.clone().invert();
  const dirArmR = pHandR.clone().sub(pArmR).normalize().applyQuaternion(invTorso);
  const dirArmL = pHandL.clone().sub(pArmL).normalize().applyQuaternion(invTorso);

  const armRX = clamp(-Math.atan2(dirArmR.z, -dirArmR.y) * armPitchScale, -1.15, 1.15);
  const armRZ = clamp(-Math.max(armOutwardMin, Math.atan2(-dirArmR.x, Math.max(0.25, -dirArmR.y)) * 0.5), -0.32, -armOutwardMin);
  const armLX = clamp(-Math.atan2(dirArmL.z, -dirArmL.y) * armPitchScale, -1.15, 1.15);
  const armLZ = clamp(Math.max(armOutwardMin, Math.atan2(dirArmL.x, Math.max(0.25, -dirArmL.y)) * 0.5), armOutwardMin, 0.32);

  const invHips = qHipsDelta.clone().invert();
  const solveLeg = (pThigh, pShin, pFoot) => {
    const vUpper = pShin.clone().sub(pThigh).normalize().applyQuaternion(invHips);
    const vLower = pFoot.clone().sub(pShin).normalize().applyQuaternion(invHips);
    const rawThighX = -Math.atan2(vUpper.z, -vUpper.y);
    const rawLowerX = -Math.atan2(vLower.z, -vLower.y);
    const thighX = clamp(rawThighX * thighScale, -1.52, 0.88);
    const thighZ = clamp(Math.atan2(vUpper.x, Math.max(0.3, -vUpper.y)) * 0.25, -0.09, 0.09);
    const knee = clamp((rawLowerX - rawThighX) * kneeScale, 0.0, maxKneeRad);
    return {thighX, thighZ, knee};
  };

  const legR = solveLeg(pThighR, pShinR, pFootR);
  const legL = solveLeg(pThighL, pShinL, pFootL);

  return {
    pelvisOffsetX: round4(clamp((pHips.x - rest.hipsPos.x) * legScale * 0.72, -0.055, 0.055)),
    pelvisYaw: round4(clamp(eHips.y * 0.82, -0.28, 0.28)),
    torso: [
      round4(clamp(eTorso.x * torsoPitchScale, -0.18, 0.18)),
      round4(clamp(eTorso.y * torsoYawScale, -0.30, 0.30)),
      round4(clamp(eTorso.z * torsoRollScale, -0.09, 0.09)),
    ],
    head: [
      round4(clamp(eHead.x * headPitchScale, -0.14, 0.14)),
      round4(clamp(eHead.y * headYawScale, -0.30, 0.30)),
      round4(clamp(eHead.z * headRollScale, -0.07, 0.07)),
    ],
    armR: [round4(armRX), 0, round4(armRZ)],
    armL: [round4(armLX), 0, round4(armLZ)],
    thighR: [round4(legR.thighX), 0, round4(legR.thighZ)],
    thighL: [round4(legL.thighX), 0, round4(legL.thighZ)],
    kneeR: round4(legR.knee),
    kneeL: round4(legL.knee),
  };
}

function blendPose(a, b, rawT) {
  const s = smoothstep(rawT);
  return {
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
  };
}

function sampleClip(mixer, root, clips, bones, rest, name, opts) {
  const clip = clips.get(name);
  if (!clip) throw new Error(`Missing Quaternius clip: ${name}`);
  mixer.stopAllAction();
  const act = mixer.clipAction(clip);
  act.play();
  const out = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    mixer.setTime((f / FPS) % clip.duration);
    root.updateMatrixWorld(true);
    out.push(sampleSkeletonFrame(bones, rest, opts));
  }
  act.stop();
  return out;
}

async function main() {
  const gltf = await loadQuaterniusGltf();
  const root = gltf.scene;
  const find = (n) => {
    const b = root.getObjectByName(n) || root.getObjectByName(n.replace(/\./g, ''));
    if (!b) throw new Error(`Missing bone: ${n}`);
    return b;
  };
  const bones = {
    hips: find('DEF-hips'),
    spine3: find('DEF-spine.003'),
    head: find('DEF-head'),
    upperArmR: find('DEF-upper_arm.R'),
    handR: find('DEF-hand.R'),
    upperArmL: find('DEF-upper_arm.L'),
    handL: find('DEF-hand.L'),
    thighR: find('DEF-thigh.R'),
    shinR: find('DEF-shin.R'),
    footR: find('DEF-foot.R'),
    thighL: find('DEF-thigh.L'),
    shinL: find('DEF-shin.L'),
    footL: find('DEF-foot.L'),
  };

  const clips = new Map(gltf.animations.map((a) => [a.name, a]));
  const mixer = new THREE.AnimationMixer(root);

  const idleClip = clips.get('Idle_Loop');
  const idleAct = mixer.clipAction(idleClip);
  idleAct.play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  const rest = {
    hipsPos: getWorldPos(bones.hips),
    qHipsInv: getWorldQuat(bones.hips).invert(),
    qSpineInv: getWorldQuat(bones.spine3).invert(),
    qHeadInv: getWorldQuat(bones.head).invert(),
    srcLegLen:
      getWorldPos(bones.thighR).distanceTo(getWorldPos(bones.shinR)) +
      getWorldPos(bones.shinR).distanceTo(getWorldPos(bones.footR)),
  };
  idleAct.stop();

  // === 1. ASAKURA YUU (Seated by window at x = -0.67, z = 0.06, flush on y = 0.490m cushion) ===
  const yuuSitIdle = sampleClip(mixer, root, clips, bones, rest, 'Sitting_Idle_Loop', {
    charScale: YUU_SCALE,
    torsoPitchScale: 0.45,
    torsoYawScale: 0.50,
    torsoRollScale: 0.25,
    headPitchScale: 0.35,
    headYawScale: 0.50,
    headRollScale: 0.20,
    thighScale: 1.0,
    kneeScale: 0.98,
    maxKneeRad: 1.55,
    armPitchScale: 0.72,
    armOutwardMin: 0.07,
  });

  // Pelvis sits cleanly on the canonical bus seat cushion (y = 0.490m):
  // Underside of horizontal 4px thigh = pelvisY - 1.98 * MC_PX = 0.490m -> pelvisY = 0.593m.
  const YUU_PELVIS_WORLD_Y = BUS_SEAT_TOP_Y + 1.98 * MC_PX; // 0.59296m
  const yuuPelvisOffsetY = round4(YUU_PELVIS_WORLD_Y - 12.0 * MC_PX); // -0.03104m
  let yuuShoeBottomY = 0;

  const yuuFrames = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const base = yuuSitIdle[f];
    // Quietly looking out window (-X) -> notices classmate (+X) at 4.0..5.1s -> holds -> returns to window at 8.4..10.2s
    const notice = beat(t, 4.0, 5.1) * (1 - beat(t, 8.4, 10.2));
    const trackAway = beat(t, 7.6, 8.6) * (1 - beat(t, 8.6, 10.2));
    const headYaw = lerp(-0.38, 0.58, notice) - 0.16 * trackAway;
    const headPitch = lerp(0.06, -0.14, notice);
    const torsoYaw = lerp(-0.06, 0.11, notice);

    if (f === 0) {
      const ft = computeMcFootLocal(
        base.thighR[0],
        base.thighR[2],
        base.kneeR,
        12.0 * MC_PX + yuuPelvisOffsetY,
        -1,
        YUU_SCALE,
      );
      yuuShoeBottomY = round4(ft.y);
    }

    yuuFrames.push({
      frame: f,
      time: round4(t),
      root: [-0.67, 0, 0.06],
      yaw: 0,
      pelvisOffsetY: yuuPelvisOffsetY,
      pelvisOffsetX: base.pelvisOffsetX,
      pelvisYaw: base.pelvisYaw,
      torso: [base.torso[0], round4(base.torso[1] + torsoYaw), base.torso[2]],
      head: [round4(base.head[0] + headPitch), round4(base.head[1] + headYaw), base.head[2]],
      armR: [round4(base.armR[0] * 0.75 - 0.12), 0, -0.07],
      armL: [round4(base.armL[0] * 0.75 - 0.08), 0, 0.07],
      thighR: base.thighR,
      thighL: base.thighL,
      kneeR: base.kneeR,
      kneeL: base.kneeL,
    });
  }

  // === 2. UNNAMED MALE CLASSMATE (Bus aisle x = 0.58) ===
  const walkOpts = {
    charScale: CLASSMATE_SCALE,
    torsoPitchScale: 0.42,
    torsoYawScale: 0.78,
    torsoRollScale: 0.30,
    headPitchScale: 0.30,
    headYawScale: 0.65,
    headRollScale: 0.22,
    thighScale: 0.84,
    kneeScale: 0.65,
    maxKneeRad: 0.76,
    armPitchScale: 0.88, // Restrained arm swing in narrow bus aisle (no seat clipping)
    armOutwardMin: 0.05,
  };
  const idleOpts = {...walkOpts, thighScale: 0.30, kneeScale: 0.22, maxKneeRad: 0.12, armPitchScale: 0.70};

  const cmWalk = sampleClip(mixer, root, clips, bones, rest, 'Walk_Loop', walkOpts);
  const cmIdle = sampleClip(mixer, root, clips, bones, rest, 'Idle_Loop', idleOpts);
  const cmTalk = sampleClip(mixer, root, clips, bones, rest, 'Idle_Talking_Loop', {
    ...idleOpts,
    armPitchScale: 0.55,
  });

  // Timeline:
  //   0.00 -> 3.00s : Walk_Loop approaching down aisle (+Z)
  //   3.00 -> 3.65s : Smooth deceleration Walk_Loop -> Idle_Loop (stops at z ~ +0.26m beside empty seat)
  //   3.65 -> 7.45s : Pause, orient toward Yuu/seat (yaw -> -1.12), subtle Idle_Talking_Loop hesitation gesture
  //   7.45 -> 8.15s : Turn toward -Z (yaw -> -Math.PI) & smooth acceleration Idle_Loop -> Walk_Loop
  //   8.15 -> 12.00s: Walk_Loop away down aisle (-Z) toward other students
  let rootZ = -2.25;
  let prevVelZ = 0;
  let prevFootR = null;
  let prevFootL = null;
  let prevSupport = null;
  let maxStanceDriftMm = 0;
  let minFootYmm = Infinity;
  let stopZRecorded = 0;

  const classmateFrames = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    // Walk weight: 1 during approach, blends to 0 at 3.0..3.65s, stays 0 during pause, blends to 1 at 7.75..8.40s
    const approachWalk = 1 - beat(t, 2.95, 3.65);
    const departWalk = beat(t, 7.75, 8.40);
    const walkWeight = clamp(approachWalk + departWalk, 0, 1);

    // Subtle hesitation gesture weight during pause (4.6..6.5s)
    const gestureWeight = 0.42 * beat(t, 4.5, 5.1) * (1 - beat(t, 6.2, 6.9));

    const idleMix = blendPose(cmIdle[f], cmTalk[f], gestureWeight);
    const pose = blendPose(idleMix, cmWalk[f], walkWeight);

    // Smooth body yaw: 0 (approach +Z) -> -1.12 (orient toward Yuu/empty seat) -> -PI (depart -Z)
    const orientToYuu = beat(t, 3.45, 4.35);
    const turnAway = beat(t, 7.15, 8.05);
    const yaw = -1.12 * orientToYuu - (Math.PI - 1.12) * turnAway;

    // Head leads body slightly on both turns + glances at empty seat during pause
    const leadToYuu = -0.35 * beat(t, 3.15, 3.75) * (1 - beat(t, 4.10, 4.70));
    const glanceSeat = 0.16 * beat(t, 4.50, 5.10) * (1 - beat(t, 5.60, 6.20));
    const leadAway = -0.40 * beat(t, 6.85, 7.45) * (1 - beat(t, 7.80, 8.35));
    const headPitch = pose.head[0] + glanceSeat;
    const headYaw = pose.head[1] + leadToYuu + leadAway;

    // Ground lowest shoe flush at y = 0.000m (bus aisle floor)
    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(pose.thighR[0], pose.thighR[2], pose.kneeR, pelvisBase, -1, CLASSMATE_SCALE);
    const rawL = computeMcFootLocal(pose.thighL[0], pose.thighL[2], pose.kneeL, pelvisBase, +1, CLASSMATE_SCALE);
    const lowestY = Math.min(rawR.y, rawL.y);
    const pelvisOffsetY = round4(-lowestY / CLASSMATE_SCALE);

    const pelvisY = pelvisBase + pelvisOffsetY;
    const footR = computeMcFootLocal(pose.thighR[0], pose.thighR[2], pose.kneeR, pelvisY, -1, CLASSMATE_SCALE);
    const footL = computeMcFootLocal(pose.thighL[0], pose.thighL[2], pose.kneeL, pelvisY, +1, CLASSMATE_SCALE);
    const support = footR.y <= footL.y ? 'R' : 'L';

    // Direction of travel along Z (+1 approaching, -1 departing)
    const dirSign = t < 6.0 ? 1 : -1;
    if (f > 0 && walkWeight > 0.05) {
      const dLocalZ = support === 'R' ? footR.z - prevFootR.z : footL.z - prevFootL.z;
      const isValidStance = support === prevSupport && Math.abs(dLocalZ) < 0.16 && dLocalZ <= 0.004;
      if (isValidStance) {
        const stepMag = Math.max(0, -dLocalZ);
        rootZ += dirSign * stepMag;
        prevVelZ = stepMag;
        if (Math.abs(yaw) < 0.08 || Math.abs(yaw + Math.PI) < 0.08) {
          const prevW = classmateFrames[f - 1].root[2] + dirSign * (support === 'R' ? prevFootR.z : prevFootL.z);
          const currW = rootZ + dirSign * (support === 'R' ? footR.z : footL.z);
          maxStanceDriftMm = Math.max(maxStanceDriftMm, Math.abs(currW - prevW) * 1000);
        }
      } else {
        const carry = prevVelZ * 0.85 * walkWeight;
        rootZ += dirSign * carry;
        prevVelZ = carry;
      }
    } else if (walkWeight <= 0.05) {
      prevVelZ = 0;
    }

    if (f === 130) stopZRecorded = rootZ;
    minFootYmm = Math.min(minFootYmm, footR.y * 1000, footL.y * 1000);
    prevFootR = footR;
    prevFootL = footL;
    prevSupport = support;

    classmateFrames.push({
      frame: f,
      time: round4(t),
      root: [0.58, 0, round4(rootZ)],
      yaw: round4(yaw),
      pelvisOffsetY,
      pelvisOffsetX: pose.pelvisOffsetX,
      pelvisYaw: pose.pelvisYaw,
      torso: pose.torso,
      head: [round4(headPitch), round4(headYaw), pose.head[2]],
      armR: pose.armR,
      armL: pose.armL,
      thighR: pose.thighR,
      thighL: pose.thighL,
      kneeR: pose.kneeR,
      kneeL: pose.kneeL,
    });
  }

  // Shift classmate Z cleanly so his stop position lands right beside Yuu's row (z = +0.26m)!
  const zShift = 0.26 - stopZRecorded;
  for (const fr of classmateFrames) {
    fr.root[2] = round4(fr.root[2] + zShift);
  }

  const tsContent = `/**
 * AUTO-GENERATED Phase 3: 12-Second Bus Interaction Retargeted Data (360 frames @ 30 FPS)
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 * Clips: Walk_Loop, Idle_Loop, Idle_Talking_Loop, Sitting_Idle_Loop
 * Generator: scripts/retarget-bus-interaction-12s.mjs
 */
import type {MinecraftCharacterPose} from '../characterV1';

export type BusInteractionFrame = {
  readonly frame: number;
  readonly time: number;
  readonly root: readonly [number, number, number];
  readonly yaw: number;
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

export const BUS_INTERACTION_METRICS = {
  fps: ${FPS},
  totalFrames: ${TOTAL_FRAMES},
  durationSec: 12.0,
  yuuSeatCushionTopY: ${BUS_SEAT_TOP_Y},
  yuuShoeBottomY: ${yuuShoeBottomY},
  classmateStartZ: ${classmateFrames[0].root[2]},
  classmateStopZ: ${classmateFrames[130].root[2]},
  classmateEndZ: ${classmateFrames[TOTAL_FRAMES - 1].root[2]},
  classmateMaxStanceDriftMm: ${round3(maxStanceDriftMm)},
  classmateMinFootYmm: ${round3(minFootYmm)},
} as const;

export const YUU_BUS_12S_FRAMES: readonly BusInteractionFrame[] = ${JSON.stringify(yuuFrames)};

export const CLASSMATE_BUS_12S_FRAMES: readonly BusInteractionFrame[] = ${JSON.stringify(classmateFrames)};

export function getBus12sPose(
  frames: readonly BusInteractionFrame[],
  frameIndex: number,
): MinecraftCharacterPose {
  const idx = Math.max(0, Math.min(frames.length - 1, Math.round(frameIndex)));
  const f = frames[idx];
  return {
    root: f.root,
    yaw: f.yaw,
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
  };
}
`;

  fs.writeFileSync(OUT_TS, tsContent, 'utf8');
  console.log(
    JSON.stringify(
      {
        outFile: OUT_TS,
        yuuSeatCushionTopY: BUS_SEAT_TOP_Y,
        yuuShoeBottomY,
        classmateStartZ: classmateFrames[0].root[2],
        classmateStopZ: classmateFrames[130].root[2],
        classmateEndZ: classmateFrames[TOTAL_FRAMES - 1].root[2],
        classmateMaxStanceDriftMm: round3(maxStanceDriftMm),
        classmateMinFootYmm: round3(minFootYmm),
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
