/**
 * Phase 8: 12-Second Advanced Multi-Hit Combat Choreography Generator (360 frames @ 30 FPS)
 * Inspired by the 7-hit escalating structure of Dan Heng • Imbibitor Lunae's Fulgurant Leap
 * (3 focused opening strikes -> 3 accelerating Blast combo strikes -> 1 decisive serpentine finisher).
 *
 * Base authored motion: Quaternius Universal Animation Library (CC0 1.0)
 *   - Idle_Loop, Spell_Simple_Enter, Spell_Simple_Idle_Loop, Spell_Simple_Shoot, Spell_Simple_Exit
 * Layered with 5 distinct choreographed Minecraft combat silhouettes, coordinated hip/torso/root
 * momentum, exact foot-floor grounding, and millimeter-accurate Left & Right palm FK.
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
const OUT_TS = path.join(ROOT_DIR, 'src/threejs/animation/advancedCombat12sData.ts');

const MC_PX = 0.052;
const CASTER_SCALE = 1.0;
const CASTER_BASE_X = -2.65;
const CASTER_YAW = Math.PI / 2; // Facing +X toward training target at [+3.0, 0, 0]
const TARGET_ROOT = [3.0, 0, 0.0];

const FPS = 30;
const TOTAL_FRAMES = 360; // 12.00 seconds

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
    pelvisYaw: clamp(eHips.y * 0.45, -0.12, 0.12),
    torso: [
      clamp(eTorso.x * 0.35, -0.08, 0.08),
      clamp(eTorso.y * 0.45, -0.12, 0.12),
      clamp(eTorso.z * 0.25, -0.06, 0.06),
    ],
    head: [
      clamp(eHead.x * 0.28, -0.06, 0.06),
      clamp(eHead.y * 0.35, -0.10, 0.10),
      clamp(eHead.z * 0.20, -0.05, 0.05),
    ],
  };
}

/**
 * Authored key-pose track evaluator (smoothstepped Hermite-like blend between deliberate key poses,
 * zero procedural sine oscillations).
 */
