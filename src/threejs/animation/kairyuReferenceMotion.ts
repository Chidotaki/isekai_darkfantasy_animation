import {
  CHARACTER_V1_LOCK,
  MC_PX,
  standingPoseV1,
  type Euler3,
  type MinecraftCharacterPose,
  type Vec3,
} from '../characterV1';
import {computeActualWorldFeet, type ActualFeetFK} from './steppingTurnV5';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smoothstep = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Euler3, b: Euler3, t: number): Euler3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export type SupportPhase = 'both' | 'right' | 'left';

/**
 * Authored key-pose record for reference-driven animation.
 * Every pose explicitly specifies pelvis world position, hip yaw, upper-body orientation,
 * and independent world-space Left & Right foot targets + planted contact flags.
 */
export type AuthoredMotionKey = {
  readonly id: string;
  readonly time: number;
  readonly phase: string;
  readonly label: string;
  /** World-space pelvis center (x, y, z). Standing straight hip height is ~0.6365m for Kairyu. */
  readonly pelvisWorld: Vec3;
  /** Pelvis/hip heading in radians (+pi/2 = +X, 0 = +Z). */
  readonly hipYaw: number;
  readonly torso: Euler3;
  readonly head: Euler3;
  readonly armR: Euler3;
  readonly armL: Euler3;
  /** Independent world-space foot targets (shoe sole bottom-center). */
  readonly footR: Vec3;
  readonly footL: Vec3;
  readonly plantedR: boolean;
  readonly plantedL: boolean;
};

const KAIRYU_SCALE = CHARACTER_V1_LOCK.characters['tachibana-kairyu'].scale; // 1.02
const SEG_LEN = 6.0 * MC_PX * KAIRYU_SCALE; // 0.31824m (thigh = shin = 6px)
const FULL_LEG = 2 * SEG_LEN;               // 0.63648m
const HIP_HALF_W = 2.0 * MC_PX * KAIRYU_SCALE; // 0.10608m

/**
 * Analytical 2-bone leg IK solver for MinecraftSkinCharacter's rigid two-segment leg.
 * Solves exact thigh (pitch, 0, roll) and concealed knee pitch (>= 0) so the shoe sole
 * lands directly on `footTargetWorld` without altering geometry or proportions.
 */
function solveTwoBoneLegIK(
  hipWorld: Vec3,
  footTargetWorld: Vec3,
  hipYaw: number,
): {thigh: Euler3; knee: number} {
  const dx = footTargetWorld[0] - hipWorld[0];
  const dy = footTargetWorld[1] - hipWorld[1];
  const dz = footTargetWorld[2] - hipWorld[2];

  // Rotate world delta into hip-local space (inverse of rotY(hipYaw))
  const c = Math.cos(hipYaw);
  const s = Math.sin(hipYaw);
  const lx = dx * c - dz * s;
  const ly = dy;
  const lz = dx * s + dz * c;

  const rawDist = Math.hypot(lx, ly, lz);
  const dist = clamp(rawDist, 0.12, FULL_LEG - 0.0015);
  const cosHalf = clamp(dist / FULL_LEG, -1, 1);
  const alpha = Math.acos(cosHalf);
  const knee = 2 * alpha;

  // Match Three.js Euler('XYZ'): rotX(pitch) then rotZ(roll)
  // Wait: in Euler('XYZ'), apply X first then Y then Z!
  // After rotX(pitch), v_thigh = dist*(0, -cos(alpha), -sin(alpha)) becomes:
  //   (0, -dist*cos(alpha+pitch), -dist*sin(alpha+pitch)).
  // Wait: we want v_final = (lx, ly, lz) after rotZ(roll) applied to (0, y1, z1):
  //   x' = -y1 * sin(roll) = lx
  //   y' =  y1 * cos(roll) = ly
  //   z' =  z1             = lz
  // Since y1 < 0: let rXY = sqrt(lx^2 + ly^2), so y1 = -rXY!
  // Then roll = atan2(lx, -ly), and (y1, z1) = (-rXY, lz)!
  const rXY = Math.max(1e-5, Math.hypot(lx, ly));
  const roll = clamp(Math.atan2(lx, -ly), -0.45, 0.45);
  const chordPitch = Math.atan2(-lz, rXY);
  const pitch = chordPitch - alpha;

  return {
    thigh: [pitch, 0, roll],
    knee,
  };
}

