import {
  blendCharacterPoseV1,
  CHARACTER_V1_LOCK,
  MC_PX,
  seatedPoseV1,
  standingPoseV1,
  type CharacterV1Id,
  type Euler3,
  type MinecraftCharacterPose,
  type Vec3,
} from '../characterV1';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smoothstep = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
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
 * 2. V3 World-Space Foot-Planted Walk Solver:
 *    - Solves stance thigh angle directly from `asin((rootDist - plantedFootDist) / legLen)`
 *      so every planted foot stays STATIONARY in world space during its contact phase.
 *    - Computes exact inverted-pendulum pelvis drop `legLen * (cos(theta) - 1)` so planted
 *      feet never sink or float.
 *    - Includes a natural deceleration closing step so stopping never freezes mid-stride.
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
    steps?: number;
  },
): MinecraftCharacterPose {
  const {startPos, endPos, startTime, endTime, yaw, steps = 4} = opts;
  const dur = Math.max(0.01, endTime - startTime);
  const u = clamp01((time - startTime) / dur);

  const dxTotal = endPos[0] - startPos[0];
  const dzTotal = endPos[2] - startPos[2];
  const totalDist = Math.hypot(dxTotal, dzTotal);
  const dirX = totalDist > 1e-5 ? dxTotal / totalDist : Math.sin(yaw);
  const dirZ = totalDist > 1e-5 ? dzTotal / totalDist : Math.cos(yaw);

  const charScale = CHARACTER_V1_LOCK.characters[character].scale;
  const legLen = 12.0 * MC_PX * charScale; // ~0.6365m for Kairyu

  // Total step slots = `steps` full strides + 1 short closing step to bring trailing foot square
  const totalSlots = steps + 1;
  const stepDist = totalDist / steps;

  // Map normalized time u -> continuous slot progress (ease in on step 0, decelerate on closing step)
  const slotTime = evalTrack(
    [
      [0.0, 0.0],
      [0.18, 0.85],
      [0.78, steps - 0.15],
      [0.92, steps + 0.65],
      [1.0, totalSlots],
    ],
    u,
  );
  const slotIdx = Math.min(totalSlots - 1, Math.floor(slotTime));
  const s = clamp01(slotTime - slotIdx);

  // Alternate swing leg: even slots swing Right foot, odd slots swing Left foot
  const rightSwings = slotIdx % 2 === 0;
  const isFirst = slotIdx === 0;
  const isClosing = slotIdx === steps;

  // World distances (along walk axis) of stance foot (FIXED during this slot!) and swing foot
  const stanceFootDist = isFirst ? 0 : isClosing ? totalDist : slotIdx * stepDist;
  const swingFromDist = isFirst ? 0 : (slotIdx - 1) * stepDist;
  const swingToDist = isClosing ? totalDist : Math.min(totalDist, (slotIdx + 1) * stepDist);

  // Root advances smoothly across the planted stance foot
  const rootFrom = isFirst ? 0 : isClosing ? totalDist - stepDist * 0.35 : (slotIdx - 0.35) * stepDist;
  const rootTo = isClosing ? totalDist : Math.min(totalDist, (slotIdx + 0.65) * stepDist);
  const rootDist = lerp(rootFrom, rootTo, smoothstep(s));

  const root: Vec3 = [
    startPos[0] + dirX * rootDist,
    0,
    startPos[2] + dirZ * rootDist,
  ];

  // EXACT stance-leg angle locking the planted foot at `stanceFootDist`!
  // Positive thigh pitch moves foot backward (-Z local); negative moves foot forward (+Z local).
  const stanceOffset = rootDist - stanceFootDist;
  const stanceThigh = Math.asin(clamp(stanceOffset / legLen, -0.42, 0.42));
  const stanceKnee = evalTrack(
    [
      [0.0, 0.05],
      [0.20, 0.12], // Weight-load cushion
      [0.55, 0.03], // Straight passing
      [1.0, 0.06],
    ],
    s,
  );

  // Swing foot travels smoothly from `swingFromDist` to `swingToDist` with clear knee lift & reach
  const swingFootDist = lerp(swingFromDist, swingToDist, smoothstep(s));
  const swingOffset = rootDist - swingFootDist;
  const swingThighBase = Math.asin(clamp(swingOffset / legLen, -0.45, 0.45));
  const swingLiftReach = evalTrack(
    [
      [0.0, 0.0],
      [0.25, -0.06],
      [0.65, -0.10], // Forward reach before heel contact
      [0.92, -0.02],
      [1.0, 0.0],
    ],
    s,
  );
  const swingThigh = swingThighBase + swingLiftReach;
  const swingKnee =
    evalTrack(
      [
        [0.0, 0.08],  // Push-off
        [0.28, 0.42], // Passing clearance lift (concealed)
        [0.60, 0.36],
        [0.88, 0.08], // Extending for heel contact
        [1.0, 0.04],
      ],
      s,
    ) * (isClosing ? 0.65 : 1.0);

  const thighR = rightSwings ? swingThigh : stanceThigh;
  const thighL = rightSwings ? stanceThigh : swingThigh;
  const kneeR = rightSwings ? swingKnee : stanceKnee;
  const kneeL = rightSwings ? stanceKnee : swingKnee;

  // Inverted-pendulum vertical pelvis height (keeps planted shoe sole flush on y = 0!)
  const pendulumDrop = (legLen * (Math.cos(stanceThigh) - 1)) / charScale;
  const weightDip = -Math.sin(s * Math.PI) * (isClosing ? 0.005 : 0.009);
  const pelvisOffsetY = pendulumDrop + weightDip;

  // Lateral weight shift onto the planted stance leg (+X = Left stance, -X = Right stance)
  const stanceSide = rightSwings ? 1 : -1;
  const swayEnvelope = Math.sin(s * Math.PI) * (isClosing ? 0.5 : 1.0);
  const pelvisOffsetX = stanceSide * 0.026 * swayEnvelope;

  // Coordinated hip yaw, shoulder counter-rotation, torso lean, and restrained arm swing
  const pelvisYaw = (thighL - thighR) * 0.22;
  const torsoYaw = -pelvisYaw * 1.25;
  const torsoRoll = -pelvisOffsetX * 1.3;
  const moveAmp = Math.min(smoothstep(u / 0.12), smoothstep((1 - u) / 0.18));
  const torsoPitch = 0.055 * moveAmp;

  const armR = 0.04 + thighL * 0.82;
  const armL = 0.04 + thighR * 0.82;

  const base = standingPoseV1(character, root, yaw);
  return {
    ...base,
    pelvisOffsetY,
    pelvisOffsetX,
    pelvisYaw,
    torso: [torsoPitch, torsoYaw, torsoRoll],
    head: [-0.025 * moveAmp, -torsoYaw * 0.55, -torsoRoll * 0.4],
    armR: [armR, 0, 0.07],
    armL: [armL, 0, -0.07],
    thighR: [thighR, 0, 0],
    thighL: [thighL, 0, 0],
    kneeR,
    kneeL,
  };
}

