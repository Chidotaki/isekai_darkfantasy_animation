import { type CombatPrimitiveKind } from '../combat/primitives.js';
import { type InteractionKind, type TargetZone } from '../interaction/timeline.js';
import { type Vec3 } from '../math/vec3.js';
import {
  type EkzaSceneSpec,
  SCENE_SCHEMA_VERSION,
  type SceneActionSpec,
  type SceneCameraSpec,
  type SceneCharacterSpec,
  type SceneInteractionSpec,
} from './schema.js';

/**
 * Fluent AI-Native Scene Authoring API: enables authoring multi-character synchronized combat
 * scenes cleanly in structured intent (~30 lines) instead of hand-coding thousands of curves.
 */
export class EkzaSceneBuilder {
  private readonly id: string;
  private fps = 60;
  private durationSec = 5;
  private floorY = 0;
  private enableFootPlanting = true;
  private physicsAssist = { weightTransferStrength: 0.35, overlapStrength: 0.45, artisticOverride: 0.15 };
  private readonly characters: SceneCharacterSpec[] = [];
  private readonly actions: SceneActionSpec[] = [];
  private readonly interactions: SceneInteractionSpec[] = [];
  private readonly cameras: SceneCameraSpec[] = [];
  private readonly charCursorTime = new Map<string, number>();

  constructor(id: string) {
    this.id = id;
  }

  public config(opts: {
    fps?: number;
    durationSec?: number;
    floorY?: number;
    enableFootPlanting?: boolean;
    physicsAssist?: { weightTransferStrength?: number; overlapStrength?: number; artisticOverride?: number };
  }): this {
    if (opts.fps !== undefined) this.fps = opts.fps;
    if (opts.durationSec !== undefined) this.durationSec = opts.durationSec;
    if (opts.floorY !== undefined) this.floorY = opts.floorY;
    if (opts.enableFootPlanting !== undefined) this.enableFootPlanting = opts.enableFootPlanting;
    if (opts.physicsAssist) this.physicsAssist = { ...this.physicsAssist, ...opts.physicsAssist };
    return this;
  }

  public addCharacter(id: string, rigPreset: 'asakura-yuu' | 'tachibana-kairyu', startPos: Vec3, startYawRad: number): this {
    this.characters.push({ id, rigPreset, startPos, startYawRad });
    this.charCursorTime.set(id, 0);
    return this;
  }

  public addAction(
    characterId: string,
    primitive: CombatPrimitiveKind,
    duration: number,
    opts: {
      id?: string;
      startTime?: number;
      intensity?: number;
      side?: 'L' | 'R';
      strideM?: number;
      yawDeltaRad?: number;
      blendInSec?: number;
      inertializeSec?: number;
    } = {},
  ): this {
    const cursor = this.charCursorTime.get(characterId) ?? 0;
    const start = opts.startTime ?? cursor;
    this.actions.push({
      id: opts.id ?? `${characterId}_${this.actions.length}_${primitive}`,
      characterId,
      primitive,
      startTime: start,
      duration,
      intensity: opts.intensity,
      side: opts.side,
      strideM: opts.strideM,
      yawDeltaRad: opts.yawDeltaRad,
      blendInSec: opts.blendInSec,
      inertializeSec: opts.inertializeSec,
    });
    this.charCursorTime.set(characterId, Math.max(cursor, start + duration));
    if (start + duration > this.durationSec) this.durationSec = start + duration;
    return this;
  }

  public addInteraction(
    kind: InteractionKind,
    attackerId: string,
    defenderId: string,
    contactTime: number,
    opts: {
      id?: string;
      leadInSec?: number;
      holdDurationSec?: number;
      releaseSec?: number;
      targetZone?: TargetZone;
      impulseStrength?: number;
    } = {},
  ): this {
    this.interactions.push({
      id: opts.id ?? `inter_${this.interactions.length}_${kind}`,
      kind,
      attackerId,
      defenderId,
      contactTime,
      leadInSec: opts.leadInSec,
      holdDurationSec: opts.holdDurationSec,
      releaseSec: opts.releaseSec,
      targetZone: opts.targetZone,
      impulseStrength: opts.impulseStrength,
    });
    return this;
  }

  public addCamera(cam: SceneCameraSpec): this {
    this.cameras.push(cam);
    return this;
  }

  public build(): EkzaSceneSpec {
    return {
      schemaVersion: SCENE_SCHEMA_VERSION,
      id: this.id,
      fps: this.fps,
      durationSec: this.durationSec,
      floorY: this.floorY,
      physicsAssist: this.physicsAssist,
      enableFootPlanting: this.enableFootPlanting,
      characters: this.characters,
      actions: this.actions,
      interactions: this.interactions,
      cameras: this.cameras,
    };
  }
}

export function createSceneBuilder(id: string): EkzaSceneBuilder {
  return new EkzaSceneBuilder(id);
}
