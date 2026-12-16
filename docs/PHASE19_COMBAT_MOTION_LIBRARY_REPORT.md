# Phase 19 — Combat Motion Library V1 Report

- **Branch**: `feat/phase19-combat-motion-library-v1`
- **Pipeline / Hardware**: Remotion + Three.js (`--concurrency=1 --gl=angle --is-production=false`), 30 FPS CFR, Windows 11, 16 GB RAM, RTX 3050 Laptop GPU
- **Motion Mode**: Motion-only Rig V2 (`20` rigid cuboid bones, `No PixelFX`, locked duel skins preserved)

---

## 1. Existing CC0 Animation Audit & Source Provenance

All external clips were audited from local CC0-1.0 packs in isolated tooling (`out/animstudio-lab`):

| Pack | Format | Clips Inspected | License | Selected Reusable Clips |
| --- | --- | --- | --- | --- |
| Quaternius Universal Animation Library 2 (`UAL2_Standard_RM.glb`) | GLB | 43 | `CC0-1.0` | `Sword_Dash`, `Sword_Block`, `Sword_Regular_A`, `Sword_Regular_B`, `Sword_Regular_B_Rec`, `Sword_Regular_C`, `Idle_Shield_Break` |
| Quaternius Universal Animation Library 1 (`AnimationLibrary_Godot_Standard.gltf`) | GLTF | 46 | `CC0-1.0` | `Sword_Idle`, `Jog_Fwd_Loop`, `Hit_Chest` |
| KayKit Character Animations 1.1 (`KayKit_CombatMelee.glb`, `KayKit_MovementAdvanced.glb`) | GLB | 35 (22 + 13) | `CC0-1.0` | `Dodge_Left`, `Melee_1H_Attack_Slice_Horizontal`, `Melee_1H_Attack_Stab` |
| **Project-Original Key-Pose Choreography** (`anatomicalLocal` + `bodyOffsetLocal` + `plantFeet`) | Internal | 3 genuinely missing actions | `Internal/Project-Original` | `sword_upward_slash`, `defense_low_parry`, `dodge_duck_counter` |

Three actions genuinely absent from UAL1/UAL2/KayKit (`sword_upward_slash`, `defense_low_parry`, `dodge_duck_counter`) were authored from scratch as original key-pose choreography rather than warping mismatched CC0 clips.

---

## 2. Combat Motion Library V1 (12 Distinct Motions + Neutral Guard)

Neutral guard baseline: [`combat_idle.glb`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/combat-v1/combat_idle.glb) (`1.20s` / `36f` @ `30 FPS`).

All 12 distinct motions reside in `public/assets/voxel-models/combat-v1/`:

| # | Motion ID | Dur (`Frames`) | Source (`License`) | Authoring Method | Root `dXZ` (`m`) | Blade `tipY` (`m`) | Head Drop (`m`) | Min Sole `Y` (`m`) | Foot Slide (`m`) | Max Jump (`deg/f`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `combat_dash_forward` | `1.10s` (`33f`) | UAL2 `Sword_Dash` + UAL1 `Sword_Idle` (`CC0-1.0`) | Retargeted launch-to-brake curve + `clampFloorToZero` | `[0.151, 2.931]` | `[0.28..1.47]` | `0.449` | `0.0001` | `0.0027` | `32.64` |
| 2 | `combat_side_step` | `0.80s` (`24f`) | KayKit `Dodge_Left` + UAL1 `Sword_Idle` (`CC0-1.0`) | Bone-alias retarget + lifted step arc + `plantFeet` | `[0.837, 0.001]` | `[1.08..1.42]` | `0.000` | `-0.0008` | `0.0016` | `36.20` |
| 3 | `combat_turn_attack` | `1.50s` (`45f`) | UAL2 `Sword_Regular_C` + UAL1 `Sword_Idle` (`CC0-1.0`) | Retargeted spin cleave + `plantFeet` | `[0.008, 1.087]` | `[-0.13..1.83]` | `0.367` | `-0.0003` | `0.0003` | `55.70` |
| 4 | `sword_horizontal_slash` | `1.35s` (`41f`) | KayKit `Melee_1H_Attack_Slice_Horizontal` (`CC0-1.0`) | Retarget + athletic lunge coil + lifted step + `clampFloorToZero` | `[0.000, 0.420]` | `[0.45..1.49]` | `0.176` | `0.0000` | `0.0154` | `60.74` |
| 5 | `sword_upward_slash` | `1.15s` (`35f`) | Original Key-Pose Choreography (`Internal/Project-Original`) | Key-posed upward cleave + lifted step + `plantFeet` | `[0.000, 0.440]` | `[0.44..1.99]` | `0.376` | `0.0000` | `0.0014` | `27.88` |
| 6 | `sword_reverse_slash` | `1.20s` (`36f`) | UAL2 `Sword_Regular_B`/`B_Rec` + UAL1 (`CC0-1.0`) | Retargeted backhand sequence + `plantFeet` | `[0.071, 0.134]` | `[0.26..1.62]` | `0.490` | `-0.0001` | `0.0017` | `56.13` |
| 7 | `sword_forward_thrust` | `1.25s` (`38f`) | KayKit `Melee_1H_Attack_Stab` (`CC0-1.0`) | Retargeted thrust + fencing lunge + lifted step + `clampFloorToZero` | `[0.001, 0.687]` | `[0.35..1.22]` | `0.316` | `0.0000` | `0.0267` | `58.36` |
| 8 | `sword_two_hit_combo` | `1.60s` (`48f`) | UAL2 `Sword_Regular_A -> B -> B_Rec` + UAL1 (`CC0-1.0`) | Multi-hit continuous combo + `plantFeet` | `[0.044, 0.717]` | `[0.13..2.14]` | `0.493` | `-0.0004` | `0.0006` | `53.10` |
| 9 | `defense_high_parry` | `1.00s` (`30f`) | UAL2 `Sword_Block` + high-guard layer (`CC0-1.0`) | Retargeted block + diagonal upper guard + `plantFeet` | `[-0.009, -0.002]` | `[1.10..1.76]` | `0.101` | `0.0000` | `0.0000` | `46.20` |
| 10 | `defense_low_parry` | `1.00s` (`30f`) | Original Key-Pose Choreography (`Internal/Project-Original`) | Key-posed low crouch shin-guard + `plantFeet` | `[0.000, -0.120]` | `[0.21..1.10]` | `0.375` | `0.0000` | `0.0007` | `16.63` |
| 11 | `dodge_duck_counter` | `1.30s` (`39f`) | Original Key-Pose Choreography (`Internal/Project-Original`) | Deep head-duck evade + hip blade tuck + rising counter + `plantFeet` | `[0.000, 0.500]` | `[0.26..1.90]` | `0.530` | `-0.0001` | `0.0014` | `27.38` |
| 12 | `hit_recoil_recovery` | `1.20s` (`36f`) | UAL1 `Hit_Chest` + UAL2 `Idle_Shield_Break` (`CC0-1.0`) | Retargeted chest stagger + lifted rear catch-step + `plantFeet` | `[-0.023, -0.382]` | `[0.66..1.79]` | `0.130` | `-0.0002` | `0.0005` | `24.69` |

Pairwise signature distinctness across all 12 motions: closest normalized feature distance = `0.460` (`sword_upward_slash` <-> `dodge_duck_counter`), confirming zero near-duplicate variants.

---

## 3. Adaptive Transition Seam Testing (6 Required Pairs)

Each tested transition uses an explicit, rationale-driven blend duration resolved via `getRecommendedBlendFrames`:

| Transition (`from -> to`) | Blend (`frames / s`) | Seam Frame | Max Quat Jump (`deg/f`) | Root Vel Delta (`m/s`) | Max Foot Y Delta (`m`) | Weapon Tip Step (`m`) | Rationale |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `combat_idle -> combat_dash_forward` | `7f` (`0.233s`) | `29` | `28.03` | `1.17` | `0.1916` | `0.544` | Slow ramp-in prevents instant forward hip snap |
| `combat_dash_forward -> sword_horizontal_slash` | `5f` (`0.167s`) | `28` | `31.70` | `1.21` | `0.0626` | `1.020` | Tight momentum-preserving blend launches cleave from dash crouch |
| `sword_horizontal_slash -> defense_high_parry` | `5f` (`0.167s`) | `36` | `34.78` | `1.47` | `0.0163` | `0.905` | Fast shoulder-to-elbow elevation keeps blade readable |
| `defense_high_parry -> sword_reverse_slash` | `4f` (`0.133s`) | `26` | `48.67` | `0.76` | `0.0088` | `1.608` | Snappy offensive counter transition off braced parry |
| `dodge_duck_counter -> combat_idle` | `8f` (`0.267s`) | `31` | `15.33` | `0.04` | `0.0261` | `0.343` | Longer settle avoids upright pop after deep duck lunge |
| `sword_upward_slash -> hit_recoil_recovery` | `3f` (`0.100s`) | `31` | `21.76` | `1.12` | `0.0204` | `0.518` | Crisp 3-frame hit-stun break preserves sharp impact readability |

