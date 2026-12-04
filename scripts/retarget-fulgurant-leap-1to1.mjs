/**
 * Phase 9: Dan Heng IL `Fulgurant Leap` 1:1 Minecraft Recreation Retargeter (180 frames @ 30 FPS = 6.00s)
 * Reference: https://www.youtube.com/watch?v=N3MLz93jrB4 (1:42.8 - 1:48.8, 1x speed)
 *
 * Shot-by-Shot Choreographic Structure:
 *   - Shot 1 (0.00 - 0.90s, f=0..26)  : Activation Close-Up — hands cup inward around floating black/gold eclipse orb
 *   - Shot 2 (0.90 - 1.50s, f=27..44) : Initial Cast & Water Burst — sweeping forward arm release toward target
 *   - Shot 3 (1.50 - 2.35s, f=45..70) : Dragon Dive Directing — profile poise on left, left arm extended directing dragon dive
 *   - Shot 4 (2.35 - 2.90s, f=71..86) : Symmetrical Front Hand Seal — vertical left palm seal beside face
 *   - Shot 5 (2.90 - 3.55s, f=87..106): Airborne Leap & Giant Water Lotus — leaps high (rootY -> +1.05m), bent knees, arm lifted
 *   - Shot 6 (3.55 - 4.75s, f=107..142): Iconic One-Legged Levitating Poise — right knee raised high, left leg extended, vertical seal
 *   - Shot 7 (4.75 - 6.00s, f=143..179): Shatter Explosion & Smooth Touch-Down — returns cleanly to balanced idle with orb
 *
 * Base organic idle breathing sampled from Quaternius Universal Animation Library (CC0 1.0) Idle_Loop.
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/fulgurantLeap1to1Data.ts');

const MC_PX = 0.052;
const CASTER_SCALE = 1.0;
const TARGET_ROOT = [2.95, 0, 0.0];

const FPS = 30;
const TOTAL_FRAMES = 180; // Exact 6.00 seconds matching 1:42.8 - 1:48.8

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

/** Exact FK matching MinecraftSkinCharacter.tsx for Left (+1) or Right (-1) palm world position. */
function computePalmWorldPos(framePose, rootPos, yaw, charScale, side) {
  const pelvisY = 12.0 * MC_PX + framePose.pelvisOffsetY;
  const torsoQ = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      framePose.torso[0],
      framePose.torso[1] + framePose.pelvisYaw * 0.35,
      framePose.torso[2],
      'XYZ',
    ),
  );
  const armEuler = side > 0 ? framePose.armL : framePose.armR;
  const armQ = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(armEuler[0], armEuler[1], armEuler[2], 'XYZ'),
  );
  const rootQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

  const palmLocal = new THREE.Vector3(0, -10.8 * MC_PX, 2.4 * MC_PX);
  const shoulder = new THREE.Vector3(side * 6 * MC_PX, 10 * MC_PX, 0);
  const inTorso = palmLocal.applyQuaternion(armQ).add(shoulder);
  const inChar = inTorso.applyQuaternion(torsoQ).add(new THREE.Vector3(framePose.pelvisOffsetX, pelvisY, 0));
  return inChar
    .multiplyScalar(charScale)
    .applyQuaternion(rootQ)
    .add(new THREE.Vector3(rootPos[0], rootPos[1], rootPos[2]));
}

function sampleIdleBase(mixer, root, clip, bones, rest, clipTime) {
  mixer.stopAllAction();
  const act = mixer.clipAction(clip);
  act.play();
  mixer.setTime(clamp(clipTime, 0, Math.max(0, clip.duration - 1e-4)));
  root.updateMatrixWorld(true);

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

  act.stop();
  return {
    pelvisYaw: clamp(eHips.y * 0.4, -0.1, 0.1),
    torso: [
      clamp(eTorso.x * 0.3, -0.06, 0.06),
      clamp(eTorso.y * 0.4, -0.1, 0.1),
      clamp(eTorso.z * 0.2, -0.05, 0.05),
    ],
    head: [
      clamp(eHead.x * 0.25, -0.05, 0.05),
      clamp(eHead.y * 0.3, -0.08, 0.08),
      clamp(eHead.z * 0.18, -0.04, 0.04),
    ],
  };
}

