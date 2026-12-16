import { type AnimationClip, type BoneCurveTrack } from '../composition/layers.js';
import { AnimCurve, type CurveKeyframe, makeKeyframe } from '../curves/curve.js';
import { type FootContactInterval } from '../footplant/footPlant.js';
import { quinticStep } from '../ik/temporalIk.js';
import { type Vec3 } from '../math/vec3.js';
import { MC_PX, type VoxelBoneName } from '../rig/voxelRig.js';
import { type CalibratedPresetPoseId, buildCalibratedStaticPose } from './poseLibrary.js';
import {
  type CombatMotionState,
  type GuardLineId,
  type MartialPoseChannels,
  blendPoseChannels,
  buildGroundedStanceLegs,
  buildReferencePosture,
  createInitialCombatState,
} from './stateMachine.js';

export const COMBAT_PRIMITIVE_KINDS = [
  'guard',
  'advance',
  'retreat',
  'sidestep',
  'anticipation',
  'horizontalSlash',
  'verticalSlash',
  'diagonalSlash',
  'thrust',
  'block',
  'highParry',
  'lowParry',
  'deflection',
  'dodge',
  'weaponClash',
  'recoil',
  'stagger',
  'counterattack',
  'disengage',
  'recovery',
] as const;

export type CombatPrimitiveKind = (typeof COMBAT_PRIMITIVE_KINDS)[number];

export interface CombatPrimitiveParams {
  readonly kind: CombatPrimitiveKind;
  readonly startTime?: number;
  readonly duration: number;
  readonly intensity?: number; // 0.3..1.5
  readonly side?: 'L' | 'R';
  readonly strideM?: number;
  readonly yawRad?: number;
  readonly scale?: number;
  /** Incoming state from preceding action (enables state-aware non-resetting composition!). */
  readonly inState?: CombatMotionState;
  /** Lookahead to next scheduled primitive kind for seamless partial/interrupted recovery. */
  readonly nextKind?: CombatPrimitiveKind;
  /** Optional calibrated static pose preset for neutral standing, relaxed weapon hold, or calibrated guard. */
  readonly posePreset?: CalibratedPresetPoseId;
}

export interface GeneratedCombatPrimitive {
  readonly kind: CombatPrimitiveKind;
  readonly clip: AnimationClip;
  readonly footContacts: readonly FootContactInterval[];
  readonly rootDisplacementLocal: Vec3;
  readonly impactLocalTimes: readonly number[];
  readonly outState: CombatMotionState;
  /** Normalized [0..1] -> [0..1] root progression cadence matching actual foot push-off & landing! */
  readonly rootProgressAt: (u: number) => number;
}

interface PosePoint extends Partial<MartialPoseChannels> {
  readonly u: number;
  readonly artisticBreak?: boolean;
}

function buildTracksFromKeyframes(dur: number, points: readonly PosePoint[], scale = 1.0): BoneCurveTrack[] {
  const s = scale * MC_PX;
  const hipsRestY = 12 * s;
  const boneMap = new Map<
    VoxelBoneName,
    {
      px: CurveKeyframe[];
      py: CurveKeyframe[];
      pz: CurveKeyframe[];
      rx: CurveKeyframe[];
      ry: CurveKeyframe[];
      rz: CurveKeyframe[];
    }
  >();

  const ensure = (b: VoxelBoneName) => {
    let entry = boneMap.get(b);
    if (!entry) {
      entry = { px: [], py: [], pz: [], rx: [], ry: [], rz: [] };
      boneMap.set(b, entry);
    }
    return entry;
  };

  const pushRot = (b: VoxelBoneName, t: number, v: [number, number, number] | undefined, ab?: boolean): void => {
    if (!v) return;
    const e = ensure(b);
    const mode = ab ? 'free' : 'clamped';
    e.rx.push(makeKeyframe(t, v[0], { inTangentMode: mode, outTangentMode: mode, artisticBreak: ab }));
    e.ry.push(makeKeyframe(t, v[1], { inTangentMode: mode, outTangentMode: mode, artisticBreak: ab }));
    e.rz.push(makeKeyframe(t, v[2], { inTangentMode: mode, outTangentMode: mode, artisticBreak: ab }));
  };

  for (const pt of points) {
    const t = Math.max(0, Math.min(dur, pt.u * dur));
    if (pt.hipsPos) {
      const e = ensure('Hips');
      const mode = pt.artisticBreak ? 'free' : 'clamped';
      e.px.push(makeKeyframe(t, pt.hipsPos[0] * scale, { inTangentMode: mode, outTangentMode: mode, artisticBreak: pt.artisticBreak }));
      e.py.push(makeKeyframe(t, hipsRestY + pt.hipsPos[1] * scale, { inTangentMode: mode, outTangentMode: mode, artisticBreak: pt.artisticBreak }));
      e.pz.push(makeKeyframe(t, pt.hipsPos[2] * scale, { inTangentMode: mode, outTangentMode: mode, artisticBreak: pt.artisticBreak }));
    }
    pushRot('Hips', t, pt.hipsRot, pt.artisticBreak);
    pushRot('Spine', t, pt.spineRot, pt.artisticBreak);
    pushRot('Chest', t, pt.chestRot, pt.artisticBreak);
    pushRot('Head', t, pt.headRot, pt.artisticBreak);
    pushRot('UpperArm_R', t, pt.armR, pt.artisticBreak);
    pushRot('Forearm_R', t, pt.forearmR, pt.artisticBreak);
    pushRot('Hand_R', t, pt.handR, pt.artisticBreak);
    pushRot('UpperArm_L', t, pt.armL, pt.artisticBreak);
    pushRot('Forearm_L', t, pt.forearmL, pt.artisticBreak);
    pushRot('Thigh_R', t, pt.thighR, pt.artisticBreak);
    pushRot('Calf_R', t, pt.calfR, pt.artisticBreak);
    pushRot('Thigh_L', t, pt.thighL, pt.artisticBreak);
    pushRot('Calf_L', t, pt.calfL, pt.artisticBreak);
  }

  const tracks: BoneCurveTrack[] = [];
  for (const [bone, e] of boneMap) {
    const tObj: {
      bone: VoxelBoneName;
      posX?: AnimCurve;
      posY?: AnimCurve;
      posZ?: AnimCurve;
      rotX?: AnimCurve;
      rotY?: AnimCurve;
      rotZ?: AnimCurve;
    } = { bone };
    if (e.px.length > 0) tObj.posX = new AnimCurve({ id: `${bone}.px`, keyframes: e.px });
    if (e.py.length > 0) tObj.posY = new AnimCurve({ id: `${bone}.py`, keyframes: e.py });
    if (e.pz.length > 0) tObj.posZ = new AnimCurve({ id: `${bone}.pz`, keyframes: e.pz });
    if (e.rx.length > 0) tObj.rotX = new AnimCurve({ id: `${bone}.rx`, keyframes: e.rx });
    if (e.ry.length > 0) tObj.rotY = new AnimCurve({ id: `${bone}.ry`, keyframes: e.ry });
    if (e.rz.length > 0) tObj.rotZ = new AnimCurve({ id: `${bone}.rz`, keyframes: e.rz });
    tracks.push(tObj);
  }
  return tracks;
}

