import { AnimCurve } from '../curves/curve.js';
import {
  type Quat,
  quatConjugate,
  quatEnsureHemisphere,
  quatFromEuler,
  quatMultiply,
  quatNormalize,
  quatSlerp,
  quatSquad,
  quatSquadTangent,
} from '../math/quat.js';
import { type Vec3, vec3Lerp } from '../math/vec3.js';
import { PoseBuffer, VOXEL_BONE_NAMES, type VoxelBoneName } from '../rig/voxelRig.js';

export type BlendMode = 'override' | 'additive';

export interface BoneTransformKey {
  readonly time: number;
  readonly pos?: Vec3;
  readonly rot?: Quat;
  readonly eulerZyx?: Vec3;
  readonly artisticBreak?: boolean;
}

export interface BoneCurveTrack {
  readonly bone: VoxelBoneName;
  readonly posX?: AnimCurve;
  readonly posY?: AnimCurve;
  readonly posZ?: AnimCurve;
  /** Euler ZYX channels (rad) converted cleanly to quaternion when quatKeys omitted. */
  readonly rotX?: AnimCurve;
  readonly rotY?: AnimCurve;
  readonly rotZ?: AnimCurve;
  /** Direct unit quaternion keyframes for artifact-free spherical SQUAD/SLERP interpolation. */
  readonly quatKeys?: readonly { readonly time: number; readonly q: Quat; readonly artisticBreak?: boolean }[];
}

export interface AnimationEvent {
  readonly time: number;
  readonly name: string;
  readonly payload?: Record<string, unknown>;
}

export interface AnimationClip {
  readonly id: string;
  readonly duration: number;
  readonly tracks: readonly BoneCurveTrack[];
  readonly events?: readonly AnimationEvent[];
  readonly loopable?: boolean;
}

export type BoneMask = Readonly<Partial<Record<VoxelBoneName, number>>>;

export function createBoneMask(bones: readonly VoxelBoneName[], weight = 1): BoneMask {
  const m: Partial<Record<VoxelBoneName, number>> = {};
  for (const b of bones) m[b] = Math.max(0, Math.min(1, weight));
  return m;
}

export const UPPER_BODY_MASK: BoneMask = createBoneMask([
  'Spine',
  'Chest',
  'Neck',
  'Head',
  'UpperArm_R',
  'Forearm_R',
  'Hand_R',
  'Weapon_R',
  'UpperArm_L',
  'Forearm_L',
  'Hand_L',
  'Weapon_L',
]);

export const RIGHT_ARM_MASK: BoneMask = createBoneMask(['UpperArm_R', 'Forearm_R', 'Hand_R', 'Weapon_R']);

export function evalQuatTrack(keys: readonly { readonly time: number; readonly q: Quat }[], time: number): Quat {
  if (keys.length === 0) return [0, 0, 0, 1];
  if (keys.length === 1) return quatNormalize(keys[0]!.q);
  if (time <= keys[0]!.time) return quatNormalize(keys[0]!.q);
  if (time >= keys[keys.length - 1]!.time) return quatNormalize(keys[keys.length - 1]!.q);

  let lo = 0;
  let hi = keys.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid]!.time <= time) lo = mid;
    else hi = mid;
  }
  const k0 = keys[lo]!;
  const k1 = keys[lo + 1]!;
  const dt = k1.time - k0.time;
  if (dt <= 1e-9) return quatNormalize(k0.q);
  const u = (time - k0.time) / dt;

  // Use SQUAD when surrounded by valid neighbors (unless at boundary), else shortest-path SLERP
  const q0 = quatNormalize(k0.q);
  const q1 = quatEnsureHemisphere(q0, quatNormalize(k1.q));
  if (lo > 0 && lo + 2 < keys.length) {
    const qp = quatEnsureHemisphere(q0, quatNormalize(keys[lo - 1]!.q));
    const qn = quatEnsureHemisphere(q1, quatNormalize(keys[lo + 2]!.q));
    const s0 = quatSquadTangent(qp, q0, q1);
    const s1 = quatSquadTangent(q0, q1, qn);
    return quatSquad(q0, q1, s0, s1, u);
  }
  return quatSlerp(q0, q1, u);
}

