// Pure geometry builders for Ekza Viewport diagnostic overlays (no DOM/WebGL side effects):
// Motion paths with speed coloring, Center of Mass + support footprint, Foot locks,
// Weapon contact normals, and IK residual lines.

export interface OverlayLineBatch {
  /** Interleaved line segments [x0,y0,z0, x1,y1,z1, ...] */
  readonly positions: Float32Array;
  /** Per-vertex RGB colors [r,g,b, ...] in 0..1 */
  readonly colors: Float32Array;
  readonly vertexCount: number;
}

export function buildMotionPathSegments(
  points: readonly (readonly [number, number, number])[],
  maxSpeedMps = 8.0,
  fps = 60,
): OverlayLineBatch {
  if (points.length < 2) {
    return { positions: new Float32Array(0), colors: new Float32Array(0), vertexCount: 0 };
  }
  const segCount = points.length - 1;
  const pos = new Float32Array(segCount * 6);
  const col = new Float32Array(segCount * 6);

  for (let i = 0; i < segCount; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const spd = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * fps;
    const t = Math.max(0, Math.min(1, spd / Math.max(1e-3, maxSpeedMps)));
    // Slow = cyan (#38bdf8), fast strike = warm amber/red (#f97316 -> #ef4444)
    const r = 0.2 + 0.8 * t;
    const g = 0.75 * (1 - 0.55 * t);
    const bl = 0.95 * (1 - t);

    const pOff = i * 6;
    pos[pOff] = a[0]; pos[pOff + 1] = a[1]; pos[pOff + 2] = a[2];
    pos[pOff + 3] = b[0]; pos[pOff + 4] = b[1]; pos[pOff + 5] = b[2];
    col[pOff] = r; col[pOff + 1] = g; col[pOff + 2] = bl;
    col[pOff + 3] = r; col[pOff + 4] = g; col[pOff + 5] = bl;
  }

  return { positions: pos, colors: col, vertexCount: segCount * 2 };
}

export function buildCoMAndSupportOverlay(
  comWorld: readonly [number, number, number],
  leftFoot: readonly [number, number, number],
  rightFoot: readonly [number, number, number],
  isBalanced: boolean,
  floorY = 0,
): OverlayLineBatch {
  // 1) Support line between feet + 2) vertical CoM drop + 3) ground cross marker
  const segs: [[number, number, number], [number, number, number], [number, number, number]][] = [
    [[leftFoot[0], floorY + 0.01, leftFoot[2]], [rightFoot[0], floorY + 0.01, rightFoot[2]], [0.13, 0.77, 0.37]],
    [
      [comWorld[0], comWorld[1], comWorld[2]],
      [comWorld[0], floorY + 0.01, comWorld[2]],
      isBalanced ? [0.22, 0.85, 0.95] : [0.95, 0.25, 0.25],
    ],
    [
      [comWorld[0] - 0.08, floorY + 0.015, comWorld[2]],
      [comWorld[0] + 0.08, floorY + 0.015, comWorld[2]],
      isBalanced ? [0.22, 0.85, 0.95] : [0.95, 0.25, 0.25],
    ],
    [
      [comWorld[0], floorY + 0.015, comWorld[2] - 0.08],
      [comWorld[0], floorY + 0.015, comWorld[2] + 0.08],
      isBalanced ? [0.22, 0.85, 0.95] : [0.95, 0.25, 0.25],
    ],
  ];

  const pos = new Float32Array(segs.length * 6);
  const col = new Float32Array(segs.length * 6);
  segs.forEach(([a, b, c], i) => {
    const o = i * 6;
    pos[o] = a[0]; pos[o + 1] = a[1]; pos[o + 2] = a[2];
    pos[o + 3] = b[0]; pos[o + 4] = b[1]; pos[o + 5] = b[2];
    col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    col[o + 3] = c[0]; col[o + 4] = c[1]; col[o + 5] = c[2];
  });

  return { positions: pos, colors: col, vertexCount: segs.length * 2 };
}

export function buildContactAndIkOverlay(
  contactPoint: readonly [number, number, number],
  normal: readonly [number, number, number],
  ikActual?: readonly [number, number, number],
  ikTarget?: readonly [number, number, number],
): OverlayLineBatch {
  const segs: [[number, number, number], [number, number, number], [number, number, number]][] = [
    [
      [contactPoint[0], contactPoint[1], contactPoint[2]],
      [contactPoint[0] + normal[0] * 0.25, contactPoint[1] + normal[1] * 0.25, contactPoint[2] + normal[2] * 0.25],
      [1.0, 0.82, 0.15],
    ],
  ];
  if (ikActual && ikTarget) {
    segs.push([
      [ikActual[0], ikActual[1], ikActual[2]],
      [ikTarget[0], ikTarget[1], ikTarget[2]],
      [0.95, 0.3, 0.75],
    ]);
  }
  const pos = new Float32Array(segs.length * 6);
  const col = new Float32Array(segs.length * 6);
  segs.forEach(([a, b, c], i) => {
    const o = i * 6;
    pos[o] = a[0]; pos[o + 1] = a[1]; pos[o + 2] = a[2];
    pos[o + 3] = b[0]; pos[o + 4] = b[1]; pos[o + 5] = b[2];
    col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    col[o + 3] = c[0]; col[o + 4] = c[1]; col[o + 5] = c[2];
  });
  return { positions: pos, colors: col, vertexCount: segs.length * 2 };
}
