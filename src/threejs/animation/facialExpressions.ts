/**
 * Phase 4: Minecraft Facial Expression V1 — Cached Face-Region Compositing
 *
 * - Preserves locked 64x64 Character Design V1 PNGs bit-for-bit (zero source PNG edits).
 * - Patches ONLY the 8x8 front-face pixel block (PNG x=8..15, y=8..15) in a cloned 16 KB
 *   RGBA buffer using each character's own skin/eye/brow palette.
 * - Caches GPU DataTextures in a bounded shared Map (NearestFilter, SRGBColorSpace,
 *   generateMipmaps = false) — 100% synchronous on Frame 0, zero per-frame allocation.
 * - 100% deterministic from Remotion's frame index (zero Math.random / setInterval).
 * - Compatible with scripts/prepare-speech.mjs 30 FPS RMS envelopes; strictly ignores 'narrator'.
 */
import {DataTexture, NearestFilter, RGBAFormat, SRGBColorSpace} from 'three';
import type {CharacterV1Id} from '../characterV1';
import {VOXEL_SKIN_RGBA_B64} from '../voxelSkinData';

export type RGB = readonly [number, number, number];

export type FacialPreset =
  | 'neutral'
  | 'attentive'
  | 'surprised'
  | 'subtle_smile'
  | 'concerned'
  | 'annoyed'
  | 'eyes_closed';

export type GazeDir = 'center' | 'left' | 'right' | 'up' | 'down';
export type BlinkPhase = 'open' | 'half' | 'closed';
export type MouthShape = 'closed' | 'slightly_open' | 'open' | 'wide_open';

export type ExpressivenessLevel = 'reserved' | 'neutral' | 'open';

export type CharacterFaceProfile = {
  readonly character: CharacterV1Id;
  readonly expressiveness: ExpressivenessLevel;
  readonly defaultBlinkSeed: number;
  readonly allowBrowLiftRow2: boolean;
  readonly skinBase: RGB;
  readonly skinHi: RGB;
  readonly skinShade: RGB;
  readonly browColor: RGB;
  readonly scleraColor: RGB;
  readonly irisColor: RGB;
  readonly eyelidLine: RGB;
  readonly mouthClosed: RGB;
  readonly mouthInner: RGB;
  readonly mouthDeep: RGB;
};

export type FacialCue = {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly preset?: FacialPreset;
  readonly gaze?: GazeDir;
};

export type CharacterSpeechCue = {
  /** Must match a specific character ID; 'narrator' is explicitly ignored. */
  readonly actor: CharacterV1Id | 'narrator' | string;
  readonly fromFrame: number;
  readonly toFrame: number;
  /** 30 FPS normalized RMS amplitude [0..1] (compatible with scripts/prepare-speech.mjs). */
  readonly envelope: readonly number[];
};

export type ResolvedFaceState = {
  readonly preset: FacialPreset;
  readonly gaze: GazeDir;
  readonly blink: BlinkPhase;
  readonly mouth: MouthShape;
};

export const NEUTRAL_FACE_STATE: ResolvedFaceState = {
  preset: 'neutral',
  gaze: 'center',
  blink: 'open',
  mouth: 'closed',
};

const blendRgb = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

/** Decodes a locked character's base 64x64 RGBA buffer (already bottom-up for Three.js DataTexture). */
const baseRgbaCache = new Map<CharacterV1Id, Uint8Array>();

function getBaseRgba(character: CharacterV1Id): Uint8Array {
  const cached = baseRgbaCache.get(character);
  if (cached) return cached;
  const b64 = VOXEL_SKIN_RGBA_B64[character];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  baseRgbaCache.set(character, bytes);
  return bytes;
}

/** Reads an RGB pixel in standard top-left PNG coordinates (x: 0..63, y: 0..63) from the bottom-up buffer. */
function samplePngPixel(rgba: Uint8Array, pngX: number, pngY: number): RGB {
  const texY = 63 - pngY;
  const idx = (texY * 64 + pngX) * 4;
  return [rgba[idx], rgba[idx + 1], rgba[idx + 2]];
}