---

## 4. Deterministic TypeScript Registry

Implemented in [`combatMotionRegistry.ts`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/combatMotionRegistry.ts):
- Exports `COMBAT_LIBRARY_FPS = 30`, `COMBAT_IDLE_GLB_PATH`, `COMBAT_MOTION_REGISTRY` (12 complete entries with `glbPath`, `duration`, `frames`, `rootDisp`, `entryStance`, `exitStance`, `footIntervals`, `tipRangeX`, `tipRangeY`, `tipArcSamples`, `headDrop`, `minSoleY`, `footSlideM`, `attackActiveFrames`, `suitableTransitions`, `tags`), `COMBAT_TRANSITION_METRICS`, and `PHASE19_DEMO_META`.
- Deterministic API helpers (no randomness): `getCombatMotion`, `listCombatMotionsByTag`, `getRecommendedBlendFrames`, and `selectDeterministicSequence`.

---

## 5. Motion Showcase & Two-Fighter Choreography Preview

Built in [`Phase19CombatLibrary.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/Phase19CombatLibrary.tsx) and registered in [`index.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx):

- **Catalog Showcase** (`Phase19MotionShowcase720p`, `507f` / `16.90s`): Plays all 12 distinct motions sequentially with fixed inspection framing (`FOV 42`, fixed diagnostic camera + crisp 6-frame hold per clip end) plus two peak-frame contact sheets (`Phase19ContactSheetPart1`, `Phase19ContactSheetPart2`).
- **Two-Fighter Choreography Preview** (`6.00s` / `180f` @ `30 FPS`, [`duel-fighter-a-phase19-demo.glb`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/duel-fighter-a-phase19-demo.glb) vs [`duel-fighter-b-phase19-demo.glb`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/duel-fighter-b-phase19-demo.glb)):
  - **Beat 1 (`f=0..44`)**: Fighter A executes `combat_dash_forward -> sword_horizontal_slash`; Fighter B evades laterally with `combat_side_step -> defense_high_parry`. Synchronized high parry contact (`D1`, `f=44`): `bladeDist = 0.0129m`, `chestSep = 1.6483m`.
  - **Beat 2 (`f=45..92`)**: Fighter A recoils (`hit_recoil_recovery`), Fighter B sweeps overhead (`sword_reverse_slash` with post-`plantFeet` overhead two-bone IK aim), and Fighter A ducks underneath via `dodge_duck_counter` (`Duck Evade` @ `f=92`: `bladeDist = 1.0053m`, `chestSep = 1.4529m`).
  - **Beat 3 (`f=93..138`)**: Fighter A follows with `sword_forward_thrust` into Fighter B's crouched `defense_low_parry` (`D2`, `f=138`): `bladeDist = 0.0246m`, `chestSep = 1.3246m`.
  - **Beat 4 (`f=139..179`)**: Fighter B staggers back (`hit_recoil_recovery`) while both fighters settle smoothly into `combat_idle`.
  - **Full Timeline Spatial & Ground Metrics**: `minChestSep = 1.1986m`, `maxJump A = 57.7 deg/f`, `maxJump B = 46.4 deg/f`, `footReport slide A = 0.0012m`, `B = 0.0011m`.

---

## 6. Phase 19 vs Phase 18 Comparison Findings

Rendered in [`phase19-vs-phase18-ab-720p.mp4`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-vs-phase18-ab-720p.mp4) (`150f` / `5.00s`, split-screen motion-only):
- **Phase 18 Baseline**: Relied on direct pose/clip reuse (`minTorsoSeparation = 0.9677m`, `groundedFootSlide/f = 0.2273m` A / `0.1951m` B) with torso proximity compression during the mid-exchange crossover (`ab-f092.png` left pane).
- **Phase 19 Library Demo**: Wider clean spatial separation (`minChestSep = 1.1986m`), near-zero foot sliding (`0.0012m` / `0.0011m`), distinct silhouette variety (dash, horizontal lunge slash, sidestep, high parry, deep duck tuck, overhead reverse sweep, low shin parry), and clear readability in fixed wide framing without camera tricks.

---

## 7. Verification Suite & Rendered Outputs

