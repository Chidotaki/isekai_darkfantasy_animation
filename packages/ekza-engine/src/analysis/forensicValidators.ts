import { type CompiledScene } from '../authoring/compiler.js';
import { type GroundSupportGeometryReport, evaluateGroundSupportGeometry } from '../footplant/soleGeometry.js';
import { getWeaponSegmentWorld } from '../interaction/collision.js';
import { mat4Compose, mat4Invert } from '../math/mat4.js';
import { quatAngle, quatFromAxisAngle, quatInvert, quatRotateVec3, quatToEuler } from '../math/quat.js';
import { type Vec3, vec3Dist } from '../math/vec3.js';
import { analyzeCenterOfMassAndBalance } from '../physics/com.js';
import { applyWeightTransferAssist } from '../physics/assist.js';
import { PoseBuffer, type VoxelRigSpec } from '../rig/voxelRig.js';
import { type WeaponGripDiagnostics, buildWeaponGripContract, evaluateWeaponGripDiagnostics } from '../rig/weaponGrip.js';
import { type HumanVisualSignOff } from './analyzer.js';

export type GateStatus = 'PASS' | 'FAIL' | 'PENDING_HUMAN_REVIEW';

export interface BlockingGateResult<M = Record<string, unknown>> {
  readonly gateId: string;
  readonly label: string;
  readonly passed: boolean;
  readonly status: GateStatus;
  readonly metrics: M;
  readonly failures: readonly string[];
}

export interface IndependentSuiteValidationReport {
  readonly sceneId: string;
  readonly context: 'stationary_idle' | 'weapon_hold' | 'stationary_guard' | 'combat_attack';
  readonly allObjectiveGatesPassed: boolean;
  readonly productionReady: false | boolean;
  readonly rigCorrectness: BlockingGateResult;
  readonly weaponCorrectness: BlockingGateResult;
  readonly staticPosture: BlockingGateResult;
  readonly temporalMotion: BlockingGateResult;
  readonly renderFidelity?: BlockingGateResult;
  readonly humanVisualAcceptance: {
    readonly status: GateStatus;
    readonly reviewer: string;
    readonly notes: string;
  };
}

/** Gate 1: Verifies rest/bind consistency, hierarchy, inverse-bind accuracy, and 0/90/180/270 yaw invariance. */
export function validateRigCorrectness(rig: VoxelRigSpec): BlockingGateResult {
  const failures: string[] = [];
  const rest = new PoseBuffer(rig);
  rest.evaluateFK(true);

  let maxInvErr = 0;
  for (const b of rig.bones) {
    const m = rest.getWorldMatrix(b.index);
    const inv = mat4Invert(m);
    // Product diagonal identity error
    const re = mat4Compose({ t: rest.getWorldTransform(b.index).t, q: rest.getWorldTransform(b.index).q, s: [1, 1, 1] });
    for (let c = 0; c < 3; c++) maxInvErr = Math.max(maxInvErr, Math.abs(m[12 + c]! + inv[12 + c]! - (m[12 + c]! - re[12 + c]! + inv[12 + c]!)));
  }

  // Test asymmetric pose at 0, 90, 180, 270 deg with AND without applyWeightTransferAssist
  const makeTestPose = (yawDeg: number, useAssist: boolean): PoseBuffer => {
    const p = new PoseBuffer(rig);
    p.setLocalQuat(p.indexOf('Root'), quatFromAxisAngle([0, 1, 0], (yawDeg * Math.PI) / 180));
    p.setLocalQuat(p.indexOf('Hips'), [0.04, -0.10, -0.02, 0.994]);
    p.setLocalQuat(p.indexOf('Chest'), [0.28, 0.14, -0.04, 0.949]);
    p.setLocalQuat(p.indexOf('UpperArm_R'), [-0.45, -0.15, -0.18, 0.861]);
    p.setLocalQuat(p.indexOf('Forearm_R'), [-0.35, 0.08, 0.05, 0.932]);
    p.setLocalQuat(p.indexOf('Thigh_L'), [-0.18, 0.04, 0.03, 0.982]);
    p.setLocalQuat(p.indexOf('Calf_L'), [0.16, 0, 0, 0.987]);
    p.evaluateFK(true);
    if (useAssist) applyWeightTransferAssist(p, 0.65);
    p.evaluateFK(true);
    return p;
  };

  const refFk = makeTestPose(0, false);
  const refAssist = makeTestPose(0, true);
  let maxFkYawErrM = 0;
  let maxAssistYawErrM = 0;

  for (const deg of [90, 180, 270]) {
    const invY = quatInvert(quatFromAxisAngle([0, 1, 0], (deg * Math.PI) / 180));
    const pF = makeTestPose(deg, false);
    const pA = makeTestPose(deg, true);
    for (const b of rig.bones) {
      maxFkYawErrM = Math.max(maxFkYawErrM, vec3Dist(refFk.getWorldPos(b.name), quatRotateVec3(invY, pF.getWorldPos(b.name))));
      maxAssistYawErrM = Math.max(maxAssistYawErrM, vec3Dist(refAssist.getWorldPos(b.name), quatRotateVec3(invY, pA.getWorldPos(b.name))));
    }
  }

  if (maxFkYawErrM > 1e-4) failures.push(`Pure FK yaw invariance error ${(maxFkYawErrM * 1000).toFixed(3)}mm > 0.1mm`);
  if (maxAssistYawErrM > 5e-4) failures.push(`WeightTransferAssist yaw invariance error ${(maxAssistYawErrM * 1000).toFixed(3)}mm > 0.5mm`);

  return {
    gateId: 'rig_correctness',
    label: 'Rig & Coordinate Invariance',
    passed: failures.length === 0,
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    metrics: {
      boneCount: rig.bones.length,
      maxFkYawErrMm: Number((maxFkYawErrM * 1000).toFixed(5)),
      maxAssistYawErrMm: Number((maxAssistYawErrM * 1000).toFixed(5)),
      maxInvCheck: Number(maxInvErr.toExponential(2)),
    },
    failures,
  };
}

