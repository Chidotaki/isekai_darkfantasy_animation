/**
 * Phase 6: 30-Second Canonical Chapter 1 Bus Cinematic Retargeter (900 frames @ 30 FPS)
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 *         assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf
 * Clips used:
 *   - Asakura Yuu (V1 seated on MC_SEAT_TOP_Y = 0.302m, feet flush on y = 0.000m, holding phone):
 *       Sitting_Idle_Loop + canonical notice / brief calm reply / quiet return-to-phone acting
 *   - Unnamed Male Classmate (aisle x = 0.58; NOT Tachibana Kairyu):
 *       Idle_Loop -> Walk_Loop (approach) -> Idle_Loop + two-step corrective turn ->
 *       Idle_Talking_Loop (restrained physical ask toward empty seat) -> Idle_Loop (listens,
 *       glances back at other students, polite nod) -> two-step corrective turn ->
 *       Walk_Loop (departs toward back students) -> Idle_Loop.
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/busCinematic30sData.ts');

const MC_PX = 0.052;
const YUU_SCALE = 1.0;
const CLASSMATE_SCALE = 1.01;
const V1_SEAT_TOP_Y = 5.8 * MC_PX; // 0.3016m (exact Character Design V1 seated cushion top)

const FPS = 30;
const TOTAL_FRAMES = 900; // 30.00 seconds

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
const pulse = (t, a, peak, b) => beat(t, a, peak) * (1 - beat(t, peak, b));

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
    torsoRollScale = 0.30,
    headPitchScale = 0.30,
    headYawScale = 0.65,
    headRollScale = 0.22,
    thighScale = 0.84,
    kneeScale = 0.65,
    maxKneeRad = 0.76,
    armPitchScale = 0.88,
    armOutwardMin = 0.05,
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

  // === 1. ASAKURA YUU (Approved Character V1 sitBlend = 1 on V1-height bus seat, shoes flush on y = 0.000m) ===
  const yuuSitIdle = sampleClip(mixer, root, clips, bones, rest, 'Sitting_Idle_Loop', {
    charScale: YUU_SCALE,
    torsoPitchScale: 0.30,
    torsoYawScale: 0.35,
    torsoRollScale: 0.16,
    headPitchScale: 0.24,
    headYawScale: 0.32,
    headRollScale: 0.12,
    thighScale: 1.0,
    kneeScale: 0.98,
    maxKneeRad: 1.55,
    armPitchScale: 0.5,
    armOutwardMin: 0.07,
  });

  const yuuFrames = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const base = yuuSitIdle[f];

    // Canonical 30-second beats for Asakura Yuu:
    //   0.0..11.4s : Seated calmly by left window reading phone (subtle glance out window at 3.5..5.6s)
    //  11.4..12.6s : Notices unnamed classmate stopping beside empty seat -> lowers phone slightly, looks up
    //  12.6..17.0s : Listens quietly with reserved attentiveness
    //  17.0..18.5s : Brief calm reply nod + subtle glance toward the empty seat beside him
    //  18.5..24.4s : Maintains quiet eye contact, watches classmate hesitate & turn away
    //  24.4..26.6s : Calmly returns gaze & phone to resting reading posture beside the empty seat
    const windowGlance = pulse(t, 3.4, 4.4, 5.7);
    const notice = beat(t, 11.4, 12.55) * (1 - beat(t, 24.4, 26.4));
    const replyNod = pulse(t, 17.05, 17.50, 18.05);
    const seatGlance = pulse(t, 17.45, 17.95, 18.65);
    const watchLeave = pulse(t, 22.8, 23.6, 25.0);

    const headPitch =
      lerp(0.22, -0.09, notice) -
      0.10 * windowGlance +
      0.11 * replyNod +
      0.04 * watchLeave;
    const headYaw =
      lerp(-0.10, 0.52, notice) -
      0.26 * windowGlance -
      0.18 * seatGlance -
      0.12 * watchLeave;
    const torsoYaw = lerp(-0.04, 0.11, notice) - 0.05 * windowGlance;

    // Right hand holds phone cleanly inward over Yuu's lap (clearing armrests); lowers slightly while answering
    const phoneRaise = 1 - 0.36 * notice;
    const armRX = lerp(-0.36, -0.56, phoneRaise);
    const armRY = lerp(0.14, 0.22, phoneRaise);
    const armRZ = lerp(0.14, 0.20, phoneRaise);

    yuuFrames.push({
      frame: f,
      time: round4(t),
      root: [-0.67, 0, 0.02],
      yaw: 0,
      sitBlend: 1,
      pelvisOffsetY: 0,
      pelvisOffsetX: 0,
      pelvisYaw: 0,
      torso: [round4(base.torso[0] - 0.03), round4(base.torso[1] + torsoYaw), base.torso[2]],
      head: [round4(base.head[0] + headPitch), round4(base.head[1] + headYaw), base.head[2]],
      armR: [round4(armRX), round4(armRY), round4(armRZ)],
      armL: [-0.26, -0.14, -0.10],
      thighR: [0, 0, 0],
      thighL: [0, 0, 0],
      kneeR: 0,
      kneeL: 0,
    });
  }

  // === 2. UNNAMED MALE CLASSMATE (Bus aisle x = 0.58; NOT Tachibana Kairyu) ===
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
    armPitchScale: 0.88,
    armOutwardMin: 0.05,
  };
  const idleOpts = {...walkOpts, thighScale: 0.30, kneeScale: 0.22, maxKneeRad: 0.12, armPitchScale: 0.70};

  const cmWalk = sampleClip(mixer, root, clips, bones, rest, 'Walk_Loop', walkOpts);
  const cmIdle = sampleClip(mixer, root, clips, bones, rest, 'Idle_Loop', idleOpts);
  const cmTalk = sampleClip(mixer, root, clips, bones, rest, 'Idle_Talking_Loop', {
    ...idleOpts,
    armPitchScale: 0.52,
  });

  let rootZ = -4.0;
  let prevVelZ = 0;
  let prevFootR = null;
  let prevFootL = null;
  let prevSupport = null;
  let maxStanceDriftMm = 0;
  let minFootYmm = Infinity;
  let stopZRecorded = 0;
  const turnFootAudit = [];

  const classmateFrames = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;

    // Locomotion schedule:
    //   0.0..5.0s  : Standing calmly near back of aisle before approaching
    //   5.0..10.9s : Approaches down aisle using retargeted Walk_Loop, decelerates smoothly (10.1..10.95s)
    //  10.95..22.6s: Stopped beside empty seat (turns toward Yuu, asks, listens, hesitates, turns away)
    //  22.6..27.6s : Walks smoothly back down aisle toward other students, decelerates (26.9..27.65s)
    //  27.65..30.0s: Settles calmly into Idle_Loop near back seats
    const approachWalk = beat(t, 5.0, 5.55) * (1 - beat(t, 10.15, 10.95));
    const departWalk = beat(t, 22.65, 23.20) * (1 - beat(t, 26.95, 27.65));
    const walkWeight = clamp(approachWalk + departWalk, 0, 1);

    // Restrained physical acting during pause beside empty seat:
    //  12.6..15.4s : Asks about empty seat (subtle Idle_Talking_Loop + restrained right-hand gesture toward seat)
    //  19.8..21.5s : Glances back over shoulder toward other students -> hesitates & decides to join them
    //  21.4..22.0s : Brief polite nod before turning away
    const askWeight = 0.48 * beat(t, 12.65, 13.15) * (1 - beat(t, 14.95, 15.65));
    const lookOthers = pulse(t, 19.75, 20.55, 21.45);
    const politeNod = pulse(t, 21.35, 21.65, 22.00);

    const idleMix = blendPose(cmIdle[f], cmTalk[f], askWeight);
    const pose = blendPose(idleMix, cmWalk[f], walkWeight);

    // Restrained hand gesture toward the empty seat when asking
    const seatGesture = pulse(t, 12.90, 13.75, 14.75);
    const armRX = pose.armR[0] - 0.32 * seatGesture;
    const armRZ = pose.armR[2] - 0.08 * seatGesture;

    // Two-step corrective turn 1 (11.00..12.10s: 0 -> -1.08 rad toward Yuu & empty seat)
    const t1a = beat(t, 11.00, 11.55);
    const t1b = beat(t, 11.55, 12.10);
    const lift1L = pulse(t, 11.00, 11.275, 11.55);
    const lift1R = pulse(t, 11.55, 11.825, 12.10);

    // Two-step corrective turn 2 (21.90..22.85s: -1.08 -> -PI toward other students)
    const t2a = beat(t, 21.90, 22.38);
    const t2b = beat(t, 22.38, 22.85);
    const lift2R = pulse(t, 21.90, 22.14, 22.38);
    const lift2L = pulse(t, 22.38, 22.615, 22.85);

    const yaw = -0.58 * t1a - 0.50 * t1b - 1.05 * t2a - (Math.PI - 2.13) * t2b;

    // Corrective alternating foot lifts during both turns (layered over Idle_Loop)
    const thighRX = pose.thighR[0] - 0.24 * lift1R - 0.28 * lift2R;
    const kneeR = clamp(pose.kneeR + 0.34 * lift1R + 0.38 * lift2R, 0, 0.8);
    const thighLX = pose.thighL[0] - 0.26 * lift1L - 0.24 * lift2L;
    const kneeL = clamp(pose.kneeL + 0.36 * lift1L + 0.34 * lift2L, 0, 0.8);

    // Head anticipation + seat glance + glance back at other students
    const leadToYuu = -0.32 * pulse(t, 10.60, 11.20, 12.15);
    const glanceSeat = 0.16 * pulse(t, 12.90, 13.70, 14.70);
    const headPitch = pose.head[0] + glanceSeat + 0.11 * politeNod;
    const headYaw = pose.head[1] + leadToYuu - 0.54 * lookOthers;
    const torsoYaw = pose.torso[1] - 0.14 * lookOthers;

    // Ground lowest shoe flush at y = 0.000m (bus aisle floor)
    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(thighRX, pose.thighR[2], kneeR, pelvisBase, -1, CLASSMATE_SCALE);
    const rawL = computeMcFootLocal(thighLX, pose.thighL[2], kneeL, pelvisBase, +1, CLASSMATE_SCALE);
    const lowestY = Math.min(rawR.y, rawL.y);
    const pelvisOffsetY = round4(-lowestY / CLASSMATE_SCALE);

    const pelvisY = pelvisBase + pelvisOffsetY;
    const footR = computeMcFootLocal(thighRX, pose.thighR[2], kneeR, pelvisY, -1, CLASSMATE_SCALE);
    const footL = computeMcFootLocal(thighLX, pose.thighL[2], kneeL, pelvisY, +1, CLASSMATE_SCALE);
    const support = footR.y <= footL.y ? 'R' : 'L';

    const dirSign = t < 17.0 ? 1 : -1;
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

    if (f === 365) stopZRecorded = rootZ;
    minFootYmm = Math.min(minFootYmm, footR.y * 1000, footL.y * 1000);
    prevFootR = footR;
    prevFootL = footL;
    prevSupport = support;

    // Record world-space foot heights during both turn windows
    if ([330, 338, 346, 354, 363, 657, 664, 671, 678, 686].includes(f)) {
      const rotY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      const wR = footR.clone().applyQuaternion(rotY).add(new THREE.Vector3(0.58, 0, rootZ));
      const wL = footL.clone().applyQuaternion(rotY).add(new THREE.Vector3(0.58, 0, rootZ));
      turnFootAudit.push({
        f,
        t: round3(t),
        yawDeg: round3((yaw * 180) / Math.PI),
        footR_yMm: round3(wR.y * 1000),
        footL_yMm: round3(wL.y * 1000),
      });
    }

    classmateFrames.push({
      frame: f,
      time: round4(t),
      root: [0.58, 0, round4(rootZ)],
      yaw: round4(yaw),
      sitBlend: 0,
      pelvisOffsetY,
      pelvisOffsetX: pose.pelvisOffsetX,
      pelvisYaw: pose.pelvisYaw,
      torso: [pose.torso[0], round4(torsoYaw), pose.torso[2]],
      head: [round4(headPitch), round4(headYaw), pose.head[2]],
      armR: [round4(armRX), 0, round4(armRZ)],
      armL: pose.armL,
      thighR: [round4(thighRX), 0, pose.thighR[2]],
      thighL: [round4(thighLX), 0, pose.thighL[2]],
      kneeR: round4(kneeR),
      kneeL: round4(kneeL),
    });
  }

  // Anchor stopped mark cleanly at z = 0.2400 beside the empty seat (row 1 at z = 0.00)
  const zShift = 0.24 - stopZRecorded;
  for (const fr of classmateFrames) {
    fr.root[2] = round4(fr.root[2] + zShift);
  }

  const tsContent = `/**
 * AUTO-GENERATED Phase 6: 30-Second Canonical Chapter 1 Bus Cinematic Data (900 frames @ 30 FPS)
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 * Clips: Walk_Loop, Idle_Loop, Idle_Talking_Loop, Sitting_Idle_Loop
 * Generator: scripts/retarget-bus-cinematic-30s.mjs
 */
