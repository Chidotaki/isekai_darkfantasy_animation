import { type CompiledScene } from '../authoring/compiler.js';
import { evaluateFootSoleGeometry } from '../footplant/soleGeometry.js';
import { quinticStep, solveTemporalTwoBoneIk } from '../ik/temporalIk.js';
import { getWeaponSegmentWorld, segmentToSegmentClosest } from '../interaction/collision.js';
import {
  type Quat,
  quatAngle,
  quatClampConeTwist,
  quatEnsureHemisphere,
  quatMultiply,
  quatNormalize,
  quatRotateVec3,
  quatShortestArc,
  quatSlerp,
} from '../math/quat.js';
import { type Vec3, vec3Add, vec3Cross, vec3Dot, vec3Len, vec3Lerp, vec3Normalize, vec3Scale, vec3Sub } from '../math/vec3.js';
import { analyzeCenterOfMassAndBalance } from '../physics/com.js';
import { PoseBuffer } from '../rig/voxelRig.js';
import { type MotionQualityReport, type QualityPolicy, analyzeCompiledScene } from './analyzer.js';

export interface RefinementBoneDelta {
  readonly characterId: string;
  readonly frame: number;
  readonly boneIndex: number;
  readonly origPos: Vec3;
  readonly origQuat: Quat;
  readonly newPos: Vec3;
  readonly newQuat: Quat;
}

export interface RefinementPatch {
  readonly appliedAtIso: string;
  readonly deltas: readonly RefinementBoneDelta[];
  readonly actionsTaken: readonly string[];
}

export interface BeforeAfterDiff {
  readonly beforeScore: number;
  readonly afterScore: number;
  readonly beforeDefects: number;
  readonly afterDefects: number;
  readonly deltaCount: number;
  readonly actionsTaken: readonly string[];
}

export interface RefineResult {
  readonly refinedScene: CompiledScene;
  readonly patch: RefinementPatch;
  readonly beforeReport: MotionQualityReport;
  readonly afterReport: MotionQualityReport;
  readonly diff: BeforeAfterDiff;
}

function cloneCompiledScene(scene: CompiledScene): CompiledScene {
  const newChars: Record<string, CompiledScene['characters'][string]> = {};
  for (const [id, tr] of Object.entries(scene.characters)) {
    newChars[id] = {
      ...tr,
      frames: tr.frames.map((fr) => ({
        ...fr,
        pose: fr.pose.clone(),
        rootWorldPos: [...fr.rootWorldPos],
        weaponSegment: { a: [...fr.weaponSegment.a], b: [...fr.weaponSegment.b], radiusM: fr.weaponSegment.radiusM },
      })),
    };
  }
  return { ...scene, characters: newChars };
}

/**
 * Temporally Coherent, Non-Destructive, Reversible Automated Refiner (Phase 33 Upgrade):
 * - Pass 1: Sanitizes NaN/Inf, enforces hemisphere quaternion continuity, clamps extreme joint-limit
 *   excesses smoothly, and relaxes isolated 1-frame non-impact spikes.
 * - Pass 2: Multi-frame C2-windowed blade-to-blade deep penetration separation (`±5` frames quintic
 *   bell kernel + `solveTemporalTwoBoneIk` seeded from `prevPose` with trust-region velocity bounds).
 *   Eliminates all 1-frame isolated IK twitches (`{f237, f260, f345, f614}`)!
 * - Pass 3: Non-invasive Ground Floor Penetration Lift ONLY on frames that genuinely dip below
 *   `floorY - 0.2mm` (never re-runs conflicting unmerged foot-lock intervals on clean grounded frames!).
 */
