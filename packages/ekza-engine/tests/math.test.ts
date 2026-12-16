import { describe, expect, it } from 'vitest';
import { computePositionKinematics, computeQuaternionKinematics, computeScalarKinematics } from '../src/math/kinematics.js';
import { identityTransform, mat4Compose, mat4Decompose, transformPoint, xfInvert, xfMultiply } from '../src/math/mat4.js';
import {
  quatAngle,
  quatClampConeTwist,
  quatEnsureHemisphere,
  quatFromAxisAngle,
  quatFromEuler,
  quatMultiply,
  quatNormalize,
  quatRotateVec3,
  quatSlerp,
  quatSquad,
  quatSquadTangent,
  quatSwingTwist,
  quatToEuler,
} from '../src/math/quat.js';
import { SplinePath3D, hermite1D, hermite1DDerivative } from '../src/math/spline.js';
import { vec3Cross, vec3Dist, vec3Dot, vec3Len, vec3Normalize, vec3ProjectOnPlane } from '../src/math/vec3.js';

describe('Phase 22 — Math Core', () => {
  it('Vec3 basis, normalization, projection, NaN protection', () => {
    const n = vec3Normalize([3, 4, 0]);
    expect(vec3Len(n)).toBeCloseTo(1, 10);
    expect(vec3Dot(n, [0, 0, 1])).toBeCloseTo(0, 10);
    expect(vec3Cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
    expect(vec3ProjectOnPlane([2, 5, -3], [0, 1, 0])).toEqual([2, 0, -3]);
    expect(vec3Normalize([NaN, 0, 0], [0, 0, 0], [0, 1, 0])).toEqual([0, 1, 0]);
  });

  it('Quat shortest-path SLERP & hemisphere continuity across antipodal flips', () => {
    const q0 = quatFromAxisAngle([0, 1, 0], 0.2);
    const q1Pos = quatFromAxisAngle([0, 1, 0], 0.6);
    const q1Neg: [number, number, number, number] = [-q1Pos[0], -q1Pos[1], -q1Pos[2], -q1Pos[3]];

    const midA = quatSlerp(q0, q1Pos, 0.5);
    const midB = quatSlerp(q0, q1Neg, 0.5);
    expect(quatAngle(midA, midB)).toBeLessThan(1e-7);

    const aligned = quatEnsureHemisphere(q0, q1Neg);
    expect(quatDotPositive(q0, aligned)).toBeGreaterThan(0);

    function quatDotPositive(a: readonly number[], b: readonly number[]) {
      return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    }
  });

  it('SQUAD C1 spherical interpolation passes cleanly through key orientations', () => {
    const q0 = quatFromAxisAngle([0, 1, 0], 0.0);
    const q1 = quatFromAxisAngle([0, 1, 0], 0.8);
    const q2 = quatFromAxisAngle([1, 1, 0], 1.5);
    const q3 = quatFromAxisAngle([0, 1, 0], 2.1);

    const s1 = quatSquadTangent(q0, q1, q2);
    const s2 = quatSquadTangent(q1, q2, q3);
    const at0 = quatSquad(q1, q2, s1, s2, 0);
    const at1 = quatSquad(q1, q2, s1, s2, 1);
    const mid = quatSquad(q1, q2, s1, s2, 0.5);
    expect(quatAngle(at0, q1)).toBeLessThan(1e-6);
    expect(quatAngle(at1, q2)).toBeLessThan(1e-6);
    expect(quatAngle(mid, q1)).toBeLessThan(quatAngle(q1, q2));
  });

  it('Swing-Twist decomposition reconstructs exact quaternion and clamps cone/twist limits', () => {
    const swingAxis: [number, number, number] = [0, 0, 1];
    const twistAxis: [number, number, number] = [0, 1, 0];
    const q = quatMultiply(quatFromAxisAngle(swingAxis, 0.9), quatFromAxisAngle(twistAxis, 1.2));
    const { swing, twist, twistAngle } = quatSwingTwist(q, twistAxis);
    const rebuilt = quatMultiply(swing, twist);
    expect(quatAngle(rebuilt, quatNormalize(q))).toBeLessThan(1e-6);
    expect(twistAngle).toBeCloseTo(1.2, 5);

    const clamped = quatClampConeTwist(q, twistAxis, 0.4, -0.5, 0.5);
    const dec = quatSwingTwist(clamped, twistAxis);
    expect(Math.abs(dec.twistAngle)).toBeLessThanOrEqual(0.5 + 1e-5);
    expect(quatAngle(dec.swing, [0, 0, 0, 1])).toBeLessThanOrEqual(0.4 + 1e-5);
  });

  it('Euler ZYX round-trip and Mat4 compose/decompose invertibility', () => {
    const q = quatFromEuler(0.3, -0.7, 0.5, 'ZYX');
    const e = quatToEuler(q, 'ZYX');
    const q2 = quatFromEuler(e[0], e[1], e[2], 'ZYX');
    expect(quatAngle(q, q2)).toBeLessThan(1e-6);

    const xf = { ...identityTransform(), t: [1.5, -0.4, 2.2] as [number, number, number], q, s: [1.2, 0.9, 1.1] as [number, number, number] };
    const m = mat4Compose(xf);
    const dec = mat4Decompose(m);
    expect(vec3Dist(dec.t, xf.t)).toBeLessThan(1e-6);
    expect(quatAngle(dec.q, xf.q)).toBeLessThan(1e-6);
    expect(vec3Dist(dec.s, xf.s)).toBeLessThan(1e-6);

    const prod = xfMultiply(xf, xfInvert(xf));
    expect(vec3Dist(prod.t, [0, 0, 0])).toBeLessThan(1e-6);
    expect(quatAngle(prod.q, [0, 0, 0, 1])).toBeLessThan(1e-6);
    expect(vec3Dist(transformPoint(xf, [0, 0, 0]), xf.t)).toBeLessThan(1e-6);
    expect(vec3Len(quatRotateVec3(q, [1, 0, 0]))).toBeCloseTo(1, 6);
  });

  it('Arc-length parameterized 3D spline produces uniform spacing', () => {
    const path = new SplinePath3D([
      [0, 0, 0],
      [0.2, 0.5, 0],
      [2.5, 1.0, 1.0],
      [3.0, 0.0, 2.0],
    ]);
    const steps = 10;
    const segLens: number[] = [];
    let prev = path.evalByArcLength(0);
    for (let i = 1; i <= steps; i++) {
      const cur = path.evalByArcLength(i / steps);
      segLens.push(vec3Dist(prev, cur));
      prev = cur;
    }
    const mean = segLens.reduce((a, b) => a + b, 0) / segLens.length;
    for (const l of segLens) expect(Math.abs(l - mean)).toBeLessThan(0.03);
    expect(hermite1D(0, 1, 2, 1, 0.5, 1)).toBeCloseTo(1, 6);
    expect(hermite1DDerivative(0, 0, 1, 0, 0.5, 1)).toBeCloseTo(1.5, 6);
  });

  it('Kinematics derivatives stay finite even with NaN sanitization', () => {
    const sk = computeScalarKinematics([0, 1, NaN, 3, 4], 1 / 30);
    expect(Array.from(sk.jerk).every(Number.isFinite)).toBe(true);
    const pk = computePositionKinematics(
      [
        [0, 0, 0],
        [0.1, 0, 0],
        [0.3, 0, 0],
        [0.6, 0, 0],
      ],
      1 / 30,
    );
    expect(pk.speed[1]).toBeCloseTo(3, 5);
    const qk = computeQuaternionKinematics(
      [quatFromAxisAngle([0, 1, 0], 0), quatFromAxisAngle([0, 1, 0], 0.3), quatFromAxisAngle([0, 1, 0], 0.6)],
      1 / 30,
    );
    expect(qk.speed[1]).toBeCloseTo(9, 4);
  });
});
