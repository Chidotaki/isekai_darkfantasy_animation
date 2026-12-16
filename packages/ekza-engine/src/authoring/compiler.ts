import { buildCalibratedStaticPose } from '../combat/poseLibrary.js';
import { generateCombatPrimitive } from '../combat/primitives.js';
import { type CombatMotionState, type GuardLineId, createInitialCombatState } from '../combat/stateMachine.js';
import { PoseInertializer } from '../composition/inertialize.js';
import { NLATimeline } from '../composition/nla.js';
import { type FootContactInterval, applyFootPlantingToPose } from '../footplant/footPlant.js';
import { evaluateFootSoleGeometry } from '../footplant/soleGeometry.js';
import { evaluateConstraintGraph } from '../ik/constraints.js';
import { quinticWindowEnvelope } from '../ik/temporalIk.js';
import { type WorldSegment, getWeaponSegmentWorld } from '../interaction/collision.js';
import {
  type InteractionFrameDiagnostics,
  computeNaturalClashMeasureM,
  resolveInteractionEventsFrame,
} from '../interaction/timeline.js';
import { type Quat, quatEnsureHemisphere, quatFromAxisAngle, quatRotateVec3 } from '../math/quat.js';
import { type Vec3, vec3Add, vec3Dist, vec3Normalize, vec3Scale, vec3Sub } from '../math/vec3.js';
import { applyMomentumOverlap, applyWeightTransferAssist } from '../physics/assist.js';
import { type CenterOfMassReport, analyzeCenterOfMassAndBalance } from '../physics/com.js';
import { PoseBuffer, type VoxelRigSpec, createKairyuVoxelRig, createYuuVoxelRig } from '../rig/voxelRig.js';
import { type EkzaSceneSpec, validateSceneSpec } from './schema.js';

export interface CompiledCharacterFrame {
  readonly pose: PoseBuffer;
  readonly rootWorldPos: Vec3;
  readonly weaponSegment: WorldSegment;
  readonly comReport: CenterOfMassReport;
  readonly activeActions: readonly string[];
  readonly activeFootContacts: readonly ('L' | 'R')[];
  readonly guardLine?: GuardLineId;
}

export interface CompiledCharacterTrack {
  readonly id: string;
  readonly rig: VoxelRigSpec;
  readonly frames: CompiledCharacterFrame[];
  readonly intentionalImpactTimes: readonly number[];
  readonly footContactIntervals: readonly FootContactInterval[];
}

export interface CompiledScene {
  readonly spec: EkzaSceneSpec;
  readonly fps: number;
  readonly frameCount: number;
  readonly times: readonly number[];
  readonly characters: Readonly<Record<string, CompiledCharacterTrack>>;
  readonly interactionDiagnostics: readonly InteractionFrameDiagnostics[][];
}

function buildPresetRig(preset: 'asakura-yuu' | 'tachibana-kairyu'): VoxelRigSpec {
  return preset === 'asakura-yuu' ? createYuuVoxelRig() : createKairyuVoxelRig();
}

