import { evaluateFootSoleGeometry } from './soleGeometry.js';
import { quinticStep, solveTemporalTwoBoneIk, stepQuatWithinTrustRegion } from '../ik/temporalIk.js';
import { type Quat, quatRotateVec3, quatSlerp } from '../math/quat.js';
import { type Vec3, vec3Add, vec3Dist, vec3Lerp } from '../math/vec3.js';
import { type PoseBuffer, type VoxelBoneName } from '../rig/voxelRig.js';

export interface FootContactInterval {
  readonly foot: 'L' | 'R';
  readonly startTime: number;
  readonly endTime: number;
  readonly blendIn?: number;
  readonly blendOut?: number;
  /** Optional explicit world lock position; auto-captured from interval midpoint/entry if omitted. */
  readonly lockPos?: Vec3;
  readonly lockQuat?: Quat;
}

export interface FootPlantDiagnostics {
  readonly leftLockWeight: number;
  readonly rightLockWeight: number;
  readonly pelvisDropCompM: number;
  readonly groundClampedY: number;
  readonly leftReachErrorM: number;
  readonly rightReachErrorM: number;
}

export interface FootPlantOptions {
  readonly floorY?: number;
  readonly maxPelvisDropM?: number;
  readonly prevPose?: PoseBuffer;
  readonly prevPelvisDropM?: number;
  readonly dt?: number;
  readonly maxLegAngularSpeedDegPerSec?: number;
}

export function detectFootContactsFromPoses(
  poses: readonly PoseBuffer[],
  times: readonly number[],
  opts: { floorY?: number; maxHeightAboveFloor?: number; maxSpeedMps?: number; minDurationSec?: number } = {},
): FootContactInterval[] {
  const floorY = opts.floorY ?? 0;
  const maxH = opts.maxHeightAboveFloor ?? 0.04;
  const maxSpeed = opts.maxSpeedMps ?? 0.35;
  const minDur = opts.minDurationSec ?? 0.08;
  const intervals: FootContactInterval[] = [];

  for (const foot of ['L', 'R'] as const) {
    const boneName: VoxelBoneName = foot === 'L' ? 'Foot_L' : 'Foot_R';
    let inContact = false;
    let startIdx = 0;
    const contactPositions: Vec3[] = [];

    const closeSegment = (endIdx: number): void => {
      const startTime = times[startIdx]!;
      const endTime = times[endIdx]!;
      if (endTime - startTime >= minDur && contactPositions.length > 0) {
        const avg: Vec3 = [0, floorY, 0];
        for (const p of contactPositions) {
          avg[0] += p[0] / contactPositions.length;
          avg[2] += p[2] / contactPositions.length;
        }
        intervals.push({
          foot,
          startTime,
          endTime,
          blendIn: 0.07,
          blendOut: 0.07,
          lockPos: avg,
        });
      }
      inContact = false;
      contactPositions.length = 0;
    };

    for (let i = 0; i < poses.length; i++) {
      const p = poses[i]!;
      p.evaluateFK();
      const pos = p.getWorldPos(boneName);
      let speed = 0;
      if (i > 0) {
        const dt = Math.max(1e-4, times[i]! - times[i - 1]!);
        speed = vec3Dist(pos, poses[i - 1]!.getWorldPos(boneName)) / dt;
      }
      const contactY = p.rig.visual.seamless ? evaluateFootSoleGeometry(p,foot,floorY).minCornerY : pos[1];
      const grounded = contactY - floorY <= maxH && speed <= maxSpeed;
      if (grounded) {
        if (!inContact) {
          inContact = true;
          startIdx = i;
        }
        contactPositions.push(pos);
      } else if (inContact) {
        closeSegment(i - 1);
      }
    }
    if (inContact) closeSegment(poses.length - 1);
  }
  return intervals;
}

/** C2-continuous quintic foot-lock activation/release weight (zero velocity & zero acceleration step). */
function intervalWeight(t: number, c: FootContactInterval): number {
  if (t < c.startTime || t > c.endTime) return 0;
  const dur = c.endTime - c.startTime;
  const bi = Math.min(dur * 0.42, c.blendIn ?? 0.11);
  const bo = Math.min(dur * 0.42, c.blendOut ?? 0.14);
  let w = 1;
  if (bi > 1e-5 && t < c.startTime + bi) {
    w = Math.min(w, quinticStep((t - c.startTime) / bi));
  }
  if (bo > 1e-5 && t > c.endTime - bo) {
    w = Math.min(w, quinticStep((c.endTime - t) / bo));
  }
  return Math.max(0, Math.min(1, w));
}

