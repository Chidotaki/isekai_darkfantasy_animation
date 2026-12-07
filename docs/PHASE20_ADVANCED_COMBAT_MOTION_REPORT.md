# Phase 20 — Advanced Cinematic Combat Motion Report (`MinecraftAdvancedDualCombatV3`)

- **Branch**: `feat/phase20-advanced-cinematic-combat` (branched from `feat/phase19-combat-motion-library-v1` @ `bd66c09`, not merged to `main`)
- **Primary Deliverable**: 10.00-second (`300` frames @ `30 FPS`), `1920x1080` two-fighter melee duel (`duel-fighter-a-phase20-v3.glb` vs `duel-fighter-b-phase20-v3.glb`)
- **Motion-First Policy**: Fixed diagnostic, cinematic 3/4, half-speed (`0.5x`), and vs-Phase-19 A/B 720p renders were visually verified frame-by-frame before rendering final 1080p Motion-Only and restrained PixelFX deliverables.

---

## 1. Executive Overview & Scope

Phase 20 upgrades the Phase 18–19 AnimStudio-to-Remotion dual-fighter pipeline from a short 5–6 second ground parry exchange into a **10.00-second continuous 6-act duel** without default-pose idle resets between clips.

Preserved baseline contracts:
- Approved 20-bone Rig V2 rigid-cuboid Minecraft character skeleton and locked duel skins (`MinecraftSkinCharacter.tsx`, `characterV1.ts`).
- Isolated offline AnimStudio authoring outside git (`D:\AnimationEngineProject\out\animstudio-lab`); only exported `.glb` animations and TypeScript metadata cross into the repository.
- Existing Phase 15–19 scenes, validators, PixelFX weapon modules (`DuelPixelCleaver`, `DuelPixelSickle`), and `COMBAT_MOTION_REGISTRY` (Phase 19) remain intact and passing.

Key architectural solutions introduced in Phase 20:
1. **Dual-Track `Root + Hips` Travel Scaling**: Quaternius `UAL2_Standard_RM` clips split root displacement across both `Root` and `Hips.pos`; `shapeRootTravel` scales both tracks cleanly.
2. **Windowed Floor Contact Locking (`plantFeetWindowed`)**: Keeps feet grounded during stance/braking/pivots while unlocking airborne frames `[140, 165]` during Fighter A's ballistic jump cleave so IK neither flattens nor fights the aerial arc, followed by `clampFloorToZero` after final smoothing.
3. **Post-Turn Elbow Pole Flip & Geodesic Chord Bridging**: Across Fighter A's 180° side-switch (`f >= 120`), horizontal `(x, z)` elbow IK `bendHint` signs invert (`flip = -1`), and exact contact pinning plus geodesic quaternion relaxing (`> 48 deg/f` spikes, `> 75 deg/f` flips bridged) reduced all 22 clip transitions to `<= 52.00 deg/f` while preserving `<= 0.0215 m` blade contacts.

---

## 2. Combat Motion Library V2 (`public/assets/voxel-models/combat-v2/*.glb`)

Six new retargeted / authored V2 clips (`COMBAT_MOTION_REGISTRY_V2` in [combatMotionRegistry.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/combatMotionRegistry.ts)) expand the Phase 19 vocabulary with braking dashes, diagonal cleaves, riposte chains, pass-step ducks, 180° footwork turns, and aerial jump cleaves:

| Clip ID | Frames (Sec) | Source & License | Root Disp `[x, y, z]` (m) | Max Hips Y (m) | Head Drop | Yaw Span | Min Sole (m) | Foot Slide (m) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `combat_dash_brake_pivot` | `36f` (`1.20s`) | Quaternius UAL2 (`Sword_Dash` + `Slide_Start`/`Exit`) + UAL1 (`CC0-1.0`) | `[0.069, -0.041, 2.693]` | `0.533` | `0.703` | `56.7°` | `0.0000` | `0.0448` |
| `sword_diagonal_cleave` | `30f` (`1.00s`) | KayKit 1.1 `Melee_1H_Attack_Slice_Diagonal` (`CC0-1.0`) | `[0, 0, 0.460]` | `0.642` | `0.180` | `63.8°` | `0.0012` | `0.0132` |
| `parry_rip_counter` | `32f` (`1.07s`) | KayKit 1.1 `Melee_Block_Hit -> Melee_Block_Attack` (`CC0-1.0`) | `[0, 0, 0.379]` | `0.624` | `0.232` | `0.0°` | `0.0014` | `0.0316` |
| `dodge_duck_pass_step` | `42f` (`1.40s`) | Original Key-Pose Choreography (`Internal/Project-Original`) | `[0.120, -0.060, 2.860]` | `0.530` | `0.542` | `352.1°` | `0.0000` | `0.0239` |
| `combat_pivot_turn_180` | `39f` (`1.30s`) | Original Key-Pose Choreography (`Internal/Project-Original`) | `[-0.040, -0.080, 0.120]` | `0.530` | `0.088` | `179.1°` | `0.0000` | `0.0050` |
| `aerial_jump_cleave` | `54f` (`1.80s`) | Quaternius UAL2 `NinjaJump_Start/Land` + KayKit `Jump_Chop` (`CC0-1.0`) | `[-0.003, 0.009, 2.103]` | `2.118` | `0.358` | `44.4°` | `0.0002` | `0.0006` |