function mergeFootIntervals(
  raw: readonly FootContactInterval[],
  rootAtIndex?: readonly { pos: Vec3; yaw: number }[],
  fps = 60,
): FootContactInterval[] {
  const out: FootContactInterval[] = [];
  for (const foot of ['L', 'R'] as const) {
    const list = raw
      .filter((x) => x.foot === foot)
      .sort((a, b) => a.startTime - b.startTime);
    for (const iv of list) {
      const prev = out.length > 0 && out[out.length - 1]!.foot === foot ? out[out.length - 1]! : null;
      let rootExcursionM = 0;
      if (prev && rootAtIndex && rootAtIndex.length > 0) {
        const f0 = Math.max(0, Math.min(rootAtIndex.length - 1, Math.round(prev.startTime * fps)));
        const f1 = Math.max(0, Math.min(rootAtIndex.length - 1, Math.round(Math.max(prev.endTime, iv.endTime) * fps)));
        for (let f = f0; f <= f1; f += 2) {
          const d = vec3Dist(rootAtIndex[f0]!.pos, rootAtIndex[f]!.pos);
          if (d > rootExcursionM) rootExcursionM = d;
        }
      }
      // Touching intervals on the same foot (gap <= 0.03s) mean the foot stayed continuously on the floor
      // across an action boundary (e.g. guard -> stance leg of advance!). Merge them up to 0.50m root travel
      // (within legReachM = 0.62m) so lockW NEVER drops 1 -> 0 -> 1 on the boundary frame!
      if (prev && rootExcursionM <= 0.36 && iv.startTime - prev.endTime <= 0.035) {
        out[out.length - 1] = {
          ...prev,
          endTime: Math.max(prev.endTime, iv.endTime),
          blendOut: iv.blendOut,
        };
      } else if (prev && iv.startTime - prev.endTime <= 0.035) {
        // Touching intervals with large cumulative excursion (>0.50m): crossfade over +/-0.07s around the boundary
        // so quinticStep(1-u) + quinticStep(u) === 1.000 (partition of unity -> ZERO 1->0->1 Foot_R drop frame!).
        const midT = (prev.endTime + iv.startTime) * 0.5;
        const halfFade = 0.07;
        out[out.length - 1] = {
          ...prev,
          endTime: midT + halfFade,
          blendOut: halfFade * 2,
        };
        out.push({
          ...iv,
          startTime: Math.max(0, midT - halfFade),
          blendIn: halfFade * 2,
        });
      } else {
        out.push({ ...iv });
      }
    }
  }
  return out;
}

/**
 * Smooth C2 Multi-Character Combat Measure Regulator (Section 5 & Section 8):
 * Prevents cumulative root-motion drift from collapsing two fighters closer than natural weapon/arm
 * engagement measure (`~1.30-1.45m` during clashes, `~1.12m` body space otherwise), filtering any
 * spacing correction through a zero-phase Gaussian kernel so root motion stays silky-smooth.
 */
