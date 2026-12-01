import {Euler, Vector3} from 'three';
import {
  CHARACTER_V1_LOCK,
  MC_PX,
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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Euler3, b: Euler3, t: number): Euler3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export type ContactState = 'both' | 'left' | 'right';

export type ActualFeetFK = {
  readonly footR: Vec3;
  readonly footL: Vec3;
};

/**
 * Exact 3D Forward Kinematics matching MinecraftSkinCharacter's standing leg hierarchy:
 *   root (position, rotY=yaw) -> scale -> legGroup (0, pelvisY, 0)
 *   -> hip (±2*MC_PX, 0, 0, Euler(thigh)) -> knee (0, -6*MC_PX, 0, rotX=knee)
 *   -> shoeSole (0, -6*MC_PX, 0)
 */
export function computeActualWorldFeet(
  character: CharacterV1Id,
  pose: MinecraftCharacterPose,
): ActualFeetFK {
  const s = CHARACTER_V1_LOCK.characters[character].scale;
  const pelvisY = 12.0 * MC_PX + pose.pelvisOffsetY;
  const yawEuler = new Euler(0, pose.yaw, 0, 'XYZ');

  const solveLeg = (side: -1 | 1, thigh: Euler3, knee: number): Vec3 => {
    // Shoe sole in knee space -> rotate by knee -> add knee offset in thigh space
    const p = new Vector3(0, -6.0 * MC_PX, 0);
    p.applyEuler(new Euler(knee, 0, 0, 'XYZ'));
    p.y += -6.0 * MC_PX;
    // Rotate by thigh Euler -> add hip offset -> add pelvisY -> scale -> rotate by root yaw
    p.applyEuler(new Euler(thigh[0], thigh[1], thigh[2], 'XYZ'));
    p.x += side * 2.0 * MC_PX;
    p.y += pelvisY;
    p.multiplyScalar(s);
    p.applyEuler(yawEuler);
    return [pose.root[0] + p.x, pose.root[1] + p.y, pose.root[2] + p.z];
  };

  return {
    footR: solveLeg(-1, pose.thighR, pose.kneeR),
    footL: solveLeg(1, pose.thighL, pose.kneeL),
  };
}

/** Solves root (x, 0, z) so the chosen supporting foot's actual 3D FK sole lands EXACTLY on `anchorXZ`. */
function solveRootForPlantedFoot(
  character: CharacterV1Id,
  pose: MinecraftCharacterPose,
  side: 'left' | 'right',
  anchorXZ: readonly [number, number],
): Vec3 {
  const probe: MinecraftCharacterPose = {...pose, root: [0, 0, 0]};
  const fk = computeActualWorldFeet(character, probe);
  const foot = side === 'left' ? fk.footL : fk.footR;
  return [anchorXZ[0] - foot[0], 0, anchorXZ[1] - foot[2]];
}

type AuthoredTurnKey = {
  readonly time: number;
  readonly label: string;
  readonly yaw: number;
  readonly pelvisOffsetY: number;
  readonly pelvisOffsetX: number;
  readonly torso: Euler3;
  readonly head: Euler3;
  readonly armR: Euler3;
  readonly armL: Euler3;
  readonly thighR: Euler3;
  readonly thighL: Euler3;
  readonly kneeR: number;
  readonly kneeL: number;
};

/**
 * Explicitly authored 7-pose choreography for a 90-degree right stepping turn (+X -> +Z, 2.50s):
 *   Pose 1 (0.00s): Stationary side-facing (+X, yaw = +pi/2)
 *   Pose 2 (0.38s): Shift weight onto supporting Left foot; head & shoulders lead toward +Z
 *   Pose 3 (0.76s): Lift & visibly swing free Right foot forward/outward into +Z direction
 *   Pose 4 (1.14s): Plant Right foot in new turned stance; transfer weight onto Right foot
 *   Pose 5 (1.56s): Lift trailing Left foot off old anchor & swing into final +Z alignment
 *   Pose 6 (1.96s): Plant Left foot beside Right foot in stable final stance (yaw = 0)
 *   Pose 7 (2.50s): Natural torso, head, and arm settle
 */
