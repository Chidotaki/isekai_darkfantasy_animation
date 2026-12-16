import { type Transform } from '../math/mat4.js';
import {
  type Quat,
  type ReadonlyQuat,
  quatAngle,
  quatClampConeTwist,
  quatEnsureHemisphere,
  quatFromAxisAngle,
  quatInvert,
  quatMultiply,
  quatNormalize,
  quatRotateVec3,
  quatShortestArc,
  quatSlerp,
} from '../math/quat.js';
import {
  type ReadonlyVec3,
  type Vec3,
  vec3Add,
  vec3Cross,
  vec3Dist,
  vec3Dot,
  vec3Len,
  vec3Lerp,
  vec3Normalize,
  vec3Scale,
  vec3Sub,
} from '../math/vec3.js';
import { type PoseBuffer, type VoxelBoneName, type WeaponSocketSpec } from '../rig/voxelRig.js';
import { type TwoBoneSolveResult, solveTwoBoneAnalytic } from './twoBone.js';

/** C2-continuous quintic step u^3 * (10 - 15u + 6u^2): zero velocity & zero acceleration at boundaries. */
export function quinticStep(uRaw: number): number {
  const u = Math.max(0, Math.min(1, uRaw));
  return u * u * u * (10 + u * (-15 + 6 * u));
}

/** C2-continuous activation -> hold -> release window envelope. */
export function quinticWindowEnvelope(
  t: number,
  leadStart: number,
  holdStart: number,
  holdEnd: number,
  releaseEnd: number,
): number {
  if (t <= leadStart || t >= releaseEnd) return 0;
  if (t < holdStart) {
    return quinticStep((t - leadStart) / Math.max(1e-5, holdStart - leadStart));
  }
  if (t <= holdEnd) return 1;
  return quinticStep((releaseEnd - t) / Math.max(1e-5, releaseEnd - holdEnd));
}

/**
 * Geodesic trust-region rotation limiter: guarantees a bone's local quaternion never jumps by more
 * than `maxStepRad` relative to `prevQ` on a single frame.
 */
export function stepQuatWithinTrustRegion(
  prevQ: ReadonlyQuat,
  targetQ: ReadonlyQuat,
  maxStepRad: number,
): { readonly q: Quat; readonly clamped: boolean; readonly rawStepRad: number } {
  const aligned = quatEnsureHemisphere(prevQ, quatNormalize(targetQ));
  const rawStepRad = quatAngle(prevQ, aligned);
  if (maxStepRad <= 0 || rawStepRad <= maxStepRad + 1e-7) {
    return { q: aligned, clamped: false, rawStepRad };
  }
  const t = maxStepRad / rawStepRad;
  return {
    q: quatEnsureHemisphere(prevQ, quatSlerp(prevQ, aligned, t)),
    clamped: true,
    rawStepRad,
  };
}

/**
 * Computes a temporally stabilized world pole target by blending the anatomical reference pole
 * direction with the previous frame's actual limb bend-plane normal. Prevents sudden 30-180 deg
 * shoulder/hip roll flips when targets cross near pole vectors or constraints activate.
 */
