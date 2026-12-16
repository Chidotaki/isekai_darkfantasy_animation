import { describe, expect, it } from 'vitest';
import { AnimCurve, makeKeyframe } from '../src/curves/curve.js';
import { detectDiscontinuities, reduceCurveKeys, resampleCurve, unwrapEulerAngles } from '../src/curves/ops.js';
import { renderCurveDiagnosticSvg } from '../src/curves/visualizer.js';

describe('Phase 22 — Animation Curve Engine', () => {
  it('Clamped Fritsch-Carlson tangents prevent overshoot at step plateaus', () => {
    const curve = new AnimCurve({
      id: 'shoulder_pitch',
      keyframes: [
        makeKeyframe(0.0, 0.0, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
        makeKeyframe(0.25, 1.0, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
        makeKeyframe(0.6, 1.0, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
        makeKeyframe(0.9, 0.0, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
      ],
    });
    for (let t = 0; t <= 0.9; t += 0.01) {
      const v = curve.evaluate(t);
      expect(v).toBeGreaterThanOrEqual(-1e-6);
      expect(v).toBeLessThanOrEqual(1.0 + 1e-6);
    }
  });

  it('Extrapolation modes (linear, cycle, cycleOffset, oscillate) and Bezier derivatives work analytically', () => {
    const cycleCurve = new AnimCurve({
      id: 'stride',
      preInfinity: 'oscillate',
      postInfinity: 'cycleOffset',
      keyframes: [
        makeKeyframe(0, 0, { inTangentMode: 'linear', outTangentMode: 'linear' }),
        makeKeyframe(1, 2, { inTangentMode: 'linear', outTangentMode: 'linear' }),
      ],
    });
    expect(cycleCurve.evaluate(1.5)).toBeCloseTo(3.0, 5);
    expect(cycleCurve.evaluate(-0.25)).toBeCloseTo(0.5, 5);

    const bezCurve = new AnimCurve({
      id: 'slash_arc',
      defaultBasis: 'bezier',
      keyframes: [
        makeKeyframe(0, 0, { inTangentMode: 'free', outTangentMode: 'free', outSlope: 0, outWeight: 0.4 }),
        makeKeyframe(1, 2, { inTangentMode: 'free', outTangentMode: 'free', inSlope: 0, inWeight: 0.4 }),
      ],
    });
    const d0 = bezCurve.evaluateWithDerivatives(0.5);
    expect(d0.value).toBeCloseTo(1.0, 3);
    expect(d0.velocity).toBeGreaterThan(2.0);
  });

  it('Time-remapping preserves speed scaling analytically', () => {
    const motion = new AnimCurve({
      id: 'x',
      keyframes: [
        makeKeyframe(0, 0, { inTangentMode: 'linear', outTangentMode: 'linear' }),
        makeKeyframe(1, 10, { inTangentMode: 'linear', outTangentMode: 'linear' }),
      ],
    });
    const slowMo = new AnimCurve({
      id: 'warp',
      keyframes: [
        makeKeyframe(0, 0, { inTangentMode: 'linear', outTangentMode: 'linear' }),
        makeKeyframe(2, 1, { inTangentMode: 'linear', outTangentMode: 'linear' }),
      ],
    });
    const res = motion.evaluateRemapped(1.0, slowMo);
    expect(res.value).toBeCloseTo(5.0, 5);
    expect(res.velocity).toBeCloseTo(5.0, 5);
  });

  it('Resampling, error-bounded key reduction, Euler unwrap, discontinuity tagging & SVG work cleanly', () => {
    const curve = new AnimCurve({
      id: 'impact_rot',
      keyframes: [
        makeKeyframe(0.0, 0.0, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
        makeKeyframe(0.2, 0.4, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
        makeKeyframe(0.3, 1.5, { inTangentMode: 'free', outTangentMode: 'free', inSlope: 18, outSlope: -14, broken: true, artisticBreak: true, tag: 'sword_clash' }),
        makeKeyframe(0.6, 0.2, { inTangentMode: 'clamped', outTangentMode: 'clamped' }),
      ],
    });

    const dense = resampleCurve(curve, 0, 0.6, 60);
    expect(dense.keyframes.length).toBeGreaterThan(30);
    const reduced = reduceCurveKeys(dense, 0.02);
    expect(reduced.keyframes.length).toBeLessThan(dense.keyframes.length);

    const issues = detectDiscontinuities(curve, { fps: 60 });
    const clashIssues = issues.filter((i) => i.intentional);
    expect(clashIssues.length).toBeGreaterThan(0);

    const unwrapped = unwrapEulerAngles([3.0, -3.1, -2.9]);
    expect(unwrapped[1]! - unwrapped[0]!).toBeCloseTo(0.183185, 3);

    const svg = renderCurveDiagnosticSvg(curve, { showAcceleration: true });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('Curve: impact_rot');
  });
});