/**
 * Authored 15-pose storyboard for the 6.0-second KairyuReferenceMotionTest:
 *   0.00–1.50s: Walk forward along +X (2 deliberate steps)
 *   1.50–2.50s: Decelerate (shorter step) & anticipate 90-deg turn toward +Z
 *   2.50–4.00s: Choreographed 90-degree stepping turn (+X -> +Z)
 *   4.00–6.00s: Continue walking smoothly along +Z (2+ continuous steps + settle)
 */
export const KAIRYU_REFERENCE_STORYBOARD: readonly AuthoredMotionKey[] = [
  // === 00:00–00:01.5: WALK FORWARD (+X) ===
  {
    id: 'P01',
    time: 0.0,
    phase: 'WALK FORWARD',
    label: 'Start Contact (R forward, L back)',
    pelvisWorld: [-0.94, 0.606, -0.20],
    hipYaw: Math.PI / 2,
    torso: [0.05, -0.08, -0.02],
    head: [-0.02, 0.05, 0],
    armR: [0.22, 0, 0.07],
    armL: [-0.22, 0, -0.07],
    footR: [-0.82, 0, -0.09],
    footL: [-1.06, 0, -0.31],
    plantedR: true,
    plantedL: true,
  },
  {
    id: 'P02',
    time: 0.36,
    phase: 'WALK FORWARD',
    label: 'Passing (R support, L lifts)',
    pelvisWorld: [-0.78, 0.626, -0.15], // weight shifts over R (-0.09)
    hipYaw: Math.PI / 2 + 0.04,
    torso: [0.04, -0.04, 0.03],
    head: [-0.02, 0.02, -0.01],
    armR: [0.04, 0, 0.07],
    armL: [0.02, 0, -0.07],
    footR: [-0.82, 0, -0.09],
    footL: [-0.76, 0.088, -0.31],
    plantedR: true,
    plantedL: false,
  },
  {
    id: 'P03',
    time: 0.74,
    phase: 'WALK FORWARD',
    label: 'Step 1 Contact (L plants, R push-off)',
    pelvisWorld: [-0.61, 0.602, -0.21],
    hipYaw: Math.PI / 2 - 0.05,
    torso: [0.06, 0.09, 0.02],
    head: [-0.02, -0.05, 0],
    armR: [-0.26, 0, 0.07],
    armL: [0.24, 0, -0.07],
    footR: [-0.82, 0, -0.09],
    footL: [-0.46, 0, -0.31],
    plantedR: true,
    plantedL: true,
  },
  {
    id: 'P04',
    time: 1.12,
    phase: 'WALK FORWARD',
    label: 'Passing (L support, R lifts)',
    pelvisWorld: [-0.45, 0.626, -0.25], // weight shifts over L (-0.31)
    hipYaw: Math.PI / 2 - 0.03,
    torso: [0.04, 0.04, -0.03],
    head: [-0.02, -0.02, 0.01],
    armR: [-0.02, 0, 0.07],
    armL: [0.04, 0, -0.07],
    footR: [-0.44, 0.088, -0.09],
    footL: [-0.46, 0, -0.31],
    plantedR: false,
    plantedL: true,
  },
  {
    id: 'P05',
    time: 1.50,
    phase: 'WALK FORWARD',
    label: 'Step 2 Contact (R plants, L push-off)',
    pelvisWorld: [-0.28, 0.604, -0.19],
    hipYaw: Math.PI / 2 + 0.04,
    torso: [0.05, -0.08, -0.02],
    head: [-0.02, 0.04, 0],
    armR: [0.24, 0, 0.07],
    armL: [-0.24, 0, -0.07],
    footR: [-0.12, 0, -0.09],
    footL: [-0.46, 0, -0.31],
    plantedR: true,
    plantedL: true,
  },

  // === 00:01.5–00:02.5: DECELERATE & ANTICIPATE TURN ===
  {
    id: 'P06',
    time: 1.96,
    phase: 'DECELERATE',
    label: 'Deceleration Passing (R support, head glances +Z)',
    pelvisWorld: [-0.11, 0.624, -0.16],
    hipYaw: Math.PI / 2,
    torso: [0.03, -0.08, 0.02],
    head: [-0.02, -0.24, 0], // head starts looking toward +Z!
    armR: [0.08, 0, 0.07],
    armL: [-0.04, 0, -0.07],
    footR: [-0.12, 0, -0.09],
    footL: [-0.10, 0.068, -0.31],
    plantedR: true,
    plantedL: false,
  },
  {
    id: 'P07',
    time: 2.50,
    phase: 'DECELERATE',
    label: 'Supporting L Established + Turn Anticipation',
    pelvisWorld: [0.04, 0.604, -0.24], // weight settles over supporting Left foot!
    hipYaw: Math.PI / 2 - 0.08,
    torso: [0.03, -0.24, -0.03], // shoulders lead toward +Z
    head: [-0.02, -0.48, 0],     // head clearly looks into +Z
    armR: [0.08, 0, 0.08],
    armL: [-0.06, 0, -0.08],
    footR: [-0.12, 0, -0.09],
    footL: [0.14, 0, -0.31], // shorter braking step (+0.26m ahead of R)
    plantedR: true,
    plantedL: true,
  },

  // === 00:02.5–00:04.0: CHOREOGRAPHED 90-DEGREE STEPPING TURN ===
  {
    id: 'P08',
    time: 2.90,
    phase: 'STEPPING TURN',
    label: 'Free-Foot Lift (L anchored, R steps toward +Z)',
    pelvisWorld: [0.11, 0.622, -0.22], // centered over anchored Left foot
    hipYaw: Math.PI * 0.34, // ~61 deg
    torso: [0.05, -0.28, -0.03],
    head: [-0.02, -0.40, 0],
    armR: [-0.14, 0, 0.09],
    armL: [0.14, 0, -0.08],
    footR: [-0.04, 0.096, -0.01], // Right foot clearly lifts and arcs toward +Z!
    footL: [0.14, 0, -0.31],      // Left foot 100% LOCKED!
    plantedR: false,
    plantedL: true,
  },
  {
    id: 'P09',
    time: 3.28,
    phase: 'STEPPING TURN',
    label: 'R Plants Toward +Z & Weight Transfer (Double Support)',
    pelvisWorld: [0.08, 0.602, -0.10], // weight shifts forward/right onto newly planted R!
    hipYaw: Math.PI * 0.22, // ~40 deg open turned stance
    torso: [0.05, -0.20, 0.03],
    head: [-0.01, -0.22, 0],
    armR: [0.10, 0, 0.08],
    armL: [-0.08, 0, -0.08],
    footR: [0.02, 0, 0.08],  // Right foot firmly planted in new +Z lane!
    footL: [0.14, 0, -0.31], // Left foot still anchored at old spot (double support!)
    plantedR: true,
    plantedL: true,
  },
  {
    id: 'P10',
    time: 3.66,
    phase: 'STEPPING TURN',
    label: 'Trailing L Lifts & Swings Into +Z (R anchored)',
    pelvisWorld: [0.07, 0.624, 0.06], // weight squarely over anchored Right foot!
    hipYaw: Math.PI * 0.06, // ~11 deg
    torso: [0.05, -0.08, 0.03],
    head: [-0.01, -0.06, 0],
    armR: [0.18, 0, 0.07],
    armL: [-0.16, 0, -0.07],
    footR: [0.02, 0, 0.08],  // Right foot 100% LOCKED!
    footL: [0.22, 0.092, 0.04], // Trailing Left foot swings cleanly forward into +Z!
    plantedR: true,
    plantedL: false,
  },
  {
    id: 'P11',
    time: 4.02,
    phase: 'TURN -> WALK',
    label: 'L Plants Forward Along +Z (Continuous Momentum)',
    pelvisWorld: [0.14, 0.604, 0.21],
    hipYaw: -0.04, // ~0 deg facing +Z!
    torso: [0.06, 0.08, -0.02],
    head: [-0.02, -0.04, 0],
    armR: [-0.22, 0, 0.07],
    armL: [0.20, 0, -0.07],
    footR: [0.02, 0, 0.08],
    footL: [0.24, 0, 0.34], // Left foot steps straight into the +Z walk — zero snap!
    plantedR: true,
    plantedL: true,
  },

  // === 00:04.0–00:06.0: CONTINUE WALKING ALONG +Z ===
  {
    id: 'P12',
    time: 4.44,
    phase: 'CONTINUE WALK',
    label: 'Passing Along +Z (L support, R lifts)',
    pelvisWorld: [0.18, 0.626, 0.36], // weight over Left foot (+0.24)
    hipYaw: -0.03,
    torso: [0.04, 0.04, -0.03],
    head: [-0.02, -0.02, 0.01],
    armR: [-0.02, 0, 0.07],
    armL: [0.04, 0, -0.07],
    footR: [0.02, 0.086, 0.38],
    footL: [0.24, 0, 0.34],
    plantedR: false,
    plantedL: true,
  },
  {
    id: 'P13',
    time: 4.86,
    phase: 'CONTINUE WALK',
    label: 'Walk Contact Along +Z (R plants)',
    pelvisWorld: [0.12, 0.604, 0.52],
    hipYaw: 0.04,
    torso: [0.05, -0.08, 0.02],
    head: [-0.02, 0.04, 0],
    armR: [0.22, 0, 0.07],
    armL: [-0.22, 0, -0.07],
    footR: [0.02, 0, 0.68],
    footL: [0.24, 0, 0.34],
    plantedR: true,
    plantedL: true,
  },
  {
    id: 'P14',
    time: 5.34,
    phase: 'CONTINUE WALK',
    label: 'Decelerating Passing (R support, L closes)',
    pelvisWorld: [0.09, 0.624, 0.68],
    hipYaw: 0.02,
    torso: [0.03, -0.03, 0.02],
    head: [-0.02, 0.01, 0],
    armR: [0.06, 0, 0.07],
    armL: [-0.02, 0, -0.07],
    footR: [0.02, 0, 0.68],
    footL: [0.24, 0.062, 0.62],
    plantedR: true,
    plantedL: false,
  },
  {
    id: 'P15',
    time: 5.76,
    phase: 'SETTLE',
    label: 'Final Balanced Stance Along +Z',
    pelvisWorld: [0.13, 0.628, 0.72],
    hipYaw: 0.0,
    torso: [-0.01, 0, 0],
    head: [-0.02, 0, 0],
    armR: [0.04, 0, 0.07],
    armL: [0.04, 0, -0.07],
    footR: [0.02, 0, 0.68],
    footL: [0.24, 0, 0.76],
    plantedR: true,
    plantedL: true,
  },
  {
    id: 'P16',
    time: 6.0,
    phase: 'SETTLE',
    label: 'Calm Hold',
    pelvisWorld: [0.13, 0.630, 0.72],
    hipYaw: 0.0,
    torso: [-0.01, 0, 0],
    head: [-0.02, 0, 0],
    armR: [0.04, 0, 0.07],
    armL: [0.04, 0, -0.07],
    footR: [0.02, 0, 0.68],
    footL: [0.24, 0, 0.76],
    plantedR: true,
    plantedL: true,
  },
];

