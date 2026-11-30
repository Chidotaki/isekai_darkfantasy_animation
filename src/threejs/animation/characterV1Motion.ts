import {
  blendCharacterPoseV1,
  seatedPoseV1,
  standingPoseV1,
  type CharacterV1Id,
  type Euler3,
  type MinecraftCharacterPose,
  type Vec3,
} from '../characterV1';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
const smootherstep = (v: number) => {
  const t = clamp01(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type ScalarKey = readonly [number, number];

/** Piecewise-smooth keyframe curve evaluator for authored poses (not raw sine loops). */
function evalTrack(keys: readonly ScalarKey[], u: number): number {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (u <= t1) {
      const [t0, v0] = keys[i - 1];
      return lerp(v0, v1, smoothstep((u - t0) / Math.max(1e-5, t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}

// Authored 1-stride walk curves (u in 0..1 = full 2-step cycle: R contact -> L contact -> R contact)
// Contact (0.0), Down (0.12), Passing (0.25), High (0.38), Contact (0.50), ...
const THIGH_R_CYCLE: readonly ScalarKey[] = [
  [0.0, -0.36],  // R heel contact (forward)
  [0.12, -0.22], // Down / load
  [0.25, 0.02],  // Passing under hip
  [0.38, 0.24],  // Push-off
  [0.5, 0.34],   // Toe-off (back)
  [0.62, 0.14],  // Swing start
  [0.75, -0.16], // Swing passing
  [0.88, -0.40], // High reach
  [1.0, -0.36],  // R heel contact
];

const KNEE_R_CYCLE: readonly ScalarKey[] = [
  [0.0, 0.04],   // Nearly straight at contact
  [0.12, 0.10],  // Subtle weight cushion
  [0.25, 0.04],  // Straight stance passing
  [0.42, 0.06],  // Push-off
  [0.58, 0.36],  // Swing knee lift (concealed)
  [0.72, 0.44],  // Peak swing clearance
  [0.88, 0.14],  // Extending for contact
  [1.0, 0.04],
];

const PELVIS_BOB_CYCLE: readonly ScalarKey[] = [
  [0.0, -0.008],
  [0.12, -0.016], // Down / weight transfer
  [0.28, 0.006],  // Passing peak
  [0.5, -0.008],
  [0.62, -0.016], // Second down
  [0.78, 0.006],  // Second passing peak
  [1.0, -0.008],
];

/** 1. Subtle, natural standing idle with breathing & restrained head glance. */
export function idleStandingV1(
  character: CharacterV1Id,
  time: number,
  root: Vec3,
  yaw: number,
): MinecraftCharacterPose {
  const base = standingPoseV1(character, root, yaw);
  const isKairyu = character === 'tachibana-kairyu';
  const breath = Math.sin(time * 2.1 + (isKairyu ? 0.6 : 0));
  const glance = evalTrack(
    [
      [0.0, 0],
      [0.6, isKairyu ? 0.08 : -0.05],
      [1.3, isKairyu ? 0.10 : -0.07],
      [2.0, 0],
    ],
    time % 2.4,
  );
  return {
    ...base,
    pelvisOffsetY: breath * 0.003,
    torso: [breath * 0.008 + (isKairyu ? -0.01 : 0.015), 0, 0],
    head: [isKairyu ? -0.02 : 0.05 + breath * 0.006, glance, 0],
    armR: [0.04 + breath * 0.012, 0, isKairyu ? 0.08 : 0.05],
    armL: [0.04 + breath * 0.012, 0, isKairyu ? -0.08 : -0.05],
  };
}

/**
 * 2. Authored walk segment with synchronized root displacement & stance leg speed
 *    (minimizing foot sliding), concealed knee flexion, and smooth start/stop envelopes.
 */
export function walkSegmentV1(
  character: CharacterV1Id,
  time: number,
  opts: {
    startPos: Vec3;
    endPos: Vec3;
    startTime: number;
    endTime: number;
    yaw: number;
    cycles?: number;
  },
): MinecraftCharacterPose {
  const {startPos, endPos, startTime, endTime, yaw, cycles = 2.0} = opts;
  const dur = Math.max(0.01, endTime - startTime);
  const u = clamp01((time - startTime) / dur);

  // Smooth acceleration on first 18%, steady cruise, smooth deceleration on last 22%
  const travel = evalTrack(
    [
      [0.0, 0.0],
      [0.18, 0.13],
      [0.78, 0.87],
      [1.0, 1.0],
    ],
    u,
  );
  const root: Vec3 = [
    lerp(startPos[0], endPos[0], travel),
    lerp(startPos[1], endPos[1], travel),
    lerp(startPos[2], endPos[2], travel),
  ];

  // Envelope ramps limb swing cleanly at start and settles to 0 at stop
  const amp = Math.min(smoothstep(u / 0.16), smoothstep((1 - u) / 0.2));
  const phaseR = (travel * cycles) % 1;
  const phaseL = (phaseR + 0.5) % 1;

  const thighR = evalTrack(THIGH_R_CYCLE, phaseR) * amp;
  const thighL = evalTrack(THIGH_R_CYCLE, phaseL) * amp;
  const kneeR = evalTrack(KNEE_R_CYCLE, phaseR) * amp;
  const kneeL = evalTrack(KNEE_R_CYCLE, phaseL) * amp;
  const bob = evalTrack(PELVIS_BOB_CYCLE, phaseR) * amp;

  // Counter-swinging arms with subtle phase lag for follow-through
  const armPhaseR = (phaseL + 0.94) % 1;
  const armPhaseL = (phaseR + 0.94) % 1;
  const armSwingR = evalTrack(THIGH_R_CYCLE, armPhaseR) * 0.9 * amp;
  const armSwingL = evalTrack(THIGH_R_CYCLE, armPhaseL) * 0.9 * amp;

  // Subtle torso forward lean & counter-yaw
  const torsoYaw = (thighL - thighR) * 0.12;
  const torsoPitch = 0.055 * amp;

  const base = standingPoseV1(character, root, yaw);
  return {
    ...base,
    pelvisOffsetY: bob,
    torso: [torsoPitch, torsoYaw, (thighR - thighL) * 0.03],
    head: [-0.02 * amp, -torsoYaw * 0.6, 0],
    armR: [0.04 + armSwingR, 0, 0.07],
    armL: [0.04 + armSwingL, 0, -0.07],
    thighR: [thighR, 0, 0],
    thighL: [thighL, 0, 0],
    kneeR,
    kneeL,
  };
}

/**
 * 3 & 4. Controlled deceleration settle + head-led stepping turn (never a rigid mannequin spin).
 */
export function stopAndTurnV1(
  character: CharacterV1Id,
  time: number,
  opts: {
    pos: Vec3;
    startYaw: number;
    endYaw: number;
    startTime: number;
    endTime: number;
  },
): MinecraftCharacterPose {
  const {pos, startYaw, endYaw, startTime, endTime} = opts;
  const u = clamp01((time - startTime) / Math.max(0.01, endTime - startTime));
  const deltaYaw = endYaw - startYaw;
  const dir = Math.sign(deltaYaw) || 1;

  // Brief settle (0..0.18), head leads (0.14..0.45), body turns on stepping feet (0.22..0.82), settle (0.82..1.0)
  const bodyTurn = smootherstep((u - 0.22) / 0.60);
  const yaw = lerp(startYaw, endYaw, bodyTurn);

  // Head anticipates the turn, then aligns cleanly
  const headLead =
    evalTrack(
      [
        [0.0, 0],
        [0.24, 0.28],
        [0.52, 0.18],
        [0.82, 0.04],
        [1.0, 0],
      ],
      u,
    ) * dir;

  // Torso slightly leads hips during turn
  const torsoLead =
    evalTrack(
      [
        [0.0, 0],
        [0.32, 0.14],
        [0.72, 0.06],
        [1.0, 0],
      ],
      u,
    ) * dir;

  // Two small stepping foot lifts during the turn so feet pivot naturally instead of skating
  const step1 = Math.sin(clamp01((u - 0.24) / 0.30) * Math.PI);
  const step2 = Math.sin(clamp01((u - 0.54) / 0.30) * Math.PI);
  const settleDip = evalTrack(
    [
      [0.0, -0.008],
      [0.14, 0.0],
      [0.39, -0.010],
      [0.69, -0.008],
      [0.9, -0.003],
      [1.0, 0.0],
    ],
    u,
  );

  const base = standingPoseV1(character, pos, yaw);
  return {
    ...base,
    pelvisOffsetY: settleDip,
    torso: [0.02 * (step1 + step2), torsoLead, 0],
    head: [-0.01, headLead, 0],
    armR: [0.04 - step1 * 0.12 + step2 * 0.08, 0, 0.08],
    armL: [0.04 + step1 * 0.08 - step2 * 0.12, 0, -0.08],
    thighR: [-step1 * 0.20, 0, 0],
    thighL: [-step2 * 0.18, 0, 0],
    kneeR: step1 * 0.28,
    kneeL: step2 * 0.24,
  };
}

/** Computes the clean standing root position in front of a chair (zero cushion clipping). */
export function chairFrontStandPos(chairPos: Vec3, chairYaw: number, clearance = 0.28): Vec3 {
  return [
    chairPos[0] + Math.sin(chairYaw) * clearance,
    chairPos[1],
    chairPos[2] + Math.cos(chairYaw) * clearance,
  ];
}

/**
 * 5. Sitting down: anticipation forward lean -> controlled hip/knee lowering -> backrest settle.
 *    Starts standing clearly in front of the chair cushion (zero clipping) and lands in approved V1 seated pose.
 */
export function sitDownV1(
  character: CharacterV1Id,
  time: number,
  opts: {
    chairPos: Vec3;
    chairYaw: number;
    startTime: number;
    endTime: number;
  },
): MinecraftCharacterPose {
  const {chairPos, chairYaw, startTime, endTime} = opts;
  const u = clamp01((time - startTime) / Math.max(0.01, endTime - startTime));

  const stand = standingPoseV1(character, chairFrontStandPos(chairPos, chairYaw), chairYaw);
  const seat = seatedPoseV1(character, chairPos, chairYaw);

  // Controlled sitBlend curve: slight anticipation pause, smooth controlled lowering, clean settle
  const sitProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.16, 0.06],
      [0.76, 0.96],
      [0.92, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  const blended = blendCharacterPoseV1(stand, seat, sitProgress);

  // Forward torso balance lean during lowering, easing smoothly back onto the backrest
  const balanceLean = evalTrack(
    [
      [0.0, 0.0],
      [0.24, 0.18],
      [0.58, 0.14],
      [0.84, 0.02],
      [1.0, 0.0],
    ],
    u,
  );

  // Subtle counter-balance arm motion as body lowers
  const armCounter = evalTrack(
    [
      [0.0, 0.0],
      [0.35, -0.14],
      [0.78, -0.04],
      [1.0, 0.0],
    ],
    u,
  );

  const torso: Euler3 = [blended.torso[0] + balanceLean, blended.torso[1], blended.torso[2]];
  return {
    ...blended,
    torso,
    head: [blended.head[0] - balanceLean * 0.35, blended.head[1], blended.head[2]],
    armR: [blended.armR[0] + armCounter, blended.armR[1], blended.armR[2]],
    armL: [blended.armL[0] + armCounter * 0.8, blended.armL[1], blended.armL[2]],
  };
}

/** 6. Calm seated idle preserving the approved V1 seated silhouette. */
export function sitIdleV1(
  character: CharacterV1Id,
  time: number,
  chairPos: Vec3,
  chairYaw: number,
): MinecraftCharacterPose {
  const base = seatedPoseV1(character, chairPos, chairYaw);
  const breath = Math.sin(time * 2.0);
  return {
    ...base,
    torso: [base.torso[0] + breath * 0.006, base.torso[1], base.torso[2]],
    head: [base.head[0] + breath * 0.005, base.head[1], base.head[2]],
  };
}

/**
 * 7. Standing up: forward weight shift over planted feet -> smooth leg extension -> upright settle.
 */
export function standUpV1(
  character: CharacterV1Id,
  time: number,
  opts: {
    chairPos: Vec3;
    chairYaw: number;
    startTime: number;
    endTime: number;
  },
): MinecraftCharacterPose {
  const {chairPos, chairYaw, startTime, endTime} = opts;
  const u = clamp01((time - startTime) / Math.max(0.01, endTime - startTime));

  const seat = seatedPoseV1(character, chairPos, chairYaw);
  const stand = standingPoseV1(character, chairFrontStandPos(chairPos, chairYaw), chairYaw);

  // Anticipation (0..0.24): lean forward BEFORE lifting off seat; Rise (0.24..0.82); Settle (0.82..1.0)
  const riseProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.24, 0.04],
      [0.80, 0.97],
      [0.94, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  const blended = blendCharacterPoseV1(seat, stand, riseProgress);

  const weightShiftLean = evalTrack(
    [
      [0.0, 0.0],
      [0.24, 0.24], // Strong forward weight shift over feet before lifting
      [0.54, 0.16],
      [0.84, 0.02],
      [1.0, 0.0],
    ],
    u,
  );

  const armPush = evalTrack(
    [
      [0.0, 0.0],
      [0.24, 0.12], // Hands press lightly beside thighs for lift
      [0.58, -0.06],
      [0.88, 0.0],
      [1.0, 0.0],
    ],
    u,
  );

  return {
    ...blended,
    torso: [blended.torso[0] + weightShiftLean, blended.torso[1], blended.torso[2]],
    head: [blended.head[0] - weightShiftLean * 0.45, blended.head[1], blended.head[2]],
    armR: [blended.armR[0] + armPush, blended.armR[1], blended.armR[2]],
    armL: [blended.armL[0] + armPush, blended.armL[1], blended.armL[2]],
  };
}