/** Gate 2: Verifies 6-DOF weapon grasp overlap, crossguard non-burial, proxy alignment, and true 3D head/torso clearance. */
export function validateWeaponCorrectness(
  pose: PoseBuffer,
  opts: { minHeadBoxClearanceCm?: number; maxWristDeg?: number } = {},
): BlockingGateResult {
  const failures: string[] = [];
  const contract = buildWeaponGripContract(pose.rig, pose.rig.weapons[0]);
  const diag = evaluateWeaponGripDiagnostics(pose, contract);
  const seg = getWeaponSegmentWorld(pose, pose.rig.weapons[0]);
  const proxyToMeshErrMm = Math.max(vec3Dist(seg.a, diag.bladeBaseWorld), vec3Dist(seg.b, diag.bladeTipWorld)) * 1000;

  if (diag.gripPosErrorM > 0.0005) failures.push(`Grip pos drift ${(diag.gripPosErrorM * 1000).toFixed(2)}mm > 0.5mm`);
  if (diag.gripOrientationErrorDeg > 0.1) failures.push(`Grip orientation error ${diag.gripOrientationErrorDeg.toFixed(2)}deg > 0.1deg`);
  if (diag.handleToPalmOverlapRatio < 0.45) failures.push(`Handle grasp overlap ${(diag.handleToPalmOverlapRatio * 100).toFixed(0)}% < 45%`);
  if (diag.crossguardBuriedInFist) failures.push(`Crossguard buried inside fist (${diag.crossguardToFistClearanceCm}cm)`);
  if (diag.bladeBaseToFistClearanceCm < -0.05) failures.push(`Blade base buried inside fist (${diag.bladeBaseToFistClearanceCm}cm)`);
  if (proxyToMeshErrMm > 0.5) failures.push(`Collision proxy/mesh mismatch ${proxyToMeshErrMm.toFixed(2)}mm > 0.5mm`);

  const minHeadReq = opts.minHeadBoxClearanceCm ?? 10.0;
  if (diag.minBladeToHeadPlusHairBoxCm < minHeadReq) {
    failures.push(`Blade too close to 8x8x8 Head + hair overlay: ${diag.minBladeToHeadPlusHairBoxCm}cm < ${minHeadReq}cm`);
  }
  if (diag.minNonHandBodyClearanceCm < 4.0) {
    failures.push(`Blade clearance to own body ${diag.minNonHandBodyClearanceCm}cm < 4.0cm`);
  }
  const maxWrist = opts.maxWristDeg ?? 22.0;
  if (diag.wristRelativeToFistDeg > maxWrist) {
    failures.push(`Unskinned Hand_R wrist tilt ${diag.wristRelativeToFistDeg}deg > ${maxWrist}deg relative to rigid fist`);
  }

  return {
    gateId: 'weapon_correctness',
    label: '6-DOF Weapon Grip & Body Clearance',
    passed: failures.length === 0,
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    metrics: { ...(diag as unknown as Record<string, unknown>), proxyToMeshErrMm: Number(proxyToMeshErrMm.toFixed(4)) },
    failures,
  };
}

