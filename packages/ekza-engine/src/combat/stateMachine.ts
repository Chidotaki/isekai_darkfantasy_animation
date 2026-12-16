import { type CombatPrimitiveKind } from './primitives.js';
import { buildCalibratedStaticPose } from './poseLibrary.js';

export type GuardLineId =
  | 'pflug_mid'
  | 'vom_tag_high'
  | 'ochs_high_parry'
  | 'alber_low_follow'
  | 'left_windup'
  | 'langort_extended'
  | 'braced_recoil';

export type MartialStyleId = 'azure_duelist' | 'crimson_rival';

export interface MartialPoseChannels {
  readonly hipsPos: [number, number, number];
  readonly hipsRot: [number, number, number];
  readonly spineRot: [number, number, number];
  readonly chestRot: [number, number, number];
  readonly headRot: [number, number, number];
  readonly armR: [number, number, number];
  readonly forearmR: [number, number, number];
  readonly handR: [number, number, number];
  readonly armL: [number, number, number];
  readonly forearmL: [number, number, number];
  readonly thighR: [number, number, number];
  readonly calfR: [number, number, number];
  readonly thighL: [number, number, number];
  readonly calfL: [number, number, number];
}

export interface CombatMotionState {
  readonly style: MartialStyleId;
  readonly leadFoot: 'L' | 'R';
  readonly guardLine: GuardLineId;
  /** Fraction of body weight borne by lead foot (0.35 = rear-weighted coil, 0.65 = front-loaded lunge). */
  readonly weightOnLead: number;
  readonly forwardMomentumMps: number;
  readonly pose: MartialPoseChannels;
  readonly previousAction?: CombatPrimitiveKind;
}

/**
 * Synthesizes grounded, asymmetric leg + pelvis channels for a given lead foot, stance depth,
 * pelvis vertical dip, and hip axial yaw.
 * Convention in VoxelRigSpec (+Z forward, +Y up, -X right):
 * - Thigh rx < 0 swings thigh FORWARD (+Z); Thigh rx > 0 extends thigh BACKWARD (-Z).
 * - Calf rx > 0 flexes knee BACKWARD (-Z).
 */
export function buildGroundedStanceLegs(opts: {
  leadFoot: 'L' | 'R';
  dipM: number;
  weightOnLead: number; // 0.3..0.75
  hipsYawRad: number;
  stanceSpreadScale?: number;
  lateralShiftM?: number;
}): Pick<MartialPoseChannels, 'hipsPos' | 'hipsRot' | 'thighR' | 'calfR' | 'thighL' | 'calfL'> {
  const spread = opts.stanceSpreadScale ?? 1.0;
  const frontBias = (opts.weightOnLead - 0.5) * 0.07;
  const lat = opts.lateralShiftM ?? (opts.leadFoot === 'L' ? 0.010 : -0.010);

  // Calibrated voxel leg kinematics:
  // Keeps stationary/guard knees in a natural 12-22 deg athletic band (shins <= 12 deg tilt)
  // while still supporting deeper dynamic lunges when spread >= 1.0 & weightOnLead >= 0.62!
  const leadThighRx = (-0.26 - Math.max(0, opts.weightOnLead - 0.48) * 0.34) * spread;
  const leadCalfRx = (0.34 + Math.max(0, opts.weightOnLead - 0.48) * 0.40) * spread;
  const rearThighRx = (0.10 + Math.max(0, 0.55 - opts.weightOnLead) * 0.14) * spread;
  const rearCalfRx = (0.18 + Math.max(0, 0.55 - opts.weightOnLead) * 0.24) * spread;

  if (opts.leadFoot === 'L') {
    return {
      hipsPos: [lat, opts.dipM, frontBias],
      hipsRot: [0.035, opts.hipsYawRad, -0.012],
      thighL: [leadThighRx, 0.07, 0.05],
      calfL: [leadCalfRx, 0, 0],
      thighR: [rearThighRx, -0.09, -0.05],
      calfR: [rearCalfRx, 0, 0],
    };
  }
  return {
    hipsPos: [lat, opts.dipM, frontBias],
    hipsRot: [0.035, opts.hipsYawRad, 0.012],
    thighR: [leadThighRx, -0.07, -0.05],
    calfR: [leadCalfRx, 0, 0],
    thighL: [rearThighRx, 0.09, 0.05],
    calfL: [rearCalfRx, 0, 0],
  };
}

