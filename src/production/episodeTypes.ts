import type {ComponentType} from 'react';
import type {Framing, Shot as CameraPreset} from '../acting/camera';
import type {VisualExpression} from '../visual/types';
import type {AssetId, AssetIdOf, AssetPin, AudioCategory} from './assetRegistry';
import type {CharacterId} from './characterRegistry';
import type {ClipReference} from './voxelAssets';

export type AudioCue = {
  readonly id: string;
  readonly asset: AssetIdOf<AudioCategory> | {readonly mediaId:string};
  /** Frames relative to the owning episode, scene or shot. End is exclusive. */
  readonly from: number;
  readonly durationInFrames: number;
  readonly trimBefore?: number;
  readonly volume?: number;
  readonly speaker?: CharacterId;
  /** Original display text only; pronunciation replacements are never applied here. */
  readonly subtitle?:string;
};

export type SubtitleCue = {readonly id:string;readonly from:number;readonly durationInFrames:number;readonly text:string};
export type SilentInterval = {readonly id:string;readonly from:number;readonly durationInFrames:number;readonly scope:'voice'|'all'};

export type CharacterPlacement = {
  readonly character: CharacterId;
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
  readonly facing?: 1 | -1;
  readonly expression?: VisualExpression;
  readonly motion?: AssetIdOf<'animation'>;
  readonly appearance?: AssetPin<AssetIdOf<'character-art'>>;
  readonly costume?: string;
};

export type ShotManifest = {
  readonly id: string;
  readonly durationInFrames: number;
  readonly camera: Framing | {readonly preset: CameraPreset; readonly x: number; readonly headY: number};
  readonly characters: readonly CharacterPlacement[];
  readonly audio?: readonly AudioCue[];
  readonly assets?: readonly AssetId[];
  readonly subtitles?:readonly SubtitleCue[];
  readonly silentIntervals?:readonly SilentInterval[];
  readonly videoLayers?:readonly {readonly id:string;readonly from:number;readonly durationInFrames:number;readonly clip:ClipReference}[];
} & (
  /** Existing React shots remain source-compatible. A shot chooses exactly one visual path. */
  {readonly animation:string;readonly clip?:never} | {readonly clip:ClipReference;readonly animation?:never}
);

export type SceneManifest = {
  readonly id: string;
  /** Required for any React shot; externally rendered clip-only scenes may omit it. */
  readonly location?: AssetIdOf<'background'>;
  readonly characters: readonly CharacterId[];
  readonly shots: readonly ShotManifest[];
  readonly audio?: readonly AudioCue[];
  readonly subtitles?:readonly SubtitleCue[];
  readonly silentIntervals?:readonly SilentInterval[];
  /** Fades stay inside the scene bounds; no overlaps or shifts to cue IDs/timing. */
  readonly transition?:{readonly fadeInFrames?:number;readonly fadeOutFrames?:number};
  readonly continuityNotes?: readonly string[];
  readonly settings?: {readonly backgroundColor?: string; readonly audioVolume?: number};
  // Duration is computed from shots, never duplicated in the manifest.
};

export type EpisodeManifest = {
  readonly id: string;
  readonly title: string;
  /** A reference/version only: never embed the unpublished manuscript here. */
  readonly sourceChapter: {readonly reference: string; readonly revision: string};
  readonly version: string;
  readonly kind: 'production' | 'development';
  readonly fps: number;
  readonly width: number;
  readonly height: number;
  readonly scenes: readonly SceneManifest[];
  /** Episode clock allows narration/subtitles to span shots and scenes. */
  readonly audio?:readonly AudioCue[];
  readonly subtitles?:readonly SubtitleCue[];
  readonly silentIntervals?:readonly SilentInterval[];
  /** Optional locks for referenced art, rigs, motion or audio; mismatches fail preflight. */
  readonly assetPins?: readonly AssetPin[];
};

export type ScheduledShot = {
  readonly shot: ShotManifest;
  readonly from: number; // Scene-relative.
  readonly episodeFrom: number;
  readonly durationInFrames: number;
};
export type ScheduledScene = {
  readonly scene: SceneManifest;
  readonly from: number; // Episode-relative.
  readonly durationInFrames: number;
  readonly shots: readonly ScheduledShot[];
};
export type EpisodeTimeline = {
  readonly episode: EpisodeManifest;
  readonly durationInFrames: number;
  readonly scenes: readonly ScheduledScene[];
};
export type ShotRendererProps = {
  readonly scene: SceneManifest;
  readonly shot: ShotManifest;
  readonly sceneStart: number;
  readonly shotStart: number;
  readonly episodeStart: number;
};
export type AnimationRegistry = Readonly<Record<string, ComponentType<ShotRendererProps>>>;
