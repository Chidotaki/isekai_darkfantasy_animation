import { transformPoint } from '../math/mat4.js';
import { quatRotateVec3 } from '../math/quat.js';
import { type ReadonlyVec3, type Vec3 } from '../math/vec3.js';
import { MC_PX, PoseBuffer } from '../rig/voxelRig.js';

export type SoleContactRegion =
  | 'full_foot'
  | 'heel_supported'
  | 'toe_supported'
  | 'edge_supported'
  | 'airborne';

export interface SoleCornerPoint {
  readonly label: 'heel_in' | 'heel_out' | 'toe_in' | 'toe_out';
  readonly worldPos: Vec3;
  readonly clearanceM: number; // worldPos.y - floorY
}

export interface FootSoleGeometryReport {
  readonly foot: 'L' | 'R';
  readonly ankleCenterWorld: Vec3;
  readonly corners: readonly SoleCornerPoint[];
  readonly minCornerY: number;
  readonly maxCornerY: number;
  readonly verticalSpanCm: number;
  readonly undergroundPenM: number;
  readonly soleTiltDeg: number; // angle of shin/sole normal from +Y vertical (0 = flat on floor)
  readonly soleYawDeg: number;
  readonly contactRegion: SoleContactRegion;
  readonly activeContactPointsXZ: readonly (readonly [number, number])[];
}

export interface GroundSupportGeometryReport {
  readonly left: FootSoleGeometryReport;
  readonly right: FootSoleGeometryReport;
  readonly worstUndergroundPenM: number;
  readonly maxStationarySoleTiltDeg: number;
  readonly supportPolygonXZ: readonly (readonly [number, number])[];
  readonly comInsideTrueSupportPolygon: boolean;
  readonly trueSupportMarginM: number;
}