---

## 3. Shared 10-Second Choreography Timeline & Contact Telemetry

Source telemetry: `PHASE20_STORYBOARD_ACTS` and `PHASE20_INTERACTION_EVENTS` in [phase20Choreography.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/phase20Choreography.ts).

### 6-Act Structure (`0` to `299` frames, `0.00s`–`10.00s`)

| Act | Frames | Time | Narrative Beat |
| --- | --- | --- | --- |
| `ACT1` | `0–36` | `0.00–1.20s` | Fighter A fast engagement dash & coiled brake pivot; Fighter B lateral sidestep evade |
| `ACT2` | `36–84` | `1.20–2.80s` | Three-beat continuous exchange: high diagonal parry (`C1`), riposte vs low parry (`C2`), follow-through |
| `ACT3` | `84–126` | `2.80–4.20s` | Fighter B deep duck (`E2`) & flank pass; Fighter A lifted 180° footwork turn (`f=126`: `xA=0.688 > xB=-1.435`) |
| `ACT4` | `126–189` | `4.20–6.30s` | Controlled aerial jump attack (`maxHipsY_A=2.107m`), mid-air cleave vs high parry (`C3`), `0.401m` landing dip |
| `ACT5` | `189–252` | `6.30–8.40s` | Rapid upper/lower counter combination (`C4` rising slash vs parry, `C5` cross clash + recoil) |
| `ACT6` | `252–299` | `8.40–10.00s` | Heavy lunge decisive final clash (`C6`) + controlled recoil into distinct asymmetric guards |

### Interaction & Contact Measurements (`PHASE20_INTERACTION_EVENTS`)

| Event | Frame | Type | Roles (`Atk -> Def`) | `bladeDist` (m) | `chestSep` (m) | `aBladeToBHead` (m) | `contactPoint` `[x, y, z]` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `E1` | `30` | `sidestep_evade` | `A -> B` | `2.5075` | `2.9460` | `2.1692` | `[-0.370, 1.100, 0.200]` |
| `C1` | `45` | `parry` | `A -> B` (`high_diagonal`) | `0.0175` | `1.7319` | `0.4762` | `[1.248, 1.280, 0.357]` |
| `C2` | `63` | `parry` | `B -> A` (`mid_riposte`) | `0.0191` | `2.0021` | `0.4731` | `[1.171, 0.880, 0.322]` |
| `E2` | `86` | `duck_evade` | `A -> B` (`overhead_horizontal`) | `1.0718` | `1.4406` | `0.8115` | `[1.364, 1.540, 0.705]` |
| `C3` | `156` | `aerial_parry` | `A -> B` (`aerial_downward_cleave`) | `0.0173` | `1.7946` | `0.2218` | `[-0.822, 1.480, 0.410]` |
| `C4` | `188` | `parry` | `A -> B` (`rising_upward_cleave`) | `0.0060` | `1.2874` | `0.2028` | `[-0.909, 1.240, 0.439]` |
| `C5` | `212` | `clash` | `B -> A` (`reverse_cross_slash`) | `0.0094` | `1.0752` | `0.6744` | `[-1.004, 1.120, 0.329]` |
| `C6` | `258` | `final_clash` | `both -> both` (`heavy_lunge_cross`) | `0.0215` | `1.5120` | `0.2782` | `[-1.083, 1.180, 0.425]` |

---

## 4. Transition Blending & Seam Continuity (`PHASE20_TRANSITIONS_V2`)

All `22/22` clip stitch seams across Fighter A (11 seams) and Fighter B (11 seams) pass well below the `65.00 deg/f` validator ceiling, with a global worst-case jump of `52.00 deg/f` (`sword_upward_slash -> sword_reverse_slash` at `f=199`):

### Fighter A (`11` Seams)

