/**
 * Automated Motion Retargeting: Quaternius Universal Animation Library (CC0 1.0)
 * -> Locked Tachibana Kairyu (Character Design V1) rigid Minecraft cuboid rig.
 *
 * Reads the real glTF skeleton (`AnimationLibrary_Godot_Standard.gltf`), evaluates
 * `Walk_Loop` and `Idle_Loop` via Three.js AnimationMixer, maps real bone vectors
 * and orientation deltas onto Kairyu's Character V1 joint structure (preserving
 * rigid cuboids, concealed neck/knees, and 64x64 skin), computes true stride-locked
 * forward root displacement from the source stance foot, and writes a reusable
 * frame-baked pose module (`src/threejs/animation/quaterniusRetargetData.ts`).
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/quaterniusRetargetData.ts');

// Locked Kairyu V1 physical dimensions (meters)
const MC_PX = 0.052;
const KAIRYU_SCALE = 1.02;
const KAIRYU_SEG_LEN = 6.0 * MC_PX * KAIRYU_SCALE; // 0.31824m
const KAIRYU_LEG_LEN = 12.0 * MC_PX * KAIRYU_SCALE; // 0.63648m

const round4 = (n) => Math.round(n * 10000) / 10000;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

async function loadQuaterniusGltf() {
  const gltfJson = JSON.parse(fs.readFileSync(GLTF_PATH, 'utf8'));
  const binBuf = fs.readFileSync(BIN_PATH);
  // Inline buffer URI so GLTFLoader.parse works cleanly offline in Node.js
  gltfJson.buffers[0].uri = `data:application/octet-stream;base64,${binBuf.toString('base64')}`;
  const loader = new GLTFLoader();
  const parsed = await new Promise((resolve, reject) => {
    loader.parse(JSON.stringify(gltfJson), '', resolve, reject);
  });
  return parsed;
}

function getWorldPos(obj, out = new THREE.Vector3()) {
  return obj.getWorldPosition(out);
}

function getWorldQuat(obj, out = new THREE.Quaternion()) {
  return obj.getWorldQuaternion(out);
}

/**
 * Extracts a clean, rigid-Minecraft-compatible pose from the live Quaternius skeleton
 * at the current AnimationMixer timestamp.
 */
