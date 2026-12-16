import { quinticStep } from '../ik/temporalIk.js';
import { applyTwoBoneIkToPose } from '../ik/twoBone.js';
import { quatFromAxisAngle, quatInvert, quatMultiply, quatNormalize, quatRotateVec3, quatSlerp } from '../math/quat.js';
import { type Vec3, vec3Normalize } from '../math/vec3.js';
import { PoseBuffer } from '../rig/voxelRig.js';
import { analyzeCenterOfMassAndBalance } from './com.js';

export interface PhysicsAssistOptions {
  readonly weightTransferStrength?: number; // 0..1
  readonly overlapStrength?: number;        // 0..1
  readonly artisticOverride?: number;       // 0 = full assist, 1 = pure keyframed pose
}

export interface ImpactImpulse {
  readonly startTime: number;
  readonly duration: number;
  readonly directionWorld: Vec3;
  readonly intensity: number; // 0..1+
  readonly role: 'attacker' | 'defender';
}

/**
 * Nudges Hips laterally/longitudinally over the active support polygon during grounded stances
 * without hijacking intentional aerial or dynamic lunge poses.
 */
export function applyWeightTransferAssist(pose: PoseBuffer, strength = 0.45): void {
  if (strength <= 1e-5) return;
  const com = analyzeCenterOfMassAndBalance(pose);
  // Only shift when at least one foot is supporting weight near floor
  const minFootY = Math.min(com.leftFootWorld[1], com.rightFootWorld[1]);
  if (minFootY > 0.12) return;

  const dx = com.supportCenterXZ[0] - com.comWorld[0];
  const dz = com.supportCenterXZ[2] - com.comWorld[2];
  const shiftMag = Math.hypot(dx, dz);
  // Smooth C2 blend removes binary threshold snap near shiftMag = 0.035m (D-01b fix)
  const balFactor =
    com.isBalanced && com.stabilityMarginM >= 0.02
      ? quinticStep((shiftMag - 0.035) / 0.045)
      : 1.0;
  const magFactor = quinticStep((shiftMag - 0.015) / 0.025);
  const effStrength = strength * balFactor * magFactor;
  if (effStrength <= 1e-5 || shiftMag <= 1e-6) return;

  // CRITICAL (D-01 fix): Project world CoM delta into Root-local space BEFORE offsetting Hips local position!
  // Previously omitted quatInvert(Root.worldQuat), pushing 180-deg rotated characters (Kairyu) AWAY from balance!
  const maxShift = 0.09;
  const scale = Math.min(maxShift, shiftMag * effStrength) / shiftMag;
  const rootWorldQ = pose.getWorldQuat('Root');
  const localShift = quatRotateVec3(quatInvert(rootWorldQ), [dx * scale, 0, dz * scale]);
  const hipsIdx = pose.indexOf('Hips');
  const hp = pose.getLocalPos(hipsIdx);
  pose.setLocalPos(hipsIdx, [hp[0] + localShift[0], hp[1], hp[2] + localShift[2]]);
  pose.evaluateFK(true);

  const hipsW = pose.getWorldTransform(pose.indexOf('Hips'));
  const legPoleOff = quatRotateVec3(hipsW.q, [0, -0.1, 0.55]);

  const wPinL = quinticStep((0.065 - com.leftFootWorld[1]) / 0.055);
  if (wPinL > 1e-4) {
    const hipL = pose.getWorldPos('Thigh_L');
    applyTwoBoneIkToPose(pose, {
      upperBone: 'Thigh_L',
      midBone: 'Calf_L',
      endBone: 'Foot_L',
      hingeLocal: [1, 0, 0],
      targetWorld: com.leftFootWorld,
      poleWorld: [hipL[0] + legPoleOff[0], hipL[1] + legPoleOff[1], hipL[2] + legPoleOff[2]],
      softM: 0.002,
      weight: wPinL,
      enforceLimits: false,
    });
  }
  const wPinR = quinticStep((0.065 - com.rightFootWorld[1]) / 0.055);
  if (wPinR > 1e-4) {
    const hipR = pose.getWorldPos('Thigh_R');
    applyTwoBoneIkToPose(pose, {
      upperBone: 'Thigh_R',
      midBone: 'Calf_R',
      endBone: 'Foot_R',
      hingeLocal: [1, 0, 0],
      targetWorld: com.rightFootWorld,
      poleWorld: [hipR[0] + legPoleOff[0], hipR[1] + legPoleOff[1], hipR[2] + legPoleOff[2]],
      softM: 0.002,
      weight: wPinR,
      enforceLimits: false,
    });
  }
  pose.markDirty();
}

/**
 * Applies smooth delayed follow-through / overlapping action on Chest, Neck, Head, and off-arm
 * proportional to recent angular/linear motion, while honoring `artisticOverride`.
 */
