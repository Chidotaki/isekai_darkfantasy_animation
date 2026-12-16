import { type Transform, mat4Decompose, xfInvert, xfMultiply } from '../math/mat4.js';
import { type Quat, quatAngle, quatFromBasis, quatInvert, quatMultiply, quatNormalize, quatRotateVec3, quatShortestArc, quatSlerp } from '../math/quat.js';
import { type ReadonlyVec3, type Vec3, vec3Add, vec3Cross, vec3Dist, vec3Len, vec3Lerp, vec3Normalize, vec3Scale, vec3Sub } from '../math/vec3.js';
import { type PoseBuffer, type VoxelBoneName } from '../rig/voxelRig.js';
import { quinticStep, stepQuatWithinTrustRegion } from './temporalIk.js';

export type ConstraintKind =
  | 'position'
  | 'rotation'
  | 'orientation'
  | 'parent'
  | 'lookAt'
  | 'aim'
  | 'distance'
  | 'copyTransform';

export interface InfluenceWindow {
  readonly startTime: number;
  readonly endTime: number;
  readonly blendIn?: number;
  readonly blendOut?: number;
}

export interface AxisMask {
  readonly x: boolean;
  readonly y: boolean;
  readonly z: boolean;
}

export interface ConstraintTarget {
  readonly pose?: PoseBuffer; // Defaults to same character pose if omitted
  readonly bone?: VoxelBoneName;
  readonly worldPos?: ReadonlyVec3;
  readonly worldQuat?: Quat;
}

export interface RigConstraint {
  readonly id: string;
  readonly kind: ConstraintKind;
  readonly drivenBone: VoxelBoneName;
  readonly target: ConstraintTarget;
  readonly priority: number; // lower solves first
  readonly weight: number;
  readonly influenceWindow?: InfluenceWindow;
  readonly maintainOffset?: boolean;
  readonly offsetPos?: ReadonlyVec3;
  readonly offsetQuat?: Quat;
  readonly axisMask?: AxisMask;
  readonly aimAxisLocal?: ReadonlyVec3;
  readonly upAxisLocal?: ReadonlyVec3;
  readonly worldUp?: ReadonlyVec3;
  readonly minDistance?: number;
  readonly maxDistance?: number;
  readonly enabled?: boolean;
}

export interface ConstraintDiagEntry {
  readonly id: string;
  readonly kind: ConstraintKind;
  readonly drivenBone: VoxelBoneName;
  readonly activeWeight: number;
  readonly residualPosM: number;
  readonly residualRotRad: number;
  readonly warning?: string;
}

export interface ConstraintGraphDiagnostics {
  readonly evaluatedCount: number;
  readonly cyclesDetected: readonly string[];
  readonly conflicts: readonly string[];
  readonly entries: readonly ConstraintDiagEntry[];
}

export function evaluateInfluenceWindow(baseWeight: number, time: number, win?: InfluenceWindow): number {
  if (!win) return Math.max(0, Math.min(1, baseWeight));
  if (time < win.startTime || time > win.endTime) return 0;
  let w = 1;
  const bi = win.blendIn ?? 0;
  const bo = win.blendOut ?? 0;
  if (bi > 1e-6 && time < win.startTime + bi) {
    w = Math.min(w, quinticStep((time - win.startTime) / bi));
  }
  if (bo > 1e-6 && time > win.endTime - bo) {
    w = Math.min(w, quinticStep((win.endTime - time) / bo));
  }
  return Math.max(0, Math.min(1, baseWeight * w));
}

function resolveTargetWorld(c: RigConstraint, selfPose: PoseBuffer): Transform {
  const tPose = c.target.pose ?? selfPose;
  if (c.target.bone) {
    tPose.evaluateFK();
    return tPose.getWorldTransform(tPose.indexOf(c.target.bone));
  }
  return {
    t: c.target.worldPos ? [c.target.worldPos[0], c.target.worldPos[1], c.target.worldPos[2]] : [0, 0, 0],
    q: c.target.worldQuat ? [...c.target.worldQuat] : [0, 0, 0, 1],
    s: [1, 1, 1],
  };
}

/**
 * Deterministic Prioritized Constraint Solver:
 * Sorts by topological parent->child order and explicit priority, detects dependency cycles &
 * competing constraints on the same driven bone, and evaluates constraints with residual telemetry.
 */
