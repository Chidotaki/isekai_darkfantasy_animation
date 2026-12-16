import { type Quat, quatClampConeTwist, quatInvert, quatMultiply, quatNormalize, quatRotateVec3, quatShortestArc, quatSlerp } from '../math/quat.js';
import { type ReadonlyVec3, type Vec3, vec3Add, vec3Dist, vec3Len, vec3Normalize, vec3Scale, vec3Sub } from '../math/vec3.js';
import { type PoseBuffer, type VoxelBoneName } from '../rig/voxelRig.js';

export interface MultiBoneIkReport {
  readonly iterations: number;
  readonly reached: boolean;
  readonly finalErrorM: number;
}

/**
 * Multi-bone FABRIK (Forward And Backward Reaching Inverse Kinematics) solver with
 * per-joint rotational cone/twist limits and deterministic convergence diagnostics.
 */
export function solveFabrikChain(
  pose: PoseBuffer,
  chainBones: readonly VoxelBoneName[],
  targetWorld: ReadonlyVec3,
  opts: {
    toleranceM?: number;
    maxIterations?: number;
    weight?: number;
    enforceLimits?: boolean;
    poleBiasDir?: ReadonlyVec3;
  } = {},
): MultiBoneIkReport {
  if (chainBones.length < 2) {
    return { iterations: 0, reached: false, finalErrorM: Infinity };
  }
  const tol = opts.toleranceM ?? 0.002;
  const maxIter = opts.maxIterations ?? 16;
  const weight = Math.max(0, Math.min(1, opts.weight ?? 1));
  if (weight < 1e-6) return { iterations: 0, reached: true, finalErrorM: 0 };

  pose.evaluateFK();
  const indices = chainBones.map((n) => pose.indexOf(n));
  const m = indices.length;
  const positions: Vec3[] = indices.map((idx) => pose.getWorldTransform(idx).t);
  const origLocalQuats: Quat[] = indices.map((idx) => pose.getLocalQuat(idx));
  const lengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < m - 1; i++) {
    const l = vec3Dist(positions[i]!, positions[i + 1]!);
    lengths.push(l);
    totalLen += l;
  }

  const rootPos = [...positions[0]!] as Vec3;
  const distToRoot = vec3Dist(rootPos, targetWorld);

  if (opts.poleBiasDir) {
    const bias = vec3Scale(vec3Normalize(opts.poleBiasDir), 0.03);
    for (let i = 1; i < m - 1; i++) positions[i] = vec3Add(positions[i]!, bias);
  }

  let iter = 0;
  let err = vec3Dist(positions[m - 1]!, targetWorld);

  if (distToRoot > totalLen) {
    // Straight stretch toward unreachable target
    const dir = vec3Normalize(vec3Sub(targetWorld, rootPos));
    for (let i = 0; i < m - 1; i++) {
      positions[i + 1] = vec3Add(positions[i]!, vec3Scale(dir, lengths[i]!));
    }
    err = vec3Dist(positions[m - 1]!, targetWorld);
  } else {
    while (iter < maxIter && err > tol) {
      iter++;
      // Backward pass: pin end-effector to target
      positions[m - 1] = [targetWorld[0], targetWorld[1], targetWorld[2]];
      for (let i = m - 2; i >= 0; i--) {
        const dir = vec3Normalize(vec3Sub(positions[i]!, positions[i + 1]!));
        positions[i] = vec3Add(positions[i + 1]!, vec3Scale(dir, lengths[i]!));
      }
      // Forward pass: pin chain root back to rootPos
      positions[0] = [rootPos[0], rootPos[1], rootPos[2]];
      for (let i = 0; i < m - 1; i++) {
        const dir = vec3Normalize(vec3Sub(positions[i + 1]!, positions[i]!));
        positions[i + 1] = vec3Add(positions[i]!, vec3Scale(dir, lengths[i]!));
      }
      err = vec3Dist(positions[m - 1]!, targetWorld);
    }
  }

  // Convert solved world joint positions back into sequential local bone rotations + limits
  for (let i = 0; i < m - 1; i++) {
    pose.evaluateFK(true);
    const boneIdx = indices[i]!;
    const childIdx = indices[i + 1]!;
    const curWorld = pose.getWorldTransform(boneIdx);
    const childWorld = pose.getWorldTransform(childIdx);
    const curDir = vec3Sub(childWorld.t, curWorld.t);
    const desiredDir = vec3Sub(positions[i + 1]!, curWorld.t);
    if (vec3Len(curDir) < 1e-7 || vec3Len(desiredDir) < 1e-7) continue;

    const dqWorld = quatShortestArc(curDir, desiredDir);
    const newWorldQ = quatNormalize(quatMultiply(dqWorld, curWorld.q));
    const parentIdx = pose.rig.bones[boneIdx]!.parentIndex;
    const parentQ = parentIdx === -1 ? ([0, 0, 0, 1] as Quat) : pose.getWorldTransform(parentIdx).q;
    let newLocalQ = quatNormalize(quatMultiply(quatInvert(parentQ), newWorldQ));

    if (opts.enforceLimits) {
      const lim = pose.rig.bones[boneIdx]!.limit;
      newLocalQ = quatClampConeTwist(newLocalQ, lim.twistAxis, lim.maxSwingRad, lim.minTwistRad, lim.maxTwistRad);
    }
    const blended = quatSlerp(origLocalQuats[i]!, newLocalQ, weight);
    pose.setLocalQuat(boneIdx, blended);
    // Keep end vector consistent
    void quatRotateVec3;
  }

  pose.evaluateFK(true);
  const actualEndPos = pose.getWorldTransform(indices[m - 1]!).t;
  const finalErrorM = vec3Dist(actualEndPos, targetWorld);

  return {
    iterations: iter,
    reached: finalErrorM <= tol * 2,
    finalErrorM,
  };
}