const TURN_KEYS: readonly AuthoredTurnKey[] = [
  {
    time: 0.0,
    label: '1. Stationary side-facing',
    yaw: Math.PI / 2,
    pelvisOffsetY: 0,
    pelvisOffsetX: 0,
    torso: [-0.01, 0, 0],
    head: [-0.02, 0, 0],
    armR: [0.04, 0, 0.06],
    armL: [0.04, 0, -0.06],
    thighR: [0, 0, 0],
    thighL: [0, 0, 0],
    kneeR: 0,
    kneeL: 0,
  },
  {
    time: 0.38,
    label: '2. Shift hips over Left + head/shoulder lead',
    yaw: Math.PI / 2,
    pelvisOffsetY: -0.008,
    pelvisOffsetX: 0.028, // upper-body weight shifts over supporting Left foot (+X local)
    torso: [0.03, -0.26, -0.035],
    head: [-0.02, -0.52, 0],
    armR: [0.10, 0, 0.08],
    armL: [-0.06, 0, -0.09],
    thighR: [-0.06, 0, 0],
    thighL: [-0.11, 0, 0], // subtle knee cushion keeps planted sole at y = 0
    kneeR: 0.08,
    kneeL: 0.22,
  },
  {
    time: 0.76,
    label: '3. Lift & reposition free Right foot',
    yaw: Math.PI * 0.36, // hips begin turning ~25 deg while Left foot stays locked
    pelvisOffsetY: -0.004,
    pelvisOffsetX: 0.024,
    torso: [0.05, -0.30, -0.03],
    head: [-0.02, -0.44, 0],
    armR: [-0.14, 0, 0.10],
    armL: [0.16, 0, -0.08],
    // Free Right leg clearly lifts and steps outward/forward into +Z!
    thighR: [-0.34, -0.45, -0.14],
    thighL: [0, 0, 0],
    kneeR: 0.52,
    kneeL: 0,
  },
  {
    time: 1.14,
    label: '4. Plant Right foot & transfer weight',
    yaw: Math.PI * 0.24, // 43 deg open turned stance as Right foot plants firmly
    pelvisOffsetY: -0.008,
    pelvisOffsetX: -0.022, // weight transfers cleanly onto newly planted Right foot (-X local)
    torso: [0.04, -0.20, 0.028],
    head: [-0.01, -0.26, 0],
    armR: [0.08, 0, 0.09],
    armL: [-0.04, 0, -0.08],
    thighR: [-0.11, 0, 0], // subtle knee cushion keeps planted Right sole at y = 0
    thighL: [0.08, 0, 0],
    kneeR: 0.22,
    kneeL: 0.08,
  },
  {
    time: 1.56,
    label: '5. Lift trailing Left foot into final stance',
    yaw: Math.PI * 0.08, // hips finish turning around locked Right foot
    pelvisOffsetY: -0.003,
    pelvisOffsetX: -0.024,
    torso: [0.04, -0.10, 0.03],
    head: [-0.01, -0.12, 0],
    armR: [0.14, 0, 0.08],
    armL: [-0.14, 0, -0.09],
    thighR: [0, 0, 0], // Right foot stays 100% locked!
    // Trailing Left foot visibly lifts and swings forward beside Right foot
    thighL: [-0.28, 0.26, 0.10],
    kneeR: 0,
    kneeL: 0.44,
  },
  {
    time: 1.96,
    label: '6. Plant Left foot in final stance',
    yaw: 0,
    pelvisOffsetY: -0.006,
    pelvisOffsetX: 0.006,
    torso: [0.02, 0.03, -0.01], // slight follow-through overshoot
    head: [-0.01, 0.02, 0],
    armR: [-0.02, 0, 0.07],
    armL: [0.08, 0, -0.07],
    thighR: [-0.09, 0, 0],
    thighL: [-0.09, 0, 0],
    kneeR: 0.18,
    kneeL: 0.18,
  },
  {
    time: 2.5,
    label: '7. Natural torso & balance settle',
    yaw: 0,
    pelvisOffsetY: 0,
    pelvisOffsetX: 0,
    torso: [-0.01, 0, 0],
    head: [-0.02, 0, 0],
    armR: [0.04, 0, 0.07],
    armL: [0.04, 0, -0.07],
    thighR: [0, 0, 0],
    thighL: [0, 0, 0],
    kneeR: 0,
    kneeL: 0,
  },
];

function sampleAuthoredKeys(t: number): {key: AuthoredTurnKey; phaseLabel: string} {
  if (t <= TURN_KEYS[0].time) return {key: TURN_KEYS[0], phaseLabel: TURN_KEYS[0].label};
  for (let i = 1; i < TURN_KEYS.length; i++) {
    const b = TURN_KEYS[i];
    if (t <= b.time) {
      const a = TURN_KEYS[i - 1];
      const s = smoothstep((t - a.time) / Math.max(1e-5, b.time - a.time));
      return {
        phaseLabel: s < 0.5 ? a.label : b.label,
        key: {
          time: t,
          label: b.label,
          yaw: lerp(a.yaw, b.yaw, s),
          pelvisOffsetY: lerp(a.pelvisOffsetY, b.pelvisOffsetY, s),
          pelvisOffsetX: lerp(a.pelvisOffsetX, b.pelvisOffsetX, s),
          torso: lerp3(a.torso, b.torso, s),
          head: lerp3(a.head, b.head, s),
          armR: lerp3(a.armR, b.armR, s),
          armL: lerp3(a.armL, b.armL, s),
          thighR: lerp3(a.thighR, b.thighR, s),
          thighL: lerp3(a.thighL, b.thighL, s),
          kneeR: lerp(a.kneeR, b.kneeR, s),
          kneeL: lerp(a.kneeL, b.kneeL, s),
        },
      };
    }
  }
  const last = TURN_KEYS[TURN_KEYS.length - 1];
  return {key: last, phaseLabel: last.label};
}

