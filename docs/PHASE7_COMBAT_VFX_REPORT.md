# Phase 7 Report — Minecraft Cinematic Combat VFX Experiment

**Branch:** `feat/phase7-combat-vfx-test`
**Date:** 2026-12-04
**Composition:** `MinecraftCombatVfxTest` (`1920×1080`, `30` FPS, `180` frames, `6.000s`, silent H.264)

---

## 1. Executive Summary & Non-Canonical Scope

Built and visually verified a 6-second original dark-fantasy Minecraft combat VFX experiment inspired by the **timing, elegance, aqua energy palette, and fluid directional impact staging** of modern action-RPG spellcasting — without copying any copyrighted choreography, dragon geometry, audio, or VFX textures.

- **Non-Canonical Test Actor:** Created a temporary anonymous spellcaster (`combat-test-caster`, `64×64` RGBA skin, SHA256 `C0BB206876667B6F6C341DB9BAED14815F958B37B52188FED02F149C0D4F0925`) using the approved Character Design V1 proportions and Facial Expression V1 integration. Neither Asakura Yuu nor Tachibana Kairyū was used; all locked canonical skin hashes remain bit-for-bit unchanged.
- **Environment:** Simple dark-fantasy Minecraft-block stone training platform with restrained monolith pillars and a carved-stone/timber training target at `[2.9, 0, 0]` (`5.5 m` separation from caster at `[-2.6, 0, 0]`).

---

## 2. Stage A — Motion-First Gate (Authored Quaternius Retargeting)

Before adding any VFX, the caster's 6-second performance was retargeted from **five verified Quaternius Universal Animation Library (CC0 1.0)** clips via `scripts/retarget-combat-vfx-6s.mjs` → `src/threejs/animation/combatVfx6sData.ts`:

| Clip Name | Source Duration | Role in 6-Second Storyboard |
| --- | :---: | --- |
| `Idle_Loop` | `2.500s` | `0.00–0.45s` balanced readiness & `5.25–6.00s` calm recovery |
| `Spell_Simple_Enter` | `0.500s` | `0.45–1.10s` weight shift & raising leading left arm |
| `Spell_Simple_Idle_Loop` | `2.083s` | `1.10–2.05s` poised energy gather & `2.80–4.65s` follow-through hold |
| `Spell_Simple_Shoot` | `0.500s` | `2.05–2.80s` decisive forward casting gesture (`0.67×` cinematic tempo) |
| `Spell_Simple_Exit` | `0.417s` | `4.65–5.25s` smooth arm lowering back into idle |

- **Key Technical Finding:** Inspecting `Spell_Simple_*` bone vectors confirmed the authored clips raise the **left arm** (`dL ≈ [0.05, 0.06, 1.00]`) as the leading casting arm while drawing the right arm gracefully back as counterbalance — keeping the caster's torso and face 100% unobstructed from the `+Z` 3/4 camera.
- **Exact Palm FK & Grounding:** Forward kinematics matching `MinecraftSkinCharacter.tsx` precomputed `palmWorldPos` for all 180 frames (`y = 0.59 m` idle → `1.36 m` gather → `1.39 m` release → `0.60 m` recovery) with `minFootYmm = -0.05 mm` (feet planted flush on `y = 0.000 m`).
- **Stage A Visual QA (`out/combat-vfx/combat-motion-only.mp4`):** Passed visual playback review — stable foot planting, coordinated head/torso/arm motion, zero joint gaps or snapping. Identified slightly dim arena lighting and lifted key/fill contrast before Stage B.

---

## 3. Stage B — Reusable Deterministic Aqua-Energy VFX (`src/threejs/vfx/AquaSpellVfx.tsx`)

All effects are evaluated deterministically from absolute Remotion `time` with preallocated `BufferGeometry` strips and a single bounded `72`-instance `InstancedMesh` (zero physics simulation, zero per-frame allocations):