/**
 * Reference-Derived Martial Guard & Terminal Postures:
 * Uses calibrated voxel-proportion guards (`poseLibrary.ts`) for `pflug_mid` and `vom_tag_high`
 * so stationary postures have 0mm sole sink, natural 13-20 deg knees, aligned 4x4 fists, and >20cm head clearance!
 */
export function buildReferencePosture(
  line: GuardLineId,
  leadFoot: 'L' | 'R',
  style: MartialStyleId = 'azure_duelist',
): MartialPoseChannels {
  void style;
  switch (line) {
    case 'pflug_mid':
      return buildCalibratedStaticPose('natural_combat_guard_yuu', leadFoot);

    case 'vom_tag_high':
      return buildCalibratedStaticPose('natural_combat_guard_kairyu', leadFoot);

    case 'ochs_high_parry': {
      // HEMA 1:49 & 2:08-2:09 Grounded High Cover: wide bent-knee base, torso leaning slightly FORWARD into load,
      // hilt at upper-chest/chin height with blade angled ~58 deg across upper line, eyes forward!
      const hipsYaw = leadFoot === 'L' ? -0.14 : 0.10;
      const legs = buildGroundedStanceLegs({
        leadFoot,
        dipM: -0.090,
        weightOnLead: 0.58,
        hipsYawRad: hipsYaw,
        stanceSpreadScale: 1.10,
      });
      const spineYaw = 0.06;
      const chestYaw = 0.10;
      return {
        ...legs,
        spineRot: [0.12, spineYaw, 0],
        chestRot: [0.10, chestYaw, -0.04],
        headRot: [-0.16, -(hipsYaw + spineYaw + chestYaw) * 0.92, 0],
        armR: [-1.24, -0.26, -0.22],
        forearmR: [-0.84, 0.16, 0.34],
        handR: [0.34, 0.22, 0.38],
        armL: [-0.76, 0.34, 0.28],
        forearmL: [-0.92, -0.12, 0],
      };
    }

    case 'alber_low_follow': {
      // HEMA 2:11 & Approved Diagonal Cleave Follow-Through (Alber / Left Low Guard):
      // Natural end state of a forehand diagonal slash! Thoracic spine & chest rotate right shoulder FORWARD (ry > 0)
      // while pelvis stays grounded over L-lead/R-rear foot base (hipsYaw ~ +0.05 so rear leg never over-extends!),
      // weapon carried cleanly across to lower-left without hitting floor, gaze locked forward (+Z)!
      const hipsYaw = leadFoot === 'L' ? 0.04 : 0.16;
      const spineYaw = 0.16;
      const chestYaw = 0.22;
      const legs = buildGroundedStanceLegs({
        leadFoot,
        dipM: -0.082,
        weightOnLead: 0.62,
        hipsYawRad: hipsYaw,
        stanceSpreadScale: 1.06,
      });
      return {
        ...legs,
        spineRot: [0.15, spineYaw, 0],
        chestRot: [0.13, chestYaw, 0.05],
        headRot: [-0.18, -(hipsYaw + spineYaw + chestYaw) * 0.92, 0],
        armR: [-0.56, 0.22, 0.28],
        forearmR: [-0.44, 0.06, 0.08],
        handR: [0.54, -0.10, 0.12],
        armL: [0.14, 0.24, 0.38],
        forearmL: [-0.64, 0, 0],
      };
    }

    case 'left_windup': {
      // Coiled on left/inside after parry deflection or forehand sweep (thoracic right shoulder forward ry > 0),
      // ready for an immediate backhand/rising cut-around!
      const hipsYaw = leadFoot === 'L' ? 0.04 : 0.14;
      const spineYaw = 0.14;
      const chestYaw = 0.20;
      const legs = buildGroundedStanceLegs({
        leadFoot,
        dipM: -0.082,
        weightOnLead: 0.52,
        hipsYawRad: hipsYaw,
        stanceSpreadScale: 1.04,
      });
      return {
        ...legs,
        spineRot: [0.12, spineYaw, 0],
        chestRot: [0.10, chestYaw, 0.04],
        headRot: [-0.15, -(hipsYaw + spineYaw + chestYaw) * 0.92, 0],
        armR: [-0.88, 0.28, 0.34],
        forearmR: [-0.72, 0.12, 0.22],
        handR: [0.36, -0.12, 0.18],
        armL: [-0.30, 0.18, 0.36],
        forearmL: [-0.68, 0, 0],
      };
    }

    case 'langort_extended': {
      // HEMA 1:51 Langort (Longpoint): committed forward right-hand extension — thoracic right shoulder drives FORWARD!
      const hipsYaw = leadFoot === 'L' ? 0.05 : 0.18;
      const spineYaw = 0.16;
      const chestYaw = 0.22;
      const legs = buildGroundedStanceLegs({
        leadFoot,
        dipM: -0.096,
        weightOnLead: 0.66,
        hipsYawRad: hipsYaw,
        stanceSpreadScale: 1.12,
      });
      return {
        ...legs,
        spineRot: [0.18, spineYaw, 0],
        chestRot: [0.16, chestYaw, 0.04],
        headRot: [-0.22, -(hipsYaw + spineYaw + chestYaw) * 0.92, 0],
        armR: [-1.16, 0.12, 0.06],
        forearmR: [-0.26, 0, 0],
        handR: [0.84, 0.04, 0],
        armL: [0.20, 0.22, 0.36],
        forearmL: [-0.58, 0, 0],
      };
    }

    case 'braced_recoil': {
      // Rear-foot-supported absorbed recoil posture (NO backward waist tipping!): knees bent, weight on rear brace foot,
      // torso upright-compressed, guard held protectively in front of chest, gaze locked forward!
      const hipsYaw = leadFoot === 'L' ? -0.18 : 0.14;
      const spineYaw = -0.08;
      const chestYaw = -0.10;
      const legs = buildGroundedStanceLegs({
        leadFoot,
        dipM: -0.086,
        weightOnLead: 0.38,
        hipsYawRad: hipsYaw,
        stanceSpreadScale: 1.12,
      });
      return {
        ...legs,
        spineRot: [0.06, spineYaw, 0],
        chestRot: [0.05, chestYaw, 0.04],
        headRot: [-0.08, -(hipsYaw + spineYaw + chestYaw) * 0.92, 0],
        armR: [-0.82, -0.22, -0.24],
        forearmR: [-0.78, 0.10, 0.14],
        handR: [0.44, 0.10, 0.12],
        armL: [-0.48, 0.32, 0.36],
        forearmL: [-0.76, -0.12, 0],
      };
    }
  }
  void style;
}