export function applyMomentumOverlap(
  prevPose: PoseBuffer,
  currPose: PoseBuffer,
  dt: number,
  opts: PhysicsAssistOptions = {},
): void {
  const artistic = Math.max(0, Math.min(1, opts.artisticOverride ?? 0));
  const overlap = Math.max(0, Math.min(1, (opts.overlapStrength ?? 0.5) * (1 - artistic)));
  if (overlap <= 1e-5 || dt <= 1e-6) return;

  const secondaryChain: Array<{ bone: 'Chest' | 'Neck' | 'Head' | 'UpperArm_L' | 'Forearm_L'; lag: number }> = [
    { bone: 'Chest', lag: 0.10 * overlap },
    { bone: 'Neck', lag: 0.16 * overlap },
    { bone: 'Head', lag: 0.22 * overlap },
    { bone: 'UpperArm_L', lag: 0.18 * overlap },
    { bone: 'Forearm_L', lag: 0.24 * overlap },
  ];

  for (const item of secondaryChain) {
    const idx = currPose.indexOf(item.bone);
    const prevQ = prevPose.getLocalQuat(idx);
    const curQ = currPose.getLocalQuat(idx);
    // Subtle phase lag pulls distal parts slightly behind rapid base turns -> natural follow-through
    const lagged = quatSlerp(curQ, prevQ, Math.min(0.45, item.lag));
    currPose.setLocalQuat(idx, lagged);
  }
  currPose.markDirty();
}

/**
 * Propagates asymmetric, force-directed weapon impact recoil from Hand_R -> Forearm_R ->
 * UpperArm_R -> Chest -> Spine -> Hips with smooth shock-compress-recover envelope.
 */
export function applyImpactRecoilToPose(pose: PoseBuffer, time: number, impulse: ImpactImpulse): boolean {
  const rel = time - impulse.startTime;
  if (rel < 0 || rel > impulse.duration) return false;
  const u = rel / Math.max(1e-4, impulse.duration);

  // C2-continuous quintic rise (first 28% of window) -> smooth quintic rebound decay (zero velocity kink at holdEnd!)
  const rise = u < 0.28 ? quinticStep(u / 0.28) : 1;
  const decay = u < 0.28 ? 1 : quinticStep(1 - (u - 0.28) / 0.72);
  const env = rise * decay * impulse.intensity;
  if (env <= 1e-5) return false;

  const dir = vec3Normalize(impulse.directionWorld);
  // Attacker rebounds more strongly at wrist/elbow; defender absorbs deeper into Chest/Spine/Hips brace
  const scale = impulse.role === 'defender' ? 1.15 : 0.85;

  const addLocalPitchYaw = (bone: 'Hand_R' | 'Forearm_R' | 'UpperArm_R' | 'Chest' | 'Spine' | 'Head', axis: Vec3, rad: number): void => {
    const idx = pose.indexOf(bone);
    const dq = quatFromAxisAngle(axis, rad * env * scale);
    pose.setLocalQuat(idx, quatNormalize(quatMultiply(pose.getLocalQuat(idx), dq)));
  };

  addLocalPitchYaw('Hand_R', [1, 0, 0], -0.22);
  addLocalPitchYaw('Forearm_R', [1, 0, 0], -0.18);
  addLocalPitchYaw('UpperArm_R', [0, 1, 0], dir[0] * 0.24);
  // Absorb impact via axial torso yield + forward brace compression (never backward statue-tipping!)
  addLocalPitchYaw('Chest', [0.35, 0.65 * (dir[0] >= 0 ? 1 : -1), 0], impulse.role === 'defender' ? 0.16 : -0.12);
  addLocalPitchYaw('Spine', [0.4, 0.5 * (dir[0] >= 0 ? 1 : -1), 0], impulse.role === 'defender' ? 0.09 : -0.06);
  addLocalPitchYaw('Head', [1, 0, 0], impulse.role === 'defender' ? 0.08 : -0.05);

  if (impulse.role === 'defender') {
    pose.evaluateFK(true);
    const fL0 = pose.getWorldPos('Foot_L');
    const fR0 = pose.getWorldPos('Foot_R');
    const hipsIdx = pose.indexOf('Hips');
    const hp = pose.getLocalPos(hipsIdx);
    const braceShift = 0.022 * env;
    const localRecoil = quatRotateVec3(quatInvert(pose.getWorldQuat('Root')), dir);
    pose.setLocalPos(hipsIdx, [hp[0] + localRecoil[0] * braceShift, hp[1] - 0.024 * env, hp[2] + localRecoil[2] * braceShift]);
    pose.evaluateFK(true);

    // Re-anchor grounded feet via leg IK so knees bend naturally to absorb impact shock without foot slide!
    const hipsW = pose.getWorldTransform(hipsIdx);
    const legPoleOff = quatRotateVec3(hipsW.q, [0, -0.1, 0.56]);
    if (fL0[1] <= 0.06) {
      const hipL = pose.getWorldPos('Thigh_L');
      applyTwoBoneIkToPose(pose, {
        upperBone: 'Thigh_L',
        midBone: 'Calf_L',
        endBone: 'Foot_L',
        hingeLocal: [1, 0, 0],
        targetWorld: fL0,
        poleWorld: [hipL[0] + legPoleOff[0], hipL[1] + legPoleOff[1], hipL[2] + legPoleOff[2]],
        softM: 0.002,
        weight: 1,
        enforceLimits: true,
      });
    }
    if (fR0[1] <= 0.06) {
      const hipR = pose.getWorldPos('Thigh_R');
      applyTwoBoneIkToPose(pose, {
        upperBone: 'Thigh_R',
        midBone: 'Calf_R',
        endBone: 'Foot_R',
        hingeLocal: [1, 0, 0],
        targetWorld: fR0,
        poleWorld: [hipR[0] + legPoleOff[0], hipR[1] + legPoleOff[1], hipR[2] + legPoleOff[2]],
        softM: 0.002,
        weight: 1,
        enforceLimits: true,
      });
    }
  }

  pose.markDirty();
  return true;
}
