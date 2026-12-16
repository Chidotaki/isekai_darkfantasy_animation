import { describe, expect, it } from 'vitest';
import { sampleCurveDerivatives } from '../src/painters/derivatives';

describe('Curve Editor Derivative Sampler (Phase 28)', () => {
  it('Samples velocity, acceleration, and detects step discontinuities cleanly', () => {
    const samples = sampleCurveDerivatives((t) => (t < 0.5 ? t * 2 : 5.0), 0, 1, 20, { c0Delta: 1.0 });
    expect(samples.length).toBe(21);
    expect(samples.some((s) => s.discontinuity === 'C0')).toBe(true);
  });
});