All sequential validation checks executed and exited `0` after the final build:
- `npm run check` (`tsc --noEmit`) — Passed
- `npm run check:production` — Passed
- `npm run check:assets` — Passed
- `npm run check:threejs-motion` — Passed (`Max ankle error 5.43e-16 m; minimum sole 0.0130 m`)
- `node scripts/validate-tengen-duel.mjs` — Passed (Phase 15 intact)
- `node scripts/validate-tengen-duel-v2.mjs` — Passed (Phase 16 intact)
- `node scripts/validate-phase18-dual-motion.mjs` — Passed (Phase 18 intact)
- `node scripts/validate-phase19-library.mjs` — Passed (12 clips, 6 transitions, 180f demo)

Rendered visual deliverables verified via `ffprobe` and extracted key-frame visual inspection:

| Deliverable | Resolution | FPS / Frames / Dur | Render Time | File Size | Link |
| --- | --- | --- | --- | --- | --- |
| Contact Sheet Part 1 (Clips 1–6) | `1920x1080` PNG | `1f` still | `15.78s` | PNG | [`phase19-contact-sheet-part1.png`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-contact-sheet-part1.png) |
| Contact Sheet Part 2 (Clips 7–12) | `1920x1080` PNG | `1f` still | `19.15s` | PNG | [`phase19-contact-sheet-part2.png`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-contact-sheet-part2.png) |
| 12-Motion Library Showcase (720p) | `1280x720` H.264 | `30` / `507f` / `16.90s` | `54.16s` | `2,682,852 B` | [`phase19-motion-showcase-720p.mp4`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-motion-showcase-720p.mp4) |
| Two-Fighter Preview (720p) | `1280x720` H.264 | `30` / `180f` / `6.00s` | `31.83s` | `1,619,009 B` | [`phase19-dual-preview-720p.mp4`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-dual-preview-720p.mp4) |
| Phase 18 vs Phase 19 A/B (720p) | `1280x720` H.264 | `30` / `150f` / `5.00s` | `27.50s` | `2,319,750 B` | [`phase19-vs-phase18-ab-720p.mp4`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-vs-phase18-ab-720p.mp4) |
| Two-Fighter Final Preview (1080p) | `1920x1080` H.264 | `30` / `180f` / `6.00s` | `33.95s` | `4,829,555 B` | [`phase19-dual-preview-1080p.mp4`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase19-combat-library/phase19-dual-preview-1080p.mp4) |

---

## 8. Honest Remaining Limitations & Observed Edge Cases

1. **`combat_turn_attack` Low Tip Graze (`tipRangeY[0] = -0.13m`)**: During its deep spinning follow-through (`u ~ 0.45..0.55`), the sword tip dips briefly `13cm` below `y=0` because KayKit/UAL2 `Sword_Regular_C` drops the right wrist near knee level during the 360° pivot; the feet remain planted (`minSoleY = -0.0003m`), but future Phase 20 polish should lift `Hand_R` / `UpperArm_R` slightly during frames `18..26` to keep the blade tip strictly `>= 0.05m`.
2. **Moderate Foot Slide on Lunged KayKit Attacks**: Applying `clampFloorToZero` instead of full ground-pinning `plantFeet` onto `sword_horizontal_slash` and `sword_forward_thrust` kept the athletes in deep knee-bent lunges (`headDrop = 0.176m` / `0.316m`, `minSoleY = 0.0000m`), at the trade-off of `0.0154m` and `0.0267m` rear-foot slide across the lunge impulse (low enough not to read as skating, while full sequence-level `plantFeet` reduced demo foot slide to `0.0012m` / `0.0011m`).
3. **Peak Single-Frame Angular Step (`defense_high_parry -> sword_reverse_slash` & `sword_horizontal_slash`)**: Fast snap transitions reach `48.67 deg/f` (`tipStep = 1.608m`) and `60.74 deg/f` inside active slash reversals; readable at `30 FPS`, though slower slow-motion playback would benefit from intermediate breakdown keys.

---

## 9. AGPL-3.0 Boundary & Repository Hygiene

- All `Sheggyb/AnimStudio` code (`src/core/*`, `build_phase19_library.mjs`) remained strictly isolated inside `D:\AnimationEngineProject\out\animstudio-lab` (outside the git repository).
- Zero AnimStudio / AGPL source files exist in `Chidotaki/isekai_darkfantasy_animation`; only exported `.glb` binaries, the standalone validator [`validate-phase19-library.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/validate-phase19-library.mjs), TS registry [`combatMotionRegistry.ts`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/combatMotionRegistry.ts), Remotion scenes, and this report are committed.
- Locked skins, `MinecraftSkinCharacter.tsx`, `characterV1.ts`, PixelFX pipelines, and Phase 15–18 scenes remain completely unmodified.