/** Writes an opaque RGB pixel strictly inside the 8x8 front-face region (x: 8..15, y: 8..15). */
function setFacePixel(rgba: Uint8Array, pngX: number, pngY: number, color: RGB): void {
  if (pngX < 8 || pngX > 15 || pngY < 8 || pngY > 15) return;
  const texY = 63 - pngY;
  const idx = (texY * 64 + pngX) * 4;
  rgba[idx] = color[0];
  rgba[idx + 1] = color[1];
  rgba[idx + 2] = color[2];
  rgba[idx + 3] = 255;
}

const profileCache = new Map<CharacterV1Id, CharacterFaceProfile>();

const CHARACTER_PROFILE_META: Record<
  CharacterV1Id,
  {expressiveness: ExpressivenessLevel; defaultBlinkSeed: number; allowBrowLiftRow2: boolean}
> = {
  'asakura-yuu': {
    expressiveness: 'reserved',
    defaultBlinkSeed: 101,
    allowBrowLiftRow2: false, // Low black bangs occupy row 2 (y=10)
  },
  'tachibana-kairyu': {
    expressiveness: 'open',
    defaultBlinkSeed: 211,
    allowBrowLiftRow2: true,
  },
  'unnamed-classmate': {
    expressiveness: 'neutral',
    defaultBlinkSeed: 307,
    allowBrowLiftRow2: true,
  },
  'npc-student-01': {
    expressiveness: 'reserved',
    defaultBlinkSeed: 409,
    allowBrowLiftRow2: true,
  },
  'npc-student-02': {
    expressiveness: 'open',
    defaultBlinkSeed: 521,
    allowBrowLiftRow2: true,
  },
  'npc-student-03': {
    expressiveness: 'open',
    defaultBlinkSeed: 613,
    allowBrowLiftRow2: true,
  },
  'npc-student-04': {
    expressiveness: 'neutral',
    defaultBlinkSeed: 727,
    allowBrowLiftRow2: true,
  },
  'npc-student-05': {
    expressiveness: 'neutral',
    defaultBlinkSeed: 829,
    allowBrowLiftRow2: true,
  },
  'npc-student-06': {
    expressiveness: 'reserved',
    defaultBlinkSeed: 941,
    allowBrowLiftRow2: true,
  },
  'combat-test-caster': {
    expressiveness: 'reserved',
    defaultBlinkSeed: 1031,
    allowBrowLiftRow2: true,
  },
  'khaslana-test': {
    expressiveness: 'neutral',
    defaultBlinkSeed: 1151,
    allowBrowLiftRow2: true,
  },
  'duel-fighter-a': {
    expressiveness: 'neutral',
    defaultBlinkSeed: 1277,
    allowBrowLiftRow2: true,
  },
  'duel-fighter-b': {
    expressiveness: 'open',
    defaultBlinkSeed: 1381,
    allowBrowLiftRow2: true,
  },
};

/** Auto-samples each character's own verified skin/eye/brow/mouth palette from its locked 64x64 skin. */
export function getCharacterFaceProfile(character: CharacterV1Id): CharacterFaceProfile {
  const existing = profileCache.get(character);
  if (existing) return existing;

  const rgba = getBaseRgba(character);
  const meta = CHARACTER_PROFILE_META[character];

  const skinBase = samplePngPixel(rgba, 11, 13);
  const skinHi = samplePngPixel(rgba, 9, 13);
  const skinShade = samplePngPixel(rgba, 8, 12);
  const browColor = samplePngPixel(rgba, 10, 11);
  const scleraColor = samplePngPixel(rgba, 9, 12);
  const irisColor = samplePngPixel(rgba, 10, 12);
  const mouthClosed = samplePngPixel(rgba, 11, 14);

  const eyelidLine = blendRgb(browColor, skinShade, 0.35);
  const mouthInner = blendRgb(mouthClosed, [54, 34, 32], 0.58);
  const mouthDeep = blendRgb(mouthClosed, [36, 22, 22], 0.78);

  const profile: CharacterFaceProfile = {
    character,
    ...meta,
    skinBase,
    skinHi,
    skinShade,
    browColor,
    scleraColor,
    irisColor,
    eyelidLine,
    mouthClosed,
    mouthInner,
    mouthDeep,
  };
  profileCache.set(character, profile);
  return profile;
}

/** Deterministic integer hash [0..1) for seeded per-character blink schedules (zero Math.random). */
function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

/**
 * Pure frame-accurate blink evaluator (30 FPS):
 * Irregular intervals (95..170 frames = ~3.2s..5.7s) seeded uniquely per character/NPC
 * with a crisp 4-frame blink envelope (1f half -> 2f closed -> 1f half).
 */
