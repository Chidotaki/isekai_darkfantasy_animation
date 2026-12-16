/**
 * Phase 10: Phainon (Khaslana) `Foundation: Stardeath Verdict` 1:1 Reference Retargeter
 * Reference: https://www.youtube.com/watch?v=kx3_c64i4PQ (1:51.35 - 1:58.13, 1x speed = 6.78s -> 204 frames @ 30 FPS)
 *
 * Uses Quaternius Universal Animation Library (CC0 1.0) Idle_Loop breathing micro-motion
 * blended into 7 reference-matched keyframe beats.
 * Coordinate convention: +Z faces enemies at z = 9.0m; -X is Khaslana's right (golden wing/gauntlet);
 * +X is Khaslana's left (dark midnight-indigo wing/arm).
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/phainonStardeathData.ts');

const FPS = 30;
const TOTAL_FRAMES = 204; // 6.80s matching verified 6.78s 1x reference clip

const ENEMY_BASES = [
  [-2.2, 0, 9.0],
  [0.0, 0, 9.0],
  [2.2, 0, 9.0],
];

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

const KEYFRAMES = [
  // Shot 1 (0..38): Hover target lock & left hand flare
  {
    frame: 0,
    root: [0, 1.48, 0],
    yaw: 0.08,
    pelvisOffsetY: 0,
    torso: [0.06, -0.14, 0],
    head: [0.10, 0.14, 0],
    armR: [0.18, 0.0, -0.26],
    armL: [-1.30, 0.12, 0.24],
    thighR: [-0.34, 0, -0.05],
    thighL: [-0.10, 0, 0.05],
    kneeR: 0.62,
    kneeL: 0.24,
    wingSpread: 0.68,
    handGlow: 0.42,
    haloIntensity: 0.85,
  },
  {
    frame: 18,
    root: [0, 1.54, 0],
    yaw: 0.12,
    pelvisOffsetY: 0.01,
    torso: [0.02, -0.08, -0.02],
    head: [0.08, 0.10, 0],
    armR: [0.12, 0.0, -0.30],
    armL: [-1.42, 0.08, 0.22],
    thighR: [-0.36, 0, -0.05],
    thighL: [-0.12, 0, 0.05],
    kneeR: 0.64,
    kneeL: 0.25,
    wingSpread: 0.72,
    handGlow: 0.68,
    haloIntensity: 0.90,
  },
  {
    frame: 26,
    root: [0, 1.62, 0],
    yaw: 0.18,
    pelvisOffsetY: 0.015,
    torso: [-0.08, 0.06, -0.04],
    head: [-0.04, 0.02, 0],
    armR: [-0.08, 0.05, -0.34],
    armL: [-1.92, -0.12, 0.24],
    thighR: [-0.40, 0, -0.06],
    thighL: [-0.14, 0, 0.06],
    kneeR: 0.68,
    kneeL: 0.26,
    wingSpread: 0.78,
    handGlow: 0.96,
    haloIntensity: 0.98,
  },
  // Shot 2 (39..58): Over-the-gauntlet tight close-up
  {
    frame: 39,
    root: [0, 1.66, 0],
    yaw: 0.44,
    pelvisOffsetY: 0.01,
    torso: [0.04, 0.26, -0.06],
    head: [-0.05, -0.34, 0.04],
    armR: [-1.44, 0.34, 0.42],
    armL: [-0.58, -0.18, 0.68],
    thighR: [-0.28, 0, -0.06],
    thighL: [-0.10, 0, 0.06],
    kneeR: 0.50,
    kneeL: 0.22,
    wingSpread: 0.82,
    handGlow: 0.84,
    haloIntensity: 0.95,
  },
  {
    frame: 56,
    root: [0, 1.70, 0],
    yaw: 0.32,
    pelvisOffsetY: 0.012,
    torso: [-0.04, 0.14, -0.04],
    head: [-0.06, -0.18, 0.02],
    armR: [-1.58, 0.40, 0.46],
    armL: [-0.46, -0.14, 0.86],
    thighR: [-0.26, 0, -0.05],
    thighL: [-0.10, 0, 0.05],
    kneeR: 0.46,
    kneeL: 0.20,
    wingSpread: 0.88,
    handGlow: 0.90,
    haloIntensity: 1.0,
  },
  // Shot 3 (59..74): Front-facing sun-halo arms thrown wide open
  {
    frame: 60,
    root: [0, 1.74, 0],
    yaw: 0.04,
    pelvisOffsetY: 0.01,
    torso: [-0.12, 0.0, 0],
    head: [-0.08, 0.02, 0],
    armR: [-0.42, 0.14, -1.24],
    armL: [-0.42, -0.14, 1.24],
    thighR: [-0.22, 0, -0.06],
    thighL: [-0.08, 0, 0.06],
    kneeR: 0.38,
    kneeL: 0.18,
    wingSpread: 1.0,
    handGlow: 0.98,
    haloIntensity: 1.08,
  },
  {
    frame: 74,
    root: [0, 1.82, 0],
    yaw: 0.02,
    pelvisOffsetY: 0.015,
    torso: [-0.16, 0.0, 0],
    head: [-0.14, 0.0, 0],
    armR: [-0.52, 0.16, -1.36],
    armL: [-0.52, -0.16, 1.36],
    thighR: [-0.20, 0, -0.06],
    thighL: [-0.08, 0, 0.06],
    kneeR: 0.35,
    kneeL: 0.16,
    wingSpread: 1.0,
    handGlow: 1.0,
    haloIntensity: 1.15,
  },
  // Shot 4 (75..112): Hovering under tearing celestial vortex
  {
    frame: 78,
    root: [0, 1.86, 0],
    yaw: 0.0,
    pelvisOffsetY: 0.01,
    torso: [-0.18, 0, 0],
    head: [-0.36, 0, 0],
    armR: [-1.85, 0.12, -0.92],
    armL: [-1.85, -0.12, 0.92],
    thighR: [-0.22, 0, -0.05],
    thighL: [-0.10, 0, 0.05],
    kneeR: 0.38,
    kneeL: 0.20,
    wingSpread: 0.95,
    handGlow: 1.0,
    haloIntensity: 1.2,
  },
  {
    frame: 112,
    root: [0, 2.18, 0],
    yaw: 0.0,
    pelvisOffsetY: 0.015,
    torso: [-0.14, 0, 0],
    head: [-0.32, 0, 0],
    armR: [-1.62, 0.10, -0.86],
    armL: [-1.62, -0.10, 0.86],
    thighR: [-0.26, 0, -0.05],
    thighL: [-0.10, 0, 0.05],
    kneeR: 0.42,
    kneeL: 0.20,
    wingSpread: 0.92,
    handGlow: 0.95,
    haloIntensity: 1.12,
  },
  // Shot 5 & Shot 6 (113..166): Regal command poise watching meteor barrage & plunge
  {
    frame: 120,
    root: [0, 2.24, 0],
    yaw: 0.02,
    pelvisOffsetY: 0.01,
    torso: [-0.06, 0, 0],
    head: [0.10, 0, 0],
    armR: [-0.54, 0, -0.56],
    armL: [-0.88, 0, 0.50],
    thighR: [-0.28, 0, -0.05],
    thighL: [-0.10, 0, 0.05],
    kneeR: 0.46,
    kneeL: 0.22,
    wingSpread: 0.82,
    handGlow: 0.75,
    haloIntensity: 1.0,
  },
  {
    frame: 156,
    root: [0, 2.30, 0],
    yaw: 0.02,
    pelvisOffsetY: 0.0,
    torso: [-0.14, 0, 0],
    head: [0.06, 0, 0],
    armR: [-0.46, 0, -0.68],
    armL: [-0.72, 0, 0.64],
    thighR: [-0.30, 0, -0.06],
    thighL: [-0.12, 0, 0.06],
    kneeR: 0.50,
    kneeL: 0.24,
    wingSpread: 0.92,
    handGlow: 0.85,
    haloIntensity: 1.05,
  },
  // Shot 7 (167..203): Shockwave aftermath & calm recovery hover
  {
    frame: 170,
    root: [0, 2.16, -0.15],
    yaw: 0.03,
    pelvisOffsetY: -0.01,
    torso: [-0.10, 0, 0],
    head: [0.08, 0, 0],
    armR: [-0.32, 0, -0.52],
    armL: [-0.44, 0, 0.46],
    thighR: [-0.24, 0, -0.05],
    thighL: [-0.08, 0, 0.05],
    kneeR: 0.40,
    kneeL: 0.20,
    wingSpread: 0.74,
    handGlow: 0.55,
    haloIntensity: 0.92,
  },
  {
    frame: 203,
    root: [0, 1.98, -0.20],
    yaw: 0.04,
    pelvisOffsetY: 0.0,
    torso: [0.02, 0, 0],
    head: [0.06, 0, 0],
    armR: [-0.22, 0, -0.34],
    armL: [-0.30, 0, 0.34],
    thighR: [-0.22, 0, -0.05],
    thighL: [-0.08, 0, 0.05],
    kneeR: 0.38,
    kneeL: 0.18,
    wingSpread: 0.62,
    handGlow: 0.40,
    haloIntensity: 0.84,
  },
];

function evalKeyframe(frame) {
  if (frame <= KEYFRAMES[0].frame) return KEYFRAMES[0];
  const last = KEYFRAMES[KEYFRAMES.length - 1];
  if (frame >= last.frame) return last;
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const a = KEYFRAMES[i];
    const b = KEYFRAMES[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(1, b.frame - a.frame);
      const t = smoothstep((frame - a.frame) / span);
      return {
        frame,
        root: lerp3(a.root, b.root, t),
        yaw: lerp(a.yaw, b.yaw, t),
        pelvisOffsetY: lerp(a.pelvisOffsetY, b.pelvisOffsetY, t),
        torso: lerp3(a.torso, b.torso, t),
        head: lerp3(a.head, b.head, t),
        armR: lerp3(a.armR, b.armR, t),
        armL: lerp3(a.armL, b.armL, t),
        thighR: lerp3(a.thighR, b.thighR, t),
        thighL: lerp3(a.thighL, b.thighL, t),
        kneeR: lerp(a.kneeR, b.kneeR, t),
        kneeL: lerp(a.kneeL, b.kneeL, t),
        wingSpread: lerp(a.wingSpread, b.wingSpread, t),
        handGlow: lerp(a.handGlow, b.handGlow, t),
        haloIntensity: lerp(a.haloIntensity, b.haloIntensity, t),
      };
    }
  }
  return last;
}

function evalEnemyPose(idx, frame) {
  const base = ENEMY_BASES[idx];
  const hitBeats = [115, 123, 130, 137, 144];
  let stagger = 0;
  for (let i = 0; i < hitBeats.length; i++) {
    const dt = frame - (hitBeats[i] + idx * 2);
    if (dt >= 0 && dt < 9) {
      stagger = Math.max(stagger, Math.sin((dt / 9) * Math.PI));
    }
  }
  const colossal = frame >= 156 ? smoothstep(Math.min(1, (frame - 156) / 14)) : 0;
  const recovery = frame >= 178 ? smoothstep(Math.min(1, (frame - 178) / 22)) : 0;

  const spreadX = (idx - 1) * 0.72 * colossal;
  const pushZ = stagger * 0.24 + colossal * 1.45;
  const dropY = colossal * (0.04 * (1 - recovery));
  const yawOffset = (idx - 1) * 0.14 + stagger * 0.16 * (idx === 1 ? 1 : -1) + colossal * (idx - 1) * 0.25;

  return {
    root: [round4(base[0] + spreadX), round4(dropY), round4(base[2] + pushZ)],
    yaw: round4(Math.PI + yawOffset),
    sitBlend: 0,
    pelvisOffsetY: round4(-0.08 * colossal - 0.04 * stagger),
    pelvisOffsetX: 0,
    pelvisYaw: 0,
    torso: [
      round4(-0.05 - 0.28 * stagger - 0.42 * colossal * (1 - 0.4 * recovery)),
      round4(stagger * 0.14),
      0,
    ],
    head: [round4(0.06 - 0.22 * stagger - 0.24 * colossal), 0, 0],
    armR: [round4(-0.48 - 0.95 * stagger - 0.65 * colossal), 0, round4(-0.18 - 0.45 * colossal)],
    armL: [round4(-0.36 - 0.85 * stagger - 0.55 * colossal), 0, round4(0.18 + 0.45 * colossal)],
    thighR: [round4(-0.08 - 0.34 * colossal), 0, -0.05],
    thighL: [round4(0.08 - 0.26 * colossal), 0, 0.05],
    kneeR: round4(0.12 + 0.62 * colossal),
    kneeL: round4(0.08 + 0.48 * colossal),
  };
}

async function main() {
  const gltf = await loadQuaterniusGltf();
  const root = gltf.scene;
  const idleClip = gltf.animations.find((a) => a.name === 'Idle_Loop');
  if (!idleClip) throw new Error('Missing Idle_Loop in Quaternius glTF');

  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(idleClip);
  action.play();

  const find = (n) => {
    const b = root.getObjectByName(n) || root.getObjectByName(n.replace(/\./g, ''));
    if (!b) throw new Error(`Missing bone: ${n}`);
    return b;
  };
  const spineBone = find('DEF-spine.003');
  const headBone = find('DEF-head');

  const sampleEuler = (bone, tSec) => {
    mixer.setTime(tSec);
    root.updateMatrixWorld(true);
    const e = new THREE.Euler().setFromQuaternion(bone.quaternion, 'XYZ');
    return [e.x, e.y, e.z];
  };

  const idleBaseSpine = sampleEuler(spineBone, 0);
  const idleBaseHead = sampleEuler(headBone, 0);

  const casterFrames = [];
  const enemyFrames = [];

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const tSec = f / FPS;
    const idleTime = (tSec * 1.1) % idleClip.duration;
    const sp = sampleEuler(spineBone, idleTime);
    const hd = sampleEuler(headBone, idleTime);
    const breathTorsoX = (sp[0] - idleBaseSpine[0]) * 0.45;
    const breathHeadX = (hd[0] - idleBaseHead[0]) * 0.35;

    const k = evalKeyframe(f);
    const hoverBobY = Math.sin(tSec * 2.4) * 0.032;
    const impactShakeY =
      f >= 156 && f < 168 ? Math.sin((f - 156) * 2.3) * Math.exp(-(f - 156) * 0.22) * 0.06 : 0;

    casterFrames.push({
      frame: f,
      time: round4(tSec),
      root: [round4(k.root[0]), round4(k.root[1] + hoverBobY + impactShakeY), round4(k.root[2])],
      yaw: round4(k.yaw),
      sitBlend: 0,
      pelvisOffsetY: round4(k.pelvisOffsetY),
      pelvisOffsetX: 0,
      pelvisYaw: 0,
      torso: [round4(k.torso[0] + breathTorsoX), round4(k.torso[1]), round4(k.torso[2])],
      head: [round4(k.head[0] + breathHeadX), round4(k.head[1]), round4(k.head[2])],
      armR: k.armR.map(round4),
      armL: k.armL.map(round4),
      thighR: k.thighR.map(round4),
      thighL: k.thighL.map(round4),
      kneeR: round4(k.kneeR),
      kneeL: round4(k.kneeL),
      wingSpread: round3(k.wingSpread),
      handGlow: round3(k.handGlow),
      haloIntensity: round3(k.haloIntensity),
      swordHoverY: round4(Math.sin(tSec * 2.6 + 0.8) * 0.045),
      haloSpin: round4(tSec * 0.35),
    });

    enemyFrames.push([0, 1, 2].map((idx) => evalEnemyPose(idx, f)));
  }

  const tsContent = `/**
 * AUTO-GENERATED Phase 10: Phainon (Khaslana) Foundation: Stardeath Verdict Motion Data
 * Reference: https://www.youtube.com/watch?v=kx3_c64i4PQ (1:51.35 - 1:58.13, 1x speed = 6.78s -> 204f @ 30 FPS)
 * Generator: scripts/retarget-phainon-stardeath.mjs
 */