/**
 * Temporally Coherent Foot Planting + Pelvis Settlement + Continuous Ground Clearance:
 * - C2 quintic lock blend envelopes eliminate acceleration/jerk spikes at stride lift-off & touchdown.
 * - Continuous partition of floor clearance (`swingW = 1 - lockW`, `hipsW = lockW`) removes the legacy
 *   binary `lock.w < 0.25` threshold jump that caused 31.9 deg single-frame Calf_R snaps.
 * - Uses `solveTemporalTwoBoneIk` seeded from `prevPose` with anatomical leg limits & angular-rate bounds.
 */
export function applyFootPlantingToPose(
  pose: PoseBuffer,
  time: number,
  intervals: readonly FootContactInterval[],
  opts: FootPlantOptions = {},
): FootPlantDiagnostics {
  const floorY = opts.floorY ?? 0;
  const maxPelvisDropM = opts.maxPelvisDropM ?? 0.18;
  pose.evaluateFK();

  const bottom = (side: 'L' | 'R') => pose.rig.visual.seamless
    ? evaluateFootSoleGeometry(pose, side, floorY).minCornerY : pose.getWorldPos(side==='L'?'Foot_L':'Foot_R')[1];
  let pelvisDrop = 0;
  let groundClampedY = 0;

  // Evaluate active locks per foot, seamlessly crossfading adjacent/overlapping intervals on the same foot
  // so lockW NEVER dips 1 -> 0 -> 1 at back-to-back stationary action boundaries!
  const activeFor = (foot: 'L' | 'R'): { w: number; targetPos: Vec3; targetQuat?: Quat } | null => {
    let sumW = 0;
    let accPos: Vec3 = [0, 0, 0];
    let blendedQuat: Quat | undefined;
    let quatWeightSum = 0;
    const curPos = pose.getWorldPos(foot === 'L' ? 'Foot_L' : 'Foot_R');

    const ankleFloor = floorY + curPos[1] - bottom(foot);
    for (const c of intervals) {
      if (c.foot !== foot) continue;
      let w = intervalWeight(time, c);
      if (w <= 1e-5) continue;
      const tp: Vec3 = c.lockPos
        ? [c.lockPos[0], Math.max(ankleFloor, c.lockPos[1]), c.lockPos[2]]
        : [curPos[0], Math.max(ankleFloor, curPos[1]), curPos[2]];
      // Smooth C2 reach-fade ONLY when horizontal/dropped distance exceeds physical leg reach even WITH pelvis drop!
      const hipW = pose.getWorldPos(foot === 'L' ? 'Thigh_L' : 'Thigh_R');
      const droppedHipY = Math.max(tp[1] + 0.22, hipW[1] - maxPelvisDropM);
      const dReachAfterDrop = Math.hypot(hipW[0] - tp[0], droppedHipY - tp[1], hipW[2] - tp[2]);
      const legR = pose.rig.metadata.legReachM;
      if (dReachAfterDrop > legR * 0.96) {
        w *= quinticStep((legR * 1.14 - dReachAfterDrop) / (legR * 0.18));
      }
      if (w <= 1e-5) continue;
      accPos = [accPos[0] + tp[0] * w, accPos[1] + tp[1] * w, accPos[2] + tp[2] * w];
      if (c.lockQuat) {
        quatWeightSum += w;
        blendedQuat = blendedQuat ? quatSlerp(blendedQuat, c.lockQuat, w / quatWeightSum) : c.lockQuat;
      }
      sumW += w;
    }
    if (sumW <= 1e-5) return null;
    const targetPos: Vec3 = [accPos[0] / sumW, accPos[1] / sumW, accPos[2] / sumW];
    return { w: Math.min(1, sumW), targetPos, targetQuat: blendedQuat };
  };

  const lockL = activeFor('L');
  const lockR = activeFor('R');

  // Continuous (1 - maxLockW) Hips floor lift when unlocked feet dip below floorY (ZERO binary 0.05 threshold jump!)
  const maxLockW = Math.max(lockL?.w ?? 0, lockR?.w ?? 0);
  if (maxLockW < 0.999) {
    const lowestY = Math.min(bottom('L'),bottom('R'));
    if (lowestY < floorY) {
      const lift = (floorY - lowestY) * (1 - maxLockW);
      const hipsIdx = pose.indexOf('Hips');
      const hp = pose.getLocalPos(hipsIdx);
      pose.setLocalPos(hipsIdx, [hp[0], hp[1] + lift, hp[2]]);
      pose.evaluateFK(true);
      groundClampedY = lift;
    }
  }

  // Smooth pelvis drop compensation ONLY when a locked foot genuinely exceeds 99.65% leg reach
  // (previously 98.5% forced a >=20 deg squat on every standing/guard pose with natural 8-13 deg knees!).
  const legMax = pose.rig.metadata.legReachM * 0.9965;
  let neededDrop = 0;
  for (const [side, lock] of [
    ['L', lockL],
    ['R', lockR],
  ] as const) {
    if (!lock) continue;
    const hipWorld = pose.getWorldPos(side === 'L' ? 'Thigh_L' : 'Thigh_R');
    const dist = vec3Dist(hipWorld, lock.targetPos);
    if (dist > legMax) {
      const horiz = Math.hypot(lock.targetPos[0] - hipWorld[0], lock.targetPos[2] - hipWorld[2]);
      const allowedDy = Math.sqrt(Math.max(0, legMax * legMax - horiz * horiz));
      const desiredHipY = lock.targetPos[1] + allowedDy;
      const drop = Math.max(0, (hipWorld[1] - desiredHipY) * lock.w);
      neededDrop = Math.max(neededDrop, Math.min(maxPelvisDropM, drop));
    }
  }

  // Rate-limit pelvis vertical compensation smoothly (up to 1.85 m/s during fast lunges so planted rear foot never pulls!)
  if (opts.prevPelvisDropM !== undefined && opts.dt && opts.dt > 1e-5) {
    const maxStepM = 1.85 * opts.dt;
    const delta = neededDrop - opts.prevPelvisDropM;
    if (Math.abs(delta) > maxStepM) {
      neededDrop = opts.prevPelvisDropM + Math.sign(delta) * maxStepM;
    }
  }

  if (neededDrop > 1e-4) {
    const hipsIdx = pose.indexOf('Hips');
    const hp = pose.getLocalPos(hipsIdx);
    pose.setLocalPos(hipsIdx, [hp[0], hp[1] - neededDrop, hp[2]]);
    pose.evaluateFK(true);
    pelvisDrop = neededDrop;
  }

  let leftErr = 0;
  let rightErr = 0;

  // Solve locked / partially locked feet AND continuous swing-foot floor clearance in one unified pass!
  for (const [side, lock] of [
    ['L', lockL],
    ['R', lockR],
  ] as const) {
    const upper: VoxelBoneName = side === 'L' ? 'Thigh_L' : 'Thigh_R';
    const mid: VoxelBoneName = side === 'L' ? 'Calf_L' : 'Calf_R';
    const end: VoxelBoneName = side === 'L' ? 'Foot_L' : 'Foot_R';
    const hipW = pose.getWorldTransform(pose.indexOf(upper));
    const hipsW = pose.getWorldTransform(pose.indexOf('Hips'));
    const localForwardPole = quatRotateVec3(hipsW.q, [0, -0.1, 0.58]);
    const poleDir = vec3Add(hipW.t, localForwardPole);
    const footCurPos = pose.getWorldPos(end);
    const footCurQ = pose.getWorldQuat(end);

    const lockW = lock?.w ?? 0;
    const floorDipM = floorY - bottom(side);
    // Smooth C2 ramp 0..12mm using the swing leg's CURRENT knee pole (`pose.getWorldPos(mid)`):
    // 0.3mm grazes have w ~ 0.0001 (zero 1-frame Foot_R twitch!) while >=12mm dips reach w = 1.0 (100% floor clearance)!
    const swingClearW = floorDipM > 2e-4 ? quinticStep(Math.min(1, floorDipM / 0.012)) : 0;
    const swingSafePos: Vec3 = [footCurPos[0], footCurPos[1] + Math.max(0, floorDipM + 5e-4), footCurPos[2]];

    if (lockW <= 1e-5 && swingClearW <= 1e-5) {
      // Even when a foot lock has fully released back to raw FK (lockW == 0), monotonically bound the
      // release rate from `prevPose` so fast lunge reach-fades NEVER snap Calf/Foot in a single frame!
      if (opts.prevPose && opts.dt && opts.dt > 1e-5) {
        const maxReleaseDegPerSec = opts.maxLegAngularSpeedDegPerSec ?? 820;
        const maxStepRad = ((maxReleaseDegPerSec * opts.dt) * Math.PI) / 180;
        for (const bn of [upper, mid, end] as const) {
          const bIdx = pose.indexOf(bn);
          const stepped = stepQuatWithinTrustRegion(opts.prevPose.getLocalQuat(bIdx), pose.getLocalQuat(bIdx), maxStepRad);
          if (stepped.clamped) pose.setLocalQuat(bIdx, stepped.q);
        }
        pose.evaluateFK(true);
      }
      continue;
    }

    // Smooth C2 pass-through ramp (1.5mm..6.0mm) preserves natural authored legs at rest without
    // introducing a binary discontinuity cliff when small breathing or CoM sway crosses threshold!
    const distToLock = lock ? vec3Dist(footCurPos, lock.targetPos) : 0;
    const lockErrScale =
      lock && floorDipM <= 0.001
        ? quinticStep(Math.max(0, Math.min(1, (distToLock - 0.0022) / 0.0045)))
        : 1;
    const effLockW = lockW * lockErrScale;
    if (effLockW <= 1e-5 && swingClearW <= 1e-5) {
      continue;
    }

    let finalTarget: Vec3;
    let ikWeight: number;
    let desiredEndQ: Quat | undefined;
    let chosenPole: Vec3;

    if (lock && effLockW > 1e-5) {
      finalTarget = vec3Lerp(swingSafePos, lock.targetPos, effLockW);
      ikWeight = Math.max(effLockW, swingClearW);
      desiredEndQ = lock.targetQuat ? quatSlerp(footCurQ, lock.targetQuat, effLockW * 0.55) : undefined;
      chosenPole = vec3Lerp(pose.getWorldPos(mid), poleDir, effLockW);
    } else {
      finalTarget = swingSafePos;
      ikWeight = swingClearW;
      chosenPole = pose.getWorldPos(mid);
      groundClampedY = Math.max(groundClampedY, floorDipM);
    }

    // Do NOT cone-clamp Thigh/Calf during exact foot-pinning (forward knee pole already keeps hinge anatomical,
    // and clamping Thigh twist when Hips rotates in yaw would drag the planted foot off its world anchor!).
    const ikRes = solveTemporalTwoBoneIk(pose, {
      upperBone: upper,
      midBone: mid,
      endBone: end,
      hingeLocal: [1, 0, 0],
      targetWorld: finalTarget,
      poleWorld: chosenPole,
      endWorldRotation: desiredEndQ,
      softM: 0.0005,
      weight: ikWeight,
      enforceLimits: false,
      prevPose: opts.prevPose,
      dt: opts.dt,
      maxAngularSpeedDegPerSec: opts.maxLegAngularSpeedDegPerSec ?? 1120,
      poleHistoryWeight: 0.42,
    });

    if (side === 'L') leftErr = ikRes.targetErrorM;
    else rightErr = ikRes.targetErrorM;
  }

  // Final micro safety check: if trust-region rate limiting left either sole > 0.5mm below floorY, nudge Hips up cleanly
  pose.evaluateFK(true);
  const postMinY = Math.min(bottom('L'),bottom('R'));
  if (postMinY < floorY - 5e-4) {
    const fix = floorY - postMinY;
    const hipsIdx = pose.indexOf('Hips');
    const hp = pose.getLocalPos(hipsIdx);
    pose.setLocalPos(hipsIdx, [hp[0], hp[1] + fix, hp[2]]);
    pose.evaluateFK(true);
    groundClampedY = Math.max(groundClampedY, fix);
  }

  return {
    leftLockWeight: lockL?.w ?? 0,
    rightLockWeight: lockR?.w ?? 0,
    pelvisDropCompM: pelvisDrop,
    groundClampedY,
    leftReachErrorM: leftErr,
    rightReachErrorM: rightErr,
  };
}