/**
 * 3 & 4. V3 True Planted-Foot Pivot Turn:
 *    - Never rotates uniformly around the center root!
 *    - Stage 1 (0..0.28): Head & shoulders anticipate BEFORE feet move.
 *    - Stage 2 (0.28..0.64): Right foot stays FIXED in world space as the pivot anchor while
 *      root orbits around it and Left foot lifts & steps into the new heading.
 *    - Stage 3 (0.64..0.94): Left foot becomes the FIXED world-space anchor while Right foot
 *      lifts & squares up beside it.
 *    - Stage 4 (0.94..1.0): Clean balanced standing settle.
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

  const charScale = CHARACTER_V1_LOCK.characters[character].scale;
  const footHalfW = 2.0 * MC_PX * charScale; // ~0.106m from center to each foot

  const midYaw = lerp(startYaw, endYaw, 0.65);

  // World position of Right foot (-X local) at startYaw:
  // Local (-footHalfW, 0, 0) rotated by yaw -> (-cos(yaw)*footHalfW, 0, +sin(yaw)*footHalfW)
  const pivotRX = pos[0] - Math.cos(startYaw) * footHalfW;
  const pivotRZ = pos[2] + Math.sin(startYaw) * footHalfW;

  // Root at end of Step 1 (after orbiting around fixed Right foot to midYaw):
  const midRootX = pivotRX + Math.cos(midYaw) * footHalfW;
  const midRootZ = pivotRZ - Math.sin(midYaw) * footHalfW;

  // World position of Left foot (+X local) when it plants at midYaw:
  const pivotLX = midRootX + Math.cos(midYaw) * footHalfW;
  const pivotLZ = midRootZ - Math.sin(midYaw) * footHalfW;

  let yaw = startYaw;
  let rootX = pos[0];
  let rootZ = pos[2];

  if (u < 0.28) {
    yaw = startYaw;
    rootX = pos[0];
    rootZ = pos[2];
  } else if (u < 0.64) {
    // Step 1: orbit cleanly around FIXED Right foot
    const s1 = smoothstep((u - 0.28) / 0.36);
    yaw = lerp(startYaw, midYaw, s1);
    rootX = pivotRX + Math.cos(yaw) * footHalfW;
    rootZ = pivotRZ - Math.sin(yaw) * footHalfW;
  } else if (u < 0.94) {
    // Step 2: orbit cleanly around FIXED Left foot
    const s2 = smoothstep((u - 0.64) / 0.30);
    yaw = lerp(midYaw, endYaw, s2);
    rootX = pivotLX - Math.cos(yaw) * footHalfW;
    rootZ = pivotLZ + Math.sin(yaw) * footHalfW;
  } else {
    yaw = endYaw;
    rootX = pivotLX - Math.cos(endYaw) * footHalfW;
    rootZ = pivotLZ + Math.sin(endYaw) * footHalfW;
  }

  // Head clearly anticipates first, then shoulders follow, then hips catch up
  const headLead =
    evalTrack(
      [
        [0.0, 0.0],
        [0.24, 0.46],
        [0.50, 0.30],
        [0.78, 0.10],
        [1.0, 0.0],
      ],
      u,
    ) * dir;

  const torsoLead =
    evalTrack(
      [
        [0.0, 0.0],
        [0.14, 0.06],
        [0.32, 0.26],
        [0.66, 0.12],
        [0.92, 0.0],
        [1.0, 0.0],
      ],
      u,
    ) * dir;

  const stepL = Math.sin(clamp01((u - 0.28) / 0.36) * Math.PI);
  const stepR = Math.sin(clamp01((u - 0.64) / 0.30) * Math.PI);

  const weightShiftX = evalTrack(
    [
      [0.0, 0.0],
      [0.24, -0.036], // Shift weight squarely onto Right pivot foot
      [0.58, -0.026],
      [0.68, 0.030],  // Shift weight squarely onto Left pivot foot
      [0.90, 0.014],
      [1.0, 0.0],
    ],
    u,
  );

  const pelvisBob = evalTrack(
    [
      [0.0, -0.008],
      [0.14, 0.0],
      [0.30, -0.014], // Load right pivot foot
      [0.46, 0.006],  // Passing step 1
      [0.64, -0.014], // Plant left foot
      [0.79, 0.005],  // Passing step 2
      [0.94, -0.006], // Settle
      [1.0, 0.0],
    ],
    u,
  );

  const base = standingPoseV1(character, [rootX, pos[1], rootZ], yaw);
  return {
    ...base,
    pelvisOffsetY: pelvisBob,
    pelvisOffsetX: weightShiftX,
    pelvisYaw: 0,
    torso: [0.035 * (stepL + stepR), torsoLead, -weightShiftX * 1.15],
    head: [-0.01, headLead, 0],
    armR: [0.04 + stepL * 0.16 - stepR * 0.12, 0, 0.08],
    armL: [0.04 - stepL * 0.14 + stepR * 0.12, 0, -0.08],
    thighR: [-stepR * 0.26, 0, 0],
    thighL: [-stepL * 0.30, 0, 0],
    kneeR: stepR * 0.34,
    kneeL: stepL * 0.40,
  };
}

/** Computes the exact final world root after stopAndTurnV1 finishes (for seamless idle handoff). */
export function turnFinalPos(
  character: CharacterV1Id,
  pos: Vec3,
  startYaw: number,
  endYaw: number,
): Vec3 {
  const charScale = CHARACTER_V1_LOCK.characters[character].scale;
  const footHalfW = 2.0 * MC_PX * charScale;
  const midYaw = lerp(startYaw, endYaw, 0.65);
  const pivotRX = pos[0] - Math.cos(startYaw) * footHalfW;
  const pivotRZ = pos[2] + Math.sin(startYaw) * footHalfW;
  const midRootX = pivotRX + Math.cos(midYaw) * footHalfW;
  const midRootZ = pivotRZ - Math.sin(midYaw) * footHalfW;
  const pivotLX = midRootX + Math.cos(midYaw) * footHalfW;
  const pivotLZ = midRootZ - Math.sin(midYaw) * footHalfW;
  return [
    pivotLX - Math.cos(endYaw) * footHalfW,
    pos[1],
    pivotLZ + Math.sin(endYaw) * footHalfW,
  ];
}

