import { type ReadonlyVec3, type Vec3, vec3Cross, vec3Dot, vec3Len } from './vec3.js';

export type Quat = [number, number, number, number];
export type ReadonlyQuat = readonly [number, number, number, number];
export type EulerOrder = 'XYZ' | 'ZYX';

export const QUAT_IDENTITY: ReadonlyQuat = Object.freeze([0, 0, 0, 1]);

export function quatClone(q: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  out[0] = q[0];
  out[1] = q[1];
  out[2] = q[2];
  out[3] = q[3];
  return out;
}

export function isFiniteQuat(q: ReadonlyQuat): boolean {
  return Number.isFinite(q[0]) && Number.isFinite(q[1]) && Number.isFinite(q[2]) && Number.isFinite(q[3]);
}

export function quatNormalize(q: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  if (!isFiniteQuat(q)) {
    out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 1;
    return out;
  }
  const len = Math.hypot(q[0], q[1], q[2], q[3]);
  if (len < 1e-15) {
    out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 1;
    return out;
  }
  const inv = 1 / len;
  out[0] = q[0] * inv;
  out[1] = q[1] * inv;
  out[2] = q[2] * inv;
  out[3] = q[3] * inv;
  return out;
}

export function quatConjugate(q: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  out[0] = -q[0];
  out[1] = -q[1];
  out[2] = -q[2];
  out[3] = q[3];
  return out;
}

export function quatInvert(q: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  const lenSq = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3];
  if (!Number.isFinite(lenSq) || lenSq < 1e-18) {
    out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 1;
    return out;
  }
  const inv = 1 / lenSq;
  out[0] = -q[0] * inv;
  out[1] = -q[1] * inv;
  out[2] = -q[2] * inv;
  out[3] = q[3] * inv;
  return out;
}

export function quatMultiply(a: ReadonlyQuat, b: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3];
  const bx = b[0], by = b[1], bz = b[2], bw = b[3];
  out[0] = ax * bw + aw * bx + ay * bz - az * by;
  out[1] = ay * bw + aw * by + az * bx - ax * bz;
  out[2] = az * bw + aw * bz + ax * by - ay * bx;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
  return out;
}

export function quatDot(a: ReadonlyQuat, b: ReadonlyQuat): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
}

export function quatEnsureHemisphere(prev: ReadonlyQuat, q: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  const s = quatDot(prev, q) < 0 ? -1 : 1;
  out[0] = q[0] * s;
  out[1] = q[1] * s;
  out[2] = q[2] * s;
  out[3] = q[3] * s;
  return out;
}

export function quatAngle(a: ReadonlyQuat, b: ReadonlyQuat): number {
  const ax = -a[0], ay = -a[1], az = -a[2], aw = a[3];
  const bx = b[0], by = b[1], bz = b[2], bw = b[3];
  const rx = ax * bw + aw * bx + ay * bz - az * by;
  const ry = ay * bw + aw * by + az * bx - ax * bz;
  const rz = az * bw + aw * bz + ax * by - ay * bx;
  const rw = aw * bw - ax * bx - ay * by - az * bz;
  return 2 * Math.atan2(Math.hypot(rx, ry, rz), Math.abs(rw));
}

export function quatFromAxisAngle(axis: ReadonlyVec3, angle: number, out: Quat = [0, 0, 0, 1]): Quat {
  const len = Math.hypot(axis[0], axis[1], axis[2]);
  if (!Number.isFinite(len) || len < 1e-12 || !Number.isFinite(angle)) {
    out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 1;
    return out;
  }
  const half = angle * 0.5;
  const s = Math.sin(half) / len;
  out[0] = axis[0] * s;
  out[1] = axis[1] * s;
  out[2] = axis[2] * s;
  out[3] = Math.cos(half);
  return out;
}

export function quatToAxisAngle(q: ReadonlyQuat): { axis: Vec3; angle: number } {
  const u = quatNormalize(q);
  const w = u[3] < 0 ? -u[3] : u[3];
  const sign = u[3] < 0 ? -1 : 1;
  const vx = u[0] * sign;
  const vy = u[1] * sign;
  const vz = u[2] * sign;
  const sinHalf = Math.hypot(vx, vy, vz);
  if (sinHalf < 1e-10) {
    return { axis: [0, 1, 0], angle: 0 };
  }
  const angle = 2 * Math.atan2(sinHalf, Math.min(1, w));
  const inv = 1 / sinHalf;
  return { axis: [vx * inv, vy * inv, vz * inv], angle };
}

