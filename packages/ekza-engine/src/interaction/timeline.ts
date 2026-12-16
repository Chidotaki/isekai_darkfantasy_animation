import { quinticStep, quinticWindowEnvelope, solveTemporalTwoBoneIk, solveWholeBodySwordReach } from '../ik/temporalIk.js';
import { quatRotateVec3 } from '../math/quat.js';
import {
  type ReadonlyVec3,
  type Vec3,
  vec3Add,
  vec3Cross,
  vec3Dist,
  vec3Dot,
  vec3Lerp,
  vec3Normalize,
  vec3Scale,
  vec3Sub,
} from '../math/vec3.js';
import { applyImpactRecoilToPose } from '../physics/assist.js';
import { PoseBuffer, type WeaponSocketSpec } from '../rig/voxelRig.js';
import {
  type ClosestSegmentsResult,
  checkWeaponBodyPenetration,
  getWeaponSegmentWorld,
  segmentToSegmentClosest,
} from './collision.js';

export type InteractionKind = 'clash' | 'parry' | 'deflection' | 'evasion' | 'guardLock';
export type TargetZone = 'high' | 'mid' | 'low';

export interface InteractionEventSpec {
  readonly id: string;
  readonly kind: InteractionKind;
  readonly attackerId: string;
  readonly defenderId: string;
  readonly contactTime: number;
  readonly leadInSec?: number;
  readonly holdDurationSec?: number;
  readonly releaseSec?: number;
  readonly targetZone?: TargetZone;
  readonly impulseStrength?: number;
  /** Optional explicit world contact point override; computed midpoint between chests otherwise. */
  readonly contactPointOffset?: ReadonlyVec3;
}

export interface InteractionFrameDiagnostics {
  readonly eventId: string;
  readonly kind: InteractionKind;
  readonly activeWeight: number;
  readonly bladeSurfaceGapM: number;
  readonly contactPointWorld: Vec3;
  readonly contactNormal: Vec3;
  readonly fighterChestDistM?: number;
  readonly attackerForearmChestClearanceM?: number;
  readonly defenderForearmChestClearanceM?: number;
}

export interface InteractionTemporalContext {
  readonly prevAttPose?: PoseBuffer;
  readonly prevDefPose?: PoseBuffer;
  readonly dt?: number;
}

function zoneHeightY(zone: TargetZone, avgChestY: number): number {
  if (zone === 'high') return avgChestY + 0.16;
  if (zone === 'low') return avgChestY - 0.13;
  return avgChestY + 0.05;
}

/**
 * Computes natural minimum engagement distance (chest-to-chest) for a given pair of weapons and rigs
 * so clashes never collapse hilts/forearms into the fighters' chests (Section 8).
 */
export function computeNaturalClashMeasureM(
  attPose: PoseBuffer,
  defPose: PoseBuffer,
  attWeapon: WeaponSocketSpec | undefined,
  defWeapon: WeaponSocketSpec | undefined,
  kind: InteractionKind = 'clash',
): number {
  const attBladeLen = (attWeapon?.tipOffsetLocal[2] ?? 0.86) - (attWeapon?.gripOffsetLocal[2] ?? 0.04);
  const defBladeLen = (defWeapon?.tipOffsetLocal[2] ?? 0.86) - (defWeapon?.gripOffsetLocal[2] ?? 0.04);
  const avgArmComfort = (attPose.rig.metadata.handReachM + defPose.rig.metadata.handReachM) * 0.5 * 0.62;
  // Crossed blades engage around ~62-66% blade length at ~50-60 deg elevation -> horizontal projection ~0.46 * bladeLen each
  const bladeHorizShare = (attBladeLen + defBladeLen) * 0.44;
  const base = avgArmComfort * 1.15 + bladeHorizShare;
  const kindScale = kind === 'guardLock' ? 0.94 : kind === 'deflection' ? 1.04 : 1.0;
  return Math.max(1.22, Math.min(1.62, base * kindScale));
}