1. **Energy Formation (`0.90–2.25s`):** Compact cyan-white core (`icosahedronGeometry`) + soft additive halo + 3 preallocated tapered orbital ribbons anchored to `palmWorldPos`, plus a controlled `pointLight` illuminating the caster's hand and face.
2. **Serpent-Like Fluid Current (`2.20–3.53s`):** Multi-layered tapered crossed-plane ribbons (primary fluid spine + 2 counter-helical aqua/jade streams + fine seafoam wisp + sleek leading crest) sweeping along an arched S-curve trajectory from `releasePalmPos` to `TARGET_STRIKE_POS = [2.62, 1.18, 0]`, accompanied by a traveling aqua `pointLight`.
3. **Impact (`3.53–4.60s`, strictly `t >= 3.533s`):** Sharp core flash, 2 angled concentric expanding shockwave rings + floor shockwave ring, 3 curling aqua splash wisps, controlled impact light, and deterministic damped target recoil (`getTargetRecoil()`).
4. **Bounded Particle Field (`72` instanced shards):** `24` gather sparks drawn into palm, `24` wake trail embers along the trajectory, and `24` directional impact shards dissipating naturally through `4.60–6.00s`.

---

## 4. Visual QA Findings & Corrections Applied

1. **Low-Res VFX Preview (`out/combat-vfx/combat-vfx-lowres.mp4`, `854×480`, `26.33s`):** Verified palm-to-orb lock, trajectory continuity, and exact frame-106 impact timing. Refined the leading crest from an octahedron to a sleeker tapered icosahedron spark, increased helical ribbon weave + added a 3rd fine seafoam wisp, and angled the impact rings + added a floor shockwave ring and curling splash wisps for stronger 3/4 camera readability.
2. **6-Frame Contact Sheet (`out/combat-vfx/combat-vfx-sheet.png`):** Initial render caught an uninitialized `InstancedMesh` first-frame artifact (unit-scale instances at `[0,0,0]` on single-frame stills) and square-cropped panels. Fixed by moving deterministic instance matrix updates into `useLayoutEffect` and switching the sheet to true `16:9` panels (`620×349`). Re-rendered and verified clean across all 6 panels and frame 0.
3. **Final 1080p MP4 (`out/combat-vfx/minecraft-combat-vfx-test.mp4`, `1920×1080`, `1.7 MB`, `31.15s` render):** Verified full playback — fluid turquoise energy, crisp silhouette, accurate impact timing, smooth recovery, and zero Frame-0 pop-in.

---

## 5. Performance & Verification

- **Hardware / Render Flags:** Windows PC, 16 GB RAM, RTX 3050 Laptop GPU, `--concurrency=1 --gl=angle --is-production=false`.
- **Render Wall Times:**
  - `MinecraftCombatVfxTestLowRes` (`854×480`, 180 frames): **`26.33s`**
  - `MinecraftCombatVfxTest` (`1920×1080`, 180 frames, CRF-18): **`31.15s`** (~`0.173s/frame` incl. bundling & encode)
- **`ffprobe` Stream Audit:**
  - `out/combat-vfx/combat-motion-only.mp4`: `h264`, `854×480`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/combat-vfx/combat-vfx-lowres.mp4`: `h264`, `854×480`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/combat-vfx/minecraft-combat-vfx-test.mp4`: `h264`, `1920×1080`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
- **Locked Canonical Skin Integrity (Unchanged):**
  - `asakura-yuu.png`: `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` (**MATCH**)
  - `tachibana-kairyu.png`: `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` (**MATCH**)
  - `unnamed-classmate.png`: `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` (**MATCH**)
- **Automated Checks:** `npm run check`, `npm run check:production`, `npm run check:assets`, and `npm run check:threejs-motion` all **PASSED**.

---

## 6. Known Limitations

1. **No post-processing bloom pass:** Glow is achieved cleanly via layered additive shells, tapered ribbons, and dynamic `pointLight`s to stay fast and deterministic on 16 GB RAM / ANGLE without post-processing overhead; subtle selective bloom can be added later if desired.
2. **Rigid classic Minecraft arms:** Character Design V1 uses unbent 4×12×4 arm blocks without elbow joints; `Spell_Simple_Shoot` reads cleanly in 3/4 view, though close-up spellcasting gestures with elbow articulation would require an optional two-segment arm rig.
3. **Silent visual pass:** Sound design (spell charge hum, aqua whoosh, impact chime/burst) is intentionally omitted in this experiment.