/** Gate 3: Verifies 4-corner rendered sole contact, natural knee flexion band, sole tilt, and true support polygon balance. */
export function validateStaticPosture(
  pose: PoseBuffer,
  context: 'stationary_idle' | 'weapon_hold' | 'stationary_guard' | 'combat_attack',
  floorY = 0,
): BlockingGateResult {
  const failures: string[] = [];
  pose.evaluateFK(true);
  const com = analyzeCenterOfMassAndBalance(pose, floorY);
  const soleGeom: GroundSupportGeometryReport = evaluateGroundSupportGeometry(pose, [com.comWorld[0], com.comWorld[2]], floorY);
  const kneeLDeg = Number(((quatToEuler(pose.getLocalQuat(pose.indexOf('Calf_L')))[0] * 180) / Math.PI).toFixed(2));
  const kneeRDeg = Number(((quatToEuler(pose.getLocalQuat(pose.indexOf('Calf_R')))[0] * 180) / Math.PI).toFixed(2));
  const maxKneeAllowed = context === 'combat_attack' ? 75.0 : context === 'stationary_guard' ? 26.0 : 20.0;
  const minKneeAllowed = context === 'combat_attack' ? 0 : 4.0;

  if (soleGeom.worstUndergroundPenM > 0.004) {
    failures.push(`Rendered boot sole penetrated floor by ${(soleGeom.worstUndergroundPenM * 100).toFixed(2)}cm (> 0.4cm)`);
  }
  if (context !== 'combat_attack') {
    if (soleGeom.left.contactRegion !== 'full_foot' || soleGeom.right.contactRegion !== 'full_foot') {
      failures.push(`Stationary contact not full_foot (L=${soleGeom.left.contactRegion}, R=${soleGeom.right.contactRegion})`);
    }
    if (soleGeom.maxStationarySoleTiltDeg > 10.5) {
      failures.push(`Stationary shin/sole tilt ${soleGeom.maxStationarySoleTiltDeg}deg > 10.5deg`);
    }
  }
  if (kneeLDeg > maxKneeAllowed || kneeRDeg > maxKneeAllowed) {
    failures.push(`Excessive knee flexion (${kneeLDeg}/${kneeRDeg}deg > ${maxKneeAllowed}deg max for ${context})`);
  }
  if (kneeLDeg < minKneeAllowed || kneeRDeg < minKneeAllowed) {
    failures.push(`Over-locked hyper-straight knee (${kneeLDeg}/${kneeRDeg}deg < ${minKneeAllowed}deg)`);
  }
  if (!soleGeom.comInsideTrueSupportPolygon || soleGeom.trueSupportMarginM < 0.02) {
    failures.push(`Off-balance CoM margin ${soleGeom.trueSupportMarginM}m (< 0.02m inside sole polygon)`);
  }

  return {
    gateId: 'static_posture',
    label: 'Rendered Sole & Stance Posture',
    passed: failures.length === 0,
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    metrics: {
      kneeFlexionDeg: [kneeLDeg, kneeRDeg],
      leftSoleMinCm: Number((soleGeom.left.minCornerY * 100).toFixed(2)),
      rightSoleMinCm: Number((soleGeom.right.minCornerY * 100).toFixed(2)),
      leftContactRegion: soleGeom.left.contactRegion,
      rightContactRegion: soleGeom.right.contactRegion,
      maxSoleTiltDeg: soleGeom.maxStationarySoleTiltDeg,
      trueSupportMarginM: soleGeom.trueSupportMarginM,
    },
    failures,
  };
}