export function computeStabilizedPoleWorld(
  prevPose: PoseBuffer | undefined,
  upperBone: VoxelBoneName,
  midBone: VoxelBoneName,
  endBone: VoxelBoneName,
  rootJointWorld: ReadonlyVec3,
  targetWorld: ReadonlyVec3,
  anatomicalPoleWorld: ReadonlyVec3,
  prevBlendWeight = 0.50,
): Vec3 {
  const anatVec = vec3Sub(anatomicalPoleWorld, rootJointWorld);
  const anatLen = vec3Len(anatVec);
  const anatDir = anatLen > 1e-6 ? vec3Scale(anatVec, 1 / anatLen) : ([0, 0, 1] as Vec3);

  if (!prevPose || prevBlendWeight <= 1e-4) {
    return [
      rootJointWorld[0] + anatDir[0] * Math.max(0.35, anatLen),
      rootJointWorld[1] + anatDir[1] * Math.max(0.35, anatLen),
      rootJointWorld[2] + anatDir[2] * Math.max(0.35, anatLen),
    ];
  }

  prevPose.evaluateFK();
  const pA = prevPose.getWorldPos(upperBone);
  const pB = prevPose.getWorldPos(midBone);
  const pC = prevPose.getWorldPos(endBone);
  const prevChain = vec3Sub(pC, pA);
  const prevChainLen = vec3Len(prevChain);
  const prevUpper = vec3Sub(pB, pA);

  if (prevChainLen < 1e-4) {
    return [...anatomicalPoleWorld];
  }
  const prevAxis = vec3Scale(prevChain, 1 / prevChainLen);
  const prevPerp = vec3Sub(prevUpper, vec3Scale(prevAxis, vec3Dot(prevUpper, prevAxis)));
  const prevPerpLen = vec3Len(prevPerp);

  if (prevPerpLen < 0.015) {
    // Limb was nearly straight on prev frame; rely smoothly on anatomical pole
    return [...anatomicalPoleWorld];
  }

  const prevBendDir = vec3Scale(prevPerp, 1 / prevPerpLen);
  // Project both directions orthogonally to current target ray so blend never collapses through zero
  const curRay = vec3Normalize(vec3Sub(targetWorld, rootJointWorld), [0, 0, 0], [0, -1, 0]);
  const pAnat = vec3Sub(anatDir, vec3Scale(curRay, vec3Dot(anatDir, curRay)));
  const pPrev = vec3Sub(prevBendDir, vec3Scale(curRay, vec3Dot(prevBendDir, curRay)));

  const lA = vec3Len(pAnat);
  const lP = vec3Len(pPrev);
  if (lP < 1e-4) return [...anatomicalPoleWorld];
  if (lA < 1e-4) {
    const d = vec3Scale(pPrev, 1 / lP);
    return vec3Add(rootJointWorld, vec3Scale(d, 0.55));
  }

  const nA = vec3Scale(pAnat, 1 / lA);
  const nP = vec3Scale(pPrev, 1 / lP);
  // If previous bend plane is > 135 deg opposed to anatomical pole (e.g. unnatural hyperextension), favor anatomical
  const alignDot = vec3Dot(nA, nP);
  const effW = alignDot < -0.5 ? prevBlendWeight * 0.2 : prevBlendWeight;
  const blended = vec3Normalize(vec3Lerp(nA, nP, effW), [0, 0, 0], anatDir);
  return vec3Add(rootJointWorld, vec3Scale(blended, 0.55));
}

export interface TemporalTwoBoneOptions {
  readonly upperBone: VoxelBoneName;
  readonly midBone: VoxelBoneName;
  readonly endBone: VoxelBoneName;
  readonly hingeLocal: ReadonlyVec3;
  readonly targetWorld: ReadonlyVec3;
  readonly poleWorld: ReadonlyVec3;
  readonly endWorldRotation?: ReadonlyQuat | null;
  readonly twistRad?: number;
  readonly softM?: number;
  readonly weight?: number;
  readonly enforceLimits?: boolean;
  /** Interior safety factor inside joint cone-twist limits (default 0.95 -> zero limit warnings). */
  readonly limitSafetyFactor?: number;
  /** Previous evaluated frame pose for pole continuity and trust-region angular velocity clamping. */
  readonly prevPose?: PoseBuffer;
  readonly dt?: number;
  /** Maximum joint rotation rate in deg/s when prevPose & dt are supplied (default 920 deg/s). */
  readonly maxAngularSpeedDegPerSec?: number;
  readonly poleHistoryWeight?: number;
}

export interface TemporalTwoBoneDiagnostics extends TwoBoneSolveResult {
  readonly trustRegionClamped: boolean;
  readonly maxRawStepDeg: number;
  readonly effectivePoleWorld: Vec3;
}

/**
 * Temporally Coherent Two-Bone IK Solver:
 * - Stabilizes pole plane from `prevPose` so joint configurations never flip branches.
 * - Clamps rotations smoothly inside anatomical cone+twist limits (eliminating >8 deg limit warnings).
 * - Bounds frame-to-frame joint angular velocity within a geodesic trust region.
 */