export function quatRotateVec3(q: ReadonlyQuat, v: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const vx = v[0], vy = v[1], vz = v[2];
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  out[0] = vx + qw * tx + (qy * tz - qz * ty);
  out[1] = vy + qw * ty + (qz * tx - qx * tz);
  out[2] = vz + qw * tz + (qx * ty - qy * tx);
  return out;
}

export function quatSlerp(a: ReadonlyQuat, b: ReadonlyQuat, t: number, out: Quat = [0, 0, 0, 1]): Quat {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3];
  let bx = b[0], by = b[1], bz = b[2], bw = b[3];
  let cos = ax * bx + ay * by + az * bz + aw * bw;
  if (cos < 0) {
    bx = -bx; by = -by; bz = -bz; bw = -bw; cos = -cos;
  }
  let wa: number;
  let wb: number;
  const sinSq = 1 - cos * cos;
  if (sinSq <= 1e-10) {
    wa = 1 - t;
    wb = t;
  } else {
    const sin = Math.sqrt(sinSq);
    const theta = Math.atan2(sin, cos);
    wa = Math.sin((1 - t) * theta) / sin;
    wb = Math.sin(t * theta) / sin;
  }
  out[0] = wa * ax + wb * bx;
  out[1] = wa * ay + wb * by;
  out[2] = wa * az + wb * bz;
  out[3] = wa * aw + wb * bw;
  return quatNormalize(out, out);
}

/** Pure quaternion logarithm log(q) = [v * theta / ||v||, 0] for unit quaternion q with w >= 0. */
export function quatLog(q: ReadonlyQuat, out: Quat = [0, 0, 0, 0]): Quat {
  const n = quatNormalize(q);
  const sign = n[3] < 0 ? -1 : 1;
  const x = n[0] * sign, y = n[1] * sign, z = n[2] * sign, w = n[3] * sign;
  const sinTheta = Math.hypot(x, y, z);
  if (sinTheta < 1e-10) {
    out[0] = x; out[1] = y; out[2] = z; out[3] = 0;
    return out;
  }
  const theta = Math.atan2(sinTheta, Math.min(1, w));
  const scale = theta / sinTheta;
  out[0] = x * scale; out[1] = y * scale; out[2] = z * scale; out[3] = 0;
  return out;
}

/** Exponential map exp([vx, vy, vz, 0]) -> unit quaternion. */
export function quatExp(q: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  const theta = Math.hypot(q[0], q[1], q[2]);
  if (theta < 1e-10) {
    out[0] = q[0]; out[1] = q[1]; out[2] = q[2]; out[3] = 1;
    return quatNormalize(out, out);
  }
  const s = Math.sin(theta) / theta;
  out[0] = q[0] * s;
  out[1] = q[1] * s;
  out[2] = q[2] * s;
  out[3] = Math.cos(theta);
  return out;
}

/** Shoemake SQUAD inner quadrangle control point s_i between aligned consecutive unit quaternions qPrev, qCurr, qNext. */
export function quatSquadTangent(qPrev: ReadonlyQuat, qCurr: ReadonlyQuat, qNext: ReadonlyQuat, out: Quat = [0, 0, 0, 1]): Quat {
  const qp = quatEnsureHemisphere(qCurr, qPrev);
  const qn = quatEnsureHemisphere(qCurr, qNext);
  const invCurr = quatConjugate(qCurr);
  const logPrev = quatLog(quatMultiply(invCurr, qp));
  const logNext = quatLog(quatMultiply(invCurr, qn));
  const avg: Quat = [
    -0.25 * (logPrev[0] + logNext[0]),
    -0.25 * (logPrev[1] + logNext[1]),
    -0.25 * (logPrev[2] + logNext[2]),
    0,
  ];
  return quatNormalize(quatMultiply(qCurr, quatExp(avg), out), out);
}

/** Cubic Spherical Quadrangle interpolation SQUAD(q0, q1, s0, s1, t). */
export function quatSquad(
  q0: ReadonlyQuat,
  q1: ReadonlyQuat,
  s0: ReadonlyQuat,
  s1: ReadonlyQuat,
  t: number,
  out: Quat = [0, 0, 0, 1],
): Quat {
  const q1Aligned = quatEnsureHemisphere(q0, q1);
  const a = quatSlerp(q0, q1Aligned, t);
  const b = quatSlerp(s0, s1, t);
  return quatSlerp(a, b, 2 * t * (1 - t), out);
}