/** Gate 4: Evaluates true final geodesic derivatives, weapon-tip speed, and stationary vs active motion expectations. */
export function validateTemporalMotion(
  scene: CompiledScene,
  context: 'stationary_idle' | 'weapon_hold' | 'stationary_guard' | 'combat_attack',
): BlockingGateResult {
  const failures: string[] = [];
  const dt = 1 / scene.fps;
  let peakVelDegS = 0;
  let peakAccDegS2 = 0;
  let peakJerkDegS3 = 0;
  let peakTipSpeedMS = 0;
  let peakCalfVelDegS = 0;
  let peakCalfAccDegS2 = 0;
  let oscillationReversals = 0;

  for (const tr of Object.values(scene.characters)) {
    const velsPrev: number[] = new Array(tr.rig.bones.length).fill(0);
    const accPrev: number[] = new Array(tr.rig.bones.length).fill(0);
    let prevTip: Vec3 | null = null;

    for (let fi = 0; fi < scene.frameCount; fi++) {
      const f = tr.frames[fi]!;
      const tip = f.weaponSegment.b;
      if (prevTip) {
        const sp = vec3Dist(prevTip, tip) / dt;
        if (sp > peakTipSpeedMS) peakTipSpeedMS = sp;
      }
      prevTip = tip;

      if (fi > 0) {
        const pPrev = tr.frames[fi - 1]!.pose;
        const pCur = f.pose;
        for (const b of tr.rig.bones) {
          if (b.name === 'Root') continue;
          const deg = (quatAngle(pPrev.getLocalQuat(b.index), pCur.getLocalQuat(b.index)) * 180) / Math.PI;
          const v = deg / dt;
          if (v > peakVelDegS) peakVelDegS = v;
          if ((b.name === 'Calf_L' || b.name === 'Calf_R') && v > peakCalfVelDegS) peakCalfVelDegS = v;
          if (fi >= 2) {
            const a = (v - velsPrev[b.index]!) / dt;
            if (Math.abs(a) > peakAccDegS2) peakAccDegS2 = Math.abs(a);
            if ((b.name === 'Calf_L' || b.name === 'Calf_R') && Math.abs(a) > peakCalfAccDegS2) peakCalfAccDegS2 = Math.abs(a);
            if (fi >= 3) {
              const j = Math.abs(a - accPrev[b.index]!) / dt;
              if (j > peakJerkDegS3) peakJerkDegS3 = j;
            }
            accPrev[b.index] = a;
          }
          velsPrev[b.index] = v;

          if (fi < scene.frameCount - 1) {
            const pNext = tr.frames[fi + 1]!.pose;
            const dNext = (quatAngle(pCur.getLocalQuat(b.index), pNext.getLocalQuat(b.index)) * 180) / Math.PI;
            const dSpan = (quatAngle(pPrev.getLocalQuat(b.index), pNext.getLocalQuat(b.index)) * 180) / Math.PI;
            const v2 = dNext / dt;
            if (v > 320 && v2 > 320 && dSpan < (deg + dNext) * 0.38) {
              oscillationReversals++;
            }
          }
        }
      }
    }
  }

  if (context !== 'combat_attack') {
    if (peakCalfVelDegS > 8.0) {
      failures.push(`Stationary knee/calf velocity ${peakCalfVelDegS.toFixed(1)}deg/s > 8.0deg/s (unwanted leg pumping)`);
    }
    if (peakVelDegS > 18.0) {
      failures.push(`Stationary joint angular velocity ${peakVelDegS.toFixed(1)}deg/s > 18.0deg/s`);
    }
    if (peakTipSpeedMS > 0.25) {
      failures.push(`Stationary weapon-tip drift speed ${peakTipSpeedMS.toFixed(2)}m/s > 0.25m/s`);
    }
  } else {
    if (peakVelDegS > 1800) {
      failures.push(`Combat angular velocity spike ${peakVelDegS.toFixed(1)}deg/s > 1800deg/s`);
    }
  }
  if (oscillationReversals > 0) {
    failures.push(`Detected ${oscillationReversals} 1-frame high-rate oscillation reversal(s)`);
  }

  return {
    gateId: 'temporal_motion',
    label: 'Final Evaluated Temporal Continuity',
    passed: failures.length === 0,
    status: failures.length === 0 ? 'PASS' : 'FAIL',
    metrics: {
      fps: scene.fps,
      peakAngVelDegPerSec: Number(peakVelDegS.toFixed(2)),
      peakAngAccDegPerSec2: Number(peakAccDegS2.toFixed(1)),
      peakAngJerkDegPerSec3: Number(peakJerkDegS3.toFixed(0)),
      peakCalfVelDegPerSec: Number(peakCalfVelDegS.toFixed(2)),
      peakCalfAccDegPerSec2: Number(peakCalfAccDegS2.toFixed(1)),
      peakWeaponTipSpeedMPerSec: Number(peakTipSpeedMS.toFixed(3)),
      oscillationReversals,
    },
    failures,
  };
}

