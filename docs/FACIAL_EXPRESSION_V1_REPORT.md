# Phase 4: Minecraft Facial Expression V1 — Implementation & Visual QA Report

**Branch:** `feat/facial-expression-v1`  
**Architecture Approved:** **Option B — Cached Face-Region Compositing** (zero external facial dependencies installed)  
**Target Demo Spec:** `1920×1080`, `30 FPS`, `180 frames`, `6.00s`, H.264, silent (`ffprobe` verified)

---

## 1. Implementation Summary

1. **Reusable Facial Expression Controller:** [facialExpressions.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/facialExpressions.ts)
   - Implements `CharacterFaceProfile`, `FacialPreset` (`neutral`, `attentive`, `surprised`, `subtle_smile`, `concerned`, `annoyed`, `eyes_closed`), `GazeDir`, `BlinkPhase`, `MouthShape` (`closed`, `slightly_open`, `open`, `wide_open`), `FacialCue`, `CharacterSpeechCue`, `ResolvedFaceState`, `evaluateFaceState(...)`, `patchFace8x8(...)`, and a bounded 256-entry LRU `DataTexture` cache (`getCachedFaceTexture`, `getFaceTextureCacheStats`, `clearFaceTextureCache`).
   - **Auto-sampled character palettes:** Each character (`asakura-yuu`, `tachibana-kairyu`, `unnamed-classmate`) samples its own skin tone, highlight, shade, eyebrow, sclera, iris, and mouth colors directly from its locked 64×64 RGBA buffer with tailored expressiveness bounds (`reserved` / `open` / `neutral`).
   - **Strict 8×8 face bounds:** `setFacePixel(...)` enforces `pngX ∈ [8..15], pngY ∈ [8..15]`, guaranteeing zero edits outside the front face and zero interference with hair overlays (`headOverlay`) or body textures.
   - **Strict Narrator Guard:** `evaluateFaceState(...)` explicitly ignores `actor === 'narrator'` so VieNeu-TTS narration never animates character mouths.
2. **Optional Renderer Integration:** [MinecraftSkinCharacter.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/MinecraftSkinCharacter.tsx)
   - Added optional `faceState?: ResolvedFaceState` prop.
   - When omitted or neutral, `headBase` uses the exact base skin texture (bit-for-bit identical to Character Design V1).
   - When active, only `headBaseMat.map` swaps synchronously to the cached `DataTexture` (`NearestFilter`, `SRGBColorSpace`, `generateMipmaps = false`); body, limbs, and `headOverlay` stay on their shared approved materials.
3. **Test Compositions:** [FacialExpressionTest.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/FacialExpressionTest.tsx) (registered in [src/threejs/index.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx)).

---

## 2. Locked Skin SHA256 Verification (100% Unchanged)

Verified via `Get-FileHash -Algorithm SHA256`:
- `public/assets/voxel-skins/asakura-yuu.png`: `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` (**UNCHANGED**)
- `public/assets/voxel-skins/tachibana-kairyu.png`: `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` (**UNCHANGED**)
- `public/assets/voxel-skins/unnamed-classmate.png`: `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` (**UNCHANGED**)

---

## 3. Delivered Previews & Visual QA Findings

Local renders (`out/motion-test/`, gitignored):
- **9-Panel Expression Sheet (1080p PNG):** [facial-expression-sheet.png](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/facial-expression-sheet.png)
- **Neutral Before/After Comparison (720p PNG):** [facial-neutral-comparison.png](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/facial-neutral-comparison.png)
- **6-Second Animation Demo (1080p, 30 FPS, 180f, silent):** [minecraft-facial-expression-test.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/minecraft-facial-expression-test.mp4)

### Visual QA Checklist
- **Neutral fidelity:** `facial-neutral-comparison.png` confirms pixel-identical output between `faceState` omitted and `NEUTRAL_FACE_STATE`.
- **All 9 expression states readable & restrained:** Neutral, Blink (soft warm closed lids), Attentive (directional left/right iris shift), Surprised (clean brow lift respecting Yuu's low black bangs), Subtle Smile, Concerned (soft outer brows + knit inner brows), Annoyed (subtle furrowed brow shadow), Eyes Closed, and Speaking (4-shape mouth progression).
- **6-second demo continuity:** Clean transitions across all 6 beats (`0–1s` Yuu blink → `1–2s` Yuu attentive look → `2–3s` Classmate blink & concern → `3–4s` Classmate speaking test cue → `4–5s` Yuu mild concern → `5–6s` both return to neutral). Narrator guard test cue (`frames 0..60`) produced zero mouth movement on either character. Zero Frame-0 pop-in.

---

## 4. Texture Cache & Performance Report (16 GB RAM Safe)

- **Memory footprint:** Each cached `64×64` RGBA `DataTexture` uses **16 KB**. The entire 9-panel sheet + 6-second demo uses `< 24` unique cache entries (`< 384 KB` GPU memory total), capped strictly at `MAX_CACHE_ENTRIES = 256` (`4.0 MB` worst-case ceiling).
- **Zero per-frame allocation:** Textures are created lazily on first encounter of `(characterId, stateKey)` in `< 0.05 ms` synchronously and reused across all frames.
- **Repository gates:** `npm run check`, `npm run check:production`, and `npm run check:assets` all passed with exit code `0`.

---

## 5. Remaining Limitations

1. **8×8 pixel-art subtlety at wide camera distances:** Fine 1px brow distinctions (`concerned` vs. `annoyed` vs. `subtle_smile`) read very clearly in close-up and medium two-shots (e.g., bus Shot 2), while wide establishing shots naturally emphasize gaze direction, blinking, and speaking mouth shapes over 1px brow nuance.
2. **Low-bangs brow ceiling:** Characters with low front bangs on row 2 (like Asakura Yuu) intentionally avoid lifting eyebrows onto hair pixels, keeping Yuu's `surprised` state more understated than Kairyū's or the unnamed classmate's.
3. **Speaking cue in demo is a labeled test envelope:** Real Vietnamese character dialogue timing will plug directly into `CharacterSpeechCue` once character WAV tracks are prepared via `scripts/prepare-speech.mjs`.

---

## 6. V1 Polish Pass — Coordinated Readability Refinement

Refined `surprised`, `subtle_smile`, `concerned`, and `annoyed` in [facialExpressions.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/facialExpressions.ts) to coordinate **eyebrows + eyes + mouth** together (still strictly within the `8×8` front-face pixel grid, zero extra geometry, neutral pixel-for-pixel identical):
- **`surprised`:** Clear 1px row-2 brow lift on Classmate/Kairyū (row-3 lift clearing low bangs on Yuu) + crisp high-contrast sclera/iris + restrained open mouth (`slightly_open` on Yuu, `open` on Classmate).
- **`subtle_smile`:** Softened outer brows + brightened smiling cheeks + warm upturned mouth line (clearer on Classmate, understated on Yuu).
- **`concerned`:** Classic `/ \` worried inner brow knit + bridge tension + tightened mouth (with `gaze === 'center'` guard so directional gaze irises are never overwritten).
- **`annoyed`:** Classic `\ /` furrowed brows + knitted bridge + stern half-lidded eyes + flat firm mouth — unmistakably distinct from `concerned` and `neutral`.
- **Bus-Distance Check:** Added `FacialBusDistanceCheck` ([facial-bus-distance-check.png](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/facial-bus-distance-check.png)) at actual bus Shot 2 camera distance (`z = 2.52m, fov = 40`), confirming all 4 refined expressions remain cleanly readable at conversation distance.