/** Computes 2D convex hull (Monotone Chain) for exact support polygon from active sole contact corners. */
function convexHull2D(pts: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  if (pts.length <= 2) return [...pts];
  const sorted = [...pts].sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const cross = (o: readonly [number, number], a: readonly [number, number], b: readonly [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

  const lower: (readonly [number, number])[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: (readonly [number, number])[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** Exact signed distance inside convex 2D polygon (>0 = inside, <0 = outside). */
function signedMarginToPolygon2D(px: number, pz: number, hull: readonly (readonly [number, number])[]): number {
  if (hull.length === 0) return -1;
  if (hull.length === 1) return -Math.hypot(px - hull[0]![0], pz - hull[0]![1]);
  if (hull.length === 2) {
    const [ax, az] = hull[0]!;
    const [bx, bz] = hull[1]!;
    const dx = bx - ax, dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq)) : 0;
    return -Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
  }
  let minDist = Infinity;
  let inside = true;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i]!;
    const b = hull[(i + 1) % hull.length]!;
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const len = Math.hypot(ex, ez);
    if (len < 1e-8) continue;
    // CCW hull -> inward normal is (-ez, ex) / len
    const crossVal = ex * (pz - a[1]) - ez * (px - a[0]);
    if (crossVal < 0) inside = false;
    const edgeDist = Math.abs(crossVal) / len;
    if (edgeDist < minDist) minDist = edgeDist;
  }
  return inside ? minDist : -minDist;
}

/**
 * Computes actual world-space rendered sole geometry corners directly from the lower-leg/boot
 * V2 uses the rigid sole ring local to Foot. The V1 cuboid is bound to `Calf_L` / `Calf_R` in `glbExporter.ts` (`wPx=3.92, hPx=6.25, dPx=3.92`, bottom face `y = -6*MC_PX*s`).
 */
export function evaluateFootSoleGeometry(pose: PoseBuffer, foot: 'L' | 'R', floorY = 0): FootSoleGeometryReport {
  pose.evaluateFK();
  const s = pose.rig.metadata.scale;
  const px = MC_PX * s;
  const hx = 1.96 * px;
  const hz = 1.96 * px;
  const by = pose.rig.visual.seamless ? -pose.rig.metadata.footSoleOffsetY : -6.0 * px;

  const calfName = foot === 'L' ? 'Calf_L' : 'Calf_R';
  const footName = foot === 'L' ? 'Foot_L' : 'Foot_R';
  const calfXf = pose.getWorldTransform(pose.indexOf(pose.rig.visual.seamless ? footName : calfName));
  const ankleCenterWorld = pose.getWorldPos(footName);

  // Medial vs lateral side depends on foot side (+X is L, -X is R in character space)
  const medialSign = foot === 'L' ? -1 : 1;
  const rawCorners: Array<[SoleCornerPoint['label'], ReadonlyVec3]> = [
    ['heel_in', [medialSign * hx, by, -hz]],
    ['heel_out', [-medialSign * hx, by, -hz]],
    ['toe_in', [medialSign * hx, by, hz]],
    ['toe_out', [-medialSign * hx, by, hz]],
  ];

  const corners: SoleCornerPoint[] = rawCorners.map(([label, lp]) => {
    const wp = transformPoint(calfXf, lp);
    return { label, worldPos: wp, clearanceM: wp[1] - floorY };
  });

  const ys = corners.map((c) => c.worldPos[1]);
  const minCornerY = Math.min(...ys);
  const maxCornerY = Math.max(...ys);
  const undergroundPenM = Math.max(0, floorY - minCornerY);

  const soleNormal = quatRotateVec3(calfXf.q, [0, 1, 0]);
  const soleTiltDeg = (Math.acos(Math.max(-1, Math.min(1, soleNormal[1]))) * 180) / Math.PI;
  const fwdWorld = quatRotateVec3(calfXf.q, [0, 0, 1]);
  const soleYawDeg = (Math.atan2(fwdWorld[0], fwdWorld[2]) * 180) / Math.PI;

  // Determine which sole corners are in ground contact relative to lowest corner
  const contactEps = 0.022 * s;
  const active = corners.filter((c) => c.worldPos[1] <= Math.max(floorY + 0.018 * s, minCornerY + contactEps));
  const heelCount = active.filter((c) => c.label.startsWith('heel_')).length;
  const toeCount = active.filter((c) => c.label.startsWith('toe_')).length;
  const inCount = active.filter((c) => c.label.endsWith('_in')).length;
  const outCount = active.filter((c) => c.label.endsWith('_out')).length;

  let contactRegion: SoleContactRegion = 'airborne';
  if (minCornerY <= floorY + 0.040 * s) {
    if (soleTiltDeg <= 14.5 && active.length >= 3) {
      contactRegion = 'full_foot';
    } else if (heelCount === 2 && toeCount === 0) {
      contactRegion = 'heel_supported';
    } else if (toeCount === 2 && heelCount === 0) {
      contactRegion = 'toe_supported';
    } else if ((inCount >= 2 && outCount === 0) || (outCount >= 2 && inCount === 0)) {
      contactRegion = 'edge_supported';
    } else if (active.length === 1) {
      contactRegion = 'edge_supported';
    } else {
      contactRegion = heelCount >= toeCount ? 'heel_supported' : 'toe_supported';
    }
  }

  return {
    foot,
    ankleCenterWorld,
    corners,
    minCornerY,
    maxCornerY,
    verticalSpanCm: Number(((maxCornerY - minCornerY) * 100).toFixed(2)),
    undergroundPenM,
    soleTiltDeg: Number(soleTiltDeg.toFixed(2)),
    soleYawDeg: Number(soleYawDeg.toFixed(2)),
    contactRegion,
    activeContactPointsXZ: active.map((c) => [c.worldPos[0], c.worldPos[2]] as const),
  };
}

/** Evaluates full dual-foot rendered sole geometry and true ground-contact support polygon against CoM. */
export function evaluateGroundSupportGeometry(
  pose: PoseBuffer,
  comWorldXZ: readonly [number, number],
  floorY = 0,
): GroundSupportGeometryReport {
  const left = evaluateFootSoleGeometry(pose, 'L', floorY);
  const right = evaluateFootSoleGeometry(pose, 'R', floorY);

  const ptsXZ: (readonly [number, number])[] = [];
  if (left.contactRegion !== 'airborne') {
    for (const c of left.corners) ptsXZ.push([c.worldPos[0], c.worldPos[2]]);
  }
  if (right.contactRegion !== 'airborne') {
    for (const c of right.corners) ptsXZ.push([c.worldPos[0], c.worldPos[2]]);
  }
  // If neither foot is touching floor, compute span between sole centers as fallback reference
  if (ptsXZ.length === 0) {
    ptsXZ.push([left.ankleCenterWorld[0], left.ankleCenterWorld[2]]);
    ptsXZ.push([right.ankleCenterWorld[0], right.ankleCenterWorld[2]]);
  }

  const hull = convexHull2D(ptsXZ);
  const margin = signedMarginToPolygon2D(comWorldXZ[0], comWorldXZ[1], hull);

  return {
    left,
    right,
    worstUndergroundPenM: Math.max(left.undergroundPenM, right.undergroundPenM),
    maxStationarySoleTiltDeg: Math.max(left.soleTiltDeg, right.soleTiltDeg),
    supportPolygonXZ: hull,
    comInsideTrueSupportPolygon: margin >= -1e-4,
    trueSupportMarginM: Number(margin.toFixed(4)),
  };
}