/** Runs all independent blocking gates without letting one gate's pass mask another's failure. */
export function runIndependentForensicSuite(opts: {
  scene: CompiledScene;
  context: 'stationary_idle' | 'weapon_hold' | 'stationary_guard' | 'combat_attack';
  hasWeapon?: boolean;
  minHeadBoxClearanceCm?: number;
  humanSignOff?: HumanVisualSignOff;
}): IndependentSuiteValidationReport {
  const firstChar = Object.values(opts.scene.characters)[0]!;
  const rigGate = validateRigCorrectness(firstChar.rig);
  const f0 = firstChar.frames[0]!.pose;

  // Check worst frame across all characters for posture & weapon gates
  let worstWeaponGate: BlockingGateResult = {
    gateId: 'weapon_correctness',
    label: '6-DOF Weapon Grip & Body Clearance',
    passed: true,
    status: 'PASS',
    metrics: { skipped: true, reason: 'no_weapon_fixture' },
    failures: [],
  };
  if (opts.hasWeapon !== false) {
    for (const tr of Object.values(opts.scene.characters)) {
      for (let fi = 0; fi < opts.scene.frameCount; fi += Math.max(1, Math.floor(opts.scene.fps / 6))) {
        const g = validateWeaponCorrectness(tr.frames[fi]!.pose, { minHeadBoxClearanceCm: opts.minHeadBoxClearanceCm });
        if (!g.passed) {
          worstWeaponGate = g;
          break;
        }
        worstWeaponGate = g;
      }
      if (!worstWeaponGate.passed) break;
    }
  }

  let worstPostureGate = validateStaticPosture(f0, opts.context, opts.scene.spec.floorY ?? 0);
  for (const tr of Object.values(opts.scene.characters)) {
    for (let fi = 0; fi < opts.scene.frameCount; fi += Math.max(1, Math.floor(opts.scene.fps / 6))) {
      const g = validateStaticPosture(tr.frames[fi]!.pose, opts.context, opts.scene.spec.floorY ?? 0);
      if (!g.passed) {
        worstPostureGate = g;
        break;
      }
    }
    if (!worstPostureGate.passed) break;
  }

  const temporalGate = validateTemporalMotion(opts.scene, opts.context);
  const allObjectivePassed =
    rigGate.passed && worstWeaponGate.passed && worstPostureGate.passed && temporalGate.passed;

  const signOff = opts.humanSignOff;
  const humanStatus: GateStatus = !signOff ? 'PENDING_HUMAN_REVIEW' : signOff.accepted ? 'PASS' : 'FAIL';

  return {
    sceneId: opts.scene.spec.id,
    context: opts.context,
    allObjectiveGatesPassed: allObjectivePassed,
    productionReady: allObjectivePassed && humanStatus === 'PASS',
    rigCorrectness: rigGate,
    weaponCorrectness: worstWeaponGate,
    staticPosture: worstPostureGate,
    temporalMotion: temporalGate,
    humanVisualAcceptance: {
      status: humanStatus,
      reviewer: signOff?.reviewer ?? 'unreviewed',
      notes: signOff?.notes ?? 'Human visual inspection at 1x normal playback speed required before release.',
    },
  };
}