function sampleSkeletonToKairyu(bones, rest) {
  const pHips = getWorldPos(bones.hips);
  const pSpine3 = getWorldPos(bones.spine3);
  const pHead = getWorldPos(bones.head);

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

  // World orientations relative to neutral Idle rest pose
  const qHips = getWorldQuat(bones.hips);
  const qSpine = getWorldQuat(bones.spine3);
  const qHead = getWorldQuat(bones.head);

  // Relative quaternion: qDelta = qCurrent * inverse(qRest) in world space
  const qHipsDelta = qHips.clone().multiply(rest.qHipsInv);
  const eHips = new THREE.Euler().setFromQuaternion(qHipsDelta, 'YXZ');

  const qSpineDelta = qSpine.clone().multiply(rest.qSpineInv);
  // Torso rotation relative to hips
  const qTorsoRel = qHipsDelta.clone().invert().multiply(qSpineDelta);
  const eTorso = new THREE.Euler().setFromQuaternion(qTorsoRel, 'XYZ');

  const qHeadDelta = qHead.clone().multiply(rest.qHeadInv);
  const qHeadRel = qSpineDelta.clone().invert().multiply(qHeadDelta);
  const eHead = new THREE.Euler().setFromQuaternion(qHeadRel, 'XYZ');

  // Transform arm vectors into torso-local frame (removing torso yaw/pitch/roll)
  const invTorso = qSpineDelta.clone().invert();
  const dirArmR = pHandR.clone().sub(pArmR).normalize().applyQuaternion(invTorso);
  const dirArmL = pHandL.clone().sub(pArmL).normalize().applyQuaternion(invTorso);

  // In Three.js right-handed Z-up-to-Y-down: rotating (0, -1, 0) by +rotZ moves it toward +X.
  // So Right arm (-X side) clears blazer outward with NEGATIVE rotZ; Left arm (+X side) with POSITIVE rotZ.
  const armRX = clamp(-Math.atan2(dirArmR.z, -dirArmR.y), -1.1, 1.1);
  const armRZ = clamp(-Math.max(0.06, Math.atan2(-dirArmR.x, Math.max(0.25, -dirArmR.y)) * 0.55), -0.32, -0.06);
  const armLX = clamp(-Math.atan2(dirArmL.z, -dirArmL.y), -1.1, 1.1);
  const armLZ = clamp(Math.max(0.06, Math.atan2(dirArmL.x, Math.max(0.25, -dirArmL.y)) * 0.55), 0.06, 0.32);

  // Transform leg segment vectors into hips-local frame
  const invHips = qHipsDelta.clone().invert();
  const solveLeg = (pThigh, pShin, pFoot) => {
    const vUpper = pShin.clone().sub(pThigh).normalize().applyQuaternion(invHips);
    const vLower = pFoot.clone().sub(pShin).normalize().applyQuaternion(invHips);

    // Sagittal pitch of upper leg: negative X swings thigh forward (+Z)
    const thighX = clamp(-Math.atan2(vUpper.z, -vUpper.y) * 0.85, -0.85, 0.75);
    const thighZ = clamp(Math.atan2(vUpper.x, Math.max(0.3, -vUpper.y)) * 0.3, -0.1, 0.1);

    // Sagittal knee flexion scaled gently (0.68x) for rigid 4px Minecraft cuboid leg proportions
    const lowerPitch = -Math.atan2(vLower.z, -vLower.y);
    const knee = clamp((lowerPitch - -Math.atan2(vUpper.z, -vUpper.y)) * 0.68, 0.0, 0.78);

    // Compute exact vertical reach of Kairyu's 2-segment leg under (thighX, knee)
    const reachY = KAIRYU_SEG_LEN * Math.cos(thighX) + KAIRYU_SEG_LEN * Math.cos(thighX + knee);
    return {thighX, thighZ, knee, reachY};
  };

  const legR = solveLeg(pThighR, pShinR, pFootR);
  const legL = solveLeg(pThighL, pShinL, pFootL);

  // Grounding: keep lowest Kairyu shoe sole flush at y = 0.000m (exact vertical reach)
  const lowestReach = Math.max(legR.reachY, legL.reachY);
  const pelvisOffsetY = (lowestReach - KAIRYU_LEG_LEN) / KAIRYU_SCALE;

  return {
    pelvisOffsetY: round4(pelvisOffsetY),
    pelvisOffsetX: round4(clamp((pHips.x - rest.hipsPos.x) * rest.legScale, -0.08, 0.08)),
    pelvisYaw: round4(clamp(eHips.y, -0.35, 0.35)),
    torso: [
      round4(clamp(eTorso.x, -0.25, 0.25)),
      round4(clamp(eTorso.y, -0.35, 0.35)),
      round4(clamp(eTorso.z, -0.18, 0.18)),
    ],
    head: [
      round4(clamp(eHead.x, -0.3, 0.3)),
      round4(clamp(eHead.y, -0.45, 0.45)),
      round4(clamp(eHead.z, -0.2, 0.2)),
    ],
    armR: [round4(armRX), 0, round4(armRZ)],
    armL: [round4(armLX), 0, round4(armLZ)],
    thighR: [round4(legR.thighX), 0, round4(legR.thighZ)],
    thighL: [round4(legL.thighX), 0, round4(legL.thighZ)],
    kneeR: round4(legR.knee),
    kneeL: round4(legL.knee),
    // Source foot Z & Y in world space for stride-speed root-motion integration
    srcFootRZ: pFootR.z,
    srcFootRY: pFootR.y,
    srcFootLZ: pFootL.z,
    srcFootLY: pFootL.y,
  };
}

