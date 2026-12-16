import { describe, expect, it } from 'vitest';
import { PoseInertializer } from '../src/composition/inertialize.js';
import {
  type AnimationClip,
  type AnimationLayer,
  PoseLibrary,
  RIGHT_ARM_MASK,
  evaluateLayerStack,
} from '../src/composition/layers.js';
import { NLATimeline } from '../src/composition/nla.js';
import { AnimCurve, makeKeyframe } from '../src/curves/curve.js';
import { quatAngle, quatFromEuler } from '../src/math/quat.js';
import { PoseBuffer, createYuuVoxelRig } from '../src/rig/voxelRig.js';

describe('Phase 24 — Composition, Layers, NLA, Pose Library & Inertialization', () => {
  it('Override vs Additive layers with per-bone masking isolate driven bones cleanly', () => {
    const rig = createYuuVoxelRig();
    const outPose = new PoseBuffer(rig);

    const baseLayer: AnimationLayer = {
      id: 'base',
      mode: 'override',
      weight: 1,
      evaluate: (_t, p) => {
        p.resetToBind();
        p.setLocalQuat(p.indexOf('Chest'), quatFromEuler(0.2, 0, 0, 'ZYX'));
        p.setLocalQuat(p.indexOf('UpperArm_R'), quatFromEuler(-0.3, 0, 0, 'ZYX'));
      },
    };
    const addArm: AnimationLayer = {
      id: 'arm_boost',
      mode: 'additive',
      weight: 1,
      mask: RIGHT_ARM_MASK,
      evaluate: (_t, p) => {
        p.resetToBind();
        p.setLocalQuat(p.indexOf('Chest'), quatFromEuler(1.2, 0, 0, 'ZYX')); // must be masked out!
        p.setLocalQuat(p.indexOf('UpperArm_R'), quatFromEuler(-0.5, 0, 0, 'ZYX'));
      },
    };

    evaluateLayerStack([baseLayer, addArm], 0, outPose);
    expect(quatAngle(outPose.getLocalQuat(outPose.indexOf('Chest')), quatFromEuler(0.2, 0, 0, 'ZYX'))).toBeLessThan(1e-5);
    expect(quatAngle(outPose.getLocalQuat(outPose.indexOf('UpperArm_R')), quatFromEuler(-0.8, 0, 0, 'ZYX'))).toBeLessThan(1e-4);
  });

  it('NLA Timeline handles trimming, timeScale, loop, events & PoseLibrary snapshots', () => {
    const rig = createYuuVoxelRig();
    const clip: AnimationClip = {
      id: 'raise_arm',
      duration: 1.0,
      events: [{ time: 0.5, name: 'apex' }],
      tracks: [
        {
          bone: 'UpperArm_R',
          rotX: new AnimCurve({
            id: 'rx',
            keyframes: [makeKeyframe(0, 0), makeKeyframe(1, -1.2)],
          }),
        },
      ],
    };

    const nla = new NLATimeline();
    nla.addStrip({ id: 's1', trackIndex: 0, clip, startTime: 0.2, duration: 0.5, timeScale: 2.0 });
    const pose = new PoseBuffer(rig);
    nla.evaluate(0.7, pose);
    expect(quatAngle(pose.getLocalQuat(pose.indexOf('UpperArm_R')), quatFromEuler(-1.2, 0, 0, 'ZYX'))).toBeLessThan(1e-4);

    const evs = nla.collectEventsInRange(0, 1);
    expect(evs).toHaveLength(1);
    expect(evs[0]!.time).toBeCloseTo(0.45, 5);

    const lib = new PoseLibrary();
    lib.save('guard_apex', pose);
    expect(lib.list()).toEqual(['guard_apex']);
    expect(lib.get('guard_apex')).toBeDefined();
  });

  it('PoseInertializer eliminates abrupt C0 clip cut pops smoothly without neutral resets', () => {
    const rig = createYuuVoxelRig();
    const prev = new PoseBuffer(rig);
    const outCurr = new PoseBuffer(rig);
    const inCurr = new PoseBuffer(rig);

    prev.setLocalQuat(prev.indexOf('UpperArm_R'), quatFromEuler(-1.4, 0, 0, 'ZYX'));
    outCurr.setLocalQuat(outCurr.indexOf('UpperArm_R'), quatFromEuler(-1.5, 0, 0, 'ZYX'));
    inCurr.setLocalQuat(inCurr.indexOf('UpperArm_R'), quatFromEuler(0.3, 0, 0, 'ZYX'));

    const rawJumpDeg = (quatAngle(outCurr.getLocalQuat(outCurr.indexOf('UpperArm_R')), inCurr.getLocalQuat(inCurr.indexOf('UpperArm_R'))) * 180) / Math.PI;
    expect(rawJumpDeg).toBeGreaterThan(95);

    const iner = new PoseInertializer();
    iner.triggerTransition(prev, outCurr, inCurr, 1 / 60, 1.0, 0.2);

    const stepPoses: PoseBuffer[] = [];
    for (let f = 0; f <= 12; f++) {
      const p = inCurr.clone();
      iner.applyToPose(1.0 + f / 60, p);
      stepPoses.push(p);
    }

    // Check first step continuity vs outCurr and bounded per-frame steps
    const step0DiffDeg = (quatAngle(outCurr.getLocalQuat(outCurr.indexOf('UpperArm_R')), stepPoses[0]!.getLocalQuat(outCurr.indexOf('UpperArm_R'))) * 180) / Math.PI;
    expect(step0DiffDeg).toBeLessThan(1.0);
    for (let f = 1; f < stepPoses.length; f++) {
      const d = (quatAngle(stepPoses[f - 1]!.getLocalQuat(outCurr.indexOf('UpperArm_R')), stepPoses[f]!.getLocalQuat(outCurr.indexOf('UpperArm_R'))) * 180) / Math.PI;
      expect(d).toBeLessThan(20);
    }
    // End of blend reaches incoming pose
    expect(quatAngle(stepPoses[12]!.getLocalQuat(outCurr.indexOf('UpperArm_R')), inCurr.getLocalQuat(inCurr.indexOf('UpperArm_R')))).toBeLessThan(1e-4);
  });
});