/**
 * Coordinates both fighters cleanly through shared contact, parry, deflection, clash-hold,
 * and asymmetric recoil events using Whole-Body Sword Reach (`solveWholeBodySwordReach`),
 * C2 quintic activation/release envelopes, forearm-to-chest anti-crowding, cone-clamped wrists,
 * and temporally coherent pole/velocity seeding.
 */
export function resolveInteractionEventsFrame(
  attackerId: string,
  defenderId: string,
  attPose: PoseBuffer,
  defPose: PoseBuffer,
  attWeapon: WeaponSocketSpec | undefined,
  defWeapon: WeaponSocketSpec | undefined,
  events: readonly InteractionEventSpec[],
  time: number,
  temporal?: InteractionTemporalContext,
): InteractionFrameDiagnostics[] {
  const diags: InteractionFrameDiagnostics[] = [];
  attPose.evaluateFK();
  defPose.evaluateFK();

  for (const ev of events) {
    if (ev.attackerId !== attackerId || ev.defenderId !== defenderId) continue;
    const leadIn = ev.leadInSec ?? 0.16;
    const holdDur = ev.holdDurationSec ?? (ev.kind === 'guardLock' || ev.kind === 'clash' ? 0.14 : 0.06);
    const release = ev.releaseSec ?? 0.24;

    const leadStart = ev.contactTime - leadIn;
    const holdStart = ev.contactTime;
    const holdEnd = ev.contactTime + holdDur;
    const releaseEnd = holdEnd + release;

    if (time < leadStart || time > releaseEnd) continue;
    if (ev.kind === 'evasion') {
      const wA = getWeaponSegmentWorld(attPose, attWeapon);
      const bodyCheck = checkWeaponBodyPenetration(wA, defPose);
      const chestB = defPose.getWorldPos('Chest');
      const seg = segmentToSegmentClosest(wA.a, wA.b, chestB, defPose.getWorldPos('Head'), wA.radiusM, 0.16);
      diags.push({
        eventId: ev.id,
        kind: ev.kind,
        activeWeight: 1,
        bladeSurfaceGapM: Math.min(seg.surfaceGapM, bodyCheck.minClearanceM),
        contactPointWorld: seg.pointOnB,
        contactNormal: seg.normalAtoB,
        fighterChestDistM: vec3Dist(attPose.getWorldPos('Chest'), chestB),
      });
      continue;
    }

    const w = quinticWindowEnvelope(time, leadStart, holdStart, holdEnd, releaseEnd);
    const attChest = attPose.getWorldPos('Chest');
    const defChest = defPose.getWorldPos('Chest');
    const chestDist = vec3Dist(attChest, defChest);
    const aToD = vec3Normalize(vec3Sub(defChest, attChest));
    // Right-handed Y-up: (+Y) x aToD points to attacker's LEFT (+X when facing +Z); right shoulder is -leftOfAtt
    const leftOfAtt: Vec3 = [aToD[2], 0, -aToD[0]];

    // Shared clash point in combat plane biased slightly toward defender on heavy attacks (48/52) for readable drive
    const bias = ev.kind === 'parry' || ev.kind === 'deflection' ? 0.53 : 0.50;
    const midXZ = vec3Lerp(attChest, defChest, bias);
    const yContact = zoneHeightY(ev.targetZone ?? 'mid', (attChest[1] + defChest[1]) * 0.5);
    const off = ev.contactPointOffset ?? [0, 0, 0];
    const clashCenter: Vec3 = [midXZ[0] + off[0], yContact + off[1], midXZ[2] + off[2]];

    const radiusSum = (attWeapon?.bladeRadiusM ?? 0.032) + (defWeapon?.bladeRadiusM ?? 0.032);
    const sepHalf = radiusSum * 0.52;

    const attBladeTarget = vec3Add(clashCenter, vec3Scale(aToD, -sepHalf));
    const defBladeTarget = vec3Add(clashCenter, vec3Scale(aToD, sepHalf));

    // Reference-derived HEMA bind geometry (1:47-1:49):
    // Attacker cuts diagonally forward/across; defender intercepts with ~58-62 deg sloped high/mid guard!
    const zone = ev.targetZone ?? 'mid';
    const attElev = zone === 'high' ? 0.36 : zone === 'low' ? -0.18 : 0.24;
    const defElev = zone === 'low' ? -0.32 : 0.62; // ~58-62 deg upward-sloped parry blade
    const attDir = vec3Normalize([
      aToD[0] * 0.64 + leftOfAtt[0] * 0.46,
      attElev,
      aToD[2] * 0.64 + leftOfAtt[2] * 0.46,
    ]);
    const defDir = vec3Normalize([
      -aToD[0] * 0.44 - leftOfAtt[0] * 0.54,
      defElev,
      -aToD[2] * 0.44 - leftOfAtt[2] * 0.54,
    ]);

    // Snapshot pre-interaction poses so any surface-gap refinement re-runs the SAME unified whole-body solver
    // (identical pole & forearm twist -> ZERO multi-pass pole oscillation!)
    const attPrePose = attPose.clone();
    const defPrePose = defPose.clone();

    solveWholeBodySwordReach(attPose, {
      weapon: attWeapon,
      bladeTargetWorld: attBladeTarget,
      desiredBladeDirWorld: attDir,
      weight: w,
      opponentChestWorld: defChest,
      minChestClearanceM: 0.25,
      prevPose: temporal?.prevAttPose,
      dt: temporal?.dt,
      maxAngularSpeedDegPerSec: 940,
    });

    solveWholeBodySwordReach(defPose, {
      weapon: defWeapon,
      bladeTargetWorld: defBladeTarget,
      desiredBladeDirWorld: defDir,
      weight: w,
      opponentChestWorld: attChest,
      minChestClearanceM: 0.25,
      prevPose: temporal?.prevDefPose,
      dt: temporal?.dt,
      maxAngularSpeedDegPerSec: 900,
    });

    // Post-hold directional recoil & blade deflection starting cleanly at `holdEnd`
    const applyPostHoldRecoil = (): void => {
      if (time > holdEnd) {
        const intensity = ev.impulseStrength ?? (ev.kind === 'clash' ? 0.90 : 0.72);
        const attRecoilDir = vec3Normalize(vec3Add(vec3Scale(aToD, -0.85), vec3Scale(leftOfAtt, -0.52)));
        applyImpactRecoilToPose(attPose, time, {
          startTime: holdEnd,
          duration: release,
          directionWorld: attRecoilDir,
          intensity: intensity * 0.85,
          role: 'attacker',
        });
        applyImpactRecoilToPose(defPose, time, {
          startTime: holdEnd,
          duration: release,
          directionWorld: aToD,
          intensity,
          role: 'defender',
        });
      }
    };
    applyPostHoldRecoil();

    attPose.evaluateFK(true);
    defPose.evaluateFK(true);
    const wA = getWeaponSegmentWorld(attPose, attWeapon);
    const wB = getWeaponSegmentWorld(defPose, defWeapon);
    let closest: ClosestSegmentsResult = segmentToSegmentClosest(wA.a, wA.b, wB.a, wB.b, wA.radiusM, wB.radiusM);

    // Smooth proportional zero-deadzone surface convergence using the SAME unified `solveWholeBodySwordReach`!
    const holdWindowW = quinticWindowEnvelope(
      time,
      holdStart - 0.06,
      holdStart,
      holdEnd,
      holdEnd + 0.06,
    );
    const targetSurfaceGapM = 0.002;
    const gapErr = closest.surfaceGapM - targetSurfaceGapM;
    const closeOrSeparateM =
      gapErr < -0.004
        ? (-gapErr) * 0.65
        : gapErr > 0 && gapErr < 0.24 && holdWindowW > 1e-3
          ? -gapErr * 0.58 * holdWindowW
          : 0;

    if (Math.abs(closeOrSeparateM) > 3e-4) {
      // Exact skew-line blade separation normal `uA x uB` oriented from Attacker's right-hand side (-leftOfAtt, -aToD)
      // toward Defender's right-hand side (+leftOfAtt, +aToD)! Since facing blades lie mostly in YZ, `uA x uB` is ~90%
      // lateral along +/-leftOfAtt, giving a rock-solid non-zero dot product and 100% perpendicular separation!
      const refRightToRight = vec3Normalize(vec3Add(vec3Scale(leftOfAtt, 0.82), vec3Scale(aToD, 0.57)));
      const uA = vec3Normalize(vec3Sub(wA.b, wA.a));
      const uB = vec3Normalize(vec3Sub(wB.b, wB.a));
      const skewNorm = vec3Normalize(vec3Cross(uA, uB), [0, 0, 0], refRightToRight);
      const dotRef = vec3Dot(skewNorm, refRightToRight);
      const orientedSkew: Vec3 = dotRef >= 0 ? skewNorm : [-skewNorm[0], -skewNorm[1], -skewNorm[2]];
      const alignW = quinticStep(Math.min(1, Math.abs(dotRef) / 0.22));
      const stableNormal = vec3Normalize(vec3Lerp(refRightToRight, orientedSkew, alignW), [0, 0, 0], refRightToRight);
      const pushVec = vec3Scale(stableNormal, closeOrSeparateM);

      // Strictly preserve `weight: w` (the C2 quintic interaction envelope) so leadStart & releaseEnd have ZERO boundary cliff!
      attPose.copyFrom(attPrePose);
      defPose.copyFrom(defPrePose);
      solveWholeBodySwordReach(attPose, {
        weapon: attWeapon,
        bladeTargetWorld: vec3Sub(attBladeTarget, pushVec),
        desiredBladeDirWorld: attDir,
        weight: w,
        opponentChestWorld: defChest,
        minChestClearanceM: 0.24,
        prevPose: temporal?.prevAttPose,
        dt: temporal?.dt,
        maxAngularSpeedDegPerSec: 940,
      });
      solveWholeBodySwordReach(defPose, {
        weapon: defWeapon,
        bladeTargetWorld: vec3Add(defBladeTarget, pushVec),
        desiredBladeDirWorld: defDir,
        weight: w,
        opponentChestWorld: attChest,
        minChestClearanceM: 0.24,
        prevPose: temporal?.prevDefPose,
        dt: temporal?.dt,
        maxAngularSpeedDegPerSec: 900,
      });
      applyPostHoldRecoil();
      attPose.evaluateFK(true);
      defPose.evaluateFK(true);
      const wA2 = getWeaponSegmentWorld(attPose, attWeapon);
      const wB2 = getWeaponSegmentWorld(defPose, defWeapon);
      closest = segmentToSegmentClosest(wA2.a, wA2.b, wB2.a, wB2.b, wA2.radiusM, wB2.radiusM);
    }
    void solveTemporalTwoBoneIk;

    const attClear = Math.min(
      vec3Dist(attPose.getWorldPos('Chest'), attPose.getWorldPos('Hand_R')),
      vec3Dist(attPose.getWorldPos('Chest'), attPose.getWorldPos('Forearm_R')),
    );
    const defClear = Math.min(
      vec3Dist(defPose.getWorldPos('Chest'), defPose.getWorldPos('Hand_R')),
      vec3Dist(defPose.getWorldPos('Chest'), defPose.getWorldPos('Forearm_R')),
    );

    diags.push({
      eventId: ev.id,
      kind: ev.kind,
      activeWeight: w,
      bladeSurfaceGapM: closest.surfaceGapM,
      contactPointWorld: vec3Lerp(closest.pointOnA, closest.pointOnB, 0.5),
      contactNormal: closest.normalAtoB,
      fighterChestDistM: chestDist,
      attackerForearmChestClearanceM: attClear,
      defenderForearmChestClearanceM: defClear,
    });
  }

  return diags;
}
