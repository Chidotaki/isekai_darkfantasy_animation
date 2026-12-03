/**
 * APPROVED: Character Design V1 (Locked Visual Source of Truth)
 * Characters: Asakura Yuu & Tachibana Kairyu
 *
 * Do NOT redesign faces, hair, 64x64 skins, or proportions without approval.
 * Coordinate convention: Three.js right-handed Y-up; character faces +Z at yaw = 0;
 * floor plane is y = 0; +X is character's left, -X is character's right.
 */

export type CharacterV1Id = 'asakura-yuu' | 'tachibana-kairyu' | 'unnamed-classmate';
export type CharacterV1Stance = 'standing' | 'seated';
export type Euler3 = readonly [number, number, number];
export type Vec3 = readonly [number, number, number];

/** Canonical Minecraft pixel scale: 32px tall = 1.664m, matching bus world scale. */
export const MC_PX = 0.052;

/** Approved seated chair cushion top height so shins/feet sit flush on y = 0 floor. */
export const MC_SEAT_TOP_Y = 5.8 * MC_PX; // 0.3016m

export const CHARACTER_V1_LOCK = {
  version: 'v1.0.0-approved',
  model: 'classic-4px',
  skinResolution: [64, 64] as const,
  characters: {
    'asakura-yuu': {
      displayName: 'Asakura Yuu',
      skinPath: 'assets/voxel-skins/asakura-yuu.png',
      sha256: '3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A',
      scale: 1.0,
      notes: 'Black hair, dark-gray eyes, buttoned navy school blazer, reserved posture.',
    },
    'tachibana-kairyu': {
      displayName: 'Tachibana Kairyu',
      skinPath: 'assets/voxel-skins/tachibana-kairyu.png',
      sha256: '3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7',
      scale: 1.02,
      notes: 'Warm brown hair, hazel-brown eyes, open navy blazer over cream vest, open posture.',
    },
    'unnamed-classmate': {
      displayName: 'Unnamed Classmate',
      skinPath: 'assets/voxel-skins/unnamed-classmate.png',
      sha256: '64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1',
      scale: 1.01,
      notes: 'Short ash-sandy hair, slate-green eyes, buttoned navy blazer with charcoal vest peek (distinct from Kairyu).',
    },
  },
} as const;

/** Exact dimensions & joint pivot offsets in unscaled character-local meters (y = 0 is floor). */
export const CHARACTER_V1_METRICS = {
  px: MC_PX,
  totalHeightStanding: 32 * MC_PX, // 1.664m
  seatCushionTopY: MC_SEAT_TOP_Y,  // 0.3016m
  seatBackrestFrontZ: -0.115,      // meters behind character center
  seatFrontEdgeZ: 0.165,           // meters in front of character center
  partsPx: {
    head: [8, 8, 8] as const,
    torso: [8, 12, 4] as const,
    arm: [4, 12, 4] as const,
    leg: [4, 12, 4] as const,
  },
  pivots: {
    pelvisStandingY: 12.0 * MC_PX,
    pelvisSeatedY: 6.2 * MC_PX,
    torsoToHeadY: 12.0 * MC_PX - 0.004, // flush on collar, ZERO exposed neck peg
    shoulderR: [-6.0 * MC_PX, 10.0 * MC_PX, 0] as const,
    shoulderL: [6.0 * MC_PX, 10.0 * MC_PX, 0] as const,
    hipR: [-2.0 * MC_PX, 0, 0] as const,
    hipL: [2.0 * MC_PX, 0, 0] as const,
    kneeOffsetY: -6.0 * MC_PX,          // concealed inside thigh overlap
  },
} as const;

/**
 * Reusable articulated pose contract for locomotion & sitting tests
 * (idle standing, walking, stopping, turning, sitting down, rising from a chair).
 */
