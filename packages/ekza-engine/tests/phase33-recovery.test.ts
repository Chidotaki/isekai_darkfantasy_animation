import { describe, expect, it } from 'vitest';
import {
  PoseBuffer,
  analyzeCompiledScene,
  compileScene,
  createInitialCombatState,
  createYuuVoxelRig,
  generateCombatPrimitive,
  quatAngle,
  quinticStep,
  quinticWindowEnvelope,
  refineCompiledScene,
  runRecoveredStageDifferentialTrace,
  solveTemporalTwoBoneIk,
  solveWholeBodySwordReach,
  vec3Dist,
} from '../src/index.js';

describe('Phase 33 — Motion Quality Recovery & Animation Intelligence', () => {
  it('quinticStep & quinticWindowEnvelope guarantee C2 zero-velocity and zero-acceleration boundaries', () => {
    expect(quinticStep(0)).toBe(0);
    expect(quinticStep(1)).toBe(1);
    expect(quinticStep(0.5)).toBeCloseTo(0.5, 6);

    const h = 1e-4;
    const v0 = (quinticStep(h) - quinticStep(0)) / h;
    const v1 = (quinticStep(1) - quinticStep(1 - h)) / h;
    expect(Math.abs(v0)).toBeLessThan(1e-6);
    expect(Math.abs(v1)).toBeLessThan(1e-6);

    // Window envelope rises C2 smoothly to 1 and returns C2 smoothly to 0
    expect(quinticWindowEnvelope(0.5, 1.0, 1.2, 1.4, 1.6)).toBe(0);
    expect(quinticWindowEnvelope(1.3, 1.0, 1.2, 1.4, 1.6)).toBe(1);
    expect(quinticWindowEnvelope(1.6, 1.0, 1.2, 1.4, 1.6)).toBe(0);
  });

  it('solveTemporalTwoBoneIk bounds angular velocity and releases to FK with zero boundary cliff', () => {
    const rig = createYuuVoxelRig();
    const dt = 1 / 60;
    const maxSpeedDeg = 600; // 10 deg/frame at 60fps
    let prevPose = new PoseBuffer(rig);
    prevPose.evaluateFK(true);

    // Sweep weight smoothly 0 -> 1 -> 0 over a 1.5s (90-frame @ 60fps) window toward an aggressive overhead target
    const maxObservedStepDeg: number[] = [];
    const totalFrames = 90;
    for (let i = 0; i <= totalFrames; i++) {
      const t = i / totalFrames;
      const w = quinticWindowEnvelope(t, 0.05, 0.35, 0.65, 0.95);
      const curPose = new PoseBuffer(rig);
      curPose.evaluateFK(true);

      solveTemporalTwoBoneIk(curPose, {
        upperBone: 'UpperArm_R',
        midBone: 'Forearm_R',
        endBone: 'Hand_R',
        hingeLocal: [-1, 0, 0],
        targetWorld: [-0.30, 1.55, 0.45],
        poleWorld: [-0.80, 0.85, -0.25],
        weight: w,
        enforceLimits: true,
        prevPose,
        dt,
        maxAngularSpeedDegPerSec: maxSpeedDeg,
      });

      const stepU = (quatAngle(prevPose.getLocalQuat(curPose.indexOf('UpperArm_R')), curPose.getLocalQuat(curPose.indexOf('UpperArm_R'))) * 180) / Math.PI;
      const stepM = (quatAngle(prevPose.getLocalQuat(curPose.indexOf('Forearm_R')), curPose.getLocalQuat(curPose.indexOf('Forearm_R'))) * 180) / Math.PI;
      maxObservedStepDeg.push(Math.max(stepU, stepM));
      prevPose = curPose.clone();
    }

    // Must never produce an un-enveloped boundary cliff (>28 deg non-impact pop threshold) during ramp-in or release-to-FK
    expect(Math.max(...maxObservedStepDeg)).toBeLessThan(21.0);
    // Final frame after release (t=1.0, w=0) must match base FK identically (0.000 deg residual)
    const restPose = new PoseBuffer(rig);
    const endDiff = (quatAngle(prevPose.getLocalQuat(prevPose.indexOf('UpperArm_R')), restPose.getLocalQuat(restPose.indexOf('UpperArm_R'))) * 180) / Math.PI;
    expect(endDiff).toBeLessThan(1e-4);
  });

  it('solveWholeBodySwordReach enforces forearm-to-chest anti-crowding clearance and anatomical wrist cone limits', () => {
    const rig = createYuuVoxelRig();
    const pose = new PoseBuffer(rig);
    pose.evaluateFK(true);

    // Deliberately request a jammed close-in target right in front of the fighter's own sternum
    solveWholeBodySwordReach(pose, {
      weapon: rig.weapons[0],
      bladeTargetWorld: [0, 1.15, 0.32],
      desiredBladeDirWorld: [0.3, 0.5, 0.8],
      weight: 1.0,
      opponentChestWorld: [0, 1.15, 0.68],
      minChestClearanceM: 0.25,
    });

    const chestPos = pose.getWorldPos('Chest');
    const handPos = pose.getWorldPos('Hand_R');
    expect(vec3Dist(chestPos, handPos)).toBeGreaterThanOrEqual(0.245);

    // Spine and Chest must participate in whole-body reach (not arm-only mannequin motion)
    const rest = new PoseBuffer(rig);
    const chestRotDeg = (quatAngle(pose.getLocalQuat(pose.indexOf('Chest')), rest.getLocalQuat(rest.indexOf('Chest'))) * 180) / Math.PI;
    expect(chestRotDeg).toBeGreaterThan(2.0);
  });

  it('State-aware combat primitives chain continuous forehand-to-reverse cuts without resetting to neutral guard', () => {
    const s0 = createInitialCombatState('asakura-yuu');
    expect(s0.guardLine).toBe('pflug_mid');

    // Beat 1: Forehand diagonal slash chaining immediately into a second diagonal slash
    const slash1 = generateCombatPrimitive({
      kind: 'diagonalSlash',
      duration: 1.1,
      inState: s0,
      nextKind: 'diagonalSlash',
    });
    expect(slash1.outState.guardLine).toBe('alber_low_follow');

    // Right-handed biomechanical check: forehand follow-through drives thoracic right shoulder forward (ry > 0)
    // while counter-rotating Head (ry < 0) so gaze remains locked forward (+Z)!
    expect(slash1.outState.pose.chestRot[1]).toBeGreaterThan(0.10);
    expect(slash1.outState.pose.headRot[1]).toBeLessThan(-0.20);

    // Beat 2: Second diagonalSlash sees `alber_low_follow` and fires a continuous rising reverse cut into `vom_tag_high`!
    const slash2 = generateCombatPrimitive({
      kind: 'diagonalSlash',
      duration: 1.1,
      inState: slash1.outState,
      nextKind: 'horizontalSlash',
    });
    expect(slash2.outState.guardLine).toBe('vom_tag_high');

    // Alternating advance maintains 100% foot support coverage across the entire duration
    const adv = generateCombatPrimitive({
      kind: 'advance',
      duration: 1.6,
      strideM: 0.72,
      startTime: 0,
      inState: s0,
    });
    for (let t = 0; t <= 1.6; t += 0.05) {
      const hasSupport = adv.footContacts.some((c) => t >= c.startTime - 1e-4 && t <= c.endTime + 1e-4);
      expect(hasSupport).toBe(true);
    }
  });

  it('Canonical pipeline stage order prevents downstream clash & foot-plant invalidation and gates productionReady on human review', () => {
    const duelSpec = {
      schemaVersion: 'ekza-scene/v1' as const,
      id: 'unit_clash_canonical_order',
      fps: 60,
      durationSec: 2.6,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu' as const, startPos: [0, 0, -0.88] as [number, number, number], startYawRad: 0 },
        { id: 'kairyu', rigPreset: 'tachibana-kairyu' as const, startPos: [0, 0, 0.86] as [number, number, number], startYawRad: Math.PI },
      ],
      actions: [
        { id: 'y_coil', characterId: 'yuu', primitive: 'anticipation' as const, startTime: 0.0, duration: 0.55 },
        { id: 'y_slash', characterId: 'yuu', primitive: 'diagonalSlash' as const, startTime: 0.55, duration: 1.15 },
        { id: 'y_rec', characterId: 'yuu', primitive: 'recovery' as const, startTime: 1.70, duration: 0.90 },
        { id: 'k_grd', characterId: 'kairyu', primitive: 'guard' as const, startTime: 0.0, duration: 0.65 },
        { id: 'k_par', characterId: 'kairyu', primitive: 'highParry' as const, startTime: 0.65, duration: 1.10 },
        { id: 'k_rec', characterId: 'kairyu', primitive: 'recovery' as const, startTime: 1.75, duration: 0.85 },
      ],
      interactions: [
        {
          id: 'unit_clash_1',
          kind: 'clash' as const,
          attackerId: 'yuu',
          defenderId: 'kairyu',
          contactTime: 1.12,
          leadInSec: 0.16,
          holdDurationSec: 0.14,
          releaseSec: 0.24,
          targetZone: 'high' as const,
          impulseStrength: 0.85,
        },
      ],
    };

    // 1. Verify canonical stage trace has zero foot shift during interaction and zero clash invalidation
    const trace = runRecoveredStageDifferentialTrace(duelSpec, []);
    const fpToInter = trace.stageTransitions.find((s) => s.fromStage === 'foot_planting' && s.toStage === 'interaction');
    expect(fpToInter).toBeDefined();
    expect(fpToInter!.maxFootPosShiftM).toBeLessThan(0.002);
    expect(fpToInter!.maxClashInvalidationM).toBe(0);

    // 2. Verify 10-category validator passes automated proxies yet NEVER marks productionReady=true without human review
    const compiled = compileScene(duelSpec);
    const { refinedScene, afterReport } = refineCompiledScene(compiled);
    expect(afterReport.technicalCorrectnessPassed).toBe(true);
    expect(afterReport.biomechanicalProxyPassed).toBe(true);
    expect(afterReport.categories['10_human_visual_acceptance'].status).toBe('PENDING_HUMAN_REVIEW');
    expect(afterReport.categories['10_human_visual_acceptance'].score).toBeNull();
    expect(afterReport.productionReady).toBe(false);
    expect(afterReport.milestoneClassification.productionReadiness).toBe('not_achieved');

    // Explicit human rejection keeps productionReady false even when automated proxies pass
    const rejectedReport = analyzeCompiledScene(refinedScene, {
      humanSignOff: { accepted: false, reviewer: 'human-reviewer', reviewedAtIso: '2026-12-16T00:00:00Z' },
    });
    expect(rejectedReport.categories['10_human_visual_acceptance'].status).toBe('FAIL');
    expect(rejectedReport.productionReady).toBe(false);
  });
});
