// Pure derivative & discontinuity overlay sampler for @ekza-studio/curve-editor.

export interface CurveDerivativeSample {
  readonly time: number;
  readonly value: number;
  readonly velocity: number;
  readonly acceleration: number;
  readonly discontinuity: 'C0' | 'C1' | 'C2' | null;
}

export function sampleCurveDerivatives(
  evaluate: (t: number) => number,
  startTime: number,
  endTime: number,
  sampleCount = 64,
  thresholds: { c0Delta?: number; c1SlopeJump?: number; c2AccelJump?: number } = {},
): CurveDerivativeSample[] {
  const n = Math.max(4, sampleCount);
  const dt = (endTime - startTime) / n;
  const safeDt = Math.max(1e-5, dt);
  const rawVals: number[] = [];
  for (let i = 0; i <= n; i++) rawVals.push(evaluate(startTime + i * dt));

  const c0T = thresholds.c0Delta ?? 0.5;
  const c1T = thresholds.c1SlopeJump ?? 15.0;
  const c2T = thresholds.c2AccelJump ?? 350.0;

  const out: CurveDerivativeSample[] = [];
  let prevVel = 0;
  let prevAcc = 0;

  for (let i = 0; i <= n; i++) {
    const t = startTime + i * dt;
    const v = rawVals[i]!;
    const vel = i === 0 ? (rawVals[1]! - rawVals[0]!) / safeDt : (v - rawVals[i - 1]!) / safeDt;
    const acc = i <= 1 ? 0 : (vel - prevVel) / safeDt;

    let discontinuity: 'C0' | 'C1' | 'C2' | null = null;
    if (i >= 1 && Math.abs(v - rawVals[i - 1]!) > c0T) discontinuity = 'C0';
    else if (i >= 2 && Math.abs(vel - prevVel) > c1T) discontinuity = 'C1';
    else if (i >= 3 && Math.abs(acc - prevAcc) > c2T) discontinuity = 'C2';

    out.push({ time: t, value: v, velocity: vel, acceleration: acc, discontinuity });
    prevVel = vel;
    prevAcc = acc;
  }
  return out;
}
