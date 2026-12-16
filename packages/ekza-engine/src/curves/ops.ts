import { AnimCurve, type CurveKeyframe, makeKeyframe } from './curve.js';

export interface DiscontinuityIssue {
  readonly curveId: string;
  readonly frame: number;
  readonly time: number;
  readonly order: 'C0' | 'C1' | 'C2';
  readonly magnitude: number;
  readonly intentional: boolean;
  readonly tag?: string;
}

/** Resamples any AnimCurve uniformly over [startTime, endTime] at `fps` frames per second. */
export function resampleCurve(curve: AnimCurve, startTime: number, endTime: number, fps: number): AnimCurve {
  const dt = 1 / Math.max(1, fps);
  const count = Math.max(1, Math.round((endTime - startTime) * fps));
  const keys: CurveKeyframe[] = [];
  for (let i = 0; i <= count; i++) {
    const t = Math.min(endTime, startTime + i * dt);
    const d = curve.evaluateWithDerivatives(t);
    keys.push(
      makeKeyframe(t, d.value, {
        inTangentMode: 'free',
        outTangentMode: 'free',
        inSlope: d.velocity,
        outSlope: d.velocity,
      }),
    );
  }
  return new AnimCurve({
    id: `${curve.id}_resampled`,
    preInfinity: curve.preInfinity,
    postInfinity: curve.postInfinity,
    keyframes: keys,
  });
}

/**
 * Ramer-Douglas-Peucker style shape-preserving curve key reducer that NEVER deletes keys marked `artisticBreak`.
 */
export function reduceCurveKeys(curve: AnimCurve, tolerance: number): AnimCurve {
  const keys = curve.keyframes;
  if (keys.length <= 2) return curve.clone();

  const keep = new Uint8Array(keys.length);
  keep[0] = 1;
  keep[keys.length - 1] = 1;
  for (let i = 0; i < keys.length; i++) {
    if (keys[i]!.artisticBreak || keys[i]!.broken) keep[i] = 1;
  }

  const recurse = (startIdx: number, endIdx: number): void => {
    if (endIdx <= startIdx + 1) return;
    const kStart = keys[startIdx]!;
    const kEnd = keys[endIdx]!;
    const testCurve = new AnimCurve({
      id: 'tmp',
      keyframes: [{ ...kStart }, { ...kEnd }],
    });
    let maxErr = -1;
    let worstIdx = -1;
    for (let i = startIdx + 1; i < endIdx; i++) {
      const k = keys[i]!;
      const err = Math.abs(testCurve.evaluate(k.time) - k.value);
      if (err > maxErr) {
        maxErr = err;
        worstIdx = i;
      }
    }
    if (worstIdx !== -1 && maxErr > tolerance) {
      keep[worstIdx] = 1;
      recurse(startIdx, worstIdx);
      recurse(worstIdx, endIdx);
    }
  };

  // Subdivide respecting locked artisticBreak keys so they remain exact boundaries
  let segStart = 0;
  for (let i = 1; i < keys.length; i++) {
    if (keep[i]) {
      recurse(segStart, i);
      segStart = i;
    }
  }

  const reduced: CurveKeyframe[] = [];
  for (let i = 0; i < keys.length; i++) {
    if (keep[i]) reduced.push({ ...keys[i]! });
  }
  return new AnimCurve({
    id: curve.id,
    preInfinity: curve.preInfinity,
    postInfinity: curve.postInfinity,
    defaultBasis: curve.defaultBasis,
    keyframes: reduced,
  });
}

/** Unwraps radian Euler channel arrays across `+-pi` branch cuts while preserving cumulative twist. */
export function unwrapEulerAngles(anglesRad: ArrayLike<number>): Float64Array {
  const n = anglesRad.length;
  const out = new Float64Array(n);
  if (n === 0) return out;
  out[0] = Number.isFinite(anglesRad[0]!) ? anglesRad[0]! : 0;
  for (let i = 1; i < n; i++) {
    const raw = Number.isFinite(anglesRad[i]!) ? anglesRad[i]! : out[i - 1]!;
    let delta = raw - out[i - 1]!;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    out[i] = out[i - 1]! + delta;
  }
  return out;
}

