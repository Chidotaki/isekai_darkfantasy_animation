import { quatClampConeTwist, quatInvert, quatMultiply, quatNormalize, quatShortestArc, quatSlerp } from '../math/quat.js';
import { type ReadonlyVec3, vec3Dist, vec3Len, vec3Sub } from '../math/vec3.js';
import { type PoseBuffer, type VoxelBoneName } from '../rig/voxelRig.js';
import { type MultiBoneIkReport } from './fabrik.js';

/**
 * Multi-bone Cyclic Coordinate Descent (CCD) IK solver with per-bone damping & rotational cone/twist limits.
 * Ideal for spine + chest + neck aiming or soft arm follow-through toward dynamic targets.
 */
export function solveCcdChain(
  pose: PoseBuffer,
  chainBones: readonly VoxelBoneName[],
  targetWorld: ReadonlyVec3,
  opts: {
    toleranceM?: number;
    maxIterations?: number;
    dampingPerJoint?: number;
    weight?: number;
    enforceLimits?: boolean;
  } = {},
): MultiBoneIkReport {
  if (chainBones.length < 2) {
    return { iterations: 0, reached: false, finalErrorM: Infinity };
  }
  const tol = opts.toleranceM ?? 0.003;
  const maxIter = opts.maxIterations ?? 14;
  const damping = Math.max(0.05, Math.min(1, opts.dampingPerJoint ?? 0.65));
  const weight = Math.max(0, Math.min(1, opts.weight ?? 1));
  if (weight < 1e-6) return { iterations: 0, reached: true, finalErrorM: 0 };

  const indices = chainBones.map((n) => pose.indexOf(n));
  const origLocalQuats = indices.map((idx) => pose.getLocalQuat(idx));
  const endIdx = indices[indices.length - 1]!;

  pose.evaluateFK();
  let err = vec3Dist(pose.getWorldTransform(endIdx).t, targetWorld);
  let iter = 0;

  while (iter < maxIter && err > tol) {
    iter++;
    for (let i = indices.length - 2; i >= 0; i--) {
      const jointIdx = indices[i]!;
      const jointXf = pose.getWorldTransform(jointIdx);
      const endPos = pose.getWorldTransform(endIdx).t;
      const toEnd = vec3Sub(endPos, jointXf.t);
      const toTarget = vec3Sub(targetWorld, jointXf.t);
      if (vec3Len(toEnd) < 1e-7 || vec3Len(toTarget) < 1e-7) continue;

      const fullDelta = quatShortestArc(toEnd, toTarget);
      const dampedDelta = quatSlerp([0, 0, 0, 1], fullDelta, damping);
      const newWorldQ = quatNormalize(quatMultiply(dampedDelta, jointXf.q));
      const parentIdx = pose.rig.bones[jointIdx]!.parentIndex;
      const parentQ = parentIdx === -1 ? ([0, 0, 0, 1] as const) : pose.getWorldTransform(parentIdx).q;
      let newLocalQ = quatNormalize(quatMultiply(quatInvert(parentQ), newWorldQ));

      if (opts.enforceLimits) {
        const lim = pose.rig.bones[jointIdx]!.limit;
        newLocalQ = quatClampConeTwist(newLocalQ, lim.twistAxis, lim.maxSwingRad, lim.minTwistRad, lim.maxTwistRad);
      }

      pose.setLocalQuat(jointIdx, newLocalQ);
      pose.evaluateFK(true);
    }
    err = vec3Dist(pose.getWorldTransform(endIdx).t, targetWorld);
  }

  if (weight < 1 - 1e-6) {
    for (let i = 0; i < indices.length - 1; i++) {
      const idx = indices[i]!;
      pose.setLocalQuat(idx, quatSlerp(origLocalQuats[i]!, pose.getLocalQuat(idx), weight));
    }
    pose.evaluateFK(true);
    err = vec3Dist(pose.getWorldTransform(endIdx).t, targetWorld);
  }

  return {
    iterations: iter,
    reached: err <= tol * 2,
    finalErrorM: err,
  };
}