| Seam (`from -> to`) | Seam Frame | Blend (f / s) | Max Quat Jump (`°/f`) | Root Vel Delta (`m/s`) | Foot H Delta (`m`) | Tip Step (`m`) |
| --- | --- | --- | --- | --- | --- | --- |
| `combat_dash_brake_pivot -> sword_diagonal_cleave` | `33` | `5` (`0.167s`) | `47.87` | `2.09` | `0.0975` | `0.678` |
| `sword_diagonal_cleave -> defense_low_parry` | `55` | `5` (`0.167s`) | `31.24` | `1.74` | `0.0664` | `0.378` |
| `defense_low_parry -> sword_horizontal_slash` | `72` | `5` (`0.167s`) | `41.09` | `1.65` | `0.1801` | `1.273` |
| `sword_horizontal_slash -> combat_pivot_turn_180` | `99` | `5` (`0.167s`) | `20.45` | `0.47` | `0.0772` | `0.463` |
| `combat_pivot_turn_180 -> aerial_jump_cleave` | `127` | `6` (`0.200s`) | `31.80` | `1.22` | `0.1611` | `0.850` |
| `aerial_jump_cleave -> sword_upward_slash` | `177` | `7` (`0.233s`) | `48.03` | `1.88` | `0.0593` | `1.056` |
| `sword_upward_slash -> sword_reverse_slash` | `199` | `7` (`0.233s`) | `52.00` | `1.15` | `0.0415` | `1.434` |
| `sword_reverse_slash -> hit_recoil_recovery` | `221` | `7` (`0.233s`) | `39.48` | `0.81` | `0.0342` | `0.729` |
| `hit_recoil_recovery -> sword_forward_thrust` | `237` | `6` (`0.200s`) | `45.81` | `1.96` | `0.1174` | `0.552` |
| `sword_forward_thrust -> hit_recoil_recovery_end` | `263` | `6` (`0.200s`) | `36.38` | `0.84` | `0.0362` | `0.630` |
| `hit_recoil_recovery_end -> end_guard_a` | `279` | `5` (`0.167s`) | `14.23` | `0.35` | `0.0352` | `0.538` |

### Fighter B (`11` Seams)

| Seam (`from -> to`) | Seam Frame | Blend (f / s) | Max Quat Jump (`°/f`) | Root Vel Delta (`m/s`) | Foot H Delta (`m`) | Tip Step (`m`) |
| --- | --- | --- | --- | --- | --- | --- |
| `combat_idle_open -> combat_side_step` | `11` | `5` (`0.167s`) | `30.74` | `0.86` | `0.1394` | `0.555` |
| `combat_side_step -> defense_high_parry` | `32` | `5` (`0.167s`) | `37.49` | `0.58` | `0.0369` | `0.987` |
| `defense_high_parry -> parry_rip_counter` | `52` | `5` (`0.167s`) | `26.60` | `0.40` | `0.0238` | `0.349` |
| `parry_rip_counter -> dodge_duck_pass_step` | `74` | `5` (`0.167s`) | `25.45` | `1.17` | `0.1291` | `0.222` |
| `dodge_duck_pass_step -> defense_high_parry_air` | `116` | `5` (`0.167s`) | `13.50` | `0.82` | `0.0375` | `0.433` |
| `defense_high_parry_air -> defense_high_parry_c4` | `166` | `6` (`0.200s`) | `37.52` | `0.59` | `0.0077` | `0.751` |
| `defense_high_parry_c4 -> sword_two_hit_combo` | `188` | `8` (`0.267s`) | `42.86` | `0.92` | `0.0251` | `1.729` |
| `sword_two_hit_combo -> hit_recoil_recovery` | `215` | `8` (`0.267s`) | `45.41` | `0.78` | `0.0322` | `1.549` |
| `hit_recoil_recovery -> sword_diagonal_cleave` | `232` | `6` (`0.200s`) | `17.67` | `0.22` | `0.0791` | `0.415` |
| `sword_diagonal_cleave -> hit_recoil_recovery_end` | `259` | `6` (`0.200s`) | `23.51` | `0.89` | `0.0537` | `0.656` |
| `hit_recoil_recovery_end -> end_guard_b` | `277` | `5` (`0.167s`) | `13.55` | `0.32` | `0.0319` | `0.481` |

---

## 5. Foot-Plant IK & Windowed Aerial Control Telemetry

