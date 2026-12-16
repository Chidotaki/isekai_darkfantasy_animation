import { type Transform, identityTransform, transformPoint, xfInvert, xfMultiply } from '../math/mat4.js';
import { type ReadonlyVec3, type Vec3, vec3Dist, vec3Len, vec3Normalize, vec3Sub } from '../math/vec3.js';
import { segmentToSegmentClosest } from '../interaction/collision.js';
import { MC_PX, PoseBuffer, type VoxelRigSpec, type WeaponSocketSpec } from './voxelRig.js';

export interface LocalBoxBounds {
  readonly min: ReadonlyVec3;
  readonly max: ReadonlyVec3;
}

/**
 * Full 6-DOF Weapon Coordinate Contract separating wrist, hand, palm grasp volume,
 * character grip frame, weapon socket, weapon model origin, handle, crossguard, blade base/tip, and proxy.
 */
export interface WeaponGripContract {
  readonly weaponId: string;
  readonly rigId: string;
  readonly scale: number;
  readonly wristBone: 'Hand_R' | 'Hand_L';
  readonly forearmBone: 'Forearm_R' | 'Forearm_L';
  readonly socketBone: 'Weapon_R' | 'Weapon_L';
  /** V2 uses the distal palm envelope in actual Hand_R space. */
  readonly palmInHand?: LocalBoxBounds;
  /** Palm center in Forearm local coordinates (center of the 4x4 fist grasp zone). */
  readonly palmCenterInForearmLocal: ReadonlyVec3;
  /** Grasp volume AABB in Forearm local coordinates (`4x4` fist interior). */
  readonly palmGraspVolumeInForearm: LocalBoxBounds;
  /** Full rigid lower forearm + fist box bounds in Forearm local coordinates. */
  readonly forearmBoxBoundsLocal: LocalBoxBounds;
  /** Rigid 6-DOF transform from `wristBone` frame to the character's intended grasp frame. */
  readonly characterGripLocal: Transform;
  /** Rigid 6-DOF transform from `weapon` model origin to the weapon handle's grasp frame. */
  readonly weaponGripLocal: Transform;
  /** Handle axis span `[pommelEnd, guardStart]` in weapon model coordinates. */
  readonly handleSpanLocal: readonly [ReadonlyVec3, ReadonlyVec3];
  /** Crossguard AABB in weapon model coordinates. */
  readonly crossguardBoundsLocal: LocalBoxBounds;
  /** Blade base (just ahead of crossguard) and tip in weapon model coordinates. */
  readonly bladeBaseLocal: ReadonlyVec3;
  readonly bladeTipLocal: ReadonlyVec3;
  readonly bladeEdgeDirLocal: ReadonlyVec3;
  readonly bladeRadiusM: number;
  readonly bladeColorHex: number;
  readonly edgeColorHex: number;
  readonly hiltColorHex: number;
}

export interface WeaponGripDiagnostics {
  readonly weaponId: string;
  readonly gripPosErrorM: number;
  readonly gripOrientationErrorDeg: number;
  readonly handleToPalmOverlapRatio: number;
  readonly crossguardToFistClearanceCm: number;
  readonly bladeBaseToFistClearanceCm: number;
  readonly crossguardBuriedInFist: boolean;
  readonly minBladeToHeadPlusHairBoxCm: number;
  readonly minBladeToTorsoBoxCm: number;
  readonly minNonHandBodyClearanceCm: number;
  readonly wristRelativeToFistDeg: number;
  readonly bladeTipWorld: Vec3;
  readonly bladeBaseWorld: Vec3;
}

