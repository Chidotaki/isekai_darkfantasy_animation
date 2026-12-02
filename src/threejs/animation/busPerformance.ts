import {Vector3} from 'three';
import {actions} from './actions';
import {beat, clamp, dimensions, neutralPose, plantLegs, q, reachHand, sampleAction, smooth, tuple, v, vectorTrack, type Foot, type Pose, type Vec, type VecKey} from './pose';

type Step = {side: 0 | 1; lift: number; land: number; position: Vec; yaw: number; clearance: number};
const ankle = dimensions.ankle;
const startFeet: [Foot, Foot] = [
  {position: [.450, ankle, -2.865], yaw: 0, pitch: 0, planted: true},
  {position: [.620, ankle, -2.865], yaw: 0, pitch: 0, planted: true},
];
const steps: Step[] = [];
const rootKeys: VecKey[] = [{time: 0, value: [.535, 0, -2.865]}, {time: 7.15, value: [.535, 0, -2.865]}];
let feetZ = [-2.865, -2.865];
const approachOffsets = [.12,.34,.58,.85,1.13,1.41,1.69,1.97,2.25,2.53,2.79,3.01,3.18,3.18];
for (let i = 0; i < approachOffsets.length; i++) {
  const side = i % 2 as 0 | 1;
  const z = -2.865 + approachOffsets[i];
  const lift = 7.15 + i * .40;
  steps.push({side, lift, land: lift + .33, position: [side ? .620 : .450, ankle, z], yaw: 0, clearance: .06});
  feetZ[side] = z;
  rootKeys.push({time: lift + .30, value: [.535, 0, (feetZ[0] + feetZ[1]) / 2]});
}
const stopZ = (feetZ[0] + feetZ[1]) / 2;
rootKeys.push({time: 13, value: [.535, 0, stopZ]}, {time: 23.9, value: [.535, 0, stopZ]});

const footAtYaw = (side: 0 | 1, yaw: number): Vec => tuple(new Vector3(side ? .085 : -.085, 0, 0)
  .applyQuaternion(q([0, yaw, 0])).add(new Vector3(.535, ankle, stopZ)));
// Feet change orientation ONLY during lifted steps; supporting soles remain world-locked.
steps.push(
  {side: 0, lift: 12.85, land: 13.27, position: footAtYaw(0, -1.05), yaw: -1.05, clearance: .055},
  {side: 1, lift: 13.38, land: 13.83, position: footAtYaw(1, -1.05), yaw: -1.05, clearance: .055},
  {side: 0, lift: 22.3, land: 22.77, position: footAtYaw(0, -2.05), yaw: -2.05, clearance: .065},
  {side: 1, lift: 22.88, land: 23.35, position: footAtYaw(1, -Math.PI), yaw: -Math.PI, clearance: .065},
  {side: 0, lift: 23.46, land: 23.91, position: footAtYaw(0, -Math.PI), yaw: -Math.PI, clearance: .055},
);
feetZ = [stopZ, stopZ];
const departureOffsets = [.12,.34,.60,.88,1.16,1.44,1.72,2,2.28,2.56,2.82,3.04,3.24,3.24];
for (let i = 0; i < departureOffsets.length; i++) {
  const side = i % 2 as 0 | 1;
  const z = stopZ - departureOffsets[i];
  const lift = 23.95 + i * .40;
  steps.push({side, lift, land: lift + .33, position: [side ? .450 : .620, ankle, z], yaw: -Math.PI, clearance: .06});
  feetZ[side] = z;
  rootKeys.push({time: lift + .30, value: [.535, 0, (feetZ[0] + feetZ[1]) / 2]});
}
rootKeys.push({time: 29.7, value: [.535, 0, feetZ[0]]}, {time: 30, value: [.535, 0, feetZ[0]]});

export function sampleFeet(time: number): [Foot, Foot] {
  return startFeet.map((initial, side) => {
    let foot: Foot = {...initial, position: [...initial.position]};
    for (const step of steps) {
      if (step.side !== side || time < step.lift) continue;
      if (time >= step.land) {foot = {position: [...step.position], yaw: step.yaw, pitch: 0, planted: true}; continue;}
      const u = clamp((time - step.lift) / (step.land - step.lift));
      const position = v(foot.position).lerp(v(step.position), smooth(u));
      position.y += step.clearance * 16 * u*u * (1-u)*(1-u);
      return {position: tuple(position), yaw: foot.yaw + (step.yaw - foot.yaw) * smooth(u),
        pitch: -.12 * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u), planted: false};
    }
    return foot;
  }) as [Foot, Foot];
}

export const blinkAt = (time: number, times: number[]) => Math.max(0, ...times.map(t => {
  const d = (time - t) / .105;
  return Math.abs(d) < 1 ? 1 - Math.abs(d) : 0;
}));
const pulse = (t: number, start: number, peak: number, end: number) => beat(t, start, peak) * (1 - beat(t, peak, end));
export type Performance = {pose: Pose; feet: [Foot, Foot]; blink: number; gaze: number; mouth: number; thumb: number};

