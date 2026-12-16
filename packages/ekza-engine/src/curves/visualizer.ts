import { AnimCurve } from './curve.js';
import { detectDiscontinuities } from './ops.js';

export interface CurveSvgOptions {
  width?: number;
  height?: number;
  fps?: number;
  showVelocity?: boolean;
  showAcceleration?: boolean;
  showHandles?: boolean;
}

/**
 * Generates a deterministic diagnostic SVG plotting curve value, velocity, acceleration,
 * tangent handles, and flagged C0/C1/C2 discontinuities.
 */
export function renderCurveDiagnosticSvg(curve: AnimCurve, opts: CurveSvgOptions = {}): string {
  const width = opts.width ?? 900;
  const height = opts.height ?? 340;
  const pad = 42;
  const fps = opts.fps ?? 60;
  const keys = curve.keyframes;
  const t0 = keys.length > 0 ? keys[0]!.time : 0;
  const t1 = keys.length > 1 ? keys[keys.length - 1]!.time : t0 + 1;
  const spanT = Math.max(1e-4, t1 - t0);

  const sampleCount = 180;
  const ts: number[] = [];
  const vals: number[] = [];
  const vels: number[] = [];
  const accs: number[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const t = t0 + (i / sampleCount) * spanT;
    const d = curve.evaluateWithDerivatives(t);
    ts.push(t);
    vals.push(d.value);
    vels.push(d.velocity);
    accs.push(d.acceleration);
  }

  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const spanV = Math.max(1e-3, maxV - minV);
  const toX = (t: number): number => pad + ((t - t0) / spanT) * (width - 2 * pad);
  const toY = (v: number): number => height - pad - ((v - minV) / spanV) * (height - 2 * pad);

  const buildPath = (series: number[], sMin: number, sMax: number): string => {
    const sSpan = Math.max(1e-4, sMax - sMin);
    return series
      .map((val, idx) => {
        const x = toX(ts[idx]!).toFixed(2);
        const y = (height - pad - ((val - sMin) / sSpan) * (height - 2 * pad)).toFixed(2);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ');
  };

  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`);
  parts.push(`<rect width="100%" height="100%" fill="#0f172a"/>`);
  parts.push(`<text x="${pad}" y="24" fill="#e2e8f0" font-family="monospace" font-size="13">Curve: ${curve.id} | [${minV.toFixed(3)}, ${maxV.toFixed(3)}]</text>`);
  parts.push(`<rect x="${pad}" y="${pad}" width="${width - 2 * pad}" height="${height - 2 * pad}" fill="none" stroke="#334155" stroke-width="1"/>`);

  if (opts.showAcceleration) {
    const aAbs = Math.max(1e-3, ...accs.map(Math.abs));
    parts.push(`<path d="${buildPath(accs, -aAbs, aAbs)}" fill="none" stroke="#f43f5e" stroke-width="1.2" opacity="0.45"/>`);
  }
  if (opts.showVelocity ?? true) {
    const vAbs = Math.max(1e-3, ...vels.map(Math.abs));
    parts.push(`<path d="${buildPath(vels, -vAbs, vAbs)}" fill="none" stroke="#38bdf8" stroke-width="1.4" opacity="0.65" stroke-dasharray="4 3"/>`);
  }

  parts.push(`<path d="${buildPath(vals, minV, maxV)}" fill="none" stroke="#facc15" stroke-width="2.4"/>`);

  if (opts.showHandles ?? true) {
    const handleDt = spanT * 0.04;
    for (const k of keys) {
      const kx = toX(k.time);
      const ky = toY(k.value);
      const outX = toX(k.time + handleDt);
      const outY = toY(k.value + k.outSlope * handleDt);
      parts.push(`<line x1="${kx.toFixed(2)}" y1="${ky.toFixed(2)}" x2="${outX.toFixed(2)}" y2="${outY.toFixed(2)}" stroke="#94a3b8" stroke-width="1"/>`);
      parts.push(`<circle cx="${kx.toFixed(2)}" cy="${ky.toFixed(2)}" r="${k.artisticBreak ? 5 : 3.5}" fill="${k.artisticBreak ? '#f97316' : '#facc15'}" stroke="#0f172a" stroke-width="1"/>`);
    }
  }

  const issues = detectDiscontinuities(curve, { fps });
  for (const iss of issues) {
    const x = toX(iss.time).toFixed(2);
    const col = iss.intentional ? '#22c55e' : '#ef4444';
    parts.push(`<line x1="${x}" y1="${pad}" x2="${x}" y2="${height - pad}" stroke="${col}" stroke-width="1.2" stroke-dasharray="2 2"/>`);
  }

  parts.push(`</svg>`);
  return parts.join('\n');
}
