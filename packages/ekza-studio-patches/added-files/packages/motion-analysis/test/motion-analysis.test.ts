import { describe, expect, it } from 'vitest';
import * as analysis from '../src';

function makeSyntheticSampler(opts: { loop?: boolean; slideX?: number; popAtFrame?: number } = {}): analysis.MotionSampler {
  const fps = 30;
  const frames = 30;
  return {
    fps,
    rangeFrames: [0, frames],
    loop: opts.loop ?? true,
    heightM: 1.7,
    floorY: 0,
    bones: () => ['hips', 'leftFoot', 'rightFoot', 'leftHand', 'rightHand'],
    sample(bone, frame, outPos, outRot) {
      const u = frame / frames;
      outRot[0] = 0; outRot[1] = 0; outRot[2] = 0; outRot[3] = 1;
      if (bone === 'leftFoot') {
        outPos[0] = -0.15 + (opts.slideX ?? 0) * u;
        outPos[1] = 0.01;
        outPos[2] = 0;
      } else if (bone === 'rightHand') {
        const angle = opts.popAtFrame === frame ? Math.PI * 0.7 : Math.sin(u * Math.PI * 2) * 0.4;
        outRot[0] = Math.sin(angle * 0.5);
        outRot[3] = Math.cos(angle * 0.5);
        outPos[0] = -0.35;
        outPos[1] = 1.1 + Math.sin(u * Math.PI * 2) * 0.25;
        outPos[2] = 0.2 * Math.cos(u * Math.PI * 2);
      } else {
        outPos[0] = 0; outPos[1] = 0.9; outPos[2] = 0;
      }
    },
    channel(control, ch, frame) {
      if (ch === 'rx') return opts.popAtFrame === frame ? 2.5 : Math.sin((frame / frames) * Math.PI * 2) * 0.3;
      return control === 'hips' ? frame * 0.01 : 0;
    },
    channels: () => [{ control: 'hand.R', channel: 'rx', cycleOffset: false }],
  };
}

describe('P4 @ekza-studio/motion-analysis', () => {
  it('detectContacts reports grounded foot and skating ratio', () => {
    const clean = makeSyntheticSampler({ slideX: 0 });
    const repClean = analysis.detectContacts(clean, { feet: ['L', 'R'], hands: false });
    expect(repClean.limbs['foot.L']?.contacts.length).toBeGreaterThan(0);
    expect(repClean.verdict).toBe('grounded');

    const skate = makeSyntheticSampler({ slideX: 0.4 });
    const repSkate = analysis.detectContacts(skate, { feet: ['L'], hands: false });
    expect(repSkate.limbs['foot.L']?.slideCm[0]).toBeGreaterThan(20);
  });

  it('seamReport, pops, oscillation, spacing, holds, speed, arcs all execute without throwing', () => {
    const clean = makeSyntheticSampler();
    expect(analysis.seamReport(clean).verdict).toBe('seamless');
    expect(analysis.oscillation(clean, { bone: 'rightHand' }).cycles).toBeGreaterThanOrEqual(0.5);
    expect(analysis.speed(clean, 'rightHand').maxMps).toBeGreaterThan(0);
    expect(analysis.arcs(clean, 'rightHand').pathLengthM).toBeGreaterThan(0.5);
    expect(analysis.spacing(clean, 'rightHand', { perFrame: true }).perFrameMm?.length).toBe(30);
    expect(analysis.holds(clean, ['leftFoot']).length).toBeGreaterThan(0);

    const popped = makeSyntheticSampler({ popAtFrame: 12 });
    const pops = analysis.pops(popped, ['rightHand']);
    expect(pops.pops.some((p) => p.frame === 12)).toBe(true);
    expect(pops.eulerFlips.some((e) => e.frame === 12)).toBe(true);
  });
});
