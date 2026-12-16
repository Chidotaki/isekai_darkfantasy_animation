import { hermite1D, hermite1DDerivative, hermite1DSecondDerivative } from '../math/spline.js';

export type TangentMode = 'auto' | 'clamped' | 'flat' | 'linear' | 'free' | 'weighted' | 'step';
export type ExtrapolationMode = 'constant' | 'linear' | 'cycle' | 'cycleOffset' | 'oscillate';
export type InterpBasis = 'hermite' | 'bezier' | 'catmullRom' | 'linear' | 'step';

export interface CurveKeyframe {
  time: number;
  value: number;
  inTangentMode: TangentMode;
  outTangentMode: TangentMode;
  inSlope: number;
  outSlope: number;
  inWeight: number;
  outWeight: number;
  broken: boolean;
  basis?: InterpBasis;
  artisticBreak?: boolean;
  tag?: string;
}

export interface AnimCurveSpec {
  id: string;
  preInfinity?: ExtrapolationMode;
  postInfinity?: ExtrapolationMode;
  defaultBasis?: InterpBasis;
  keyframes: CurveKeyframe[];
}

export function makeKeyframe(
  time: number,
  value: number,
  opts: Partial<Omit<CurveKeyframe, 'time' | 'value'>> = {},
): CurveKeyframe {
  const mode = opts.outTangentMode ?? opts.inTangentMode ?? 'clamped';
  return {
    time: Number.isFinite(time) ? time : 0,
    value: Number.isFinite(value) ? value : 0,
    inTangentMode: opts.inTangentMode ?? mode,
    outTangentMode: opts.outTangentMode ?? mode,
    inSlope: opts.inSlope ?? 0,
    outSlope: opts.outSlope ?? 0,
    inWeight: opts.inWeight ?? 1 / 3,
    outWeight: opts.outWeight ?? 1 / 3,
    broken: opts.broken ?? false,
    basis: opts.basis,
    artisticBreak: opts.artisticBreak,
    tag: opts.tag,
  };
}

/**
 * Resolves automatic & Fritsch-Carlson monotonic clamped slopes in-place on sorted keyframes.
 * Preserves free, broken, flat, linear, and weighted handles cleanly without overshoot.
 */