/** Single-step root progression cadence: push-off [0..0.12] -> swing drive [0.12..0.86] -> settle [0.86..1]. */
function singleStepProgress(uRaw: number): number {
  const u = Math.max(0, Math.min(1, uRaw));
  if (u <= 0.10) return 0.03 * quinticStep(u / 0.10);
  if (u <= 0.88) return 0.03 + 0.94 * quinticStep((u - 0.10) / 0.78);
  return 0.97 + 0.03 * quinticStep((u - 0.88) / 0.12);
}

/** Multi-step root progression cadence across `numSteps` alternating strides. */
function multiStepProgress(uRaw: number, numSteps: number): number {
  const u = Math.max(0, Math.min(1, uRaw));
  const scaled = u * numSteps;
  const idx = Math.min(numSteps - 1, Math.floor(scaled));
  const localU = scaled - idx;
  return (idx + singleStepProgress(localU)) / numSteps;
}

/**
 * Synthesizes `numSteps` real alternating grounded steps with 100% single/double support coverage
 * (at least one foot ALWAYS locked on floor supporting Center of Mass!), lateral pelvis shift over
 * the stance leg, hip-shoulder counter-rotation, and clean low martial foot lift.
 */
function buildAlternatingLocomotion(opts: {
  inState: CombatMotionState;
  startT: number;
  dur: number;
  directionSign: 1 | -1; // +1 advance, -1 retreat
  totalDistM: number;
  intensity: number;
}): {
  points: PosePoint[];
  contacts: FootContactInterval[];
  outLeadFoot: 'L' | 'R';
  outPose: MartialPoseChannels;
  numSteps: number;
} {
  const { inState, startT, dur, directionSign, totalDistM } = opts;
  const numSteps = dur >= 1.35 || Math.abs(totalDistM) >= 0.72 ? (dur >= 2.35 || Math.abs(totalDistM) >= 1.25 ? 3 : 2) : 1;
  const stepDur = dur / numSteps;
  const points: PosePoint[] = [{ u: 0.0, ...inState.pose }];
  const contacts: FootContactInterval[] = [];

  let curLead = inState.leadFoot;
  const targetGuardLine: GuardLineId =
    inState.guardLine === 'alber_low_follow' || inState.guardLine === 'braced_recoil'
      ? inState.style === 'crimson_rival'
        ? 'vom_tag_high'
        : 'pflug_mid'
      : inState.guardLine;

  let lastPose = inState.pose;

  for (let s = 0; s < numSteps; s++) {
    const u0 = s / numSteps;
    const uSpan = 1 / numSteps;
    const t0 = startT + s * stepDur;
    // Pass-step alternating mechanics:
    // Advancing: stanceFoot is current leadFoot, rear foot swings forward past it to become new leadFoot!
    // Retreating: stanceFoot is current rearFoot, front foot steps back behind it to flip leadFoot!
    const stanceFoot: 'L' | 'R' = directionSign > 0 ? curLead : curLead === 'L' ? 'R' : 'L';
    const swingFoot: 'L' | 'R' = stanceFoot === 'L' ? 'R' : 'L';
    const nextLead: 'L' | 'R' = directionSign > 0 ? swingFoot : stanceFoot;

    // Stance foot stays 100% locked from step start through touchdown of swing foot, overlapping cleanly (`0.12 + 0.06 = 0.18 * stepDur` double-support) with next step!
    contacts.push({
      foot: stanceFoot,
      startTime: s === 0 ? t0 : t0 - 0.12 * stepDur,
      endTime: s === numSteps - 1 ? t0 + stepDur : t0 + 0.94 * stepDur,
      blendIn: 0.08,
      blendOut: 0.14,
    });
    // Swing foot pushes off briefly at `[t0 .. t0 + 0.14 * stepDur]` on step 0, swings cleanly, and lands at `t0 + 0.80 * stepDur`!
    if (s === 0) {
      contacts.push({
        foot: swingFoot,
        startTime: t0,
        endTime: t0 + 0.16 * stepDur,
        blendIn: 0.04,
        blendOut: 0.14,
      });
    }
    if (s === numSteps - 1) {
      contacts.push({
        foot: swingFoot,
        startTime: t0 + 0.80 * stepDur,
        endTime: t0 + stepDur,
        blendIn: 0.11,
        blendOut: 0.14,
      });
    }

    // Lateral CoM shift over stance foot (+X is L, -X is R).
    // Right-handed VoxelRig convention: ry < 0 puts Left (+X) hip forward, ry > 0 puts Right (-X) hip forward!
    const stanceLat = stanceFoot === 'L' ? 0.036 : -0.036;
    const stanceHipYaw = stanceFoot === 'L' ? -0.18 : 0.18;
    const baseGuard = buildReferencePosture(targetGuardLine, nextLead, inState.style);

    // Phase 1 (local 0.22): Push-off & CoM shift onto stance leg
    const pushLegs =
      stanceFoot === 'L'
        ? {
            thighL: [-0.46, 0.08, 0.06] as [number, number, number],
            calfL: [0.64, 0, 0] as [number, number, number],
            thighR: [0.22, -0.10, -0.05] as [number, number, number],
            calfR: [0.58, 0, 0] as [number, number, number],
          }
        : {
            thighR: [-0.46, -0.08, -0.06] as [number, number, number],
            calfR: [0.64, 0, 0] as [number, number, number],
            thighL: [0.22, 0.10, 0.05] as [number, number, number],
            calfL: [0.58, 0, 0] as [number, number, number],
          };

    points.push({
      u: u0 + 0.22 * uSpan,
      ...baseGuard,
      ...pushLegs,
      hipsPos: [stanceLat, -0.086, 0.02 * directionSign],
      hipsRot: [0.08 * directionSign, stanceHipYaw, stanceFoot === 'L' ? -0.03 : 0.03],
      spineRot: [0.12 + 0.03 * directionSign, -stanceHipYaw * 0.35, 0],
      chestRot: [0.10 + 0.02 * directionSign, -stanceHipYaw * 0.45, 0],
      headRot: [-0.13, -stanceHipYaw * 0.18, 0],
      armR: [baseGuard.armR[0] - 0.04, baseGuard.armR[1] + 0.03 * (stanceFoot === 'L' ? 1 : -1), baseGuard.armR[2]],
      handR: [baseGuard.handR[0] - 0.03, baseGuard.handR[1], baseGuard.handR[2]],
    });

    // Phase 2 (local 0.54): Mid-swing — swing knee lifts forward cleanly (~6cm foot clearance) while stance knee drives CoM
    const swingThighPitch = directionSign > 0 ? -0.64 : 0.14;
    const swingCalfFlex = directionSign > 0 ? 0.82 : 0.72;
    const stanceMidThigh = directionSign > 0 ? 0.06 : -0.34;
    const stanceMidCalf = 0.36;

    const midLegs =
      swingFoot === 'L'
        ? {
            thighL: [swingThighPitch, 0.08, 0.06] as [number, number, number],
            calfL: [swingCalfFlex, 0, 0] as [number, number, number],
            thighR: [stanceMidThigh, -0.10, -0.06] as [number, number, number],
            calfR: [stanceMidCalf, 0, 0] as [number, number, number],
          }
        : {
            thighR: [swingThighPitch, -0.08, -0.06] as [number, number, number],
            calfR: [swingCalfFlex, 0, 0] as [number, number, number],
            thighL: [stanceMidThigh, 0.10, 0.06] as [number, number, number],
            calfL: [stanceMidCalf, 0, 0] as [number, number, number],
          };

    const swingHipYaw = -stanceHipYaw * 0.55;
    points.push({
      u: u0 + 0.54 * uSpan,
      ...baseGuard,
      ...midLegs,
      hipsPos: [stanceLat * 0.8, -0.056, 0.03 * directionSign],
      hipsRot: [0.06, swingHipYaw, stanceFoot === 'L' ? -0.02 : 0.02],
      spineRot: [0.11, -swingHipYaw * 0.35, 0],
      chestRot: [0.09, -swingHipYaw * 0.45, 0],
      headRot: [-0.12, -swingHipYaw * 0.18, 0],
      armR: [baseGuard.armR[0] + 0.04, baseGuard.armR[1], baseGuard.armR[2] - 0.03],
      armL: [baseGuard.armL[0] - 0.08 * (swingFoot === 'R' ? 1 : -1), baseGuard.armL[1], baseGuard.armL[2]],
    });

    // Phase 3 (local 0.86 & 1.00): Swing foot reaches & plants, weight settles smoothly onto new lead stance
    const settlePose = buildReferencePosture(targetGuardLine, nextLead, inState.style);
    points.push({
      u: u0 + 0.86 * uSpan,
      ...settlePose,
      hipsPos: [settlePose.hipsPos[0], settlePose.hipsPos[1] - 0.016, settlePose.hipsPos[2] + 0.015 * directionSign],
    });
    points.push({
      u: u0 + 1.0 * uSpan,
      ...settlePose,
    });

    curLead = nextLead;
    lastPose = settlePose;
  }

  return { points, contacts, outLeadFoot: curLead, outPose: lastPose, numSteps };
}