import type {MinecraftCharacterPose} from '../characterV1';

export type BusCinematic30sFrame = {
  readonly frame: number;
  readonly time: number;
  readonly root: readonly [number, number, number];
  readonly yaw: number;
  readonly sitBlend: number;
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

export const BUS_CINEMATIC_30S_METRICS = {
  fps: ${FPS},
  totalFrames: ${TOTAL_FRAMES},
  durationSec: 30.0,
  yuuSeatCushionTopY: ${round4(V1_SEAT_TOP_Y)},
  yuuShoeBottomY: 0.0,
  classmateStartZ: ${classmateFrames[0].root[2]},
  classmateStopZ: ${classmateFrames[365].root[2]},
  classmateEndZ: ${classmateFrames[TOTAL_FRAMES - 1].root[2]},
  classmateMaxStanceDriftMm: ${round3(maxStanceDriftMm)},
  classmateMinFootYmm: ${round3(minFootYmm)},
} as const;

export const YUU_BUS_30S_FRAMES: readonly BusCinematic30sFrame[] = ${JSON.stringify(yuuFrames)};

export const CLASSMATE_BUS_30S_FRAMES: readonly BusCinematic30sFrame[] = ${JSON.stringify(classmateFrames)};

export function getBus30sPose(
  frames: readonly BusCinematic30sFrame[],
  frameIndex: number,
): MinecraftCharacterPose {
  const idx = Math.max(0, Math.min(frames.length - 1, Math.round(frameIndex)));
  const f = frames[idx];
  return {
    root: f.root,
    yaw: f.yaw,
    sitBlend: f.sitBlend,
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
        yuuSeatCushionTopY: round4(V1_SEAT_TOP_Y),
        yuuShoeBottomY: 0.0,
        classmateStartZ: classmateFrames[0].root[2],
        classmateStopZ: classmateFrames[365].root[2],
        classmateEndZ: classmateFrames[TOTAL_FRAMES - 1].root[2],
        classmateMaxStanceDriftMm: round3(maxStanceDriftMm),
        classmateMinFootYmm: round3(minFootYmm),
        turnFootAudit,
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
