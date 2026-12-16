import { describe, expect, it } from 'vitest';
import {
  type WorldSegment,
  checkSweptWeaponContact,
  checkWeaponBodyPenetration,
  getWeaponSegmentWorld,
  segmentToSegmentClosest,
} from '../src/interaction/collision.js';
import { type InteractionEventSpec, resolveInteractionEventsFrame } from '../src/interaction/timeline.js';
import { quatFromEuler } from '../src/math/quat.js';
import { PoseBuffer, createKairyuVoxelRig, createYuuVoxelRig } from '../src/rig/voxelRig.js';

describe('Phase 26 — Multi-Character Interaction & Swept Blade Collision', () => {
  it('Swept collision catches fast cross-blade swings that miss discrete end frames', () => {
    const aPrev: WorldSegment = { a: [0, 1.0, -0.5], b: [-0.8, 1.4, -0.5], radiusM: 0.03 };
    const aCurr: WorldSegment = { a: [0, 1.0, 0.5], b: [0.8, 1.0, 0.5], radiusM: 0.03 };
    const bPrev: WorldSegment = { a: [0, 0.8, 0.0], b: [0, 1.6, 0.0], radiusM: 0.03 };
    const bCurr: WorldSegment = { a: [0, 0.8, 0.0], b: [0, 1.6, 0.0], radiusM: 0.03 };

    const discreteStart = segmentToSegmentClosest(aPrev.a, aPrev.b, bPrev.a, bPrev.b, 0.03, 0.03);
    const discreteEnd = segmentToSegmentClosest(aCurr.a, aCurr.b, bCurr.a, bCurr.b, 0.03, 0.03);
    expect(discreteStart.surfaceGapM).toBeGreaterThan(0.4);
    expect(discreteEnd.surfaceGapM).toBeGreaterThan(0.4);

    const swept = checkSweptWeaponContact(aPrev, aCurr, bPrev, bCurr, 12, 0.05);
    expect(swept.contacted).toBe(true);
    expect(swept.subframeAlpha).toBeCloseTo(0.5, 1);
  });

  it('Coordinated clash achieves close blade surface contact without deep penetration, and evasion clears body capsules', () => {
    const yuuRig = createYuuVoxelRig();
    const kaiRig = createKairyuVoxelRig();
    const yuuPose = new PoseBuffer(yuuRig);
    const kaiPose = new PoseBuffer(kaiRig);

    yuuPose.setLocalPos(yuuPose.indexOf('Root'), [0, 0, -0.68]);
    kaiPose.setLocalPos(kaiPose.indexOf('Root'), [0, 0, 0.68]);
    kaiPose.setLocalQuat(kaiPose.indexOf('Root'), quatFromEuler(0, Math.PI, 0, 'ZYX'));

    // Ready arm poses
    yuuPose.setLocalQuat(yuuPose.indexOf('UpperArm_R'), quatFromEuler(-0.9, 0.2, 0.1, 'ZYX'));
    kaiPose.setLocalQuat(kaiPose.indexOf('UpperArm_R'), quatFromEuler(-0.9, -0.2, -0.1, 'ZYX'));

    const events: InteractionEventSpec[] = [
      {
        id: 'clash_1',
        kind: 'clash',
        attackerId: 'yuu',
        defenderId: 'kairyu',
        contactTime: 1.0,
        leadInSec: 0.18,
        holdDurationSec: 0.14,
        releaseSec: 0.22,
        targetZone: 'mid',
      },
    ];

    const diags = resolveInteractionEventsFrame(
      'yuu',
      'kairyu',
      yuuPose,
      kaiPose,
      yuuRig.weapons[0],
      kaiRig.weapons[0],
      events,
      1.05,
    );
    expect(diags).toHaveLength(1);
    expect(Math.abs(diags[0]!.bladeSurfaceGapM)).toBeLessThan(0.05); // blade surfaces within 5cm & non-penetrating
    expect(diags[0]!.bladeSurfaceGapM).toBeGreaterThanOrEqual(-0.025);

    // Body penetration check with evading distance
    const evadingPose = new PoseBuffer(kaiRig);
    evadingPose.setLocalPos(evadingPose.indexOf('Root'), [0.65, 0, 1.3]);
    const wA = getWeaponSegmentWorld(yuuPose, yuuRig.weapons[0]);
    const bodyCheck = checkWeaponBodyPenetration(wA, evadingPose);
    expect(bodyCheck.minClearanceM).toBeGreaterThan(0.2);
    expect(bodyCheck.maxPenetrationM).toBe(0);
  });
});
