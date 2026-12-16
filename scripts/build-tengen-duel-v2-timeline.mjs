/**
 * Phase 16 (Combat Rework Pass 1): Organic 300-Frame Tengen vs Gyutaro Timeline Builder
 *
 * Upgrades body mechanics while reusing exact FK kinematics (`tengenDuelKinematics.ts`) and Quaternius locomotion:
 *   1. Spaced 8-beat choreography (B1, B2a/b, B3, B4a/b, B5a/b/c, B6) replacing crowded Phase 15 beats.
 *   2. Active hip lateral weight shift (`pelvisOffsetX`) & counter-twist (`pelvisYaw`).
 *   3. Per-segment non-linear easing (`hold`, `anticipation`, `burst`, `recoil`, `settle`, `smooth`).
 *   4. Overlapping action channel offsets (hips lead +1.8f, torso +0.6f, active arm 0f, off-arm lag -2.4f, head lag -1.8f).
 *   5. True whole-body hit-stop freeze frames + steel lock micro-tremor on contact holds, plus force absorption & recoil.
 *   6. Foot-planted stance locks (`0..18`, `134..144`, `288..299`) & lean-first/feet-second duck evades.
 *
 * Generates `src/threejs/animation/tengenDuelV2Data.ts` (300 frames @ 30 FPS = 10.00s).
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

if (typeof globalThis.self === 'undefined') globalThis.self = globalThis;
if (typeof globalThis.ProgressEvent === 'undefined') {
  globalThis.ProgressEvent = class ProgressEvent extends Event {};
}

const require = createRequire(import.meta.url);
const ROOT_DIR = process.cwd();
const ANIM_DIR = path.resolve(ROOT_DIR, 'src/threejs/animation');

require.extensions['.ts'] = (module, filename) => {
  const src = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(src, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
    fileName: filename,
  });
  module._compile(compiled.outputText, filename);
};

const {
  evalFighterWorldKinematics,
  closestWeaponPairDistance,
} = require(path.join(ANIM_DIR, 'tengenDuelKinematics.ts'));

const GLTF_PATH = path.join(ROOT_DIR, 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf');
const BIN_PATH = path.join(ROOT_DIR, 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.bin');
const OUT_TS = path.join(ANIM_DIR, 'tengenDuelV2Data.ts');

const FPS = 30;
const TOTAL_FRAMES = 300;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const round4 = (n) => Math.round(n * 10000) / 10000;

function easeSegment(uRaw, mode = 'smooth') {
  const u = clamp(uRaw, 0, 1);
  if (mode === 'hold') return u >= 1 ? 1 : 0;
  if (mode === 'anticipation') return Math.pow(u, 1.85);
  if (mode === 'burst') return Math.pow(u, 2.55);
  if (mode === 'recoil') return 1 - Math.pow(1 - u, 2.9);
  if (mode === 'settle') {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    // Slight natural overshoot (~1.05) damping smoothly into 1.0
    return 1 - Math.exp(-4.6 * u) * Math.cos(u * Math.PI * 1.35);
  }
  return u * u * (3 - 2 * u);
}

async function loadQuaterniusGltf() {
  const gltfJson = JSON.parse(fs.readFileSync(GLTF_PATH, 'utf8'));
  const binBuf = fs.readFileSync(BIN_PATH);
  gltfJson.buffers[0].uri = `data:application/octet-stream;base64,${binBuf.toString('base64')}`;
  return await new Promise((resolve, reject) => {
    new GLTFLoader().parse(JSON.stringify(gltfJson), '', resolve, reject);
  });
}

function buildQuaterniusSampler(gltf) {
  const root = gltf.scene;
  const find = (n) => root.getObjectByName(n) || root.getObjectByName(n.replace(/\./g, ''));
  const bones = {
    hips: find('DEF-hips'),
    spine3: find('DEF-spine.003'),
    thighR: find('DEF-thigh.R'),
    shinR: find('DEF-shin.R'),
    footR: find('DEF-foot.R'),
    thighL: find('DEF-thigh.L'),
    shinL: find('DEF-shin.L'),
    footL: find('DEF-foot.L'),
  };
  const clips = new Map(gltf.animations.map((a) => [a.name, a]));
  const cIdle = clips.get('Idle_Loop');
  const cSprint = clips.get('Sprint_Loop');
  const mixer = new THREE.AnimationMixer(root);

  const restAct = mixer.clipAction(cIdle);
  restAct.play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  const qHipsInv = bones.hips.getWorldQuaternion(new THREE.Quaternion()).invert();
  const qSpineInv = bones.spine3.getWorldQuaternion(new THREE.Quaternion()).invert();
  restAct.stop();

  const sampleClip = (clip, timeSec) => {
    mixer.stopAllAction();
    const act = mixer.clipAction(clip);
    act.play();
    mixer.setTime(((timeSec % clip.duration) + clip.duration) % clip.duration);
    root.updateMatrixWorld(true);

    const qHipsDelta = bones.hips.getWorldQuaternion(new THREE.Quaternion()).multiply(qHipsInv);
    const qSpineDelta = bones.spine3.getWorldQuaternion(new THREE.Quaternion()).multiply(qSpineInv);
    const eTorso = new THREE.Euler().setFromQuaternion(qHipsDelta.clone().invert().multiply(qSpineDelta), 'XYZ');
    const invHips = qHipsDelta.clone().invert();

    const solveLeg = (bT, bS, bF) => {
      const pT = bT.getWorldPosition(new THREE.Vector3());
      const pS = bS.getWorldPosition(new THREE.Vector3());
      const pF = bF.getWorldPosition(new THREE.Vector3());
      const vU = pS.sub(pT).normalize().applyQuaternion(invHips);
      const vL = pF.sub(bS.getWorldPosition(new THREE.Vector3())).normalize().applyQuaternion(invHips);
      const tx = clamp(-Math.atan2(vU.z, -vU.y) * 0.65, -0.78, 0.72);
      const lx = clamp(-Math.atan2(vL.z, -vL.y) * 0.65, -1.0, 1.0);
      return {thighX: tx, knee: clamp((lx - tx) * 0.8, 0.05, 0.85)};
    };
    const r = solveLeg(bones.thighR, bones.shinR, bones.footR);
    const l = solveLeg(bones.thighL, bones.shinL, bones.footL);
    act.stop();
    return {
      torsoSway: [eTorso.x * 0.28, eTorso.y * 0.35, eTorso.z * 0.22],
      strideThighR: r.thighX,
      strideKneeR: r.knee,
      strideThighL: l.thighX,
      strideKneeL: l.knee,
    };
  };

  return {
    sampleIdle: (t) => sampleClip(cIdle, t),
    sampleSprint: (t) => sampleClip(cSprint, t),
  };
}

/**
 * Contact hit-stop schedule (visual frames).
 * During `[contact, holdEnd]`, the entire body timeline pauses on `contact` while arms hold micro-tension tremor.
 */
const CONTACT_HOLDS = [
  {id: 'B1',  contact: 46,  holdEnd: 47,  kind: 'parry',       attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'parry_heavy', burst: true,  activeLeadA: 'R', activeLeadB: 'R'},
  {id: 'B2b', contact: 88,  holdEnd: 89,  kind: 'parry',       attacker: 'B', aHand: 'R', bHand: 'L', vfx: 'parry_fast',  burst: false, activeLeadA: 'R', activeLeadB: 'L'},
  {id: 'B3',  contact: 120, holdEnd: 121, kind: 'parry',       attacker: 'B', aHand: 'L', bHand: 'R', vfx: 'parry_fast',  burst: false, activeLeadA: 'L', activeLeadB: 'R'},
  {id: 'B5a', contact: 196, holdEnd: 196, kind: 'clash',       attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'spark_fast',  burst: false, activeLeadA: 'R', activeLeadB: 'R'},
  {id: 'B5b', contact: 212, holdEnd: 213, kind: 'clash',       attacker: 'A', aHand: 'L', bHand: 'L', vfx: 'parry_heavy', burst: true,  activeLeadA: 'L', activeLeadB: 'L'},
  {id: 'B5c', contact: 226, holdEnd: 227, kind: 'clash',       attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'parry_fast',  burst: false, activeLeadA: 'R', activeLeadB: 'R'},
  {id: 'B6',  contact: 262, holdEnd: 264, kind: 'final_clash', attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'final_burst', burst: true,  activeLeadA: 'R', activeLeadB: 'R'},
];

