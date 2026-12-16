import { transformPoint } from '../math/mat4.js';
import { type Vec3, vec3Dist } from '../math/vec3.js';
import { PoseBuffer } from '../rig/voxelRig.js';

export interface CenterOfMassReport {
  readonly comWorld: Vec3;
  readonly comGroundXZ: Vec3;
  readonly supportCenterXZ: Vec3;
  readonly supportRadiusM: number;
  readonly stabilityMarginM: number; // positive = CoM projection inside support footprint, negative = leaning outside
  readonly isBalanced: boolean;
  readonly leftFootWorld: Vec3;
  readonly rightFootWorld: Vec3;
}

/** Distance from point P=(px, pz) to finite 2D segment A=(ax, az) -> B=(bx, bz). */
function pointToSegmentDistXZ(px: number, pz: number, ax: number, az: number, bx: number, bz: number): { dist: number; closestXZ: [number, number] } {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const u = lenSq > 1e-9 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const cx = ax + vx * u;
  const cz = az + vz * u;
  return { dist: Math.hypot(px - cx, pz - cz), closestXZ: [cx, cz] };
}

/**
 * Computes approximate whole-body Center of Mass from weighted 20 voxel segments and evaluates
 * ground stability relative to the planted feet support polygon (single-foot or two-foot stance).
 */
export function analyzeCenterOfMassAndBalance(pose: PoseBuffer, floorY = 0): CenterOfMassReport {
  pose.evaluateFK();
  let totalMass = 0;
  let cx = 0, cy = 0, cz = 0;

  for (const b of pose.rig.bones) {
    if (b.mass <= 0) continue;
    const xf = pose.getWorldTransform(b.index);
    const p = transformPoint(xf, b.comOffsetLocal);
    cx += p[0] * b.mass;
    cy += p[1] * b.mass;
    cz += p[2] * b.mass;
    totalMass += b.mass;
  }

  const inv = totalMass > 1e-6 ? 1 / totalMass : 1;
  const comWorld: Vec3 = [cx * inv, cy * inv, cz * inv];
  const comGroundXZ: Vec3 = [comWorld[0], floorY, comWorld[2]];

  const fL = pose.getWorldPos('Foot_L');
  const fR = pose.getWorldPos('Foot_R');
  const soleTol = 0.085;
  const lGrounded = fL[1] - floorY <= soleTol;
  const rGrounded = fR[1] - floorY <= soleTol;
  const footRadius = 0.14 * pose.rig.metadata.scale;

  let supportCenterXZ: Vec3;
  let distToSupport = 0;

  if (lGrounded && rGrounded) {
    const seg = pointToSegmentDistXZ(comWorld[0], comWorld[2], fL[0], fL[2], fR[0], fR[2]);
    distToSupport = seg.dist;
    supportCenterXZ = [seg.closestXZ[0], floorY, seg.closestXZ[1]];
  } else if (lGrounded) {
    distToSupport = Math.hypot(comWorld[0] - fL[0], comWorld[2] - fL[2]);
    supportCenterXZ = [fL[0], floorY, fL[2]];
  } else if (rGrounded) {
    distToSupport = Math.hypot(comWorld[0] - fR[0], comWorld[2] - fR[2]);
    supportCenterXZ = [fR[0], floorY, fR[2]];
  } else {
    // Airborne
    const mid: Vec3 = [(fL[0] + fR[0]) * 0.5, floorY, (fL[2] + fR[2]) * 0.5];
    distToSupport = vec3Dist(comGroundXZ, mid);
    supportCenterXZ = mid;
  }

  const stabilityMarginM = (lGrounded || rGrounded) ? footRadius - distToSupport : -distToSupport;
  return {
    comWorld,
    comGroundXZ,
    supportCenterXZ,
    supportRadiusM: footRadius,
    stabilityMarginM,
    isBalanced: stabilityMarginM >= -0.05,
    leftFootWorld: fL,
    rightFootWorld: fR,
  };
}