/** Builds the calibrated 6-DOF WeaponGripContract for Yuu or Kairyu on classic-4px voxel anatomy. */
export function buildWeaponGripContract(rig: VoxelRigSpec, weapon?: WeaponSocketSpec): WeaponGripContract {
  const s = rig.metadata.scale;
  const px = MC_PX * s;
  const wSpec = weapon ?? rig.weapons[0];
  const weaponId = wSpec?.weaponId ?? `${rig.metadata.id}_sword`;
  const isYuu = rig.metadata.id === 'asakura-yuu';

  // Forearm box (`glbExporter.ts` lower arm: wPx=3.92, hPx=6.25, dPx=3.92, localCenter=[0, -2.875*px, 0])
  // Thus in Forearm_R space: x,z in [-1.96..1.96]*px, y in [-6.00..+0.25]*px.
  // Hand_R sits at [0, -5.2*px, 0] inside Forearm_R — exact center of the lower fist ring!
  const fistHalfXZ = 1.96 * px;
  // The rotating rectangular cuff has a wider diagonal than the rigid fist.
  const guardStart = rig.visual.seamless ? 2.92 : 2.60;
  const guardEnd = guardStart + 0.62;
  const bladeStartZ = wSpec?.gripOffsetLocal[2] ?? 3.22 * px; // +0.1674m (3.3cm knuckle clearance across +/-22 deg wrist sweeps)
  const tipZ = wSpec?.tipOffsetLocal[2] ?? (isYuu ? 0.94 * s : 0.92 * s);

  return {
    weaponId,
    rigId: rig.metadata.id,
    scale: s,
    wristBone: 'Hand_R',
    forearmBone: 'Forearm_R',
    socketBone: 'Weapon_R',
    palmCenterInForearmLocal: [0, -5.2 * px, 0],
    ...(rig.visual.seamless ? {palmInHand: {
      min: [-fistHalfXZ, -1.5*px, -fistHalfXZ] as Vec3,
      max: [fistHalfXZ, -0.5*px, fistHalfXZ] as Vec3,
    }} : {}),
    palmGraspVolumeInForearm: {
      min: [-fistHalfXZ, -6.0 * px, -fistHalfXZ],
      max: [fistHalfXZ, -4.1 * px, fistHalfXZ],
    },
    forearmBoxBoundsLocal: {
      min: [-fistHalfXZ, -6.0 * px, -fistHalfXZ],
      max: [fistHalfXZ, 0.25 * px, fistHalfXZ],
    },
    // Character grip aligns weapon +Z forward cleanly out of the knuckles (+Z) and cutting edge +Y upward
    characterGripLocal: rig.visual.seamless ? {...identityTransform(), t: [0,-0.7*px,0]} : identityTransform(),
    weaponGripLocal: identityTransform(),
    // Handle spans through palm [-2.85px .. +2.60px] so pommel clears -Z back of fist (-1.96px) and guard clears +/-22 deg wrist sweeps
    handleSpanLocal: [
      [0, 0, -2.85 * px],
      [0, 0, guardStart * px],
    ],
    // Crossguard sits strictly IN FRONT OF the fist front face (+1.96px) with knuckle clearance: z in [2.60px .. 3.22px] -> 0mm burial!
    crossguardBoundsLocal: {
      min: [-0.024 * s, -0.072 * s, guardStart * px],
      max: [0.024 * s, 0.072 * s, guardEnd * px],
    },
    bladeBaseLocal: [0, 0, Math.max(guardEnd * px, bladeStartZ)],
    bladeTipLocal: [0, 0, tipZ],
    bladeEdgeDirLocal: [0, 1, 0],
    bladeRadiusM: wSpec?.bladeRadiusM ?? 0.032,
    bladeColorHex: isYuu ? 0x9fb8d8 : 0xc29a8c,
    edgeColorHex: isYuu ? 0x38bdf8 : 0xf43f5e,
    hiltColorHex: isYuu ? 0x1e293b : 0x78350f,
  };
}

/**
 * Computes the single authoritative 6-DOF world transform of the weapon model:
 *   weaponWorld = handWorld * characterGripLocal * inverse(weaponGripLocal)
 * Never double-applied with Weapon_R!
 */
export function computeWeaponWorldTransform(handWorld: Transform, contract: WeaponGripContract): Transform {
  const withCharGrip = xfMultiply(handWorld, contract.characterGripLocal);
  return xfMultiply(withCharGrip, xfInvert(contract.weaponGripLocal));
}

/** Computes exact world-space distance from a point `p` in local OBB coordinates to an axis-aligned box. */
function distancePointToLocalBox(p: ReadonlyVec3, box: LocalBoxBounds): number {
  const dx = Math.max(0, Math.max(box.min[0] - p[0], p[0] - box.max[0]));
  const dy = Math.max(0, Math.max(box.min[1] - p[1], p[1] - box.max[1]));
  const dz = Math.max(0, Math.max(box.min[2] - p[2], p[2] - box.max[2]));
  return Math.hypot(dx, dy, dz);
}

