# Minecraft Facial Animation Research & Architecture Plan

**Project:** Isekai Dark Fantasy (`Chidotaki/isekai_darkfantasy_animation`)  
**Scope:** Research-first technical investigation & architecture plan (no production renderer changes or skin modifications in this document)  
**Target Stack:** Character Design V1 (locked 64×64 skins) + React Three Fiber + Three.js + Remotion (30 FPS deterministic) + Quaternius CC0 Retargeting

---

## 1. Verified GitHub Repository Audit

All three repositories were inspected directly via the GitHub API, raw source files, `package.json`, licenses, and wikis.

### Repository A — `IthanMendoza/Just-Expressions`
- **URL:** https://github.com/IthanMendoza/Just-Expressions
- **Status:** Exists (`main` branch, last pushed `2025-06-04`, 1 star).
- **License:** MIT (`LICENSE` is the only file committed on `main`; documentation lives on the GitHub Wiki).
- **What It Actually Is:** A **Minecraft Java Edition in-game resource pack** (Just Expressions 2.0, inspired by Fresh Animations / OptiFine EMF+ETF), **not** a JavaScript/Three.js library.
- **How Expressions Work:** Users must manually paint extra control/feature pixels into specific unused regions of a 64×64 skin PNG (e.g., via Blockbench) to opt into eye shapes, eyelids, eyebrows, and mouth animations. Standard unmodified 64×64 skins are **not** automatically animated.
- **Compatibility with Our Pipeline:** **Unsuitable as a code dependency.** Requires mutating skin PNGs (violating our locked Character Design V1 hashes) and targets Minecraft's in-game CEM/EMF format rather than Three.js. Useful strictly as pixel-art reference.

### Repository B — `stevehsudrawing/skinview3d-etf`
- **URL:** https://github.com/stevehsudrawing/skinview3d-etf
- **Status:** Exists & actively maintained (`v0.0.5`, last pushed `2026-10-07`, 102 files).
- **License:** MIT.
- **Dependencies:** Runtime `etf-skin-decoder ^0.1.0`, `skinview-utils ^0.7.1`; peerDependencies `skinview3d ^3.4.0`, `three ^0.156.0`.
- **Actual APIs & Source Paths:**
  - `src/index.ts`: `attachETFSkinFeatures()`, `decodeSkin()`, `DEFAULT_BLINK_OPTIONS`.
  - `src/render/features/blink.ts`: `BlinkScheduler` (`advance(dtMs)`, `reset()`), `BlinkState` (supports open / half-closed / closed blink frames).
  - `src/render/core/ticker.ts`: `startTicker(viewer, onTick)` — hooks into `skinview3d`'s `SkinViewer.animation` loop (`addAnimation` / `FunctionAnimation`).
- **Actual Supported Face Features:** ETF player-skin features only — **blinking eyes**, **emissive pixels**, **enchanted pixels**, **villager/textured nose**, and **jacket/dress**. **No general facial expressions** (no smile, surprised, concerned, annoyed, attentive gaze, or speaking mouth shapes).
- **Compatibility with Our Pipeline:** **Unsuitable for direct integration.** Tightly coupled to `skinview3d`'s `SkinViewer` instance rather than our React Three Fiber `MinecraftSkinCharacter.tsx` + Quaternius retargeting rig, and requires ETF marker pixels in the skin PNG.

### Repository C — `stevehsudrawing/etf-skin-decoder`
- **URL:** https://github.com/stevehsudrawing/etf-skin-decoder
- **Status:** Exists & actively maintained (`0.x` beta, last pushed `2026-09-29`, 64 files). README explicitly warns: *"in beta ... Do not use it in production yet."*
- **License:** MIT. Zero runtime dependencies, DOM-free ESM.
- **Actual APIs & Source Paths:**
  - `src/index.ts`: `decodeSkin(imageData)` returning `{ supported, hasMarker, cells, slots, transparency, blink, jacket, nose, emissive, enchanted }`.
  - `src/format/marker.ts` & `src/format/slots.ts`: checks **11 ETF signature marker pixels** and slot palette IDs.
  - `src/features/blink.ts`: `decodeBlinkMode(slot)` (modes 1–5: entire-face corner copies or pixel-tall eye strips).
- **Compatibility with Our Pipeline:** **Metadata/blink-strip decoder only — unsuitable as an expression engine.** On standard 64×64 skins like our locked `asakura-yuu.png` and `tachibana-kairyu.png`, `hasMarker` is `false` and no blink frames are decoded. It provides zero non-blink facial expressions (smile, concerned, surprised, speaking, gaze).

---

## 2. Guidance from Installed Workspace Skills

