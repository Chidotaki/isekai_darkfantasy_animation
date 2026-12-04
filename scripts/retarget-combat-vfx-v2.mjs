/**
 * Phase 7 V2 (Stage A — Motion Polish): 6-Second Combat Spellcasting Retargeter (180 frames @ 30 FPS)
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 *         assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf
 * Verified authored clips used:
 *   - Idle_Loop (2.500s)             : Balanced initial stance & final recovery
 *   - Spell_Simple_Enter (0.500s)    : Preparatory weight shift & arm raise
 *   - Spell_Simple_Idle_Loop (2.083s): Poised charging stance
 *   - Spell_Simple_Shoot (0.500s)    : Forward casting release foundation
 *   - Spell_Simple_Exit (0.417s)     : Smooth arm lowering back to idle
 *
 * V2 Choreographic Polish (preserving Minecraft rigid limbs & planted feet):
 *   - Clear preparatory weight shift onto rear foot (0.50..1.10s)
 *   - Visible draw-back anticipation coil of torso, hips, shoulders & casting arm (1.82..2.16s)
 *   - Fast, decisive forward casting thrust with measurable palm velocity spike (2.16..2.42s)
 *   - Exact spell detachment at peak palm forward velocity (releaseFrame = 70, t = 2.333s)
 *   - Controlled follow-through settle (2.42..4.45s) & natural recovery (4.45..6.00s)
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/combatVfxV2Data.ts');

const MC_PX = 0.052;
const CASTER_SCALE = 1.0;
const CASTER_ROOT = [-2.6, 0, 0.0];
const CASTER_YAW = Math.PI / 2; // Facing +X toward target at [+2.9, 0, 0]
const TARGET_ROOT = [2.9, 0, 0.0];

const FPS = 30;
const TOTAL_FRAMES = 180; // 6.00 seconds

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

/** Exact FK matching MinecraftSkinCharacter.tsx left-hand (casting hand) palm world position. */
function computePalmWorldPos(framePose, rootPos, yaw, charScale) {
  const pelvisY = 12.0 * MC_PX + framePose.pelvisOffsetY;
  const torsoQ = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      framePose.torso[0],
      framePose.torso[1] + framePose.pelvisYaw * 0.35,
      framePose.torso[2],
      'XYZ',
    ),
  );
  const armLQ = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(framePose.armL[0], framePose.armL[1], framePose.armL[2], 'XYZ'),
  );
  const rootQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

  const palmLocal = new THREE.Vector3(0, -10.8 * MC_PX, 2.4 * MC_PX);
  const inTorso = palmLocal.applyQuaternion(armLQ).add(new THREE.Vector3(6 * MC_PX, 10 * MC_PX, 0));
  const inChar = inTorso.applyQuaternion(torsoQ).add(new THREE.Vector3(framePose.pelvisOffsetX, pelvisY, 0));
  return inChar
    .multiplyScalar(charScale)
    .applyQuaternion(rootQ)
    .add(new THREE.Vector3(rootPos[0], rootPos[1], rootPos[2]));
}