export function solveTemporalTwoBoneIk(
  pose: PoseBuffer,
  opts: TemporalTwoBoneOptions,
): TemporalTwoBoneDiagnostics {
  const weight = Math.max(0, Math.min(1, opts.weight ?? 1));
  pose.evaluateFK();

  const uIdx = pose.indexOf(opts.upperBone);
  const mIdx = pose.indexOf(opts.midBone);
  const eIdx = pose.indexOf(opts.endBone);
  const parentIdx = pose.rig.bones[uIdx]!.parentIndex;
  const parentWorld: Transform =
    parentIdx === -1 ? { t: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1] } : pose.getWorldTransform(parentIdx);

  const upperDef = pose.rig.bones[uIdx]!;
  const midDef = pose.rig.bones[mIdx]!;
  const endDef = pose.rig.bones[eIdx]!;
  const rootJointWorld = vec3Add(parentWorld.t, quatRotateVec3(parentWorld.q, pose.getLocalPos(uIdx)));

  const effectivePoleWorld = computeStabilizedPoleWorld(
    opts.prevPose,
    opts.upperBone,
    opts.midBone,
    opts.endBone,
    rootJointWorld,
    opts.targetWorld,
    opts.poleWorld,
    opts.poleHistoryWeight ?? 0.48,
  );

  const res = solveTwoBoneAnalytic({
    parentWorld,
    upperRest: { t: pose.getLocalPos(uIdx), q: [...upperDef.restLocal.q], s: [1, 1, 1] },
    midRest: { t: pose.getLocalPos(mIdx), q: [...midDef.restLocal.q], s: [1, 1, 1] },
    endRest: { t: pose.getLocalPos(eIdx), q: [...endDef.restLocal.q], s: [1, 1, 1] },
    hingeLocal: opts.hingeLocal,
    target: opts.targetWorld,
    pole: effectivePoleWorld,
    endWorldRotation: opts.endWorldRotation ?? null,
    twistRad: opts.twistRad ?? 0,
    softM: opts.softM ?? 0.015,
  });

  const safety = opts.limitSafetyFactor ?? 0.95;
  const clampLimit = (idx: number, q: Quat): Quat => {
    if (opts.enforceLimits === false) return q;
    const lim = pose.rig.bones[idx]!.limit;
    return quatClampConeTwist(
      q,
      lim.twistAxis,
      lim.maxSwingRad * safety,
      lim.minTwistRad * safety,
      lim.maxTwistRad * safety,
    );
  };

  let trustRegionClamped = false;
  let maxRawStepDeg = 0;

  if (weight > 1e-6) {
    const curU = pose.getLocalQuat(uIdx);
    const curM = pose.getLocalQuat(mIdx);
    const curE = pose.getLocalQuat(eIdx);

    let ikU = clampLimit(uIdx, res.upperLocal);
    let ikM = clampLimit(mIdx, res.midLocal);
    let ikE = opts.endWorldRotation !== undefined ? clampLimit(eIdx, res.endLocal) : curE;

    // Apply trust-region rate limit to the IK target BEFORE blending by `weight`!
    // At weight=1, joint velocity is strictly bounded by maxStepRad; as weight->0 along a C2 quintic
    // release envelope, slerp(curFk, ik, weight) converges to curFk with ZERO boundary lag or cliff!
    if (opts.prevPose && opts.dt && opts.dt > 1e-5) {
      const maxSpeedDeg = opts.maxAngularSpeedDegPerSec ?? 1080;
      const maxStepRad = ((maxSpeedDeg * opts.dt) * Math.PI) / 180;

      const sU = stepQuatWithinTrustRegion(opts.prevPose.getLocalQuat(uIdx), ikU, maxStepRad);
      const sM = stepQuatWithinTrustRegion(opts.prevPose.getLocalQuat(mIdx), ikM, maxStepRad);
      ikU = sU.q;
      ikM = sM.q;
      trustRegionClamped = trustRegionClamped || sU.clamped || sM.clamped;
      maxRawStepDeg = Math.max(maxRawStepDeg, (sU.rawStepRad * 180) / Math.PI, (sM.rawStepRad * 180) / Math.PI);

      if (opts.endWorldRotation !== undefined) {
        const sE = stepQuatWithinTrustRegion(opts.prevPose.getLocalQuat(eIdx), ikE, maxStepRad * 1.15);
        ikE = sE.q;
        trustRegionClamped = trustRegionClamped || sE.clamped;
        maxRawStepDeg = Math.max(maxRawStepDeg, (sE.rawStepRad * 180) / Math.PI);
      }
    }

    const nextU = quatSlerp(curU, ikU, weight);
    const nextM = quatSlerp(curM, ikM, weight);
    pose.setLocalQuat(uIdx, nextU);
    pose.setLocalQuat(mIdx, nextM);
    if (opts.endWorldRotation !== undefined) {
      const nextE = quatSlerp(curE, ikE, weight);
      pose.setLocalQuat(eIdx, clampLimit(eIdx, nextE));
    }
    pose.evaluateFK(true);
  }

  const actualEnd = pose.getWorldPos(opts.endBone);
  return {
    ...res,
    targetErrorM: vec3Dist(actualEnd, opts.targetWorld),
    trustRegionClamped,
    maxRawStepDeg,
    effectivePoleWorld,
  };
}