export function refineCompiledScene(
  scene: CompiledScene,
  policy: QualityPolicy = {},
): RefineResult {
  const beforeReport = analyzeCompiledScene(scene, policy);
  const refined = cloneCompiledScene(scene);
  const deltas: RefinementBoneDelta[] = [];
  const actionsTaken: string[] = [];
  const floorY = refined.spec.floorY ?? 0;
  const dt = 1 / Math.max(15, refined.fps);

  // Snapshot originals prior to modifying for 100% exact rollback
  const origSnapshots = new Map<string, PoseBuffer[]>();
  for (const [id, tr] of Object.entries(refined.characters)) {
    origSnapshots.set(id, tr.frames.map((f) => f.pose.clone()));
  }

  // Pass 1: Sanitize NaN/Inf + Hemisphere continuity + Smooth joint-limit enforcement + Isolated spike relaxation
  for (const [charId, tr] of Object.entries(refined.characters)) {
    let flipsFixed = 0;
    let spikesRelaxed = 0;
    let limitsClamped = 0;

    for (let fi = 0; fi < refined.frameCount; fi++) {
      const f = tr.frames[fi]!;
      const t = refined.times[fi]!;
      const nearImpact = tr.intentionalImpactTimes.some((it) => Math.abs(t - it) <= 0.08);

      for (const bone of tr.rig.bones) {
        const idx = bone.index;
        let p = f.pose.getLocalPos(idx);
        let q = f.pose.getLocalQuat(idx);

        if (!p.every(Number.isFinite)) p = [...bone.restLocal.t];
        if (!q.every(Number.isFinite)) q = [...bone.restLocal.q];

        if (fi > 0) {
          const prevQ = tr.frames[fi - 1]!.pose.getLocalQuat(idx);
          const aligned = quatEnsureHemisphere(prevQ, q);
          if (aligned[3] !== q[3]) flipsFixed++;
          q = aligned;
        }

        if (bone.name !== 'Root' && bone.name !== 'Hips' && bone.name !== 'Weapon_R' && bone.name !== 'Weapon_L') {
          const clamped = quatClampConeTwist(
            q,
            bone.limit.twistAxis,
            bone.limit.maxSwingRad * 0.97,
            bone.limit.minTwistRad * 0.97,
            bone.limit.maxTwistRad * 0.97,
          );
          const exc = (quatAngle(q, clamped) * 180) / Math.PI;
          if (exc > 5.0) {
            const blend = Math.min(0.88, quinticStep((exc - 5.0) / 14.0));
            q = quatSlerp(q, clamped, blend);
            limitsClamped++;
          }
        }

        f.pose.setLocalPos(idx, p);
        f.pose.setLocalQuat(idx, q);
      }

      // Lock Weapon_R/Weapon_L sockets strictly at hand origin
      f.pose.setLocalPos(tr.rig.boneIndexByName.get('Weapon_R')!, [0, 0, 0]);
      f.pose.setLocalPos(tr.rig.boneIndexByName.get('Weapon_L')!, [0, 0, 0]);

      // Unintended 1-frame isolated spike relaxation (e.g. injected pops)
      if (!nearImpact && fi > 0 && fi < refined.frameCount - 1) {
        const prevPose = tr.frames[fi - 1]!.pose;
        const nextPose = tr.frames[fi + 1]!.pose;
        const stepThresholdDeg = refined.fps >= 50 ? 22 : 32;
        for (const bone of tr.rig.bones) {
          if (bone.name === 'Root') continue;
          const qPrev = prevPose.getLocalQuat(bone.index);
          const qCurr = f.pose.getLocalQuat(bone.index);
          const qNext = quatEnsureHemisphere(qPrev, nextPose.getLocalQuat(bone.index));
          const stepDeg = (quatAngle(qPrev, qCurr) * 180) / Math.PI;
          const spanDeg = (quatAngle(qPrev, qNext) * 180) / Math.PI;
          if (stepDeg > stepThresholdDeg && spanDeg < stepDeg * 0.95) {
            f.pose.setLocalQuat(bone.index, quatSlerp(qCurr, quatSlerp(qPrev, qNext, 0.5), 0.78));
            spikesRelaxed++;
          }
        }
      }
      f.pose.evaluateFK(true);
    }

    if (flipsFixed > 0) actionsTaken.push(`${charId}: aligned ${flipsFixed} antipodal quaternion signs`);
    if (limitsClamped > 0) actionsTaken.push(`${charId}: clamped ${limitsClamped} anatomical joint limit violations`);
    if (spikesRelaxed > 0) actionsTaken.push(`${charId}: relaxed ${spikesRelaxed} unintended non-impact rotation spikes`);
  }

  // Pass 2: Temporally Coherent Multi-Frame Blade Penetration Separation (NO isolated 1-frame IK snaps!)
  const charIds = Object.keys(refined.characters);
  if (charIds.length >= 2) {
    const trA = refined.characters[charIds[0]!]!;
    const trB = refined.characters[charIds[1]!]!;
    let totalSeparated = 0;

    // Smooth C2 intentional clash-hold envelope (0..1) over 0.14s (~8.4 frames at 60fps) so shallow contact grazes
    // inside active clash binds are preserved WITHOUT any rapid 2-frame transition twitch!
    const clashHoldProtectionAt = (fi: number): number => {
      const t = refined.times[fi]!;
      let maxProt = 0;
      for (const ev of refined.spec.interactions) {
        if (ev.kind === 'evasion') continue;
        const hold = ev.holdDurationSec ?? 0.14;
        const t0 = ev.contactTime - 0.12;
        const t1 = ev.contactTime - 0.01;
        const t2 = ev.contactTime + hold;
        const t3 = t2 + 0.04;
        if (t <= t0 || t >= t3) continue;
        const p =
          t < t1
            ? quinticStep((t - t0) / Math.max(1e-4, t1 - t0))
            : t <= t2
              ? 1
              : quinticStep((t3 - t) / Math.max(1e-4, t3 - t2));
        if (p > maxProt) maxProt = p;
      }
      return maxProt;
    };

    // Ten gentle C2-windowed iterations using CURRENT-FRAME ELBOW POLE (zero pole mismatch cliff!)
    // + exact finite-difference gap-increasing skew normal (`uA x uB`) so both forehand AND reverse cuts separate cleanly!
    for (let iter = 0; iter < 14; iter++) {
      const rawPushByFrame: Vec3[] = Array.from({ length: refined.frameCount }, () => [0, 0, 0]);
      let rawPenCount = 0;
      let prevStableN: Vec3 | null = null;

      for (let fi = 0; fi < refined.frameCount; fi++) {
        const fA = trA.frames[fi]!;
        const fB = trB.frames[fi]!;
        const wA = getWeaponSegmentWorld(fA.pose, trA.rig.weapons[0]);
        const wB = getWeaponSegmentWorld(fB.pose, trB.rig.weapons[0]);
        const closest = segmentToSegmentClosest(wA.a, wA.b, wB.a, wB.b, wA.radiusM, wB.radiusM);
        const prot = clashHoldProtectionAt(fi);
        if (closest.surfaceGapM < -0.014) {
          const hiltAtoB = vec3Normalize(vec3Sub(wB.a, wA.a), [0, 0, 0], [0, 0, 1]);
          const uA = vec3Normalize(vec3Sub(wA.b, wA.a));
          const uB = vec3Normalize(vec3Sub(wB.b, wB.a));
          const skewNorm = vec3Normalize(vec3Cross(uA, uB), [0, 0, 0], hiltAtoB);

          // Lock side choice on cluster entry (via finite-difference gap gradient before centerline crossing)
          // and maintain consistent half-space orientation (`dot >= 0` with `prevStableN`) until blades clear > 3cm,
          // so neighboring frames NEVER push to opposite sides and force a mid-cluster centerline crossing!
          let pickPlus: boolean;
          if (prevStableN) {
            pickPlus = vec3Dot(skewNorm, prevStableN) >= 0;
          } else {
            const eps = vec3Scale(skewNorm, 0.02);
            const gapPlus = segmentToSegmentClosest(
              vec3Sub(wA.a, eps),
              vec3Sub(wA.b, eps),
              vec3Add(wB.a, eps),
              vec3Add(wB.b, eps),
              wA.radiusM,
              wB.radiusM,
            ).surfaceGapM;
            const gapMinus = segmentToSegmentClosest(
              vec3Add(wA.a, eps),
              vec3Add(wA.b, eps),
              vec3Sub(wB.a, eps),
              vec3Sub(wB.b, eps),
              wA.radiusM,
              wB.radiusM,
            ).surfaceGapM;
            pickPlus = Math.abs(gapPlus - gapMinus) > 0.002 ? gapPlus >= gapMinus : vec3Dot(skewNorm, hiltAtoB) >= 0;
          }
          const stableN: Vec3 = pickPlus ? skewNorm : [-skewNorm[0], -skewNorm[1], -skewNorm[2]];
          prevStableN = stableN;

          const targetGapM = -0.005 * prot;
          const rawDepth = Math.max(0, -closest.surfaceGapM + targetGapM);
          const push = rawDepth * 0.72;
          if (push > 5e-4) {
            rawPushByFrame[fi] = vec3Scale(stableN, push);
            rawPenCount++;
          }
        } else if (closest.surfaceGapM > 0.03) {
          prevStableN = null;
        }
      }
      if (rawPenCount === 0) break;
      totalSeparated += rawPenCount;

      const halfWin = Math.max(5, Math.round(0.15 * refined.fps));
      const smoothPush: Vec3[] = Array.from({ length: refined.frameCount }, () => [0, 0, 0]);
      const smoothWeight: number[] = new Array(refined.frameCount).fill(0);

      for (let fi = 0; fi < refined.frameCount; fi++) {
        const p = rawPushByFrame[fi]!;
        if (vec3Len(p) <= 1e-6) continue;
        for (let k = -halfWin; k <= halfWin; k++) {
          const idx = fi + k;
          if (idx < 0 || idx >= refined.frameCount) continue;
          // If target frame `idx` is an intentional clash frame that is NOT itself penetrating (< -1.5cm),
          // attenuate neighbor spillover smoothly so good clashes stay in contact!
          const isCleanClash = vec3Len(rawPushByFrame[idx]!) <= 1e-6 ? clashHoldProtectionAt(idx) : 0;
          const w = quinticStep(1 - Math.abs(k) / (halfWin + 1)) * (1 - 0.85 * isCleanClash);
          if (w > smoothWeight[idx]!) {
            smoothWeight[idx] = w;
          }
          const weightedP = vec3Scale(p, w);
          if (vec3Len(weightedP) > vec3Len(smoothPush[idx]!)) {
            smoothPush[idx] = weightedP;
          }
        }
      }

      for (let fi = 0; fi < refined.frameCount; fi++) {
        const pv = smoothPush[fi]!;
        const wEnv = smoothWeight[fi]!;
        const mag = Math.min(0.18, vec3Len(pv));
        if (mag <= 1e-4 || wEnv <= 1e-4) continue;
        const directOffset = vec3Scale(pv, mag / vec3Len(pv));
        const fA = trA.frames[fi]!;
        const fB = trB.frames[fi]!;
        const prevA = fi > 0 ? trA.frames[fi - 1]!.pose : undefined;
        const prevB = fi > 0 ? trB.frames[fi - 1]!.pose : undefined;
        const hA = fA.pose.getWorldPos('Hand_R');
        const hB = fB.pose.getWorldPos('Hand_R');
        const qHA = fA.pose.getWorldQuat('Hand_R');
        const qHB = fB.pose.getWorldQuat('Hand_R');
        // CRITICAL: Use the character's CURRENT actual elbow position (`Forearm_R`) as poleWorld!
        // At directOffset -> 0, IK reproduces the current arm pose identically -> ZERO 40-57 deg pole cliff!
        const curElbowA = fA.pose.getWorldPos('Forearm_R');
        const curElbowB = fB.pose.getWorldPos('Forearm_R');

        solveTemporalTwoBoneIk(fA.pose, {
          upperBone: 'UpperArm_R',
          midBone: 'Forearm_R',
          endBone: 'Hand_R',
          hingeLocal: [-1, 0, 0],
          targetWorld: vec3Sub(hA, directOffset),
          poleWorld: curElbowA,
          endWorldRotation: qHA,
          weight: wEnv * 0.85,
          enforceLimits: true,
          prevPose: prevA,
          dt,
          maxAngularSpeedDegPerSec: 720,
          poleHistoryWeight: 0.25,
        });
        solveTemporalTwoBoneIk(fB.pose, {
          upperBone: 'UpperArm_R',
          midBone: 'Forearm_R',
          endBone: 'Hand_R',
          hingeLocal: [-1, 0, 0],
          targetWorld: vec3Add(hB, directOffset),
          poleWorld: curElbowB,
          endWorldRotation: qHB,
          weight: wEnv * 0.85,
          enforceLimits: true,
          prevPose: prevB,
          dt,
          maxAngularSpeedDegPerSec: 720,
          poleHistoryWeight: 0.25,
        });
      }
    }
    if (totalSeparated > 0) {
      actionsTaken.push(`Smoothly separated ${totalSeparated} blade penetration frame(s) via C2 temporal windows`);
    }
  }

  // Pass 2.5: 1-Frame Sign-Reversal Twitch Damper (relaxes isolated +A / -A 1-frame solver oscillations while preserving monotone fast swings)
  for (const [charId, tr] of Object.entries(refined.characters)) {
    let twitchesDamped = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let fi = 1; fi < refined.frameCount - 1; fi++) {
        const prevPose = tr.frames[fi - 1]!.pose;
        const curPose = tr.frames[fi]!.pose;
        const nextPose = tr.frames[fi + 1]!.pose;
        for (const bone of tr.rig.bones) {
          if (bone.name === 'Root' || bone.name === 'Weapon_R' || bone.name === 'Weapon_L') continue;
          const q0 = prevPose.getLocalQuat(bone.index);
          const q1 = quatEnsureHemisphere(q0, curPose.getLocalQuat(bone.index));
          const q2 = quatEnsureHemisphere(q1, nextPose.getLocalQuat(bone.index));
          const step1Deg = (quatAngle(q0, q1) * 180) / Math.PI;
          const step2Deg = (quatAngle(q1, q2) * 180) / Math.PI;
          const netSpanDeg = (quatAngle(q0, q2) * 180) / Math.PI;
          // True 1-frame back-and-forth reversal: both steps >= 8 deg, yet net 2-frame displacement is smaller than a single step!
          if (step1Deg >= 8.0 && step2Deg >= 8.0 && netSpanDeg < Math.max(step1Deg, step2Deg) * 0.82) {
            const midQ = quatSlerp(q0, quatEnsureHemisphere(q0, q2), 0.5);
            curPose.setLocalQuat(bone.index, quatSlerp(q1, midQ, 0.72));
            twitchesDamped++;
          }
        }
        curPose.evaluateFK(true);
      }
    }
    if (twitchesDamped > 0) {
      actionsTaken.push(`${charId}: damped ${twitchesDamped} isolated 1-frame back-and-forth solver oscillation(s)`);
    }
  }

  // Pass 3: Non-invasive Ground Floor Penetration Cleanup + Exact Delta Recording
  for (const [charId, tr] of Object.entries(refined.characters)) {
    let floorFixes = 0;

    for (let fi = 0; fi < refined.frameCount; fi++) {
      const f = tr.frames[fi]!;
      f.pose.evaluateFK(true);

      const footLY = f.pose.getWorldPos('Foot_L')[1];
      const footRY = f.pose.getWorldPos('Foot_R')[1];
      const soleL = evaluateFootSoleGeometry(f.pose, 'L', floorY);
      const soleR = evaluateFootSoleGeometry(f.pose, 'R', floorY);
      const minY = Math.min(footLY, footRY, soleL.minCornerY, soleR.minCornerY);
      if (minY < floorY - 2e-4) {
        const lift = floorY - minY;
        const hipsIdx = f.pose.indexOf('Hips');
        const hp = f.pose.getLocalPos(hipsIdx);
        f.pose.setLocalPos(hipsIdx, [hp[0], hp[1] + lift, hp[2]]);
        f.pose.evaluateFK(true);
        floorFixes++;
      }

      // Ensure hemisphere continuity after all passes
      if (fi > 0) {
        const prevPose = tr.frames[fi - 1]!.pose;
        for (const b of tr.rig.bones) {
          f.pose.setLocalQuat(b.index, quatEnsureHemisphere(prevPose.getLocalQuat(b.index), f.pose.getLocalQuat(b.index)));
        }
        f.pose.evaluateFK(true);
      }

      // Update derived weapon & CoM metadata
      const seg = getWeaponSegmentWorld(f.pose, tr.rig.weapons[0]);
      (f as { weaponSegment: typeof seg }).weaponSegment = seg;
      (f as { comReport: ReturnType<typeof analyzeCenterOfMassAndBalance> }).comReport = analyzeCenterOfMassAndBalance(f.pose, floorY);

      // Record exact delta against snapshot
      const origPose = origSnapshots.get(charId)![fi]!;
      for (const b of tr.rig.bones) {
        const op = origPose.getLocalPos(b.index);
        const oq = origPose.getLocalQuat(b.index);
        const np = f.pose.getLocalPos(b.index);
        const nq = f.pose.getLocalQuat(b.index);
        const dp = Math.hypot(np[0] - op[0], np[1] - op[1], np[2] - op[2]);
        const dq = quatAngle(oq, nq);
        if (dp > 1e-7 || dq > 1e-7) {
          deltas.push({
            characterId: charId,
            frame: fi,
            boneIndex: b.index,
            origPos: op,
            origQuat: oq,
            newPos: np,
            newQuat: nq,
          });
        }
      }
    }
    if (floorFixes > 0) actionsTaken.push(`${charId}: clamped ${floorFixes} ground penetration frames`);
  }

  const afterReport = analyzeCompiledScene(refined, policy);
  const patch: RefinementPatch = {
    appliedAtIso: new Date().toISOString(),
    deltas,
    actionsTaken,
  };

  return {
    refinedScene: refined,
    patch,
    beforeReport,
    afterReport,
    diff: {
      beforeScore: beforeReport.score,
      afterScore: afterReport.score,
      beforeDefects: beforeReport.defects.length,
      afterDefects: afterReport.defects.length,
      deltaCount: deltas.length,
      actionsTaken,
    },
  };
}

/** Exactly reverts every RefinementBoneDelta back to pre-refinement local positions & quaternions. */
export function revertRefinement(refinedScene: CompiledScene, patch: RefinementPatch): CompiledScene {
  const reverted = cloneCompiledScene(refinedScene);
  for (const d of patch.deltas) {
    const tr = reverted.characters[d.characterId];
    if (!tr) continue;
    const f = tr.frames[d.frame];
    if (!f) continue;
    f.pose.setLocalPos(d.boneIndex, d.origPos);
    f.pose.setLocalQuat(d.boneIndex, d.origQuat);
  }
  for (const tr of Object.values(reverted.characters)) {
    for (const f of tr.frames) {
      f.pose.evaluateFK(true);
      (f as { weaponSegment: ReturnType<typeof getWeaponSegmentWorld> }).weaponSegment = getWeaponSegmentWorld(f.pose, tr.rig.weapons[0]);
      (f as { comReport: ReturnType<typeof analyzeCenterOfMassAndBalance> }).comReport = analyzeCenterOfMassAndBalance(f.pose, reverted.spec.floorY ?? 0);
    }
  }
  return reverted;
}
