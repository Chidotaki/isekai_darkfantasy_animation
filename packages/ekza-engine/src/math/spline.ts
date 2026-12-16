import { type ReadonlyVec3, type Vec3, vec3Dist } from './vec3.js';

/** 1D Cubic Hermite spline evaluated on u in [0, 1] over interval dt. */
export function hermite1D(p0: number, m0: number, p1: number, m1: number, u: number, dt = 1): number {
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * p0 + h10 * (dt * m0) + h01 * p1 + h11 * (dt * m1);
}

/** 1st derivative (dp/dt) of 1D Cubic Hermite spline at normalized u in [0, 1]. */
export function hermite1DDerivative(p0: number, m0: number, p1: number, m1: number, u: number, dt = 1): number {
  if (Math.abs(dt) < 1e-12) return 0;
  const u2 = u * u;
  const dh00 = 6 * u2 - 6 * u;
  const dh10 = 3 * u2 - 4 * u + 1;
  const dh01 = -6 * u2 + 6 * u;
  const dh11 = 3 * u2 - 2 * u;
  return (dh00 * p0 + dh10 * (dt * m0) + dh01 * p1 + dh11 * (dt * m1)) / dt;
}

/** 2nd derivative (d2p/dt2) of 1D Cubic Hermite spline at normalized u in [0, 1]. */
export function hermite1DSecondDerivative(p0: number, m0: number, p1: number, m1: number, u: number, dt = 1): number {
  if (Math.abs(dt) < 1e-9) return 0;
  const d2h00 = 12 * u - 6;
  const d2h10 = 6 * u - 4;
  const d2h01 = -12 * u + 6;
  const d2h11 = 6 * u - 2;
  return (d2h00 * p0 + d2h10 * (dt * m0) + d2h01 * p1 + d2h11 * (dt * m1)) / (dt * dt);
}

/** 1D Cubic Bezier evaluation at parameter u in [0, 1]. */
export function bezier1D(p0: number, c1: number, c2: number, p1: number, u: number): number {
  const inv = 1 - u;
  const inv2 = inv * inv;
  const u2 = u * u;
  return inv2 * inv * p0 + 3 * inv2 * u * c1 + 3 * inv * u2 * c2 + u2 * u * p1;
}

/** 3D Centripetal Catmull-Rom spline segment P(t) between p1 and p2 given p0..p3 and u in [0, 1]. */
export function catmullRom3D(
  p0: ReadonlyVec3,
  p1: ReadonlyVec3,
  p2: ReadonlyVec3,
  p3: ReadonlyVec3,
  u: number,
  alpha = 0.5,
  out: Vec3 = [0, 0, 0],
): Vec3 {
  const safeDist = (a: ReadonlyVec3, b: ReadonlyVec3): number => Math.max(1e-6, Math.pow(vec3Dist(a, b), alpha));
  const t0 = 0;
  const t1 = t0 + safeDist(p0, p1);
  const t2 = t1 + safeDist(p1, p2);
  const t3 = t2 + safeDist(p2, p3);
  const t = t1 + u * (t2 - t1);

  const mix = (a: ReadonlyVec3, b: ReadonlyVec3, ta: number, tb: number): Vec3 => {
    const denom = tb - ta;
    if (Math.abs(denom) < 1e-12) return [a[0], a[1], a[2]];
    const w1 = (tb - t) / denom;
    const w2 = (t - ta) / denom;
    return [w1 * a[0] + w2 * b[0], w1 * a[1] + w2 * b[1], w1 * a[2] + w2 * b[2]];
  };

  const A1 = mix(p0, p1, t0, t1);
  const A2 = mix(p1, p2, t1, t2);
  const A3 = mix(p2, p3, t2, t3);
  const B1 = mix(A1, A2, t0, t2);
  const B2 = mix(A2, A3, t1, t3);
  const C = mix(B1, B2, t1, t2);
  out[0] = C[0]; out[1] = C[1]; out[2] = C[2];
  return out;
}

/** Arc-length lookup table for uniform-speed or speed-ramped 3D Catmull-Rom trajectories. */
export class SplinePath3D {
  private readonly pts: ReadonlyVec3[];
  private readonly arcLengths: number[] = [];
  private readonly uSamples: number[] = [];
  public readonly totalLength: number;

  constructor(points: readonly ReadonlyVec3[], samplesPerSeg = 24) {
    if (points.length === 0) throw new Error('SplinePath3D requires at least 1 point');
    this.pts = points.map((p) => [p[0], p[1], p[2]]);
    if (points.length === 1) {
      this.uSamples.push(0);
      this.arcLengths.push(0);
      this.totalLength = 0;
      return;
    }
    const segCount = points.length - 1;
    const totalSamples = segCount * samplesPerSeg;
    let accum = 0;
    let prev = this.evalRaw(0);
    this.uSamples.push(0);
    this.arcLengths.push(0);
    for (let i = 1; i <= totalSamples; i++) {
      const u = i / totalSamples;
      const cur = this.evalRaw(u);
      accum += vec3Dist(prev, cur);
      this.uSamples.push(u);
      this.arcLengths.push(accum);
      prev = cur;
    }
    this.totalLength = accum;
  }

  public evalRaw(uNorm: number): Vec3 {
    const n = this.pts.length;
    if (n === 1) return [this.pts[0]![0], this.pts[0]![1], this.pts[0]![2]];
    const u = Math.max(0, Math.min(1, uNorm));
    const segCount = n - 1;
    const scaled = u * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const localU = scaled - idx;
    const p1 = this.pts[idx]!;
    const p2 = this.pts[idx + 1]!;
    const p0: ReadonlyVec3 = idx > 0 ? this.pts[idx - 1]! : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1], 2 * p1[2] - p2[2]];
    const p3: ReadonlyVec3 =
      idx + 2 < n ? this.pts[idx + 2]! : [2 * p2[0] - p1[0], 2 * p2[1] - p1[1], 2 * p2[2] - p1[2]];
    return catmullRom3D(p0, p1, p2, p3, localU);
  }

  /** Maps normalized arc-length fraction s in [0, 1] -> raw spline parameter u in [0, 1]. */
  public arcLengthFractionToParam(sFrac: number): number {
    if (this.totalLength <= 1e-12 || this.arcLengths.length <= 1) return Math.max(0, Math.min(1, sFrac));
    const targetLen = Math.max(0, Math.min(1, sFrac)) * this.totalLength;
    let lo = 0;
    let hi = this.arcLengths.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if ((this.arcLengths[mid] ?? 0) <= targetLen) lo = mid;
      else hi = mid;
    }
    const l0 = this.arcLengths[lo]!;
    const l1 = this.arcLengths[hi]!;
    const alpha = l1 > l0 + 1e-12 ? (targetLen - l0) / (l1 - l0) : 0;
    return this.uSamples[lo]! * (1 - alpha) + this.uSamples[hi]! * alpha;
  }

  public evalByArcLength(sFrac: number): Vec3 {
    return this.evalRaw(this.arcLengthFractionToParam(sFrac));
  }
}
