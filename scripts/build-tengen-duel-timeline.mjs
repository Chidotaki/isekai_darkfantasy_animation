/**
 * Phase 15: Shared 300-Frame Tengen vs Gyutaro Combat Choreography Builder
 *
 * Uses Quaternius CC0 (`Idle_Loop`, `Sprint_Loop`, `Crouch_Idle_Loop`) for grounded
 * locomotion legs and breathing micro-motion layered under reference-guided combat keyframes,
 * then runs an exact 3D coordinate-descent blade-contact solver and sole-to-floor grounding pass
 * using `src/threejs/animation/tengenDuelKinematics.ts`.
 *
 * Generates `src/threejs/animation/tengenDuelData.ts` (300 frames @ 30 FPS = 10.00s).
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
const THREEJS_DIR = path.resolve(ROOT_DIR, 'src/threejs');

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
  computeFlexibleChainLinks,
} = require(path.join(ANIM_DIR, 'tengenDuelKinematics.ts'));

const GLTF_PATH = path.join(ROOT_DIR, 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf');
const BIN_PATH = path.join(ROOT_DIR, 'assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.bin');
const OUT_TS = path.join(ANIM_DIR, 'tengenDuelData.ts');

const FPS = 30;
const TOTAL_FRAMES = 300; // 10.00s

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const round4 = (n) => Math.round(n * 10000) / 10000;
const round3 = (n) => Math.round(n * 1000) / 1000;
const smoothstep = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
const easeOutQuad = (t) => {
  const u = clamp(t, 0, 1);
  return 1 - (1 - u) * (1 - u);
};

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
      torsoSway: [eTorso.x * 0.25, eTorso.y * 0.35, eTorso.z * 0.2],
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
 * Authored reference-guided key poses per fighter.
 * Coordinate convention: Fighter A faces +X (yaw = +PI/2), Fighter B faces -X (yaw = -PI/2).
 * Note: Positive arm.x tilts arm backward; negative arm.x swings arm forward & overhead!
 *       For right hand (-X): negative armR.z flares outward right; positive armR.z sweeps inward across chest.
 *       For left hand (+X): positive armL.z flares outward left; negative armL.z sweeps inward across chest.
 */