export type MinecraftCharacterPose = {
  readonly root: Vec3;
  /** World yaw in radians (0 faces +Z). */
  readonly yaw: number;
  /** 0 = standing, 1 = seated. Smoothly interpolates sit-down / stand-up transitions. */
  readonly sitBlend: number;
  /** Optional vertical body weight offset (meters) for walk bob or sit/rise dip. */
  readonly pelvisOffsetY: number;
  /** Optional lateral weight shift (meters along local X) over stance foot. */
  readonly pelvisOffsetX?: number;
  /** Optional hip yaw counter-rotation (radians) during walking stride. */
  readonly pelvisYaw?: number;
  readonly torso: Euler3;
  readonly head: Euler3;
  readonly armR: Euler3;
  readonly armL: Euler3;
  /** Standing/walking leg rotations (applied around hip pivots; scaled down as sitBlend -> 1). */
  readonly thighR: Euler3;
  readonly thighL: Euler3;
  /** Concealed knee flexion in radians (>= 0 bends shin backward during walk/rise). */
  readonly kneeR: number;
  readonly kneeL: number;
};

/** Approved V1 neutral standing pose. */
export const standingPoseV1 = (
  _character: CharacterV1Id,
  root: Vec3 = [0, 0, 0],
  yaw = 0,
): MinecraftCharacterPose => ({
  root,
  yaw,
  sitBlend: 0,
  pelvisOffsetY: 0,
  torso: [0, 0, 0],
  head: [0, 0, 0],
  armR: [0.04, 0, 0.06],
  armL: [0.04, 0, -0.06],
  thighR: [0, 0, 0],
  thighL: [0, 0, 0],
  kneeR: 0,
  kneeL: 0,
});

/** Approved V1 seated pose (reserved Yuu vs. subtly open Kairyu). */
export const seatedPoseV1 = (
  character: CharacterV1Id,
  root: Vec3 = [0, 0, 0],
  yaw = 0,
): MinecraftCharacterPose => {
  const isKairyu = character === 'tachibana-kairyu';
  return {
    root,
    yaw,
    sitBlend: 1,
    pelvisOffsetY: 0,
    torso: [isKairyu ? -0.02 : -0.05, 0, 0],
    head: [isKairyu ? -0.02 : 0.08, isKairyu ? -0.10 : 0.05, 0],
    armR: [isKairyu ? -0.34 : -0.22, isKairyu ? -0.08 : -0.04, isKairyu ? 0.14 : 0.06],
    armL: [isKairyu ? -0.12 : -0.10, isKairyu ? 0.10 : 0.04, isKairyu ? -0.16 : -0.07],
    thighR: [0, 0, 0],
    thighL: [0, 0, 0],
    kneeR: 0,
    kneeL: 0,
  };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Euler3, b: Euler3, t: number): Euler3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** Smoothly blends two V1 poses (e.g., standing -> sitting down or rising from a chair). */
export const blendCharacterPoseV1 = (
  from: MinecraftCharacterPose,
  to: MinecraftCharacterPose,
  rawT: number,
): MinecraftCharacterPose => {
  const t = Math.max(0, Math.min(1, rawT));
  const s = t * t * (3 - 2 * t);
  return {
    root: lerp3(from.root, to.root, s),
    yaw: lerp(from.yaw, to.yaw, s),
    sitBlend: lerp(from.sitBlend, to.sitBlend, s),
    pelvisOffsetY: lerp(from.pelvisOffsetY, to.pelvisOffsetY, s),
    pelvisOffsetX: lerp(from.pelvisOffsetX ?? 0, to.pelvisOffsetX ?? 0, s),
    pelvisYaw: lerp(from.pelvisYaw ?? 0, to.pelvisYaw ?? 0, s),
    torso: lerp3(from.torso, to.torso, s),
    head: lerp3(from.head, to.head, s),
    armR: lerp3(from.armR, to.armR, s),
    armL: lerp3(from.armL, to.armL, s),
    thighR: lerp3(from.thighR, to.thighR, s),
    thighL: lerp3(from.thighL, to.thighL, s),
    kneeR: lerp(from.kneeR, to.kneeR, s),
    kneeL: lerp(from.kneeL, to.kneeL, s),
  };
};