/**
 * Exact Swing-Twist decomposition of `q` about unit `twistAxis`:
 * Returns `{ swing, twist }` satisfying `quatMultiply(swing, twist) == q` (within numerical tolerance).
 */
export function quatSwingTwist(q: ReadonlyQuat, twistAxis: ReadonlyVec3): { swing: Quat; twist: Quat; twistAngle: number } {
  const nq = quatNormalize(q);
  const axLen = vec3Len(twistAxis);
  const axis: Vec3 = axLen > 1e-12 ? [twistAxis[0] / axLen, twistAxis[1] / axLen, twistAxis[2] / axLen] : [0, 1, 0];
  const r: Vec3 = [nq[0], nq[1], nq[2]];
  const proj = vec3Dot(r, axis);
  let twist: Quat = [axis[0] * proj, axis[1] * proj, axis[2] * proj, nq[3]];
  const tNorm = Math.hypot(twist[0], twist[1], twist[2], twist[3]);
  if (tNorm < 1e-10) {
    twist = [0, 0, 0, 1];
  } else {
    const s = 1 / tNorm;
    twist = [twist[0] * s, twist[1] * s, twist[2] * s, twist[3] * s];
  }
  const swing = quatNormalize(quatMultiply(nq, quatConjugate(twist)));
  const twistSigned = vec3Dot([twist[0], twist[1], twist[2]], axis);
  const twistAngle = 2 * Math.atan2(twistSigned, twist[3]);
  const normalizedAngle = Math.atan2(Math.sin(twistAngle), Math.cos(twistAngle));
  return { swing, twist, twistAngle: normalizedAngle };
}

/** Clamps a rotation to a cone (`maxSwingRad`) + twist band `[minTwistRad, maxTwistRad]` around `twistAxis`. */
export function quatClampConeTwist(
  q: ReadonlyQuat,
  twistAxis: ReadonlyVec3,
  maxSwingRad: number,
  minTwistRad: number,
  maxTwistRad: number,
  out: Quat = [0, 0, 0, 1],
): Quat {
  const { swing, twistAngle } = quatSwingTwist(q, twistAxis);
  const swingAA = quatToAxisAngle(swing);
  const clampedSwingAngle = Math.min(swingAA.angle, Math.max(0, maxSwingRad));
  const clampedSwing = quatFromAxisAngle(swingAA.axis, clampedSwingAngle);
  const clampedTwistAngle = Math.max(minTwistRad, Math.min(maxTwistRad, twistAngle));
  const clampedTwist = quatFromAxisAngle(twistAxis, clampedTwistAngle);
  return quatNormalize(quatMultiply(clampedSwing, clampedTwist, out), out);
}

export function quatShortestArc(from: ReadonlyVec3, to: ReadonlyVec3, out: Quat = [0, 0, 0, 1]): Quat {
  const lf = vec3Len(from);
  const lt = vec3Len(to);
  if (lf < 1e-12 || lt < 1e-12) {
    out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 1;
    return out;
  }
  const fx = from[0] / lf, fy = from[1] / lf, fz = from[2] / lf;
  const tx = to[0] / lt, ty = to[1] / lt, tz = to[2] / lt;
  const dot = fx * tx + fy * ty + fz * tz;
  if (dot < -1 + 1e-9) {
    const perp: Vec3 = Math.abs(fx) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const axis = vec3Cross([fx, fy, fz], perp);
    return quatFromAxisAngle(axis, Math.PI, out);
  }
  const c = vec3Cross([fx, fy, fz], [tx, ty, tz]);
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; out[3] = 1 + dot;
  return quatNormalize(out, out);
}