const KEYS_A = [
  // Phase 1: Standoff & Deep Coil (0..35) — asymmetric coiled shinobi ready stance, blades split high/low
  {f: 0,  root: [-2.15, 0, 0.00], yaw: Math.PI / 2, py: -0.18, torso: [0.22, -0.26, 0.04], head: [-0.14, 0.24, 0], armR: [0.58, -0.26, -0.44], armL: [-1.22, 0.28, 0.36], thighR: [-0.54, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.74, kneeL: 0.44},
  {f: 22, root: [-2.15, 0, 0.00], yaw: Math.PI / 2, py: -0.18, torso: [0.24, -0.28, 0.04], head: [-0.16, 0.26, 0], armR: [0.62, -0.28, -0.46], armL: [-1.28, 0.30, 0.40], thighR: [-0.54, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.74, kneeL: 0.44},
  {f: 33, root: [-2.22, 0, 0.04], yaw: Math.PI / 2 - 0.08, py: -0.28, torso: [0.42, -0.44, 0.08], head: [-0.28, 0.36, 0], armR: [0.85, -0.32, -0.58], armL: [0.76, 0.32, 0.62], thighR: [-0.74, 0, -0.12], thighL: [0.58, 0, 0.12], kneeR: 1.02, kneeL: 0.68},

  // Phase 2: Sprint & E1 High Overhead Diagonal Clash (f=45) -> L Head-Sweep E2a (f=60) -> R Parry Counter E2b (f=65)
  {f: 40, root: [-1.42, 0, 0.04], yaw: Math.PI / 2, py: -0.22, torso: [0.40, -0.46, 0.08], head: [-0.26, 0.38, 0], armR: [-2.35, -0.25, -0.40], armL: [0.72, 0.34, 0.62], thighR: [-0.56, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.72, kneeL: 0.54},
  {f: 45, root: [-0.82, 0, 0.02], yaw: Math.PI / 2 - 0.04, py: -0.18, torso: [0.26, 0.46, -0.08], head: [-0.18, -0.36, 0], armR: [-0.94, 0.30, 0.14], armL: [0.78, 0.36, 0.68], thighR: [-0.58, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.74, kneeL: 0.44},
  {f: 48, root: [-0.80, 0, 0.02], yaw: Math.PI / 2 - 0.04, py: -0.18, torso: [0.26, 0.48, -0.08], head: [-0.18, -0.38, 0], armR: [-0.90, 0.32, 0.16], armL: [-1.65, 0.48, 0.76], thighR: [-0.58, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.74, kneeL: 0.44},
  {f: 55, root: [-0.74, 0, -0.04], yaw: Math.PI / 2, py: -0.12, torso: [0.18, 0.64, -0.10], head: [-0.12, -0.50, 0], armR: [0.58, -0.28, -0.62], armL: [-1.52, 0.92, 0.44], thighR: [-0.42, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.56, kneeL: 0.46},
  {f: 60, root: [-0.72, 0, -0.04], yaw: Math.PI / 2 + 0.04, py: -0.12, torso: [0.16, -0.54, 0.08], head: [-0.10, 0.44, 0], armR: [0.52, -0.26, -0.58], armL: [-1.48, -0.18, -0.18], thighR: [-0.42, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.54, kneeL: 0.44},
  {f: 65, root: [-0.78, 0, -0.02], yaw: Math.PI / 2, py: -0.20, torso: [0.22, 0.24, -0.06], head: [-0.14, -0.20, 0], armR: [-0.42, 0.26, 0.16], armL: [-1.55, 0.42, 0.68], thighR: [-0.58, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.76, kneeL: 0.48},
  {f: 70, root: [-0.82, 0, 0.00], yaw: Math.PI / 2, py: -0.14, torso: [0.18, 0.14, 0], head: [-0.12, -0.12, 0], armR: [-0.52, 0.12, -0.34], armL: [-1.10, 0.28, 0.52], thighR: [-0.46, 0, -0.10], thighL: [0.38, 0, 0.10], kneeR: 0.60, kneeL: 0.40},

  // Phase 3: Rapid Blade Exchange (E3 f=81 high parry, E4 f=99 flank counter, breathing gap f=112..128)
  {f: 76, root: [-0.80, 0, -0.08], yaw: Math.PI / 2, py: -0.14, torso: [0.20, 0.52, -0.08], head: [-0.14, -0.42, 0], armR: [0.48, -0.22, -0.54], armL: [0.44, 0.44, 0.72], thighR: [-0.44, 0, -0.10], thighL: [0.40, 0, 0.10], kneeR: 0.58, kneeL: 0.44},
  {f: 81, root: [-0.74, 0, -0.14], yaw: Math.PI / 2 + 0.08, py: -0.16, torso: [0.20, -0.54, 0.08], head: [-0.14, 0.44, 0], armR: [0.46, -0.22, -0.58], armL: [-1.05, -0.32, -0.14], thighR: [-0.50, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.66, kneeL: 0.44},
  {f: 91, root: [-0.78, 0, 0.08], yaw: Math.PI / 2 - 0.34, py: -0.14, torso: [0.18, 0.20, 0], head: [-0.12, 0.14, 0], armR: [-0.88, -0.26, -0.48], armL: [-1.42, 0.32, 0.32], thighR: [-0.44, 0, -0.10], thighL: [0.38, 0, 0.10], kneeR: 0.58, kneeL: 0.44},
  {f: 99, root: [-0.76, 0, 0.18], yaw: Math.PI / 2 - 0.38, py: -0.20, torso: [0.22, -0.26, 0.06], head: [-0.14, 0.24, 0], armR: [0.38, -0.30, -0.56], armL: [-1.06, -0.20, 0.08], thighR: [-0.56, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.74, kneeL: 0.50},
  {f: 112, root: [-1.48, 0, 0.04], yaw: Math.PI / 2, py: -0.14, torso: [0.18, -0.22, 0], head: [-0.12, 0.20, 0], armR: [0.46, -0.24, -0.42], armL: [-1.18, 0.24, 0.38], thighR: [-0.46, 0, -0.10], thighL: [0.38, 0, 0.10], kneeR: 0.60, kneeL: 0.40},
  {f: 128, root: [-1.58, 0, 0.00], yaw: Math.PI / 2, py: -0.18, torso: [0.24, -0.26, 0], head: [-0.16, 0.24, 0], armR: [0.58, -0.26, -0.48], armL: [-1.05, 0.22, 0.42], thighR: [-0.52, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.68, kneeL: 0.44},

  // Phase 4: Sprint Deflect P1 (f=148) -> Ultra-Low Duck Under P2 (f=158) -> Parry Counter E6 (f=177)
  {f: 138, root: [-1.32, 0, 0.06], yaw: Math.PI / 2, py: -0.24, torso: [0.38, -0.34, 0.06], head: [-0.24, 0.28, 0], armR: [-2.12, -0.22, -0.42], armL: [0.64, 0.30, 0.56], thighR: [-0.56, 0, -0.10], thighL: [0.48, 0, 0.10], kneeR: 0.72, kneeL: 0.52},
  {f: 148, root: [-0.94, 0, 0.04], yaw: Math.PI / 2, py: -0.16, torso: [0.22, 0.46, -0.08], head: [-0.16, -0.36, 0], armR: [-1.12, 0.28, 0.12], armL: [0.68, 0.34, 0.62], thighR: [-0.54, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.68, kneeL: 0.42},
  {f: 158, root: [-0.74, 0, -0.02], yaw: Math.PI / 2, py: -0.40, torso: [0.62, 0.12, 0.08], head: [-0.38, -0.10, 0], armR: [0.76, -0.34, -0.62], armL: [0.78, 0.34, 0.64], thighR: [-0.88, 0, -0.12], thighL: [0.66, 0, 0.12], kneeR: 1.32, kneeL: 0.96},
  {f: 168, root: [-0.72, 0, 0.00], yaw: Math.PI / 2, py: -0.16, torso: [0.20, 0.22, 0], head: [-0.14, -0.18, 0], armR: [0.46, -0.22, -0.48], armL: [-1.35, 0.26, 0.36], thighR: [-0.48, 0, -0.10], thighL: [0.40, 0, 0.10], kneeR: 0.64, kneeL: 0.44},
  {f: 177, root: [-0.74, 0, 0.02], yaw: Math.PI / 2, py: -0.18, torso: [0.22, -0.28, 0.06], head: [-0.16, 0.26, 0], armR: [0.42, -0.26, -0.54], armL: [-1.02, -0.24, 0.08], thighR: [-0.54, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.72, kneeL: 0.48},

  // Phase 5: Musical Score Barrage — E7(195), E8 Dramatic Overhead Chain Whip(213), E9a/b(229/236), E10 High X-Lock(248)
  {f: 187, root: [-0.76, 0, -0.06], yaw: Math.PI / 2, py: -0.16, torso: [0.24, -0.44, 0.06], head: [-0.16, 0.36, 0], armR: [-2.28, -0.28, -0.42], armL: [0.58, 0.34, 0.56], thighR: [-0.50, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.66, kneeL: 0.46},
  {f: 195, root: [-0.72, 0, -0.08], yaw: Math.PI / 2, py: -0.18, torso: [0.24, 0.48, -0.08], head: [-0.16, -0.38, 0], armR: [-0.96, 0.28, 0.10], armL: [0.64, 0.32, 0.64], thighR: [-0.56, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.72, kneeL: 0.44},
  {f: 204, root: [-0.68, 0.06, 0.16], yaw: Math.PI / 2 - 0.18, py: -0.14, torso: [0.18, 0.66, -0.10], head: [-0.12, -0.52, 0], armR: [-2.18, -0.42, -0.58], armL: [0.78, 0.48, 0.78], thighR: [-0.46, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.60, kneeL: 0.48},
  {f: 213, root: [-0.72, 0, 0.22], yaw: Math.PI / 2 - 0.12, py: -0.18, torso: [0.22, -0.66, 0.10], head: [-0.14, 0.52, 0], armR: [-2.05, -0.36, -0.52], armL: [-1.08, -0.34, -0.06], thighR: [-0.56, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.72, kneeL: 0.48},
  {f: 222, root: [-0.74, 0, 0.06], yaw: Math.PI / 2, py: -0.16, torso: [0.22, 0.48, -0.08], head: [-0.14, -0.38, 0], armR: [-2.10, -0.22, -0.38], armL: [0.56, 0.38, 0.66], thighR: [-0.50, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.66, kneeL: 0.46},
  {f: 229, root: [-0.70, 0, -0.04], yaw: Math.PI / 2, py: -0.18, torso: [0.24, -0.44, 0.08], head: [-0.16, 0.36, 0], armR: [-1.85, -0.22, -0.42], armL: [-1.00, -0.26, 0.06], thighR: [-0.54, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.70, kneeL: 0.44},
  {f: 236, root: [-0.70, 0, 0.04], yaw: Math.PI / 2, py: -0.18, torso: [0.24, 0.46, -0.08], head: [-0.16, -0.36, 0], armR: [-0.98, 0.28, 0.10], armL: [0.60, 0.30, 0.58], thighR: [-0.54, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.70, kneeL: 0.44},
  {f: 243, root: [-0.72, 0, 0.00], yaw: Math.PI / 2, py: -0.16, torso: [0.22, 0.00, 0], head: [-0.14, 0.00, 0], armR: [-2.15, -0.34, -0.52], armL: [-2.15, 0.34, 0.52], thighR: [-0.50, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.66, kneeL: 0.44},
  {f: 248, root: [-0.68, 0, 0.00], yaw: Math.PI / 2, py: -0.22, torso: [0.30, 0.00, 0], head: [-0.20, 0.00, 0], armR: [-1.16, 0.22, 0.16], armL: [-1.16, -0.22, -0.16], thighR: [-0.64, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.84, kneeL: 0.56},

  // Phase 6: Final Clash & Separation (255..299)
  {f: 256, root: [-1.24, 0, 0.00], yaw: Math.PI / 2, py: -0.28, torso: [0.40, -0.32, 0.06], head: [-0.26, 0.26, 0], armR: [0.88, -0.32, -0.62], armL: [0.84, 0.32, 0.62], thighR: [-0.72, 0, -0.12], thighL: [0.56, 0, 0.12], kneeR: 0.98, kneeL: 0.66},
  {f: 265, root: [-0.72, 0, 0.00], yaw: Math.PI / 2, py: -0.22, torso: [0.34, 0.52, -0.10], head: [-0.22, -0.42, 0], armR: [-1.08, 0.34, 0.14], armL: [0.74, 0.34, 0.66], thighR: [-0.66, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 0.86, kneeL: 0.48},
  {f: 274, root: [-1.72, 0.08, 0.04], yaw: Math.PI / 2 - 0.12, py: -0.18, torso: [-0.24, -0.28, 0.06], head: [0.16, 0.22, 0], armR: [-1.20, -0.36, -0.68], armL: [-1.28, 0.36, 0.72], thighR: [-0.52, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.68, kneeL: 0.54},
  {f: 288, root: [-2.42, 0, 0.00], yaw: Math.PI / 2, py: -0.18, torso: [0.22, -0.24, 0.04], head: [-0.14, 0.22, 0], armR: [0.54, -0.26, -0.44], armL: [-1.20, 0.28, 0.38], thighR: [-0.54, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.74, kneeL: 0.44},
  {f: 299, root: [-2.42, 0, 0.00], yaw: Math.PI / 2, py: -0.18, torso: [0.20, -0.24, 0.04], head: [-0.14, 0.22, 0], armR: [0.52, -0.26, -0.42], armL: [-1.16, 0.28, 0.36], thighR: [-0.54, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.74, kneeL: 0.44},
];

const KEYS_B = [
  // Phase 1: Low Mantis Predator Crouch Standoff (0..35)
  {f: 0,  root: [2.15, 0, 0.00], yaw: -Math.PI / 2, py: -0.26, torso: [0.36, 0.24, 0], head: [-0.26, -0.22, 0], armR: [0.36, -0.34, -0.72], armL: [0.32, 0.34, 0.72], thighR: [-0.68, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.96, kneeL: 0.68},
  {f: 22, root: [2.15, 0, 0.00], yaw: -Math.PI / 2, py: -0.26, torso: [0.38, 0.26, 0], head: [-0.28, -0.24, 0], armR: [0.38, -0.36, -0.76], armL: [0.34, 0.36, 0.76], thighR: [-0.68, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.96, kneeL: 0.68},
  {f: 33, root: [2.18, 0, -0.04], yaw: -Math.PI / 2, py: -0.32, torso: [0.44, 0.34, 0], head: [-0.32, -0.30, 0], armR: [0.64, -0.32, -0.68], armL: [0.60, 0.32, 0.68], thighR: [-0.78, 0, -0.12], thighL: [0.60, 0, 0.12], kneeR: 1.12, kneeL: 0.80},

  // Phase 2: Step In -> High Guard Parry E1(45) -> Extreme Low Back-Arch Duck Evade E2a(60) -> Snap Counter E2b(65)
  {f: 41, root: [1.18, 0, 0.02], yaw: -Math.PI / 2, py: -0.22, torso: [0.32, 0.28, 0], head: [-0.22, -0.24, 0], armR: [-1.42, 0.26, 0.22], armL: [0.28, 0.28, 0.58], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.54},
  {f: 45, root: [0.76, 0, 0.02], yaw: -Math.PI / 2, py: -0.22, torso: [0.24, -0.26, 0.06], head: [-0.16, 0.24, 0], armR: [-1.18, -0.22, -0.20], armL: [0.36, 0.26, 0.62], thighR: [-0.58, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.78, kneeL: 0.52},
  {f: 48, root: [0.76, 0, 0.02], yaw: -Math.PI / 2, py: -0.22, torso: [0.24, -0.26, 0.06], head: [-0.16, 0.24, 0], armR: [-1.12, -0.22, -0.22], armL: [0.24, 0.26, 0.62], thighR: [-0.58, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.78, kneeL: 0.52},
  {f: 60, root: [0.82, 0, -0.02], yaw: -Math.PI / 2, py: -0.44, torso: [-0.52, 0.36, -0.14], head: [0.32, -0.28, 0], armR: [0.34, -0.42, -0.82], armL: [0.46, 0.40, 0.72], thighR: [-0.92, 0, -0.14], thighL: [0.68, 0, 0.14], kneeR: 1.42, kneeL: 1.06},
  {f: 65, root: [0.68, 0, -0.02], yaw: -Math.PI / 2, py: -0.24, torso: [0.32, -0.48, 0.08], head: [-0.22, 0.38, 0], armR: [0.44, -0.26, -0.58], armL: [-0.88, -0.32, -0.20], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.84, kneeL: 0.56},
  {f: 70, root: [0.78, 0, -0.04], yaw: -Math.PI / 2, py: -0.20, torso: [0.22, -0.16, 0], head: [-0.14, 0.14, 0], armR: [0.28, -0.28, -0.56], armL: [-0.82, 0.22, 0.44], thighR: [-0.54, 0, -0.10], thighL: [0.42, 0, 0.10], kneeR: 0.74, kneeL: 0.50},

  // Phase 3: Side-Step High Parry E3(81) -> Orbit +Z & Lunging R Counter E4(99) -> Separation (112..128)
  {f: 81, root: [0.68, 0, -0.14], yaw: -Math.PI / 2 - 0.08, py: -0.22, torso: [0.24, -0.32, 0.06], head: [-0.16, 0.28, 0], armR: [0.26, -0.26, -0.56], armL: [-1.14, -0.22, -0.14], thighR: [-0.58, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.78, kneeL: 0.52},
  {f: 91, root: [0.76, 0, 0.32], yaw: -Math.PI / 2 + 0.36, py: -0.20, torso: [0.28, -0.52, 0.08], head: [-0.18, 0.42, 0], armR: [-2.05, -0.30, -0.48], armL: [0.34, 0.28, 0.62], thighR: [-0.54, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.72, kneeL: 0.52},
  {f: 99, root: [0.66, 0, 0.32], yaw: -Math.PI / 2 + 0.38, py: -0.24, torso: [0.32, 0.46, -0.08], head: [-0.20, -0.38, 0], armR: [-1.16, 0.22, 0.18], armL: [0.38, 0.28, 0.62], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.84, kneeL: 0.56},
  {f: 112, root: [1.46, 0, 0.04], yaw: -Math.PI / 2, py: -0.22, torso: [0.26, 0.16, 0], head: [-0.18, -0.14, 0], armR: [0.30, -0.32, -0.66], armL: [0.28, 0.32, 0.66], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.78, kneeL: 0.54},
  {f: 128, root: [1.54, 0, 0.00], yaw: -Math.PI / 2, py: -0.24, torso: [0.28, 0.44, -0.06], head: [-0.18, -0.36, 0], armR: [-2.12, -0.38, -0.68], armL: [0.24, 0.32, 0.64], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.86, kneeL: 0.58},

  // Phase 4: Launch P1(137) & P2(144) -> Brace -> Rising Stab E6(177)
  {f: 137, root: [1.34, 0, 0.04], yaw: -Math.PI / 2, py: -0.20, torso: [0.28, -0.52, 0.08], head: [-0.18, 0.42, 0], armR: [-0.96, 0.56, 0.22], armL: [-1.96, 0.34, 0.62], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.76, kneeL: 0.52},
  {f: 144, root: [1.14, 0, -0.02], yaw: -Math.PI / 2, py: -0.20, torso: [0.28, 0.52, -0.08], head: [-0.18, -0.42, 0], armR: [0.28, -0.28, -0.58], armL: [-1.32, -0.46, -0.22], thighR: [-0.56, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.76, kneeL: 0.52},
  {f: 158, root: [0.78, 0, 0.00], yaw: -Math.PI / 2, py: -0.22, torso: [0.24, -0.26, 0], head: [-0.16, 0.24, 0], armR: [0.32, -0.32, -0.64], armL: [0.28, 0.32, 0.64], thighR: [-0.58, 0, -0.12], thighL: [0.46, 0, 0.12], kneeR: 0.80, kneeL: 0.54},
  {f: 168, root: [0.76, 0, 0.02], yaw: -Math.PI / 2, py: -0.24, torso: [0.28, -0.42, 0.06], head: [-0.18, 0.36, 0], armR: [0.58, -0.28, -0.56], armL: [-0.62, 0.26, 0.48], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.84, kneeL: 0.56},
  {f: 177, root: [0.64, 0, 0.02], yaw: -Math.PI / 2, py: -0.22, torso: [0.32, 0.40, -0.06], head: [-0.20, -0.34, 0], armR: [-1.14, 0.22, 0.20], armL: [0.34, 0.26, 0.60], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.84, kneeL: 0.56},

  // Phase 5: Musical Score Barrage — E7(195), E8(213), E9a(229), E9b(236), E10 High X-Lock(248)
  {f: 187, root: [0.68, 0, -0.06], yaw: -Math.PI / 2, py: -0.22, torso: [0.26, 0.28, 0], head: [-0.16, -0.22, 0], armR: [0.24, -0.26, -0.58], armL: [-0.72, 0.24, 0.48], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.52},
  {f: 195, root: [0.64, 0, -0.08], yaw: -Math.PI / 2, py: -0.24, torso: [0.26, -0.30, 0.06], head: [-0.18, 0.24, 0], armR: [-1.14, -0.20, -0.22], armL: [0.36, 0.26, 0.62], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.82, kneeL: 0.54},
  {f: 204, root: [0.72, 0, 0.16], yaw: -Math.PI / 2 + 0.16, py: -0.24, torso: [-0.16, 0.44, -0.08], head: [0.10, -0.34, 0], armR: [0.42, -0.30, -0.62], armL: [-1.62, 0.28, 0.44], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.52},
  {f: 213, root: [0.68, 0, 0.22], yaw: -Math.PI / 2 + 0.12, py: -0.26, torso: [0.22, 0.38, -0.06], head: [-0.14, -0.30, 0], armR: [0.44, -0.28, -0.60], armL: [-1.18, -0.28, -0.08], thighR: [-0.64, 0, -0.12], thighL: [0.50, 0, 0.12], kneeR: 0.88, kneeL: 0.58},
  {f: 222, root: [0.68, 0, 0.04], yaw: -Math.PI / 2, py: -0.22, torso: [0.24, -0.34, 0.06], head: [-0.16, 0.28, 0], armR: [0.28, -0.26, -0.56], armL: [-1.72, 0.24, 0.36], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.52},
  {f: 229, root: [0.66, 0, -0.04], yaw: -Math.PI / 2, py: -0.24, torso: [0.26, 0.32, -0.06], head: [-0.18, -0.26, 0], armR: [0.36, -0.26, -0.58], armL: [-1.14, -0.20, -0.10], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.82, kneeL: 0.54},
  {f: 236, root: [0.66, 0, 0.04], yaw: -Math.PI / 2, py: -0.24, torso: [0.26, -0.32, 0.06], head: [-0.18, 0.26, 0], armR: [-1.14, 0.20, 0.14], armL: [0.38, 0.26, 0.58], thighR: [-0.62, 0, -0.12], thighL: [0.48, 0, 0.12], kneeR: 0.82, kneeL: 0.54},
  {f: 243, root: [0.68, 0, 0.00], yaw: -Math.PI / 2, py: -0.22, torso: [0.22, 0.00, 0], head: [-0.14, 0.00, 0], armR: [-1.85, -0.28, -0.48], armL: [-1.85, 0.28, 0.48], thighR: [-0.58, 0, -0.10], thighL: [0.46, 0, 0.10], kneeR: 0.78, kneeL: 0.52},
  {f: 248, root: [0.66, 0, 0.00], yaw: -Math.PI / 2, py: -0.28, torso: [0.28, 0.00, 0], head: [-0.18, 0.00, 0], armR: [-1.22, -0.18, -0.16], armL: [-1.22, 0.18, 0.16], thighR: [-0.68, 0, -0.12], thighL: [0.54, 0, 0.12], kneeR: 0.94, kneeL: 0.64},

  // Phase 6: Final Clash & Separation (255..299)
  {f: 256, root: [1.24, 0, 0.00], yaw: -Math.PI / 2, py: -0.32, torso: [0.42, 0.34, -0.06], head: [-0.28, -0.28, 0], armR: [0.76, -0.30, -0.62], armL: [0.72, 0.30, 0.62], thighR: [-0.78, 0, -0.12], thighL: [0.58, 0, 0.12], kneeR: 1.08, kneeL: 0.76},
  {f: 265, root: [0.68, 0, 0.00], yaw: -Math.PI / 2, py: -0.26, torso: [0.32, -0.40, 0.08], head: [-0.20, 0.32, 0], armR: [-1.22, 0.20, 0.18], armL: [0.42, 0.28, 0.62], thighR: [-0.66, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.90, kneeL: 0.58},
  {f: 274, root: [1.72, 0.08, -0.04], yaw: -Math.PI / 2 + 0.12, py: -0.22, torso: [-0.24, 0.26, -0.06], head: [0.16, -0.22, 0], armR: [-1.18, -0.34, -0.66], armL: [-1.12, 0.34, 0.66], thighR: [-0.54, 0, -0.10], thighL: [0.44, 0, 0.10], kneeR: 0.74, kneeL: 0.58},
  {f: 288, root: [2.42, 0, 0.00], yaw: -Math.PI / 2, py: -0.26, torso: [0.34, 0.24, 0], head: [-0.24, -0.22, 0], armR: [0.34, -0.34, -0.72], armL: [0.30, 0.34, 0.72], thighR: [-0.68, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.96, kneeL: 0.68},
  {f: 299, root: [2.42, 0, 0.00], yaw: -Math.PI / 2, py: -0.26, torso: [0.34, 0.24, 0], head: [-0.24, -0.22, 0], armR: [0.34, -0.34, -0.72], armL: [0.30, 0.34, 0.72], thighR: [-0.68, 0, -0.12], thighL: [0.52, 0, 0.12], kneeR: 0.96, kneeL: 0.68},
];

function evalKeyList(keys, f) {
  if (f <= keys[0].f) return keys[0];
  const last = keys[keys.length - 1];
  if (f >= last.f) return last;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f >= a.f && f <= b.f) {
      const t = smoothstep((f - a.f) / Math.max(1, b.f - a.f));
      return {
        f,
        root: lerp3(a.root, b.root, t),
        yaw: lerp(a.yaw, b.yaw, t),
        py: lerp(a.py, b.py, t),
        torso: lerp3(a.torso, b.torso, t),
        head: lerp3(a.head, b.head, t),
        armR: lerp3(a.armR, b.armR, t),
        armL: lerp3(a.armL, b.armL, t),
        thighR: lerp3(a.thighR, b.thighR, t),
        thighL: lerp3(a.thighL, b.thighL, t),
        kneeR: lerp(a.kneeR, b.kneeR, t),
        kneeL: lerp(a.kneeL, b.kneeL, t),
      };
    }
  }
  return last;
}

/** Hit-stop warps time briefly around major contact impacts so poses hold decisively with crisp steel tremor. */
const CONTACT_HOLDS = [
  {id: 'E1',  contact: 45,  holdEnd: 47, kind: 'parry',        attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'parry_heavy', burst: true},
  {id: 'E2b', contact: 65,  holdEnd: 66, kind: 'parry',        attacker: 'B', aHand: 'R', bHand: 'L', vfx: 'spark_fast',  burst: false},
  {id: 'E3',  contact: 81,  holdEnd: 82, kind: 'parry',        attacker: 'A', aHand: 'L', bHand: 'L', vfx: 'parry_fast',  burst: false},
  {id: 'E4',  contact: 99,  holdEnd: 100, kind: 'parry',       attacker: 'B', aHand: 'L', bHand: 'R', vfx: 'parry_fast',  burst: false},
  {id: 'E6',  contact: 177, holdEnd: 178, kind: 'parry',       attacker: 'B', aHand: 'L', bHand: 'R', vfx: 'spark_fast',  burst: false},
  {id: 'E7',  contact: 195, holdEnd: 196, kind: 'clash',       attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'parry_heavy', burst: false},
  {id: 'E8',  contact: 213, holdEnd: 214, kind: 'clash',       attacker: 'A', aHand: 'L', bHand: 'L', vfx: 'parry_heavy', burst: true},
  {id: 'E9a', contact: 229, holdEnd: 230, kind: 'clash',       attacker: 'A', aHand: 'L', bHand: 'L', vfx: 'spark_fast',  burst: false},
  {id: 'E9b', contact: 236, holdEnd: 237, kind: 'clash',       attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'spark_fast',  burst: false},
  {id: 'E10R',contact: 248, holdEnd: 251, kind: 'double_lock', attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'parry_heavy', burst: true},
  {id: 'E10L',contact: 248, holdEnd: 251, kind: 'double_lock', attacker: 'A', aHand: 'L', bHand: 'L', vfx: 'parry_heavy', burst: false},
  {id: 'E11', contact: 265, holdEnd: 268, kind: 'final_clash', attacker: 'A', aHand: 'R', bHand: 'R', vfx: 'final_burst', burst: true},
];

function makeBasePose(k, sampleIdle, sampleSprint, speedPerFrame, f) {
  const idle = sampleIdle(f / FPS);
  const sprint = sampleSprint((f / FPS) * 2.1);
  // Active running stride blend whenever moving quickly on ground
  const runW = k.root[1] > 0.03 ? 0 : clamp((speedPerFrame - 0.035) / 0.12, 0, 0.65);

  const thighR = [
    lerp(k.thighR[0], sprint.strideThighR, runW),
    k.thighR[1],
    k.thighR[2],
  ];
  const thighL = [
    lerp(k.thighL[0], sprint.strideThighL, runW),
    k.thighL[1],
    k.thighL[2],
  ];
  const kneeR = lerp(k.kneeR, sprint.strideKneeR, runW);
  const kneeL = lerp(k.kneeL, sprint.strideKneeL, runW);

  // Subtle Quaternius Idle_Loop breathing micro-motion when standing/braced
  const breathW = 1 - runW * 0.7;
  return {
    root: [...k.root],
    yaw: k.yaw,
    sitBlend: 0,
    pelvisOffsetY: k.py + (runW > 0.2 ? Math.abs(Math.sin(f * 0.65)) * 0.025 : 0),
    pelvisOffsetX: 0,
    pelvisYaw: 0,
    torso: [
      k.torso[0] + idle.torsoSway[0] * breathW,
      k.torso[1] + idle.torsoSway[1] * breathW,
      k.torso[2] + idle.torsoSway[2] * breathW,
    ],
    head: [...k.head],
    armR: [...k.armR],
    armL: [...k.armL],
    thighR,
    thighL,
    kneeR,
    kneeL,
  };
}

/** Coordinate-descent optimizer driving defender arm [rx, ry, rz] to meet attacker blade <= 0.03m. */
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
    // Penalize sickle/cleaver clipping into own torso
    const tipDistTorso = defSegs[defSegs.length - 1][1].distanceTo(kin.torsoCenter);
    const selfPen = tipDistTorso < 0.28 ? (0.28 - tipDistTorso) * 8 : 0;
    return hit.dist + 0.008 * reg + selfPen;
  };

  let bestCost = evalCost(best);
  for (const step of [0.12, 0.04, 0.012, 0.003]) {
    let improved = true;
    let guard = 0;
    while (improved && guard < 24) {
      improved = false;
      guard++;
      for (let axis = 0; axis < 3; axis++) {
        for (const dir of [-1, 1]) {
          const cand = [...best];
          cand[axis] = clamp(cand[axis] + dir * step, orig[axis] - 0.75, orig[axis] + 0.75);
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

  return [
    best[0] - orig[0],
    best[1] - orig[1],
    best[2] - orig[2],
  ];
}

function groundPoseToFloor(pose, role, allowHopY) {
  const kin = evalFighterWorldKinematics(pose, role);
  const fixedRootY = allowHopY ? Math.max(pose.root[1], pose.root[1] - kin.soleMinY) : pose.root[1] - kin.soleMinY;
  return {
    ...pose,
    root: [pose.root[0], fixedRootY, pose.root[2]],
  };
}

function resolveFaceState(role, f) {
  const inClash = CONTACT_HOLDS.some((e) => f >= e.contact - 2 && f <= e.holdEnd + 2);
  const inEvasion =
    (role === 'B' && f >= 57 && f <= 64) ||
    (role === 'A' && f >= 155 && f <= 162);
  const inCharge = (f >= 32 && f <= 44) || (f >= 255 && f <= 268);

  const blink = (f % 97 === 41 && !inClash && !inEvasion) ? 'closed' : 'open';
  const preset = inEvasion ? 'surprised' : inClash || inCharge ? 'annoyed' : 'attentive';
  const mouth = inClash || (f >= 263 && f <= 272) ? 'open' : inCharge ? 'slightly_open' : 'closed';
  return {preset, gaze: 'center', blink, mouth};
}

async function main() {
  const gltf = await loadQuaterniusGltf();
  const qSampler = buildQuaterniusSampler(gltf);

  const rawA = [];
  const rawB = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const kA = evalKeyList(KEYS_A, f);
    const kB = evalKeyList(KEYS_B, f);
    const prevKA = evalKeyList(KEYS_A, Math.max(0, f - 1));
    const prevKB = evalKeyList(KEYS_B, Math.max(0, f - 1));
    const spdA = Math.hypot(kA.root[0] - prevKA.root[0], kA.root[2] - prevKA.root[2]);
    const spdB = Math.hypot(kB.root[0] - prevKB.root[0], kB.root[2] - prevKB.root[2]);

    const pA = groundPoseToFloor(makeBasePose(kA, qSampler.sampleIdle, qSampler.sampleSprint, spdA, f), 'A', kA.root[1] > 0.02);
    const pB = groundPoseToFloor(makeBasePose(kB, qSampler.sampleIdle, qSampler.sampleSprint, spdB, f), 'B', kB.root[1] > 0.02);
    rawA.push(pA);
    rawB.push(pB);
  }

  // Solve defender arm deltas at every contact frame & apply smooth feathering
  const deltasA = Array.from({length: TOTAL_FRAMES}, () => ({R: [0, 0, 0], L: [0, 0, 0]}));
  const deltasB = Array.from({length: TOTAL_FRAMES}, () => ({R: [0, 0, 0], L: [0, 0, 0]}));

  for (const evt of CONTACT_HOLDS) {
    const cf = evt.contact;
    // Defender is whichever combatant blocks/meets the incoming attack (for clashes, solve B's arm onto A's blade)
    const defenderIsB = evt.attacker === 'A';
    const handKey = defenderIsB ? evt.bHand : evt.aHand;
    const dEuler = defenderIsB
      ? solveArmToMeetBlade(rawA[cf], 'A', evt.aHand, rawB[cf], 'B', evt.bHand)
      : solveArmToMeetBlade(rawB[cf], 'B', evt.bHand, rawA[cf], 'A', evt.aHand);

    const targetStore = defenderIsB ? deltasB : deltasA;
    for (let f = Math.max(0, cf - 4); f <= Math.min(TOTAL_FRAMES - 1, evt.holdEnd + 5); f++) {
      let w = 1;
      if (f < cf) w = smoothstep((f - (cf - 4)) / 4);
      else if (f > evt.holdEnd) w = 1 - smoothstep((f - evt.holdEnd) / 5);
      // Add steel lock tremor across hitStop frames without losing alignment on exact contactFrame
      const tremor = f > cf && f <= evt.holdEnd ? (f % 2 === 0 ? 0.008 : -0.008) : 0;
      targetStore[f][handKey][0] += dEuler[0] * w + tremor;
      targetStore[f][handKey][1] += dEuler[1] * w;
      targetStore[f][handKey][2] += dEuler[2] * w;
    }
  }

  // Build final grounded frames + bake contact metrics & Phase 4 projectile trajectories
  const frames = [];
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const aPre = {
      ...rawA[f],
      armR: [rawA[f].armR[0] + deltasA[f].R[0], rawA[f].armR[1] + deltasA[f].R[1], rawA[f].armR[2] + deltasA[f].R[2]],
      armL: [rawA[f].armL[0] + deltasA[f].L[0], rawA[f].armL[1] + deltasA[f].L[1], rawA[f].armL[2] + deltasA[f].L[2]],
    };
    const bPre = {
      ...rawB[f],
      armR: [rawB[f].armR[0] + deltasB[f].R[0], rawB[f].armR[1] + deltasB[f].R[1], rawB[f].armR[2] + deltasB[f].R[2]],
      armL: [rawB[f].armL[0] + deltasB[f].L[0], rawB[f].armL[1] + deltasB[f].L[1], rawB[f].armL[2] + deltasB[f].L[2]],
    };
    // Ensure round4 stability
    const cleanPose = (p) => ({
      ...p,
      root: p.root.map(round4),
      yaw: round4(p.yaw),
      pelvisOffsetY: round4(p.pelvisOffsetY),
      torso: p.torso.map(round4),
      head: p.head.map(round4),
      armR: p.armR.map(round4),
      armL: p.armL.map(round4),
      thighR: p.thighR.map(round4),
      thighL: p.thighL.map(round4),
      kneeR: round4(p.kneeR),
      kneeL: round4(p.kneeL),
    });

    const fighterA = cleanPose(aPre);
    const fighterB = cleanPose(bPre);
    const kA = evalFighterWorldKinematics(fighterA, 'A');
    const kB = evalFighterWorldKinematics(fighterB, 'B');

    frames.push({
      frame: f,
      fighterA,
      fighterB,
      faceA: resolveFaceState('A', f),
      faceB: resolveFaceState('B', f),
      anchorAR: [round4(kA.chainAnchorR.x), round4(kA.chainAnchorR.y), round4(kA.chainAnchorR.z)],
      anchorAL: [round4(kA.chainAnchorL.x), round4(kA.chainAnchorL.y), round4(kA.chainAnchorL.z)],
      tipAR: [round4(kA.tipR.x), round4(kA.tipR.y), round4(kA.tipR.z)],
      tipAL: [round4(kA.tipL.x), round4(kA.tipL.y), round4(kA.tipL.z)],
      tipBR: [round4(kB.tipR.x), round4(kB.tipR.y), round4(kB.tipR.z)],
      tipBL: [round4(kB.tipL.x), round4(kB.tipL.y), round4(kB.tipL.z)],
    });
  }

  // Bake exact contact points & measured distances into DUEL_COMBAT_EVENTS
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
      startupFrame: Math.max(0, evt.contact - 8),
      contactFrame: evt.contact,
      holdEndFrame: evt.holdEnd,
      recoveryFrame: Math.min(TOTAL_FRAMES - 1, evt.holdEnd + 6),
      measuredContactPos: [
        round4(hit.midpoint.x),
        round4(hit.midpoint.y),
        round4(hit.midpoint.z),
      ],
      measuredBladeDistM: round4(hit.dist),
      vfx: evt.vfx,
      burst: evt.burst,
    });
  }

  // Also add non-metal combat events: E2a duck_evade (f=60), E5a P1 deflect (f=148), E5b P2 duck_evade (f=158)
  const kB137 = evalFighterWorldKinematics(frames[137].fighterB, 'B');
  const kA148 = evalFighterWorldKinematics(frames[148].fighterA, 'A');
  const p1Start = kB137.tipR;
  const p1End = kA148.weaponSegmentsR[0][0].clone().lerp(kA148.weaponSegmentsR[0][1], 0.55);

  const kB144 = evalFighterWorldKinematics(frames[144].fighterB, 'B');
  const kA158 = evalFighterWorldKinematics(frames[158].fighterA, 'A');
  const p2Start = kB144.tipL;
  const p2Pass = new THREE.Vector3(kA158.headCenter.x - 1.15, kA158.headCenter.y + 0.42, kA158.headCenter.z + 0.06);

  const allEvents = [
    ...eventsOut,
    {
      id: 'E2a',
      kind: 'duck_evade',
      attacker: 'A',
      defender: 'B',
      attackerHand: 'L',
      defenderHand: 'L',
      startupFrame: 52,
      contactFrame: 60,
      holdEndFrame: 61,
      recoveryFrame: 63,
      measuredContactPos: frames[60].tipAL,
      measuredBladeDistM: round4(
        new THREE.Vector3(...frames[60].tipAL).distanceTo(evalFighterWorldKinematics(frames[60].fighterB, 'B').headCenter),
      ),
      vfx: 'evade_whiff',
      burst: false,
    },
    {
      id: 'E5a',
      kind: 'deflect_projectile',
      attacker: 'B',
      defender: 'A',
      attackerHand: 'R',
      defenderHand: 'R',
      startupFrame: 129,
      contactFrame: 148,
      holdEndFrame: 149,
      recoveryFrame: 154,
      measuredContactPos: [round4(p1End.x), round4(p1End.y), round4(p1End.z)],
      measuredBladeDistM: 0.0,
      vfx: 'parry_heavy',
      burst: true,
    },
    {
      id: 'E5b',
      kind: 'duck_evade',
      attacker: 'B',
      defender: 'A',
      attackerHand: 'L',
      defenderHand: 'R',
      startupFrame: 140,
      contactFrame: 158,
      holdEndFrame: 159,
      recoveryFrame: 165,
      measuredContactPos: [round4(kA158.headCenter.x), round4(kA158.headCenter.y + 0.42), round4(kA158.headCenter.z)],
      measuredBladeDistM: 0.42,
      vfx: 'evade_whiff',
      burst: false,
    },
  ].sort((a, b) => a.contactFrame - b.contactFrame || a.id.localeCompare(b.id));

  const projectiles = [
    {
      id: 'P1',
      launchFrame: 137,
      endFrame: 150,
      deflectedAtFrame: 148,
      startPos: [round4(p1Start.x), round4(p1Start.y), round4(p1Start.z)],
      endPos: [round4(p1End.x), round4(p1End.y), round4(p1End.z)],
      tiltZ: -0.34,
    },
    {
      id: 'P2',
      launchFrame: 144,
      endFrame: 165,
      deflectedAtFrame: null,
      startPos: [round4(p2Start.x), round4(p2Start.y), round4(p2Start.z)],
      endPos: [round4(p2Pass.x), round4(p2Pass.y), round4(p2Pass.z)],
      tiltZ: 0.28,
    },
  ];

  // Emit TypeScript module
  const code = `/**
 * AUTO-GENERATED by scripts/build-tengen-duel-timeline.mjs — DO NOT EDIT MANUALLY.
 * Shared 300-frame (10.00s @ 30 FPS) Tengen vs Gyutaro Combat Choreography Data.
 */
import type {MinecraftCharacterPose} from '../characterV1';
import type {ResolvedFaceState} from './facialExpressions';

export type DuelCombatEvent = {
  readonly id: string;
  readonly kind: 'parry' | 'clash' | 'double_lock' | 'final_clash' | 'duck_evade' | 'deflect_projectile';
  readonly attacker: 'A' | 'B';
  readonly defender: 'A' | 'B';
  readonly attackerHand: 'R' | 'L';
  readonly defenderHand: 'R' | 'L';
  readonly startupFrame: number;
  readonly contactFrame: number;
  readonly holdEndFrame: number;
  readonly recoveryFrame: number;
  readonly measuredContactPos: readonly [number, number, number];
  readonly measuredBladeDistM: number;
  readonly vfx: 'parry_heavy' | 'parry_fast' | 'spark_fast' | 'evade_whiff' | 'final_burst';
  readonly burst: boolean;
};

export type DuelProjectileSpec = {
  readonly id: string;
  readonly launchFrame: number;
  readonly endFrame: number;
  readonly deflectedAtFrame: number | null;
  readonly startPos: readonly [number, number, number];
  readonly endPos: readonly [number, number, number];
  readonly tiltZ: number;
};

export type TengenDuelFrameData = {
  readonly frame: number;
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
};

export const TENGEN_DUEL_META = {
  fps: ${FPS},
  durationInFrames: ${TOTAL_FRAMES},
  width: 1920,
  height: 1080,
} as const;

export const DUEL_COMBAT_EVENTS: readonly DuelCombatEvent[] = ${JSON.stringify(allEvents, null, 2)} as const;

export const DUEL_PROJECTILES: readonly DuelProjectileSpec[] = ${JSON.stringify(projectiles, null, 2)} as const;

export const DUEL_FRAMES: readonly TengenDuelFrameData[] = ${JSON.stringify(frames)} as const;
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