function evalKeyTrack(keys, t) {
  if (t <= keys[0].t) return keys[0];
  if (t >= keys[keys.length - 1].t) return keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const raw = (t - a.t) / Math.max(1e-5, b.t - a.t);
      // Support crisp snap-in easing on attack strike segments
      const ease = b.ease === 'snap' ? Math.pow(smoothstep(raw), 0.72) : b.ease === 'heavy' ? Math.pow(smoothstep(raw), 1.35) : smoothstep(raw);
      return {
        rootX: lerp(a.rootX, b.rootX, ease),
        rootZ: lerp(a.rootZ, b.rootZ, ease),
        pelvisYaw: lerp(a.pelvisYaw, b.pelvisYaw, ease),
        pelvisOffsetX: lerp(a.pelvisOffsetX, b.pelvisOffsetX, ease),
        torso: lerp3(a.torso, b.torso, ease),
        headPitch: lerp(a.headPitch, b.headPitch, ease),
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

// 12-Second 5-Silhouette Choreographic Key Poses (all angles in radians; Minecraft rigid limbs)
const CHOREO_KEYS = [
  // 0.00s: Composed initial stance
  {t: 0.00, rootX: -2.65, rootZ: 0.00, pelvisYaw: -0.06, pelvisOffsetX: 0.00, torso: [0.02, -0.06, 0.00], headPitch: 0.02, armR: [0.06, 0, -0.08], armL: [-0.04, 0, 0.08], thighR: 0.04, kneeR: 0.04, thighL: -0.04, kneeL: 0.04},
  // 0.90s: Deliberate poised shift into martial readiness
  {t: 0.90, rootX: -2.65, rootZ: 0.00, pelvisYaw: -0.14, pelvisOffsetX: -0.015, torso: [0.03, -0.12, -0.02], headPitch: 0.01, armR: [0.22, 0, -0.18], armL: [-0.42, 0, 0.16], thighR: 0.14, kneeR: 0.16, thighL: -0.16, kneeL: 0.12},

  // === SILHOUETTE 1: EMPOWERED ACTIVATION (1.50 - 2.55s) ===
  // 1.55s: Two-handed convergence at chest (gathering lotus aqua energy)
  {t: 1.55, rootX: -2.65, rootZ: 0.00, pelvisYaw: 0.12, pelvisOffsetX: -0.025, torso: [-0.05, 0.18, 0.02], headPitch: -0.04, armR: [-1.18, 0, 0.24], armL: [-1.24, 0, -0.22], thighR: 0.18, kneeR: 0.24, thighL: -0.18, kneeL: 0.18},
  // 2.25s: Rising empowered poise — left hand lifts bright aqua orb high, right arm opens low-back
  {t: 2.25, rootX: -2.62, rootZ: 0.00, pelvisYaw: -0.12, pelvisOffsetX: 0.010, torso: [-0.04, -0.16, -0.03], headPitch: -0.05, armR: [0.36, 0, -0.34], armL: [-1.72, 0, 0.14], thighR: 0.14, kneeR: 0.18, thighL: -0.20, kneeL: 0.16},

  // === SILHOUETTE 2: OPENING STRIKE 1 — HIGH DIAGONAL SWEEP (2.55 - 3.60s, Hit 1) ===
  // 2.78s: Crisp right-shoulder draw-back anticipation
  {t: 2.78, rootX: -2.64, rootZ: 0.02, pelvisYaw: -0.28, pelvisOffsetX: -0.030, torso: [-0.08, -0.40, -0.06], headPitch: 0.02, armR: [-0.72, 0, -0.48], armL: [-1.35, 0, 0.28], thighR: 0.22, kneeR: 0.28, thighL: -0.18, kneeL: 0.16, ease: 'heavy'},
  // 3.04s: DECISIVE diagonal right-hand slash cast (Release 1 at f=89 / 2.97s)
  {t: 3.04, rootX: -2.50, rootZ: -0.02, pelvisYaw: 0.26, pelvisOffsetX: 0.032, torso: [0.14, 0.42, 0.07], headPitch: -0.04, armR: [-1.96, 0, 0.26], armL: [0.48, 0, 0.28], thighR: -0.22, kneeR: 0.18, thighL: 0.26, kneeL: 0.24, ease: 'snap'},
  // 3.45s: Follow-through settle into cross-counter prep
  {t: 3.45, rootX: -2.48, rootZ: -0.02, pelvisYaw: 0.18, pelvisOffsetX: 0.020, torso: [0.08, 0.28, 0.04], headPitch: 0.00, armR: [-1.42, 0, 0.12], armL: [0.22, 0, 0.22], thighR: -0.16, kneeR: 0.16, thighL: 0.20, kneeL: 0.20},

  // === SILHOUETTE 3: TWIN ALTERNATING CROSS-THRUST (3.65 - 5.05s, Hits 2 & 3) ===
  // 3.72s: Left-side coil low
  {t: 3.72, rootX: -2.50, rootZ: -0.04, pelvisYaw: 0.30, pelvisOffsetX: -0.025, torso: [-0.04, 0.44, 0.06], headPitch: 0.03, armR: [0.32, 0, -0.26], armL: [-0.78, 0, 0.46], thighR: -0.18, kneeR: 0.22, thighL: 0.24, kneeL: 0.28, ease: 'heavy'},
  // 3.98s: Sharp Left-hand forward low-to-mid thrust (Release 2 at f=117 / 3.90s)
  {t: 3.98, rootX: -2.38, rootZ: 0.02, pelvisYaw: -0.24, pelvisOffsetX: 0.034, torso: [0.15, -0.36, -0.06], headPitch: -0.03, armR: [0.54, 0, -0.34], armL: [-1.88, 0, 0.08], thighR: 0.24, kneeR: 0.22, thighL: -0.24, kneeL: 0.20, ease: 'snap'},
  // 4.26s: Quick right-hand upper-arc coil
  {t: 4.26, rootX: -2.40, rootZ: 0.03, pelvisYaw: -0.30, pelvisOffsetX: -0.020, torso: [-0.07, -0.42, -0.07], headPitch: 0.00, armR: [-0.88, 0, -0.44], armL: [-1.32, 0, 0.24], thighR: 0.26, kneeR: 0.26, thighL: -0.20, kneeL: 0.18},
  // 4.52s: Crisp Right-hand rising upper-arc flick (Release 3 at f=133 / 4.43s)
  {t: 4.52, rootX: -2.30, rootZ: -0.02, pelvisYaw: 0.24, pelvisOffsetX: 0.030, torso: [0.10, 0.36, 0.05], headPitch: -0.06, armR: [-2.12, 0, 0.14], armL: [0.36, 0, 0.26], thighR: -0.20, kneeR: 0.18, thighL: 0.24, kneeL: 0.22, ease: 'snap'},

  // === SILHOUETTE 4: ACCELERATING BLAST COMBO — WIDE WATER-PARTING SWEEP (5.05 - 7.65s, Hits 4, 5 & 6) ===
  // 5.18s: Compact center gather coil before wide sweep
  {t: 5.18, rootX: -2.34, rootZ: 0.00, pelvisYaw: 0.00, pelvisOffsetX: -0.028, torso: [-0.08, 0.04, 0.00], headPitch: 0.04, armR: [-1.30, 0, 0.32], armL: [-1.30, 0, -0.32], thighR: 0.22, kneeR: 0.30, thighL: -0.22, kneeL: 0.30, ease: 'heavy'},
  // 5.56s: Wide Double-Arm Water-Parting Sweep outward (Releases 4 & 5 at f=165 / 5.50s & f=176 / 5.87s)
  {t: 5.56, rootX: -2.22, rootZ: 0.00, pelvisYaw: -0.18, pelvisOffsetX: 0.035, torso: [0.14, -0.26, -0.04], headPitch: -0.05, armR: [-1.58, 0, -0.68], armL: [-1.58, 0, 0.68], thighR: 0.28, kneeR: 0.22, thighL: -0.26, kneeL: 0.22, ease: 'snap'},
  // 5.95s: Pivot right-side sweep follow-through
  {t: 5.95, rootX: -2.20, rootZ: 0.04, pelvisYaw: 0.28, pelvisOffsetX: 0.025, torso: [0.10, 0.44, 0.06], headPitch: -0.03, armR: [-1.92, 0, 0.18], armL: [-0.95, 0, 0.48], thighR: -0.22, kneeR: 0.20, thighL: 0.28, kneeL: 0.24},
  // 6.42s: High overhead cross-draw anticipation for Hit 6
  {t: 6.42, rootX: -2.26, rootZ: 0.00, pelvisYaw: -0.22, pelvisOffsetX: -0.026, torso: [-0.12, -0.34, -0.05], headPitch: -0.06, armR: [-2.22, 0, -0.28], armL: [-2.18, 0, 0.28], thighR: 0.24, kneeR: 0.28, thighL: -0.20, kneeL: 0.24, ease: 'heavy'},
  // 6.76s: Sharp downward-forward cross release (Release 6 at f=201 / 6.70s)
  {t: 6.76, rootX: -2.14, rootZ: -0.02, pelvisYaw: 0.22, pelvisOffsetX: 0.036, torso: [0.18, 0.32, 0.05], headPitch: 0.02, armR: [-1.38, 0, -0.22], armL: [-1.72, 0, 0.22], thighR: -0.24, kneeR: 0.22, thighL: 0.28, kneeL: 0.26, ease: 'snap'},

  // === SILHOUETTE 5: GRAND FINISHER — DEEP COIL, LUNGE & SERPENTINE RELEASE (7.65 - 9.85s, Hit 7) ===
  // 7.65s: Draw back into deep grounded finisher stance
  {t: 7.65, rootX: -2.32, rootZ: 0.00, pelvisYaw: 0.34, pelvisOffsetX: -0.040, torso: [-0.14, 0.50, 0.08], headPitch: 0.04, armR: [-0.88, 0, 0.22], armL: [-0.92, 0, 0.48], thighR: -0.24, kneeR: 0.38, thighL: 0.28, kneeL: 0.36, ease: 'heavy'},
  // 8.20s: Peak coiled tension (both hands converged back-left holding surging finisher core)
  {t: 8.20, rootX: -2.36, rootZ: -0.04, pelvisYaw: 0.38, pelvisOffsetX: -0.048, torso: [-0.16, 0.54, 0.09], headPitch: 0.05, armR: [-1.12, 0, 0.30], armL: [-1.02, 0, 0.52], thighR: -0.26, kneeR: 0.42, thighL: 0.30, kneeL: 0.40},
  // 8.50s: EXPLOSIVE LUNGE & DECISIVE FORWARD FINISHER RELEASE (Release 7 at f=253 / 8.43s)
  {t: 8.50, rootX: -2.02, rootZ: 0.02, pelvisYaw: -0.32, pelvisOffsetX: 0.045, torso: [0.22, -0.44, -0.08], headPitch: -0.06, armR: [0.68, 0, -0.42], armL: [-1.96, 0, 0.06], thighR: 0.34, kneeR: 0.24, thighL: -0.32, kneeL: 0.28, ease: 'snap'},
  // 9.40s: Weighty follow-through hold watching the serpentine finisher strike
  {t: 9.40, rootX: -2.04, rootZ: 0.02, pelvisYaw: -0.24, pelvisOffsetX: 0.030, torso: [0.14, -0.30, -0.04], headPitch: -0.04, armR: [0.46, 0, -0.28], armL: [-1.74, 0, 0.12], thighR: 0.26, kneeR: 0.20, thighL: -0.24, kneeL: 0.22},

  // === AFTERMATH & NATURAL RECOVERY (9.85 - 12.00s) ===
  // 10.45s: Calm step-back & graceful arm lowering
  {t: 10.45, rootX: -2.38, rootZ: 0.00, pelvisYaw: -0.10, pelvisOffsetX: 0.008, torso: [0.05, -0.10, -0.01], headPitch: 0.00, armR: [0.18, 0, -0.14], armL: [-0.62, 0, 0.18], thighR: 0.10, kneeR: 0.12, thighL: -0.10, kneeL: 0.10},
  // 11.35s: Settled balanced ready stance
  {t: 11.35, rootX: -2.52, rootZ: 0.00, pelvisYaw: -0.04, pelvisOffsetX: 0.00, torso: [0.02, -0.04, 0.00], headPitch: 0.01, armR: [0.06, 0, -0.08], armL: [-0.06, 0, 0.08], thighR: 0.04, kneeR: 0.04, thighL: -0.04, kneeL: 0.04},
  // 12.00s: Composed final idle
  {t: 12.00, rootX: -2.52, rootZ: 0.00, pelvisYaw: -0.04, pelvisOffsetX: 0.00, torso: [0.02, -0.04, 0.00], headPitch: 0.01, armR: [0.06, 0, -0.08], armL: [-0.06, 0, 0.08], thighR: 0.04, kneeR: 0.04, thighL: -0.04, kneeL: 0.04},
];

// 7-Hit Fulgurant Leap-inspired strike schedule (synchronized to exact peak-velocity frames!)
const STRIKE_SCHEDULE = [
  {hit: 1, phase: 'opening', hand: 'R', releaseFrame: 89, impactFrame: 103, arcType: 'diagHigh'},
  {hit: 2, phase: 'opening', hand: 'L', releaseFrame: 117, impactFrame: 130, arcType: 'lowLeft'},
  {hit: 3, phase: 'opening', hand: 'R', releaseFrame: 133, impactFrame: 146, arcType: 'highRight'},
  {hit: 4, phase: 'blast', hand: 'L', releaseFrame: 165, impactFrame: 179, arcType: 'flankLeft'},
  {hit: 5, phase: 'blast', hand: 'R', releaseFrame: 176, impactFrame: 191, arcType: 'flankRight'},
  {hit: 6, phase: 'blast', hand: 'L', releaseFrame: 201, impactFrame: 217, arcType: 'overheadDive'},
  {hit: 7, phase: 'finisher', hand: 'L', releaseFrame: 253, impactFrame: 286, arcType: 'serpentFinisher'},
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
  let minFootYmm = Infinity;
  let maxPalmLSpeed = 0;
  let maxPalmRSpeed = 0;
  let prevPL = null;
  let prevPR = null;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const idleBreath = sampleIdleBase(mixer, root, cIdle, bones, rest, t % cIdle.duration);
    const k = evalKeyTrack(CHOREO_KEYS, t);

    // Blend subtle Quaternius Idle_Loop organic breathing during calm/idle segments
    const idleWeight = 1 - beat(t, 1.1, 1.6) * (1 - beat(t, 10.6, 11.4));
    const pelvisYaw = k.pelvisYaw + idleBreath.pelvisYaw * (0.35 + 0.65 * idleWeight);
    const torso = [
      round4(k.torso[0] + idleBreath.torso[0] * (0.3 + 0.7 * idleWeight)),
      round4(k.torso[1] + idleBreath.torso[1] * (0.3 + 0.7 * idleWeight)),
      round4(k.torso[2] + idleBreath.torso[2] * (0.3 + 0.7 * idleWeight)),
    ];
    // Head stays locked toward target (+X) by counter-rotating against torso & hip yaw
    const headYaw = clamp(-(torso[1] + pelvisYaw * 0.35) * 0.84 + idleBreath.head[1] * 0.25, -0.52, 0.52);
    const head = [round4(k.headPitch + idleBreath.head[0] * 0.3), round4(headYaw), round4(idleBreath.head[2] * 0.25)];

    // Ground lowest shoe flush at y = 0.000m (zero floor clipping, zero floating)
    const pelvisBase = 12.0 * MC_PX;
    const rawR = computeMcFootLocal(k.thighR, -0.05, k.kneeR, pelvisBase, -1, CASTER_SCALE);
    const rawL = computeMcFootLocal(k.thighL, 0.05, k.kneeL, pelvisBase, +1, CASTER_SCALE);
    const lowestY = Math.min(rawR.y, rawL.y);
    const pelvisOffsetY = round4(-lowestY / CASTER_SCALE);

    const pelvisY = pelvisBase + pelvisOffsetY;
    const footR = computeMcFootLocal(k.thighR, -0.05, k.kneeR, pelvisY, -1, CASTER_SCALE);
    const footL = computeMcFootLocal(k.thighL, 0.05, k.kneeL, pelvisY, +1, CASTER_SCALE);
    minFootYmm = Math.min(minFootYmm, footR.y * 1000, footL.y * 1000);

    const rootPos = [round4(k.rootX), 0, round4(k.rootZ)];
    const finalPose = {
      frame: f,
      time: round4(t),
      root: rootPos,
      yaw: round4(CASTER_YAW),
      sitBlend: 0,
      pelvisOffsetY,
      pelvisOffsetX: round4(k.pelvisOffsetX),
      pelvisYaw: round4(pelvisYaw),
      torso,
      head,
      armR: k.armR.map(round4),
      armL: k.armL.map(round4),
      thighR: [round4(k.thighR), 0, -0.05],
      thighL: [round4(k.thighL), 0, 0.05],
      kneeR: round4(k.kneeR),
      kneeL: round4(k.kneeL),
    };

    const pL = computePalmWorldPos(finalPose, rootPos, CASTER_YAW, CASTER_SCALE, +1);
    const pR = computePalmWorldPos(finalPose, rootPos, CASTER_YAW, CASTER_SCALE, -1);
    if (prevPL) maxPalmLSpeed = Math.max(maxPalmLSpeed, pL.distanceTo(prevPL) * FPS);
    if (prevPR) maxPalmRSpeed = Math.max(maxPalmRSpeed, pR.distanceTo(prevPR) * FPS);
    prevPL = pL.clone();
    prevPR = pR.clone();

    frames.push({
      ...finalPose,
      palmLWorldPos: [round4(pL.x), round4(pL.y), round4(pL.z)],
      palmRWorldPos: [round4(pR.x), round4(pR.y), round4(pR.z)],
    });
  }

  // Enrich strike schedule with exact world-space origin palm positions at releaseFrame
  const strikesWithOrigin = STRIKE_SCHEDULE.map((s) => {
    const fr = frames[s.releaseFrame];
    return {
      ...s,
      releaseTime: round4(s.releaseFrame / FPS),
      impactTime: round4(s.impactFrame / FPS),
      originPos: s.hand === 'L' ? fr.palmLWorldPos : fr.palmRWorldPos,
    };
  });

  const tsContent = `/**
 * AUTO-GENERATED Phase 8: 12-Second Advanced Multi-Hit Combat Data (360 frames @ 30 FPS)
 * Base authored motion: Quaternius Universal Animation Library (CC0 1.0) Idle_Loop
 * Layered with 5 distinct choreographed Minecraft combat silhouettes & 7-hit Fulgurant Leap pacing.
 * Generator: scripts/retarget-advanced-combat-12s.mjs
 */
import type {MinecraftCharacterPose, Vec3} from '../characterV1';

export type AdvancedCombat12sFrame = {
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
};

export type CombatStrikeSpec = {
  readonly hit: number;
  readonly phase: 'opening' | 'blast' | 'finisher';
  readonly hand: 'L' | 'R';
  readonly releaseFrame: number;
  readonly impactFrame: number;
  readonly releaseTime: number;
  readonly impactTime: number;
  readonly arcType: string;
  readonly originPos: Vec3;
};

export const ADVANCED_COMBAT_12S_METRICS = {
  fps: ${FPS},
  totalFrames: ${TOTAL_FRAMES},
  durationSec: 12.0,
  targetRoot: [${TARGET_ROOT.join(', ')}] as const,
  minFootYmm: ${round3(minFootYmm)},
  maxPalmLSpeedMs: ${round3(maxPalmLSpeed)},
  maxPalmRSpeedMs: ${round3(maxPalmRSpeed)},
  totalHits: ${strikesWithOrigin.length},
} as const;

export const ADVANCED_COMBAT_STRIKES: readonly CombatStrikeSpec[] = ${JSON.stringify(strikesWithOrigin, null, 2)};

export const ADVANCED_COMBAT_12S_FRAMES: readonly AdvancedCombat12sFrame[] = ${JSON.stringify(frames)};

export function getAdvancedCombatPose(frameIndex: number): MinecraftCharacterPose {
  const idx = Math.max(0, Math.min(ADVANCED_COMBAT_12S_FRAMES.length - 1, Math.round(frameIndex)));
  const f = ADVANCED_COMBAT_12S_FRAMES[idx];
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

export function getAdvancedCombatFrame(frameIndex: number): AdvancedCombat12sFrame {
  const idx = Math.max(0, Math.min(ADVANCED_COMBAT_12S_FRAMES.length - 1, Math.round(frameIndex)));
  return ADVANCED_COMBAT_12S_FRAMES[idx];
}
`;

  fs.writeFileSync(OUT_TS, tsContent, 'utf8');
  console.log(
    JSON.stringify(
      {
        outFile: OUT_TS,
        minFootYmm: round3(minFootYmm),
        maxPalmLSpeedMs: round3(maxPalmLSpeed),
        maxPalmRSpeedMs: round3(maxPalmRSpeed),
        strikes: strikesWithOrigin.map((s) => ({
          hit: s.hit,
          phase: s.phase,
          hand: s.hand,
          releaseF: s.releaseFrame,
          impactF: s.impactFrame,
          originPos: s.originPos,
        })),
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
