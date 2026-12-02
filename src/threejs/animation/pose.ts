import {Euler, Quaternion, Vector3} from 'three';

export type Vec = [number, number, number];
export const joints = ['hips', 'torso', 'neck', 'head', 'shoulderL', 'shoulderR',
  'upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'handL', 'handR',
  'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR'] as const;
export type Joint = typeof joints[number];
export type Pose = {root: Vec; yaw: number; height: number; rotations: Record<Joint, Quaternion>};
export type RotationKey = {time: number; rotation: Vec};
export type Action = {name: string; duration: number; loop?: boolean; tracks: Partial<Record<Joint, {time: number; q: Quaternion}[]>>};
export type VecKey = {time: number; value: Vec};

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (v: number) => {const t = clamp(v); return t * t * (3 - 2 * t);};
export const beat = (time: number, start: number, end: number) => smooth((time - start) / (end - start));
export const q = (v: Vec) => new Quaternion().setFromEuler(new Euler(...v));
export const v = (value: Vec) => new Vector3(...value);
export const tuple = (value: Vector3): Vec => [value.x, value.y, value.z];
export const neutralPose = (): Pose => ({root: [0, 0, 0], yaw: 0, height: .85,
  rotations: Object.fromEntries(joints.map(j => [j, new Quaternion()])) as Pose['rotations']});

/** Compile authored Euler keys once; evaluate shortest-arc quaternions at absolute time. */
export const action = (name: string, duration: number, tracks: Partial<Record<Joint, RotationKey[]>>, loop = false): Action => ({
  name, duration, loop, tracks: Object.fromEntries(Object.entries(tracks).map(([joint, keys]) =>
    [joint, keys.map(k => ({time: k.time, q: q(k.rotation)}))])),
});

export function sampleAction(pose: Pose, clip: Action, time: number, weight = 1) {
  const t = clip.loop ? ((time % clip.duration) + clip.duration) % clip.duration : Math.max(0, Math.min(time, clip.duration));
  for (const joint of joints) {
    const keys = clip.tracks[joint];
    if (!keys) continue;
    const right = keys.findIndex(k => k.time > t);
    let value: Quaternion;
    if (right === 0) value = keys[0].q;
    else if (right === -1) value = keys[keys.length - 1].q;
    else {
      const a = keys[right - 1], b = keys[right];
      value = a.q.clone().slerp(b.q, smooth((t - a.time) / (b.time - a.time)));
    }
    pose.rotations[joint].slerp(value, clamp(weight));
  }
  return pose;
}

export function vectorTrack(keys: VecKey[], time: number, continuous = false): Vec {
  const i = keys.findIndex(k => k.time > time);
  if (i === 0) return [...keys[0].value];
  if (i === -1) return [...keys[keys.length - 1].value];
  const a = keys[i - 1], b = keys[i], dt = b.time - a.time;
  const t = (time - a.time) / dt;
  if (!continuous) return tuple(v(a.value).lerp(v(b.value), smooth(t)));
  // Cubic Hermite root path: shared tangents keep velocity continuous across footsteps.
  const prev = keys[Math.max(0, i - 2)], next = keys[Math.min(keys.length - 1, i + 1)];
  return a.value.map((value, axis) => {
    const m0 = i === 1 || a.value[axis] === prev.value[axis] || a.value[axis] === b.value[axis] ? 0 : (b.value[axis] - prev.value[axis]) / (b.time - prev.time);
    const m1 = i === keys.length - 1 || b.value[axis] === next.value[axis] || a.value[axis] === b.value[axis] ? 0 : (next.value[axis] - a.value[axis]) / (next.time - a.time);
    return (2*t*t*t - 3*t*t + 1)*value + (t*t*t - 2*t*t + t)*dt*m0
      + (-2*t*t*t + 3*t*t)*b.value[axis] + (t*t*t - t*t)*dt*m1;
  }) as Vec;
}

/** Analytic two-bone IK; pole fixes the bend plane. All inputs use the joint parent's space. */
export function twoBone(target: Vector3, pole: Vector3, upper: number, lower: number) {
  const requested = target.length();
  const distance = Math.max(Math.abs(upper - lower) + .0001, Math.min(upper + lower - .0001, requested));
  const axis = target.clone().normalize();
  const bend = pole.clone().addScaledVector(axis, -pole.dot(axis));
  if (bend.lengthSq() < .00001) bend.set(0, 0, 1).addScaledVector(axis, -axis.z);
  bend.normalize();
  const along = (upper*upper - lower*lower + distance*distance) / (2*distance);
  const knee = axis.clone().multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, upper*upper - along*along)));
  const down = new Vector3(0, -1, 0);
  const a = new Quaternion().setFromUnitVectors(down, knee.clone().normalize());
  const lowerWorld = new Quaternion().setFromUnitVectors(down, axis.multiplyScalar(distance).sub(knee).normalize());
  return {upper: a, lower: a.clone().invert().multiply(lowerWorld), end: lowerWorld, requested, distance};
}

export const dimensions = {thigh: .39, shin: .43, upperArm: .25, forearm: .24, ankle: .103};
export type Foot = {position: Vec; yaw: number; pitch: number; planted: boolean};

export function plantLegs(pose: Pose, feet: [Foot, Foot]) {
  const rootQ = q([0, pose.yaw, 0]);
  const hipQ = rootQ.clone().multiply(pose.rotations.hips);
  for (const [i, side] of (['L', 'R'] as const).entries()) {
    const hipOffset = new Vector3(i ? .105 : -.105, -.012, 0);
    const target = v(feet[i].position).sub(v(pose.root)).sub(new Vector3(0, pose.height, 0))
      .applyQuaternion(hipQ.clone().invert()).sub(hipOffset);
    const solved = twoBone(target, new Vector3(0, 0, 1), dimensions.thigh, dimensions.shin);
    pose.rotations[`thigh${side}`].copy(solved.upper);
    pose.rotations[`shin${side}`].copy(solved.lower);
    pose.rotations[`foot${side}`].copy(solved.end).invert().multiply(hipQ.clone().invert())
      .multiply(q([0, feet[i].yaw, 0])).multiply(q([feet[i].pitch, 0, 0]));
  }
}

export function reachHand(pose: Pose, side: 'L' | 'R', target: Vec, orientation: Vec, pole: Vec) {
  const shoulder = new Vector3(side === 'L' ? -.235 : .235, .37, 0);
  const shoulderQ = pose.rotations[`shoulder${side}`];
  const solved = twoBone(v(target).sub(shoulder).applyQuaternion(shoulderQ.clone().invert()), v(pole), dimensions.upperArm, dimensions.forearm);
  pose.rotations[`upperArm${side}`].copy(solved.upper);
  pose.rotations[`forearm${side}`].copy(solved.lower);
  pose.rotations[`hand${side}`].copy(solved.end).invert().multiply(shoulderQ.clone().invert()).multiply(q(orientation));
}
