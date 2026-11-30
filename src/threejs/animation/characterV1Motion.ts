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

/** Piecewise-smooth keyframe curve evaluator for authored poses. */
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

// Restrained, grounded walk curves (u in 0..1 = 2 steps: R contact -> L contact -> R contact).
// Max thigh angle +/-0.28 rad (~16 deg) matches ~0.35m step length so stance foot stays stationary!
const THIGH_R_CYCLE: readonly ScalarKey[] = [
  [0.0, -0.28],  // R heel contact (forward)
  [0.12, -0.17], // Down / weight load
  [0.25, 0.0],   // Passing directly under hip
  [0.38, 0.17],  // Push-off
  [0.5, 0.28],   // Toe-off (back)
  [0.62, 0.10],  // Swing recovery start
  [0.75, -0.12], // Swing passing
  [0.88, -0.31], // High point / reach
  [1.0, -0.28],  // R heel contact
];

const KNEE_R_CYCLE: readonly ScalarKey[] = [
  [0.0, 0.03],   // Straight at contact
  [0.12, 0.12],  // Weight-absorption cushion
  [0.25, 0.03],  // Straight stance passing
  [0.44, 0.06],  // Push-off
  [0.58, 0.34],  // Concealed knee bend for floor clearance
  [0.74, 0.40],  // Peak swing clearance
  [0.90, 0.10],  // Extending for heel contact
  [1.0, 0.03],
];

// Physically coupled pelvis vertical arc: drops on contact/down, rises on passing!
const PELVIS_BOB_CYCLE: readonly ScalarKey[] = [
  [0.0, -0.016],  // Contact
  [0.12, -0.022], // Down / weight absorption
  [0.28, 0.008],  // Passing high point
  [0.5, -0.016],  // L contact
  [0.62, -0.022], // L down
  [0.78, 0.008],  // L passing high point
  [1.0, -0.016],
];

// Lateral weight shift over stance foot: -X = over right leg (0..0.5), +X = over left leg (0.5..1.0)
const PELVIS_SWAY_CYCLE: readonly ScalarKey[] = [
  [0.0, 0.0],
  [0.25, -0.024], // Weight centered over planted right leg
  [0.5, 0.0],
  [0.75, 0.024],  // Weight centered over planted left leg
  [1.0, 0.0],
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
    pelvisOffsetX: 0,
    pelvisYaw: 0,
    torso: [breath * 0.008 + (isKairyu ? -0.01 : 0.015), 0, 0],
    head: [isKairyu ? -0.02 : 0.05 + breath * 0.006, glance, 0],
    armR: [0.04 + breath * 0.012, 0, isKairyu ? 0.08 : 0.05],
    armL: [0.04 + breath * 0.012, 0, isKairyu ? -0.08 : -0.05],
  };
}

