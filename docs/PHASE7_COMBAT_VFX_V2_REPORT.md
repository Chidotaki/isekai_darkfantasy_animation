# Phase 7 V2 Report — Combat Cinematic Motion & Impact Polish

**Branch:** `feat/phase7-combat-vfx-v2`
**Date:** 2026-12-04
**Composition:** `MinecraftCombatVfxV2` (`1920×1080`, `30` FPS, `180` frames, `6.000s`, silent H.264)

---

## 1. Root-Cause Diagnosis of V1 Feedback & V2 Fixes

V1's Minecraft character visual style, aqua energy sphere, and deterministic VFX pipeline were approved, while three areas required targeted polish:

1. **Casting Performance (V1 appeared static):** Inspecting Quaternius `Spell_Simple_Shoot` revealed it is primarily a subtle wrist flick (`dL` changes by `< 3°`), which left a rigid-arm Minecraft rig looking nearly frozen.
   - **V2 Fix (`scripts/retarget-combat-vfx-v2.mjs` → `src/threejs/animation/combatVfxV2Data.ts`):** Preserved the verified Quaternius `Idle_Loop` → `Spell_Simple_Enter` → `Spell_Simple_Idle_Loop` → `Spell_Simple_Shoot` → `Spell_Simple_Exit` foundation and layered a crisp, smoothstepped Minecraft casting arc: preparatory rear-foot weight shift (`0.50–1.05s`), clear draw-back anticipation coil (`1.78–2.16s`, torso `+0.42 rad`, palm pulls `27 cm` back), decisive forward thrust (`2.16–2.38s`, peak palm velocity **`6.244 m/s`** at exact `releaseFrame = 68 / t = 2.267s`, coordinated front-knee brace & rear-arm counterbalance), brief follow-through overshoot, and natural recovery (`4.50–6.00s`). Planted-foot floor clearance remains `minFootYmm = -0.05 mm`.
2. **Impact Weight & Energy Shape:**
   - **V2 Fix (`src/threejs/vfx/AquaSpellVfxV2.tsx` & `src/threejs/CombatVfxV2.tsx`):** Locked the charging orb to `palmWorldPos` through both draw-back and thrust so the magic physically coils and accelerates with the hand before detaching at `f=68`. Sculpted a richer multi-layered aqua serpent current (variable-width crest bulge, narrower cyan-white core thread to prevent white washout, intertwining seafoam/jade ribbons, faster `1.27s` accelerating flight). Synchronized heavier damped target recoil (`tiltZ = -0.34 rad`, `pushX = +0.16 m`), crisp non-overexposed flash, angled + floor shockwave rings, 5 curling splash wisps, and 32 outward shards to exact `impactFrame = 106` (`3.533s`).
3. **Cinematic Camera Composition (V1 kept caster too small):**
   - **V2 Fix (`getCombatCameraV2`):** Replaced the single full-width shot with four deliberate, spatially continuous compositions:
     - **Shot 1 (`0.00–2.04s`):** Closer 3/4 charging view framing the caster's face, poise, and palm orb.
     - **Shot 2 (`2.04–3.26s`):** Medium-wide release & serpent flight tracking left-to-right.
     - **Shot 3 (`3.26–4.55s`):** Target-focused impact angle (target on right, restrained `0.048 m` damped micro-impulse).
     - **Shot 4 (`4.55–6.00s`):** Stabilized full-arena recovery hold.

---

## 2. Two-Stage Visual QA & Impact Timing Verification

1. **Stage A — Fixed Full-Body 720p Motion-Only Diagnostic (`out/combat-vfx-v2/combat-motion-only-v2.mp4`):**
   - Rendered and inspected BEFORE any VFX pass using a fixed 3/4 full-body camera (`1280×720`, `180` frames).
   - Verified planted feet, rear-to-front weight shift, visible draw-back coil, fast forward casting drive, head lock-on, and smooth recovery with zero joint gaps or robotic snapping.
2. **Stage B — 720p Preview (`out/combat-vfx-v2/combat-vfx-v2-720p.mp4`, `29.64s`) & Final 1080p (`out/combat-vfx-v2/minecraft-combat-vfx-v2.mp4`):**
   - Verified palm-to-orb sync during draw-back and thrust, readable serpent curvature, and clean camera continuity across all four shots.
3. **Impact Timing Verification (`out/combat-vfx-v2/impact-timing-check.png`):**
   - **`f=105` (`3.500s`, 1 frame pre-impact):** Serpent tip reaching target emblem; **zero** premature flash, **zero** recoil.
   - **`f=106` (`3.533s`, exact contact):** Crisp impact flash + ring onset synchronized to contact (tightened outer halo from `0.85` to `0.52` after first inspection to eliminate translucent bubble read).
   - **`f=109` (`3.633s`, +3 frames):** Clear target recoil tilt, expanding angled & ground shockwave rings, curling aqua splash wisps, and outward diamond shards.
4. **Before/After Comparison (`out/combat-vfx-v2/combat-v1-vs-v2.mp4`, `1280×720`, 6s):**
   - Side-by-side true `16:9` panels (`624×351` each) comparing V1 (left) vs V2 (right) at matched timestamps (`f=0..179`).

---

## 3. Verification Results

- **`ffprobe` Stream Audit:**
  - `out/combat-vfx-v2/combat-motion-only-v2.mp4`: `h264`, `1280×720`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/combat-vfx-v2/combat-vfx-v2-720p.mp4`: `h264`, `1280×720`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/combat-vfx-v2/minecraft-combat-vfx-v2.mp4`: `h264`, `1920×1080`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/combat-vfx-v2/combat-v1-vs-v2.mp4`: `h264`, `1280×720`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
- **Locked Skin SHA256 Integrity (Unchanged):**
  - `asakura-yuu.png`: `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` (**MATCH**)
  - `tachibana-kairyu.png`: `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` (**MATCH**)
  - `unnamed-classmate.png`: `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` (**MATCH**)
  - `combat-test-caster.png`: `C0BB206876667B6F6C341DB9BAED14815F958B37B52188FED02F149C0D4F0925` (**MATCH**)
- **Automated Checks:** `npm run check`, `npm run check:production`, `npm run check:assets`, and `npm run check:threejs-motion` all **PASSED**.