/** Intrinsic Euler angles `[rx, ry, rz]` (radians) -> quaternion. Three.js `'ZYX'` == Ekza `'xyz'`. */
export function quatFromEuler(rx: number, ry: number, rz: number, order: EulerOrder = 'ZYX', out: Quat = [0, 0, 0, 1]): Quat {
  const cx = Math.cos(rx * 0.5), sx = Math.sin(rx * 0.5);
  const cy = Math.cos(ry * 0.5), sy = Math.sin(ry * 0.5);
  const cz = Math.cos(rz * 0.5), sz = Math.sin(rz * 0.5);
  if (order === 'XYZ') {
    out[0] = sx * cy * cz + cx * sy * sz;
    out[1] = cx * sy * cz - sx * cy * sz;
    out[2] = cx * cy * sz + sx * sy * cz;
    out[3] = cx * cy * cz - sx * sy * sz;
  } else {
    // ZYX (intrinsic Z -> Y -> X, matching Three.js 'ZYX' and Ekza 'xyz')
    out[0] = sx * cy * cz - cx * sy * sz;
    out[1] = cx * sy * cz + sx * cy * sz;
    out[2] = cx * cy * sz - sx * sy * cz;
    out[3] = cx * cy * cz + sx * sy * sz;
  }
  return out;
}

/** Quaternion -> intrinsic Euler angles `[rx, ry, rz]` (radians). */
export function quatToEuler(q: ReadonlyQuat, order: EulerOrder = 'ZYX', out: Vec3 = [0, 0, 0]): Vec3 {
  const n = quatNormalize(q);
  const x = n[0], y = n[1], z = n[2], w = n[3];
  const m11 = 1 - 2 * (y * y + z * z);
  const m12 = 2 * (x * y - z * w);
  const m13 = 2 * (x * z + y * w);
  const m21 = 2 * (x * y + z * w);
  const m22 = 1 - 2 * (x * x + z * z);
  const m23 = 2 * (y * z - x * w);
  const m31 = 2 * (x * z - y * w);
  const m32 = 2 * (y * z + x * w);
  const m33 = 1 - 2 * (x * x + y * y);

  if (order === 'XYZ') {
    out[1] = Math.asin(Math.max(-1, Math.min(1, m13)));
    if (Math.abs(m13) < 0.9999999) {
      out[0] = Math.atan2(-m23, m33);
      out[2] = Math.atan2(-m12, m11);
    } else {
      out[0] = Math.atan2(m32, m22);
      out[2] = 0;
    }
  } else {
    // ZYX
    out[1] = Math.asin(Math.max(-1, Math.min(1, -m31)));
    if (Math.abs(m31) < 0.9999999) {
      out[0] = Math.atan2(m32, m33);
      out[2] = Math.atan2(m21, m11);
    } else {
      out[0] = 0;
      out[2] = Math.atan2(-m12, m22);
    }
  }
  return out;
}

/** Orthonormal basis vectors (right=+X, up=+Y, forward=+Z) -> quaternion. */
export function quatFromBasis(right: ReadonlyVec3, up: ReadonlyVec3, forward: ReadonlyVec3, out: Quat = [0, 0, 0, 1]): Quat {
  const m00 = right[0], m10 = right[1], m20 = right[2];
  const m01 = up[0], m11 = up[1], m21 = up[2];
  const m02 = forward[0], m12 = forward[1], m22 = forward[2];
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    out[3] = 0.25 / s;
    out[0] = (m21 - m12) * s;
    out[1] = (m02 - m20) * s;
    out[2] = (m10 - m01) * s;
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    out[3] = (m21 - m12) / s;
    out[0] = 0.25 * s;
    out[1] = (m01 + m10) / s;
    out[2] = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    out[3] = (m02 - m20) / s;
    out[0] = (m01 + m10) / s;
    out[1] = 0.25 * s;
    out[2] = (m12 + m21) / s;
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    out[3] = (m10 - m01) / s;
    out[0] = (m02 + m20) / s;
    out[1] = (m12 + m21) / s;
    out[2] = 0.25 * s;
  }
  return quatNormalize(out, out);
}

/** Exponential angular velocity vector (rad/sec) taking qPrev to qNext over dt seconds. */
export function quatAngularVelocity(qPrev: ReadonlyQuat, qNext: ReadonlyQuat, dt: number, out: Vec3 = [0, 0, 0]): Vec3 {
  if (!Number.isFinite(dt) || dt <= 1e-12) {
    out[0] = 0; out[1] = 0; out[2] = 0;
    return out;
  }
  const delta = quatMultiply(quatEnsureHemisphere(qPrev, qNext), quatConjugate(qPrev));
  const { axis, angle } = quatToAxisAngle(delta);
  const w = angle / dt;
  out[0] = axis[0] * w;
  out[1] = axis[1] * w;
  out[2] = axis[2] * w;
  return out;
}