/**
 * 2. Grounded walk cycle with full-body weight transfer:
 *    - Restrained thigh swing (+/-0.28 rad) calibrated to step distance to prevent foot sliding
 *    - Lateral pelvis shift over stance leg + hip yaw + shoulder counter-rotation
 *    - Clear Contact -> Down -> Passing -> Recovery rhythm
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

  // Smooth acceleration/deceleration matched to stride phase
  const travel = evalTrack(
    [
      [0.0, 0.0],
      [0.14, 0.10],
      [0.82, 0.90],
      [1.0, 1.0],
    ],
    u,
  );
  const root: Vec3 = [
    lerp(startPos[0], endPos[0], travel),
    lerp(startPos[1], endPos[1], travel),
    lerp(startPos[2], endPos[2], travel),
  ];

  // Clean start/stop envelope so feet plant squarely on first & final step
  const amp = Math.min(smoothstep(u / 0.14), smoothstep((1 - u) / 0.18));
  const phaseR = (travel * cycles) % 1;
  const phaseL = (phaseR + 0.5) % 1;

  const thighR = evalTrack(THIGH_R_CYCLE, phaseR) * amp;
  const thighL = evalTrack(THIGH_R_CYCLE, phaseL) * amp;
  const kneeR = evalTrack(KNEE_R_CYCLE, phaseR) * amp;
  const kneeL = evalTrack(KNEE_R_CYCLE, phaseL) * amp;
  const bob = evalTrack(PELVIS_BOB_CYCLE, phaseR) * amp;
  const swayX = evalTrack(PELVIS_SWAY_CYCLE, phaseR) * amp;

  // Hip yaw follows advancing leg; shoulders/torso counter-rotate naturally
  const pelvisYaw = (thighL - thighR) * 0.16;
  const shoulderCounterYaw = -pelvisYaw * 1.25;
  const torsoRoll = -swayX * 1.4; // subtle counterbalance tilt over stance leg
  const torsoPitch = 0.06 * amp + Math.abs(bob) * 0.4;

  // Restrained arm swing with slight phase lag (follow-through)
  const armPhaseR = (phaseL + 0.92) % 1;
  const armPhaseL = (phaseR + 0.92) % 1;
  const armSwingR = evalTrack(THIGH_R_CYCLE, armPhaseR) * 0.88 * amp;
  const armSwingL = evalTrack(THIGH_R_CYCLE, armPhaseL) * 0.88 * amp;

  const base = standingPoseV1(character, root, yaw);
  return {
    ...base,
    pelvisOffsetY: bob,
    pelvisOffsetX: swayX,
    pelvisYaw,
    torso: [torsoPitch, shoulderCounterYaw, torsoRoll],
    head: [-0.03 * amp, -shoulderCounterYaw * 0.5, -torsoRoll * 0.4],
    armR: [0.04 + armSwingR, 0, 0.07],
    armL: [0.04 + armSwingL, 0, -0.07],
    thighR: [thighR, 0, 0],
    thighL: [thighL, 0, 0],
    kneeR,
    kneeL,
  };
}

/**
 * 3 & 4. Two-step planted-foot pivot turn:
 *    - Head & shoulders lead BEFORE the hips rotate
 *    - Weight shifts onto the planted pivot foot while the free foot steps into the new heading
 *    - Second repositioning step squares both feet cleanly with zero rigid mannequin spinning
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

  // Two discrete yaw pulses synced to the two repositioning steps (NOT uniform rotation!)
  const yawProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.30, 0.0],   // Head & shoulders anticipate while feet stay planted
      [0.64, 0.68],  // Pivot step 1 (around planted right foot)
      [0.72, 0.70],  // Weight transfer onto left foot
      [0.92, 1.0],   // Repositioning step 2 (right foot squares up)
      [1.0, 1.0],
    ],
    u,
  );
  const yaw = lerp(startYaw, endYaw, yawProgress);

  // Head clearly leads the turn first, then aligns smoothly as body catches up
  const headLead =
    evalTrack(
      [
        [0.0, 0.0],
        [0.24, 0.42],
        [0.48, 0.28],
        [0.76, 0.08],
        [1.0, 0.0],
      ],
      u,
    ) * dir;

  // Shoulders/torso follow head and lead hips
  const torsoLead =
    evalTrack(
      [
        [0.0, 0.0],
        [0.16, 0.04],
        [0.34, 0.22],
        [0.66, 0.10],
        [0.90, 0.0],
        [1.0, 0.0],
      ],
      u,
    ) * dir;

  // Step 1 (0.30..0.64): shift weight onto planted Right foot (-X), lift Left foot to step around
  // Step 2 (0.68..0.92): shift weight onto planted Left foot (+X), lift Right foot to square up
  const stepL = Math.sin(clamp01((u - 0.30) / 0.34) * Math.PI);
  const stepR = Math.sin(clamp01((u - 0.68) / 0.24) * Math.PI);

  const weightShiftX = evalTrack(
    [
      [0.0, 0.0],
      [0.26, -0.032], // Load right pivot foot
      [0.58, -0.022],
      [0.70, 0.026],  // Shift onto planted left foot
      [0.88, 0.014],
      [1.0, 0.0],
    ],
    u,
  );

  const pelvisBob = evalTrack(
    [
      [0.0, -0.010],  // Settle from walk
      [0.14, 0.0],
      [0.32, -0.012], // Plant before step 1
      [0.48, 0.005],  // Passing step 1
      [0.66, -0.012], // Land step 1
      [0.80, 0.004],  // Passing step 2
      [0.94, -0.006], // Final settle
      [1.0, 0.0],
    ],
    u,
  );

  const base = standingPoseV1(character, pos, yaw);
  return {
    ...base,
    pelvisOffsetY: pelvisBob,
    pelvisOffsetX: weightShiftX,
    pelvisYaw: 0,
    torso: [0.03 * (stepL + stepR), torsoLead, -weightShiftX * 1.1],
    head: [-0.01, headLead, 0],
    armR: [0.04 + stepL * 0.16 - stepR * 0.12, 0, 0.08],
    armL: [0.04 - stepL * 0.14 + stepR * 0.12, 0, -0.08],
    thighR: [-stepR * 0.24, 0, 0],
    thighL: [-stepL * 0.28, 0, 0],
    kneeR: stepR * 0.32,
    kneeL: stepL * 0.38,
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
 * 5. Physically readable sitting down:
 *    - Stage 1 (0..0.28): Torso hinges noticeably forward (+0.34 rad) while hips push BACKWARD
 *      toward the chair cushion before vertical lowering begins.
 *    - Stage 2 (0.28..0.74): Controlled lowering onto MC_SEAT_TOP_Y as knees bend to 90 deg
 *      with feet planted on y = 0 and arms counterbalancing.
 *    - Stage 3 (0.74..1.0): Pelvis rests on cushion; torso unfolds smoothly to approved V1 seated pose.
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

  const standPos = chairFrontStandPos(chairPos, chairYaw);
  const stand = standingPoseV1(character, standPos, chairYaw);
  const seat = seatedPoseV1(character, chairPos, chairYaw);

  // Hips travel BACKWARD earlier than vertical lowering!
  const hipBack = evalTrack(
    [
      [0.0, 0.0],
      [0.26, 0.42],  // Push hips back toward chair first
      [0.72, 1.0],   // Pelvis directly over cushion
      [1.0, 1.0],
    ],
    u,
  );

  // Vertical lowering & knee flexion follow hip-back initiation
  const sitProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.16, 0.05],  // Brief anticipation bend
      [0.34, 0.24],
      [0.74, 0.98],  // Touchdown on cushion
      [0.84, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  const blended = blendCharacterPoseV1(stand, seat, sitProgress);
  const root: Vec3 = [
    lerp(standPos[0], chairPos[0], hipBack),
    0,
    lerp(standPos[2], chairPos[2], hipBack),
  ];

  // Clear forward torso hinge during lowering, then smooth unfold onto backrest
  const forwardHinge = evalTrack(
    [
      [0.0, 0.0],
      [0.26, 0.34],  // Clear forward counterbalance lean
      [0.58, 0.28],  // Hold lean while lowering hips
      [0.76, 0.14],  // Cushion contact
      [0.94, 0.0],   // Unfold onto backrest (approved V1 seated)
      [1.0, 0.0],
    ],
    u,
  );

  // Arms move slightly forward/down for balance, then settle to approved V1 seated rest
  const armBalance = evalTrack(
    [
      [0.0, 0.0],
      [0.30, -0.22],
      [0.70, -0.10],
      [0.92, 0.0],
      [1.0, 0.0],
    ],
    u,
  );

  const torso: Euler3 = [blended.torso[0] + forwardHinge, blended.torso[1], blended.torso[2]];
  return {
    ...blended,
    root,
    torso,
    head: [blended.head[0] - forwardHinge * 0.55, blended.head[1], blended.head[2]],
    armR: [blended.armR[0] + armBalance, blended.armR[1], blended.armR[2]],
    armL: [blended.armL[0] + armBalance * 0.85, blended.armL[1], blended.armL[2]],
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
 * 7. Physically readable standing up:
 *    - Stage 1 (0..0.32): Pelvis stays on cushion while torso hinges CLEARLY forward (+0.38 rad)
 *      to shift weight over the planted feet; hands press lightly beside thighs.
 *    - Stage 2 (0.32..0.78): Legs extend cleanly, lifting hips AND shifting weight forward
 *      over the feet (root advances to standPos as knees straighten).
 *    - Stage 3 (0.78..1.0): Torso unfolds smoothly to upright balance; arms settle.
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

  const standPos = chairFrontStandPos(chairPos, chairYaw);
  const seat = seatedPoseV1(character, chairPos, chairYaw);
  const stand = standingPoseV1(character, standPos, chairYaw);

  // Stage 1 (0..0.30): STAY SEATED while leaning forward! Stage 2 (0.30..0.78): extend legs & rise!
  const riseProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.30, 0.02],  // Pelvis stays on chair during weight shift
      [0.54, 0.48],  // Mid-squat leg extension
      [0.80, 0.96],  // Legs nearly straight
      [0.92, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  // Hips shift FORWARD over feet as legs drive upward
  const hipForward = evalTrack(
    [
      [0.0, 0.0],
      [0.26, 0.04],
      [0.62, 0.78],  // Weight moves forward over planted feet
      [0.84, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  const blended = blendCharacterPoseV1(seat, stand, riseProgress);
  const root: Vec3 = [
    lerp(chairPos[0], standPos[0], hipForward),
    0,
    lerp(chairPos[2], standPos[2], hipForward),
  ];

  // Strong forward torso lean before lift-off, unfolding upright ONLY after hips rise
  const weightShiftLean = evalTrack(
    [
      [0.0, 0.0],
      [0.30, 0.40],  // Clear forward lean over feet before lift-off
      [0.56, 0.28],  // Still leaning forward while legs extend
      [0.80, 0.08],  // Unfolding upright
      [0.95, 0.0],   // Clean upright settle
      [1.0, 0.0],
    ],
    u,
  );

  // Hands press lightly beside thighs during lift-off, then relax to neutral
  const armPush = evalTrack(
    [
      [0.0, 0.0],
      [0.28, 0.16],
      [0.58, -0.08],
      [0.88, 0.0],
      [1.0, 0.0],
    ],
    u,
  );

  return {
    ...blended,
    root,
    torso: [blended.torso[0] + weightShiftLean, blended.torso[1], blended.torso[2]],
    head: [blended.head[0] - weightShiftLean * 0.60, blended.head[1], blended.head[2]],
    armR: [blended.armR[0] + armPush, blended.armR[1], blended.armR[2]],
    armL: [blended.armL[0] + armPush, blended.armL[1], blended.armL[2]],
  };
}