function evalKeyTrack(keys, t) {
  if (t <= keys[0].t) return keys[0];
  if (t >= keys[keys.length - 1].t) return keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const raw = (t - a.t) / Math.max(1e-5, b.t - a.t);
      const ease =
        b.ease === 'snap'
          ? Math.pow(smoothstep(raw), 0.7)
          : b.ease === 'leap'
            ? Math.sin(clamp(raw, 0, 1) * Math.PI * 0.5)
            : smoothstep(raw);
      return {
        rootX: lerp(a.rootX, b.rootX, ease),
        rootY: lerp(a.rootY, b.rootY, ease),
        rootZ: lerp(a.rootZ, b.rootZ, ease),
        yaw: lerp(a.yaw, b.yaw, ease),
        pelvisYaw: lerp(a.pelvisYaw, b.pelvisYaw, ease),
        pelvisOffsetX: lerp(a.pelvisOffsetX, b.pelvisOffsetX, ease),
        torso: lerp3(a.torso, b.torso, ease),
        head: lerp3(a.head, b.head, ease),
        armR: lerp3(a.armR, b.armR, ease),
        armL: lerp3(a.armL, b.armL, ease),
        thighR: lerp(a.thighR, b.thighR, ease),
        kneeR: lerp(a.kneeR, b.kneeR, ease),
        thighL: lerp(a.thighL, b.thighL, ease),
        kneeL: lerp(a.kneeL, b.kneeL, ease),
      };
    }
  }
  return keys[keys.length - 1];
}

