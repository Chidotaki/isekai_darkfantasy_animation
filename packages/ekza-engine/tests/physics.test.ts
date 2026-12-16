import { describe, expect, it } from 'vitest';
import { quatAngle, quatFromEuler } from '../src/math/quat.js';
import { applyImpactRecoilToPose, applyMomentumOverlap, applyWeightTransferAssist } from '../src/physics/assist.js';
import { analyzeCenterOfMassAndBalance } from '../src/physics/com.js';
import { PoseBuffer, createYuuVoxelRig } from '../src/rig/voxelRig.js';

describe('Phase 25 — Physically Inspired Motion Assistance', () => {
  it('Center of Mass & Support Polygon accurately report balanced vs off-balance poses', () => {
    const pose = new PoseBuffer(createYuuVoxelRig());
    const balanced = analyzeCenterOfMassAndBalance(pose);
    expect(balanced.isBalanced).toBe(true);
    expect(balanced.stabilityMarginM).toBeGreaterThan(0);

    // Lean torso drastically forward -> CoM shifts outside foot footprint
    pose.setLocalQuat(pose.indexOf('Spine'), quatFromEuler(1.1, 0, 0, 'ZYX'));
    pose.evaluateFK(true);
    const leaning = analyzeCenterOfMassAndBalance(pose);
    expect(leaning.stabilityMarginM).toBeLessThan(balanced.stabilityMarginM);
  });

  it('Weight transfer assist improves balance stability margin over grounded stance', () => {
    const pose = new PoseBuffer(createYuuVoxelRig());
    pose.setLocalQuat(pose.indexOf('Spine'), quatFromEuler(0.7, 0, 0, 'ZYX'));
    const before = analyzeCenterOfMassAndBalance(pose);
    applyWeightTransferAssist(pose, 0.8);
    const after = analyzeCenterOfMassAndBalance(pose);
    expect(after.stabilityMarginM).toBeGreaterThan(before.stabilityMarginM);
  });

  it('Momentum overlap introduces subtle follow-through and preserves artisticOverride=1 exactness', () => {
    const rig = createYuuVoxelRig();
    const prev = new PoseBuffer(rig);
    const curr = new PoseBuffer(rig);
    curr.setLocalQuat(curr.indexOf('Head'), quatFromEuler(0, 0.6, 0, 'ZYX'));

    const exact = curr.clone();
    applyMomentumOverlap(prev, exact, 1 / 60, { overlapStrength: 0.8, artisticOverride: 1.0 });
    expect(quatAngle(exact.getLocalQuat(exact.indexOf('Head')), curr.getLocalQuat(curr.indexOf('Head')))).toBeLessThan(1e-6);

    const assisted = curr.clone();
    applyMomentumOverlap(prev, assisted, 1 / 60, { overlapStrength: 0.8, artisticOverride: 0.0 });
    const ang = quatAngle(assisted.getLocalQuat(assisted.indexOf('Head')), curr.getLocalQuat(curr.indexOf('Head')));
    expect(ang).toBeGreaterThan(0.02);
  });

  it('Impact recoil produces asymmetric attacker/defender body absorption and decays back cleanly', () => {
    const rig = createYuuVoxelRig();
    const attacker = new PoseBuffer(rig);
    const defender = new PoseBuffer(rig);

    const hitA = applyImpactRecoilToPose(attacker, 1.05, {
      startTime: 1.0,
      duration: 0.25,
      directionWorld: [0, 0, -1],
      intensity: 1.0,
      role: 'attacker',
    });
    const hitD = applyImpactRecoilToPose(defender, 1.05, {
      startTime: 1.0,
      duration: 0.25,
      directionWorld: [0, 0, 1],
      intensity: 1.0,
      role: 'defender',
    });
    expect(hitA).toBe(true);
    expect(hitD).toBe(true);
    // Defender absorbs weight into Hips; attacker keeps base Hips
    expect(defender.getLocalPos(defender.indexOf('Hips'))[1]).toBeLessThan(attacker.getLocalPos(attacker.indexOf('Hips'))[1]);

    const afterDone = new PoseBuffer(rig);
    expect(
      applyImpactRecoilToPose(afterDone, 1.30, {
        startTime: 1.0,
        duration: 0.25,
        directionWorld: [0, 0, 1],
        intensity: 1.0,
        role: 'defender',
      }),
    ).toBe(false);
  });
});