/**
 * Generates one of the 20 reusable state-aware, reference-driven whole-body combat primitives.
 * Eliminates mechanical `GUARD_BASE` resets at u=0 and u=1!
 */
export function generateCombatPrimitive(params: CombatPrimitiveParams): GeneratedCombatPrimitive {
  const dur = Math.max(0.15, params.duration);
  const k = Math.max(0.3, Math.min(1.5, params.intensity ?? 1.0));
  const sideSign = params.side === 'L' ? 1 : -1;
  const scale = params.scale ?? 1.0;
  const stride = params.strideM ?? 0.56;
  const startT = params.startTime ?? 0;

  const inState: CombatMotionState = params.inState ?? createInitialCombatState('asakura-yuu');
  const entry = inState.pose;
  const homeLine: GuardLineId = inState.style === 'crimson_rival' ? 'vom_tag_high' : 'pflug_mid';
  const chainsImmediately =
    params.nextKind !== undefined &&
    params.nextKind !== 'guard' &&
    params.nextKind !== 'recovery';

  let points: PosePoint[] = [];
  let contacts: FootContactInterval[] = [];
  let rootDisp: Vec3 = [0, 0, 0];
  let impactTimes: number[] = [];
  let outLeadFoot: 'L' | 'R' = inState.leadFoot;
  let outGuardLine: GuardLineId = inState.guardLine;
  let outWeightOnLead = inState.weightOnLead;
  let outPose: MartialPoseChannels = entry;
  let outMomentum = 0;
  let rootProgressAt: (u: number) => number = singleStepProgress;

  switch (params.kind) {
    case 'guard': {
      // Phase 34 Section 12 Stillness-Friendly Living Stance (also supports `neutral_relaxed_stance` & `relaxed_weapon_hold` presets):
      const targetLine =
        inState.guardLine === 'pflug_mid' || inState.guardLine === 'vom_tag_high' || inState.guardLine === 'ochs_high_parry'
          ? inState.guardLine
          : homeLine;
      const base = params.posePreset
        ? buildCalibratedStaticPose(params.posePreset, inState.leadFoot)
        : buildReferencePosture(targetLine, inState.leadFoot, inState.style);
      const isRelaxed =
        params.posePreset === 'neutral_relaxed_stance' || params.posePreset === 'relaxed_weapon_hold';
      const entryPose = params.posePreset && startT <= 1e-4 ? base : entry;
      const samples = Math.max(6, Math.ceil(dur * 3));
      points = [];
      const phaseOffset = inState.style === 'crimson_rival' ? 1.45 : 0.0;
      const amp = isRelaxed ? 0.65 : 1.0;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const tLocal = u * dur;
        const settleW = i === 0 ? 0 : Math.min(1, quinticStep(Math.min(1, tLocal / Math.min(0.45, dur * 0.4))));
        const settled = blendPoseChannels(entryPose, base, settleW);

        // Single calm unified breathing cycle (0.28 Hz) + staggered chest/head follow (zero Hips Y pumping or knee bounce!)
        const breath = Math.sin(tLocal * Math.PI * 2 * 0.28 + phaseOffset) * amp;
        const poise = Math.sin(tLocal * Math.PI * 2 * 0.28 + phaseOffset - 0.45) * amp;
        const subtleSway = Math.sin(tLocal * Math.PI * 2 * 0.16 + phaseOffset + 0.8) * amp;
        const env = quinticStep(Math.min(1, u / 0.15)) * (i === samples ? 0.6 : 1.0);

        points.push({
          u,
          ...settled,
          hipsPos: [
            settled.hipsPos[0] + subtleSway * 0.0025 * env,
            settled.hipsPos[1] - breath * 0.0012 * env,
            settled.hipsPos[2] + subtleSway * 0.0018 * env,
          ],
          hipsRot: [settled.hipsRot[0], settled.hipsRot[1] + subtleSway * 0.012 * env, settled.hipsRot[2]],
          spineRot: [settled.spineRot[0] - breath * 0.012 * env, settled.spineRot[1] - subtleSway * 0.008 * env, 0],
          chestRot: [settled.chestRot[0] - breath * 0.020 * env, settled.chestRot[1] - subtleSway * 0.010 * env, 0],
          headRot: [settled.headRot[0] + poise * 0.014 * env, settled.headRot[1] + subtleSway * 0.018 * env, 0],
          armR: [settled.armR[0] - poise * 0.018 * env, settled.armR[1] + subtleSway * 0.010 * env, settled.armR[2]],
          forearmR: [settled.forearmR[0] + poise * 0.012 * env, settled.forearmR[1], settled.forearmR[2]],
          handR: [settled.handR[0] + poise * 0.008 * env, settled.handR[1], settled.handR[2]],
          armL: [settled.armL[0] - poise * 0.014 * env, settled.armL[1] - subtleSway * 0.008 * env, settled.armL[2]],
        });
      }
      const lastPt = points[points.length - 1]!;
      outPose = { ...base, hipsPos: lastPt.hipsPos!, chestRot: lastPt.chestRot!, armR: lastPt.armR! };
      outGuardLine = targetLine;
      contacts = [
        { foot: 'L', startTime: startT, endTime: startT + dur },
        { foot: 'R', startTime: startT, endTime: startT + dur },
      ];
      rootProgressAt = (u) => u;
      break;
    }

    case 'advance':
    case 'retreat': {
      const dirSign: 1 | -1 = params.kind === 'advance' ? 1 : -1;
      const sLen = stride * k * dirSign;
      rootDisp = [0, 0, sLen];
      const loco = buildAlternatingLocomotion({
        inState,
        startT,
        dur,
        directionSign: dirSign,
        totalDistM: sLen,
        intensity: k,
      });
      points = loco.points;
      contacts = loco.contacts;
      outLeadFoot = loco.outLeadFoot;
      outPose = loco.outPose;
      outGuardLine = inState.style === 'crimson_rival' ? 'vom_tag_high' : 'pflug_mid';
      outWeightOnLead = dirSign > 0 ? 0.58 : 0.44;
      outMomentum = sLen / dur;
      rootProgressAt = (u) => multiStepProgress(u, loco.numSteps);
      break;
    }

    case 'sidestep': {
      const lat = stride * 0.78 * sideSign * k;
      rootDisp = [lat, 0, 0.04];
      const pushFoot: 'L' | 'R' = sideSign > 0 ? 'R' : 'L';
      const landFoot: 'L' | 'R' = sideSign > 0 ? 'L' : 'R';
      const endGuard = buildReferencePosture(homeLine, landFoot, inState.style);
      points = [
        { u: 0.0, ...entry },
        {
          u: 0.22,
          ...entry,
          hipsPos: [-0.025 * sideSign, -0.092, 0],
          hipsRot: [0.08, -0.18 * sideSign, 0.03 * sideSign],
          chestRot: [0.12, -0.20 * sideSign, -0.08 * sideSign],
        },
        {
          u: 0.56,
          ...endGuard,
          hipsPos: [0.035 * sideSign, -0.062, 0.01],
          thighR: [-0.36, -0.10, -0.16 * sideSign],
          calfR: [0.64, 0, 0],
          thighL: [-0.32, 0.10, 0.16 * sideSign],
          calfL: [0.60, 0, 0],
        },
        { u: 1.0, ...endGuard },
      ];
      contacts = [
        { foot: pushFoot, startTime: startT, endTime: startT + dur * 0.48, blendIn: 0.05, blendOut: 0.14 },
        { foot: landFoot, startTime: startT + dur * 0.42, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
      ];
      outLeadFoot = landFoot;
      outGuardLine = homeLine;
      outPose = endGuard;
      break;
    }

    case 'anticipation': {
      // Deep rear-leg kinetic coil into high Vom Tag chamber (right shoulder coils BACK: ry < 0, eyes forward)!
      const chamberPose = buildReferencePosture('vom_tag_high', inState.leadFoot, inState.style);
      const deepLegs = buildGroundedStanceLegs({
        leadFoot: inState.leadFoot,
        dipM: -0.098 * k,
        weightOnLead: 0.36,
        hipsYawRad: -0.28,
        stanceSpreadScale: 1.08,
      });
      const coiled: MartialPoseChannels = {
        ...chamberPose,
        ...deepLegs,
        spineRot: [0.10, -0.14, 0],
        chestRot: [0.06, -0.18, -0.04],
        headRot: [-0.12, 0.54, 0],
        armR: [-1.26, -0.24, -0.50],
        forearmR: [-0.90, -0.08, 0.08],
        handR: [-0.04, -0.14, -0.20],
      };
      points = [
        { u: 0.0, ...entry },
        { u: 0.68, ...coiled },
        { u: 1.0, ...coiled, hipsPos: [coiled.hipsPos[0], coiled.hipsPos[1] + 0.008, coiled.hipsPos[2]] },
      ];
      contacts = [
        { foot: 'L', startTime: startT, endTime: startT + dur },
        { foot: 'R', startTime: startT, endTime: startT + dur },
      ];
      outGuardLine = 'vom_tag_high';
      outWeightOnLead = 0.36;
      outPose = coiled;
      break;
    }

    case 'diagonalSlash':
    case 'counterattack': {
      // Whole-body kinetic-chain diagonal cleave (Test C & Test D):
      // Right-handed VoxelRig convention: ry < 0 coils Right (-X) shoulder BACK; ry > 0 drives Right (-X) shoulder FORWARD!
      // Head counter-rotates -(hips+spine+chest) so gaze stays locked 100% forward (+Z) on target!
      const isReverseCut = inState.guardLine === 'alber_low_follow' || inState.guardLine === 'left_windup';
      const reach = (params.kind === 'counterattack' ? 0.22 : 0.18) * k;
      rootDisp = [0, 0, reach];
      impactTimes = [0.50 * dur];

      const stepLead: 'L' | 'R' = 'L';
      const stanceFoot: 'L' | 'R' = 'R';
      const coilLegs = buildGroundedStanceLegs({ leadFoot: stepLead, dipM: -0.092, weightOnLead: 0.38, hipsYawRad: isReverseCut ? 0.06 : -0.26, stanceSpreadScale: 1.05 });
      const hipFireLegs = buildGroundedStanceLegs({ leadFoot: stepLead, dipM: -0.086, weightOnLead: 0.56, hipsYawRad: isReverseCut ? -0.10 : 0.02, stanceSpreadScale: 1.10 });
      const strikeLegs = buildGroundedStanceLegs({ leadFoot: stepLead, dipM: -0.084, weightOnLead: 0.64, hipsYawRad: isReverseCut ? -0.22 : 0.06, stanceSpreadScale: 1.12 });

      const exitLine: GuardLineId = isReverseCut ? 'vom_tag_high' : 'alber_low_follow';
      const rawFollow = buildReferencePosture(exitLine, stepLead, inState.style);
      const finalExit = chainsImmediately
        ? rawFollow
        : blendPoseChannels(rawFollow, buildReferencePosture(homeLine, stepLead, inState.style), 0.38);

      if (!isReverseCut) {
        points = [
          { u: 0.0, ...entry },
          // u=0.22: Rear-foot loaded Vom Tag high chamber (right shoulder coiled back ry < 0, eyes forward!)
          {
            u: 0.22,
            ...coilLegs,
            spineRot: [0.10, -0.14, 0],
            chestRot: [0.06, -0.20, -0.04],
            headRot: [-0.12, 0.56, 0],
            armR: [-1.28, -0.24, -0.50],
            forearmR: [-0.88, -0.08, 0.08],
            handR: [-0.02, -0.14, -0.18],
            armL: [-0.58, 0.36, 0.34],
            forearmL: [-0.82, 0, 0],
          },
          // u=0.36: KINETIC CHAIN LEAD — Hips & Spine fire forward (+0.12, +0.08) while Chest (-0.08) & Arm (-1.26) lag!
          {
            u: 0.36,
            ...hipFireLegs,
            spineRot: [0.15, 0.08, 0],
            chestRot: [0.12, -0.08, -0.04],
            headRot: [-0.16, -0.10, 0],
            armR: [-1.24, -0.04, -0.26],
            forearmR: [-0.74, 0.02, 0.04],
            handR: [0.30, 0.06, 0.04],
            armL: [-0.24, 0.14, 0.38],
            forearmL: [-0.70, 0, 0],
          },
          // u=0.50: Strike Apex — Thoracic right shoulder whips forward (+0.06 + 0.18 + 0.24 = +0.48 rad) into diagonal cleave, eyes locked forward!
          {
            u: 0.50,
            artisticBreak: true,
            ...strikeLegs,
            spineRot: [0.18, 0.18, 0],
            chestRot: [0.16, 0.24, 0.06],
            headRot: [-0.20, -0.44, 0],
            armR: [-0.78, 0.20, 0.24],
            forearmR: [-0.34, 0.06, 0.06],
            handR: [0.58, -0.10, 0.12],
            armL: [0.18, 0.26, 0.42],
            forearmL: [-0.58, 0, 0],
          },
          // u=0.74: Controlled diagonal follow-through into Alber low-left guard (blade well above floor!)
          {
            u: 0.74,
            ...rawFollow,
            hipsPos: [rawFollow.hipsPos[0], rawFollow.hipsPos[1] - 0.008, rawFollow.hipsPos[2] + 0.01],
          },
          // u=1.00: State-preserving exit (zero snap to symmetric GUARD_BASE!)
          { u: 1.0, ...finalExit },
        ];
      } else {
        // Continuous Reverse / Rising Cut-Around directly out of Alber / Left follow-through!
        points = [
          { u: 0.0, ...entry },
          {
            u: 0.20,
            ...coilLegs,
            spineRot: [0.16, 0.16, 0],
            chestRot: [0.14, 0.22, 0.06],
            headRot: [-0.16, -0.56, 0],
            armR: [-0.68, 0.30, 0.36],
            forearmR: [-0.78, 0.14, 0.22],
            handR: [0.38, -0.14, 0.14],
            armL: [-0.32, 0.20, 0.36],
            forearmL: [-0.72, 0, 0],
          },
          {
            u: 0.36,
            ...hipFireLegs,
            spineRot: [0.12, -0.06, 0],
            chestRot: [0.10, 0.06, 0.04],
            headRot: [-0.12, 0.02, 0],
            // High overhead moulinet arc clears above opponent's guard before descending into strike apex at u=0.50!
            armR: [-1.28, 0.08, 0.04],
            forearmR: [-0.68, 0.06, 0.10],
            handR: [0.08, -0.04, 0.06],
            armL: [-0.46, 0.16, 0.32],
            forearmL: [-0.68, 0, 0],
          },
          {
            u: 0.50,
            artisticBreak: true,
            ...strikeLegs,
            spineRot: [0.14, -0.14, 0],
            chestRot: [0.12, -0.20, -0.06],
            headRot: [-0.14, 0.50, 0],
            armR: [-1.12, -0.22, -0.32],
            forearmR: [-0.36, 0, -0.08],
            handR: [0.56, -0.10, -0.12],
            armL: [-0.54, 0.32, 0.30],
            forearmL: [-0.74, 0, 0],
          },
          { u: 0.76, ...rawFollow },
          { u: 1.0, ...finalExit },
        ];
      }

      // Rear pivot/push foot anchors the strike [0..0.78] and gathers smoothly [0.88..1.00] while lead foot steps [0..0.16] -> lands [0.42..1.0] (100% support!)
      contacts = [
        { foot: stanceFoot, startTime: startT, endTime: startT + dur * 0.80, blendIn: 0.05, blendOut: 0.16 },
        { foot: stepLead, startTime: startT, endTime: startT + dur * 0.16, blendIn: 0.04, blendOut: 0.14 },
        { foot: stepLead, startTime: startT + dur * 0.42, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
        { foot: stanceFoot, startTime: startT + dur * 0.88, endTime: startT + dur, blendIn: 0.10, blendOut: 0.12 },
      ];
      outLeadFoot = stepLead;
      outGuardLine = chainsImmediately ? exitLine : homeLine;
      outWeightOnLead = 0.64;
      outPose = finalExit;
      outMomentum = reach / dur;
      break;
    }

    case 'horizontalSlash': {
      // Automatically alternates sweep direction when entering from left follow-through!
      // sweepSign = +1: forehand right-to-left (right shoulder coils ry < 0, whips forward ry > 0)
      // sweepSign = -1: backhand left-to-right (right shoulder starts ry > 0, opens right ry < 0)
      const sweepSign =
        params.side !== undefined
          ? -sideSign
          : inState.guardLine === 'alber_low_follow' || inState.guardLine === 'left_windup'
            ? -1 // left-to-right backhand
            : 1; // right-to-left forehand
      const reach = 0.18 * k;
      rootDisp = [0, 0, reach];
      impactTimes = [0.50 * dur];
      const exitLine: GuardLineId = sweepSign > 0 ? 'left_windup' : 'vom_tag_high';
      const followPose = buildReferencePosture(exitLine, inState.leadFoot, inState.style);
      const finalExit = chainsImmediately
        ? followPose
        : blendPoseChannels(followPose, buildReferencePosture(homeLine, inState.leadFoot, inState.style), 0.35);

      const coilLegs = buildGroundedStanceLegs({ leadFoot: inState.leadFoot, dipM: -0.088, weightOnLead: 0.42, hipsYawRad: sweepSign > 0 ? -0.24 : 0.06, stanceSpreadScale: 1.06 });
      const hipLeadLegs = buildGroundedStanceLegs({ leadFoot: inState.leadFoot, dipM: -0.084, weightOnLead: 0.56, hipsYawRad: sweepSign > 0 ? 0.02 : -0.10, stanceSpreadScale: 1.10 });
      const strikeLegs = buildGroundedStanceLegs({ leadFoot: inState.leadFoot, dipM: -0.080, weightOnLead: 0.64, hipsYawRad: sweepSign > 0 ? 0.06 : -0.22, stanceSpreadScale: 1.12 });

      points = [
        { u: 0.0, ...entry },
        {
          u: 0.22,
          ...coilLegs,
          spineRot: [0.12, -0.14 * sweepSign, 0],
          chestRot: [0.10, -0.20 * sweepSign, 0],
          headRot: [-0.12, 0.54 * sweepSign, 0],
          armR: [-0.92, -0.26 * sweepSign, sweepSign > 0 ? -0.54 : 0.36],
          forearmR: [-0.76, 0, 0.16 * sweepSign],
          handR: [0.42, -0.10 * sweepSign, 0.18],
        },
        {
          u: 0.36,
          ...hipLeadLegs,
          spineRot: [0.14, 0.08 * sweepSign, 0],
          chestRot: [0.12, -0.06 * sweepSign, 0],
          headRot: [-0.13, -0.12 * sweepSign, 0],
          armR: [-0.94, 0.04 * sweepSign, 0.06 * sweepSign],
          forearmR: [-0.52, 0, 0],
          handR: [0.52, 0.10, 0.10],
        },
        {
          u: 0.50,
          artisticBreak: true,
          ...strikeLegs,
          spineRot: [0.15, 0.16 * sweepSign, 0],
          chestRot: [0.14, 0.22 * sweepSign, 0],
          headRot: [-0.15, -0.56 * sweepSign, 0],
          armR: [-0.94, 0.24 * sweepSign, sweepSign > 0 ? 0.30 : -0.34],
          forearmR: [-0.34, 0, -0.18 * sweepSign],
          handR: [0.56, 0.12, 0],
          armL: [0.14, 0.24, 0.42],
        },
        { u: 0.76, ...followPose },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: 'R', startTime: startT, endTime: startT + dur, blendIn: 0.05, blendOut: 0.14 },
        { foot: 'L', startTime: startT + dur * 0.42, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
      ];
      outGuardLine = chainsImmediately ? exitLine : homeLine;
      outPose = finalExit;
      break;
    }

    case 'verticalSlash': {
      const reach = 0.18 * k;
      rootDisp = [0, 0, reach];
      impactTimes = [0.52 * dur];
      const highLegs = buildGroundedStanceLegs({ leadFoot: inState.leadFoot, dipM: -0.052, weightOnLead: 0.42, hipsYawRad: -0.20, stanceSpreadScale: 1.02 });
      const cleaveLegs = buildGroundedStanceLegs({ leadFoot: inState.leadFoot, dipM: -0.104, weightOnLead: 0.68, hipsYawRad: 0.18, stanceSpreadScale: 1.16 });
      const followPose = buildReferencePosture('alber_low_follow', inState.leadFoot, inState.style);
      const finalExit = chainsImmediately
        ? followPose
        : blendPoseChannels(followPose, buildReferencePosture(homeLine, inState.leadFoot, inState.style), 0.35);

      points = [
        { u: 0.0, ...entry },
        {
          u: 0.26,
          ...highLegs,
          spineRot: [-0.06, -0.10, 0],
          chestRot: [-0.10, -0.14, 0],
          headRot: [0.06, 0.40, 0],
          armR: [-2.06, -0.14, -0.24],
          forearmR: [-0.68, 0, 0],
          handR: [-0.08, 0, 0],
          armL: [-0.88, 0.26, 0.22],
        },
        {
          u: 0.52,
          artisticBreak: true,
          ...cleaveLegs,
          spineRot: [0.22, 0.12, 0],
          chestRot: [0.24, 0.16, 0],
          headRot: [-0.22, -0.42, 0],
          armR: [-0.74, 0.12, 0.08],
          forearmR: [-0.30, 0, 0],
          handR: [0.56, 0, 0],
          armL: [0.20, 0.18, 0.36],
        },
        { u: 0.78, ...followPose },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: 'R', startTime: startT, endTime: startT + dur, blendIn: 0.05, blendOut: 0.14 },
        { foot: 'L', startTime: startT + dur * 0.44, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
      ];
      outGuardLine = chainsImmediately ? 'alber_low_follow' : homeLine;
      outPose = finalExit;
      break;
    }

    case 'thrust': {
      const reach = 0.26 * k;
      rootDisp = [0, 0, reach];
      impactTimes = [0.50 * dur];
      const chamberLegs = buildGroundedStanceLegs({ leadFoot: 'L', dipM: -0.092, weightOnLead: 0.38, hipsYawRad: -0.28, stanceSpreadScale: 1.04 });
      const lungePose = buildReferencePosture('langort_extended', 'L', inState.style);
      const finalExit = chainsImmediately
        ? lungePose
        : blendPoseChannels(lungePose, buildReferencePosture('pflug_mid', 'L', inState.style), 0.45);

      points = [
        { u: 0.0, ...entry },
        {
          u: 0.24,
          ...chamberLegs,
          spineRot: [0.10, -0.14, 0],
          chestRot: [0.10, -0.18, 0],
          headRot: [-0.12, 0.54, 0],
          armR: [-0.46, -0.18, -0.22],
          forearmR: [-1.32, 0, 0],
          handR: [0.64, 0, 0],
        },
        { u: 0.50, artisticBreak: true, ...lungePose },
        { u: 0.76, ...lungePose, hipsPos: [lungePose.hipsPos[0], lungePose.hipsPos[1] + 0.01, lungePose.hipsPos[2]] },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: 'R', startTime: startT, endTime: startT + dur, blendIn: 0.05, blendOut: 0.14 },
        { foot: 'L', startTime: startT + dur * 0.44, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
      ];
      outLeadFoot = 'L';
      outGuardLine = chainsImmediately ? 'langort_extended' : 'pflug_mid';
      outPose = finalExit;
      break;
    }

    case 'block':
    case 'highParry':
    case 'weaponClash': {
      // Grounded HEMA 1:49 & 2:08-2:09 high/mid cover: wide bent knees, torso leaning slightly FORWARD into load!
      impactTimes = [0.42 * dur];
      const parryPose = buildReferencePosture('ochs_high_parry', inState.leadFoot, inState.style);
      const armLift = params.kind === 'highParry' ? -1.34 : params.kind === 'weaponClash' ? -1.18 : -1.06;
      const apexPose: MartialPoseChannels = {
        ...parryPose,
        armR: [armLift, -0.32, -0.22],
        hipsPos: [parryPose.hipsPos[0], -0.096, parryPose.hipsPos[2] - 0.015],
      };
      const absorbPose: MartialPoseChannels = {
        ...apexPose,
        hipsPos: [apexPose.hipsPos[0], -0.104, apexPose.hipsPos[2] - 0.028],
        spineRot: [0.14, -0.08, 0],
        chestRot: [0.12, -0.12, -0.04],
      };
      const finalExit = chainsImmediately
        ? apexPose
        : blendPoseChannels(apexPose, buildReferencePosture(homeLine, inState.leadFoot, inState.style), 0.42);

      points = [
        { u: 0.0, ...entry },
        { u: 0.42, artisticBreak: true, ...apexPose },
        { u: 0.66, ...absorbPose },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: 'L', startTime: startT, endTime: startT + dur },
        { foot: 'R', startTime: startT, endTime: startT + dur },
      ];
      outGuardLine = chainsImmediately ? 'ochs_high_parry' : homeLine;
      outPose = finalExit;
      break;
    }

    case 'lowParry': {
      impactTimes = [0.44 * dur];
      const lowLegs = buildGroundedStanceLegs({ leadFoot: inState.leadFoot, dipM: -0.112, weightOnLead: 0.56, hipsYawRad: -0.20, stanceSpreadScale: 1.12 });
      const lowCover: MartialPoseChannels = {
        ...entry,
        ...lowLegs,
        spineRot: [0.16, -0.14, 0],
        chestRot: [0.14, -0.18, 0],
        headRot: [-0.18, 0.20, 0],
        armR: [-0.48, -0.34, -0.18],
        forearmR: [-0.48, 0, -0.22],
        handR: [0.68, 0.14, -0.28],
      };
      const finalExit = chainsImmediately ? lowCover : blendPoseChannels(lowCover, buildReferencePosture(homeLine, inState.leadFoot, inState.style), 0.5);
      points = [
        { u: 0.0, ...entry },
        { u: 0.44, artisticBreak: true, ...lowCover },
        { u: 0.72, ...lowCover, hipsPos: [lowCover.hipsPos[0], -0.10, lowCover.hipsPos[2]] },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: 'L', startTime: startT, endTime: startT + dur },
        { foot: 'R', startTime: startT, endTime: startT + dur },
      ];
      outGuardLine = chainsImmediately ? 'alber_low_follow' : homeLine;
      outPose = finalExit;
      break;
    }

    case 'deflection': {
      impactTimes = [0.35 * dur];
      const catchPose = buildReferencePosture('ochs_high_parry', inState.leadFoot, inState.style);
      const shedPose = buildReferencePosture('left_windup', inState.leadFoot, inState.style);
      const finalExit = chainsImmediately ? shedPose : blendPoseChannels(shedPose, buildReferencePosture(homeLine, inState.leadFoot, inState.style), 0.45);
      points = [
        { u: 0.0, ...entry },
        { u: 0.35, artisticBreak: true, ...catchPose },
        { u: 0.68, ...shedPose },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: 'L', startTime: startT, endTime: startT + dur },
        { foot: 'R', startTime: startT, endTime: startT + dur },
      ];
      outGuardLine = chainsImmediately ? 'left_windup' : homeLine;
      outPose = finalExit;
      break;
    }

    case 'dodge': {
      // Offline 45-degree lateral-back evasive slip (Fixes Window 4! Never pitches head forward into opponent!):
      const lat = stride * 0.64 * sideSign * k;
      const back = -stride * 0.42 * k;
      rootDisp = [lat, 0, back];
      const pushFoot: 'L' | 'R' = sideSign > 0 ? 'R' : 'L';
      const slipFoot: 'L' | 'R' = sideSign > 0 ? 'L' : 'R';
      const slipLegs = buildGroundedStanceLegs({
        leadFoot: pushFoot,
        dipM: -0.165 * k,
        weightOnLead: 0.38,
        hipsYawRad: 0.36 * sideSign,
        stanceSpreadScale: 1.18,
        lateralShiftM: 0.04 * sideSign,
      });
      const coiledExit = buildReferencePosture('vom_tag_high', pushFoot, inState.style);

      points = [
        { u: 0.0, ...entry },
        {
          u: 0.44,
          ...slipLegs,
          // Torso angles AWAY laterally (-0.16 * sideSign roll) with upright alert head, never diving into opponent!
          spineRot: [0.14, 0.22 * sideSign, -0.12 * sideSign],
          chestRot: [0.12, 0.26 * sideSign, -0.14 * sideSign],
          headRot: [-0.14, -0.44 * sideSign, 0.10 * sideSign],
          armR: [-0.96, 0.18, -0.38],
          forearmR: [-0.98, 0.08, 0.08],
          handR: [0.34, 0.10, 0.14],
          armL: [-0.58, 0.34, 0.42],
          forearmL: [-0.78, 0, 0],
        },
        { u: 0.78, ...coiledExit, hipsPos: [coiledExit.hipsPos[0], -0.105, coiledExit.hipsPos[2]] },
        { u: 1.0, ...coiledExit },
      ];
      contacts = [
        { foot: pushFoot, startTime: startT, endTime: startT + dur * 0.50, blendIn: 0.05, blendOut: 0.14 },
        { foot: slipFoot, startTime: startT + dur * 0.42, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
      ];
      outLeadFoot = pushFoot;
      outGuardLine = 'vom_tag_high';
      outPose = coiledExit;
      break;
    }

    case 'recoil':
    case 'stagger': {
      // Rear-Foot-Supported Recoil (Fixes Window 7! Eliminates -28 deg backward statue tipping!):
      // Front foot braces push [0..0.46] while rear foot steps backward (-0.22m to -0.34m) and plants [0.40..1.00]
      // directly underneath the displaced Center of Mass, flexing knees to absorb impact!
      const back = (params.kind === 'stagger' ? -0.32 : -0.20) * k;
      rootDisp = [0, 0, back];
      const frontFoot: 'L' | 'R' = inState.leadFoot;
      const rearBraceFoot: 'L' | 'R' = frontFoot === 'L' ? 'R' : 'L';
      const braced = buildReferencePosture('braced_recoil', frontFoot, inState.style);
      const finalExit = chainsImmediately
        ? braced
        : blendPoseChannels(braced, buildReferencePosture(homeLine, frontFoot, inState.style), 0.45);

      points = [
        { u: 0.0, ...entry },
        // u=0.22: Impact shock compression into knees & shoulder/chest torsion while rear foot lifts back
        {
          u: 0.22,
          artisticBreak: true,
          ...braced,
          hipsPos: [braced.hipsPos[0], -0.102, -0.025],
          spineRot: [0.04, 0.18, 0.03],
          chestRot: [0.02, 0.24, 0.06],
          headRot: [-0.04, -0.22, 0],
          armR: [-0.88, -0.38, -0.34],
          forearmR: [-0.68, 0.12, 0.14],
          handR: [0.36, 0.12, 0.14],
        },
        // u=0.52: Rear brace foot planted firmly behind CoM!
        {
          u: 0.52,
          ...braced,
          hipsPos: [braced.hipsPos[0], -0.096, -0.035],
        },
        { u: 1.0, ...finalExit },
      ];
      contacts = [
        { foot: frontFoot, startTime: startT, endTime: startT + dur * 0.48, blendIn: 0.04, blendOut: 0.14 },
        { foot: rearBraceFoot, startTime: startT + dur * 0.38, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
        { foot: frontFoot, startTime: startT + dur * 0.72, endTime: startT + dur, blendIn: 0.11, blendOut: 0.14 },
      ];
      outGuardLine = chainsImmediately ? 'braced_recoil' : homeLine;
      outWeightOnLead = 0.40;
      outPose = finalExit;
      break;
    }

    case 'disengage': {
      // Measured HEMA 2:11 step-back disengagement (alternating grounded back-steps, no mid-air jump float)
      const back = -stride * 0.88 * k;
      rootDisp = [0, 0, back];
      const loco = buildAlternatingLocomotion({
        inState,
        startT,
        dur,
        directionSign: -1,
        totalDistM: back,
        intensity: k,
      });
      points = loco.points;
      contacts = loco.contacts;
      outLeadFoot = loco.outLeadFoot;
      outPose = loco.outPose;
      outGuardLine = homeLine;
      outWeightOnLead = 0.45;
      rootProgressAt = (u) => multiStepProgress(u, loco.numSteps);
      break;
    }

    case 'recovery': {
      // Smooth state-aware recovery from whatever follow-through/parry/recoil state the fighter is currently in
      // into an asymmetric, breathing active guard (not a robotic snap!).
      const settled = buildReferencePosture(homeLine, inState.leadFoot, inState.style);
      const mid = blendPoseChannels(entry, settled, 0.62);
      points = [
        { u: 0.0, ...entry },
        {
          u: 0.52,
          ...mid,
          hipsPos: [mid.hipsPos[0], mid.hipsPos[1] - 0.012, mid.hipsPos[2]],
        },
        { u: 1.0, ...settled },
      ];
      contacts = [
        { foot: 'L', startTime: startT, endTime: startT + dur },
        { foot: 'R', startTime: startT, endTime: startT + dur },
      ];
      outGuardLine = homeLine;
      outWeightOnLead = inState.style === 'crimson_rival' ? 0.44 : 0.56;
      outPose = settled;
      rootProgressAt = (u) => u;
      break;
    }
  }

  const outState: CombatMotionState = {
    style: inState.style,
    leadFoot: outLeadFoot,
    guardLine: outGuardLine,
    weightOnLead: outWeightOnLead,
    forwardMomentumMps: outMomentum,
    pose: outPose,
    previousAction: params.kind,
  };

  const clip: AnimationClip = {
    id: `prim_${params.kind}_${Math.round(dur * 1000)}ms`,
    duration: dur,
    events: impactTimes.map((t, i) => ({ time: t, name: 'impact', payload: { index: i, kind: params.kind } })),
    tracks: buildTracksFromKeyframes(dur, points, scale),
  };

  return {
    kind: params.kind,
    clip,
    footContacts: contacts,
    rootDisplacementLocal: rootDisp,
    impactLocalTimes: impactTimes,
    outState,
    rootProgressAt,
  };
}
