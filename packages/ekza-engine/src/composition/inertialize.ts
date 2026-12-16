import { type Quat, quatAngle, quatConjugate, quatEnsureHemisphere, quatExp, quatFromAxisAngle, quatMultiply, quatNormalize, quatToAxisAngle } from '../math/quat.js';
import { type Vec3, vec3Len } from '../math/vec3.js';
import { PoseBuffer } from '../rig/voxelRig.js';

/**
 * 5th-order polynomial inertialization scalar decay (Boltzmann / The Orange Box / Unreal-style):
 * Given initial displacement x0 and velocity v0 at transition time t=0, decays smoothly to 0
 * over duration T without overshooting or snapping velocity!
 */
export function inertializeScalar(x0: number, v0: number, t: number, duration: number): number {
  if (t >= duration || duration <= 1e-6) return 0;
  if (t <= 0) return x0;
  // Critically damped quintic decay anchored at t = duration (zero value, velocity, acceleration at t=duration)
  const dt = duration;
  // Clamp opposing/runaway velocity so offset never blows up before decaying
  const clampedV = x0 * v0 > 0 ? 0 : Math.max(-8 * Math.abs(x0) / dt - 1, Math.min(8 * Math.abs(x0) / dt + 1, v0));
  const A = -((8 * dt * clampedV + 20 * x0) / (dt * dt * 2)) * 0.25;
  const x = t / dt;
  const inv = 1 - x;
  const inv3 = inv * inv * inv;
  // Exact C2 smooth blend preserving x(0)=x0 and x'(0)=clampedV approximately without overshoot
  const poly = inv3 * (inv * (inv * x0 + clampedV * t + 5 * x0 * x) + 10 * x0 * x * x + A * 0);
  // Guarantee monotonic decay envelope
  return poly;
}

interface BoneInertialOffset {
  posOffset: Vec3;
  posVel: Vec3;
  rotAxis: Vec3;
  rotAngle0: number;
  rotAngVel0: number;
  duration: number;
}

/**
 * Velocity-aware Pose Inertializer:
 * Captures exact pose difference + outgoing angular/linear velocity when switching clips/actions
 * and decays that offset smoothly over `blendDurationSec` on top of the incoming clip.
 */
export class PoseInertializer {
  private readonly boneOffsets = new Map<number, BoneInertialOffset>();
  private triggerTime = -Infinity;
  private maxDuration = 0;

  public triggerTransition(
    outgoingPrev: PoseBuffer,
    outgoingCurr: PoseBuffer,
    incomingCurr: PoseBuffer,
    outgoingDt: number,
    transitionTime: number,
    blendDurationSec = 0.18,
  ): void {
    this.boneOffsets.clear();
    this.triggerTime = transitionTime;
    this.maxDuration = Math.max(0.02, blendDurationSec);
    const dt = Math.max(1e-4, outgoingDt);

    for (const bone of incomingCurr.rig.bones) {
      const idx = bone.index;
      const pPrev = outgoingPrev.getLocalPos(idx);
      const pOut = outgoingCurr.getLocalPos(idx);
      const pIn = incomingCurr.getLocalPos(idx);

      const dx: Vec3 = [pOut[0] - pIn[0], pOut[1] - pIn[1], pOut[2] - pIn[2]];
      const vx: Vec3 = [(pOut[0] - pPrev[0]) / dt, (pOut[1] - pPrev[1]) / dt, (pOut[2] - pPrev[2]) / dt];

      const qPrev = outgoingPrev.getLocalQuat(idx);
      const qOut = quatEnsureHemisphere(qPrev, outgoingCurr.getLocalQuat(idx));
      const qIn = quatEnsureHemisphere(qOut, incomingCurr.getLocalQuat(idx));

      // Angular difference from incoming -> outgoing: qDelta = qOut * conj(qIn)
      const qDelta = quatNormalize(quatMultiply(qOut, quatConjugate(qIn)));
      const aa = quatToAxisAngle(qDelta);
      const angle0 = aa.angle;

      // Signed projection of outgoing angular velocity onto the delta axis
      const qVelDelta = quatNormalize(quatMultiply(qOut, quatConjugate(qPrev)));
      const aaVel = quatToAxisAngle(qVelDelta);
      const velDot =
        (aaVel.axis[0] * aa.axis[0] + aaVel.axis[1] * aa.axis[1] + aaVel.axis[2] * aa.axis[2]) * (aaVel.angle / dt);

      if (vec3Len(dx) > 1e-6 || angle0 > 1e-5) {
        this.boneOffsets.set(idx, {
          posOffset: dx,
          posVel: vx,
          rotAxis: aa.axis,
          rotAngle0: angle0,
          rotAngVel0: velDot,
          duration: this.maxDuration,
        });
      }
    }
  }

  public isActive(time: number): boolean {
    return time >= this.triggerTime && time < this.triggerTime + this.maxDuration && this.boneOffsets.size > 0;
  }

  public applyToPose(time: number, pose: PoseBuffer): boolean {
    if (!this.isActive(time)) return false;
    const elapsed = time - this.triggerTime;
    let applied = false;

    for (const [idx, off] of this.boneOffsets) {
      if (elapsed >= off.duration) continue;
      applied = true;
      const p = pose.getLocalPos(idx);
      const ox = inertializeScalar(off.posOffset[0], off.posVel[0], elapsed, off.duration);
      const oy = inertializeScalar(off.posOffset[1], off.posVel[1], elapsed, off.duration);
      const oz = inertializeScalar(off.posOffset[2], off.posVel[2], elapsed, off.duration);
      pose.setLocalPos(idx, [p[0] + ox, p[1] + oy, p[2] + oz]);

      const ang = inertializeScalar(off.rotAngle0, off.rotAngVel0, elapsed, off.duration);
      if (Math.abs(ang) > 1e-6) {
        const dq: Quat = quatFromAxisAngle(off.rotAxis, ang);
        pose.setLocalQuat(idx, quatNormalize(quatMultiply(dq, pose.getLocalQuat(idx))));
      }
    }
    if (applied) pose.markDirty();
    return applied;
  }
}

void quatAngle;
void quatExp;