export type ReferenceMotionEval = {
  readonly pose: MinecraftCharacterPose;
  readonly phase: string;
  readonly label: string;
  readonly support: SupportPhase;
  readonly targetFootR: Vec3;
  readonly targetFootL: Vec3;
  readonly actualFeet: ActualFeetFK;
  readonly plantedR: boolean;
  readonly plantedL: boolean;
  readonly driftRMm: number;
  readonly driftLMm: number;
};

/**
 * Deterministic frame-based evaluator for the authored 6-second reference motion.
 * Interpolates key poses, locks planted foot targets, solves independent 2-bone leg IK
 * for both legs, and returns both the renderable pose and exact 3D FK drift telemetry.
 */
export function evaluateKairyuReferenceMotion(time: number): ReferenceMotionEval {
  const keys = KAIRYU_REFERENCE_STORYBOARD;
  const t = clamp(time, keys[0].time, keys[keys.length - 1].time);

  let idx = keys.length - 1;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].time) {
      idx = i;
      break;
    }
  }
  const a = keys[Math.max(0, idx - 1)];
  const b = keys[idx];
  const rawU = idx === 0 ? 0 : (t - a.time) / Math.max(1e-5, b.time - a.time);
  const s = smoothstep(rawU);

  const pelvisWorld: Vec3 = [
    lerp(a.pelvisWorld[0], b.pelvisWorld[0], s),
    lerp(a.pelvisWorld[1], b.pelvisWorld[1], s),
    lerp(a.pelvisWorld[2], b.pelvisWorld[2], s),
  ];
  const hipYaw = lerp(a.hipYaw, b.hipYaw, s);

  // Lock planted foot targets strictly when both neighboring keys plant the same footprint
  const rLocked = a.plantedR && b.plantedR && Math.hypot(a.footR[0] - b.footR[0], a.footR[2] - b.footR[2]) < 1e-4;
  const lLocked = a.plantedL && b.plantedL && Math.hypot(a.footL[0] - b.footL[0], a.footL[2] - b.footL[2]) < 1e-4;

  const targetFootR: Vec3 = rLocked
    ? a.footR
    : [lerp(a.footR[0], b.footR[0], s), lerp(a.footR[1], b.footR[1], s), lerp(a.footR[2], b.footR[2], s)];
  const targetFootL: Vec3 = lLocked
    ? a.footL
    : [lerp(a.footL[0], b.footL[0], s), lerp(a.footL[1], b.footL[1], s), lerp(a.footL[2], b.footL[2], s)];

  // World-space hip socket positions for Right (-X local) and Left (+X local)
  const cosY = Math.cos(hipYaw);
  const sinY = Math.sin(hipYaw);
  const hipRWorld: Vec3 = [
    pelvisWorld[0] - HIP_HALF_W * cosY,
    pelvisWorld[1],
    pelvisWorld[2] + HIP_HALF_W * sinY,
  ];
  const hipLWorld: Vec3 = [
    pelvisWorld[0] + HIP_HALF_W * cosY,
    pelvisWorld[1],
    pelvisWorld[2] - HIP_HALF_W * sinY,
  ];

  // Independent analytical 2-bone IK for both legs!
  const ikR = solveTwoBoneLegIK(hipRWorld, targetFootR, hipYaw);
  const ikL = solveTwoBoneLegIK(hipLWorld, targetFootL, hipYaw);

  const pelvisOffsetY = pelvisWorld[1] / KAIRYU_SCALE - 12.0 * MC_PX;
  const base = standingPoseV1('tachibana-kairyu', [pelvisWorld[0], 0, pelvisWorld[2]], hipYaw);

  const pose: MinecraftCharacterPose = {
    ...base,
    pelvisOffsetY,
    pelvisOffsetX: 0,
    pelvisYaw: 0,
    torso: lerp3(a.torso, b.torso, s),
    head: lerp3(a.head, b.head, s),
    armR: lerp3(a.armR, b.armR, s),
    armL: lerp3(a.armL, b.armL, s),
    thighR: ikR.thigh,
    thighL: ikL.thigh,
    kneeR: ikR.knee,
    kneeL: ikL.knee,
  };

  const actualFeet = computeActualWorldFeet('tachibana-kairyu', pose);
  const driftRMm = rLocked
    ? Math.hypot(actualFeet.footR[0] - a.footR[0], actualFeet.footR[2] - a.footR[2]) * 1000
    : 0;
  const driftLMm = lLocked
    ? Math.hypot(actualFeet.footL[0] - a.footL[0], actualFeet.footL[2] - a.footL[2]) * 1000
    : 0;

  const support: SupportPhase =
    rLocked && lLocked ? 'both' : rLocked ? 'right' : lLocked ? 'left' : 'both';

  return {
    pose,
    phase: s < 0.5 ? a.phase : b.phase,
    label: s < 0.5 ? a.label : b.label,
    support,
    targetFootR,
    targetFootL,
    actualFeet,
    plantedR: rLocked,
    plantedL: lLocked,
    driftRMm,
    driftLMm,
  };
}