/**
 * Standing root in front of chair: 0.245m clears the chair cushion edge (+0.165m) with zero
 * clipping AND keeps seated/standing shins (+0.219m vs +0.245m) nearly locked on the same floor spot.
 */
export function chairFrontStandPos(chairPos: Vec3, chairYaw: number, clearance = 0.245): Vec3 {
  return [
    chairPos[0] + Math.sin(chairYaw) * clearance,
    chairPos[1],
    chairPos[2] + Math.cos(chairYaw) * clearance,
  ];
}

/**
 * 5. V3 Sitting Down (preserving V2 gains + tighter foot-to-floor lock):
 *    - Stage 1 (0..0.28): Forward torso hinge (+0.34 rad) while hips push BACKWARD toward cushion.
 *    - Stage 2 (0.28..0.74): Controlled lowering onto MC_SEAT_TOP_Y as knees bend to 90 deg
 *      with continuous stationary floor contact.
 *    - Stage 3 (0.74..1.0): Smooth unfold onto backrest into approved V1 seated pose.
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

  const sitProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.16, 0.06],
      [0.36, 0.28],
      [0.74, 0.98],
      [0.84, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  // Sync hip backward motion closely with knee flexion so shins stay anchored on the floor
  const hipBack = evalTrack(
    [
      [0.0, 0.0],
      [0.24, 0.30],
      [0.74, 1.0],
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

  const forwardHinge = evalTrack(
    [
      [0.0, 0.0],
      [0.26, 0.34],
      [0.58, 0.28],
      [0.76, 0.14],
      [0.94, 0.0],
      [1.0, 0.0],
    ],
    u,
  );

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
 * 7. V3 Standing Up (refined forward weight shift, hip-over-feet trajectory & smooth recovery):
 *    - Stage 1 (0..0.30): Pelvis stays on cushion while torso hinges clearly forward (+0.42 rad)
 *      to bring center of mass over the planted feet.
 *    - Stage 2 (0.30..0.78): Knees extend smoothly, driving hips upward & forward over the
 *      stationary feet (clearing the seat cushion cleanly).
 *    - Stage 3 (0.78..1.0): Natural upper-body recovery to balanced upright standing.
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

  const riseProgress = evalTrack(
    [
      [0.0, 0.0],
      [0.30, 0.0],   // Pelvis stays planted on chair while leaning forward
      [0.54, 0.50],  // Mid-squat leg extension
      [0.80, 0.96],  // Legs nearly straight
      [0.92, 1.0],
      [1.0, 1.0],
    ],
    u,
  );

  // Sync hip forward travel directly with knee extension so feet remain stationary on y = 0
  const hipForward = evalTrack(
    [
      [0.0, 0.0],
      [0.28, 0.02],
      [0.62, 0.72],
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

  const weightShiftLean = evalTrack(
    [
      [0.0, 0.0],
      [0.30, 0.42],  // Strong forward weight shift over feet before lift-off
      [0.54, 0.30],  // Maintain forward balance while legs drive upward
      [0.78, 0.08],  // Natural upper-body recovery
      [0.94, 0.0],   // Balanced upright settle
      [1.0, 0.0],
    ],
    u,
  );

  const armPush = evalTrack(
    [
      [0.0, 0.0],
      [0.28, 0.18],
      [0.56, -0.06],
      [0.88, 0.0],
      [1.0, 0.0],
    ],
    u,
  );

  return {
    ...blended,
    root,
    torso: [blended.torso[0] + weightShiftLean, blended.torso[1], blended.torso[2]],
    head: [blended.head[0] - weightShiftLean * 0.62, blended.head[1], blended.head[2]],
    armR: [blended.armR[0] + armPush, blended.armR[1], blended.armR[2]],
    armL: [blended.armL[0] + armPush, blended.armL[1], blended.armL[2]],
  };
}