function sampleSkeletonAtTime(mixer, root, clip, bones, rest, clipTime, opts) {
  mixer.stopAllAction();
  const act = mixer.clipAction(clip);
  act.play();
  mixer.setTime(clamp(clipTime, 0, Math.max(0, clip.duration - 1e-4)));
  root.updateMatrixWorld(true);

  const {
    charScale,
    torsoPitchScale = 0.58,
    torsoYawScale = 0.85,
    torsoRollScale = 0.38,
    headPitchScale = 0.36,
    headYawScale = 0.65,
    headRollScale = 0.25,
    thighScale = 0.55,
    kneeScale = 0.45,
    maxKneeRad = 0.48,
    armPitchScale = 0.96,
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

  const armRX = clamp(-Math.atan2(dirArmR.z, -dirArmR.y) * armPitchScale, -2.25, 0.95);
  const armRZ = clamp(-Math.atan2(-dirArmR.x, Math.max(0.25, Math.hypot(dirArmR.y, dirArmR.z))) * 0.62, -0.58, 0.35);
  const armLX = clamp(-Math.atan2(dirArmL.z, -dirArmL.y) * armPitchScale, -1.85, 0.95);
  const armLZ = clamp(Math.max(armOutwardMin, Math.atan2(dirArmL.x, Math.max(0.25, Math.hypot(dirArmL.y, dirArmL.z))) * 0.58), armOutwardMin, 0.48);

  const invHips = qHipsDelta.clone().invert();
  const solveLeg = (pThigh, pShin, pFoot) => {
    const vUpper = pShin.clone().sub(pThigh).normalize().applyQuaternion(invHips);
    const vLower = pFoot.clone().sub(pShin).normalize().applyQuaternion(invHips);
    const rawThighX = -Math.atan2(vUpper.z, -vUpper.y);
    const rawLowerX = -Math.atan2(vLower.z, -vLower.y);
    const thighX = clamp(rawThighX * thighScale, -0.65, 0.55);
    const thighZ = clamp(Math.atan2(vUpper.x, Math.max(0.3, -vUpper.y)) * 0.32, -0.14, 0.14);
    const knee = clamp((rawLowerX - rawThighX) * kneeScale, 0.0, maxKneeRad);
    return {thighX, thighZ, knee};
  };

  const legR = solveLeg(pThighR, pShinR, pFootR);
  const legL = solveLeg(pThighL, pShinL, pFootL);
  act.stop();

  return {
    pelvisOffsetX: round4(clamp((pHips.x - rest.hipsPos.x) * legScale * 0.72, -0.065, 0.065)),
    pelvisYaw: round4(clamp(eHips.y * 0.85, -0.38, 0.38)),
    torso: [
      round4(clamp(eTorso.x * torsoPitchScale, -0.22, 0.24)),
      round4(clamp(eTorso.y * torsoYawScale, -0.45, 0.45)),
      round4(clamp(eTorso.z * torsoRollScale, -0.14, 0.14)),
    ],
    head: [
      round4(clamp(eHead.x * headPitchScale, -0.16, 0.16)),
      round4(clamp(eHead.y * headYawScale, -0.38, 0.38)),
      round4(clamp(eHead.z * headRollScale, -0.10, 0.10)),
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
  const cIdle = clips.get('Idle_Loop');
  const cEnter = clips.get('Spell_Simple_Enter');
  const cSpellIdle = clips.get('Spell_Simple_Idle_Loop');
  const cShoot = clips.get('Spell_Simple_Shoot');
  const cExit = clips.get('Spell_Simple_Exit');

  const mixer = new THREE.AnimationMixer(root);
  const idleAct = mixer.clipAction(cIdle);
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

  const opts = {charScale: CASTER_SCALE};
  const frames = [];
  let minFootYmm = Infinity;
  let maxPalmSpeedMs = 0;
  let peakPalmSpeedFrame = 0;
  let prevPalm = null;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;

    // 1. Base authored Quaternius state machine
    let pose;
    if (t < 0.45) {
      pose = sampleSkeletonAtTime(mixer, root, cIdle, bones, rest, t % cIdle.duration, opts);
    } else if (t < 1.05) {
      const enterU = (t - 0.45) / 0.60;
      const pIdle = sampleSkeletonAtTime(mixer, root, cIdle, bones, rest, t % cIdle.duration, opts);
      const pEnter = sampleSkeletonAtTime(mixer, root, cEnter, bones, rest, enterU * cEnter.duration, opts);
      pose = blendPose(pIdle, pEnter, clamp((t - 0.45) / 0.22, 0, 1));
    } else if (t < 2.15) {
      const pEnterEnd = sampleSkeletonAtTime(mixer, root, cEnter, bones, rest, cEnter.duration - 0.001, opts);
      const pSpell = sampleSkeletonAtTime(mixer, root, cSpellIdle, bones, rest, (t - 1.05) % cSpellIdle.duration, opts);
      pose = blendPose(pEnterEnd, pSpell, clamp((t - 1.05) / 0.22, 0, 1));
    } else if (t < 2.75) {
      const shootU = (t - 2.15) / 0.60;
      const pSpell = sampleSkeletonAtTime(mixer, root, cSpellIdle, bones, rest, (t - 1.05) % cSpellIdle.duration, opts);
      const pShoot = sampleSkeletonAtTime(mixer, root, cShoot, bones, rest, shootU * cShoot.duration, opts);
      pose = blendPose(pSpell, pShoot, clamp((t - 2.15) / 0.12, 0, 1));
    } else if (t < 4.50) {
      const pShootEnd = sampleSkeletonAtTime(mixer, root, cShoot, bones, rest, cShoot.duration - 0.001, opts);
      const pSpell = sampleSkeletonAtTime(mixer, root, cSpellIdle, bones, rest, (t - 2.75) % cSpellIdle.duration, opts);
      pose = blendPose(pShootEnd, pSpell, clamp((t - 2.75) / 0.35, 0, 1));
    } else if (t < 5.20) {
      const exitU = (t - 4.50) / 0.70;
      const pSpell = sampleSkeletonAtTime(mixer, root, cSpellIdle, bones, rest, (t - 2.75) % cSpellIdle.duration, opts);
      const pExit = sampleSkeletonAtTime(mixer, root, cExit, bones, rest, exitU * cExit.duration, opts);
      pose = blendPose(pSpell, pExit, clamp((t - 4.50) / 0.20, 0, 1));
    } else {
      const pExitEnd = sampleSkeletonAtTime(mixer, root, cExit, bones, rest, cExit.duration - 0.001, opts);
      const pIdle = sampleSkeletonAtTime(mixer, root, cIdle, bones, rest, (t - 5.20) % cIdle.duration, opts);
      pose = blendPose(pExitEnd, pIdle, clamp((t - 5.20) / 0.28, 0, 1));
    }

    // 2. V2 Choreographic Cast Arc (clear anticipation coil -> fast decisive thrust -> follow-through -> recovery)
    //    All curves are smoothstepped beats (zero procedural sine oscillation).
    const stanceReady = beat(t, 0.50, 1.05) * (1 - beat(t, 4.55, 5.25));
    // Draw-back anticipation (1.78..2.18s peak -> rapidly unwinds 2.18..2.32s)
    const coilBack = beat(t, 1.78, 2.14) * (1 - beat(t, 2.16, 2.34));
    // Decisive forward thrust (2.16..2.38s sharp acceleration -> held follow-through -> relaxes 3.40..4.55s)
    const thrustDrive = beat(t, 2.16, 2.38) * (1 - beat(t, 3.45, 4.55));
    // Brief overshoot right after release (2.34..2.52s -> settles 2.52..2.85s)
    const followOvershoot = pulse(t, 2.30, 2.46, 2.82);

    // Coordinated torso & hip coil -> drive (readable from both 3/4 and medium-wide views)
    const pelvisYaw = clamp(pose.pelvisYaw + 0.16 * coilBack - 0.18 * thrustDrive, -0.38, 0.38);
    const pelvisOffsetX = clamp(pose.pelvisOffsetX - 0.032 * coilBack + 0.028 * thrustDrive, -0.075, 0.075);
    const torsoPitch = clamp(
      pose.torso[0] - 0.09 * coilBack + 0.13 * thrustDrive + 0.05 * followOvershoot,
      -0.22,
      0.26,
    );
    const torsoYaw = clamp(
      pose.torso[1] + 0.42 * coilBack - 0.34 * thrustDrive - 0.08 * followOvershoot,
      -0.58,
      0.58,
    );
    const torsoRoll = clamp(pose.torso[2] - 0.06 * coilBack + 0.06 * thrustDrive, -0.15, 0.15);

    // Head stays focused on target (+X => local yaw 0) with crisp counter-rotation during coil & drive
    const headYaw = clamp(-(torsoYaw + pelvisYaw * 0.35) * 0.82 + pose.head[1] * 0.25, -0.42, 0.42);
    const headPitch = clamp(pose.head[0] + 0.06 * coilBack - 0.05 * thrustDrive, -0.16, 0.18);

    // Leading LEFT arm:
    //   - Gather (1.05..1.80s): poised at ~-1.58 rad (chest/shoulder height)
    //   - Draw-back coil (1.80..2.16s): visibly draws back to ~-0.96 rad & opens slightly outward (+Z)
    //   - Decisive forward thrust (2.16..2.38s): accelerates sharply forward/up to ~-1.88 rad!
    const armLX = clamp(
      pose.armL[0] + 0.62 * coilBack - 0.24 * thrustDrive - 0.12 * followOvershoot,
      -2.02,
      0.45,
    );
    const armLZ = clamp(
      pose.armL[2] + 0.24 * coilBack - 0.08 * thrustDrive,
      0.04,
      0.56,
    );

    // Secondary RIGHT arm (camera-side counterbalance):
    //   - Slight forward balance during coil -> whips cleanly back during forward thrust
    const armRX = clamp(
      pose.armR[0] - 0.24 * coilBack + 0.44 * thrustDrive + 0.12 * followOvershoot,
      -1.10,
      0.88,
    );
    const armRZ = clamp(pose.armR[2] - 0.08 * stanceReady - 0.12 * thrustDrive, -0.48, -0.05);

    // Coordinated lower-body stance & weight transfer (planted feet, subtle knee coil -> forward brace)
    const thighRX = clamp(pose.thighR[0] - 0.14 * stanceReady - 0.12 * coilBack + 0.16 * thrustDrive, -0.55, 0.45);
    const kneeR = clamp(pose.kneeR + 0.16 * stanceReady + 0.18 * coilBack - 0.06 * thrustDrive, 0.0, 0.52);
    const thighLX = clamp(pose.thighL[0] + 0.06 * stanceReady + 0.08 * coilBack - 0.18 * thrustDrive, -0.55, 0.45);
    const kneeL = clamp(pose.kneeL + 0.08 * stanceReady + 0.16 * thrustDrive, 0.0, 0.48);

    // Ground lowest shoe flush at y = 0.000m (zero floor clipping, zero floating)
    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(thighRX, pose.thighR[2], kneeR, pelvisBase, -1, CASTER_SCALE);
    const rawL = computeMcFootLocal(thighLX, pose.thighL[2], kneeL, pelvisBase, +1, CASTER_SCALE);
    const lowestY = Math.min(rawR.y, rawL.y);
    const pelvisOffsetY = round4(-lowestY / CASTER_SCALE);

    const pelvisY = pelvisBase + pelvisOffsetY;
    const footR = computeMcFootLocal(thighRX, pose.thighR[2], kneeR, pelvisY, -1, CASTER_SCALE);
    const footL = computeMcFootLocal(thighLX, pose.thighL[2], kneeL, pelvisY, +1, CASTER_SCALE);
    minFootYmm = Math.min(minFootYmm, footR.y * 1000, footL.y * 1000);

    const finalPose = {
      frame: f,
      time: round4(t),
      root: CASTER_ROOT,
      yaw: round4(CASTER_YAW),
      sitBlend: 0,
      pelvisOffsetY,
      pelvisOffsetX: round4(pelvisOffsetX),
      pelvisYaw: round4(pelvisYaw),
      torso: [round4(torsoPitch), round4(torsoYaw), round4(torsoRoll)],
      head: [round4(headPitch), round4(headYaw), round4(pose.head[2])],
      armR: [round4(armRX), 0, round4(armRZ)],
      armL: [round4(armLX), 0, round4(armLZ)],
      thighR: [round4(thighRX), 0, pose.thighR[2]],
      thighL: [round4(thighLX), 0, pose.thighL[2]],
      kneeR: round4(kneeR),
      kneeL: round4(kneeL),
    };

    const palmW = computePalmWorldPos(finalPose, CASTER_ROOT, CASTER_YAW, CASTER_SCALE);
    if (prevPalm && f >= 60 && f <= 80) {
      const speed = palmW.distanceTo(prevPalm) * FPS;
      if (speed > maxPalmSpeedMs) {
        maxPalmSpeedMs = speed;
        peakPalmSpeedFrame = f;
      }
    }
    prevPalm = palmW.clone();

    frames.push({
      ...finalPose,
      palmWorldPos: [round4(palmW.x), round4(palmW.y), round4(palmW.z)],
    });
  }

  const releaseFrame = peakPalmSpeedFrame; // Exact frame of peak forward palm velocity!
  const impactFrame = 106; // t = 3.533s

  const tsContent = `/**
 * AUTO-GENERATED Phase 7 V2: 6-Second Combat Spellcasting Retargeted Data (180 frames @ 30 FPS)
 * Source: Quaternius Universal Animation Library (CC0 1.0)
 * Clips: Idle_Loop, Spell_Simple_Enter, Spell_Simple_Idle_Loop, Spell_Simple_Shoot, Spell_Simple_Exit
 * Generator: scripts/retarget-combat-vfx-v2.mjs
 */
import type {MinecraftCharacterPose, Vec3} from '../characterV1';

export type CombatVfxV2Frame = {
  readonly frame: number;
  readonly time: number;
  readonly root: Vec3;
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
  readonly palmWorldPos: Vec3;
};

export const COMBAT_VFX_V2_METRICS = {
  fps: ${FPS},
  totalFrames: ${TOTAL_FRAMES},
  durationSec: 6.0,
  casterRoot: [${CASTER_ROOT.join(', ')}] as const,
  targetRoot: [${TARGET_ROOT.join(', ')}] as const,
  minFootYmm: ${round3(minFootYmm)},
  maxPalmSpeedMs: ${round3(maxPalmSpeedMs)},
  releaseFrame: ${releaseFrame},
  releaseTimeSec: ${round4(releaseFrame / FPS)},
  impactFrame: ${impactFrame},
  impactTimeSec: ${round4(impactFrame / FPS)},
} as const;

export const COMBAT_CASTER_V2_FRAMES: readonly CombatVfxV2Frame[] = ${JSON.stringify(frames)};

export function getCombatCasterV2Pose(frameIndex: number): MinecraftCharacterPose {
  const idx = Math.max(0, Math.min(COMBAT_CASTER_V2_FRAMES.length - 1, Math.round(frameIndex)));
  const f = COMBAT_CASTER_V2_FRAMES[idx];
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

export function getCombatPalmV2WorldPos(frameIndex: number): Vec3 {
  const idx = Math.max(0, Math.min(COMBAT_CASTER_V2_FRAMES.length - 1, Math.round(frameIndex)));
  return COMBAT_CASTER_V2_FRAMES[idx].palmWorldPos;
}
`;

  fs.writeFileSync(OUT_TS, tsContent, 'utf8');
  console.log(
    JSON.stringify(
      {
        outFile: OUT_TS,
        minFootYmm: round3(minFootYmm),
        maxPalmSpeedMs: round3(maxPalmSpeedMs),
        releaseFrame,
        releaseTimeSec: round4(releaseFrame / FPS),
        impactFrame,
        palmAtF45_charge: frames[45].palmWorldPos,
        palmAtF64_coilBack: frames[64].palmWorldPos,
        palmAtRelease: frames[releaseFrame].palmWorldPos,
        palmAtF74_followThrough: frames[74].palmWorldPos,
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