function getHitStopAtVisualFrame(f) {
  for (const h of CONTACT_HOLDS) {
    if (f >= h.contact && f <= h.holdEnd) return h;
  }
  if (f >= 160 && f <= 161) {
    return {id: 'B4a', contact: 160, holdEnd: 161, kind: 'deflect_projectile', activeLeadA: 'R', activeLeadB: 'R'};
  }
  return null;
}

/**
 * Maps visual frame `f` to motion time `t` so hit-stops genuinely freeze momentum at `contact`
 * and release cleanly on `holdEnd + 1`. Outside hit-stops, returns fractional `f` directly so
 * keyframe timing aligns 1:1 with beats.
 */
function mapVisualFrameToMotionTime(f) {
  const cf = clamp(f, 0, TOTAL_FRAMES - 1);
  const hs = getHitStopAtVisualFrame(Math.floor(cf));
  if (hs && cf >= hs.contact && cf <= hs.holdEnd + 0.999) {
    // Allow fractional peek strictly up to contact frame if fractional before holdEnd+1
    return hs.contact;
  }
  // Smooth step out of hit-stop on the 3 frames immediately following holdEnd
  for (const h of [
    ...CONTACT_HOLDS,
    {contact: 160, holdEnd: 161},
  ]) {
    if (cf > h.holdEnd && cf < h.holdEnd + 3) {
      const span = h.holdEnd + 3 - h.contact;
      const u = (cf - h.holdEnd) / 3;
      return h.contact + u * span;
    }
  }
  return cf;
}

/**
 * Authored reworked keyframes with active `px` (lateral pelvis weight shift), `pyaw` (hip twist),
 * and per-segment `ease` entering each keyframe (`'hold' | 'anticipation' | 'burst' | 'recoil' | 'settle' | 'smooth'`).
 */