export interface WholeBodySwordReachOptions {
  readonly weapon: WeaponSocketSpec | undefined;
  readonly bladeTargetWorld: ReadonlyVec3;
  readonly desiredBladeDirWorld: ReadonlyVec3;
  readonly weight: number;
  /** Fighter-to-opponent chest distance (used to adapt blade contact fraction & prevent hilt crowding). */
  readonly opponentChestWorld?: ReadonlyVec3;
  readonly minChestClearanceM?: number;
  readonly prevPose?: PoseBuffer;
  readonly dt?: number;
  readonly maxAngularSpeedDegPerSec?: number;
}

/**
 * Whole-Body Coordinated Sword Reach Solver (Section 5 & Section 8):
 * Distributes blade engagement across Spine, Chest, Shoulder/Elbow, and Cone-Bounded Wrist while:
 * 1. Turning Spine + Chest smoothly into the engagement plane.
 * 2. Adapting blade contact fraction & projecting Hand_R outside a minimum chest-clearance sphere
 *    (`minChestClearanceM >= 0.25m`) so forearms NEVER crowd the chest!
 * 3. Enforcing `Hand_R` cone-twist anatomical bounds (0 wrist limit violations) and head tracking.
 */
export function solveWholeBodySwordReach(pose: PoseBuffer, opts: WholeBodySwordReachOptions): void {
  const w = Math.max(0, Math.min(1, opts.weight));
  if (w <= 1e-5) return;
  pose.evaluateFK();

  const hipsXf = pose.getWorldTransform(pose.indexOf('Hips'));
  const hipsInvQ = quatInvert(hipsXf.q);
  const chestW0 = pose.getWorldPos('Chest');

  // 1. Coordinated Spine (35%) + Chest (65%) torso orientation toward engagement target
  const toTargetWorld = vec3Sub(opts.bladeTargetWorld, chestW0);
  const toTargetHips = quatRotateVec3(hipsInvQ, toTargetWorld);
  // Azimuth around +Y in Hips local frame (+Z is forward, -X is right shoulder side)
  const targetAzimuth = Math.atan2(toTargetHips[0], Math.max(0.25, toTargetHips[2]));
  // Right-handed sword reach benefits from bringing right shoulder (-X) slightly forward (-Y yaw)
  const desiredTorsoYaw = Math.max(-0.42, Math.min(0.32, targetAzimuth * 0.55 - 0.16));
  const horizDist = Math.hypot(toTargetHips[0], toTargetHips[2]);
  const desiredTorsoPitch = Math.max(-0.08, Math.min(0.24, (horizDist - 0.58) * 0.32));

  const spineIdx = pose.indexOf('Spine');
  const chestIdx = pose.indexOf('Chest');
  const applyTorsoShare = (idx: number, share: number): void => {
    const cur = pose.getLocalQuat(idx);
    const dq = quatMultiply(
      quatFromAxisAngle([0, 1, 0], desiredTorsoYaw * share),
      quatFromAxisAngle([1, 0, 0], desiredTorsoPitch * share),
    );
    const lim = pose.rig.bones[idx]!.limit;
    let ikTorso = quatClampConeTwist(
      quatNormalize(quatMultiply(cur, dq)),
      lim.twistAxis,
      lim.maxSwingRad * 0.94,
      lim.minTwistRad * 0.94,
      lim.maxTwistRad * 0.94,
    );
    if (opts.prevPose && opts.dt && opts.dt > 1e-5) {
      ikTorso = stepQuatWithinTrustRegion(
        opts.prevPose.getLocalQuat(idx),
        ikTorso,
        ((640 * opts.dt) * Math.PI) / 180,
      ).q;
    }
    pose.setLocalQuat(idx, quatSlerp(cur, ikTorso, w));
  };

  applyTorsoShare(spineIdx, 0.35);
  applyTorsoShare(chestIdx, 0.65);
  pose.evaluateFK(true);

  // 2. Head visual tracking toward opponent or engagement point
  const lookPoint = opts.opponentChestWorld ?? opts.bladeTargetWorld;
  const headIdx = pose.indexOf('Head');
  const neckWorld = pose.getWorldTransform(pose.indexOf('Neck'));
  const toLookLocal = quatRotateVec3(quatInvert(neckWorld.q), vec3Sub(lookPoint, neckWorld.t));
  if (vec3Len(toLookLocal) > 0.15) {
    const lookYaw = Math.max(-0.55, Math.min(0.55, Math.atan2(toLookLocal[0], Math.max(0.2, toLookLocal[2]))));
    const lookPitch = Math.max(-0.32, Math.min(0.28, -Math.atan2(toLookLocal[1] - 0.12, Math.max(0.3, Math.hypot(toLookLocal[0], toLookLocal[2])))));
    const curHead = pose.getLocalQuat(headIdx);
    const tgtHead = quatMultiply(quatFromAxisAngle([0, 1, 0], lookYaw), quatFromAxisAngle([1, 0, 0], lookPitch));
    let nextHead = quatSlerp(curHead, tgtHead, 0.42 * w);
    if (opts.prevPose && opts.dt && opts.dt > 1e-5) {
      nextHead = stepQuatWithinTrustRegion(opts.prevPose.getLocalQuat(headIdx), nextHead, ((420 * opts.dt) * Math.PI) / 180).q;
    }
    pose.setLocalQuat(headIdx, nextHead);
  }

  // 3. Adaptive Blade Contact Point & Anti-Crowding Hand Envelope
  const handIdx = pose.indexOf('Hand_R');
  const wristIdx = pose.indexOf('Weapon_R');
  const shoulderW = pose.getWorldPos('UpperArm_R');
  const chestW = pose.getWorldPos('Chest');
  const headW = pose.getWorldPos('Head');

  const tipL = opts.weapon?.tipOffsetLocal ?? [0, 0, 0.86];
  const gripL = opts.weapon?.gripOffsetLocal ?? [0, 0, 0.04];

  // Adapt contact fraction along blade based on fighter distance: closer measure engages nearer tip (0.74)
  // so hilts and forearms remain comfortably forward of the chest!
  const chestSep = opts.opponentChestWorld ? vec3Dist(chestW, opts.opponentChestWorld) : 1.38;
  const adaptiveFrac = Math.max(0.58, Math.min(0.76, 0.64 + (1.36 - chestSep) * 0.25));
  const midLocal = vec3Lerp(gripL, tipL, adaptiveFrac);
  const dirNorm = vec3Normalize(opts.desiredBladeDirWorld);

  const curHandQ = pose.getWorldQuat('Hand_R');
  const weaponLocalQ = pose.getLocalQuat(wristIdx);
  const bladeAxisLocal = vec3Normalize(quatRotateVec3(weaponLocalQ, vec3Sub(tipL, gripL)));
  const curBladeDirWorld = vec3Normalize(quatRotateVec3(curHandQ, bladeAxisLocal));
  const alignDeltaQ = quatShortestArc(curBladeDirWorld, dirNorm);
  const targetHandWorldQ = quatNormalize(quatMultiply(alignDeltaQ, curHandQ));

  const midOffsetWorld = quatRotateVec3(targetHandWorldQ, quatRotateVec3(weaponLocalQ, midLocal));
  let desiredHandPos = vec3Sub(opts.bladeTargetWorld, midOffsetWorld);

  // Enforce chest-frontal & radial anti-crowding envelope in Chest frame!
  const minChestClear = opts.minChestClearanceM ?? 0.26;
  const chestXf = pose.getWorldTransform(chestIdx);
  const handInChest = quatRotateVec3(quatInvert(chestXf.q), vec3Sub(desiredHandPos, chestXf.t));
  // Keep hand at least 0.17m in front of chest center (+Z) and prevent crossing awkwardly behind left shoulder
  const safeLocal: Vec3 = [
    Math.max(-0.42, Math.min(0.24, handInChest[0])),
    Math.max(-0.34, Math.min(0.42, handInChest[1])),
    Math.max(0.18, handInChest[2]),
  ];
  desiredHandPos = vec3Add(chestXf.t, quatRotateVec3(chestXf.q, safeLocal));

  const fromChest = vec3Sub(desiredHandPos, chestW);
  const dChest = vec3Len(fromChest);
  if (dChest < minChestClear && dChest > 1e-5) {
    desiredHandPos = vec3Add(chestW, vec3Scale(fromChest, minChestClear / dChest));
  }
  const fromHead = vec3Sub(desiredHandPos, headW);
  const dHead = vec3Len(fromHead);
  if (dHead < 0.24 && dHead > 1e-5) {
    desiredHandPos = vec3Add(headW, vec3Scale(fromHead, 0.24 / dHead));
  }

  // Clamp hand within comfortable 94% arm reach (preserving natural slight elbow bend, never locked straight)
  const maxReach = pose.rig.metadata.handReachM * 0.945;
  const shToHand = vec3Sub(desiredHandPos, shoulderW);
  const dArm = vec3Len(shToHand);
  if (dArm > maxReach && dArm > 1e-5) {
    desiredHandPos = vec3Add(shoulderW, vec3Scale(shToHand, maxReach / dArm));
  }

  // Natural elbow pole: outward-right (-X), downward (-Y), and slightly back (-Z) in Chest space,
  // tilted slightly outward when hand is raised high so elbow clears ribcage cleanly
  const handHeightRel = desiredHandPos[1] - shoulderW[1];
  const elbowOutX = -0.46 - Math.max(0, handHeightRel) * 0.35;
  const localElbowPole = quatRotateVec3(chestXf.q, [elbowOutX, -0.36, -0.22]);
  const anatomicalPoleWorld = vec3Add(shoulderW, localElbowPole);

  const curHandPos = pose.getWorldPos('Hand_R');
  const blendedHandPos = vec3Lerp(curHandPos, desiredHandPos, w);
  const blendedHandWorldQ = quatSlerp(curHandQ, targetHandWorldQ, w);

  // 4. Temporally coherent, cone-limit-enforced Two-Bone Arm IK
  solveTemporalTwoBoneIk(pose, {
    upperBone: 'UpperArm_R',
    midBone: 'Forearm_R',
    endBone: 'Hand_R',
    hingeLocal: [-1, 0, 0],
    targetWorld: blendedHandPos,
    poleWorld: anatomicalPoleWorld,
    endWorldRotation: blendedHandWorldQ,
    softM: 0.012,
    weight: w,
    enforceLimits: true,
    limitSafetyFactor: 0.93,
    prevPose: opts.prevPose,
    dt: opts.dt,
    maxAngularSpeedDegPerSec: opts.maxAngularSpeedDegPerSec ?? 920,
    poleHistoryWeight: 0.50,
  });

  // If wrist limit clamping left a small blade angle residual, share up to 15 deg into Forearm_R axial twist smoothly
  // using a C2 envelope + pre-slerp trust region (ZERO binary `w > 0.25` cliff!)
  const newHandQ = pose.getWorldQuat('Hand_R');
  const newBladeDir = vec3Normalize(quatRotateVec3(newHandQ, bladeAxisLocal));
  const residualArc = quatShortestArc(newBladeDir, dirNorm);
  const resAngle = quatAngle([0, 0, 0, 1], residualArc);
  const twistEnv = quinticStep((resAngle - 0.015) / 0.14) * w;
  if (twistEnv > 1e-4) {
    const faIdx = pose.indexOf('Forearm_R');
    const baseFaQ = pose.getLocalQuat(faIdx);
    const faXf = pose.getWorldTransform(faIdx);
    const faAxisWorld = vec3Normalize(quatRotateVec3(faXf.q, [0, -1, 0]));
    const crossVec = vec3Cross(newBladeDir, dirNorm);
    const signedTwist = Math.max(-0.24, Math.min(0.24, vec3Dot(crossVec, faAxisWorld) * 0.65));
    if (Math.abs(signedTwist) > 1e-4) {
      const faLim = pose.rig.bones[faIdx]!.limit;
      let targetFaQ = quatNormalize(quatMultiply(baseFaQ, quatFromAxisAngle([0, -1, 0], signedTwist)));
      targetFaQ = quatClampConeTwist(
        targetFaQ,
        faLim.twistAxis,
        faLim.maxSwingRad * 0.94,
        faLim.minTwistRad * 0.94,
        faLim.maxTwistRad * 0.94,
      );
      if (opts.prevPose && opts.dt && opts.dt > 1e-5) {
        targetFaQ = stepQuatWithinTrustRegion(
          opts.prevPose.getLocalQuat(faIdx),
          targetFaQ,
          ((820 * opts.dt) * Math.PI) / 180,
        ).q;
      }
      pose.setLocalQuat(faIdx, quatSlerp(baseFaQ, targetFaQ, twistEnv));
    }
  }

  // Keep Weapon_R strictly zero-offset at Hand_R socket
  void handIdx;
  pose.setLocalPos(wristIdx, [0, 0, 0]);
  pose.evaluateFK(true);
}