export function createInitialCombatState(rigPreset: 'asakura-yuu' | 'tachibana-kairyu'): CombatMotionState {
  const isYuu = rigPreset === 'asakura-yuu';
  const style: MartialStyleId = isYuu ? 'azure_duelist' : 'crimson_rival';
  // Yuu leads left foot in agile forward Pflug; Kairyu leads left/right asymmetric in coiled high Vom Tag!
  const leadFoot: 'L' | 'R' = isYuu ? 'L' : 'R';
  const guardLine: GuardLineId = isYuu ? 'pflug_mid' : 'vom_tag_high';
  return {
    style,
    leadFoot,
    guardLine,
    weightOnLead: isYuu ? 0.56 : 0.44,
    forwardMomentumMps: 0,
    pose: buildReferencePosture(guardLine, leadFoot, style),
  };
}

/** Linearly blends two MartialPoseChannels for smooth partial-recovery or interrupt transitions. */
export function blendPoseChannels(a: MartialPoseChannels, b: MartialPoseChannels, t: number): MartialPoseChannels {
  const u = Math.max(0, Math.min(1, t));
  const l3 = (x: [number, number, number], y: [number, number, number]): [number, number, number] => [
    x[0] + (y[0] - x[0]) * u,
    x[1] + (y[1] - x[1]) * u,
    x[2] + (y[2] - x[2]) * u,
  ];
  return {
    hipsPos: l3(a.hipsPos, b.hipsPos),
    hipsRot: l3(a.hipsRot, b.hipsRot),
    spineRot: l3(a.spineRot, b.spineRot),
    chestRot: l3(a.chestRot, b.chestRot),
    headRot: l3(a.headRot, b.headRot),
    armR: l3(a.armR, b.armR),
    forearmR: l3(a.forearmR, b.forearmR),
    handR: l3(a.handR, b.handR),
    armL: l3(a.armL, b.armL),
    forearmL: l3(a.forearmL, b.forearmL),
    thighR: l3(a.thighR, b.thighR),
    calfR: l3(a.calfR, b.calfR),
    thighL: l3(a.thighL, b.thighL),
    calfL: l3(a.calfL, b.calfL),
  };
}