export function evaluateDeterministicBlink(
  frame: number,
  blinkSeed: number,
  fps = 30,
): BlinkPhase {
  const f = Math.max(0, Math.round(frame));
  const scale = fps / 30;
  // Walk deterministic cycle intervals starting from initial seeded offset
  let cursor = Math.round((14 + hash01(blinkSeed * 31 + 7) * 55) * scale);
  for (let cycle = 0; cycle < 400; cycle++) {
    const dt = f - cursor;
    if (dt < 0) return 'open';
    if (dt === 0 || dt === 3) return 'half';
    if (dt === 1 || dt === 2) return 'closed';
    const interval = Math.round((95 + hash01(blinkSeed * 97 + cycle * 17 + 3) * 75) * scale);
    cursor += interval;
  }
  return 'open';
}

/** Maps a 30 FPS speech RMS amplitude [0..1] into 4 restrained Minecraft mouth shapes. */
export function amplitudeToMouthShape(
  amp: number,
  expressiveness: ExpressivenessLevel,
): MouthShape {
  if (amp < 0.08) return 'closed';
  if (amp < 0.30) return 'slightly_open';
  if (amp < 0.62 || expressiveness === 'reserved') return 'open';
  return 'wide_open';
}

/**
 * Pure, deterministic facial state evaluator for any arbitrary Remotion frame.
 * Narrator speech cues are strictly ignored so narration never moves character mouths.
 */
export function evaluateFaceState(opts: {
  character: CharacterV1Id;
  frame: number;
  fps?: number;
  blinkSeed?: number;
  disableAutoBlink?: boolean;
  cues?: readonly FacialCue[];
  speechCues?: readonly CharacterSpeechCue[];
}): ResolvedFaceState {
  const {
    character,
    frame,
    fps = 30,
    blinkSeed,
    disableAutoBlink = false,
    cues = [],
    speechCues = [],
  } = opts;
  const profile = getCharacterFaceProfile(character);
  const f = Math.max(0, Math.round(frame));

  let preset: FacialPreset = 'neutral';
  let gaze: GazeDir = 'center';

  for (const cue of cues) {
    if (f >= cue.fromFrame && f < cue.toFrame) {
      if (cue.preset) preset = cue.preset;
      if (cue.gaze) gaze = cue.gaze;
    }
  }

  let mouth: MouthShape = 'closed';
  for (const sc of speechCues) {
    // STRICT RULE: Narrator voice NEVER animates character mouths.
    if (sc.actor === 'narrator' || sc.actor !== character) continue;
    if (f >= sc.fromFrame && f < sc.toFrame) {
      const idx = f - sc.fromFrame;
      const amp = sc.envelope[idx] ?? 0;
      mouth = amplitudeToMouthShape(amp, profile.expressiveness);
      break;
    }
  }

  let blink: BlinkPhase = 'open';
  if (preset === 'eyes_closed') {
    blink = 'closed';
  } else if (!disableAutoBlink && preset !== 'surprised') {
    blink = evaluateDeterministicBlink(f, blinkSeed ?? profile.defaultBlinkSeed, fps);
  }

  return {preset, gaze, blink, mouth};
}

export function isNeutralFaceState(state?: ResolvedFaceState): boolean {
  if (!state) return true;
  return (
    state.preset === 'neutral' &&
    state.gaze === 'center' &&
    state.blink === 'open' &&
    state.mouth === 'closed'
  );
}

export function getFaceStateKey(character: CharacterV1Id, state: ResolvedFaceState): string {
  return `${character}:${state.preset}:${state.gaze}:${state.blink}:${state.mouth}`;
}

/**
 * Composites expression edits strictly onto the 8x8 front-face region (x=8..15, y=8..15)
 * of a cloned 64x64 RGBA buffer. Never modifies source buffers or pixels outside 8..15.
 */
