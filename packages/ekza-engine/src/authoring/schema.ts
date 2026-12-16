import { type CalibratedPresetPoseId } from '../combat/poseLibrary.js';
import { COMBAT_PRIMITIVE_KINDS, type CombatPrimitiveKind } from '../combat/primitives.js';
import { type InteractionKind, type TargetZone } from '../interaction/timeline.js';
import { type Vec3 } from '../math/vec3.js';

export const SCENE_SCHEMA_VERSION = 'ekza-scene/v1';

export interface SceneCharacterSpec {
  readonly id: string;
  readonly rigPreset: 'asakura-yuu' | 'tachibana-kairyu';
  readonly startPos: Vec3;
  readonly startYawRad: number;
  readonly includeWeapon?: boolean;
}

export interface SceneActionSpec {
  readonly id: string;
  readonly characterId: string;
  readonly primitive: CombatPrimitiveKind;
  readonly startTime: number;
  readonly duration: number;
  readonly intensity?: number;
  readonly side?: 'L' | 'R';
  readonly strideM?: number;
  readonly yawDeltaRad?: number;
  readonly blendInSec?: number;
  readonly inertializeSec?: number;
  readonly posePreset?: CalibratedPresetPoseId;
}

export interface SceneInteractionSpec {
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
}

export interface SceneCameraSpec {
  readonly id: string;
  readonly mode: 'fixed' | 'orbit' | 'cinematic';
  readonly keyframes?: readonly { readonly time: number; readonly pos: Vec3; readonly lookAt: Vec3; readonly fov?: number }[];
}

export interface EkzaSceneSpec {
  readonly schemaVersion: typeof SCENE_SCHEMA_VERSION;
  readonly id: string;
  readonly fps: number;
  readonly durationSec: number;
  readonly floorY?: number;
  readonly physicsAssist?: {
    readonly weightTransferStrength?: number;
    readonly overlapStrength?: number;
    readonly artisticOverride?: number;
  };
  readonly enableFootPlanting?: boolean;
  readonly characters: readonly SceneCharacterSpec[];
  readonly actions: readonly SceneActionSpec[];
  readonly interactions: readonly SceneInteractionSpec[];
  readonly cameras?: readonly SceneCameraSpec[];
}

export interface ValidationIssue {
  readonly path: string;
  readonly message: string;
}

export function validateSceneSpec(raw: unknown): { ok: boolean; errors: readonly ValidationIssue[]; spec?: EkzaSceneSpec } {
  const errors: ValidationIssue[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: [{ path: '$', message: 'Scene spec must be an object' }] };
  }
  const s = raw as Partial<EkzaSceneSpec>;
  if (s.schemaVersion !== SCENE_SCHEMA_VERSION) {
    errors.push({ path: 'schemaVersion', message: `Expected '${SCENE_SCHEMA_VERSION}', got '${String(s.schemaVersion)}'` });
  }
  if (!s.id || typeof s.id !== 'string') errors.push({ path: 'id', message: 'Scene id is required' });
  if (typeof s.fps !== 'number' || s.fps < 15 || s.fps > 120) errors.push({ path: 'fps', message: 'fps must be between 15 and 120' });
  if (typeof s.durationSec !== 'number' || s.durationSec <= 0) errors.push({ path: 'durationSec', message: 'durationSec must be > 0' });

  const charIds = new Set<string>();
  if (!Array.isArray(s.characters) || s.characters.length === 0) {
    errors.push({ path: 'characters', message: 'At least one character is required' });
  } else {
    s.characters.forEach((c, i) => {
      if (!c.id) errors.push({ path: `characters[${i}].id`, message: 'Character id required' });
      else if (charIds.has(c.id)) errors.push({ path: `characters[${i}].id`, message: `Duplicate character id '${c.id}'` });
      charIds.add(c.id);
      if (c.rigPreset !== 'asakura-yuu' && c.rigPreset !== 'tachibana-kairyu') {
        errors.push({ path: `characters[${i}].rigPreset`, message: `Unsupported preset '${String(c.rigPreset)}'` });
      }
      if (!Array.isArray(c.startPos) || c.startPos.length !== 3) {
        errors.push({ path: `characters[${i}].startPos`, message: 'startPos must be [x,y,z]' });
      }
    });
  }

  const validPrimitives = new Set<string>(COMBAT_PRIMITIVE_KINDS);
  if (!Array.isArray(s.actions)) {
    errors.push({ path: 'actions', message: 'actions must be an array' });
  } else {
    s.actions.forEach((a, i) => {
      if (!charIds.has(a.characterId)) errors.push({ path: `actions[${i}].characterId`, message: `Unknown character '${a.characterId}'` });
      if (!validPrimitives.has(a.primitive)) errors.push({ path: `actions[${i}].primitive`, message: `Unknown primitive '${a.primitive}'` });
      if (typeof a.duration !== 'number' || a.duration <= 0) errors.push({ path: `actions[${i}].duration`, message: 'duration must be > 0' });
      if (typeof a.startTime !== 'number' || a.startTime < 0) errors.push({ path: `actions[${i}].startTime`, message: 'startTime must be >= 0' });
    });
  }

  if (!Array.isArray(s.interactions)) {
    errors.push({ path: 'interactions', message: 'interactions must be an array' });
  } else {
    s.interactions.forEach((ev, i) => {
      if (!charIds.has(ev.attackerId)) errors.push({ path: `interactions[${i}].attackerId`, message: `Unknown attacker '${ev.attackerId}'` });
      if (!charIds.has(ev.defenderId)) errors.push({ path: `interactions[${i}].defenderId`, message: `Unknown defender '${ev.defenderId}'` });
      if (ev.attackerId === ev.defenderId) errors.push({ path: `interactions[${i}]`, message: 'Attacker and defender must differ' });
    });
  }

  return errors.length === 0 ? { ok: true, errors: [], spec: s as EkzaSceneSpec } : { ok: false, errors };
}