export function resolveCurveTangents(keys: CurveKeyframe[]): void {
  const n = keys.length;
  if (n === 0) return;
  if (n === 1) {
    const k = keys[0]!;
    if (k.inTangentMode === 'auto' || k.inTangentMode === 'clamped' || k.inTangentMode === 'flat') k.inSlope = 0;
    if (k.outTangentMode === 'auto' || k.outTangentMode === 'clamped' || k.outTangentMode === 'flat') k.outSlope = 0;
    return;
  }

  const secant: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dt = keys[i + 1]!.time - keys[i]!.time;
    secant.push(dt > 1e-9 ? (keys[i + 1]!.value - keys[i]!.value) / dt : 0);
  }

  for (let i = 0; i < n; i++) {
    const k = keys[i]!;
    const prevSec = i > 0 ? secant[i - 1]! : secant[0]!;
    const nextSec = i < n - 1 ? secant[i]! : secant[n - 2]!;

    // Compute unified auto slope
    let autoSlope = 0;
    if (i === 0) autoSlope = nextSec;
    else if (i === n - 1) autoSlope = prevSec;
    else {
      const dtSum = keys[i + 1]!.time - keys[i - 1]!.time;
      autoSlope = dtSum > 1e-9 ? (keys[i + 1]!.value - keys[i - 1]!.value) / dtSum : 0;
    }

    // Fritsch-Carlson monotonic clamp prevents overshoot at extrema / flat transitions
    let clampedSlope = 0;
    if (i > 0 && i < n - 1) {
      if (prevSec === 0 || nextSec === 0 || prevSec * nextSec <= 0) {
        clampedSlope = 0;
      } else {
        const dt0 = keys[i]!.time - keys[i - 1]!.time;
        const dt1 = keys[i + 1]!.time - keys[i]!.time;
        const w1 = 2 * dt1 + dt0;
        const w2 = dt1 + 2 * dt0;
        clampedSlope = (w1 + w2) / (w1 / prevSec + w2 / nextSec);
      }
    } else if (i === 0) {
      clampedSlope = nextSec;
    } else {
      clampedSlope = prevSec;
    }

    const resolveSide = (mode: TangentMode, side: 'in' | 'out', explicit: number): number => {
      switch (mode) {
        case 'flat':
        case 'step':
          return 0;
        case 'linear':
          return side === 'in' ? prevSec : nextSec;
        case 'auto':
          return autoSlope;
        case 'clamped':
          return clampedSlope;
        case 'free':
        case 'weighted':
          return Number.isFinite(explicit) ? explicit : 0;
      }
    };

    k.inSlope = resolveSide(k.inTangentMode, 'in', k.inSlope);
    k.outSlope = resolveSide(k.outTangentMode, 'out', k.outSlope);
    if (!k.broken && k.inTangentMode === 'clamped' && k.outTangentMode === 'clamped') {
      k.inSlope = clampedSlope;
      k.outSlope = clampedSlope;
    }
  }

  // Second pass: Fritsch-Carlson overshoot clamp on every monotonic clamped segment
  for (let i = 0; i < n - 1; i++) {
    const k0 = keys[i]!;
    const k1 = keys[i + 1]!;
    const d = secant[i]!;
    if (d === 0) {
      if (k0.outTangentMode === 'clamped') k0.outSlope = 0;
      if (k1.inTangentMode === 'clamped') k1.inSlope = 0;
      continue;
    }
    if (k0.outTangentMode === 'clamped' || k1.inTangentMode === 'clamped') {
      const a = k0.outSlope / d;
      const b = k1.inSlope / d;
      const magSq = a * a + b * b;
      if (magSq > 9) {
        const tau = 3 / Math.sqrt(magSq);
        if (k0.outTangentMode === 'clamped') k0.outSlope = tau * a * d;
        if (k1.inTangentMode === 'clamped') k1.inSlope = tau * b * d;
      }
    }
  }
}

export class AnimCurve {
  public readonly id: string;
  public preInfinity: ExtrapolationMode;
  public postInfinity: ExtrapolationMode;
  public defaultBasis: InterpBasis;
  public keyframes: CurveKeyframe[];

  constructor(spec: AnimCurveSpec) {
    this.id = spec.id;
    this.preInfinity = spec.preInfinity ?? 'constant';
    this.postInfinity = spec.postInfinity ?? 'constant';
    this.defaultBasis = spec.defaultBasis ?? 'hermite';
    this.keyframes = spec.keyframes
      .map((k) => ({ ...k }))
      .sort((a, b) => a.time - b.time);
    resolveCurveTangents(this.keyframes);
  }

  public addKeyframe(k: CurveKeyframe): void {
    const idx = this.keyframes.findIndex((x) => Math.abs(x.time - k.time) < 1e-6);
    if (idx >= 0) this.keyframes[idx] = { ...k };
    else {
      this.keyframes.push({ ...k });
      this.keyframes.sort((a, b) => a.time - b.time);
    }
    resolveCurveTangents(this.keyframes);
  }

  public clone(newId = this.id): AnimCurve {
    return new AnimCurve({
      id: newId,
      preInfinity: this.preInfinity,
      postInfinity: this.postInfinity,
      defaultBasis: this.defaultBasis,
      keyframes: this.keyframes.map((k) => ({ ...k })),
    });
  }

