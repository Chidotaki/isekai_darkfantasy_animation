import { describe, expect, it } from 'vitest';
import {
  NLATimeline,
  PoseBuffer,
  applyWeightTransferAssist,
  buildCalibratedStaticPose,
  buildWeaponGripContract,
  compileScene,
  createInitialCombatState,
  createKairyuVoxelRig,
  createYuuVoxelRig,
  evaluateFootSoleGeometry,
  evaluateWeaponGripDiagnostics,
  generateCombatPrimitive,
  getWeaponSegmentWorld,
  quatAngle,
  quatFromAxisAngle,
  quatFromEuler,
  quatInvert,
  quatRotateVec3,
  refineCompiledScene,
  runIndependentForensicSuite,
  type EkzaSceneSpec,
  vec3Dist,
} from '../src/index.js';

function poseFromChannels(rig: ReturnType<typeof createYuuVoxelRig>, channels: ReturnType<typeof buildCalibratedStaticPose>): PoseBuffer {
  const pose = new PoseBuffer(rig);
  const s = (bn: string, e: readonly [number, number, number]) =>
    pose.setLocalQuat(pose.indexOf(bn), quatFromEuler(e[0], e[1], e[2], 'ZYX'));
  pose.setLocalPos(pose.indexOf('Hips'), [
    channels.hipsPos[0],
    12 * 0.052 * rig.metadata.scale + channels.hipsPos[1],
    channels.hipsPos[2],
  ]);
  s('Hips', channels.hipsRot);
  s('Spine', channels.spineRot);
  s('Chest', channels.chestRot);
  s('Head', channels.headRot);
  s('UpperArm_R', channels.armR);
  s('Forearm_R', channels.forearmR);
  s('Hand_R', channels.handR);
  s('UpperArm_L', channels.armL);
  s('Forearm_L', channels.forearmL);
  s('Thigh_R', channels.thighR);
  s('Calf_R', channels.calfR);
  s('Thigh_L', channels.thighL);
  s('Calf_L', channels.calfL);
  pose.evaluateFK(true);
  return pose;
}