export function patchFace8x8(
  baseRgba: Uint8Array,
  profile: CharacterFaceProfile,
  state: ResolvedFaceState,
): Uint8Array {
  const out = new Uint8Array(baseRgba);
  if (isNeutralFaceState(state)) return out;

  const {
    skinBase,
    skinHi,
    skinShade,
    browColor,
    scleraColor,
    irisColor,
    eyelidLine,
    mouthClosed,
    mouthInner,
    mouthDeep,
    expressiveness,
    allowBrowLiftRow2,
  } = profile;

  const browSoft = blendRgb(browColor, skinBase, 0.45);
  const browDark = blendRgb(browColor, [20, 18, 24], 0.35);
  const irisDim = blendRgb(irisColor, eyelidLine, 0.55);
  const irisCrisp = blendRgb(irisColor, [16, 18, 24], 0.22);
  const scleraBright: RGB = [248, 250, 252];
  const mouthWarm = blendRgb(mouthClosed, [122, 68, 56], 0.48);

  // === 1. EYES & GAZE (row 4: y=12, sockets x=9..10 & x=13..14) ===
  if (state.blink === 'closed' || state.preset === 'eyes_closed') {
    setFacePixel(out, 9, 12, eyelidLine);
    setFacePixel(out, 10, 12, eyelidLine);
    setFacePixel(out, 13, 12, eyelidLine);
    setFacePixel(out, 14, 12, eyelidLine);
    setFacePixel(out, 9, 11, browSoft);
    setFacePixel(out, 14, 11, browSoft);
  } else if (state.blink === 'half') {
    setFacePixel(out, 9, 12, eyelidLine);
    setFacePixel(out, 10, 12, irisDim);
    setFacePixel(out, 13, 12, irisDim);
    setFacePixel(out, 14, 12, eyelidLine);
  } else {
    const activeSclera = state.preset === 'surprised' ? scleraBright : scleraColor;
    const activeIris = state.preset === 'surprised' ? irisCrisp : irisColor;
    // Open eyes with directional gaze
    if (state.gaze === 'right') {
      setFacePixel(out, 9, 12, activeSclera);
      setFacePixel(out, 10, 12, activeIris);
      setFacePixel(out, 13, 12, activeSclera);
      setFacePixel(out, 14, 12, activeIris);
    } else if (state.gaze === 'left') {
      setFacePixel(out, 9, 12, activeIris);
      setFacePixel(out, 10, 12, activeSclera);
      setFacePixel(out, 13, 12, activeIris);
      setFacePixel(out, 14, 12, activeSclera);
    } else if (state.gaze === 'down') {
      setFacePixel(out, 9, 12, blendRgb(activeSclera, skinShade, 0.25));
      setFacePixel(out, 10, 12, activeIris);
      setFacePixel(out, 13, 12, activeIris);
      setFacePixel(out, 14, 12, blendRgb(activeSclera, skinShade, 0.25));
      setFacePixel(out, 10, 13, blendRgb(skinBase, skinShade, 0.25));
      setFacePixel(out, 13, 13, blendRgb(skinBase, skinShade, 0.25));
    } else if (state.gaze === 'up') {
      setFacePixel(out, 9, 12, activeSclera);
      setFacePixel(out, 10, 12, activeIris);
      setFacePixel(out, 13, 12, activeIris);
      setFacePixel(out, 14, 12, activeSclera);
      setFacePixel(out, 10, 13, skinHi);
      setFacePixel(out, 13, 13, skinHi);
    } else if (state.preset === 'surprised') {
      setFacePixel(out, 9, 12, activeSclera);
      setFacePixel(out, 10, 12, activeIris);
      setFacePixel(out, 13, 12, activeIris);
      setFacePixel(out, 14, 12, activeSclera);
    }
  }

  // === 2. COORDINATED EYEBROWS + EYE MOOD SHAPING (rows 2-5: y=10..13) ===
  if (state.preset === 'attentive') {
    setFacePixel(out, 10, 13, skinHi);
    setFacePixel(out, 13, 13, skinHi);
  } else if (state.preset === 'surprised') {
    if (allowBrowLiftRow2) {
      // Clear 1px brow lift onto forehead row 2 (y=10) leaving bright open skin on row 3 (y=11)
      setFacePixel(out, 9, 10, browSoft);
      setFacePixel(out, 10, 10, browDark);
      setFacePixel(out, 13, 10, browDark);
      setFacePixel(out, 14, 10, browSoft);
      setFacePixel(out, 9, 11, skinHi);
      setFacePixel(out, 10, 11, skinHi);
      setFacePixel(out, 13, 11, skinHi);
      setFacePixel(out, 14, 11, skinHi);
    } else {
      // Reserved/low-bangs (Yuu): lift brow visual weight cleanly off row 3 without overlapping hair bangs
      setFacePixel(out, 9, 11, skinHi);
      setFacePixel(out, 10, 11, skinBase);
      setFacePixel(out, 13, 11, skinBase);
      setFacePixel(out, 14, 11, skinHi);
    }
    setFacePixel(out, 9, 13, skinHi);
    setFacePixel(out, 10, 13, skinHi);
    setFacePixel(out, 13, 13, skinHi);
    setFacePixel(out, 14, 13, skinHi);
  } else if (state.preset === 'concerned') {
    // Restrained worried expression: inward-angled/slightly lowered brows, NO row-2 surprised lift, CLOSED subtle mouth
    setFacePixel(out, 9, 11, skinBase);
    setFacePixel(out, 14, 11, skinBase);
    setFacePixel(out, 10, 11, browColor);
    setFacePixel(out, 13, 11, browColor);
    setFacePixel(out, 11, 11, blendRgb(skinBase, skinShade, 0.38));
    setFacePixel(out, 12, 11, blendRgb(skinBase, skinShade, 0.38));
    if (state.blink === 'open' && state.gaze === 'center') {
      setFacePixel(out, 9, 12, blendRgb(scleraColor, skinShade, 0.18));
      setFacePixel(out, 14, 12, blendRgb(scleraColor, skinShade, 0.18));
    }
    setFacePixel(out, 9, 13, skinBase);
    setFacePixel(out, 14, 13, skinBase);
  } else if (state.preset === 'annoyed') {
    // Mild displeasure (NO shouting): lowered brows, slightly narrowed eyes, closed compressed mouth
    setFacePixel(out, 9, 11, browColor);
    setFacePixel(out, 10, 11, browDark);
    setFacePixel(out, 11, 11, blendRgb(browColor, skinShade, 0.38));
    setFacePixel(out, 12, 11, blendRgb(browColor, skinShade, 0.38));
    setFacePixel(out, 13, 11, browDark);
    setFacePixel(out, 14, 11, browColor);
    if (state.blink === 'open') {
      setFacePixel(out, 9, 12, blendRgb(scleraColor, skinShade, 0.24));
      setFacePixel(out, 10, 12, blendRgb(browDark, irisColor, 0.44));
      setFacePixel(out, 13, 12, blendRgb(browDark, irisColor, 0.44));
      setFacePixel(out, 14, 12, blendRgb(scleraColor, skinShade, 0.24));
    }
    setFacePixel(out, 9, 13, skinBase);
    setFacePixel(out, 14, 13, skinBase);
  } else if (state.preset === 'subtle_smile') {
    // Relaxed brows + warm cheek lift (restrained, never a flat mouth stripe)
    setFacePixel(out, 9, 11, blendRgb(browColor, skinBase, 0.28));
    setFacePixel(out, 14, 11, blendRgb(browColor, skinBase, 0.28));
    setFacePixel(out, 9, 13, skinHi);
    setFacePixel(out, 14, 13, skinHi);
    if (expressiveness !== 'reserved') {
      setFacePixel(out, 10, 13, skinHi);
      setFacePixel(out, 13, 13, skinHi);
    }
  }

  // === 3. COORDINATED MOUTH SHAPES (row 6: y=14, row 7 chin nuance: y=15) ===
  let effectiveMouth: MouthShape = state.mouth;
  if (effectiveMouth === 'closed' && state.preset === 'surprised') {
    effectiveMouth = expressiveness === 'reserved' ? 'slightly_open' : 'open';
  }

  if (effectiveMouth === 'slightly_open') {
    setFacePixel(out, 11, 14, mouthInner);
    setFacePixel(out, 12, 14, mouthInner);
  } else if (effectiveMouth === 'open') {
    setFacePixel(out, 11, 14, mouthDeep);
    setFacePixel(out, 12, 14, mouthDeep);
    setFacePixel(out, 11, 15, blendRgb(skinShade, mouthClosed, 0.45));
    setFacePixel(out, 12, 15, blendRgb(skinShade, mouthClosed, 0.45));
  } else if (effectiveMouth === 'wide_open') {
    setFacePixel(out, 11, 14, mouthDeep);
    setFacePixel(out, 12, 14, mouthDeep);
    setFacePixel(out, 11, 15, mouthInner);
    setFacePixel(out, 12, 15, mouthInner);
  } else {
    // Closed mouth coordinated with preset
    if (state.preset === 'subtle_smile') {
      // Small readable smile: warm centered lip + minimal 1px upturned cheek/corner lift (NO 4px flat stripe!)
      const smileCenter = blendRgb(mouthClosed, mouthWarm, expressiveness === 'reserved' ? 0.35 : 0.65);
      const cornerLift = blendRgb(skinBase, mouthWarm, expressiveness === 'reserved' ? 0.16 : 0.32);
      setFacePixel(out, 11, 14, smileCenter);
      setFacePixel(out, 12, 14, smileCenter);
      setFacePixel(out, 10, 13, blendRgb(skinHi, cornerLift, 0.35));
      setFacePixel(out, 13, 13, blendRgb(skinHi, cornerLift, 0.35));
      // Keep y=14 outer corners clean skinBase so mouth stays compact and upturned
      setFacePixel(out, 10, 14, skinBase);
      setFacePixel(out, 13, 14, skinBase);
      setFacePixel(out, 11, 15, blendRgb(skinShade, skinBase, 0.45));
      setFacePixel(out, 12, 15, blendRgb(skinShade, skinBase, 0.45));
    } else if (state.preset === 'concerned') {
      // Small closed / subtly uneven worried mouth (NEVER wide-open!)
      const worriedLip = blendRgb(mouthClosed, skinShade, 0.45);
      setFacePixel(out, 11, 14, worriedLip);
      setFacePixel(out, 12, 14, blendRgb(worriedLip, skinBase, 0.35));
      setFacePixel(out, 10, 15, blendRgb(skinShade, worriedLip, 0.25));
    } else if (state.preset === 'annoyed') {
      // Closed, minimally compressed mouth (NO shouting dark box!)
      const compressedLip = blendRgb(mouthClosed, mouthInner, expressiveness === 'reserved' ? 0.22 : 0.35);
      setFacePixel(out, 11, 14, compressedLip);
      setFacePixel(out, 12, 14, compressedLip);
      setFacePixel(out, 11, 15, skinShade);
      setFacePixel(out, 12, 15, skinShade);
    }
  }

  return out;
}