/** Signed clearance from a point to a local box (negative = buried inside the box!). */
function signedClearancePointToLocalBox(p: ReadonlyVec3, box: LocalBoxBounds): number {
  const outside = distancePointToLocalBox(p, box);
  if (outside > 0) return outside;
  const dx = Math.min(p[0] - box.min[0], box.max[0] - p[0]);
  const dy = Math.min(p[1] - box.min[1], box.max[1] - p[1]);
  const dz = Math.min(p[2] - box.min[2], box.max[2] - p[2]);
  return -Math.min(dx, dy, dz);
}

/** Evaluates full 6-DOF weapon attachment, fist grasp overlap, crossguard burial, and 3D head/torso OBB clearance. */
export function evaluateWeaponGripDiagnostics(
  pose: PoseBuffer,
  contract: WeaponGripContract,
): WeaponGripDiagnostics {
  pose.evaluateFK();
  const s = contract.scale;
  const px = MC_PX * s;

  const handXf = pose.getWorldTransform(pose.indexOf(contract.wristBone));
  const socketXf = pose.getWorldTransform(pose.indexOf(contract.socketBone));
  const expectedWeaponXf = computeWeaponWorldTransform(handXf, contract);
  const actualWeaponXf = pose.rig.visual.seamless ? socketXf : xfMultiply(socketXf, contract.characterGripLocal);

  const gripPosErrorM = vec3Dist(expectedWeaponXf.t, actualWeaponXf.t);
  const expDir = vec3Normalize(transformPoint(expectedWeaponXf, [0, 0, 1]).map((v, i) => v - expectedWeaponXf.t[i]!) as Vec3);
  const actDir = vec3Normalize(transformPoint(actualWeaponXf, [0, 0, 1]).map((v, i) => v - actualWeaponXf.t[i]!) as Vec3);
  const dot = Math.max(-1, Math.min(1, expDir[0] * actDir[0] + expDir[1] * actDir[1] + expDir[2] * actDir[2]));
  const gripOrientationErrorDeg = (Math.acos(dot) * 180) / Math.PI;

  // This broad phase follows the rigid distal ring. The cuff and the rest
  // of the body require the rendered-triangle check in inspectSkinnedSurface.
  const faInv = xfInvert(contract.palmInHand ? handXf : pose.getWorldTransform(pose.indexOf(contract.forearmBone)));
  // Sample handle along its span in Forearm_R space to verify it occupies the grasp volume
  const [hA, hB] = contract.handleSpanLocal;
  let insidePalmSamples = 0;
  const H_SAMPLES = 16;
  for (let i = 0; i <= H_SAMPLES; i++) {
    const u = i / H_SAMPLES;
    const lp: Vec3 = [hA[0] + (hB[0] - hA[0]) * u, hA[1] + (hB[1] - hA[1]) * u, hA[2] + (hB[2] - hA[2]) * u];
    const inFa = transformPoint(faInv, transformPoint(actualWeaponXf, lp));
    if (distancePointToLocalBox(inFa, contract.palmInHand ?? contract.palmGraspVolumeInForearm) <= 0.002) {
      insidePalmSamples++;
    }
  }
  const handleToPalmOverlapRatio = insidePalmSamples / (H_SAMPLES + 1);

  // Check crossguard back corners in Forearm_R space to detect any fist burial
  const cg = contract.crossguardBoundsLocal;
  const guardBackPts: Vec3[] = [
    [cg.min[0], cg.min[1], cg.min[2]],
    [cg.max[0], cg.min[1], cg.min[2]],
    [cg.min[0], cg.max[1], cg.min[2]],
    [cg.max[0], cg.max[1], cg.min[2]],
    [0, 0, cg.min[2]],
  ];
  let minGuardClearM = Infinity;
  for (const pt of guardBackPts) {
    const inFa = transformPoint(faInv, transformPoint(actualWeaponXf, pt));
    minGuardClearM = Math.min(minGuardClearM, signedClearancePointToLocalBox(inFa, contract.palmInHand ?? contract.forearmBoxBoundsLocal));
  }
  const bladeBaseInFa = transformPoint(faInv, transformPoint(actualWeaponXf, contract.bladeBaseLocal));
  const bladeBaseClearM = signedClearancePointToLocalBox(bladeBaseInFa, contract.palmInHand ?? contract.forearmBoxBoundsLocal);

  // Measure actual 3D OBB distance from blade segment to Head (8x8x8 + 0.45px hair overlay) & Torso (8x12x4 + 0.25px jacket)
  const headInv = xfInvert(pose.getWorldTransform(pose.indexOf('Head')));
  const chestInv = xfInvert(pose.getWorldTransform(pose.indexOf('Chest')));
  const headPad = 0.45 * px;
  const headBox: LocalBoxBounds = {
    min: [-4 * px - headPad, -headPad, -4 * px - headPad],
    max: [4 * px + headPad, 8 * px + headPad, 4 * px + headPad],
  };
  const torsoPad = 0.25 * px;
  const torsoBox: LocalBoxBounds = {
    min: [-4 * px - torsoPad, -8 * px - torsoPad, -2 * px - torsoPad],
    max: [4 * px + torsoPad, 4 * px + torsoPad, 2 * px + torsoPad],
  };

  let minHeadDistM = Infinity;
  let minTorsoDistM = Infinity;
  const B_SAMPLES = 24;
  for (let i = 0; i <= B_SAMPLES; i++) {
    const u = i / B_SAMPLES;
    const lp: Vec3 = [
      contract.bladeBaseLocal[0] + (contract.bladeTipLocal[0] - contract.bladeBaseLocal[0]) * u,
      contract.bladeBaseLocal[1] + (contract.bladeTipLocal[1] - contract.bladeBaseLocal[1]) * u,
      contract.bladeBaseLocal[2] + (contract.bladeTipLocal[2] - contract.bladeBaseLocal[2]) * u,
    ];
    const wp = transformPoint(actualWeaponXf, lp);
    const inHead = transformPoint(headInv, wp);
    const inChest = transformPoint(chestInv, wp);
    minHeadDistM = Math.min(minHeadDistM, distancePointToLocalBox(inHead, headBox) - 0.012);
    minTorsoDistM = Math.min(minTorsoDistM, distancePointToLocalBox(inChest, torsoBox) - 0.012);
  }

  // Also verify clearance from Thigh_R/L, Calf_R/L, UpperArm_L (excluding intentional Forearm_R hand grasp)
  const bBaseW = transformPoint(actualWeaponXf, contract.bladeBaseLocal);
  const bTipW = transformPoint(actualWeaponXf, contract.bladeTipLocal);
  let minOtherBodyM = Math.min(minHeadDistM, minTorsoDistM);
  for (const [bStart, bEnd, rad] of [
    ['UpperArm_L', 'Forearm_L', 2.0 * px],
    ['Forearm_L', 'Hand_L', 2.0 * px],
    ['Thigh_R', 'Calf_R', 2.0 * px],
    ['Calf_R', 'Foot_R', 2.0 * px],
    ['Thigh_L', 'Calf_L', 2.0 * px],
    ['Calf_L', 'Foot_L', 2.0 * px],
  ] as const) {
    const seg = segmentToSegmentClosest(bBaseW, bTipW, pose.getWorldPos(bStart), pose.getWorldPos(bEnd), 0.014, rad);
    minOtherBodyM = Math.min(minOtherBodyM, seg.surfaceGapM);
  }

  // V2 palm and socket share Hand_R. V1 has an independently rotating socket inside a rigid forearm.
  const handRelQ = pose.getLocalQuat(pose.indexOf(contract.wristBone));
  const wristRelativeToFistDeg = pose.rig.visual.seamless ? gripOrientationErrorDeg : (2 * Math.acos(Math.max(-1, Math.min(1, Math.abs(handRelQ[3])))) * 180) / Math.PI;

  return {
    weaponId: contract.weaponId,
    gripPosErrorM,
    gripOrientationErrorDeg,
    handleToPalmOverlapRatio,
    crossguardToFistClearanceCm: Number((minGuardClearM * 100).toFixed(3)),
    bladeBaseToFistClearanceCm: Number((bladeBaseClearM * 100).toFixed(3)),
    crossguardBuriedInFist: minGuardClearM < -0.002,
    minBladeToHeadPlusHairBoxCm: Number((minHeadDistM * 100).toFixed(2)),
    minBladeToTorsoBoxCm: Number((minTorsoDistM * 100).toFixed(2)),
    minNonHandBodyClearanceCm: Number((minOtherBodyM * 100).toFixed(2)),
    wristRelativeToFistDeg: Number(wristRelativeToFistDeg.toFixed(2)),
    bladeTipWorld: bTipW,
    bladeBaseWorld: bBaseW,
  };
}