// 1:1 Key-Pose Sequence matching Dan Heng IL Fulgurant Leap (1:42.8 - 1:48.8)
// Note: yaw = Math.PI/2 faces +X (toward target at [+2.95, 0, 0]); yaw = 0 faces +Z (camera).
const PI = Math.PI;
const FULGURANT_KEYS = [
  // === SHOT 1 (0.00 - 0.90s): Activation Close-Up — Hands Cupping Floating Black/Gold Orb ===
  // 0.00s: Facing 3/4 toward camera/target, right palm cupped cleanly below shoulder level so face is 100% clear
  {t: 0.00, rootX: -2.45, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.34, pelvisYaw: -0.10, pelvisOffsetX: 0.00, torso: [0.04, -0.08, -0.04], head: [0.04, 0.22, -0.04], armR: [-0.88, 0.14, 0.22], armL: [-0.42, 0, 0.18], thighR: 0.06, kneeR: 0.08, thighL: -0.06, kneeL: 0.08},
  // 0.55s: Hands draw smoothly inward at chest height around the golden-rimmed orb
  {t: 0.55, rootX: -2.45, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.38, pelvisYaw: 0.08, pelvisOffsetX: -0.015, torso: [-0.04, 0.14, 0.02], head: [0.02, 0.08, -0.03], armR: [-1.12, 0.18, 0.32], armL: [-1.06, -0.16, -0.28], thighR: 0.10, kneeR: 0.16, thighL: -0.10, kneeL: 0.14},
  // 0.88s: Release anticipation coil
  {t: 0.88, rootX: -2.45, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.46, pelvisYaw: -0.22, pelvisOffsetX: -0.025, torso: [-0.06, -0.32, -0.05], head: [0.00, 0.30, 0.00], armR: [-0.75, 0, -0.45], armL: [-1.15, 0, 0.28], thighR: 0.16, kneeR: 0.22, thighL: -0.14, kneeL: 0.14},

  // === SHOT 2 (0.90 - 1.50s): Initial Cast & Water Burst ===
  // 1.15s: Crisp sweeping forward cast toward target (+X)
  {t: 1.15, rootX: -2.35, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.50, pelvisYaw: 0.24, pelvisOffsetX: 0.030, torso: [0.12, 0.34, 0.05], head: [-0.03, -0.32, 0.00], armR: [-1.85, 0, 0.20], armL: [0.42, 0, 0.28], thighR: -0.18, kneeR: 0.16, thighL: 0.22, kneeL: 0.20, ease: 'snap'},

  // === SHOT 3 (1.50 - 2.35s): Dragon Pool Dive — Profile Poise Directing the Dragon ===
  // 1.55s: Settles into calm profile command pose on left, left arm extended gracefully forward directing dragon
  {t: 1.55, rootX: -2.38, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.46, pelvisYaw: 0.14, pelvisOffsetX: 0.015, torso: [0.04, 0.18, 0.02], head: [0.00, -0.18, 0.00], armR: [0.22, 0, -0.24], armL: [-1.52, 0, 0.10], thighR: -0.10, kneeR: 0.12, thighL: 0.12, kneeL: 0.10},
  // 2.25s: Slight upward lift of directing palm as dragon coils up out of the pool
  {t: 2.25, rootX: -2.38, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.44, pelvisYaw: 0.10, pelvisOffsetX: 0.010, torso: [-0.02, 0.12, 0.00], head: [-0.02, -0.10, 0.00], armR: [0.28, 0, -0.26], armL: [-1.74, 0, 0.14], thighR: -0.08, kneeR: 0.10, thighL: 0.10, kneeL: 0.10},

  // === SHOT 4 (2.35 - 2.90s): Symmetrical Front Hand-Seal Close-Up ===
  // 2.38s: Snaps cleanly into composed front-facing hand seal beside face (armL offset outward +Z so both eyes stay clear!)
  {t: 2.38, rootX: -2.38, rootY: 0.00, rootZ: 0.00, yaw: 0.06, pelvisYaw: 0.00, pelvisOffsetX: 0.00, torso: [0.00, 0.04, 0.00], head: [0.00, -0.04, 0.00], armR: [0.16, 0, -0.18], armL: [-2.10, -0.06, 0.22], thighR: 0.04, kneeR: 0.04, thighL: -0.04, kneeL: 0.04},
  // 2.86s: Holds focused vertical seal amidst swirling petals
  {t: 2.86, rootX: -2.38, rootY: 0.00, rootZ: 0.00, yaw: 0.08, pelvisYaw: -0.02, pelvisOffsetX: 0.00, torso: [-0.03, 0.06, 0.00], head: [-0.02, -0.04, 0.00], armR: [0.20, 0, -0.20], armL: [-2.18, -0.06, 0.24], thighR: 0.12, kneeR: 0.24, thighL: -0.08, kneeL: 0.22},

  // === SHOT 5 (2.90 - 3.55s): Camera Whip -> High Leap & Giant Water Lotus Eruption ===
  // 3.16s: Explosive upward & slightly backward airborne leap (rootY rises to +0.98m!)
  {t: 3.16, rootX: -2.62, rootY: 0.98, rootZ: 0.00, yaw: PI * 0.42, pelvisYaw: -0.16, pelvisOffsetX: 0.00, torso: [-0.14, -0.20, -0.04], head: [0.08, 0.22, 0.00], armR: [0.58, 0, -0.42], armL: [-2.38, 0, 0.22], thighR: -0.92, kneeR: 1.25, thighL: -0.24, kneeL: 0.45, ease: 'leap'},
  // 3.52s: Peak graceful descent hover as giant lotus blooms
  {t: 3.52, rootX: -2.55, rootY: 0.62, rootZ: 0.00, yaw: PI * 0.40, pelvisYaw: -0.12, pelvisOffsetX: 0.00, torso: [-0.08, -0.14, -0.02], head: [0.06, 0.18, 0.00], armR: [0.46, 0, -0.36], armL: [-2.22, 0, 0.12], thighR: -0.88, kneeR: 1.20, thighL: 0.10, kneeL: 0.12},

  // === SHOT 6 (3.55 - 4.75s): Iconic One-Legged Poise + Towering Water-Dragon Vortex & Golden Rings ===
  // 3.72s - 4.70s: Signature Dan Heng IL one-legged floating poise (right knee raised high, left leg extended, vertical seal!)
  {t: 3.72, rootX: -2.50, rootY: 0.28, rootZ: 0.00, yaw: PI * 0.36, pelvisYaw: -0.10, pelvisOffsetX: 0.00, torso: [-0.04, -0.12, 0.02], head: [0.02, 0.22, 0.00], armR: [0.42, 0, -0.38], armL: [-2.18, -0.10, -0.16], thighR: -0.94, kneeR: 1.28, thighL: 0.14, kneeL: 0.06},
  {t: 4.70, rootX: -2.48, rootY: 0.22, rootZ: 0.00, yaw: PI * 0.38, pelvisYaw: -0.08, pelvisOffsetX: 0.00, torso: [-0.03, -0.10, 0.02], head: [0.02, 0.18, 0.00], armR: [0.38, 0, -0.34], armL: [-2.12, -0.08, -0.14], thighR: -0.86, kneeR: 1.18, thighL: 0.12, kneeL: 0.06},

  // === SHOT 7 (4.75 - 6.00s): Shatter Explosion, Graceful Touch-Down & Neutral Orb Recovery ===
  // 5.15s: Touch-down onto stone platform (rootY = 0.00m, soft landing knee absorb)
  {t: 5.15, rootX: -2.45, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.44, pelvisYaw: -0.06, pelvisOffsetX: 0.00, torso: [0.05, -0.06, 0.00], head: [0.02, 0.10, 0.00], armR: [-0.28, 0, -0.18], armL: [-1.10, 0, 0.16], thighR: 0.12, kneeR: 0.18, thighL: -0.10, kneeL: 0.16},
  // 5.65s - 6.00s: Settled composed idle holding floating black-and-gold orb beside right hand
  {t: 5.65, rootX: -2.45, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.42, pelvisYaw: -0.04, pelvisOffsetX: 0.00, torso: [0.02, -0.04, 0.00], head: [0.01, 0.08, 0.00], armR: [-0.48, 0, 0.08], armL: [-0.08, 0, 0.10], thighR: 0.04, kneeR: 0.04, thighL: -0.04, kneeL: 0.04},
  {t: 6.00, rootX: -2.45, rootY: 0.00, rootZ: 0.00, yaw: PI * 0.42, pelvisYaw: -0.04, pelvisOffsetX: 0.00, torso: [0.02, -0.04, 0.00], head: [0.01, 0.08, 0.00], armR: [-0.48, 0, 0.08], armL: [-0.08, 0, 0.10], thighR: 0.04, kneeR: 0.04, thighL: -0.04, kneeL: 0.04},
];