  private mapExtrapolation(time: number): { localTime: number; valueOffset: number; slopeSign: number } {
    const keys = this.keyframes;
    const first = keys[0]!;
    const last = keys[keys.length - 1]!;
    const span = last.time - first.time;

    if (time < first.time) {
      const mode = this.preInfinity;
      if (mode === 'constant' || span < 1e-9) return { localTime: first.time, valueOffset: 0, slopeSign: 0 };
      if (mode === 'linear') return { localTime: time, valueOffset: 0, slopeSign: 1 };
      const delta = first.time - time;
      const cycles = Math.floor(delta / span) + 1;
      if (mode === 'cycle') {
        const rem = delta % span;
        return { localTime: rem === 0 ? first.time : last.time - rem, valueOffset: 0, slopeSign: 1 };
      }
      if (mode === 'cycleOffset') {
        const rem = delta % span;
        const valSpan = last.value - first.value;
        const stepCount = rem === 0 ? Math.round(delta / span) : cycles;
        return {
          localTime: rem === 0 ? first.time : last.time - rem,
          valueOffset: -stepCount * valSpan,
          slopeSign: 1,
        };
      }
      // oscillate
      const k = Math.floor(delta / span);
      const rem = delta - k * span;
      if (k % 2 === 0) return { localTime: first.time + rem, valueOffset: 0, slopeSign: -1 };
      return { localTime: last.time - rem, valueOffset: 0, slopeSign: 1 };
    }

    if (time > last.time) {
      const mode = this.postInfinity;
      if (mode === 'constant' || span < 1e-9) return { localTime: last.time, valueOffset: 0, slopeSign: 0 };
      if (mode === 'linear') return { localTime: time, valueOffset: 0, slopeSign: 1 };
      const delta = time - first.time;
      const k = Math.floor(delta / span);
      const rem = delta - k * span;
      if (mode === 'cycle') return { localTime: first.time + rem, valueOffset: 0, slopeSign: 1 };
      if (mode === 'cycleOffset') {
        const valSpan = last.value - first.value;
        return { localTime: first.time + rem, valueOffset: k * valSpan, slopeSign: 1 };
      }
      // oscillate
      if (k % 2 === 0) return { localTime: first.time + rem, valueOffset: 0, slopeSign: 1 };
      return { localTime: last.time - rem, valueOffset: 0, slopeSign: -1 };
    }

    return { localTime: time, valueOffset: 0, slopeSign: 1 };
  }

  public evaluate(time: number): number {
    return this.evaluateWithDerivatives(time).value;
  }

  public evaluateWithDerivatives(time: number): { value: number; velocity: number; acceleration: number } {
    if (!Number.isFinite(time) || this.keyframes.length === 0) {
      return { value: 0, velocity: 0, acceleration: 0 };
    }
    if (this.keyframes.length === 1) {
      return { value: this.keyframes[0]!.value, velocity: 0, acceleration: 0 };
    }

    const keys = this.keyframes;
    const first = keys[0]!;
    const last = keys[keys.length - 1]!;
    const { localTime, valueOffset, slopeSign } = this.mapExtrapolation(time);

    if (localTime < first.time && this.preInfinity === 'linear') {
      const dt = localTime - first.time;
      return {
        value: first.value + first.inSlope * dt,
        velocity: first.inSlope,
        acceleration: 0,
      };
    }
    if (localTime > last.time && this.postInfinity === 'linear') {
      const dt = localTime - last.time;
      return {
        value: last.value + last.outSlope * dt,
        velocity: last.outSlope,
        acceleration: 0,
      };
    }
    if (slopeSign === 0) {
      const edge = localTime <= first.time ? first : last;
      return { value: edge.value, velocity: 0, acceleration: 0 };
    }

    // Binary search segment [idx, idx+1]
    let lo = 0;
    let hi = keys.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (keys[mid]!.time <= localTime) lo = mid;
      else hi = mid;
    }
    const k0 = keys[lo]!;
    const k1 = keys[lo + 1]!;
    const dt = k1.time - k0.time;
    if (dt <= 1e-12) return { value: k0.value + valueOffset, velocity: 0, acceleration: 0 };

