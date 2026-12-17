import fs from 'node:fs';
import path from 'node:path';
import { type CompiledCharacterTrack } from '../authoring/compiler.js';
import { unwrapEulerAngles } from '../curves/ops.js';
import { quatToEuler } from '../math/quat.js';

export interface EkzanimCurveExport {
  readonly control: string;
  readonly channel: string;
  readonly keys: readonly {
    readonly time: number;
    readonly value: number;
    readonly inTangent: string;
    readonly outTangent: string;
  }[];
}

export interface EkzanimProjectDocument {
  readonly schema: 'ekza-studio-project/v1';
  readonly characterId: string;
  readonly displayName: string;
  readonly fps: number;
  readonly durationSec: number;
  readonly rigPreset: string;
  readonly bendProfile?: 'sharp' | 'bevel' | 'smooth' | 'studio';
  readonly skinPath: string;
  readonly skinSha256: string;
  readonly layers: readonly {
    readonly id: string;
    readonly name: string;
    readonly mode: 'override' | 'additive';
    readonly weight: number;
    readonly curves: readonly EkzanimCurveExport[];
  }[];
  readonly intentionalImpactTimes: readonly number[];
}

/**
 * Exports a compiled character track into Ekza Studio `.ekzanim.json` format with unwrapped
 * continuous Euler angles ('xyz' Ekza == 'ZYX' Three.js) so artists can refine any curve cleanly in Ekza Studio.
 */
export function buildEkzanimProjectDocument(
  track: CompiledCharacterTrack,
  times: readonly number[],
  fps: number,
  sampleStride = 1,
): EkzanimProjectDocument {
  const curves: EkzanimCurveExport[] = [];
  const stride = Math.max(1, sampleStride);

  const sampleIndices: number[] = [];
  for (let i = 0; i < times.length; i += stride) sampleIndices.push(i);
  if (sampleIndices[sampleIndices.length - 1] !== times.length - 1) sampleIndices.push(times.length - 1);

  for (const bone of track.rig.bones) {
    if (bone.name === 'Root' || bone.name === 'Hips') {
      const axes = ['px', 'py', 'pz'] as const;
      axes.forEach((ch, axisIdx) => {
        curves.push({
          control: `fk.${bone.name}`,
          channel: ch,
          keys: sampleIndices.map((fi) => ({
            time: times[fi]!,
            value: Number(track.frames[fi]!.pose.getLocalPos(bone.index)[axisIdx]!.toFixed(5)),
            inTangent: 'auto',
            outTangent: 'auto',
          })),
        });
      });
    }

    const rawRx: number[] = [];
    const rawRy: number[] = [];
    const rawRz: number[] = [];
    for (const fi of sampleIndices) {
      const e = quatToEuler(track.frames[fi]!.pose.getLocalQuat(bone.index), 'ZYX');
      rawRx.push(e[0]);
      rawRy.push(e[1]);
      rawRz.push(e[2]);
    }
    const uRx = unwrapEulerAngles(rawRx);
    const uRy = unwrapEulerAngles(rawRy);
    const uRz = unwrapEulerAngles(rawRz);

    const rotAxes: Array<['rx' | 'ry' | 'rz', Float64Array]> = [
      ['rx', uRx],
      ['ry', uRy],
      ['rz', uRz],
    ];
    for (const [ch, arr] of rotAxes) {
      curves.push({
        control: `fk.${bone.name}`,
        channel: ch,
        keys: sampleIndices.map((fi, kIdx) => ({
          time: times[fi]!,
          value: Number(arr[kIdx]!.toFixed(5)),
          inTangent: 'auto',
          outTangent: 'auto',
        })),
      });
    }
  }

  return {
    schema: 'ekza-studio-project/v1',
    characterId: track.id,
    displayName: track.rig.metadata.displayName,
    fps,
    durationSec: times[times.length - 1] ?? 0,
    rigPreset: track.rig.metadata.id,
    ...(track.rig.visual.seamless ? {bendProfile: track.rig.visual.seamless} : {}),
    skinPath: track.rig.visual.skinPath,
    skinSha256: track.rig.visual.skinSha256,
    layers: [
      {
        id: 'base',
        name: 'Base',
        mode: 'override',
        weight: 1.0,
        curves,
      },
      {
        id: 'polish',
        name: 'Polish_Additive',
        mode: 'additive',
        weight: 1.0,
        curves: [],
      },
    ],
    intentionalImpactTimes: track.intentionalImpactTimes,
  };
}

export function writeEkzanimProjectFile(
  outPath: string,
  track: CompiledCharacterTrack,
  times: readonly number[],
  fps: number,
): EkzanimProjectDocument {
  const doc = buildEkzanimProjectDocument(track, times, fps);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(doc, null, 2), 'utf8');
  return doc;
}