const KEYS_A = [
  // Phase 1: Planted Ready Standoff (0..18 zero slide) -> Compression Coil (19..28) -> Lean-First Dash Launch (29..38)
  {f: 0,   ease: 'hold',         root: [-2.18, 0, 0.00], yaw: Math.PI / 2,        px: -0.04, py: -0.20, pyaw: -0.14, torso: [0.24, -0.28, 0.05], head: [-0.14, 0.26, 0],  armR: [0.62, -0.28, -0.46],  armL: [-1.18, 0.28, 0.36], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.78, kneeL: 0.46},
  {f: 18,  ease: 'smooth',       root: [-2.18, 0, 0.00], yaw: Math.PI / 2,        px: -0.05, py: -0.21, pyaw: -0.16, torso: [0.26, -0.30, 0.05], head: [-0.15, 0.28, 0],  armR: [0.64, -0.30, -0.48],  armL: [-1.22, 0.30, 0.38], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.78, kneeL: 0.46},
  {f: 28,  ease: 'anticipation', root: [-2.22, 0, 0.03], yaw: Math.PI / 2 - 0.10, px: -0.08, py: -0.34, pyaw: -0.28, torso: [0.48, -0.48, 0.10], head: [-0.30, 0.40, 0],  armR: [0.96, -0.36, -0.62],  armL: [0.78, 0.34, 0.64],  thighR: [-0.82, 0, -0.12], thighL: [0.62, 0, 0.12], kneeR: 1.14, kneeL: 0.76},
  {f: 37,  ease: 'burst',        root: [-1.62, 0, 0.04], yaw: Math.PI / 2,        px: 0.06,  py: -0.24, pyaw: -0.22, torso: [0.44, -0.50, 0.08], head: [-0.28, 0.42, 0],  armR: [-2.42, -0.30, -0.42], armL: [0.72, 0.36, 0.62],  thighR: [-0.62, 0, -0.10], thighL: [0.54, 0, 0.10], kneeR: 0.80, kneeL: 0.60},

  // Beat B1: High Cleaver Burst -> Contact Hit-Stop (f=46..47) -> Upward Rebound Redirect (f=54)
  {f: 46,  ease: 'burst',        root: [-0.84, 0, 0.02], yaw: Math.PI / 2 - 0.04, px: 0.07,  py: -0.20, pyaw: 0.24,  torso: [0.30, 0.48, -0.09], head: [-0.18, -0.38, 0], armR: [-0.94, 0.32, 0.14],   armL: [0.76, 0.36, 0.66],  thighR: [-0.60, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.78, kneeL: 0.48},
  {f: 54,  ease: 'recoil',       root: [-0.92, 0, 0.01], yaw: Math.PI / 2 - 0.06, px: -0.05, py: -0.18, pyaw: 0.28,  torso: [0.14, 0.56, -0.10], head: [-0.08, -0.44, 0], armR: [-1.52, 0.22, -0.18],  armL: [0.52, 0.40, 0.70],  thighR: [-0.52, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.66, kneeL: 0.44},

  // Beat B2a: Windup L-Cleaver (f=65) -> Horizontal Head-Sweep Whip through Duck (f=76) -> Whiff Overshoot (f=81)
  {f: 65,  ease: 'anticipation', root: [-0.88, 0, -0.04], yaw: Math.PI / 2,       px: -0.06, py: -0.22, pyaw: 0.26,  torso: [0.24, 0.66, -0.10], head: [-0.16, -0.52, 0], armR: [0.56, -0.28, -0.60],  armL: [-1.55, 0.96, 0.46], thighR: [-0.56, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.72, kneeL: 0.48},
  {f: 76,  ease: 'burst',        root: [-0.74, 0, -0.04], yaw: Math.PI / 2 + 0.05, px: 0.08, py: -0.16, pyaw: -0.28, torso: [0.20, -0.56, 0.10], head: [-0.12, 0.44, 0],  armR: [0.54, -0.26, -0.56],  armL: [-1.48, -0.24, -0.18], thighR: [-0.46, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.60, kneeL: 0.48},
  {f: 81,  ease: 'settle',       root: [-0.72, 0, -0.04], yaw: Math.PI / 2 + 0.08, px: 0.07, py: -0.18, pyaw: -0.32, torso: [0.22, -0.64, 0.11], head: [-0.14, 0.50, 0],  armR: [0.50, -0.24, -0.54],  armL: [-1.44, -0.58, -0.26], thighR: [-0.48, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.62, kneeL: 0.46},

  // Beat B2b: Defender absorbs B's Riposte Counter (f=88..89 hitStop) -> Heavy Push-Back Recoil (f=96)
  {f: 88,  ease: 'burst',        root: [-0.78, 0, -0.02], yaw: Math.PI / 2,        px: -0.04, py: -0.22, pyaw: 0.18,  torso: [0.24, 0.28, -0.08], head: [-0.16, -0.22, 0], armR: [-0.46, 0.24, 0.18],   armL: [-1.48, 0.36, 0.64], thighR: [-0.60, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.80, kneeL: 0.52},
  {f: 96,  ease: 'recoil',       root: [-1.02, 0, -0.05], yaw: Math.PI / 2 - 0.08, px: -0.08, py: -0.28, pyaw: 0.24,  torso: [-0.12, 0.34, -0.09], head: [0.08, -0.28, 0], armR: [-0.36, 0.18, 0.06],   armL: [-1.10, 0.32, 0.56], thighR: [-0.66, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 0.90, kneeL: 0.62},

  // Beat B3: Diagonal Flank Step & Turn Overshoot (f=110) -> Cross-Parry B3 (f=120..121) -> Separation Hop (f=134..144 planted)
  {f: 110, ease: 'smooth',       root: [-0.84, 0, 0.10],  yaw: Math.PI / 2 - 0.36, px: 0.06,  py: -0.18, pyaw: 0.22,  torso: [0.22, 0.34, -0.06], head: [-0.14, 0.12, 0],  armR: [-0.76, -0.24, -0.46], armL: [0.46, 0.34, 0.66],  thighR: [-0.52, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.68, kneeL: 0.50},
  {f: 120, ease: 'burst',        root: [-0.76, 0, 0.16],  yaw: Math.PI / 2 - 0.34, px: -0.05, py: -0.22, pyaw: -0.22, torso: [0.24, -0.26, 0.06], head: [-0.16, 0.26, 0],  armR: [0.44, -0.28, -0.54],  armL: [-1.06, -0.20, 0.08], thighR: [-0.58, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.78, kneeL: 0.52},
  {f: 127, ease: 'recoil',       root: [-1.20, 0.06, 0.08], yaw: Math.PI / 2 - 0.12, px: -0.06, py: -0.18, pyaw: -0.16, torso: [-0.10, -0.22, 0.04], head: [0.08, 0.20, 0], armR: [0.42, -0.26, -0.48],  armL: [-1.18, 0.22, 0.36], thighR: [-0.50, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.64, kneeL: 0.46},
  {f: 134, ease: 'settle',       root: [-1.62, 0, 0.00],  yaw: Math.PI / 2,        px: -0.04, py: -0.19, pyaw: -0.14, torso: [0.22, -0.24, 0.04], head: [-0.14, 0.22, 0],  armR: [0.54, -0.26, -0.44],  armL: [-1.14, 0.24, 0.40], thighR: [-0.54, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.74, kneeL: 0.46},
  {f: 144, ease: 'smooth',       root: [-1.62, 0, 0.00],  yaw: Math.PI / 2,        px: -0.04, py: -0.20, pyaw: -0.14, torso: [0.24, -0.26, 0.04], head: [-0.15, 0.24, 0],  armR: [0.56, -0.26, -0.46],  armL: [-1.14, 0.24, 0.40], thighR: [-0.54, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.74, kneeL: 0.46},

  // Beat B4a/b: Dash + Cleave Deflect P1 (f=160..161) -> Lean-First Deep Duck Under P2 (f=172) -> Spring In (f=184)
  {f: 152, ease: 'anticipation', root: [-1.42, 0, 0.05],  yaw: Math.PI / 2,        px: -0.06, py: -0.28, pyaw: -0.24, torso: [0.40, -0.36, 0.07], head: [-0.26, 0.30, 0],  armR: [-2.18, -0.24, -0.42], armL: [0.64, 0.32, 0.56],  thighR: [-0.62, 0, -0.10], thighL: [0.52, 0, 0.10], kneeR: 0.84, kneeL: 0.58},
  {f: 160, ease: 'burst',        root: [-0.94, 0, 0.04],  yaw: Math.PI / 2,        px: 0.07,  py: -0.18, pyaw: 0.24,  torso: [0.22, 0.48, -0.08], head: [-0.16, -0.38, 0], armR: [-1.10, 0.30, 0.12],   armL: [0.68, 0.34, 0.62],  thighR: [-0.56, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.72, kneeL: 0.46},
  {f: 168, ease: 'anticipation', root: [-0.82, 0, 0.00],  yaw: Math.PI / 2,        px: 0.03,  py: -0.32, pyaw: 0.10,  torso: [0.54, 0.18, 0.06],  head: [-0.34, -0.14, 0], armR: [0.64, -0.30, -0.58],  armL: [0.68, 0.30, 0.58],  thighR: [-0.74, 0, -0.12], thighL: [0.58, 0, 0.12], kneeR: 1.12, kneeL: 0.78},
  {f: 172, ease: 'burst',        root: [-0.74, 0, -0.02], yaw: Math.PI / 2,        px: -0.04, py: -0.44, pyaw: 0.12,  torso: [0.68, 0.10, 0.08],  head: [-0.40, -0.08, 0], armR: [0.80, -0.36, -0.64],  armL: [0.82, 0.36, 0.66],  thighR: [-0.94, 0, -0.12], thighL: [0.70, 0, 0.12], kneeR: 1.42, kneeL: 1.04},
  {f: 184, ease: 'settle',       root: [-0.76, 0, -0.06], yaw: Math.PI / 2,        px: -0.06, py: -0.20, pyaw: -0.22, torso: [0.26, -0.42, 0.07], head: [-0.18, 0.34, 0],  armR: [-2.26, -0.28, -0.44], armL: [0.58, 0.34, 0.58],  thighR: [-0.54, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.72, kneeL: 0.48},

  // Beat B5a/b/c: Asymmetric Musical Score Exchange (B5a f=196, B5b Overhead Chain Whip f=212, B5c f=226)
  {f: 196, ease: 'burst',        root: [-0.72, 0, -0.08], yaw: Math.PI / 2,        px: 0.06,  py: -0.19, pyaw: 0.24,  torso: [0.24, 0.48, -0.08], head: [-0.16, -0.38, 0], armR: [-0.96, 0.28, 0.10],   armL: [0.64, 0.32, 0.64],  thighR: [-0.56, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.74, kneeL: 0.46},
  {f: 204, ease: 'anticipation', root: [-0.68, 0.05, 0.14], yaw: Math.PI / 2 - 0.18, px: -0.05, py: -0.16, pyaw: 0.26, torso: [0.20, 0.66, -0.10], head: [-0.12, -0.52, 0], armR: [-2.18, -0.42, -0.58], armL: [0.76, 0.46, 0.76],  thighR: [-0.48, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.62, kneeL: 0.48},
  {f: 212, ease: 'burst',        root: [-0.72, 0, 0.20],  yaw: Math.PI / 2 - 0.12, px: 0.07,  py: -0.20, pyaw: -0.26, torso: [0.24, -0.64, 0.10], head: [-0.14, 0.50, 0],  armR: [-2.05, -0.36, -0.52], armL: [-1.08, -0.34, -0.06], thighR: [-0.58, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.76, kneeL: 0.50},
  {f: 220, ease: 'anticipation', root: [-0.72, 0, 0.06],  yaw: Math.PI / 2,        px: -0.05, py: -0.19, pyaw: -0.20, torso: [0.24, -0.44, 0.08], head: [-0.16, 0.36, 0],  armR: [-2.12, -0.24, -0.40], armL: [0.58, 0.36, 0.62],  thighR: [-0.54, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.72, kneeL: 0.46},
  {f: 226, ease: 'burst',        root: [-0.70, 0, 0.02],  yaw: Math.PI / 2,        px: 0.06,  py: -0.20, pyaw: 0.24,  torso: [0.24, 0.46, -0.08], head: [-0.16, -0.36, 0], armR: [-0.98, 0.28, 0.10],   armL: [0.60, 0.30, 0.58],  thighR: [-0.56, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.74, kneeL: 0.46},

  // Beat B6: Mutual Separation & Deep Climax Coil (239..254) -> 7f Burst Lunge -> Climax Hit-Stop (262..264) -> Recoil Skid -> Planted Recovery
  {f: 240, ease: 'recoil',       root: [-1.36, 0.05, 0.00], yaw: Math.PI / 2,      px: -0.05, py: -0.22, pyaw: -0.16, torso: [-0.08, -0.24, 0.04], head: [0.06, 0.20, 0], armR: [0.54, -0.28, -0.48],  armL: [-1.14, 0.28, 0.42], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.52},
  {f: 253, ease: 'anticipation', root: [-1.45, 0, 0.00],  yaw: Math.PI / 2 - 0.08, px: -0.09, py: -0.36, pyaw: -0.30, torso: [0.50, -0.42, 0.08], head: [-0.30, 0.34, 0],  armR: [0.96, -0.34, -0.66],  armL: [0.90, 0.34, 0.66],  thighR: [-0.84, 0, -0.12], thighL: [0.64, 0, 0.12], kneeR: 1.18, kneeL: 0.80},
  {f: 262, ease: 'burst',        root: [-0.72, 0, 0.00],  yaw: Math.PI / 2,        px: 0.08,  py: -0.24, pyaw: 0.28,  torso: [0.36, 0.54, -0.11], head: [-0.22, -0.42, 0], armR: [-1.08, 0.34, 0.14],   armL: [0.74, 0.34, 0.66],  thighR: [-0.68, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 0.90, kneeL: 0.52},
  {f: 271, ease: 'recoil',       root: [-1.72, 0.09, 0.04], yaw: Math.PI / 2 - 0.14, px: -0.07, py: -0.20, pyaw: -0.22, torso: [-0.28, -0.30, 0.08], head: [0.18, 0.24, 0], armR: [-1.24, -0.38, -0.70], armL: [-1.30, 0.38, 0.74], thighR: [-0.56, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.74, kneeL: 0.58},
  {f: 282, ease: 'settle',       root: [-2.36, 0, 0.00],  yaw: Math.PI / 2,        px: -0.05, py: -0.24, pyaw: -0.18, torso: [0.28, -0.28, 0.05], head: [-0.18, 0.24, 0],  armR: [0.60, -0.28, -0.48],  armL: [-1.26, 0.30, 0.42], thighR: [-0.62, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.86, kneeL: 0.56},
  {f: 288, ease: 'settle',       root: [-2.40, 0, 0.00],  yaw: Math.PI / 2,        px: -0.04, py: -0.20, pyaw: -0.14, torso: [0.22, -0.24, 0.04], head: [-0.14, 0.22, 0],  armR: [0.54, -0.26, -0.44],  armL: [-1.20, 0.28, 0.38], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.76, kneeL: 0.46},
  {f: 299, ease: 'hold',         root: [-2.40, 0, 0.00],  yaw: Math.PI / 2,        px: -0.04, py: -0.20, pyaw: -0.14, torso: [0.22, -0.24, 0.04], head: [-0.14, 0.22, 0],  armR: [0.54, -0.26, -0.44],  armL: [-1.20, 0.28, 0.38], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.76, kneeL: 0.46},
];

const KEYS_B = [
  // Phase 1: Planted Predatory Ready Standoff (0..18) -> Deep Coil (19..28) -> Predator Sprint Launch (29..38)
  {f: 0,   ease: 'hold',         root: [2.18, 0, 0.00], yaw: -Math.PI / 2,        px: 0.04,  py: -0.28, pyaw: 0.14,  torso: [0.38, 0.24, 0],    head: [-0.26, -0.22, 0], armR: [0.36, -0.34, -0.72],  armL: [0.32, 0.34, 0.72],  thighR: [-0.70, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 1.00, kneeL: 0.70},
  {f: 18,  ease: 'smooth',       root: [2.18, 0, 0.00], yaw: -Math.PI / 2,        px: 0.05,  py: -0.29, pyaw: 0.16,  torso: [0.40, 0.26, 0],    head: [-0.28, -0.24, 0], armR: [0.38, -0.36, -0.74],  armL: [0.34, 0.36, 0.74],  thighR: [-0.70, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 1.00, kneeL: 0.70},
  {f: 28,  ease: 'anticipation', root: [2.22, 0, -0.04], yaw: -Math.PI / 2 + 0.08, px: 0.08, py: -0.38, pyaw: 0.26,  torso: [0.48, 0.38, 0],    head: [-0.34, -0.32, 0], armR: [0.70, -0.34, -0.68],  armL: [0.66, 0.34, 0.68],  thighR: [-0.84, 0, -0.12], thighL: [0.64, 0, 0.12], kneeR: 1.20, kneeL: 0.86},
  {f: 38,  ease: 'burst',        root: [1.34, 0, 0.02], yaw: -Math.PI / 2,        px: -0.04, py: -0.26, pyaw: 0.20,  torso: [0.36, 0.32, 0],    head: [-0.24, -0.26, 0], armR: [-1.42, 0.28, 0.22],   armL: [0.28, 0.28, 0.58],  thighR: [-0.62, 0, -0.10], thighL: [0.50, 0, 0.10], kneeR: 0.84, kneeL: 0.58},

  // Beat B1: Guard Parry Contact Hit-Stop (46..47) -> Clear Weight Drop & Force Absorption Skid (f=54)
  {f: 46,  ease: 'burst',        root: [0.76, 0, 0.02], yaw: -Math.PI / 2,        px: -0.05, py: -0.22, pyaw: -0.20, torso: [0.24, -0.26, 0.06], head: [-0.16, 0.24, 0], armR: [-1.18, -0.22, -0.20], armL: [0.36, 0.26, 0.62],  thighR: [-0.60, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.80, kneeL: 0.54},
  {f: 54,  ease: 'recoil',       root: [0.92, 0, 0.00], yaw: -Math.PI / 2 - 0.06, px: 0.08, py: -0.34, pyaw: -0.28, torso: [0.42, -0.38, 0.12], head: [0.12, 0.30, 0],  armR: [-0.88, -0.30, -0.38], armL: [0.42, 0.32, 0.68],  thighR: [-0.74, 0, -0.12], thighL: [0.58, 0, 0.12], kneeR: 1.06, kneeL: 0.76},

  // Beat B2a: Lean-First Torso/Head Back-Arch Duck (69..76, torso leans FIRST before feet shift!) -> B2b Spring-Up Riposte Counter (88..89)
  {f: 71,  ease: 'anticipation', root: [0.92, 0, -0.02], yaw: -Math.PI / 2,       px: 0.04,  py: -0.38, pyaw: 0.16,  torso: [-0.46, 0.28, -0.12], head: [0.28, -0.22, 0], armR: [0.32, -0.38, -0.76],  armL: [0.40, 0.36, 0.68],  thighR: [-0.82, 0, -0.14], thighL: [0.62, 0, 0.14], kneeR: 1.24, kneeL: 0.90},
  {f: 76,  ease: 'burst',        root: [0.82, 0, -0.02], yaw: -Math.PI / 2,       px: -0.04, py: -0.46, pyaw: 0.24,  torso: [-0.56, 0.38, -0.14], head: [0.34, -0.30, 0], armR: [0.36, -0.44, -0.84],  armL: [0.48, 0.42, 0.74],  thighR: [-0.94, 0, -0.14], thighL: [0.70, 0, 0.14], kneeR: 1.46, kneeL: 1.08},
  {f: 88,  ease: 'burst',        root: [0.68, 0, -0.02], yaw: -Math.PI / 2,       px: 0.06,  py: -0.24, pyaw: -0.26, torso: [0.34, -0.50, 0.09], head: [-0.22, 0.40, 0], armR: [0.44, -0.26, -0.58],  armL: [-0.88, -0.32, -0.20], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.84, kneeL: 0.56},
  {f: 96,  ease: 'recoil',       root: [0.78, 0, -0.04], yaw: -Math.PI / 2,       px: -0.04, py: -0.22, pyaw: -0.16, torso: [0.24, -0.24, 0.04], head: [-0.16, 0.20, 0], armR: [0.34, -0.28, -0.58],  armL: [-0.68, 0.18, 0.42],  thighR: [-0.58, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.78, kneeL: 0.52},

  // Beat B3: Orbit Step +Z -> Rising Hook B3 (f=120..121) -> Separation Hop onto Planted Pause (134..144)
  {f: 110, ease: 'smooth',       root: [0.76, 0, 0.26],  yaw: -Math.PI / 2 + 0.34, px: -0.05, py: -0.22, pyaw: -0.22, torso: [0.28, -0.50, 0.08], head: [-0.18, 0.40, 0], armR: [-2.02, -0.30, -0.48], armL: [0.34, 0.28, 0.62],  thighR: [-0.56, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.76, kneeL: 0.52},
  {f: 120, ease: 'burst',        root: [0.66, 0, 0.28],  yaw: -Math.PI / 2 + 0.36, px: 0.06,  py: -0.24, pyaw: 0.24,  torso: [0.32, 0.46, -0.08], head: [-0.20, -0.38, 0], armR: [-1.16, 0.22, 0.18],   armL: [0.38, 0.28, 0.62],  thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.84, kneeL: 0.56},
  {f: 127, ease: 'recoil',       root: [1.14, 0.06, 0.12], yaw: -Math.PI / 2 + 0.12, px: 0.05, py: -0.22, pyaw: 0.16, torso: [-0.08, 0.26, -0.04], head: [0.06, -0.22, 0], armR: [0.28, -0.32, -0.64],  armL: [0.28, 0.32, 0.64],  thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.76, kneeL: 0.52},
  {f: 134, ease: 'settle',       root: [1.56, 0, 0.00],  yaw: -Math.PI / 2,       px: 0.04,  py: -0.26, pyaw: 0.18,  torso: [0.30, 0.32, -0.04], head: [-0.20, -0.26, 0], armR: [0.38, -0.34, -0.66],  armL: [0.30, 0.34, 0.66],  thighR: [-0.64, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.88, kneeL: 0.60},
  {f: 144, ease: 'smooth',       root: [1.56, 0, 0.00],  yaw: -Math.PI / 2,       px: 0.06,  py: -0.26, pyaw: 0.28,  torso: [0.34, 0.46, -0.06], head: [-0.22, -0.36, 0], armR: [-2.12, -0.38, -0.68], armL: [0.26, 0.32, 0.64],  thighR: [-0.64, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.88, kneeL: 0.60},

  // Beat B4a/b: Launch Crimson Pixel Waves P1 (150) & P2 (158) -> Brace & Step Into Barrage (172..184)
  {f: 150, ease: 'burst',        root: [1.34, 0, 0.04],  yaw: -Math.PI / 2,       px: -0.06, py: -0.20, pyaw: -0.26, torso: [0.28, -0.52, 0.08], head: [-0.18, 0.42, 0],  armR: [-0.96, 0.56, 0.22],   armL: [-1.96, 0.34, 0.62], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.54},
  {f: 158, ease: 'burst',        root: [1.14, 0, -0.02], yaw: -Math.PI / 2,       px: 0.06,  py: -0.22, pyaw: 0.26,  torso: [0.28, 0.52, -0.08], head: [-0.18, -0.42, 0], armR: [0.28, -0.28, -0.58],  armL: [-1.32, -0.46, -0.22], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.54},
  {f: 172, ease: 'settle',       root: [0.80, 0, 0.00],  yaw: -Math.PI / 2,       px: 0.04,  py: -0.24, pyaw: -0.14, torso: [0.26, -0.28, 0],    head: [-0.18, 0.24, 0],  armR: [0.34, -0.32, -0.64],  armL: [0.30, 0.32, 0.64],  thighR: [-0.60, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.82, kneeL: 0.56},
  {f: 184, ease: 'anticipation', root: [0.68, 0, -0.06], yaw: -Math.PI / 2,       px: -0.04, py: -0.24, pyaw: 0.18,  torso: [0.28, 0.28, 0],     head: [-0.18, -0.22, 0], armR: [0.26, -0.26, -0.58],  armL: [-0.72, 0.24, 0.48], thighR: [-0.60, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.82, kneeL: 0.54},

  // Beat B5a/b/c: Musical Score Asymmetric Tempo (196, 212 Chain Whip, 226)
  {f: 196, ease: 'burst',        root: [0.64, 0, -0.08], yaw: -Math.PI / 2,       px: 0.05,  py: -0.26, pyaw: -0.20, torso: [0.28, -0.32, 0.06], head: [-0.18, 0.26, 0],  armR: [-1.14, -0.20, -0.22], armL: [0.36, 0.26, 0.62],  thighR: [-0.64, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.86, kneeL: 0.56},
  {f: 204, ease: 'anticipation', root: [0.72, 0, 0.14],  yaw: -Math.PI / 2 + 0.16, px: -0.06, py: -0.28, pyaw: 0.24, torso: [-0.16, 0.44, -0.08], head: [0.10, -0.34, 0], armR: [0.42, -0.30, -0.62],  armL: [-1.62, 0.28, 0.44], thighR: [-0.60, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.82, kneeL: 0.54},
  {f: 212, ease: 'burst',        root: [0.68, 0, 0.20],  yaw: -Math.PI / 2 + 0.12, px: 0.06, py: -0.28, pyaw: 0.22,  torso: [0.24, 0.40, -0.06], head: [-0.14, -0.32, 0], armR: [0.44, -0.28, -0.60],  armL: [-1.18, -0.28, -0.08], thighR: [-0.66, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.90, kneeL: 0.60},
  {f: 220, ease: 'anticipation', root: [0.68, 0, 0.04],  yaw: -Math.PI / 2,       px: -0.05, py: -0.24, pyaw: -0.20, torso: [0.24, -0.34, 0.06], head: [-0.16, 0.28, 0],  armR: [0.30, -0.26, -0.56],  armL: [-1.68, 0.24, 0.36], thighR: [-0.60, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.82, kneeL: 0.54},
  {f: 226, ease: 'burst',        root: [0.66, 0, 0.02],  yaw: -Math.PI / 2,       px: 0.05,  py: -0.26, pyaw: -0.20, torso: [0.28, -0.32, 0.06], head: [-0.18, 0.26, 0],  armR: [-1.14, 0.20, 0.14],   armL: [0.38, 0.26, 0.58],  thighR: [-0.64, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.86, kneeL: 0.56},

  // Beat B6: Climax Separation & Deep Coil (240..253) -> Explosive Clash Hit-Stop (262..264) -> Recoil Skid -> Planted Finish
  {f: 240, ease: 'recoil',       root: [1.36, 0.05, 0.00], yaw: -Math.PI / 2,      px: 0.05,  py: -0.26, pyaw: 0.18,  torso: [-0.08, 0.26, -0.04], head: [0.06, -0.22, 0], armR: [0.38, -0.34, -0.72],  armL: [0.34, 0.34, 0.72],  thighR: [-0.66, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.92, kneeL: 0.64},
  {f: 253, ease: 'anticipation', root: [1.45, 0, 0.00],  yaw: -Math.PI / 2 + 0.08, px: 0.09, py: -0.40, pyaw: 0.30,  torso: [0.50, 0.40, -0.08], head: [-0.30, -0.32, 0], armR: [0.84, -0.34, -0.66],  armL: [0.80, 0.34, 0.66],  thighR: [-0.88, 0, -0.12], thighL: [0.66, 0, 0.12], kneeR: 1.26, kneeL: 0.90},
  {f: 262, ease: 'burst',        root: [0.68, 0, 0.00],  yaw: -Math.PI / 2,       px: -0.08, py: -0.28, pyaw: -0.24, torso: [0.34, -0.42, 0.09], head: [-0.20, 0.34, 0],  armR: [-1.22, 0.20, 0.18],   armL: [0.42, 0.28, 0.62],  thighR: [-0.68, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 0.94, kneeL: 0.60},
  {f: 271, ease: 'recoil',       root: [1.72, 0.09, -0.04], yaw: -Math.PI / 2 + 0.14, px: 0.07, py: -0.24, pyaw: 0.20, torso: [-0.26, 0.28, -0.08], head: [0.16, -0.24, 0], armR: [-1.18, -0.36, -0.68], armL: [-1.12, 0.36, 0.68], thighR: [-0.58, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.80, kneeL: 0.62},
  {f: 282, ease: 'settle',       root: [2.36, 0, 0.00],  yaw: -Math.PI / 2,       px: 0.05,  py: -0.32, pyaw: 0.18,  torso: [0.42, 0.28, -0.04], head: [-0.28, -0.24, 0], armR: [0.40, -0.36, -0.74],  armL: [0.36, 0.36, 0.74],  thighR: [-0.74, 0, -0.12], thighL: [0.56, 0, 0.12], kneeR: 1.08, kneeL: 0.76},
  {f: 288, ease: 'settle',       root: [2.40, 0, 0.00],  yaw: -Math.PI / 2,       px: 0.04,  py: -0.28, pyaw: 0.14,  torso: [0.36, 0.24, 0],    head: [-0.24, -0.22, 0], armR: [0.34, -0.34, -0.72],  armL: [0.30, 0.34, 0.72],  thighR: [-0.68, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.96, kneeL: 0.68},
  {f: 299, ease: 'hold',         root: [2.40, 0, 0.00],  yaw: -Math.PI / 2,       px: 0.04,  py: -0.28, pyaw: 0.14,  torso: [0.36, 0.24, 0],    head: [-0.24, -0.22, 0], armR: [0.34, -0.34, -0.72],  armL: [0.30, 0.34, 0.72],  thighR: [-0.68, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.96, kneeL: 0.68},
];

function evalKeyAtTime(keys, t) {
  if (t <= keys[0].f) return keys[0];
  const last = keys[keys.length - 1];
  if (t >= last.f) return last;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.f && t <= b.f) {
      const e = easeSegment((t - a.f) / Math.max(1, b.f - a.f), b.ease);
      return {
        f: t,
        root: lerp3(a.root, b.root, e),
        yaw: lerp(a.yaw, b.yaw, e),
        px: lerp(a.px, b.px, e),
        py: lerp(a.py, b.py, e),
        pyaw: lerp(a.pyaw, b.pyaw, e),
        torso: lerp3(a.torso, b.torso, e),
        head: lerp3(a.head, b.head, e),
        armR: lerp3(a.armR, b.armR, e),
        armL: lerp3(a.armL, b.armL, e),
        thighR: lerp3(a.thighR, b.thighR, e),
        thighL: lerp3(a.thighL, b.thighL, e),
        kneeR: lerp(a.kneeR, b.kneeR, e),
        kneeL: lerp(a.kneeL, b.kneeL, e),
      };
    }
  }
  return last;
}

/** Evaluates fighter pose with true overlapping action offsets across hips, torso, active/off arms, and head. */
function sampleOverlappingFighter(keys, role, f, sampleIdle, sampleSprint) {
  const hs = getHitStopAtVisualFrame(f);
  const tBase = mapVisualFrameToMotionTime(f);

  // During hit-stop holds, freeze ALL channels simultaneously on exact contact time so momentum halts cleanly
  const isHoldFreeze = hs !== null;
  const staticHold = (f <= 18) || (f >= 134 && f <= 144) || (f >= 288);

  const tPelvis = isHoldFreeze || staticHold ? tBase : mapVisualFrameToMotionTime(clamp(f + 1.8, 0, TOTAL_FRAMES - 1));
  const tTorso  = isHoldFreeze || staticHold ? tBase : mapVisualFrameToMotionTime(clamp(f + 0.6, 0, TOTAL_FRAMES - 1));
  const tHead   = isHoldFreeze || staticHold ? tBase : mapVisualFrameToMotionTime(clamp(f - 1.8, 0, TOTAL_FRAMES - 1));

  // Determine which arm is currently primary lead vs trailing off-arm so off-arm drags naturally 2.4f behind
  let leadHand = 'R';
  if ((f >= 58 && f <= 82) || (f >= 112 && f <= 128 && role === 'A') || (f >= 200 && f <= 218)) {
    leadHand = 'L';
  }
  if (role === 'B' && ((f >= 78 && f <= 95) || (f >= 153 && f <= 165) || (f >= 200 && f <= 218))) {
    leadHand = 'L';
  }

  const tArmR = isHoldFreeze || staticHold ? tBase : (leadHand === 'R' ? tBase : mapVisualFrameToMotionTime(clamp(f - 2.4, 0, TOTAL_FRAMES - 1)));
  const tArmL = isHoldFreeze || staticHold ? tBase : (leadHand === 'L' ? tBase : mapVisualFrameToMotionTime(clamp(f - 2.4, 0, TOTAL_FRAMES - 1)));

  const kRoot   = evalKeyAtTime(keys, tBase);
  const kPrev   = evalKeyAtTime(keys, Math.max(0, tBase - 1));
  const kPelvis = evalKeyAtTime(keys, tPelvis);
  const kTorso  = evalKeyAtTime(keys, tTorso);
  const kHead   = evalKeyAtTime(keys, tHead);
  const kArmR   = evalKeyAtTime(keys, tArmR);
  const kArmL   = evalKeyAtTime(keys, tArmL);

  const speedPerFrame = Math.hypot(kRoot.root[0] - kPrev.root[0], kRoot.root[2] - kPrev.root[2]);
  const idle = sampleIdle(tBase / FPS);
  const sprint = sampleSprint((tBase / FPS) * 2.15);
  const runW = (kRoot.root[1] > 0.03 || staticHold || isHoldFreeze) ? 0 : clamp((speedPerFrame - 0.035) / 0.12, 0, 0.65);
  const breathW = isHoldFreeze ? 0 : 1 - runW * 0.7;

  return {
    root: [...kRoot.root],
    yaw: kRoot.yaw,
    sitBlend: 0,
    pelvisOffsetX: kPelvis.px,
    pelvisOffsetY: kPelvis.py + (runW > 0.2 ? Math.abs(Math.sin(tBase * 0.65)) * 0.024 : 0),
    pelvisYaw: kPelvis.pyaw,
    torso: [
      kTorso.torso[0] + idle.torsoSway[0] * breathW,
      kTorso.torso[1] + idle.torsoSway[1] * breathW,
      kTorso.torso[2] + idle.torsoSway[2] * breathW,
    ],
    head: [...kHead.head],
    armR: [...kArmR.armR],
    armL: [...kArmL.armL],
    thighR: [lerp(kRoot.thighR[0], sprint.strideThighR, runW), kRoot.thighR[1], kRoot.thighR[2]],
    thighL: [lerp(kRoot.thighL[0], sprint.strideThighL, runW), kRoot.thighL[1], kRoot.thighL[2]],
    kneeR: lerp(kRoot.kneeR, sprint.strideKneeR, runW),
    kneeL: lerp(kRoot.kneeL, sprint.strideKneeL, runW),
  };
}

/** Exact coordinate-descent optimizer aligning defender blade <= 0.03m against attacker weapon. */
function solveArmToMeetBlade(attackerPose, attackerRole, aHand, defenderPose, defenderRole, bHand) {
  const targetSegs = aHand === 'R'
    ? evalFighterWorldKinematics(attackerPose, attackerRole).weaponSegmentsR
    : evalFighterWorldKinematics(attackerPose, attackerRole).weaponSegmentsL;

  const armKey = bHand === 'R' ? 'armR' : 'armL';
  const orig = [...defenderPose[armKey]];
  let best = [...orig];

  const evalCost = (cand) => {
    const testPose = {...defenderPose, [armKey]: cand};
    const kin = evalFighterWorldKinematics(testPose, defenderRole);
    const defSegs = bHand === 'R' ? kin.weaponSegmentsR : kin.weaponSegmentsL;
    const hit = closestWeaponPairDistance(targetSegs, defSegs);
    const reg =
      (cand[0] - orig[0]) ** 2 +
      (cand[1] - orig[1]) ** 2 +
      (cand[2] - orig[2]) ** 2;
    const tipDistTorso = defSegs[defSegs.length - 1][1].distanceTo(kin.torsoCenter);
    const selfPen = tipDistTorso < 0.28 ? (0.28 - tipDistTorso) * 8 : 0;
    return hit.dist + 0.008 * reg + selfPen;
  };

  let bestCost = evalCost(best);
  for (const step of [0.12, 0.04, 0.012, 0.003]) {
    let improved = true;
    let guard = 0;
    while (improved && guard < 26) {
      improved = false;
      guard++;
      for (let axis = 0; axis < 3; axis++) {
        for (const dir of [-1, 1]) {
          const cand = [...best];
          cand[axis] = clamp(cand[axis] + dir * step, orig[axis] - 0.85, orig[axis] + 0.85);
          const c = evalCost(cand);
          if (c < bestCost - 1e-6) {
            best = cand;
            bestCost = c;
            improved = true;
          }
        }
      }
    }
  }

  return [best[0] - orig[0], best[1] - orig[1], best[2] - orig[2]];
}

function groundPoseToFloor(pose, role, allowHopY) {
  const kin = evalFighterWorldKinematics(pose, role);
  const fixedRootY = allowHopY ? Math.max(pose.root[1], pose.root[1] - kin.soleMinY) : pose.root[1] - kin.soleMinY;
  return {...pose, root: [pose.root[0], fixedRootY, pose.root[2]]};
}

function resolveFaceState(role, f) {
  const inClash = CONTACT_HOLDS.some((e) => f >= e.contact - 2 && f <= e.holdEnd + 2);
  const inEvasion = (role === 'B' && f >= 70 && f <= 79) || (role === 'A' && f >= 169 && f <= 176);
  const inCharge = (f >= 25 && f <= 38) || (f >= 249 && f <= 261);

  const blink = (f % 93 === 14 && !inClash && !inEvasion) ? 'closed' : 'open';
  const preset = inEvasion ? 'surprised' : inClash || inCharge ? 'annoyed' : 'attentive';
  const mouth = inClash || (f >= 261 && f <= 270) ? 'open' : inCharge ? 'slightly_open' : 'closed';
  return {preset, gaze: 'center', blink, mouth};
}

async function main() {
  const gltf = await loadQuaterniusGltf();
  const qSampler = buildQuaterniusSampler(gltf);

  const rawA = [];
  const rawB = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const rawPoseA = sampleOverlappingFighter(KEYS_A, 'A', f, qSampler.sampleIdle, qSampler.sampleSprint);
    const rawPoseB = sampleOverlappingFighter(KEYS_B, 'B', f, qSampler.sampleIdle, qSampler.sampleSprint);
    rawA.push(groundPoseToFloor(rawPoseA, 'A', rawPoseA.root[1] > 0.02));
    rawB.push(groundPoseToFloor(rawPoseB, 'B', rawPoseB.root[1] > 0.02));
  }

  // Solve defender arm deltas at every contact frame & hold cleanly across hit-stop windows
  const deltasA = Array.from({length: TOTAL_FRAMES}, () => ({R: [0, 0, 0], L: [0, 0, 0]}));
  const deltasB = Array.from({length: TOTAL_FRAMES}, () => ({R: [0, 0, 0], L: [0, 0, 0]}));

  for (const evt of CONTACT_HOLDS) {
    const cf = evt.contact;
    const defenderIsB = evt.attacker === 'A';
    const handKey = defenderIsB ? evt.bHand : evt.aHand;
    const dEuler = defenderIsB
      ? solveArmToMeetBlade(rawA[cf], 'A', evt.aHand, rawB[cf], 'B', evt.bHand)
      : solveArmToMeetBlade(rawB[cf], 'B', evt.bHand, rawA[cf], 'A', evt.aHand);

    const targetStore = defenderIsB ? deltasB : deltasA;
    for (let f = Math.max(0, cf - 4); f <= Math.min(TOTAL_FRAMES - 1, evt.holdEnd + 5); f++) {
      let w = 1;
      if (f < cf) w = easeSegment((f - (cf - 4)) / 4, 'burst');
      else if (f > evt.holdEnd) w = 1 - easeSegment((f - evt.holdEnd) / 5, 'recoil');
      // Crisp micro-vibration in arms only during post-contact hit-stop freeze frames
      const tremor = f > cf && f <= evt.holdEnd ? (f % 2 === 0 ? 0.011 : -0.011) : 0;
      targetStore[f][handKey][0] += dEuler[0] * w + tremor;
      targetStore[f][handKey][1] += dEuler[1] * w;
      targetStore[f][handKey][2] += dEuler[2] * w;
    }
  }

  const cleanPose = (p) => ({
    ...p,
    root: p.root.map(round4),
    yaw: round4(p.yaw),
    pelvisOffsetX: round4(p.pelvisOffsetX),
    pelvisOffsetY: round4(p.pelvisOffsetY),
    pelvisYaw: round4(p.pelvisYaw),
    torso: p.torso.map(round4),
    head: p.head.map(round4),
    armR: p.armR.map(round4),
    armL: p.armL.map(round4),
    thighR: p.thighR.map(round4),
    thighL: p.thighL.map(round4),
    kneeR: round4(p.kneeR),
    kneeL: round4(p.kneeL),
  });

  const preFrames = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const fighterA = cleanPose({
      ...rawA[f],
      armR: [rawA[f].armR[0] + deltasA[f].R[0], rawA[f].armR[1] + deltasA[f].R[1], rawA[f].armR[2] + deltasA[f].R[2]],
      armL: [rawA[f].armL[0] + deltasA[f].L[0], rawA[f].armL[1] + deltasA[f].L[1], rawA[f].armL[2] + deltasA[f].L[2]],
    });
    const fighterB = cleanPose({
      ...rawB[f],
      armR: [rawB[f].armR[0] + deltasB[f].R[0], rawB[f].armR[1] + deltasB[f].R[1], rawB[f].armR[2] + deltasB[f].R[2]],
      armL: [rawB[f].armL[0] + deltasB[f].L[0], rawB[f].armL[1] + deltasB[f].L[1], rawB[f].armL[2] + deltasB[f].L[2]],
    });
    const kA = evalFighterWorldKinematics(fighterA, 'A');
    const kB = evalFighterWorldKinematics(fighterB, 'B');
    preFrames.push({f, fighterA, fighterB, kA, kB});
  }

  // Bake exact world positions + per-frame weapon tip speeds (`m/frame`) so pixel weapon sprites swap state dynamically
  const frames = preFrames.map((cur, f) => {
    const prev = preFrames[Math.max(0, f - 1)];
    const isHitStop = getHitStopAtVisualFrame(f) !== null;
    return {
      frame: f,
      isHitStop,
      fighterA: cur.fighterA,
      fighterB: cur.fighterB,
      faceA: resolveFaceState('A', f),
      faceB: resolveFaceState('B', f),
      anchorAR: [round4(cur.kA.chainAnchorR.x), round4(cur.kA.chainAnchorR.y), round4(cur.kA.chainAnchorR.z)],
      anchorAL: [round4(cur.kA.chainAnchorL.x), round4(cur.kA.chainAnchorL.y), round4(cur.kA.chainAnchorL.z)],
      tipAR: [round4(cur.kA.tipR.x), round4(cur.kA.tipR.y), round4(cur.kA.tipR.z)],
      tipAL: [round4(cur.kA.tipL.x), round4(cur.kA.tipL.y), round4(cur.kA.tipL.z)],
      tipBR: [round4(cur.kB.tipR.x), round4(cur.kB.tipR.y), round4(cur.kB.tipR.z)],
      tipBL: [round4(cur.kB.tipL.x), round4(cur.kB.tipL.y), round4(cur.kB.tipL.z)],
      tipSpeedAR: round4(cur.kA.tipR.distanceTo(prev.kA.tipR)),
      tipSpeedAL: round4(cur.kA.tipL.distanceTo(prev.kA.tipL)),
      tipSpeedBR: round4(cur.kB.tipR.distanceTo(prev.kB.tipR)),
      tipSpeedBL: round4(cur.kB.tipL.distanceTo(prev.kB.tipL)),
    };
  });

  const eventsOut = [];
  for (const evt of CONTACT_HOLDS) {
    const fr = frames[evt.contact];
    const kA = evalFighterWorldKinematics(fr.fighterA, 'A');
    const kB = evalFighterWorldKinematics(fr.fighterB, 'B');
    const segA = evt.aHand === 'R' ? kA.weaponSegmentsR : kA.weaponSegmentsL;
    const segB = evt.bHand === 'R' ? kB.weaponSegmentsR : kB.weaponSegmentsL;
    const hit = closestWeaponPairDistance(segA, segB);

    eventsOut.push({
      id: evt.id,
      kind: evt.kind,
      attacker: evt.attacker,
      defender: evt.attacker === 'A' ? 'B' : 'A',
      attackerHand: evt.attacker === 'A' ? evt.aHand : evt.bHand,
      defenderHand: evt.attacker === 'A' ? evt.bHand : evt.aHand,
      startupFrame: Math.max(0, evt.contact - 6),
      contactFrame: evt.contact,
      holdEndFrame: evt.holdEnd,
      recoveryFrame: Math.min(TOTAL_FRAMES - 1, evt.holdEnd + 6),
      measuredContactPos: [round4(hit.midpoint.x), round4(hit.midpoint.y), round4(hit.midpoint.z)],
      measuredBladeDistM: round4(hit.dist),
      vfx: evt.vfx,
      burst: evt.burst,
    });
  }

  // B2a duck_evade (f=76), B4a P1 deflect (f=160), B4b P2 duck_evade (f=172)
  const kB150 = evalFighterWorldKinematics(frames[150].fighterB, 'B');
  const kA160 = evalFighterWorldKinematics(frames[160].fighterA, 'A');
  const p1Start = kB150.tipR;
  const p1End = kA160.weaponSegmentsR[0][0].clone().lerp(kA160.weaponSegmentsR[0][1], 0.56);

  const kB158 = evalFighterWorldKinematics(frames[158].fighterB, 'B');
  const kA172 = evalFighterWorldKinematics(frames[172].fighterA, 'A');
  const p2Start = kB158.tipL;
  const p2Pass = new THREE.Vector3(kA172.headCenter.x - 1.15, kA172.headCenter.y + 0.48, kA172.headCenter.z + 0.04);

  const allEvents = [
    ...eventsOut,
    {
      id: 'B2a',
      kind: 'duck_evade',
      attacker: 'A',
      defender: 'B',
      attackerHand: 'L',
      defenderHand: 'L',
      startupFrame: 66,
      contactFrame: 76,
      holdEndFrame: 76,
      recoveryFrame: 81,
      measuredContactPos: frames[76].tipAL,
      measuredBladeDistM: round4(
        new THREE.Vector3(...frames[76].tipAL).distanceTo(evalFighterWorldKinematics(frames[76].fighterB, 'B').headCenter),
      ),
      vfx: 'evade_whiff',
      burst: false,
    },
    {
      id: 'B4a',
      kind: 'deflect_projectile',
      attacker: 'B',
      defender: 'A',
      attackerHand: 'R',
      defenderHand: 'R',
      startupFrame: 150,
      contactFrame: 160,
      holdEndFrame: 161,
      recoveryFrame: 166,
      measuredContactPos: [round4(p1End.x), round4(p1End.y), round4(p1End.z)],
      measuredBladeDistM: 0.0,
      vfx: 'parry_heavy',
      burst: true,
    },
    {
      id: 'B4b',
      kind: 'duck_evade',
      attacker: 'B',
      defender: 'A',
      attackerHand: 'L',
      defenderHand: 'R',
      startupFrame: 158,
      contactFrame: 172,
      holdEndFrame: 172,
      recoveryFrame: 178,
      measuredContactPos: [round4(kA172.headCenter.x), round4(kA172.headCenter.y + 0.48), round4(kA172.headCenter.z)],
      measuredBladeDistM: 0.48,
      vfx: 'evade_whiff',
      burst: false,
    },
  ].sort((a, b) => a.contactFrame - b.contactFrame || a.id.localeCompare(b.id));

  const projectiles = [
    {
      id: 'P1',
      launchFrame: 150,
      endFrame: 163,
      deflectedAtFrame: 160,
      startPos: [round4(p1Start.x), round4(p1Start.y), round4(p1Start.z)],
      endPos: [round4(p1End.x), round4(p1End.y), round4(p1End.z)],
      tiltZ: -0.32,
    },
    {
      id: 'P2',
      launchFrame: 158,
      endFrame: 179,
      deflectedAtFrame: null,
      startPos: [round4(p2Start.x), round4(p2Start.y), round4(p2Start.z)],
      endPos: [round4(p2Pass.x), round4(p2Pass.y), round4(p2Pass.z)],
      tiltZ: 0.24,
    },
  ];

  const code = `/**
 * AUTO-GENERATED by scripts/build-tengen-duel-v2-timeline.mjs — DO NOT EDIT MANUALLY.
 * Reworked 300-frame (10.00s @ 30 FPS) Organic Motion + Pixel Weapon Combat Data.
 */
import type {MinecraftCharacterPose} from '../characterV1';
import type {ResolvedFaceState} from './facialExpressions';
import type {DuelCombatEvent, DuelProjectileSpec} from './tengenDuelData';

export type TengenDuelV2FrameData = {
  readonly frame: number;
  readonly isHitStop: boolean;
  readonly fighterA: MinecraftCharacterPose;
  readonly fighterB: MinecraftCharacterPose;
  readonly faceA: ResolvedFaceState;
  readonly faceB: ResolvedFaceState;
  readonly anchorAR: readonly [number, number, number];
  readonly anchorAL: readonly [number, number, number];
  readonly tipAR: readonly [number, number, number];
  readonly tipAL: readonly [number, number, number];
  readonly tipBR: readonly [number, number, number];
  readonly tipBL: readonly [number, number, number];
  readonly tipSpeedAR: number;
  readonly tipSpeedAL: number;
  readonly tipSpeedBR: number;
  readonly tipSpeedBL: number;
};

export const DUEL_V2_META = {
  fps: ${FPS},
  durationInFrames: ${TOTAL_FRAMES},
  width: 1920,
  height: 1080,
} as const;

export const DUEL_V2_EVENTS: readonly DuelCombatEvent[] = ${JSON.stringify(allEvents, null, 2)} as const;

export const DUEL_V2_PROJECTILES: readonly DuelProjectileSpec[] = ${JSON.stringify(projectiles, null, 2)} as const;

export const DUEL_V2_FRAMES: readonly TengenDuelV2FrameData[] = ${JSON.stringify(frames)} as const;
`;

  fs.writeFileSync(OUT_TS, code, 'utf8');
  console.log(`Generated ${OUT_TS} (${frames.length} frames, ${allEvents.length} events)`);
  for (const e of allEvents) {
    console.log(`  ${e.id.padEnd(5)} f=${String(e.contactFrame).padStart(3)} [${e.kind.padEnd(18)}] bladeDist=${e.measuredBladeDistM.toFixed(4)}m pos=[${e.measuredContactPos.join(', ')}]`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