// === BOUNDED SHARED GPU DATATEXTURE CACHE ===
const MAX_CACHE_ENTRIES = 256;
const faceTextureCache = new Map<string, DataTexture>();
let cacheHits = 0;
let cacheMisses = 0;

function makeSkinDataTexture(rgba: Uint8Array): DataTexture {
  const tex = new DataTexture(rgba, 64, 64, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Returns a cached, shared 64x64 DataTexture for `(character, faceState)`.
 * - Neutral state returns the exact unmodified base skin texture.
 * - Callers MUST NOT dispose textures returned by this shared cache; use `clearFaceTextureCache()`
 *   only at global teardown.
 */
export function getCachedFaceTexture(
  character: CharacterV1Id,
  state?: ResolvedFaceState,
): DataTexture {
  const resolved = state ?? NEUTRAL_FACE_STATE;
  const key = isNeutralFaceState(resolved)
    ? `${character}:BASE_NEUTRAL`
    : getFaceStateKey(character, resolved);

  const hit = faceTextureCache.get(key);
  if (hit) {
    cacheHits++;
    // Refresh LRU order
    faceTextureCache.delete(key);
    faceTextureCache.set(key, hit);
    return hit;
  }

  cacheMisses++;
  if (faceTextureCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = faceTextureCache.keys().next().value;
    if (oldestKey) {
      faceTextureCache.get(oldestKey)?.dispose();
      faceTextureCache.delete(oldestKey);
    }
  }

  const baseRgba = getBaseRgba(character);
  const rgba = isNeutralFaceState(resolved)
    ? baseRgba
    : patchFace8x8(baseRgba, getCharacterFaceProfile(character), resolved);

  const tex = makeSkinDataTexture(rgba);
  faceTextureCache.set(key, tex);
  return tex;
}

export function getFaceTextureCacheStats() {
  return {
    entries: faceTextureCache.size,
    maxEntries: MAX_CACHE_ENTRIES,
    estimatedGpuBytes: faceTextureCache.size * 64 * 64 * 4,
    hits: cacheHits,
    misses: cacheMisses,
  };
}

export function clearFaceTextureCache(): void {
  for (const tex of faceTextureCache.values()) {
    tex.dispose();
  }
  faceTextureCache.clear();
  cacheHits = 0;
  cacheMisses = 0;
}
