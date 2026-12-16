import { type Quat, quatMultiply, quatNormalize, quatSlerp } from '../math/quat.js';
import { type Vec3, vec3Lerp } from '../math/vec3.js';
import { PoseBuffer } from '../rig/voxelRig.js';
import { type AnimationClip, type AnimationEvent, type BoneMask, evaluateClipIntoPose } from './layers.js';

export interface NLAClipInstance {
  readonly id: string;
  readonly trackIndex: number;
  readonly clip: AnimationClip;
  readonly startTime: number;
  readonly duration: number; // timeline duration (before trim/loop scaling)
  readonly trimStart?: number;
  readonly trimEnd?: number;
  readonly timeScale?: number;
  readonly loop?: boolean;
  readonly blendInSec?: number;
  readonly blendOutSec?: number;
  readonly weight?: number;
  readonly mask?: BoneMask;
  /** Optional inertialize transition time across cut entry instead of simple linear crossfade. */
  readonly inertializeSec?: number;
}

export class NLATimeline {
  public readonly strips: NLAClipInstance[] = [];

  public addStrip(strip: NLAClipInstance): void {
    this.strips.push(strip);
    this.strips.sort((a, b) => a.trackIndex - b.trackIndex || a.startTime - b.startTime);
  }

  public stripWeightAt(s: NLAClipInstance, time: number): number {
    const end = s.startTime + s.duration;
    if (time < s.startTime || time > end) return 0;
    let w = s.weight ?? 1;
    const bi = s.blendInSec ?? 0;
    const bo = s.blendOutSec ?? 0;
    if (bi > 1e-6 && time < s.startTime + bi) {
      const u = (time - s.startTime) / bi;
      w *= u * u * (3 - 2 * u);
    }
    if (bo > 1e-6 && time > end - bo) {
      const u = (end - time) / bo;
      w *= u * u * (3 - 2 * u);
    }
    return Math.max(0, Math.min(1, w));
  }

  public mapLocalClipTime(s: NLAClipInstance, time: number): number {
    const trimStart = s.trimStart ?? 0;
    const trimEnd = s.trimEnd ?? s.clip.duration;
    const activeDur = Math.max(1e-4, trimEnd - trimStart);
    const scaled = (time - s.startTime) * (s.timeScale ?? 1);
    if (s.loop) {
      const mod = ((scaled % activeDur) + activeDur) % activeDur;
      return trimStart + mod;
    }
    return Math.max(trimStart, Math.min(trimEnd, trimStart + scaled));
  }

  public collectEventsInRange(startTime: number, endTime: number): { time: number; stripId: string; event: AnimationEvent }[] {
    const res: { time: number; stripId: string; event: AnimationEvent }[] = [];
    for (const s of this.strips) {
      if (!s.clip.events || s.clip.events.length === 0) continue;
      for (const ev of s.clip.events) {
        const worldT = s.startTime + (ev.time - (s.trimStart ?? 0)) / Math.max(1e-4, s.timeScale ?? 1);
        if (worldT >= startTime && worldT <= endTime && worldT <= s.startTime + s.duration) {
          res.push({ time: worldT, stripId: s.id, event: ev });
        }
      }
    }
    return res.sort((a, b) => a.time - b.time);
  }

  /** Evaluates all active NLA strips into `outPose`, returning normalized blend contributions. */
  public evaluate(time: number, outPose: PoseBuffer): { activeStripIds: string[] } {
    outPose.resetToBind();
    const active: { strip: NLAClipInstance; w: number; localT: number }[] = [];
    for (const s of this.strips) {
      const w = this.stripWeightAt(s, time);
      if (w > 1e-6) {
        active.push({ strip: s, w, localT: this.mapLocalClipTime(s, time) });
      }
    }
    if (active.length === 0) return { activeStripIds: [] };

    const tempPoses = active.map(() => outPose.clone());
    active.forEach((a, i) => evaluateClipIntoPose(a.strip.clip, a.localT, tempPoses[i]!));

    for (const bone of outPose.rig.bones) {
      const idx = bone.index;
      let totalW = 0;
      let accP: Vec3 = [0, 0, 0];
      let accQ: Quat = [0, 0, 0, 1];
      let hasFirst = false;

      for (let i = 0; i < active.length; i++) {
        const a = active[i]!;
        const bw = a.strip.mask ? (a.strip.mask[bone.name] ?? 0) : 1;
        const effW = a.w * bw;
        if (effW <= 1e-6) continue;
        const tp = tempPoses[i]!.getLocalPos(idx);
        const tq = tempPoses[i]!.getLocalQuat(idx);

        if (!hasFirst) {
          accP = [tp[0], tp[1], tp[2]];
          accQ = [tq[0], tq[1], tq[2], tq[3]];
          totalW = effW;
          hasFirst = true;
        } else {
          const alpha = effW / (totalW + effW);
          accP = vec3Lerp(accP, tp, alpha);
          accQ = quatSlerp(accQ, tq, alpha);
          totalW += effW;
        }
      }

      if (hasFirst) {
        // CRITICAL (D-04 fix): Only fade toward bind T-pose `restLocal` when ONLY overlay tracks (trackIndex > 0)
        // are active! Base track (trackIndex === 0) strips must NEVER lerp toward bind T-pose during a single-strip blendIn,
        // which caused 38-77 deg T-pose snaps (4634 deg/s peak angular velocity) at sequential strip boundaries!
        const hasBaseStrip = active.some((a) => a.strip.trackIndex === 0);
        if (totalW < 1 && !hasBaseStrip) {
          accP = vec3Lerp(bone.restLocal.t, accP, totalW);
          accQ = quatSlerp(bone.restLocal.q, accQ, totalW);
        }
        outPose.setLocalPos(idx, accP);
        outPose.setLocalQuat(idx, quatNormalize(accQ));
      }
    }

    outPose.markDirty();
    void quatMultiply;
    return { activeStripIds: active.map((a) => a.strip.id) };
  }
}
