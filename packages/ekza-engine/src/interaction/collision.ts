import { transformPoint, xfMultiply } from '../math/mat4.js';
import { type ReadonlyVec3, type Vec3, vec3Add, vec3Dist, vec3Dot, vec3Lerp, vec3Normalize, vec3Scale, vec3Sub } from '../math/vec3.js';
import { PoseBuffer, type WeaponSocketSpec } from '../rig/voxelRig.js';
import { buildWeaponGripContract, computeWeaponWorldTransform } from '../rig/weaponGrip.js';

export interface WorldSegment {
  readonly a: Vec3; // grip
  readonly b: Vec3; // tip
  readonly radiusM: number;
}

export interface ClosestSegmentsResult {
  readonly pointOnA: Vec3;
  readonly pointOnB: Vec3;
  readonly s: number; // [0..1] along segment A
  readonly t: number; // [0..1] along segment B
  readonly centerDistM: number;
  readonly surfaceGapM: number; // negative = penetration depth
  readonly normalAtoB: Vec3;
}

export interface SweptContactResult extends ClosestSegmentsResult {
  readonly subframeAlpha: number; // [0..1] between prev and curr
  readonly contacted: boolean;
}

/** Exact analytical closest approach between two 3D line segments P1Q1 and P2Q2 (Ericson, Real-Time Collision Detection). */
export function segmentToSegmentClosest(
  p1: ReadonlyVec3,
  q1: ReadonlyVec3,
  p2: ReadonlyVec3,
  q2: ReadonlyVec3,
  radius1 = 0,
  radius2 = 0,
): ClosestSegmentsResult {
  const d1 = vec3Sub(q1, p1);
  const d2 = vec3Sub(q2, p2);
  const r = vec3Sub(p1, p2);
  const a = vec3Dot(d1, d1);
  const e = vec3Dot(d2, d2);
  const f = vec3Dot(d2, r);
  const EPS = 1e-10;

  let s = 0;
  let t = 0;

  if (a <= EPS && e <= EPS) {
    s = 0;
    t = 0;
  } else if (a <= EPS) {
    s = 0;
    t = Math.max(0, Math.min(1, f / e));
  } else {
    const c = vec3Dot(d1, r);
    if (e <= EPS) {
      t = 0;
      s = Math.max(0, Math.min(1, -c / a));
    } else {
      const b = vec3Dot(d1, d2);
      const denom = a * e - b * b;
      s = denom !== 0 ? Math.max(0, Math.min(1, (b * f - c * e) / denom)) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.max(0, Math.min(1, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.max(0, Math.min(1, (b - c) / a));
      }
    }
  }

  const pointOnA = vec3Add(p1, vec3Scale(d1, s));
  const pointOnB = vec3Add(p2, vec3Scale(d2, t));
  const diff = vec3Sub(pointOnB, pointOnA);
  const centerDistM = vec3Dist(pointOnA, pointOnB);
  const normalAtoB = centerDistM > 1e-7 ? vec3Normalize(diff) : ([0, 1, 0] as Vec3);
  const surfaceGapM = centerDistM - (radius1 + radius2);

  return { pointOnA, pointOnB, s, t, centerDistM, surfaceGapM, normalAtoB };
}

export function getWeaponSegmentWorld(pose: PoseBuffer, weapon?: WeaponSocketSpec): WorldSegment {
  pose.evaluateFK();
  const contract = buildWeaponGripContract(pose.rig, weapon);
  const socketName = weapon?.socketBone ?? contract.socketBone;
  const socketXf = pose.getWorldTransform(pose.indexOf(socketName));
  const handXf = pose.getWorldTransform(pose.indexOf(contract.wristBone));
  // If Weapon_R is identity relative to Hand_R, socketXf == handXf; either way compute authoritative weapon transform
  const weapXf = pose.rig.visual.seamless ? socketXf :
    vec3Dist(socketXf.t, handXf.t) < 1e-5
      ? computeWeaponWorldTransform(handXf, contract)
      : xfMultiply(socketXf, contract.characterGripLocal);
  return {
    a: transformPoint(weapXf, contract.bladeBaseLocal),
    b: transformPoint(weapXf, contract.bladeTipLocal),
    radiusM: weapon?.bladeRadiusM ?? contract.bladeRadiusM,
  };
}

/** Swept subframe weapon-to-weapon contact detection across [prev -> curr]. */
export function checkSweptWeaponContact(
  aPrev: WorldSegment,
  aCurr: WorldSegment,
  bPrev: WorldSegment,
  bCurr: WorldSegment,
  substeps = 8,
  contactToleranceM = 0.025,
): SweptContactResult {
  let best: ClosestSegmentsResult | null = null;
  let bestAlpha = 0;

  for (let i = 0; i <= substeps; i++) {
    const alpha = i / substeps;
    const pa = vec3Lerp(aPrev.a, aCurr.a, alpha);
    const qa = vec3Lerp(aPrev.b, aCurr.b, alpha);
    const pb = vec3Lerp(bPrev.a, bCurr.a, alpha);
    const qb = vec3Lerp(bPrev.b, bCurr.b, alpha);
    const res = segmentToSegmentClosest(pa, qa, pb, qb, aCurr.radiusM, bCurr.radiusM);
    if (!best || res.surfaceGapM < best.surfaceGapM) {
      best = res;
      bestAlpha = alpha;
    }
  }

  return {
    ...best!,
    subframeAlpha: bestAlpha,
    contacted: best!.surfaceGapM <= contactToleranceM,
  };
}

export interface BodyPenetrationResult {
  readonly minClearanceM: number;
  readonly maxPenetrationM: number;
  readonly closestBone: string;
}

/** Checks attacking blade segment against target fighter body bone capsules. */
export function checkWeaponBodyPenetration(weapon: WorldSegment, targetPose: PoseBuffer): BodyPenetrationResult {
  targetPose.evaluateFK();
  let minClearanceM = Infinity;
  let maxPenetrationM = 0;
  let closestBone = 'Chest';

  for (const b of targetPose.rig.bones) {
    if (b.name.startsWith('Weapon_') || b.name === 'Root') continue;
    const p1 = targetPose.getWorldTransform(b.index).t;
    const p2 = transformPoint(targetPose.getWorldTransform(b.index), b.comOffsetLocal);
    const res = segmentToSegmentClosest(weapon.a, weapon.b, p1, p2, weapon.radiusM, b.collisionRadius);
    if (res.surfaceGapM < minClearanceM) {
      minClearanceM = res.surfaceGapM;
      closestBone = b.name;
    }
    if (res.surfaceGapM < 0) {
      maxPenetrationM = Math.max(maxPenetrationM, -res.surfaceGapM);
    }
  }

  return { minClearanceM, maxPenetrationM, closestBone };
}