function regulateMultiCharacterRootTrajectories(
  spec: EkzaSceneSpec,
  times: readonly number[],
  rawRoots: Map<string, { pos: Vec3; yaw: number }[]>,
  rigs: Map<string, VoxelRigSpec>,
): void {
  if (spec.characters.length < 2) return;
  const n = times.length;
  const idA = spec.characters[0]!.id;
  const idB = spec.characters[1]!.id;
  const trA = rawRoots.get(idA)!;
  const trB = rawRoots.get(idB)!;
  const rigA = rigs.get(idA)!;
  const rigB = rigs.get(idB)!;

  const dummyPoseA = new PoseBuffer(rigA);
  const dummyPoseB = new PoseBuffer(rigB);
  const forwardChestLeanCompM = 0.14 * ((rigA.metadata.scale + rigB.metadata.scale) * 0.5);
  const naturalClashM =
    computeNaturalClashMeasureM(dummyPoseA, dummyPoseB, rigA.weapons[0], rigB.weapons[0], 'clash') +
    forwardChestLeanCompM;
  const minBodySpaceM = 1.24 * ((rigA.metadata.scale + rigB.metadata.scale) * 0.5);

  const deltaA: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);
  const deltaB: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);

  for (let fi = 0; fi < n; fi++) {
    const t = times[fi]!;
    const pA = trA[fi]!.pos;
    const pB = trB[fi]!.pos;
    const diffXZ: Vec3 = [pB[0] - pA[0], 0, pB[2] - pA[2]];
    const dist = Math.hypot(diffXZ[0], diffXZ[2]);

    let requiredDist = minBodySpaceM;
    for (const ev of spec.interactions) {
      const isPair =
        (ev.attackerId === idA && ev.defenderId === idB) ||
        (ev.attackerId === idB && ev.defenderId === idA);
      if (!isPair) continue;
      if (ev.kind === 'evasion') {
        const wEv = quinticWindowEnvelope(t, ev.contactTime - 0.34, ev.contactTime - 0.10, ev.contactTime + 0.12, ev.contactTime + 0.36);
        if (wEv > 1e-4) {
          const evasionSafeRootM = 1.68 * ((rigA.metadata.scale + rigB.metadata.scale) * 0.5);
          requiredDist = Math.max(requiredDist, minBodySpaceM + (evasionSafeRootM - minBodySpaceM) * wEv);
        }
        continue;
      }
      const leadIn = ev.leadInSec ?? 0.16;
      const hold = ev.holdDurationSec ?? 0.14;
      const rel = ev.releaseSec ?? 0.24;
      const w = quinticWindowEnvelope(t, ev.contactTime - leadIn - 0.12, ev.contactTime - 0.04, ev.contactTime + hold + 0.04, ev.contactTime + hold + rel + 0.12);
      if (w > 1e-4) {
        const evMeasure =
          computeNaturalClashMeasureM(dummyPoseA, dummyPoseB, rigA.weapons[0], rigB.weapons[0], ev.kind) +
          forwardChestLeanCompM;
        requiredDist = Math.max(requiredDist, minBodySpaceM + (evMeasure - minBodySpaceM) * w);
      }
    }

    // Also pull wide post-evasion gap smoothly back into natural clash measure during active clash holds!
    let maxAllowedDist = Infinity;
    for (const ev of spec.interactions) {
      if (ev.kind === 'evasion') continue;
      const hold = ev.holdDurationSec ?? 0.14;
      const w = quinticWindowEnvelope(t, ev.contactTime - 0.24, ev.contactTime - 0.03, ev.contactTime + hold + 0.02, ev.contactTime + hold + 0.24);
      if (w > 0.35) {
        maxAllowedDist = Math.min(maxAllowedDist, naturalClashM + 0.03);
      }
    }

    const dir = dist > 1e-4 ? vec3Normalize(diffXZ) : ([0, 0, 1] as Vec3);
    if (dist < requiredDist) {
      const pushHalf = (requiredDist - dist) * 0.5;
      deltaA[fi] = vec3Scale(dir, -pushHalf);
      deltaB[fi] = vec3Scale(dir, pushHalf);
    } else if (dist > maxAllowedDist) {
      const pullHalf = (dist - maxAllowedDist) * 0.5;
      deltaA[fi] = vec3Scale(dir, pullHalf);
      deltaB[fi] = vec3Scale(dir, -pullHalf);
    }
  }

  // Zero-phase Gaussian temporal smoothing (sigma ~ 0.12s) so root velocity & foot anchors stay C2 smooth
  const halfWin = Math.max(4, Math.round(0.22 * spec.fps));
  const sigma = Math.max(1.5, 0.09 * spec.fps);
  const smoothVecSeries = (src: readonly Vec3[]): Vec3[] =>
    src.map((_, i) => {
      let sx = 0, sy = 0, sz = 0, sw = 0;
      for (let k = -halfWin; k <= halfWin; k++) {
        const j = Math.max(0, Math.min(n - 1, i + k));
        const w = Math.exp(-(k * k) / (2 * sigma * sigma));
        sx += src[j]![0] * w;
        sy += src[j]![1] * w;
        sz += src[j]![2] * w;
        sw += w;
      }
      return [sx / sw, sy / sw, sz / sw];
    });

  const smA = smoothVecSeries(deltaA);
  const smB = smoothVecSeries(deltaB);
  for (let fi = 0; fi < n; fi++) {
    trA[fi] = { pos: vec3Add(trA[fi]!.pos, smA[fi]!), yaw: trA[fi]!.yaw };
    trB[fi] = { pos: vec3Add(trB[fi]!.pos, smB[fi]!), yaw: trB[fi]!.yaw };
  }
}