// Verified 7-hit impact schedule across the 6.00-second Fulgurant Leap sequence:
//   Hits 1-2 (Shot 2: Water bursts + golden streaks): f=30 (1.00s), f=39 (1.30s)
//   Hits 3-4 (Shot 3: Dragon pool plunge + coil waves): f=54 (1.80s), f=64 (2.13s)
//   Hit 5    (Shot 5: Giant Water Lotus eruption):     f=96 (3.20s)
//   Hit 6    (Shot 6: Towering Vortex + Golden Rings): f=122 (4.07s)
//   Hit 7    (Shot 7: Radial White/Cyan Shatter):      f=143 (4.77s)
const SEVEN_HITS = [
  {hit: 1, frame: 30, time: round4(30 / FPS), label: 'water-burst-1', weight: 0.38},
  {hit: 2, frame: 39, time: round4(39 / FPS), label: 'water-burst-2', weight: 0.42},
  {hit: 3, frame: 54, time: round4(54 / FPS), label: 'dragon-plunge', weight: 0.68},
  {hit: 4, frame: 64, time: round4(64 / FPS), label: 'dragon-coil', weight: 0.56},
  {hit: 5, frame: 96, time: round4(96 / FPS), label: 'lotus-eruption', weight: 0.86},
  {hit: 6, frame: 122, time: round4(122 / FPS), label: 'vortex-surge', weight: 0.78},
  {hit: 7, frame: 143, time: round4(143 / FPS), label: 'shatter-finisher', weight: 1.00},
];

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
  };

  const clips = new Map(gltf.animations.map((a) => [a.name, a]));
  const cIdle = clips.get('Idle_Loop');
  const mixer = new THREE.AnimationMixer(root);
  const idleAct = mixer.clipAction(cIdle);
  idleAct.play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  const rest = {
    qHipsInv: getWorldQuat(bones.hips).invert(),
    qSpineInv: getWorldQuat(bones.spine3).invert(),
    qHeadInv: getWorldQuat(bones.head).invert(),
  };
  idleAct.stop();

  const frames = [];
  let minGroundedFootYmm = Infinity;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const idleBreath = sampleIdleBase(mixer, root, cIdle, bones, rest, t % cIdle.duration);
    const k = evalKeyTrack(FULGURANT_KEYS, t);

    const isGrounded = k.rootY < 0.005;
    const breathW = isGrounded ? 0.5 : 0.18;

    const pelvisYaw = k.pelvisYaw + idleBreath.pelvisYaw * breathW;
    const torso = [
      round4(k.torso[0] + idleBreath.torso[0] * breathW),
      round4(k.torso[1] + idleBreath.torso[1] * breathW),
      round4(k.torso[2] + idleBreath.torso[2] * breathW),
    ];
    const head = [
      round4(k.head[0] + idleBreath.head[0] * breathW * 0.5),
      round4(k.head[1] + idleBreath.head[1] * breathW * 0.5),
      round4(k.head[2] + idleBreath.head[2] * breathW * 0.5),
    ];

    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(k.thighR, -0.04, k.kneeR, pelvisBase, -1, CASTER_SCALE);
    const rawL = computeMcFootLocal(k.thighL, 0.04, k.kneeL, pelvisBase, +1, CASTER_SCALE);
    const lowestY = Math.min(rawR.y, rawL.y);
    const pelvisOffsetY = isGrounded ? round4(-lowestY / CASTER_SCALE) : 0;

    if (isGrounded) {
      const pelvisY = pelvisBase + pelvisOffsetY;
      const footR = computeMcFootLocal(k.thighR, -0.04, k.kneeR, pelvisY, -1, CASTER_SCALE);
      const footL = computeMcFootLocal(k.thighL, 0.04, k.kneeL, pelvisY, +1, CASTER_SCALE);
      minGroundedFootYmm = Math.min(minGroundedFootYmm, footR.y * 1000, footL.y * 1000);
    }

    const rootPos = [round4(k.rootX), round4(k.rootY), round4(k.rootZ)];
    const finalPose = {
      frame: f,
      time: round4(t),
      root: rootPos,
      yaw: round4(k.yaw),
      sitBlend: 0,
      pelvisOffsetY,
      pelvisOffsetX: round4(k.pelvisOffsetX),
      pelvisYaw: round4(pelvisYaw),
      torso,
      head,
      armR: k.armR.map(round4),
      armL: k.armL.map(round4),
      thighR: [round4(k.thighR), 0, -0.04],
      thighL: [round4(k.thighL), 0, 0.04],
      kneeR: round4(k.kneeR),
      kneeL: round4(k.kneeL),
    };

    const pL = computePalmWorldPos(finalPose, rootPos, k.yaw, CASTER_SCALE, +1);
    const pR = computePalmWorldPos(finalPose, rootPos, k.yaw, CASTER_SCALE, -1);

    // Floating black-and-gold orb hovers cleanly near cupped hands in Shot 1 & beside right hand in Shot 7 recovery
    const orbCenter =
      t < 0.70
        ? pR.clone().lerp(pL, 0.35).add(new THREE.Vector3(0.06, 0.08, 0.10))
        : pR.clone().add(new THREE.Vector3(0.14, 0.10, 0.08));

    frames.push({
      ...finalPose,
      palmLWorldPos: [round4(pL.x), round4(pL.y), round4(pL.z)],
      palmRWorldPos: [round4(pR.x), round4(pR.y), round4(pR.z)],
      orbWorldPos: [round4(orbCenter.x), round4(orbCenter.y), round4(orbCenter.z)],
    });
  }

  const tsContent = `/**
 * AUTO-GENERATED Phase 9: Dan Heng IL Fulgurant Leap 1:1 Recreation Data (180 frames @ 30 FPS = 6.00s)
 * Reference: https://www.youtube.com/watch?v=N3MLz93jrB4 (1:42.8 - 1:48.8)
 * Generator: scripts/retarget-fulgurant-leap-1to1.mjs
 */
import type {MinecraftCharacterPose, Vec3} from '../characterV1';

export type FulgurantLeapFrame = {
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
  readonly palmLWorldPos: Vec3;
  readonly palmRWorldPos: Vec3;
  readonly orbWorldPos: Vec3;
};

export type FulgurantHitSpec = {
  readonly hit: number;
  readonly frame: number;
  readonly time: number;
  readonly label: string;
  readonly weight: number;
};

export const FULGURANT_LEAP_METRICS = {
  fps: ${FPS},
  totalFrames: ${TOTAL_FRAMES},
  durationSec: 6.0,
  targetRoot: [${TARGET_ROOT.join(', ')}] as const,
  minGroundedFootYmm: ${round3(minGroundedFootYmm)},
  totalHits: ${SEVEN_HITS.length},
  maxLeapY: ${Math.max(...frames.map((fr) => fr.root[1]))},
} as const;

export const FULGURANT_SEVEN_HITS: readonly FulgurantHitSpec[] = ${JSON.stringify(SEVEN_HITS, null, 2)};

export const FULGURANT_LEAP_FRAMES: readonly FulgurantLeapFrame[] = ${JSON.stringify(frames)};

export function getFulgurantLeapPose(frameIndex: number): MinecraftCharacterPose {
  const idx = Math.max(0, Math.min(FULGURANT_LEAP_FRAMES.length - 1, Math.round(frameIndex)));
  const f = FULGURANT_LEAP_FRAMES[idx];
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

export function getFulgurantLeapFrame(frameIndex: number): FulgurantLeapFrame {
  const idx = Math.max(0, Math.min(FULGURANT_LEAP_FRAMES.length - 1, Math.round(frameIndex)));
  return FULGURANT_LEAP_FRAMES[idx];
}
`;

  fs.writeFileSync(OUT_TS, tsContent, 'utf8');
  console.log(
    JSON.stringify(
      {
        outFile: OUT_TS,
        minGroundedFootYmm: round3(minGroundedFootYmm),
        maxLeapY: Math.max(...frames.map((fr) => fr.root[1])),
        hits: SEVEN_HITS,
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
