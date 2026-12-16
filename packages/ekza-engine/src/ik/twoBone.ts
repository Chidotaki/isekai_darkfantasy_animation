import { type Transform } from '../math/mat4.js';
import {
  type Quat,
  type ReadonlyQuat,
  quatClampConeTwist,
  quatFromAxisAngle,
  quatInvert,
  quatMultiply,
  quatNormalize,
  quatRotateVec3,
  quatShortestArc,
} from '../math/quat.js';
import { type ReadonlyVec3, type Vec3, vec3Add, vec3Cross, vec3Dist, vec3Dot, vec3Len, vec3Normalize, vec3Scale, vec3Sub } from '../math/vec3.js';
import { type PoseBuffer, type VoxelBoneName } from '../rig/voxelRig.js';

export interface TwoBoneSolveInput {
  readonly parentWorld: Transform;
  readonly upperRest: Transform;
  readonly midRest: Transform;
  readonly endRest: Transform;
  readonly hingeLocal: ReadonlyVec3;
  readonly target: ReadonlyVec3;
  readonly pole: ReadonlyVec3;
  readonly twistRad?: number;
  readonly softM?: number;
  readonly endWorldRotation?: ReadonlyQuat | null;
}

export interface TwoBoneSolveResult {
  readonly upperLocal: Quat;
  readonly midLocal: Quat;
  readonly endLocal: Quat;
  readonly reached: boolean;
  readonly targetErrorM: number;
  readonly stretchRatio: number;
}

function bendAngleForDistance(u: Vec3, v: Vec3, k: Vec3, d: number): number {
  const vPar = vec3Scale(k, vec3Dot(v, k));
  const vPerp = vec3Sub(v, vPar);
  const a = vec3Dot(u, vPerp);
  const b = vec3Dot(u, vec3Cross(k, vPerp));
  const r = Math.hypot(a, b);
  if (r < 1e-12) return 0;
  const c = (d * d - vec3Dot(u, u) - vec3Dot(v, v)) * 0.5 - vec3Dot(u, vPar);
  const base = Math.atan2(b, a);
  const spread = Math.acos(Math.max(-1, Math.min(1, c / r)));
  const candidates = [base + spread, base - spread];
  let best = 0;
  let bestScore = Infinity;
  for (const g of candidates) {
    const rv = vec3Add(vPar, vec3Add(vec3Scale(vPerp, Math.cos(g)), vec3Scale(vec3Cross(k, vPerp), Math.sin(g))));
    const bend = Math.atan2(vec3Dot(k, vec3Cross(u, rv)), vec3Dot(u, rv));
    const wrapped = Math.atan2(Math.sin(g), Math.cos(g));
    const score = (bend < -1e-9 ? 10 : 0) + Math.abs(wrapped);
    if (score < bestScore) {
      bestScore = score;
      best = wrapped;
    }
  }
  return best;
}

export function solveTwoBoneAnalytic(input: TwoBoneSolveInput): TwoBoneSolveResult {
  const pa = input.parentWorld;
  const qU0 = quatNormalize(input.upperRest.q);
  const qM0 = quatNormalize(input.midRest.q);
  const qE0 = quatNormalize(input.endRest.q);
  const tM0 = input.midRest.t;
  const tE0 = input.endRest.t;

  let qU = quatMultiply(pa.q, qU0);
  const a = vec3Add(pa.t, quatRotateVec3(pa.q, input.upperRest.t));
  let qM = quatMultiply(qU, qM0);
  let b = vec3Add(a, quatRotateVec3(qU, tM0));
  let c = vec3Add(b, quatRotateVec3(qM, tE0));

  const l1 = vec3Len(tM0);
  const l2 = vec3Len(tE0);
  const total = Math.max(1e-6, l1 + l2);
  const toTarget = vec3Sub(input.target, a);
  const dRaw = vec3Len(toTarget);
  const xHat = dRaw > 1e-8 ? vec3Scale(toTarget, 1 / dRaw) : vec3Normalize(vec3Sub(c, a), [0, 0, 0], [0, -1, 0]);

  const soft = Math.max(0, input.softM ?? 0);
  let d = dRaw;
  if (soft > 0 && dRaw > total - soft) {
    d = total - soft + soft * (1 - Math.exp(-(dRaw - (total - soft)) / soft));
  }
  const eps = 1e-4 * total;
  const lo = Math.abs(l1 - l2) + eps;
  const hi = total - eps;
  const reachable = dRaw >= lo - 1e-6 && dRaw <= hi + 1e-6;
  d = Math.min(Math.max(d, lo), hi);

  // Bend mid joint around hinge axis
  const k = vec3Normalize(quatRotateVec3(qM, input.hingeLocal), [0, 0, 0], [1, 0, 0]);
  const gamma = bendAngleForDistance(vec3Sub(b, a), vec3Sub(c, b), k, d);
  qM = quatNormalize(quatMultiply(quatFromAxisAngle(k, gamma), qM));
  c = vec3Add(b, quatRotateVec3(qM, tE0));

  // Swing entire chain onto target ray
  const curDir = vec3Sub(c, a);
  const qS = quatShortestArc(curDir, xHat);
  qU = quatNormalize(quatMultiply(qS, qU));
  qM = quatNormalize(quatMultiply(qS, qM));
  b = vec3Add(a, quatRotateVec3(qU, tM0));

  // Twist around chain axis toward pole plane
  const ab = vec3Sub(b, a);
  const m = vec3Sub(ab, vec3Scale(xHat, vec3Dot(ab, xHat)));
  const ap = vec3Sub(input.pole, a);
  const n = vec3Sub(ap, vec3Scale(xHat, vec3Dot(ap, xHat)));
  const phi = vec3Len(m) > 1e-7 && vec3Len(n) > 1e-7 ? Math.atan2(vec3Dot(xHat, vec3Cross(m, n)), vec3Dot(m, n)) : 0;
  const qT = quatFromAxisAngle(xHat, phi + (input.twistRad ?? 0));
  qU = quatNormalize(quatMultiply(qT, qU));
  qM = quatNormalize(quatMultiply(qT, qM));

  const qE = input.endWorldRotation ? quatNormalize(input.endWorldRotation) : quatMultiply(qM, qE0);
  const upperLocal = quatNormalize(quatMultiply(quatInvert(pa.q), qU));
  const midLocal = quatNormalize(quatMultiply(quatInvert(qU), qM));
  const endLocal = quatNormalize(quatMultiply(quatInvert(qM), qE));

  const finalEnd = vec3Add(vec3Add(a, quatRotateVec3(qU, tM0)), quatRotateVec3(qM, tE0));
  const targetErrorM = vec3Dist(finalEnd, input.target);

  return {
    upperLocal,
    midLocal,
    endLocal,
    reached: reachable && targetErrorM <= 1e-3,
    targetErrorM,
    stretchRatio: dRaw / total,
  };
}

