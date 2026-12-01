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
 * 2. V4 Explicit Contact / Swing Walk Solver:
 *    - Restrained step length (~0.28m/step, max +/-0.22 rad) — no exaggerated pendulum swing.
 *    - Supporting leg stays straight (`stanceKnee = 0`) with exact `asin((rootDist - footDist) / legLen)`
 *      so the planted foot is mathematically stationary in world space during stance.
 *    - Explicit double-support transfer (0..0.12) + clean concealed-knee swing (0.12..0.92).
 *    - Subtle upper-body lateral weight shift & shoulder counter-rotation without sliding feet.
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
  const {startPos, endPos, startTime, endTime, yaw, steps = 5} = opts;
  const dur = Math.max(0.01, endTime - startTime);
  const u = clamp01((time - startTime) / dur);

  const dxTotal = endPos[0] - startPos[0];
  const dzTotal = endPos[2] - startPos[2];
  const totalDist = Math.hypot(dxTotal, dzTotal);
  const dirX = totalDist > 1e-5 ? dxTotal / totalDist : Math.sin(yaw);
  const dirZ = totalDist > 1e-5 ? dzTotal / totalDist : Math.cos(yaw);

  const charScale = CHARACTER_V1_LOCK.characters[character].scale;
  const legLen = 12.0 * MC_PX * charScale;

  // `steps` full strides + 1 short deceleration closing step
  const totalSlots = steps + 1;
  const stepDist = totalDist / steps;

  // Smooth acceleration on step 0, steady rhythm, clear deceleration on final + closing step
  const slotTime = evalTrack(
    [
      [0.0, 0.0],
      [0.16, 0.78],
      [0.74, steps - 0.25],
      [0.90, steps + 0.62],
      [1.0, totalSlots],
    ],
    u,
  );
  const slotIdx = Math.min(totalSlots - 1, Math.floor(slotTime));
  const s = clamp01(slotTime - slotIdx);

  const rightSwings = slotIdx % 2 === 0;
  const isFirst = slotIdx === 0;
  const isClosing = slotIdx === steps;

  // Fixed world-space footprint of the supporting foot during this slot
  const stanceFootDist = isFirst ? 0 : isClosing ? totalDist : slotIdx * stepDist;
  const swingFromDist = isFirst ? 0 : (slotIdx - 1) * stepDist;
  const swingToDist = isClosing ? totalDist : Math.min(totalDist, (slotIdx + 1) * stepDist);

  // Symmetric root travel across the planted foot (-0.5*stepDist -> +0.5*stepDist)
  const rootFrom = isFirst ? 0 : isClosing ? totalDist - stepDist * 0.5 : (slotIdx - 0.5) * stepDist;
  const rootTo = isClosing ? totalDist : Math.min(totalDist, (slotIdx + 0.5) * stepDist);
  const rootDist = lerp(rootFrom, rootTo, smoothstep(s));

  const root: Vec3 = [
    startPos[0] + dirX * rootDist,
    0,
    startPos[2] + dirZ * rootDist,
  ];

  // EXACT supporting-leg angle: stanceKnee = 0 during contact so planted shoe NEVER slides!
  const stanceOffset = rootDist - stanceFootDist;
  const stanceThigh = Math.asin(clamp(stanceOffset / legLen, -0.32, 0.32));
  const stanceKnee = 0;

  // Explicit contact (0..0.12) -> swing (0.12..0.90) -> contact (0.90..1.0)
  const swingProgress = smoothstep((s - 0.12) / 0.78);
  const swingFootDist = lerp(swingFromDist, swingToDist, swingProgress);
  const swingOffset = rootDist - swingFootDist;
  const swingThighBase = Math.asin(clamp(swingOffset / legLen, -0.34, 0.34));
  const swingReach = evalTrack(
    [
      [0.0, 0.0],
      [0.12, 0.0],
      [0.45, -0.05],
      [0.75, -0.07],
      [0.92, 0.0],
      [1.0, 0.0],
    ],
    s,
  );
  const swingThigh = swingThighBase + swingReach;
  const swingKnee =
    evalTrack(
      [
        [0.0, 0.0],   // Double-support contact
        [0.12, 0.0],  // Toe-off start
        [0.36, 0.32], // Restrained passing knee lift (concealed)
        [0.64, 0.28],
        [0.88, 0.02], // Extending cleanly for heel contact
        [0.92, 0.0],  // Planted contact
        [1.0, 0.0],
      ],
      s,
    ) * (isClosing ? 0.6 : 1.0);

  const thighR = rightSwings ? swingThigh : stanceThigh;
  const thighL = rightSwings ? stanceThigh : swingThigh;
  const kneeR = rightSwings ? swingKnee : stanceKnee;
  const kneeL = rightSwings ? stanceKnee : swingKnee;

  // Exact inverted-pendulum pelvis drop keeps planted shoe sole locked at y = 0.000m
  const pelvisOffsetY = (legLen * (Math.cos(stanceThigh) - 1)) / charScale;

  // Subtle upper-body lateral weight shift over the supporting leg (+X = Left, -X = Right)
  const stanceSide = rightSwings ? 1 : -1;
  const swayEnvelope = Math.sin(s * Math.PI) * (isClosing ? 0.45 : 1.0);
  const pelvisOffsetX = stanceSide * 0.018 * swayEnvelope;

  // Coordinated hip/shoulder counter-rotation & restrained arm swing
  const moveAmp = Math.min(smoothstep(u / 0.14), smoothstep((1 - u) / 0.20));
  const pelvisYaw = (thighL - thighR) * 0.18;
  const torsoYaw = -pelvisYaw * 1.15;
  const torsoRoll = -pelvisOffsetX * 1.1;
  const torsoPitch = 0.045 * moveAmp;

  const armR = 0.04 + thighL * 0.78;
  const armL = 0.04 + thighR * 0.78;

  const base = standingPoseV1(character, root, yaw);
  return {
    ...base,
    pelvisOffsetY,
    pelvisOffsetX,
    pelvisYaw,
    torso: [torsoPitch, torsoYaw, torsoRoll],
    head: [-0.02 * moveAmp, -torsoYaw * 0.55, -torsoRoll * 0.35],
    armR: [armR, 0, 0.06],
    armL: [armL, 0, -0.06],
    thighR: [thighR, 0, 0],
    thighL: [thighL, 0, 0],
    kneeR,
    kneeL,
  };
}

