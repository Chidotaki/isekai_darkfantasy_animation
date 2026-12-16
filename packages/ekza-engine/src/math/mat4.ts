import { type Quat, type ReadonlyQuat, quatFromBasis, quatInvert, quatMultiply, quatNormalize, quatRotateVec3, quatSlerp } from './quat.js';
import { type ReadonlyVec3, type Vec3, vec3Lerp } from './vec3.js';

/** Column-major 4x4 affine transform matrix (matching glTF / Three.js). */
export type Mat4 = Float64Array;

export interface Transform {
  t: Vec3;
  q: Quat;
  s: Vec3;
}

export interface ReadonlyTransform {
  readonly t: ReadonlyVec3;
  readonly q: ReadonlyQuat;
  readonly s: ReadonlyVec3;
}

export function identityTransform(): Transform {
  return { t: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1] };
}

export function cloneTransform(xf: ReadonlyTransform): Transform {
  return {
    t: [xf.t[0], xf.t[1], xf.t[2]],
    q: [xf.q[0], xf.q[1], xf.q[2], xf.q[3]],
    s: [xf.s[0], xf.s[1], xf.s[2]],
  };
}

export function mat4Identity(out: Mat4 = new Float64Array(16)): Mat4 {
  out.fill(0);
  out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
  return out;
}

export function mat4Compose(xf: ReadonlyTransform, out: Mat4 = new Float64Array(16)): Mat4 {
  const x = xf.q[0], y = xf.q[1], z = xf.q[2], w = xf.q[3];
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  const sx = xf.s[0], sy = xf.s[1], sz = xf.s[2];

  out[0] = (1 - (yy + zz)) * sx;
  out[1] = (xy + wz) * sx;
  out[2] = (xz - wy) * sx;
  out[3] = 0;
  out[4] = (xy - wz) * sy;
  out[5] = (1 - (xx + zz)) * sy;
  out[6] = (yz + wx) * sy;
  out[7] = 0;
  out[8] = (xz + wy) * sz;
  out[9] = (yz - wx) * sz;
  out[10] = (1 - (xx + yy)) * sz;
  out[11] = 0;
  out[12] = xf.t[0];
  out[13] = xf.t[1];
  out[14] = xf.t[2];
  out[15] = 1;
  return out;
}

export function mat4Decompose(m: ArrayLike<number>): Transform {
  const m00 = m[0] ?? 1, m10 = m[1] ?? 0, m20 = m[2] ?? 0;
  const m01 = m[4] ?? 0, m11 = m[5] ?? 1, m21 = m[6] ?? 0;
  const m02 = m[8] ?? 0, m12 = m[9] ?? 0, m22 = m[10] ?? 1;

  let sx = Math.hypot(m00, m10, m20);
  const sy = Math.hypot(m01, m11, m21);
  const sz = Math.hypot(m02, m12, m22);

  // Check determinant for negative reflection
  const det =
    m00 * (m11 * m22 - m21 * m12) -
    m01 * (m10 * m22 - m20 * m12) +
    m02 * (m10 * m21 - m20 * m11);
  if (det < 0) sx = -sx;

  const rx: Vec3 = Math.abs(sx) > 1e-12 ? [m00 / sx, m10 / sx, m20 / sx] : [1, 0, 0];
  const ry: Vec3 = sy > 1e-12 ? [m01 / sy, m11 / sy, m21 / sy] : [0, 1, 0];
  const rz: Vec3 = sz > 1e-12 ? [m02 / sz, m12 / sz, m22 / sz] : [0, 0, 1];
  const q = quatFromBasis(rx, ry, rz);

  return {
    t: [m[12] ?? 0, m[13] ?? 0, m[14] ?? 0],
    q,
    s: [sx, sy, sz],
  };
}

export function mat4Multiply(a: ArrayLike<number>, b: ArrayLike<number>, out: Mat4 = new Float64Array(16)): Mat4 {
  const a00 = a[0]!, a10 = a[1]!, a20 = a[2]!, a30 = a[3]!;
  const a01 = a[4]!, a11 = a[5]!, a21 = a[6]!, a31 = a[7]!;
  const a02 = a[8]!, a12 = a[9]!, a22 = a[10]!, a32 = a[11]!;
  const a03 = a[12]!, a13 = a[13]!, a23 = a[14]!, a33 = a[15]!;

  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4]!, b1 = b[col * 4 + 1]!, b2 = b[col * 4 + 2]!, b3 = b[col * 4 + 3]!;
    out[col * 4] = a00 * b0 + a01 * b1 + a02 * b2 + a03 * b3;
    out[col * 4 + 1] = a10 * b0 + a11 * b1 + a12 * b2 + a13 * b3;
    out[col * 4 + 2] = a20 * b0 + a21 * b1 + a22 * b2 + a23 * b3;
    out[col * 4 + 3] = a30 * b0 + a31 * b1 + a32 * b2 + a33 * b3;
  }
  return out;
}

export function mat4Invert(m: ArrayLike<number>, out: Mat4 = new Float64Array(16)): Mat4 {
  const xf = mat4Decompose(m);
  const inv = xfInvert(xf);
  return mat4Compose(inv, out);
}

export function xfMultiply(a: ReadonlyTransform, b: ReadonlyTransform): Transform {
  const q = quatNormalize(quatMultiply(a.q, b.q));
  const scaledB: Vec3 = [a.s[0] * b.t[0], a.s[1] * b.t[1], a.s[2] * b.t[2]];
  const rotB = quatRotateVec3(a.q, scaledB);
  return {
    t: [a.t[0] + rotB[0], a.t[1] + rotB[1], a.t[2] + rotB[2]],
    q,
    s: [a.s[0] * b.s[0], a.s[1] * b.s[1], a.s[2] * b.s[2]],
  };
}

export function xfInvert(a: ReadonlyTransform): Transform {
  const invQ = quatInvert(a.q);
  const invS: Vec3 = [
    Math.abs(a.s[0]) > 1e-12 ? 1 / a.s[0] : 1,
    Math.abs(a.s[1]) > 1e-12 ? 1 / a.s[1] : 1,
    Math.abs(a.s[2]) > 1e-12 ? 1 / a.s[2] : 1,
  ];
  const negT: Vec3 = [-a.t[0], -a.t[1], -a.t[2]];
  const rotNegT = quatRotateVec3(invQ, negT);
  return {
    t: [rotNegT[0] * invS[0], rotNegT[1] * invS[1], rotNegT[2] * invS[2]],
    q: invQ,
    s: invS,
  };
}

export function xfLerp(a: ReadonlyTransform, b: ReadonlyTransform, t: number): Transform {
  return {
    t: vec3Lerp(a.t, b.t, t),
    q: quatSlerp(a.q, b.q, t),
    s: vec3Lerp(a.s, b.s, t),
  };
}

export function transformPoint(xf: ReadonlyTransform, p: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  const scaled: Vec3 = [p[0] * xf.s[0], p[1] * xf.s[1], p[2] * xf.s[2]];
  const rot = quatRotateVec3(xf.q, scaled);
  out[0] = xf.t[0] + rot[0];
  out[1] = xf.t[1] + rot[1];
  out[2] = xf.t[2] + rot[2];
  return out;
}

export function transformDir(xf: ReadonlyTransform, dir: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  return quatRotateVec3(xf.q, dir, out);
}
