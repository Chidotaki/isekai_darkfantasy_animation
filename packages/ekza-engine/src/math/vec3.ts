export type Vec3 = [number, number, number];
export type ReadonlyVec3 = readonly [number, number, number];

export const VEC3_ZERO: ReadonlyVec3 = Object.freeze([0, 0, 0]);
export const VEC3_ONE: ReadonlyVec3 = Object.freeze([1, 1, 1]);
export const VEC3_UP: ReadonlyVec3 = Object.freeze([0, 1, 0]);
export const VEC3_FORWARD: ReadonlyVec3 = Object.freeze([0, 0, 1]);
export const VEC3_RIGHT: ReadonlyVec3 = Object.freeze([-1, 0, 0]);

export function vec3Clone(v: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  out[0] = v[0];
  out[1] = v[1];
  out[2] = v[2];
  return out;
}

export function vec3Set(out: Vec3, x: number, y: number, z: number): Vec3 {
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return out;
}

export function vec3Add(a: ReadonlyVec3, b: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  out[0] = a[0] + b[0];
  out[1] = a[1] + b[1];
  out[2] = a[2] + b[2];
  return out;
}

export function vec3Sub(a: ReadonlyVec3, b: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  out[0] = a[0] - b[0];
  out[1] = a[1] - b[1];
  out[2] = a[2] - b[2];
  return out;
}

export function vec3Scale(a: ReadonlyVec3, s: number, out: Vec3 = [0, 0, 0]): Vec3 {
  out[0] = a[0] * s;
  out[1] = a[1] * s;
  out[2] = a[2] * s;
  return out;
}

export function vec3AddScaled(a: ReadonlyVec3, b: ReadonlyVec3, s: number, out: Vec3 = [0, 0, 0]): Vec3 {
  out[0] = a[0] + b[0] * s;
  out[1] = a[1] + b[1] * s;
  out[2] = a[2] + b[2] * s;
  return out;
}

export function vec3Dot(a: ReadonlyVec3, b: ReadonlyVec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function vec3Cross(a: ReadonlyVec3, b: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  const ax = a[0], ay = a[1], az = a[2];
  const bx = b[0], by = b[1], bz = b[2];
  out[0] = ay * bz - az * by;
  out[1] = az * bx - ax * bz;
  out[2] = ax * by - ay * bx;
  return out;
}

export function vec3LenSq(a: ReadonlyVec3): number {
  return a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
}

export function vec3Len(a: ReadonlyVec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function vec3DistSq(a: ReadonlyVec3, b: ReadonlyVec3): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return dx * dx + dy * dy + dz * dz;
}

export function vec3Dist(a: ReadonlyVec3, b: ReadonlyVec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function vec3Normalize(a: ReadonlyVec3, out: Vec3 = [0, 0, 0], fallback: ReadonlyVec3 = [0, 1, 0]): Vec3 {
  const len = Math.hypot(a[0], a[1], a[2]);
  if (!Number.isFinite(len) || len < 1e-12) {
    out[0] = fallback[0];
    out[1] = fallback[1];
    out[2] = fallback[2];
    return out;
  }
  const inv = 1 / len;
  out[0] = a[0] * inv;
  out[1] = a[1] * inv;
  out[2] = a[2] * inv;
  return out;
}

export function vec3Lerp(a: ReadonlyVec3, b: ReadonlyVec3, t: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const u = 1 - t;
  out[0] = a[0] * u + b[0] * t;
  out[1] = a[1] * u + b[1] * t;
  out[2] = a[2] * u + b[2] * t;
  return out;
}

export function vec3ProjectOnPlane(v: ReadonlyVec3, planeNormal: ReadonlyVec3, out: Vec3 = [0, 0, 0]): Vec3 {
  const nLenSq = vec3LenSq(planeNormal);
  if (nLenSq < 1e-15) return vec3Clone(v, out);
  const scale = vec3Dot(v, planeNormal) / nLenSq;
  out[0] = v[0] - planeNormal[0] * scale;
  out[1] = v[1] - planeNormal[1] * scale;
  out[2] = v[2] - planeNormal[2] * scale;
  return out;
}

export function vec3ClampMag(v: ReadonlyVec3, maxLen: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const len = vec3Len(v);
  if (len <= maxLen || len < 1e-12) return vec3Clone(v, out);
  return vec3Scale(v, maxLen / len, out);
}

export function isFiniteVec3(v: ReadonlyVec3): boolean {
  return Number.isFinite(v[0]) && Number.isFinite(v[1]) && Number.isFinite(v[2]);
}

export function sanitizeVec3(v: ReadonlyVec3, fallback: ReadonlyVec3 = VEC3_ZERO, out: Vec3 = [0, 0, 0]): Vec3 {
  if (!isFiniteVec3(v)) return vec3Clone(fallback, out);
  return vec3Clone(v, out);
}

export function angleBetweenVec3(a: ReadonlyVec3, b: ReadonlyVec3): number {
  const la = vec3Len(a);
  const lb = vec3Len(b);
  if (la < 1e-12 || lb < 1e-12) return 0;
  const c = Math.max(-1, Math.min(1, vec3Dot(a, b) / (la * lb)));
  return Math.acos(c);
}
