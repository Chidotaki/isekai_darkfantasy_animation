import { type ReadonlyQuat, quatAngularVelocity } from './quat.js';
import { type ReadonlyVec3, type Vec3, vec3Len } from './vec3.js';

export interface ScalarKinematics {
  readonly values: Float64Array;
  readonly velocity: Float64Array;
  readonly acceleration: Float64Array;
  readonly jerk: Float64Array;
}

export interface SpatialKinematics {
  readonly speed: Float64Array;
  readonly acceleration: Float64Array;
  readonly jerk: Float64Array;
}

export function computeScalarKinematics(values: ArrayLike<number>, dt: number): ScalarKinematics {
  const n = values.length;
  const vals = new Float64Array(n);
  const vel = new Float64Array(n);
  const acc = new Float64Array(n);
  const jerk = new Float64Array(n);
  const safeDt = Math.max(1e-9, dt);

  for (let i = 0; i < n; i++) {
    const v = values[i] ?? 0;
    vals[i] = Number.isFinite(v) ? v : 0;
  }
  for (let i = 1; i < n; i++) vel[i] = (vals[i]! - vals[i - 1]!) / safeDt;
  if (n > 1) vel[0] = vel[1]!;

  for (let i = 1; i < n; i++) acc[i] = (vel[i]! - vel[i - 1]!) / safeDt;
  if (n > 2) acc[0] = acc[1]!;

  for (let i = 2; i < n; i++) jerk[i] = (acc[i]! - acc[i - 1]!) / safeDt;
  return { values: vals, velocity: vel, acceleration: acc, jerk };
}

export function computePositionKinematics(positions: readonly ReadonlyVec3[], dt: number): SpatialKinematics {
  const n = positions.length;
  const speed = new Float64Array(n);
  const acc = new Float64Array(n);
  const jerk = new Float64Array(n);
  const velVec: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);
  const accVec: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);
  const safeDt = Math.max(1e-9, dt);

  for (let i = 1; i < n; i++) {
    const p0 = positions[i - 1]!;
    const p1 = positions[i]!;
    const vx = (p1[0] - p0[0]) / safeDt;
    const vy = (p1[1] - p0[1]) / safeDt;
    const vz = (p1[2] - p0[2]) / safeDt;
    velVec[i] = [vx, vy, vz];
    speed[i] = Math.hypot(vx, vy, vz);
  }
  for (let i = 1; i < n; i++) {
    const ax = (velVec[i]![0] - velVec[i - 1]![0]) / safeDt;
    const ay = (velVec[i]![1] - velVec[i - 1]![1]) / safeDt;
    const az = (velVec[i]![2] - velVec[i - 1]![2]) / safeDt;
    accVec[i] = [ax, ay, az];
    acc[i] = Math.hypot(ax, ay, az);
  }
  for (let i = 2; i < n; i++) {
    const jx = (accVec[i]![0] - accVec[i - 1]![0]) / safeDt;
    const jy = (accVec[i]![1] - accVec[i - 1]![1]) / safeDt;
    const jz = (accVec[i]![2] - accVec[i - 1]![2]) / safeDt;
    jerk[i] = Math.hypot(jx, jy, jz);
  }
  return { speed, acceleration: acc, jerk };
}

export function computeQuaternionKinematics(quats: readonly ReadonlyQuat[], dt: number): SpatialKinematics {
  const n = quats.length;
  const speed = new Float64Array(n);
  const acc = new Float64Array(n);
  const jerk = new Float64Array(n);
  const omegas: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);
  const alphas: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);
  const safeDt = Math.max(1e-9, dt);

  for (let i = 1; i < n; i++) {
    const w = quatAngularVelocity(quats[i - 1]!, quats[i]!, safeDt);
    omegas[i] = w;
    speed[i] = vec3Len(w);
  }
  for (let i = 1; i < n; i++) {
    const ax = (omegas[i]![0] - omegas[i - 1]![0]) / safeDt;
    const ay = (omegas[i]![1] - omegas[i - 1]![1]) / safeDt;
    const az = (omegas[i]![2] - omegas[i - 1]![2]) / safeDt;
    alphas[i] = [ax, ay, az];
    acc[i] = Math.hypot(ax, ay, az);
  }
  for (let i = 2; i < n; i++) {
    const jx = (alphas[i]![0] - alphas[i - 1]![0]) / safeDt;
    const jy = (alphas[i]![1] - alphas[i - 1]![1]) / safeDt;
    const jz = (alphas[i]![2] - alphas[i - 1]![2]) / safeDt;
    jerk[i] = Math.hypot(jx, jy, jz);
  }
  return { speed, acceleration: acc, jerk };
}