/** Evaluates an AnimationClip into a fresh PoseBuffer at local clip time. */
export function evaluateClipIntoPose(clip: AnimationClip, localTime: number, targetPose: PoseBuffer): void {
  targetPose.resetToBind();
  const t = Math.max(0, Math.min(clip.duration, localTime));
  for (const track of clip.tracks) {
    const idx = targetPose.rig.boneIndexByName.get(track.bone);
    if (idx === undefined) continue;
    const restPos = targetPose.rig.bones[idx]!.restLocal.t;
    const px = track.posX ? track.posX.evaluate(t) : restPos[0];
    const py = track.posY ? track.posY.evaluate(t) : restPos[1];
    const pz = track.posZ ? track.posZ.evaluate(t) : restPos[2];
    targetPose.setLocalPos(idx, [px, py, pz]);

    if (track.quatKeys && track.quatKeys.length > 0) {
      targetPose.setLocalQuat(idx, evalQuatTrack(track.quatKeys, t));
    } else if (track.rotX || track.rotY || track.rotZ) {
      const rx = track.rotX ? track.rotX.evaluate(t) : 0;
      const ry = track.rotY ? track.rotY.evaluate(t) : 0;
      const rz = track.rotZ ? track.rotZ.evaluate(t) : 0;
      targetPose.setLocalQuat(idx, quatFromEuler(rx, ry, rz, 'ZYX'));
    }
  }
}

export interface AnimationLayer {
  readonly id: string;
  readonly mode: BlendMode;
  readonly weight: number;
  readonly mask?: BoneMask;
  readonly referencePose?: PoseBuffer; // for computing additive delta against base reference if needed
  readonly evaluate: (time: number, outPose: PoseBuffer) => void;
}

/** Composites an ordered LayerStack onto `outPose`: override crossfades + additive quaternion deltas with per-bone masks. */
export function evaluateLayerStack(layers: readonly AnimationLayer[], time: number, outPose: PoseBuffer): void {
  outPose.resetToBind();
  const scratch = outPose.clone();

  for (const layer of layers) {
    const baseW = Math.max(0, Math.min(1, layer.weight));
    if (baseW <= 1e-6) continue;
    layer.evaluate(time, scratch);

    for (const bone of outPose.rig.bones) {
      const idx = bone.index;
      const boneWeight = layer.mask ? (layer.mask[bone.name] ?? 0) : 1;
      const w = baseW * Math.max(0, Math.min(1, boneWeight));
      if (w <= 1e-6) continue;

      const curP = outPose.getLocalPos(idx);
      const curQ = outPose.getLocalQuat(idx);
      const layP = scratch.getLocalPos(idx);
      const layQ = scratch.getLocalQuat(idx);

      if (layer.mode === 'override') {
        outPose.setLocalPos(idx, vec3Lerp(curP, layP, w));
        outPose.setLocalQuat(idx, quatSlerp(curQ, layQ, w));
      } else {
        // Additive layer: delta from reference (or bind pose) applied multiplicatively in local space
        const refP = layer.referencePose ? layer.referencePose.getLocalPos(idx) : bone.restLocal.t;
        const refQ = layer.referencePose ? layer.referencePose.getLocalQuat(idx) : bone.restLocal.q;
        const deltaP: Vec3 = [layP[0] - refP[0], layP[1] - refP[1], layP[2] - refP[2]];
        outPose.setLocalPos(idx, [curP[0] + deltaP[0] * w, curP[1] + deltaP[1] * w, curP[2] + deltaP[2] * w]);
        const deltaQ = quatNormalize(quatMultiply(quatConjugate(refQ), layQ));
        const scaledDelta = quatSlerp([0, 0, 0, 1], deltaQ, w);
        outPose.setLocalQuat(idx, quatNormalize(quatMultiply(curQ, scaledDelta)));
      }
    }
  }
  outPose.markDirty();
}

export class PoseLibrary {
  private readonly poses = new Map<string, PoseBuffer>();

  public save(name: string, pose: PoseBuffer): void {
    this.poses.set(name, pose.clone());
  }

  public get(name: string): PoseBuffer | undefined {
    return this.poses.get(name)?.clone();
  }

  public list(): string[] {
    return [...this.poses.keys()];
  }
}

export function emptyBoneTrack(bone: VoxelBoneName): BoneCurveTrack {
  return { bone };
}

export { VOXEL_BONE_NAMES };
