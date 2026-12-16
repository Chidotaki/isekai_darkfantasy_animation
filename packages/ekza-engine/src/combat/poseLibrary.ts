import { type CombatMotionState, type GuardLineId, type MartialPoseChannels, type MartialStyleId } from './stateMachine.js';

export type CalibratedPresetPoseId =
  | 'neutral_relaxed_stance'
  | 'relaxed_weapon_hold'
  | 'natural_combat_guard_yuu'
  | 'natural_combat_guard_kairyu';

/**
 * Calibrated, voxel-proportion-aware pure-FK static pose library (Phase 34 Section 6 & 12).
 * All angles account for classic-4px geometry (`8x8x8` head + `0.45px` hair, `4x4` rigid fists, rigid shins):
 * - Stationary knees remain in a natural `10–21 deg` athletic band (NOT `55–63 deg` deep squats).
 * - Rigid shins stay `<= 12 deg` from vertical so rendered boot soles sit cleanly on `floorY`.
 * - `Hand_R` stays aligned (`<= 17 deg`) with `Forearm_R` so rigid 4x4 fists match sword orientation.
 */
export function buildCalibratedStaticPose(
  preset: CalibratedPresetPoseId,
  leadFoot: 'L' | 'R' = 'L',
): MartialPoseChannels {
  const leadYaw = leadFoot === 'L' ? -0.14 : 0.14;

  switch (preset) {
    case 'neutral_relaxed_stance': {
      // Natural upright standing without weapon: soft knee ease (~8-10 deg), shins near vertical (<= 5 deg),
      // full-foot contact (0.00cm sole sink on both feet), arms hanging softly outside the 8x12x4 torso.
      return {
        hipsPos: [0.004, 0.0035, 0.0],
        hipsRot: [0.015, -0.06, -0.006],
        spineRot: [0.025, 0.02, 0.004],
        chestRot: [0.02, 0.04, 0],
        headRot: [-0.03, 0.0, 0],
        armR: [-0.08, -0.05, -0.10],
        forearmR: [-0.18, 0.04, 0.03],
        handR: [0.02, 0.02, 0],
        armL: [-0.06, 0.05, 0.10],
        forearmL: [-0.16, -0.04, -0.03],
        thighL: [-0.14, 0.04, 0.02],
        calfL: [0.15, 0, 0],
        thighR: [-0.13, -0.04, -0.02],
        calfR: [0.14, 0, 0],
      };
    }

    case 'relaxed_weapon_hold': {
      // One-handed relaxed sword carry: natural standing balance (~9-11 deg knees, 0.00cm sole sink),
      // forearm bent gently forward (~23 deg), sword held comfortably at side-front low diagonal,
      // blade tip well clear of ground & thigh, aligned fist (wrist < 11 deg).
      return {
        hipsPos: [0.006, 0.0035, 0.004],
        hipsRot: [0.02, -0.09, -0.008],
        spineRot: [0.03, 0.04, 0],
        chestRot: [0.03, 0.06, -0.01],
        headRot: [-0.04, -0.01, 0],
        armR: [-0.20, -0.08, -0.15],
        forearmR: [-0.40, 0.06, 0.04],
        handR: [0.18, 0.03, -0.03],
        armL: [-0.10, 0.08, 0.13],
        forearmL: [-0.24, -0.05, -0.02],
        thighL: [-0.17, 0.05, 0.025],
        calfL: [0.18, 0, 0],
        thighR: [-0.15, -0.05, -0.025],
        calfR: [0.16, 0, 0],
      };
    }

    case 'natural_combat_guard_yuu': {
      // Voxel-adapted Pflug (Mid-Guard): grounded ~17 deg front / ~13 deg rear knees, shins <= 6 deg
      // (`full_foot / full_foot`, 0.00cm sole sink!), hilt ahead of lower right ribs, forearm clear of chest,
      // blade pointing forward-upward at ~38 deg threat slope, aligned 4x4 fist (`wrist <= 15 deg`).
      const leadYaw = leadFoot === 'L' ? -0.14 : 0.14;
      const spineYaw = leadYaw * 0.22;
      const chestYaw = leadYaw * 0.28 - 0.02;
      const lLegs =
        leadFoot === 'L'
          ? {
              thighL: [-0.26, 0.05, 0.03] as [number, number, number],
              calfL: [0.27, 0, 0] as [number, number, number],
              thighR: [-0.23, -0.06, -0.03] as [number, number, number],
              calfR: [0.24, 0, 0] as [number, number, number],
            }
          : {
              thighR: [-0.26, -0.05, -0.03] as [number, number, number],
              calfR: [0.27, 0, 0] as [number, number, number],
              thighL: [-0.23, 0.06, 0.03] as [number, number, number],
              calfL: [0.24, 0, 0] as [number, number, number],
            };
      return {
        hipsPos: [leadFoot === 'L' ? 0.010 : -0.010, 0.000, 0.010],
        hipsRot: [0.03, leadYaw, leadFoot === 'L' ? -0.01 : 0.01],
        ...lLegs,
        spineRot: [0.06, spineYaw, 0],
        chestRot: [0.05, chestYaw, 0],
        headRot: [-0.08, -(leadYaw + spineYaw + chestYaw) * 0.94, 0],
        armR: [-0.52, -0.12, -0.18],
        forearmR: [-0.66, 0.08, 0.08],
        handR: [0.24, 0.05, 0.04],
        armL: [-0.40, 0.22, 0.22],
        forearmL: [-0.68, -0.10, 0.03],
      };
    }

    case 'natural_combat_guard_kairyu': {
      // Voxel-adapted Vom Tag (High Shoulder-Ready Threat): grounded ~17 deg front / ~13 deg rear knees,
      // full-foot contact on BOTH feet (0.00cm sole sink!), right arm abducted & positioned clearly ahead/right of the
      // 8x8x8 Head + 0.45px hair overlay (>24cm 3D clearance!), aligned fist (`wrist <= 14 deg`).
      const coilYaw = leadFoot === 'L' ? -0.16 : 0.14;
      const spineYaw = -0.05;
      const chestYaw = -0.07;
      const lLegs =
        leadFoot === 'L'
          ? {
              thighL: [-0.26, 0.05, 0.03] as [number, number, number],
              calfL: [0.27, 0, 0] as [number, number, number],
              thighR: [-0.23, -0.06, -0.03] as [number, number, number],
              calfR: [0.24, 0, 0] as [number, number, number],
            }
          : {
              thighR: [-0.26, -0.05, -0.03] as [number, number, number],
              calfR: [0.27, 0, 0] as [number, number, number],
              thighL: [-0.23, 0.06, 0.03] as [number, number, number],
              calfL: [0.24, 0, 0] as [number, number, number],
            };
      return {
        hipsPos: [-0.008, 0.000, -0.006],
        hipsRot: [0.03, coilYaw, -0.01],
        ...lLegs,
        spineRot: [0.05, spineYaw, 0],
        chestRot: [0.04, chestYaw, -0.02],
        headRot: [-0.07, -(coilYaw + spineYaw + chestYaw) * 0.94, 0.01],
        armR: [-0.98, -0.18, -0.44],
        forearmR: [-0.62, -0.10, -0.08],
        handR: [0.22, -0.06, -0.06],
        armL: [-0.46, 0.26, 0.24],
        forearmL: [-0.64, -0.10, 0.02],
      };
    }
  }
}

export function getCalibratedGuardLineForStyle(style: MartialStyleId): GuardLineId {
  return style === 'crimson_rival' ? 'vom_tag_high' : 'pflug_mid';
}

export function createCalibratedStateFromPreset(
  preset: CalibratedPresetPoseId,
  style: MartialStyleId = 'azure_duelist',
): CombatMotionState {
  const guardLine: GuardLineId =
    preset === 'natural_combat_guard_kairyu' ? 'vom_tag_high' : 'pflug_mid';
  return {
    style,
    leadFoot: 'L',
    guardLine,
    weightOnLead: preset === 'natural_combat_guard_kairyu' ? 0.47 : 0.54,
    forwardMomentumMps: 0,
    pose: buildCalibratedStaticPose(preset, 'L'),
  };
}