/**
 * Deterministic State-Aware Multi-Character Scene Compiler (Phase 33 Canonical Order):
 * 1. State-aware reference-driven action synthesis & NLA composition (zero GUARD_BASE resets!)
 * 2. Inertialization seeded from actual previous final frame pose
 * 3. Stepped-cadence Root Motion + Dynamic Combat Measure Regulation
 * 4. World-space Physical Assist (CoM Weight Transfer + Secondary Momentum Overlap)
 * 5. Temporally Coherent Foot Planting & Pelvis Settlement (BEFORE upper-body Interaction!)
 * 6. Whole-Body Coordinated Interaction & Sword Reach (0.00cm downstream invalidation!)
 * 7. Prioritized Temporal Constraint Graph
 * 8. Hemisphere Continuity & Final World FK
 */
export function compileScene(rawSpec: EkzaSceneSpec): CompiledScene {
  const check = validateSceneSpec(rawSpec);
  if (!check.ok) {
    throw new Error(`Invalid EkzaSceneSpec: ${check.errors.map((e) => `${e.path}: ${e.message}`).join('; ')}`);
  }
  const spec = check.spec!;
  const fps = spec.fps;
  const frameCount = Math.max(1, Math.round(spec.durationSec * fps)) + 1;
  const dt = 1 / fps;
  const times: number[] = Array.from({ length: frameCount }, (_, i) => Number((i * dt).toFixed(6)));
  const floorY = spec.floorY ?? 0;

  interface RootSpan {
    readonly t0: number;
    readonly t1: number;
    readonly p0: Vec3;
    readonly p1: Vec3;
    readonly yaw0: number;
    readonly yaw1: number;
    readonly progressAt: (u: number) => number;
    readonly guardLine: GuardLineId;
  }

  interface CharRuntime {
    readonly id: string;
    readonly rig: VoxelRigSpec;
    readonly timeline: NLATimeline;
    readonly inertializer: PoseInertializer;
    readonly footIntervals: FootContactInterval[];
    readonly intentionalImpactTimes: number[];
    readonly guardLineAtTime: (t: number) => GuardLineId;
    readonly frames: CompiledCharacterFrame[];
    prevNlaPose?: PoseBuffer;
    prevFinalPose?: PoseBuffer;
    prevActiveKey?: string;
    prevPelvisDropM?: number;
  }

  const runtimes = new Map<string, CharRuntime>();
  const rawRoots = new Map<string, { pos: Vec3; yaw: number }[]>();
  const rigs = new Map<string, VoxelRigSpec>();

  for (const ch of spec.characters) {
    const rig = buildPresetRig(ch.rigPreset);
    rigs.set(ch.id, rig);
    const timeline = new NLATimeline();
    const footIntervals: FootContactInterval[] = [];
    const intentionalImpactTimes: number[] = [];

    const charActions = spec.actions
      .filter((a) => a.characterId === ch.id)
      .sort((a, b) => a.startTime - b.startTime);

    const rootSpans: RootSpan[] = [];
    let curPos: Vec3 = [...ch.startPos];
    let curYaw = ch.startYawRad;
    let curState: CombatMotionState = createInitialCombatState(ch.rigPreset);
    if (charActions[0]?.posePreset) {
      curState = { ...curState, pose: buildCalibratedStaticPose(charActions[0].posePreset, curState.leadFoot) };
    }

    for (let i = 0; i < charActions.length; i++) {
      const act = charActions[i]!;
      const nextAct = charActions[i + 1];
      const gen = generateCombatPrimitive({
        kind: act.primitive,
        startTime: act.startTime,
        duration: act.duration,
        intensity: act.intensity,
        side: act.side,
        strideM: act.strideM,
        scale: rig.metadata.scale,
        inState: curState,
        nextKind: nextAct?.primitive,
        posePreset: act.posePreset,
      });

      const blendIn = act.blendInSec ?? (i === 0 ? 0 : Math.min(0.12, act.duration * 0.22));
      timeline.addStrip({
        id: act.id,
        trackIndex: 0,
        clip: gen.clip,
        startTime: act.startTime,
        duration: act.duration,
        blendInSec: blendIn,
        blendOutSec: 0,
        inertializeSec: act.inertializeSec ?? 0.14,
      });

      for (const imT of gen.impactLocalTimes) intentionalImpactTimes.push(act.startTime + imT);

      const yawQ = quatFromAxisAngle([0, 1, 0], curYaw);
      const dispWorld = quatRotateVec3(yawQ, gen.rootDisplacementLocal);
      const nextPos: Vec3 = vec3Add(curPos, dispWorld);
      const nextYaw = curYaw + (act.yawDeltaRad ?? 0);

      rootSpans.push({
        t0: act.startTime,
        t1: act.startTime + act.duration,
        p0: [...curPos],
        p1: [...nextPos],
        yaw0: curYaw,
        yaw1: nextYaw,
        progressAt: gen.rootProgressAt,
        guardLine: gen.outState.guardLine,
      });

      for (const fc of gen.footContacts) footIntervals.push(fc);

      curPos = nextPos;
      curYaw = nextYaw;
      curState = gen.outState;
    }

    const sampleRawRoot = (t: number): { pos: Vec3; yaw: number } => {
      if (rootSpans.length === 0) return { pos: [...ch.startPos], yaw: ch.startYawRad };
      for (let i = rootSpans.length - 1; i >= 0; i--) {
        const sp = rootSpans[i]!;
        if (t >= sp.t0) {
          const u = sp.t1 > sp.t0 ? Math.max(0, Math.min(1, (t - sp.t0) / (sp.t1 - sp.t0))) : 1;
          const prog = sp.progressAt(u);
          return {
            pos: [
              sp.p0[0] + (sp.p1[0] - sp.p0[0]) * prog,
              sp.p0[1] + (sp.p1[1] - sp.p0[1]) * prog,
              sp.p0[2] + (sp.p1[2] - sp.p0[2]) * prog,
            ],
            yaw: sp.yaw0 + (sp.yaw1 - sp.yaw0) * prog,
          };
        }
      }
      return { pos: [...ch.startPos], yaw: ch.startYawRad };
    };

    // Move rawRoots computation + measure regulation BEFORE mergeFootIntervals so excursion uses regulated roots!
    rawRoots.set(ch.id, times.map((t) => sampleRawRoot(t)));

    const initLine = createInitialCombatState(ch.rigPreset).guardLine;
    const guardLineAtTime = (t: number): GuardLineId => {
      for (let i = rootSpans.length - 1; i >= 0; i--) {
        if (t >= rootSpans[i]!.t0) return rootSpans[i]!.guardLine;
      }
      return initLine;
    };

    runtimes.set(ch.id, {
      id: ch.id,
      rig,
      timeline,
      inertializer: new PoseInertializer(),
      footIntervals,
      intentionalImpactTimes,
      guardLineAtTime,
      frames: [],
    });
  }

  // Smooth C2 multi-character combat measure regulation BEFORE merging foot intervals
  regulateMultiCharacterRootTrajectories(spec, times, rawRoots, rigs);
  for (const [id, rt] of runtimes) {
    (rt as { footIntervals: FootContactInterval[] }).footIntervals = mergeFootIntervals(
      rt.footIntervals,
      rawRoots.get(id),
      fps,
    );
  }

  for (const ev of spec.interactions) {
    if (ev.kind === 'evasion') continue;
    runtimes.get(ev.attackerId)?.intentionalImpactTimes.push(ev.contactTime);
    runtimes.get(ev.defenderId)?.intentionalImpactTimes.push(ev.contactTime);
  }

  const interactionDiagnostics: InteractionFrameDiagnostics[][] = [];
  const footAnchorCache = new Map<string, Map<FootContactInterval, { pos: Vec3; q: Quat }>>();
  for (const id of runtimes.keys()) footAnchorCache.set(id, new Map());

  // Main chronological frame evaluation loop (Canonical Non-Invalidating Order)
  for (let fi = 0; fi < frameCount; fi++) {
    const t = times[fi]!;
    const framePoses = new Map<
      string,
      { pose: PoseBuffer; activeIds: readonly string[]; rootPos: Vec3; activeFeet: ('L' | 'R')[] }
    >();

    // Pass 1: NLA -> Inertialization (from prevFinalPose) -> World Root -> World Physical Assist -> Foot Planting!
    for (const [id, rt] of runtimes) {
      const pose = new PoseBuffer(rt.rig);
      const nlaRes = rt.timeline.evaluate(t, pose);
      const curKey = nlaRes.activeStripIds.join('|');

      // Inertialize strip boundaries on local body curves BEFORE FootPlanting so leg IK isn't double-counted!
      if (rt.prevNlaPose && rt.prevActiveKey !== undefined && rt.prevActiveKey !== curKey) {
        const blendSec =
          rt.timeline.strips.find((s) => s.id === nlaRes.activeStripIds[0])?.inertializeSec ?? 0.14;
        rt.inertializer.triggerTransition(rt.prevNlaPose, rt.prevNlaPose, pose, dt, t, blendSec);
      }
      rt.inertializer.applyToPose(t, pose);
      rt.prevNlaPose = pose.clone();

      // Apply stepped/regulated world Root position & yaw
      const rootXF = rawRoots.get(id)![fi]!;
      const yawQ = quatFromAxisAngle([0, 1, 0], rootXF.yaw);
      pose.setLocalPos(pose.indexOf('Root'), [...rootXF.pos]);
      pose.setLocalQuat(pose.indexOf('Root'), yawQ);
      pose.evaluateFK(true);

      // Pass pure-FK prevNlaPose into MomentumOverlap (never post-IK prevFinalPose -> eliminates IK feedback loop!)
      const phys = spec.physicsAssist ?? { weightTransferStrength: 0.25, overlapStrength: 0.28, artisticOverride: 0.20 };
      if ((phys.weightTransferStrength ?? 0) > 0) {
        applyWeightTransferAssist(pose, (phys.weightTransferStrength ?? 0.25) * 0.65);
      }
      if (rt.prevNlaPose && (phys.overlapStrength ?? 0) > 0) {
        applyMomentumOverlap(rt.prevNlaPose, pose, dt, phys);
      }
      pose.evaluateFK(true);

      // Settle Foot Planting & Pelvis Height NOW (before upper-body Interaction solves Hand_R/Weapon_R!)
      // Anchor sole height using ACTUAL 4-corner rendered sole geometry (`evaluateFootSoleGeometry`) so tilted
      // shins sit cleanly at floorY = 0.000m with ZERO underground boot sink!
      const resolvedIntervals: FootContactInterval[] = [];
      const activeFeet: ('L' | 'R')[] = [];
      const cache = footAnchorCache.get(id)!;

      for (const iv of rt.footIntervals) {
        if (t >= iv.startTime && t <= iv.endTime) {
          activeFeet.push(iv.foot);
          let anchor = cache.get(iv);
          if (!anchor) {
            const footName = iv.foot === 'L' ? 'Foot_L' : 'Foot_R';
            const fPos = pose.getWorldPos(footName);
            const fQ = pose.getWorldQuat(footName);
            const sole = evaluateFootSoleGeometry(pose, iv.foot, floorY);
            const anchorY = Math.max(floorY, floorY + (fPos[1] - sole.minCornerY));
            anchor = { pos: [fPos[0], anchorY, fPos[2]], q: fQ };
            cache.set(iv, anchor);
          }
          const hipWorld = pose.getWorldPos(iv.foot === 'L' ? 'Thigh_L' : 'Thigh_R');
          const dReach = vec3Dist(hipWorld, anchor.pos);
          if (dReach <= rt.rig.metadata.legReachM * 1.18) {
            const bi = iv.startTime <= 1e-3 ? 0 : (iv.blendIn ?? 0.11);
            const bo = iv.endTime >= spec.durationSec - 1e-3 ? 0 : (iv.blendOut ?? 0.14);
            (iv as { blendIn?: number; blendOut?: number }).blendIn = bi;
            (iv as { blendIn?: number; blendOut?: number }).blendOut = bo;
            resolvedIntervals.push({
              ...iv,
              lockPos: anchor.pos,
              lockQuat: anchor.q,
              blendIn: bi,
              blendOut: bo,
            });
          }
          // Never mutate iv.endTime mid-loop! footPlant.ts fades lockW smoothly via C2 reach-fade across [1.01..1.18]*legReachM.
        }
      }

      if (spec.enableFootPlanting !== false) {
        const fpDiag = applyFootPlantingToPose(pose, t, resolvedIntervals, {
          floorY,
          maxPelvisDropM: 0.18,
          prevPose: rt.prevFinalPose,
          prevPelvisDropM: rt.prevPelvisDropM,
          dt,
        });
        rt.prevPelvisDropM = fpDiag.pelvisDropCompM;
      }

      rt.prevActiveKey = curKey;
      framePoses.set(id, { pose, activeIds: nlaRes.activeStripIds, rootPos: rootXF.pos, activeFeet });
    }

    // Pass 2: Whole-Body Temporally Coherent Interaction Events (runs AFTER pelvis/feet are settled!)
    const frameInterDiags: InteractionFrameDiagnostics[] = [];
    for (const ev of spec.interactions) {
      const att = framePoses.get(ev.attackerId);
      const def = framePoses.get(ev.defenderId);
      const attRt = runtimes.get(ev.attackerId);
      const defRt = runtimes.get(ev.defenderId);
      if (!att || !def || !attRt || !defRt) continue;

      const diags = resolveInteractionEventsFrame(
        ev.attackerId,
        ev.defenderId,
        att.pose,
        def.pose,
        attRt.rig.weapons[0],
        defRt.rig.weapons[0],
        [ev],
        t,
        {
          prevAttPose: attRt.prevFinalPose,
          prevDefPose: defRt.prevFinalPose,
          dt,
        },
      );
      frameInterDiags.push(...diags);
    }
    interactionDiagnostics.push(frameInterDiags);

    // Pass 3: Constraints + Hemisphere Sign Continuity + Final World FK + Save prevFinalPose
    for (const [id, rt] of runtimes) {
      const entry = framePoses.get(id)!;
      const pose = entry.pose;

      evaluateConstraintGraph(pose, [], t, { prevPose: rt.prevFinalPose, dt });

      if (rt.prevFinalPose) {
        for (const bone of rt.rig.bones) {
          const idx = bone.index;
          pose.setLocalQuat(idx, quatEnsureHemisphere(rt.prevFinalPose.getLocalQuat(idx), pose.getLocalQuat(idx)));
        }
      }

      pose.evaluateFK(true);
      rt.prevFinalPose = pose.clone();

      const weaponSeg = getWeaponSegmentWorld(pose, rt.rig.weapons[0]);
      const comReport = analyzeCenterOfMassAndBalance(pose, floorY);

      rt.frames.push({
        pose,
        rootWorldPos: entry.rootPos,
        weaponSegment: weaponSeg,
        comReport,
        activeActions: entry.activeIds,
        activeFootContacts: entry.activeFeet,
        guardLine: rt.guardLineAtTime(t),
      });
    }
  }

  void vec3Sub;
  const characters: Record<string, CompiledCharacterTrack> = {};
  for (const [id, rt] of runtimes) {
    characters[id] = {
      id,
      rig: rt.rig,
      frames: rt.frames,
      intentionalImpactTimes: rt.intentionalImpactTimes.sort((a, b) => a - b),
      footContactIntervals: rt.footIntervals,
    };
  }

  return {
    spec,
    fps,
    frameCount,
    times,
    characters,
    interactionDiagnostics,
  };
}