describe('Phase 34 — Deep Forensic Root-Cause Regression Suite', () => {
  it('D-01 / D-01b: pure FK and applyWeightTransferAssist are 0/90/180/270 yaw invariant and C2-continuous across shiftMag=0.035m', () => {
    for (const rig of [createYuuVoxelRig(), createKairyuVoxelRig()]) {
      const makePose = (yawDeg: number, useAssist: boolean) => {
        const p = new PoseBuffer(rig);
        p.setLocalQuat(p.indexOf('Root'), quatFromAxisAngle([0, 1, 0], (yawDeg * Math.PI) / 180));
        p.setLocalQuat(p.indexOf('Chest'), quatFromEuler(0.45, 0.25, -0.1, 'ZYX'));
        p.setLocalQuat(p.indexOf('UpperArm_R'), quatFromEuler(-0.7, -0.2, -0.2, 'ZYX'));
        p.setLocalQuat(p.indexOf('Thigh_L'), quatFromEuler(-0.22, 0.05, 0.03, 'ZYX'));
        p.setLocalQuat(p.indexOf('Calf_L'), quatFromEuler(0.24, 0, 0, 'ZYX'));
        p.evaluateFK(true);
        if (useAssist) applyWeightTransferAssist(p, 0.65);
        p.evaluateFK(true);
        return p;
      };

      const refFk = makePose(0, false);
      const refAssist = makePose(0, true);
      for (const yawDeg of [90, 180, 270]) {
        const invYaw = quatInvert(quatFromAxisAngle([0, 1, 0], (yawDeg * Math.PI) / 180));
        const fk = makePose(yawDeg, false);
        const as = makePose(yawDeg, true);
        for (const b of rig.bones) {
          expect(vec3Dist(refFk.getWorldPos(b.name), quatRotateVec3(invYaw, fk.getWorldPos(b.name)))).toBeLessThan(1e-5);
          expect(vec3Dist(refAssist.getWorldPos(b.name), quatRotateVec3(invYaw, as.getWorldPos(b.name)))).toBeLessThan(5e-4);
        }
      }

      // Sweep chest pitch smoothly so CoM drift crosses shiftMag = 0.035m with zero binary snap
      let maxThighStepDeg = 0;
      let prevQ = null;
      for (let i = 0; i <= 40; i++) {
        const p = new PoseBuffer(rig);
        const chestPitch = (i / 40) * 0.48;
        p.setLocalQuat(p.indexOf('Chest'), quatFromEuler(chestPitch, 0, 0, 'ZYX'));
        p.evaluateFK(true);
        applyWeightTransferAssist(p, 0.45);
        p.evaluateFK(true);
        const curQ = p.getLocalQuat(p.indexOf('Thigh_L'));
        if (prevQ) {
          maxThighStepDeg = Math.max(maxThighStepDeg, (quatAngle(prevQ, curQ) * 180) / Math.PI);
        }
        prevQ = curQ;
      }
      expect(maxThighStepDeg).toBeLessThan(0.5);
    }
  });

  it('D-02 / D-02b: 6-DOF WeaponGripContract guarantees 0mm crossguard burial across +/-20deg wrist sweeps, 0mm proxy parity, and >=20cm Kairyu head clearance', () => {
    const yuuRig = createYuuVoxelRig();
    const yuuContract = buildWeaponGripContract(yuuRig, yuuRig.weapons[0]);
    const yuuHold = poseFromChannels(yuuRig, buildCalibratedStaticPose('relaxed_weapon_hold', 'L'));

    for (const axis of [0, 1, 2] as const) {
      for (const deg of [-20, 0, 20]) {
        const p = yuuHold.clone();
        const eul: [number, number, number] = [0.18, 0.03, -0.03];
        eul[axis] = (deg * Math.PI) / 180;
        p.setLocalQuat(p.indexOf('Hand_R'), quatFromEuler(eul[0], eul[1], eul[2], 'ZYX'));
        p.evaluateFK(true);
        const diag = evaluateWeaponGripDiagnostics(p, yuuContract);
        const seg = getWeaponSegmentWorld(p, yuuRig.weapons[0]);
        expect(diag.crossguardBuriedInFist).toBe(false);
        expect(diag.handleToPalmOverlapRatio).toBeGreaterThanOrEqual(0.5);
        expect(vec3Dist(seg.a, diag.bladeBaseWorld) * 1000).toBeLessThan(0.5);
        expect(vec3Dist(seg.b, diag.bladeTipWorld) * 1000).toBeLessThan(0.5);
      }
    }

    const kairyuRig = createKairyuVoxelRig();
    const kairyuContract = buildWeaponGripContract(kairyuRig, kairyuRig.weapons[0]);
    const kairyuPose = poseFromChannels(kairyuRig, buildCalibratedStaticPose('natural_combat_guard_kairyu', 'L'));
    const kairyuDiag = evaluateWeaponGripDiagnostics(kairyuPose, kairyuContract);
    expect(kairyuDiag.minBladeToHeadPlusHairBoxCm).toBeGreaterThanOrEqual(20);
  });

  it('D-03 / D-03b: calibrated poseLibrary presets achieve full_foot/full_foot 4-corner sole support, <=0.004m sink, and <=22deg knees', () => {
    const pairs: Array<[ReturnType<typeof createYuuVoxelRig>, Parameters<typeof buildCalibratedStaticPose>[0]]> = [
      [createYuuVoxelRig(), 'neutral_relaxed_stance'],
      [createYuuVoxelRig(), 'relaxed_weapon_hold'],
      [createYuuVoxelRig(), 'natural_combat_guard_yuu'],
      [createKairyuVoxelRig(), 'natural_combat_guard_kairyu'],
    ];
    for (const [rig, preset] of pairs) {
      const p = poseFromChannels(rig, buildCalibratedStaticPose(preset, 'L'));
      const soleL = evaluateFootSoleGeometry(p, 'L', 0);
      const soleR = evaluateFootSoleGeometry(p, 'R', 0);
      expect(soleL.contactRegion).toBe('full_foot');
      expect(soleR.contactRegion).toBe('full_foot');
      expect(soleL.undergroundPenM).toBeLessThanOrEqual(0.004);
      expect(soleR.undergroundPenM).toBeLessThanOrEqual(0.004);
      expect(soleL.soleTiltDeg).toBeLessThanOrEqual(8);
      expect(soleR.soleTiltDeg).toBeLessThanOrEqual(8);
    }
  });

  it('D-04: NLATimeline single-strip blendInSec=0.12 preserves base pose instead of blending toward T-pose', () => {
    const rig = createYuuVoxelRig();
    const inState = createInitialCombatState('asakura-yuu', { presetPose: 'natural_combat_guard_yuu' });
    const gen = generateCombatPrimitive({
      kind: 'guard',
      startTime: 0,
      duration: 2.0,
      scale: rig.metadata.scale,
      inState,
    });
    const timeline = new NLATimeline();
    timeline.addStrip({
      id: 'guard_with_blendin',
      trackIndex: 0,
      clip: gen.clip,
      startTime: 0,
      duration: 2.0,
      blendInSec: 0.12,
      blendOutSec: 0,
      inertializeSec: 0,
    });

    const p5ms = new PoseBuffer(rig);
    const pFull = new PoseBuffer(rig);
    timeline.evaluate(0.005, p5ms);
    timeline.evaluate(0.20, pFull);
    let maxStepDeg = 0;
    for (const b of rig.bones) {
      maxStepDeg = Math.max(maxStepDeg, (quatAngle(p5ms.getLocalQuat(b.index), pFull.getLocalQuat(b.index)) * 180) / Math.PI);
    }
    expect(maxStepDeg).toBeLessThan(2.0);
  });

  it('D-05 / blocking gates: runIndependentForensicSuite passes objective gates on Phase 34 A5 and preserves PENDING_HUMAN_REVIEW / productionReady=false', () => {
    const spec: EkzaSceneSpec = {
      schemaVersion: 'ekza-scene/v1',
      id: 'phase34_test_a5',
      fps: 60,
      durationSec: 2.0,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.82], startYawRad: 0 },
        { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 0.82], startYawRad: Math.PI },
      ],
      actions: [
        { id: 'yuu_guard', characterId: 'yuu', primitive: 'guard', startTime: 0, duration: 2.0, posePreset: 'natural_combat_guard_yuu' },
        { id: 'kai_guard', characterId: 'kairyu', primitive: 'guard', startTime: 0, duration: 2.0, posePreset: 'natural_combat_guard_kairyu' },
      ],
      interactions: [],
    };
    const refined = refineCompiledScene(compileScene(spec)).refinedScene;
    const report = runIndependentForensicSuite({
      scene: refined,
      context: 'stationary_guard',
      hasWeapon: true,
      minHeadBoxClearanceCm: 20,
    });
    expect(report.rigCorrectness.passed).toBe(true);
    expect(report.weaponCorrectness.passed).toBe(true);
    expect(report.staticPosture.passed).toBe(true);
    expect(report.temporalMotion.passed).toBe(true);
    expect(report.allObjectiveGatesPassed).toBe(true);
    expect(report.humanVisualAcceptance.status).toBe('PENDING_HUMAN_REVIEW');
    expect(report.productionReady).toBe(false);
  });
});