export type SteppingTurnEval = {
  readonly pose: MinecraftCharacterPose;
  readonly contact: ContactState;
  readonly phaseLabel: string;
  readonly actualFeet: ActualFeetFK;
  readonly anchorL: readonly [number, number];
  readonly anchorR: readonly [number, number];
};

/**
 * Evaluates the choreographed 2.5s 90-degree stepping turn (+X -> +Z) with exact world-space
 * planted-foot locking so supporting-foot drift is mathematically 0.000m during every stance phase.
 */
export function evaluateSteppingTurn90(
  character: CharacterV1Id,
  time: number,
  startPos: Vec3 = [0, 0, 0],
): SteppingTurnEval {
  const t = Math.max(0, Math.min(2.5, time));
  const baseStart = standingPoseV1(character, startPos, Math.PI / 2);
  const startFeet = computeActualWorldFeet(character, baseStart);

  // Anchor 1: initial Left foot world XZ (locked from 0.00s -> 1.14s)
  const anchorL: readonly [number, number] = [startFeet.footL[0], startFeet.footL[2]];

  // Compute exact world XZ where Right foot lands at Pose 4 (t = 1.14s) while Left is still on anchorL:
  const pose4Raw = sampleAuthoredKeys(1.14).key;
  const pose4Base: MinecraftCharacterPose = {
    ...standingPoseV1(character, startPos, pose4Raw.yaw),
    pelvisOffsetY: pose4Raw.pelvisOffsetY,
    pelvisOffsetX: pose4Raw.pelvisOffsetX,
    pelvisYaw: 0,
    torso: pose4Raw.torso,
    head: pose4Raw.head,
    armR: pose4Raw.armR,
    armL: pose4Raw.armL,
    thighR: pose4Raw.thighR,
    thighL: pose4Raw.thighL,
    kneeR: pose4Raw.kneeR,
    kneeL: pose4Raw.kneeL,
  };
  const pose4Root = solveRootForPlantedFoot(character, pose4Base, 'left', anchorL);
  const pose4Feet = computeActualWorldFeet(character, {...pose4Base, root: pose4Root});

  // Anchor 2: newly planted Right foot world XZ (locked from 1.14s -> 2.50s)
  const anchorR: readonly [number, number] = [pose4Feet.footR[0], pose4Feet.footR[2]];

  const {key, phaseLabel} = sampleAuthoredKeys(t);
  const rawPose: MinecraftCharacterPose = {
    ...standingPoseV1(character, startPos, key.yaw),
    pelvisOffsetY: key.pelvisOffsetY,
    pelvisOffsetX: key.pelvisOffsetX,
    pelvisYaw: 0,
    torso: key.torso,
    head: key.head,
    armR: key.armR,
    armL: key.armL,
    thighR: key.thighR,
    thighL: key.thighL,
    kneeR: key.kneeR,
    kneeL: key.kneeL,
  };

  // Determine contact state & lock root directly to the active planted-foot anchor!
  let contact: ContactState;
  let root: Vec3;
  if (t < 0.30) {
    contact = 'both';
    root = solveRootForPlantedFoot(character, rawPose, 'left', anchorL);
  } else if (t < 1.14) {
    contact = 'left';
    root = solveRootForPlantedFoot(character, rawPose, 'left', anchorL);
  } else if (t < 1.24) {
    contact = 'both';
    root = solveRootForPlantedFoot(character, rawPose, 'right', anchorR);
  } else if (t < 1.96) {
    contact = 'right';
    root = solveRootForPlantedFoot(character, rawPose, 'right', anchorR);
  } else {
    contact = 'both';
    root = solveRootForPlantedFoot(character, rawPose, 'right', anchorR);
  }

  const finalPose: MinecraftCharacterPose = {...rawPose, root};
  const actualFeet = computeActualWorldFeet(character, finalPose);

  return {
    pose: finalPose,
    contact,
    phaseLabel,
    actualFeet,
    anchorL,
    anchorR,
  };
}