export function classmatePerformance(time: number): Performance {
  const pose = neutralPose();
  pose.root = vectorTrack(rootKeys, time, true);
  // No overshooting during the long stationary conversation hold.
  if (time >= 12.99 && time <= 23.9) pose.root = [.535, 0, stopZ];
  // Root follows the two/three lifted turn steps instead of swivelling continuously over locked feet.
  pose.yaw = -.55*beat(time,12.85,13.32) -.50*beat(time,13.38,13.88)
    - .90*beat(time,22.3,22.82) -.72*beat(time,22.88,23.40) -(Math.PI-2.67)*beat(time,23.46,23.94);
  sampleAction(pose, actions.idle, time + .7);
  // Slightly bent elbows keep the hands ahead of the thighs in the narrow aisle.
  pose.rotations.forearmL.copy(q([-.32, 0, 0]));
  pose.rotations.forearmR.copy(q([-.32, 0, 0]));
  pose.rotations.upperArmL.copy(q([-.10,0,.10]));
  pose.rotations.upperArmR.copy(q([-.10,0,-.10]));
  const approach = beat(time, 7.05, 7.70) * (1 - beat(time, 11.65, 12.75));
  const depart = beat(time, 23.8, 24.5) * (1 - beat(time, 28.25, 29.5));
  sampleAction(pose, actions.walk, time - 7.15, approach);
  sampleAction(pose, actions.walk, time - 23.95, depart);
  if (time >= 12.0 && time < 13.6) sampleAction(pose, actions.stop, time - 12.0, beat(time, 12.0, 12.7)*(1-beat(time,13.25,13.6)));
  if (time >= 12.55 && time < 14.35) sampleAction(pose, actions.turn, time - 12.55);
  if (time >= 14 && time < 20.4) pose.rotations.head.slerp(q([.045, -.17, 0]),beat(time,14,14.65));
  pose.rotations.torso.multiply(q([0,-.045*beat(time,14,14.65)*(1-beat(time,20.4,21)),0]));
  if (time >= 15 && time <= 17.5) sampleAction(pose, actions.gesture, time - 15);
  if (time >= 18.2 && time < 20.4) pose.rotations.head.multiply(q([pulse(time,18.3,18.65,19.2)*.045, 0, 0]));
  if (time >= 20.4 && time < 22.7) sampleAction(pose, actions.lookAround, time - 20.4, 1-beat(time,22.3,22.7));
  if (time >= 22.3 && time < 24.1) sampleAction(pose, actions.turn, time - 22.3, beat(time,22.3,22.7));
  if (time >= 28.25) sampleAction(pose, actions.stop, time - 28.25, beat(time, 28.25, 29.0));
  const feet = sampleFeet(time);
  // Transfer weight toward the supporting foot, with a small double-support pause.
  const support = feet[0].planted && !feet[1].planted ? 0 : feet[1].planted && !feet[0].planted ? 1 : -1;
  const lift = Math.max(feet[0].position[1] - ankle, feet[1].position[1] - ankle);
  if (support !== -1) pose.root[0] += (feet[support].position[0] - .535) * .24 * Math.sin(clamp(lift / .06) * Math.PI / 2);
  // Lower pelvis only as needed for the planted leg's reach, never stretch a bone.
  pose.height = .915;
  for (const [i, foot] of feet.entries()) {
    const hip = new Vector3(i ? .105 : -.105, 0, 0).applyQuaternion(q([0, pose.yaw, 0])).add(v(pose.root));
    const dx = foot.position[0] - hip.x, dz = foot.position[2] - hip.z;
    pose.height = Math.min(pose.height, foot.position[1] + .012 + Math.sqrt(Math.max(.1, .805**2 - dx*dx - dz*dz)));
  }
  plantLegs(pose, feet);
  return {pose, feet, blink: blinkAt(time, [2.1, 6.2, 12.55, 14.7, 18, 21.2, 25.8, 29.4]), gaze: 0,
    mouth: pulse(time,15.4,15.55,15.78)*.7 + pulse(time,15.9,16.04,16.2)*.45 + pulse(time,16.35,16.5,16.72)*.65, thumb: 0};
}

export function yuuPerformance(time: number): Performance {
  const pose = neutralPose();
  pose.root = [-.67, 0, .055]; pose.height = .548;
  sampleAction(pose, actions.sit, 0);
  sampleAction(pose, actions.idle, time, .25);
  const notice = beat(time, 10.8, 12.5);
  const returnPhone = beat(time, 26.1, 28.3);
  if (time >= 10.8) sampleAction(pose, actions.lookUp, time - 10.8, 1 - returnPhone);
  if (time >= 18 && time < 19.5) sampleAction(pose, actions.react, time - 18);
  const watch = beat(time, 22.7, 24.6) * (1 - returnPhone);
  pose.rotations.head.multiply(q([-.01 * watch, .12 * watch, 0]));
  pose.rotations.torso.multiply(q([0, .12 * watch, 0]));
  const reply = pulse(time, 18.1, 18.55, 19.4);
  const lower = notice * (1 - returnPhone);
  reachHand(pose, 'R', [.171, .205 - lower * .065, .325 + lower * .018], [-.31 + lower * .20, -.04, -.08], [.4, -.2, .1]);
  reachHand(pose, 'L', [-.165, .033 + reply * .055, .28 + reply * .025], [-1.25 - reply * .25, -.12, -.14 - reply * .12], [-.4, -.1, .10]);
  const feet: [Foot, Foot] = [-1, 1].map(s => ({position: [-.67 + s * .105, ankle, .44] as Vec, yaw: 0, pitch: 0, planted: true})) as [Foot, Foot];
  plantLegs(pose, feet);
  return {pose, feet, blink: blinkAt(time,[2.65,6.1,10.95,14.2,17.9,21.4,25.2,27.1,29.2]),
    gaze: beat(time,10.5,10.9)*(1-returnPhone) + watch*.3,
    mouth: pulse(time,18.3,18.43,18.65)*.5,
    thumb: pulse(time,.7,1.1,1.45) + pulse(time,4.1,4.45,4.8) + pulse(time,29,29.3,29.6)};
}

// Historical exported sampler name stays compatible; the scene identifies him as Kairyu.
export const kairyuPerformance = classmatePerformance;

export const contactPlan = {steps, startFeet, rootKeys};