/**
 * Separates C0 (value jump), C1 (velocity kink), and C2 (acceleration spike) discontinuities,
 * honoring explicit `artisticBreak` keyframes as intentional impact moments.
 */
export function detectDiscontinuities(
  curve: AnimCurve,
  opts: {
    fps?: number;
    c0Threshold?: number;
    c1SlopeThreshold?: number;
    c2AccelStepThreshold?: number;
  } = {},
): DiscontinuityIssue[] {
  const fps = opts.fps ?? 60;
  const dt = 1 / fps;
  const c0Thresh = opts.c0Threshold ?? 0.15;
  const c1Thresh = opts.c1SlopeThreshold ?? 8.0;
  const c2Thresh = opts.c2AccelStepThreshold ?? 250.0;
  const issues: DiscontinuityIssue[] = [];
  if (curve.keyframes.length < 2) return issues;

  const isTaggedIntentional = (t: number): CurveKeyframe | undefined =>
    curve.keyframes.find((k) => k.artisticBreak && Math.abs(k.time - t) <= dt * 1.5);

  const start = curve.keyframes[0]!.time;
  const end = curve.keyframes[curve.keyframes.length - 1]!.time;
  const frameCount = Math.max(2, Math.round((end - start) / dt));

  const eps = 1e-4;
  for (const k of curve.keyframes) {
    const frame = Math.round((k.time - start) / dt);
    if (k.outTangentMode === 'step') {
      issues.push({
        curveId: curve.id,
        frame,
        time: k.time,
        order: 'C0',
        magnitude: Math.abs(k.value),
        intentional: Boolean(k.artisticBreak),
        tag: k.tag,
      });
    }
    const leftSlope = curve.evaluateWithDerivatives(Math.max(start, k.time - eps)).velocity;
    const rightSlope = curve.evaluateWithDerivatives(Math.min(end, k.time + eps)).velocity;
    if (k.time > start + eps && k.time < end - eps && Math.abs(rightSlope - leftSlope) > c1Thresh) {
      issues.push({
        curveId: curve.id,
        frame,
        time: k.time,
        order: 'C1',
        magnitude: Math.abs(rightSlope - leftSlope),
        intentional: Boolean(k.artisticBreak),
        tag: k.tag,
      });
    }
  }

  let prevVal = curve.evaluate(start);
  let prevVel = 0;
  let prevAcc = 0;
  for (let i = 1; i <= frameCount; i++) {
    const t = start + i * dt;
    const curVal = curve.evaluate(t);
    const dVal = Math.abs(curVal - prevVal);
    const vel = (curVal - prevVal) / dt;
    const acc = i >= 2 ? (vel - prevVel) / dt : 0;
    const jerk = i >= 3 ? Math.abs(acc - prevAcc) / dt : 0;
    const intentionalKey = isTaggedIntentional(t);

    if (dVal > c0Thresh) {
      issues.push({
        curveId: curve.id,
        frame: i,
        time: t,
        order: 'C0',
        magnitude: dVal,
        intentional: Boolean(intentionalKey),
        tag: intentionalKey?.tag,
      });
    } else if (i >= 3 && Math.abs(acc - prevAcc) > c2Thresh && jerk > 0) {
      issues.push({
        curveId: curve.id,
        frame: i,
        time: t,
        order: 'C2',
        magnitude: Math.abs(acc - prevAcc),
        intentional: Boolean(intentionalKey),
        tag: intentionalKey?.tag,
      });
    }

    prevVal = curVal;
    prevVel = vel;
    prevAcc = acc;
  }

  return issues;
}