/** Solves Two-Bone IK directly on a PoseBuffer with optional weight blending & joint limit enforcement. */
export function applyTwoBoneIkToPose(
  pose: PoseBuffer,
  opts: {
    upperBone: VoxelBoneName;
    midBone: VoxelBoneName;
    endBone: VoxelBoneName;
    hingeLocal: ReadonlyVec3;
    targetWorld: ReadonlyVec3;
    poleWorld: ReadonlyVec3;
    endWorldRotation?: ReadonlyQuat | null;
    twistRad?: number;
    softM?: number;
    weight?: number;
    enforceLimits?: boolean;
  },
): TwoBoneSolveResult {
  const weight = Math.max(0, Math.min(1, opts.weight ?? 1));
  const uIdx = pose.indexOf(opts.upperBone);
  const mIdx = pose.indexOf(opts.midBone);
  const eIdx = pose.indexOf(opts.endBone);
  const parentIdx = pose.rig.bones[uIdx]!.parentIndex;
  const parentWorld: Transform =
    parentIdx === -1 ? { t: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1] } : pose.getWorldTransform(parentIdx);

  const upperDef = pose.rig.bones[uIdx]!;
  const midDef = pose.rig.bones[mIdx]!;
  const endDef = pose.rig.bones[eIdx]!;

  const res = solveTwoBoneAnalytic({
    parentWorld,
    upperRest: { t: pose.getLocalPos(uIdx), q: [...upperDef.restLocal.q], s: [1, 1, 1] },
    midRest: { t: pose.getLocalPos(mIdx), q: [...midDef.restLocal.q], s: [1, 1, 1] },
    endRest: { t: pose.getLocalPos(eIdx), q: [...endDef.restLocal.q], s: [1, 1, 1] },
    hingeLocal: opts.hingeLocal,
    target: opts.targetWorld,
    pole: opts.poleWorld,
    endWorldRotation: opts.endWorldRotation ?? null,
    twistRad: opts.twistRad ?? 0,
    softM: opts.softM ?? 0.02,
  });

  const clampOrKeep = (idx: number, q: Quat): Quat => {
    if (!opts.enforceLimits) return q;
    const lim = pose.rig.bones[idx]!.limit;
    return quatClampConeTwist(q, lim.twistAxis, lim.maxSwingRad, lim.minTwistRad, lim.maxTwistRad);
  };

  if (weight > 1e-6) {
    const curU = pose.getLocalQuat(uIdx);
    const curM = pose.getLocalQuat(mIdx);
    const curE = pose.getLocalQuat(eIdx);
    const targetU = clampOrKeep(uIdx, res.upperLocal);
    const targetM = clampOrKeep(mIdx, res.midLocal);
    const targetE = clampOrKeep(eIdx, res.endLocal);

    const mix = (a: Quat, b: Quat, t: number): Quat => {
      const ba = quatInvert(a);
      const d = quatMultiply(ba, b);
      // Use direct slerp from math/quat
      const len = Math.hypot(d[0], d[1], d[2]);
      if (len < 1e-9 || t >= 1 - 1e-6) return t >= 1 - 1e-6 ? b : a;
      const sign = d[3] < 0 ? -1 : 1;
      const half = Math.atan2(len * sign, d[3] * sign);
      const axis: Vec3 = [d[0] / len, d[1] / len, d[2] / len];
      return quatNormalize(quatMultiply(a, quatFromAxisAngle(axis, 2 * half * t)));
    };

    pose.setLocalQuat(uIdx, mix(curU, targetU, weight));
    pose.setLocalQuat(mIdx, mix(curM, targetM, weight));
    if (opts.endWorldRotation !== undefined) pose.setLocalQuat(eIdx, mix(curE, targetE, weight));
    pose.evaluateFK(true);
  }

  return res;
}