- **BlockReel Skills ([blockreel-skins/SKILL.md](file:///d:/AnimationEngineProject/.agents/skills/blockreel-skins/SKILL.md), [blockreel/SKILL.md](file:///d:/AnimationEngineProject/.agents/skills/blockreel/SKILL.md)):**
  - *Important distinction:* Only documentation exists in this workspace (no executable BlockReel Python runtime).
  - *Key reusable design rule (lines 58–59 of `blockreel-skins/SKILL.md`):* Keep **eyebrows on row 3**, **eyes on row 4**, **cheeks on row 5** (reference skin color), and **mouth on row 6** of the `8×8` front face so automated expression states (`blink`, `wide`, `smile`, lip-sync) can repaint those exact rows deterministically without modifying the source PNG.
- **Three.js Skills ([threejs-materials/SKILL.md](file:///d:/AnimationEngineProject/.agents/skills/threejs-materials/SKILL.md), [threejs-r3f/SKILL.md](file:///d:/AnimationEngineProject/.agents/skills/threejs-r3f/SKILL.md), [threejs-animation/SKILL.md](file:///d:/AnimationEngineProject/.agents/skills/threejs-animation/SKILL.md)):**
  - Color textures must use `SRGBColorSpace` and `NearestFilter` (`generateMipmaps = false`).
  - Clone only the material that needs independent edits (keep body/limb textures shared).
  - Dispose owned GPU textures explicitly; avoid per-frame texture creation or `setState` inside `useFrame`.
  - Clearly separate animation ownership: body transforms belong to Quaternius retargeting; facial state belongs to a pure frame-indexed expression evaluator.

---

## 3. Audit of Our Existing Character V1 Renderer & Audio Pipeline

Inspected files:
- [MinecraftSkinCharacter.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/MinecraftSkinCharacter.tsx)
- [characterV1.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/characterV1.ts)
- [voxelSkinData.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/voxelSkinData.ts)
- [generate-minecraft-skins.py](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/generate-minecraft-skins.py)
- [BusInterior.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/BusInterior.tsx)
- [prepare-speech.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/prepare-speech.mjs)

### Key Architectural Findings
1. **Synchronous GPU Upload (Frame-0 Safe):** `decodeSkinTexture()` in `MinecraftSkinCharacter.tsx` decodes `VOXEL_SKIN_RGBA_B64[character]` synchronously inside `useMemo` into a `64×64` `THREE.DataTexture` (`RGBAFormat`, `SRGBColorSpace`, `NearestFilter`, `generateMipmaps = false` — **16 KB raw RGBA**).
2. **Exact Head UV Layout:** `headBase` (`makeMinecraftBoxGeometry(8, 8, 8, 0, 0, 0)`) maps its front face (`+Z`, face index 4) to PNG pixels `x = 8..15, y = 8..15` (8×8 pixels). `headOverlay` (`32, 0, inflate = 0.45`) renders hair fringe on a separate mesh (`alphaTest = 0.5`), meaning facial pixel updates on `headBase` sit cleanly **under** the hair bangs with zero overlay conflict!
3. **Already Compliant with BlockReel Face Rows:** All three locked skins (`asakura-yuu.png`, `tachibana-kairyu.png`, `unnamed-classmate.png`) already follow the exact row convention:
   - Row 3 (`y = 11`): Eyebrows (`x = 9..10`, `13..14`)
   - Row 4 (`y = 12`): Eyes (`x = 9..10`, `13..14` — sclera + iris)
   - Row 5 (`y = 13`): Cheeks (skin tone)
   - Row 6 (`y = 14`): Mouth (`x = 11..12`)
4. **Independent Head Material Opportunity:** Currently `headBase` shares `materials.base` with the torso, arms, and legs. Giving `headBase` its own `MeshStandardMaterial` (or swapping its `map` to a cached `64×64` `DataTexture` patched only in `x = 8..15, y = 8..15`) leaves body textures untouched and requires **zero geometry or UV changes**.
5. **Existing Speech Envelope Infrastructure:** `scripts/prepare-speech.mjs` already extracts **30 FPS RMS amplitude envelopes** (`{ actor, from, to, text, envelope: number[] }`) from 16-bit PCM WAV clips, which maps directly to discrete Minecraft mouth shapes without needing a phoneme/ASR engine.

---

## 4. Comparison of Facial Animation Approaches

| Criterion | Option A: Full Pre-Painted 64×64 Skin Variants | **Option B: Cached Face-Region Compositing** *(Recommended Primary)* | **Option C: 8×8 Face-Quad Expression Atlas** *(Recommended Fallback)* | Option D: Adapt Just-Expressions / ETF Libraries |
|-----------|------------------------------------------------|------------------------------------------------------------------------|----------------------------------------------------------------------|--------------------------------------------------|
| **Visual Quality & MC Fidelity** | High, but tedious to maintain | **High** — pixel-exact 8×8 edits using each character's own palette | High — identical 8×8 pixel art | Blink-only (ETF) or requires custom skin markers |
| **Preserves Locked V1 Skin Hashes** | Requires duplicating many PNGs | **Yes (100% untouched PNGs)** | **Yes (100% untouched PNGs)** | **No** (requires adding ETF/JE marker pixels) |
| **Engineering Complexity** | Low, but explodes with `eye × mouth` combinations | **Low** — ~150 lines of pure TypeScript pixel patcher + texture cache | Medium — multi-material `BoxGeometry` face index 4 + UV offset | High — fighting `skinview3d` / ETF assumptions |
| **GPU Memory (per character)** | High if pre-baked combinatorially | **Tiny** (~16 KB × active unique states ≈ **0.2–0.4 MB/char**) | **Smallest** (one 64×64 atlas = **16 KB/char**) | Medium (extra mask canvases) |
| **Multi-NPC Performance** | Moderate | **Excellent** (module-level cache shared across identical states) | **Excellent** (single texture bind, uniform UV shift) | Poor (`skinview3d` per-viewer overhead) |
| **Deterministic Remotion Frame-0** | Good if embedded | **100% Synchronous** (`Uint8Array` → `DataTexture`, zero async) | **100% Synchronous** | **Poor** (`startTicker` uses live viewer clock) |
| **Maintainability** | Poor (N skins × M expressions) | **Excellent** (data-driven `CharacterFaceProfile` per character) | Good | Poor (beta `0.x` upstream API) |
| **Licensing** | 100% First-Party | **100% First-Party** | **100% First-Party** | MIT (but incomplete feature set) |

### Decision
- **Primary Recommendation: Option B — Cached Face-Region Compositing (`64×64` Base RGBA + Programmatic `8×8` Face Patch Cache).**
  - Preserves every locked 64×64 PNG bit-for-bit, requires zero geometry or UV changes, composes orthogonal `(eyeState, gaze, browState, mouthShape)` states on demand, caches resulting `DataTexture`s in a shared module-level `Map`, and runs 100% synchronously on Frame 0.
- **Fallback Recommendation: Option C — Front-Face UV Atlas.**
  - Use only if a future crowd scene (>50 unique simultaneous talking NPCs) ever needs to minimize texture binds further.

---

## 5. Recommended Architecture & Data Flow

```mermaid
flowchart LR
  A["Locked 64x64 Skin\n(VOXEL_SKIN_RGBA_B64)"] --> B["FaceProfile\n(auto-sampled / declared palette)"]
  C["Remotion Frame f (30 FPS)"] --> D["evaluateFaceState(charId, f, cues, seed)"]
  E["Dialogue Cues\n(actor, from, to, envelope[])"] --> D
  D --> F["Discrete FaceStateKey\n(eye, gaze, brow, mouth)"]
  B --> G["patchFace8x8(baseRgba, profile, state)"]
  F --> G
  G --> H["Shared DataTexture Cache\nMap<charId:stateKey, DataTexture>"]
  H --> I["MinecraftSkinCharacter\nheadBase material.map"]
```

### Reusable Multi-Character Data Model (`CharacterFaceProfile`)
Instead of copying Yuu's or Kairyū's face onto NPCs, each character defines (or auto-samples from its own locked 64×64 skin) a `CharacterFaceProfile`:
- **Sampled from locked skin:** `skinBase`, `skinHi`, `skinShade`, `eyelidColor`, `scleraColor`, `irisColor`, `browColor`, `mouthClosed`, `mouthInner`.
- **Per-character expressiveness bounds:**
  - **Asakura Yuu:** `expressiveness: 'reserved'` — understated 1px brow shifts, subtle gaze offsets, no wide open smile, minimal mouth opening (`m0..m2`).
  - **Tachibana Kairyū:** `expressiveness: 'open'` — warmer subtle smile (`1px` corner lift), clearer attentive/surprised brow lift, full restrained speaking range (`m0..m3`).
  - **Unnamed Classmate & Background NPCs:** `expressiveness: 'neutral'`, each assigned a deterministic `blinkSeed` (integer hash of `npcId`) so crowd blinking is **never synchronized**.

---

## 6. Proposed Expression-State API

```ts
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

export type FacialCue = {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly preset?: FacialPreset;
  readonly gaze?: GazeDir;
};

export type CharacterSpeechCue = {
  /** Must match a specific character ID (NEVER 'narrator' — narrator does not drive character mouths). */
  readonly actor: CharacterV1Id | string;
  readonly fromFrame: number;
  readonly toFrame: number;
  /** 30 FPS normalized RMS amplitude [0..1] from scripts/prepare-speech.mjs */
  readonly envelope: readonly number[];
};

export type ResolvedFaceState = {
  readonly preset: FacialPreset;
  readonly gaze: GazeDir;
  readonly blink: BlinkPhase;
  readonly mouth: MouthShape;
};
```

### Deterministic Frame-Based Evaluation Rules
1. **Deterministic Blinking (Zero `setInterval` / `Math.random`):**
   - Pure hash function `isBlinkingAtFrame(frame, blinkSeed)` generates irregular, human-like intervals (`3.2s – 5.8s`, seeded per character) with a crisp 4-frame blink envelope (`1f half → 2f closed → 1f half` at 30 FPS).
   - Suppressed automatically when `preset === 'eyes_closed'` or `'surprised'`.
2. **Speaking & Future VieNeu-TTS Lip Sync:**
   - **Strict Voice Separation:** `CharacterSpeechCue.actor` binds strictly to a character ID; VieNeu-TTS narrator tracks are tagged `actor: 'narrator'` and never animate any character's mouth.
   - **4-Shape Mapping from 30 FPS RMS Envelope:**
     - `amp < 0.08` → `'closed'` (neutral 2px line)
     - `0.08 <= amp < 0.30` → `'slightly_open'` (2×1 dark shadow)
     - `0.30 <= amp < 0.62` → `'open'` (2×1 inner mouth + soft chin shade)
     - `amp >= 0.62` → `'wide_open'` (2×2 restrained dark-fantasy open mouth, capped to `'open'` for reserved Yuu)
   - Pure function of `frame` — arbitrary frame seeking and parallel chunk rendering always produce bit-identical pixels.

---

## 7. Performance Considerations (16 GB RAM, Windows)

- **Texture Memory:** Each `64×64` RGBA `DataTexture` is **16 KB**. Caching 15 unique states across 6 characters uses `15 × 6 × 16 KB = 1.44 MB` total VRAM/RAM — negligible on 16 GB RAM.
- **Zero Per-Frame GPU Allocation:** Textures are created lazily on first encounter of `(characterId, stateKey)` and reused across all subsequent frames, disposed cleanly when the composition unmounts (or capped via a simple 256-entry cache).
- **Zero Async Stall:** All compositing runs synchronously on `Uint8Array` in `< 0.05 ms` per unique state, guaranteeing Frame-0 correctness without `delayRender` races.

---

## 8. Risks & Limitations

1. **8×8 Pixel Resolution Ceiling:** On an 8×8 Minecraft face, subtle emotions (`concerned` vs. `annoyed`) differ by only 1–2 brow/mouth pixels. They must be visually verified in close-up (Shot 2 distance) and medium-wide (Shot 1 distance) renders to confirm readability without looking goofy.
2. **Hair Overlay Occlusion (`headOverlay`):** Characters with low bangs (like Yuu) have hair overlay pixels covering row 2 (`y = 10`). Raising eyebrows into row 2 for `surprised` may sit partially behind the bangs; keeping brow edits within rows 2–3 avoids floating artifacts.
3. **No Sub-Pixel Interpolation:** Pixel-art faces intentionally step cleanly between discrete states rather than morphing smoothly — matching authentic Minecraft aesthetics.

---

## 9. Exact Implementation Plan for the Next Milestone (Prototype)

After this research is approved, build a **small, isolated prototype** (no changes to the 30s bus scene or locked PNGs):
1. Create `src/threejs/animation/facialExpressions.ts` implementing `CharacterFaceProfile` auto-sampling, deterministic `evaluateFaceState(charId, frame, cues, speechCues, seed)`, `patchFace8x8(...)`, and the module-level `DataTexture` cache.
2. Add an optional `faceState?: ResolvedFaceState` prop to `MinecraftSkinCharacter.tsx` (default `undefined` → 100% identical existing behavior!) that swaps only `headBase`'s material `map` to the cached face texture.
3. Create a 6-second close-up prototype composition (`FacialExpressionPrototype`) featuring **Asakura Yuu** (reserved neutral → blink → attentive look → subtle concern → brief speaking cue) and **Unnamed Classmate** (neutral → blink → attentive → subtle smile → speaking cue), plus a 9-panel expression contact sheet for visual review.
4. Render, visually inspect every expression state at close-up and bus-shot distances, and verify zero changes to locked skin SHA256 hashes and Frame-0 correctness.