    const u = Math.max(0, Math.min(1, (localTime - k0.time) / dt));
    const basis = k0.basis ?? this.defaultBasis;

    if (basis === 'step' || k0.outTangentMode === 'step') {
      const v = u >= 1 - 1e-9 ? k1.value : k0.value;
      return { value: v + valueOffset, velocity: 0, acceleration: 0 };
    }
    if (basis === 'linear' || (k0.outTangentMode === 'linear' && k1.inTangentMode === 'linear')) {
      const slope = (k1.value - k0.value) / dt;
      return {
        value: k0.value + (k1.value - k0.value) * u + valueOffset,
        velocity: slope * slopeSign,
        acceleration: 0,
      };
    }
    if (basis === 'bezier') {
      // Generalized weighted cubic Bezier in time & value evaluated cleanly via Newton solve on X(s) = localTime
      const w0 = Math.max(0.01, Math.min(0.99, k0.outWeight));
      const w1 = Math.max(0.01, Math.min(0.99, k1.inWeight));
      const tx0 = k0.time, tx1 = k0.time + w0 * dt, tx2 = k1.time - w1 * dt, tx3 = k1.time;
      const py0 = k0.value, py1 = k0.value + k0.outSlope * w0 * dt, py2 = k1.value - k1.inSlope * w1 * dt, py3 = k1.value;
      let s = u;
      for (let iter = 0; iter < 5; iter++) {
        const inv = 1 - s;
        const x = inv * inv * inv * tx0 + 3 * inv * inv * s * tx1 + 3 * inv * s * s * tx2 + s * s * s * tx3;
        const dx = 3 * inv * inv * (tx1 - tx0) + 6 * inv * s * (tx2 - tx1) + 3 * s * s * (tx3 - tx2);
        if (Math.abs(dx) < 1e-9) break;
        s = Math.max(0, Math.min(1, s - (x - localTime) / dx));
      }
      const inv = 1 - s;
      const val = inv * inv * inv * py0 + 3 * inv * inv * s * py1 + 3 * inv * s * s * py2 + s * s * s * py3;
      const dy = 3 * inv * inv * (py1 - py0) + 6 * inv * s * (py2 - py1) + 3 * s * s * (py3 - py2);
      const dx = Math.max(1e-9, 3 * inv * inv * (tx1 - tx0) + 6 * inv * s * (tx2 - tx1) + 3 * s * s * (tx3 - tx2));
      const d2y = 6 * inv * (py2 - 2 * py1 + py0) + 6 * s * (py3 - 2 * py2 + py1);
      const d2x = 6 * inv * (tx2 - 2 * tx1 + tx0) + 6 * s * (tx3 - 2 * tx2 + tx1);
      const vel = dy / dx;
      const acc = (d2y * dx - dy * d2x) / (dx * dx * dx);
      return { value: val + valueOffset, velocity: vel * slopeSign, acceleration: acc };
    }

    // Hermite / Catmull-Rom (Catmull-Rom uses resolved auto slopes)
    const value = hermite1D(k0.value, k0.outSlope, k1.value, k1.inSlope, u, dt);
    const velocity = hermite1DDerivative(k0.value, k0.outSlope, k1.value, k1.inSlope, u, dt);
    const acceleration = hermite1DSecondDerivative(k0.value, k0.outSlope, k1.value, k1.inSlope, u, dt);
    return { value: value + valueOffset, velocity: velocity * slopeSign, acceleration };
  }

  /** Evaluates with a monotonic or speed-ramped time-warp curve: output = curve(warp(time)). */
  public evaluateRemapped(time: number, timeWarpCurve: AnimCurve): { value: number; velocity: number } {
    const warp = timeWarpCurve.evaluateWithDerivatives(time);
    const base = this.evaluateWithDerivatives(warp.value);
    return { value: base.value, velocity: base.velocity * warp.velocity };
  }
}