import type {MinecraftCharacterPose, Vec3} from '../characterV1';

export type KhaslanaMotionFrame = {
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
  readonly wingSpread: number;
  readonly handGlow: number;
  readonly haloIntensity: number;
  readonly swordHoverY: number;
  readonly haloSpin: number;
};

export const PHAINON_STARDEATH_METRICS = {
  fps: ${FPS},
  totalFrames: ${TOTAL_FRAMES},
  durationSec: 6.8,
  referenceUrl: 'https://www.youtube.com/watch?v=kx3_c64i4PQ',
  referenceStartSec: 111.35,
  referenceEndSec: 118.13,
  referenceDurationSec: 6.78,
  groundZero: [0, 0, 9.0] as const,
} as const;

export const KHASLANA_MOTION_FRAMES: readonly KhaslanaMotionFrame[] = ${JSON.stringify(casterFrames)};

export const STARDEATH_ENEMY_FRAMES: readonly (readonly MinecraftCharacterPose[])[] = ${JSON.stringify(enemyFrames)};

export function getKhaslanaMotionFrame(frameIndex: number): KhaslanaMotionFrame {
  const idx = Math.max(0, Math.min(KHASLANA_MOTION_FRAMES.length - 1, Math.round(frameIndex)));
  return KHASLANA_MOTION_FRAMES[idx];
}

export function getKhaslanaPose(frameIndex: number): MinecraftCharacterPose {
  const f = getKhaslanaMotionFrame(frameIndex);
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

export function getStardeathEnemyPoses(frameIndex: number): readonly MinecraftCharacterPose[] {
  const idx = Math.max(0, Math.min(STARDEATH_ENEMY_FRAMES.length - 1, Math.round(frameIndex)));
  return STARDEATH_ENEMY_FRAMES[idx];
}
`;

  fs.writeFileSync(OUT_TS, tsContent, 'utf8');
  console.log(
    JSON.stringify({
      outFile: OUT_TS,
      totalFrames: TOTAL_FRAMES,
      fps: FPS,
      minRootY: Math.min(...casterFrames.map((c) => c.root[1])),
      maxRootY: Math.max(...casterFrames.map((c) => c.root[1])),
    }),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