export function evaluateConstraintGraph(
  pose: PoseBuffer,
  constraints: readonly RigConstraint[],
  time: number,
  temporal?: { readonly prevPose?: PoseBuffer; readonly dt?: number; readonly maxAngularSpeedDegPerSec?: number },
): ConstraintGraphDiagnostics {
  const active = constraints.filter((c) => c.enabled !== false);
  const cyclesDetected: string[] = [];
  const conflicts: string[] = [];
  const entries: ConstraintDiagEntry[] = [];

  // Detect multiple active high-weight constraints driving the exact same bone & channel
  const byBoneAndType = new Map<string, RigConstraint[]>();
  for (const c of active) {
    const aw = evaluateInfluenceWindow(c.weight, time, c.influenceWindow);
    if (aw <= 1e-5) continue;
    const key = `${c.drivenBone}:${c.kind === 'copyTransform' ? 'all' : c.kind}`;
    const list = byBoneAndType.get(key) ?? [];
    list.push(c);
    byBoneAndType.set(key, list);
  }
  for (const [key, list] of byBoneAndType) {
    if (list.length > 1) {
      conflicts.push(`Competing constraints on ${key}: [${list.map((x) => x.id).join(', ')}]`);
    }
  }

  // Detect direct self-dependency cycles (A->B and B->A within same pose)
  const edges = new Map<string, Set<string>>();
  for (const c of active) {
    if ((!c.target.pose || c.target.pose === pose) && c.target.bone) {
      if (c.target.bone === c.drivenBone) {
        cyclesDetected.push(`Self-cycle on ${c.drivenBone} (${c.id})`);
      }
      const set = edges.get(c.drivenBone) ?? new Set<string>();
      set.add(c.target.bone);
      edges.set(c.drivenBone, set);
    }
  }
  for (const [a, deps] of edges) {
    for (const b of deps) {
      if (edges.get(b)?.has(a)) {
        cyclesDetected.push(`Mutual constraint cycle between ${a} and ${b}`);
      }
    }
  }

  // Stable sort by priority ascending, then skeleton hierarchy index ascending (parent before child)
  const sorted = [...active].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return pose.indexOf(a.drivenBone) - pose.indexOf(b.drivenBone);
  });

  let evaluatedCount = 0;

  for (const c of sorted) {
    const w = evaluateInfluenceWindow(c.weight, time, c.influenceWindow);
    if (w <= 1e-5) continue;
    evaluatedCount++;

    const idx = pose.indexOf(c.drivenBone);
    const parentIdx = pose.rig.bones[idx]!.parentIndex;
    pose.evaluateFK();
    const curWorld = pose.getWorldTransform(idx);
    const parentWorld: Transform =
      parentIdx === -1 ? { t: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1] } : pose.getWorldTransform(parentIdx);
    const parentInv = xfInvert(parentWorld);
    const targetWorld = resolveTargetWorld(c, pose);
    const mask = c.axisMask ?? { x: true, y: true, z: true };

    let desiredWorldT: Vec3 = [...curWorld.t];
    let desiredWorldQ: Quat = [...curWorld.q];
    let warning: string | undefined;

    if (c.kind === 'position') {
      const off = c.offsetPos ?? [0, 0, 0];
      const tgt = vec3Add(targetWorld.t, off);
      desiredWorldT = [
        mask.x ? tgt[0] : curWorld.t[0],
        mask.y ? tgt[1] : curWorld.t[1],
        mask.z ? tgt[2] : curWorld.t[2],
      ];
    } else if (c.kind === 'rotation' || c.kind === 'orientation') {
      const offQ = c.offsetQuat ?? [0, 0, 0, 1];
      desiredWorldQ = quatNormalize(quatMultiply(targetWorld.q, offQ));
    } else if (c.kind === 'copyTransform') {
      const offT = c.offsetPos ?? [0, 0, 0];
      const offQ = c.offsetQuat ?? [0, 0, 0, 1];
      desiredWorldT = vec3Add(targetWorld.t, offT);
      desiredWorldQ = quatNormalize(quatMultiply(targetWorld.q, offQ));
    } else if (c.kind === 'parent') {
      const offXf: Transform = {
        t: c.offsetPos ? [...c.offsetPos] : [0, 0, 0],
        q: c.offsetQuat ? [...c.offsetQuat] : [0, 0, 0, 1],
        s: [1, 1, 1],
      };
      const combined = xfMultiply(targetWorld, offXf);
      desiredWorldT = combined.t;
      desiredWorldQ = combined.q;
    } else if (c.kind === 'lookAt' || c.kind === 'aim') {
      const dir = vec3Sub(targetWorld.t, curWorld.t);
      const len = vec3Len(dir);
      if (len < 1e-6) {
        warning = `Zero aim distance for ${c.id}`;
      } else {
        const fwd = vec3Normalize(dir);
        const worldUp = c.worldUp ?? [0, 1, 0];
        const aimAxis = vec3Normalize(c.aimAxisLocal ?? [0, 0, 1]);
        const upAxis = vec3Normalize(c.upAxisLocal ?? [0, 1, 0]);
        // Construct world rotation taking aimAxis->fwd with upAxis aligned toward worldUp
        const qAlign = quatShortestArc(aimAxis, fwd);
        const curUpWorld = quatRotateVec3(qAlign, upAxis);
        const curUpProj = vec3Normalize(vec3Sub(curUpWorld, vec3Scale(fwd, vec3Cross(fwd, curUpWorld)[0] * 0 + (curUpWorld[0] * fwd[0] + curUpWorld[1] * fwd[1] + curUpWorld[2] * fwd[2]))));
        const tgtUpProjRaw = vec3Sub(worldUp, vec3Scale(fwd, worldUp[0] * fwd[0] + worldUp[1] * fwd[1] + worldUp[2] * fwd[2]));
        if (vec3Len(tgtUpProjRaw) > 1e-5 && vec3Len(curUpProj) > 1e-5) {
          const tgtUpProj = vec3Normalize(tgtUpProjRaw);
          const right = vec3Cross(tgtUpProj, fwd);
          const upOrtho = vec3Cross(fwd, right);
          if (vec3Len(right) > 1e-5) {
            const qTwist = quatShortestArc(curUpProj, upOrtho);
            desiredWorldQ = quatNormalize(quatMultiply(qTwist, qAlign));
          } else {
            desiredWorldQ = qAlign;
          }
        } else {
          desiredWorldQ = qAlign;
        }
        void quatFromBasis;
      }
    } else if (c.kind === 'distance') {
      const delta = vec3Sub(curWorld.t, targetWorld.t);
      const d = vec3Len(delta);
      const minD = c.minDistance ?? 0;
      const maxD = c.maxDistance ?? Infinity;
      const clamped = Math.max(minD, Math.min(maxD, d));
      if (Math.abs(clamped - d) > 1e-5) {
        const dir = d > 1e-6 ? vec3Scale(delta, 1 / d) : ([0, 0, 1] as Vec3);
        desiredWorldT = vec3Add(targetWorld.t, vec3Scale(dir, clamped));
      }
    }

    const blendedT = vec3Lerp(curWorld.t, desiredWorldT, w);
    const blendedQ = quatSlerp(curWorld.q, desiredWorldQ, w);

    // Convert desired world back to parent local
    const newLocalXf = xfMultiply(parentInv, { t: blendedT, q: blendedQ, s: curWorld.s });
    if (c.kind === 'position' || c.kind === 'parent' || c.kind === 'copyTransform' || c.kind === 'distance') {
      pose.setLocalPos(idx, newLocalXf.t);
    }
    if (
      c.kind === 'rotation' ||
      c.kind === 'orientation' ||
      c.kind === 'parent' ||
      c.kind === 'copyTransform' ||
      c.kind === 'lookAt' ||
      c.kind === 'aim'
    ) {
      let qLocal = newLocalXf.q;
      if (temporal?.prevPose && temporal.dt && temporal.dt > 1e-5) {
        const maxDeg = temporal.maxAngularSpeedDegPerSec ?? 720;
        qLocal = stepQuatWithinTrustRegion(
          temporal.prevPose.getLocalQuat(idx),
          qLocal,
          ((maxDeg * temporal.dt) * Math.PI) / 180,
        ).q;
      }
      pose.setLocalQuat(idx, qLocal);
    }
    pose.evaluateFK(true);
    const afterWorld = pose.getWorldTransform(idx);
    const residualPosM =
      c.kind === 'rotation' || c.kind === 'orientation' || c.kind === 'lookAt' || c.kind === 'aim'
        ? 0
        : vec3Dist(afterWorld.t, desiredWorldT);
    const residualRotRad =
      c.kind === 'position' || c.kind === 'distance' ? 0 : quatAngle(afterWorld.q, desiredWorldQ);

    entries.push({
      id: c.id,
      kind: c.kind,
      drivenBone: c.drivenBone,
      activeWeight: w,
      residualPosM,
      residualRotRad,
      warning,
    });
  }

  void mat4Decompose;
  return {
    evaluatedCount,
    cyclesDetected,
    conflicts,
    entries,
  };
}