function blendPose(a, b, t) {
  const s = t * t * (3 - 2 * t);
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

  const walkClip = gltf.animations.find((a) => a.name === 'Walk_Loop');
  const idleClip = gltf.animations.find((a) => a.name === 'Idle_Loop');
  if (!walkClip || !idleClip) {
    throw new Error('Expected Walk_Loop and Idle_Loop clips in Quaternius glTF');
  }

  const mixer = new THREE.AnimationMixer(root);
  const idleAction = mixer.clipAction(idleClip);
  idleAction.play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);

  // Measure source skeleton neutral rest pose at Idle_Loop t=0
  const pThighR0 = getWorldPos(bones.thighR);
  const pShinR0 = getWorldPos(bones.shinR);
  const pFootR0 = getWorldPos(bones.footR);
  const srcLegLen = pThighR0.distanceTo(pShinR0) + pShinR0.distanceTo(pFootR0);
  const rest = {
    hipsPos: getWorldPos(bones.hips),
    qHipsInv: getWorldQuat(bones.hips).invert(),
    qSpineInv: getWorldQuat(bones.spine3).invert(),
    qHeadInv: getWorldQuat(bones.head).invert(),
    srcLegLen,
    legScale: KAIRYU_LEG_LEN / srcLegLen,
  };

  // Sample 90 frames (3.00s @ 30 FPS):
  //   0.00s -> 2.15s : Quaternius Walk_Loop (real authored locomotion)
  //   2.15s -> 2.55s : Smooth cross-fade from Walk_Loop -> Idle_Loop (natural stop)
  //   2.55s -> 3.00s : Quaternius Idle_Loop (real authored standing settle)
  const FPS = 30;
  const TOTAL_FRAMES = 90;
  const WALK_END = 2.15;
  const BLEND_END = 2.55;

  const walkSamples = [];
  const idleSamples = [];

  idleAction.stop();
  const walkAction = mixer.clipAction(walkClip);
  walkAction.play();
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    mixer.setTime(t % walkClip.duration);
    root.updateMatrixWorld(true);
    walkSamples.push(sampleSkeletonToKairyu(bones, rest));
  }

  walkAction.stop();
  idleAction.play();
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    mixer.setTime(t % idleClip.duration);
    root.updateMatrixWorld(true);
    idleSamples.push(sampleSkeletonToKairyu(bones, rest));
  }

  // Integrate true forward root displacement from the source Walk_Loop stance foot
  // (whichever foot is lower on the floor moves backward in-place; its -dZ is forward motion!)
  let rootZ = -0.95; // Start slightly back so Kairyu walks cleanly across center of frame
  const frames = [];
  let maxKneeDeg = 0;
  let maxArmDeg = 0;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const w = walkSamples[f];
    const id = idleSamples[f];

    let blend = 0;
    if (t > WALK_END) {
      blend = clamp((t - WALK_END) / (BLEND_END - WALK_END), 0, 1);
    }

    if (f > 0) {
      const prev = walkSamples[f - 1];
      // Track whichever foot is closer to the ground as the stance foot
      const useR = w.srcFootRY <= w.srcFootLY;
      const dFootZ = useR ? w.srcFootRZ - prev.srcFootRZ : w.srcFootLZ - prev.srcFootLZ;
      // Ignore loop-wrap discontinuities
      const stepForward = Math.abs(dFootZ) < 0.25 ? Math.max(0, -dFootZ) * rest.legScale : 0;
      const walkWeight = 1 - blend * blend * (3 - 2 * blend);
      rootZ += stepForward * walkWeight;
    }

    const pose = blendPose(w, id, blend);
    maxKneeDeg = Math.max(maxKneeDeg, (pose.kneeR * 180) / Math.PI, (pose.kneeL * 180) / Math.PI);
    maxArmDeg = Math.max(
      maxArmDeg,
      (Math.abs(pose.armR[0]) * 180) / Math.PI,
      (Math.abs(pose.armL[0]) * 180) / Math.PI,
    );

    frames.push({
      frame: f,
      time: round4(t),
      phase: blend === 0 ? 'WALK_LOOP' : blend < 1 ? 'STOP_BLEND' : 'IDLE_LOOP',
      rootZ: round4(rootZ),
      ...pose,
    });
  }

  const tsContent = `/**
 * AUTO-GENERATED from Quaternius Universal Animation Library (CC0 1.0)
 * Source file: assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf
 * Source clips: Walk_Loop (1.333s) -> Idle_Loop (2.500s)
 * Generated by: scripts/retarget-quaternius-kairyu.mjs
 *
 * Do NOT hand-edit; re-run the retarget script to regenerate.
 */
import type {MinecraftCharacterPose} from '../characterV1';

export type RetargetedFrame = {
  readonly frame: number;
  readonly time: number;
  readonly phase: 'WALK_LOOP' | 'STOP_BLEND' | 'IDLE_LOOP';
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

export const QUATERNIUS_PROVENANCE = {
  pack: 'Quaternius Universal Animation Library (Standard Free Edition)',
  url: 'https://quaternius.com/packs/universalanimationlibrary.html',
  license: 'CC0 1.0 Universal (Public Domain)',
  sourceFile: 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf',
  clipsUsed: ['Walk_Loop', 'Idle_Loop'] as const,
  fps: 30,
  totalFrames: ${TOTAL_FRAMES},
  sourceLegLengthM: ${round4(srcLegLen)},
  kairyuLegLengthM: ${round4(KAIRYU_LEG_LEN)},
  legScaleRatio: ${round4(rest.legScale)},
} as const;

export const KAIRYU_QUATERNIUS_FRAMES: readonly RetargetedFrame[] = ${JSON.stringify(frames, null, 2)};

export function getKairyuRetargetedPose(
  frameIndex: number,
  offsetX = 0,
  offsetZ = 0,
): {pose: MinecraftCharacterPose; meta: RetargetedFrame} {
  const idx = Math.max(0, Math.min(KAIRYU_QUATERNIUS_FRAMES.length - 1, Math.round(frameIndex)));
  const f = KAIRYU_QUATERNIUS_FRAMES[idx];
  return {
    meta: f,
    pose: {
      root: [offsetX, 0, f.rootZ + offsetZ],
      yaw: 0,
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

  fs.writeFileSync(OUT_TS, tsContent, 'utf8');

  console.log(
    JSON.stringify(
      {
        outFile: OUT_TS,
        framesGenerated: frames.length,
        sourceLegLenM: round4(srcLegLen),
        kairyuLegLenM: round4(KAIRYU_LEG_LEN),
        legScaleRatio: round4(rest.legScale),
        startRootZ: frames[0].rootZ,
        endRootZ: frames[frames.length - 1].rootZ,
        totalDistanceM: round4(frames[frames.length - 1].rootZ - frames[0].rootZ),
        maxKneeDeg: round4(maxKneeDeg),
        maxArmDeg: round4(maxArmDeg),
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