- **Ground Floor Integrity**: `minSoleY = -0.0000 m` for both Fighter A and Fighter B across all 300 frames (zero underground foot clipping).
- **Foot Slide (`footReport`)**: `fighterA.footSlideM = 0.0222 m`, `fighterB.footSlideM = 0.0361 m`.
- **180° Side Switch & Footwork**: Initial `xA = -2.665 m < xB = 2.665 m` at `f=0`, inverted cleanly by `f=126` (`xA = 0.688 m > xB = -1.435 m`), with explicit step clearance `Turn Lift Foot A = 0.3587 m`.
- **Aerial Flight & Landing Compression (`flightFrameWindow = [140, 165]`)**: `Aerial Max Hips Y_A = 2.107 m` (`f=148`), mid-air strike at `f=156`, followed by `Landing Dip = 0.401 m` (`landingSquatDepthM = 0.355 m`) before rising straight into Act 5 (`C4`).

---

## 6. Rendered Video Deliverables (`out/phase20-advanced-combat/`)

All renders executed sequentially with `--concurrency=1 --gl=angle --is-production=false` and verified with `ffprobe.exe`:

| Composition ID | Output MP4 | Resolution | FPS | Frames | Duration | Bitrate | Byte Size | Render Time |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `MinecraftAdvancedDualCombatV3Fixed720p` | `phase20-fixed-720p.mp4` | `1280x720` | `30/1` | `300` | `10.00s` | `1,397,824` | `1,752,257` | `66.29s` |
| `MinecraftAdvancedDualCombatV3Cinematic720p` | `phase20-cinematic-720p.mp4` | `1280x720` | `30/1` | `300` | `10.00s` | `3,660,376` | `4,580,480` | `46.51s` |
| `MinecraftAdvancedDualCombatV3HalfSpeed720p` | `phase20-halfspeed-720p.mp4` | `1280x720` | `30/1` | `600` | `20.00s` | `1,268,430` | `3,179,654` | `73.07s` |
| `Phase20VsPhase19AB720p` | `phase20-vs-phase19-ab-720p.mp4` | `1280x720` | `30/1` | `180` | `6.00s` | `2,741,021` | `2,059,299` | `36.04s` |
| `MinecraftAdvancedDualCombatV3Fixed1080p` | `phase20-fixed-1080p.mp4` | `1920x1080` | `30/1` | `300` | `10.00s` | `2,258,302` | `2,827,863` | `53.47s` |
| `MinecraftAdvancedDualCombatV3` | `phase20-cinematic-motion-only-1080p.mp4` | `1920x1080` | `30/1` | `300` | `10.00s` | `5,928,333` | `7,415,370` | `54.65s` |
| `MinecraftAdvancedDualCombatV3PixelFx1080p` | `phase20-cinematic-pixelfx-1080p.mp4` | `1920x1080` | `30/1` | `300` | `10.00s` | `7,061,752` | `8,832,072` | `58.02s` |

---

## 7. Visual QA Review — Stage A (720p) & Stage B (1080p + Restrained PixelFX)

