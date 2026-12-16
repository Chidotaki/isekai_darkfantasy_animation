import { describe, expect, it } from 'vitest';
import { applyFootPlantingToPose } from '../src/footplant/footPlant.js';
import { solveCcdChain } from '../src/ik/ccd.js';
import { type RigConstraint, evaluateConstraintGraph } from '../src/ik/constraints.js';
import { solveFabrikChain } from '../src/ik/fabrik.js';
import { applyTwoBoneIkToPose } from '../src/ik/twoBone.js';
import { quatFromAxisAngle } from '../src/math/quat.js';
import { vec3Dist } from '../src/math/vec3.js';
import { PoseBuffer, VOXEL_BONE_NAMES, createKairyuVoxelRig, createYuuVoxelRig } from '../src/rig/voxelRig.js';

describe('Phase 23 — VoxelRig, IK, Constraints & Foot Planting', () => {
  it('Yuu & Kairyu 20-bone rigs preserve Character Design V1 skins, hierarchy, and FK cache', () => {
    const yuu = createYuuVoxelRig();
    const kairyu = createKairyuVoxelRig();
    expect(yuu.bones).toHaveLength(20);
    expect(kairyu.bones).toHaveLength(20);
    expect(yuu.bones.map((b) => b.name)).toEqual([...VOXEL_BONE_NAMES]);
    expect(yuu.visual.skinSha256).toBe('3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A');
    expect(kairyu.visual.skinSha256).toBe('3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7');

    const pose = new PoseBuffer(yuu);
    pose.evaluateFK();
    const firstEval = pose.fkEvalCount;
    pose.getWorldPos('Foot_L'); // cache hit
    expect(pose.fkEvalCount).toBe(firstEval);
    expect(pose.getWorldPos('Foot_L')[1]).toBeCloseTo(0, 5);
    expect(pose.getWorldPos('Head')[1]).toBeCloseTo(12 * 0.052 + 4 * 0.052 + 4 * 0.052 + 4 * 0.052 + 0.001, 4);
  });

  it('Two-Bone IK reaches reachable targets precisely and handles out-of-reach targets cleanly', () => {
    const pose = new PoseBuffer(createYuuVoxelRig());
    const reachRes = applyTwoBoneIkToPose(pose, {
      upperBone: 'UpperArm_R',
      midBone: 'Forearm_R',
      endBone: 'Hand_R',
      hingeLocal: [-1, 0, 0],
      targetWorld: [-0.30, 1.05, 0.25],
      poleWorld: [-0.35, 0.90, -0.4],
      softM: 0.01,
    });
    expect(reachRes.reached).toBe(true);
    expect(vec3Dist(pose.getWorldPos('Hand_R'), [-0.30, 1.05, 0.25])).toBeLessThan(0.005);

    const farRes = applyTwoBoneIkToPose(pose, {
      upperBone: 'UpperArm_R',
      midBone: 'Forearm_R',
      endBone: 'Hand_R',
      hingeLocal: [-1, 0, 0],
      targetWorld: [-0.30, 1.15, 2.0],
      poleWorld: [-0.35, 0.90, -0.4],
      softM: 0.02,
    });
    expect(farRes.reached).toBe(false);
    expect(farRes.stretchRatio).toBeGreaterThan(1.0);
  });

  it('FABRIK & CCD multi-bone solvers converge on spine+arm chains', () => {
    const yuu = createYuuVoxelRig();
    const poseF = new PoseBuffer(yuu);
    const fab = solveFabrikChain(poseF, ['Spine', 'Chest', 'UpperArm_R', 'Forearm_R', 'Hand_R'], [-0.15, 1.25, 0.55], {
      maxIterations: 24,
      toleranceM: 0.01,
      enforceLimits: true,
    });
    expect(fab.finalErrorM).toBeLessThan(0.08);

    const poseC = new PoseBuffer(yuu);
    const ccd = solveCcdChain(poseC, ['UpperArm_R', 'Forearm_R', 'Hand_R'], [-0.32, 1.0, 0.28], {
      maxIterations: 24,
      toleranceM: 0.005,
    });
    expect(ccd.finalErrorM).toBeLessThan(0.02);
  });

  it('Prioritized ConstraintGraph evaluates all constraint kinds, detects cycles/conflicts, and respects influence windows', () => {
    const yuu = createYuuVoxelRig();
    const pose = new PoseBuffer(yuu);
    const targetPose = new PoseBuffer(createKairyuVoxelRig());
    targetPose.setLocalPos(targetPose.indexOf('Hips'), [0.5, 0.624, 1.8]);
    targetPose.evaluateFK(true);

    const constraints: RigConstraint[] = [
      {
        id: 'head_look',
        kind: 'lookAt',
        drivenBone: 'Head',
        target: { pose: targetPose, bone: 'Chest' },
        priority: 1,
        weight: 1.0,
        aimAxisLocal: [0, 0, 1],
        upAxisLocal: [0, 1, 0],
        influenceWindow: { startTime: 0.5, endTime: 2.0, blendIn: 0.2, blendOut: 0.2 },
      },
      {
        id: 'offhand_dist',
        kind: 'distance',
        drivenBone: 'Hand_L',
        target: { worldPos: [0.4, 0.9, 0.2] },
        priority: 2,
        weight: 1.0,
        minDistance: 0.1,
        maxDistance: 0.2,
      },
      {
        id: 'orient_hand',
        kind: 'orientation',
        drivenBone: 'Weapon_R',
        target: { worldQuat: quatFromAxisAngle([0, 1, 0], 0.4) },
        priority: 3,
        weight: 1.0,
      },
    ];

    const diagOutWindow = evaluateConstraintGraph(pose, constraints, 0.1);
    expect(diagOutWindow.evaluatedCount).toBe(2); // head_look outside window

    const diagInWindow = evaluateConstraintGraph(pose, constraints, 1.0);
    expect(diagInWindow.evaluatedCount).toBe(3);
    expect(diagInWindow.cyclesDetected).toHaveLength(0);
    expect(diagInWindow.conflicts).toHaveLength(0);

    // Verify conflict & cycle detector
    const badConstraints: RigConstraint[] = [
      { id: 'c1', kind: 'position', drivenBone: 'Spine', target: { bone: 'Chest' }, priority: 1, weight: 1 },
      { id: 'c2', kind: 'position', drivenBone: 'Spine', target: { bone: 'Chest' }, priority: 2, weight: 1 },
      { id: 'c3', kind: 'aim', drivenBone: 'Chest', target: { bone: 'Spine' }, priority: 3, weight: 1 },
    ];
    const badDiag = evaluateConstraintGraph(pose, badConstraints, 0);
    expect(badDiag.conflicts.length).toBeGreaterThan(0);
    expect(badDiag.cyclesDetected.length).toBeGreaterThan(0);
  });

  it('Foot Planting eliminates synthetic 15cm foot slide and prevents ground penetration', () => {
    const yuu = createYuuVoxelRig();
    const lockPos: [number, number, number] = [2 * 0.052, 0, 0];
    const frames = [0.0, 0.1, 0.2, 0.3];
    const maxSlides: number[] = [];

    for (let i = 0; i < frames.length; i++) {
      const pose = new PoseBuffer(yuu);
      // Inject artificial pelvis drift (-0.15m forward/side + 0.03m sink into floor!)
      pose.setLocalPos(pose.indexOf('Hips'), [i * 0.03, 12 * 0.052 - 0.03, i * 0.05]);
      applyFootPlantingToPose(pose, frames[i]!, [
        { foot: 'L', startTime: 0, endTime: 0.4, blendIn: 0, blendOut: 0, lockPos },
      ]);
      const finalL = pose.getWorldPos('Foot_L');
      const finalR = pose.getWorldPos('Foot_R');
      maxSlides.push(vec3Dist(finalL, lockPos));
      expect(finalL[1]).toBeGreaterThanOrEqual(-0.001);
      expect(finalR[1]).toBeGreaterThanOrEqual(-0.001);
    }
    expect(Math.max(...maxSlides)).toBeLessThan(0.005); // < 5mm slide vs 15cm injected drift
  });
});
