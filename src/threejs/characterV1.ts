/**
 * APPROVED: Character Design V1 (Locked Visual Source of Truth)
 * Characters: Asakura Yuu & Tachibana Kairyu
 *
 * Do NOT redesign faces, hair, 64x64 skins, or proportions without approval.
 * Coordinate convention: Three.js right-handed Y-up; character faces +Z at yaw = 0;
 * floor plane is y = 0; +X is character's left, -X is character's right.
 */

export type NpcStudentId =
  | 'npc-student-01'
  | 'npc-student-02'
  | 'npc-student-03'
  | 'npc-student-04'
  | 'npc-student-05'
  | 'npc-student-06';

export const NPC_STUDENT_IDS: readonly NpcStudentId[] = [
  'npc-student-01',
  'npc-student-02',
  'npc-student-03',
  'npc-student-04',
  'npc-student-05',
  'npc-student-06',
] as const;

export type CharacterV1Id =
  | 'asakura-yuu'
  | 'tachibana-kairyu'
  | 'unnamed-classmate'
  | NpcStudentId
  | 'combat-test-caster'
  | 'khaslana-test'
  | 'duel-fighter-a'
  | 'duel-fighter-b';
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
    'npc-student-01': {
      displayName: 'NPC 01 (Male)',
      skinPath: 'assets/voxel-skins/npc-student-01.png',
      sha256: '17F503D638E62A5492F9B47169D9F451DC0D360015E2D69D99EE496E020ACD22',
      scale: 0.99,
      notes: 'Short dark charcoal hair, steel-blue eyes, navy blazer with slate-gray tie, reserved posture.',
    },
    'npc-student-02': {
      displayName: 'NPC 02 (Female)',
      skinPath: 'assets/voxel-skins/npc-student-02.png',
      sha256: 'EAA443FCE96EFC0BAA380945C62AB822DED6B8E0B3060472BB87646B99B5131E',
      scale: 0.96,
      notes: 'Dark-brown bob haircut, warm amber eyes, navy blazer with burgundy ribbon and skirt.',
    },
    'npc-student-03': {
      displayName: 'NPC 03 (Male)',
      skinPath: 'assets/voxel-skins/npc-student-03.png',
      sha256: 'AEAF318B509348EB4F791E55392031BA1DE5FC0008B6EB51495D38679499CF8A',
      scale: 1.01,
      notes: 'Warm chestnut parted hair, olive-brown eyes, pale-blue shirt with navy tie, relaxed posture.',
    },
    'npc-student-04': {
      displayName: 'NPC 04 (Female)',
      skinPath: 'assets/voxel-skins/npc-student-04.png',
      sha256: 'C6255C72C5B2BD8CDDE8DF60E4D5B85FDF972BB3E5247E46A5C8B726ECED9969',
      scale: 0.97,
      notes: 'Black shoulder-length hair, deep-slate eyes, navy blazer with crimson ribbon and white socks.',
    },
    'npc-student-05': {
      displayName: 'NPC 05 (Male)',
      skinPath: 'assets/voxel-skins/npc-student-05.png',
      sha256: '83A2A36090BE7F9C9A182E8CBE62BEF388DE5CA03F5D3B7E22DBA94A99805D83',
      scale: 1.0,
      notes: 'Dark ash-brown cropped hair, cool-gray eyes, charcoal vest under blazer with teal tie.',
    },
    'npc-student-06': {
      displayName: 'NPC 06 (Female)',
      skinPath: 'assets/voxel-skins/npc-student-06.png',
      sha256: '4303F102898B9EC08C6A387D1F6D5336C7D3C34706F3AD7E27FC139A2038EFD2',
      scale: 0.96,
      notes: 'Side-tucked mid-brown hair, hazel-green eyes, cream vest under blazer with burgundy ribbon.',
    },
    'combat-test-caster': {
      displayName: 'Combat Test Caster (Non-Canonical)',
      skinPath: 'assets/voxel-skins/combat-test-caster.png',
      sha256: 'C0BB206876667B6F6C341DB9BAED14815F958B37B52188FED02F149C0D4F0925',
      scale: 1.0,
      notes: 'Temporary anonymous dark-fantasy spellcaster for Phase 7 combat VFX experiment.',
    },
    'khaslana-test': {
      displayName: 'Khaslana Role Test (Non-Canonical)',
      skinPath: 'assets/voxel-skins/khaslana-test.png',
      sha256: 'CF81553A50CF48F538094C912AF3518D78EDE419BC04E17385D61B44BC95A830',
      scale: 1.04,
      notes: 'Isolated non-canonical dark-fantasy winged warrior test character for Phase 10 Stardeath Verdict benchmark.',
    },
    'duel-fighter-a': {
      displayName: 'Duel Fighter A (Non-Canonical)',
      skinPath: 'assets/voxel-skins/duel-fighter-a.png',
      sha256: '94AA6B73F87E64077B765DC36367E7031EF9F00C9C40A15F40268A28CA69B141',
      scale: 1.08,
      notes: 'Isolated non-canonical dual-cleaver shinobi swordsman for Phase 15 Tengen vs Gyutaro benchmark.',
    },
    'duel-fighter-b': {
      displayName: 'Duel Fighter B (Non-Canonical)',
      skinPath: 'assets/voxel-skins/duel-fighter-b.png',
      sha256: '5A09A757C10953C7553288A1A236C6E9E1EF844E76A6C3E062B061076FD72C7A',
      scale: 0.96,
      notes: 'Isolated non-canonical dual-sickle demon combatant for Phase 15 Tengen vs Gyutaro benchmark.',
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