- **Stage A (18 extracted 720p PNGs)**: Inspected `fix-f{024,045,063,086,112,148,156,174,188,212,258,294}.png`, `cin-f{045,086,156,258}.png`, and `ab-f{050,120}.png`. Confirmed fast braking dash (`f=24`), tight X-parry (`f=45`), riposte/low-parry (`f=63`), deep duck evade (`f=86`), lifted 180° footwork switch (`f=112`), high airborne peak (`f=148`), downward aerial cleave vs high guard (`f=156`), landing compression squat (`f=174`), upward counter (`f=188`), rapid clash (`f=212`), decisive final clash (`f=258`), and distinct asymmetric recoil recovery stances (`f=294`).
- **Stage B Motion-Only 1080p (6 extracted PNGs)**: `hd-mo-f{045,086,156,174,258,294}.png` rendered crisply with clean shadows, sharp placeholder blades, unobstructed silhouettes, and continuous camera tracking on the `+Z` 180°-rule-safe side.
- **Stage B Restrained PixelFX 1080p (`hd-fx-f{045,156,212,258}.png`)**: Initial 1080p visual inspection caught that `duel-blade-parry` and `duel-hit-spark` sprites (`PixelFxSprite`) floated ~0.35–0.45 m above the weapon collision point because their manifest pivots sit near the bottom edge (`oy=96` of `112px`, `oy=64` of `80px`). Applying the exact pivot compensation (`y - 0.446 * parryH` and `y - 0.35 * sparkH` inside [Phase20AdvancedCombat.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/Phase20AdvancedCombat.tsx#L410-L438)) and re-rendering `MinecraftAdvancedDualCombatV3PixelFx1080p` (`58.02s`) centered every parry flare and hit spark directly on the crossed `DuelPixelCleaver` / `DuelPixelSickle` blades without washing out character faces or limbs.

---

## 8. Phase 20 vs Phase 19 Baseline Comparison

`Phase20VsPhase19AB720p` (`phase20-vs-phase19-ab-720p.mp4`, `180` frames @ `30 FPS`, split-screen comparison):
- **Phase 19 Left Panel (`Phase19CombatLibraryDemo`)**: Upright ground-plane 2-parry exchange with no side switching or aerial elevation change (`minChestSep=1.1986 m`, 180 frames).
- **Phase 20 Right Panel (`MinecraftAdvancedDualCombatV3`)**: Demonstrates continuous multi-beat offensive/defensive flow, deep ducking under horizontal blade sweep (`ab-f050` showing `f=87` duck clearance), full 180° footwork flank switch, and aerial leap cleave (`ab-f120` showing `f=156` mid-air slash vs braced guard).

---

## 9. Verification Suite Results

All 9 sequential checks ran after the final edit and exited with code `0`:

1. `npm run check` (`tsc --noEmit`): **PASS**
2. `npm run check:production`: **PASS** (CFR timing, clip backgrounds, delivery preview clocks, narration/subtitles)
3. `npm run check:assets`: **PASS** (all registered `public/` paths & voxel media metadata valid)
4. `npm run check:threejs-motion`: **PASS** (`900`-frame FK/contact check: max ankle error `5.43e-16 m`, min sole `0.0130 m`, max root/frame `0.0247 m`)
5. `node scripts/validate-tengen-duel.mjs`: **PASS** (`maxBladeContactDist=0.0397 m`, `minTorsoSeparation=1.1542 m`, all 15 events passed)
6. `node scripts/validate-tengen-duel-v2.mjs`: **PASS** (`maxBladeContactDist=0.0004 m`, `minTorsoSeparation=1.2155 m`, hitStop `8f`)
7. `node scripts/validate-phase18-dual-motion.mjs`: **PASS** (`bladeDist <= 0.0266 m`, `minTorsoSeparation=0.9677 m`, `minSoleY=-0.0004 m`)
8. `node scripts/validate-phase19-library.mjs`: **PASS** (12 clips, 6 transitions, 180f demo `maxJump A=57.7 deg/f`, `B=46.4 deg/f`)
9. `node scripts/validate-phase20-advanced-combat.mjs`: **PASS** (6 V2 clips, `22/22` seams `maxSeamQuatJump=52.00 deg/f`, all 6 contacts `0.0060..0.0215 m`, duck evade `1.0767 m`, `minChestSep=0.9372 m`, `minSole=-0.0000 m`)

---

## 10. AGPL Isolation & License Boundary

- Offline authoring script `build_phase20_advanced_combat.mjs` and all AnimStudio AGPL source files remain strictly inside `D:\AnimationEngineProject\out\animstudio-lab` outside the git repository.
- Git hygiene verification (`git ls-files`) confirmed zero AnimStudio/AGPL source files are tracked; only exported binary animations (`combat-v2/*.glb`, `duel-fighter-{a,b}-phase20-v3.glb`) and TypeScript metadata cross the boundary.

---

## 11. Honest Limiting Factors

1. **Residual Foot Slide**: Windowed floor-plant IK keeps feet flush at `0.0000 m` minimum sole height, but fast directional turns leave slight residual horizontal foot slide across active stance intervals (`fighterA = 0.0222 m`, `fighterB = 0.0361 m`).
2. **Braking Deceleration Step (`maxRootStep`)**: Fighter A's explosive dash into the coils of `combat_dash_brake_pivot` reaches a peak root translation step of `0.3371 m/f` (`fighterB = 0.2077 m/f`), visible at high linear velocity right before the Act 1 brake.
3. **Close-Quarters `C5` Torso Proximity (`minChestSep = 0.9372 m`)**: At the Act 5 cross-clash (`f=212`, `C5` `chestSep = 1.0752 m`, global sequence minimum `0.9372 m` right adjacent to `C5`), Fighter B steps very tightly inside Fighter A's guard, causing minor partial torso occlusion from the fixed diagnostic angle while keeping both heads and crossed blades readable from the elevated Shot 5 camera.
4. **Geodesic Seam Upper Bound**: The sharpest transition in the 10-second continuous timeline (`sword_upward_slash -> sword_reverse_slash` at `f=199`) measures `52.00 deg/f`—cleanly beneath the `65.00 deg/f` limit and blur-free at `30 FPS`, though noticeably brisker than slower stance shifts (`13.5–37.5 deg/f`).