/**
 * 3 & 4. V4 True Stepping Turn (eliminates central-pivot spinning):
 *    - 0.00..0.14: Brief deceleration settle with both feet planted stationary.
 *    - 0.14..0.34: Head & upper torso rotate toward the new direction while feet stay planted.
 *    - 0.32..0.64: Right foot stays FIXED as supporting foot; free Left foot lifts and
 *      VISIBLY STEPS OUT & AROUND (yaw + forward/outward placement) into the new direction
 *      as weight shifts onto it.
 *    - 0.64..0.90: Left foot stays FIXED on its new spot; Right foot lifts and performs a
 *      small corrective step to square up cleanly.
 *    - 0.90..1.00: Balanced final standing settle.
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
  const footHalfW = 2.0 * MC_PX * charScale;

  // Step 1 turns 55% around fixed Right foot; Step 2 completes remaining 45% around fixed Left foot
  const midYaw = lerp(startYaw, endYaw, 0.55);

  const pivotRX = pos[0] - Math.cos(startYaw) * footHalfW;
  const pivotRZ = pos[2] + Math.sin(startYaw) * footHalfW;

  const midRootX = pivotRX + Math.cos(midYaw) * footHalfW;
  const midRootZ = pivotRZ - Math.sin(midYaw) * footHalfW;

  const pivotLX = midRootX + Math.cos(midYaw) * footHalfW;
  const pivotLZ = midRootZ - Math.sin(midYaw) * footHalfW;

  const endRootX = pivotLX - Math.cos(endYaw) * footHalfW;
  const endRootZ = pivotLZ + Math.sin(endYaw) * footHalfW;

  let yaw = startYaw;
  let rootX = pos[0];
  let rootZ = pos[2];

  if (u < 0.36) {
    // Feet stay 100% stationary during settle + head/torso anticipation + initial free-foot lift
    yaw = startYaw;
    rootX = pos[0];
    rootZ = pos[2];
  } else if (u < 0.64) {
    // Weight transfers as hips pivot around FIXED Right supporting foot
    const s1 = smoothstep((u - 0.36) / 0.28);
    yaw = lerp(startYaw, midYaw, s1);
    rootX = pivotRX + Math.cos(yaw) * footHalfW;
    rootZ = pivotRZ - Math.sin(yaw) * footHalfW;
  } else if (u < 0.90) {
    // Corrective step: hips finish aligning around FIXED Left supporting foot
    const s2 = smoothstep((u - 0.64) / 0.26);
    yaw = lerp(midYaw, endYaw, s2);
    rootX = pivotLX - Math.cos(yaw) * footHalfW;
    rootZ = pivotLZ + Math.sin(yaw) * footHalfW;
  } else {
    yaw = endYaw;
    rootX = endRootX;
    rootZ = endRootZ;
  }

  // Head anticipates clearly BEFORE hips move, then smoothly aligns
  const headLead =
    evalTrack(
      [
        [0.0, 0.0],
        [0.12, 0.0],
        [0.30, 0.44],
        [0.56, 0.26],
        [0.82, 0.06],
        [1.0, 0.0],
      ],
      u,
    ) * dir;

  // Upper torso follows head and leads the pelvis
  const torsoLead =
    evalTrack(
      [
        [0.0, 0.0],
        [0.16, 0.0],
        [0.34, 0.24],
        [0.64, 0.12],
        [0.88, 0.0],
        [1.0, 0.0],
      ],
      u,
    ) * dir;

  // Free Left leg lifts and visibly steps OUT & AROUND into the new direction (0.30..0.64)
  const stepL = Math.sin(clamp01((u - 0.30) / 0.34) * Math.PI);
  // Corrective Right leg lifts and steps cleanly beside the Left foot (0.64..0.90)
  const stepR = Math.sin(clamp01((u - 0.64) / 0.26) * Math.PI);

  // Upper-body weight shift over supporting foot (does NOT slide planted feet!)
  const weightShiftX = evalTrack(
    [
      [0.0, 0.0],
      [0.28, -0.022], // Weight over planted Right supporting foot
      [0.58, -0.012],
      [0.68, 0.022],  // Weight transfers onto newly planted Left foot
      [0.88, 0.008],
      [1.0, 0.0],
    ],
    u,
  );

  const pelvisBob = evalTrack(
    [
      [0.0, 0.0],
      [0.28, -0.010], // Subtle load onto Right supporting foot
      [0.48, 0.004],  // Left step passing
      [0.64, -0.010], // Left foot plant & weight transfer
      [0.77, 0.004],  // Right corrective step passing
      [0.90, -0.005], // Final plant settle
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
    torso: [0.025 * (stepL + stepR), torsoLead, -weightShiftX * 1.1],
    head: [-0.01, headLead, 0],
    armR: [0.04 + stepL * 0.14 - stepR * 0.10, 0, 0.07],
    armL: [0.04 - stepL * 0.12 + stepR * 0.10, 0, -0.07],
    // Free foot visibly opens/turns toward the new heading while stepping!
    thighR: [-stepR * 0.20, stepR * 0.18 * -dir, -stepR * 0.05],
    thighL: [-stepL * 0.24, stepL * 0.28 * dir, stepL * 0.08],
    kneeR: stepR * 0.28,
    kneeL: stepL * 0.34,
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
  const midYaw = lerp(startYaw, endYaw, 0.55);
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

export type FootContactTelemetry = {
  readonly planted: 'both' | 'right' | 'left';
  readonly footR: Vec3;
  readonly footL: Vec3;
};

/** Computes exact world-space foot contact coordinates for optional debug verification overlays. */
export function computeFootTelemetry(
  character: CharacterV1Id,
  pose: MinecraftCharacterPose,
): FootContactTelemetry {
  const charScale = CHARACTER_V1_LOCK.characters[character].scale;
  const footHalfW = 2.0 * MC_PX * charScale;
  const legLen = 12.0 * MC_PX * charScale;
  const cosY = Math.cos(pose.yaw);
  const sinY = Math.sin(pose.yaw);

  const footLocalZ = (thighPitch: number) => -Math.sin(thighPitch) * legLen;
  const toWorld = (lx: number, lz: number): Vec3 => [
    pose.root[0] + lx * cosY + lz * sinY,
    0.004,
    pose.root[2] - lx * sinY + lz * cosY,
  ];

  const rLifted = pose.kneeR > 0.06;
  const lLifted = pose.kneeL > 0.06;
  const planted = !rLifted && !lLifted ? 'both' : rLifted ? 'left' : 'right';

  return {
    planted,
    footR: toWorld(-footHalfW, footLocalZ(pose.thighR[0])),
    footL: toWorld(footHalfW, footLocalZ(pose.thighL[0])),
  };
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
