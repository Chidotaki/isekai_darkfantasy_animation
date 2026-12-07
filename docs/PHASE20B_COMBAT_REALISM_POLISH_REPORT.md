# Phase 20B — Combat Motion Realism & Contact Polish Report

**Branch:** `feat/phase20b-combat-realism-polish` (branched from `feat/phase20-advanced-cinematic-combat` @ `ee34798`)  
**Workspace:** `D:\AnimationEngineProject\out\threejs-voxel-poc`  
**Timeline Contract:** `300` frames (`10.00 s` @ `30 FPS`), rigid 20-bone Rig V2 skeleton, motion-only presentation (zero PixelFX, zero camera shake/motion blur in clean fixed & cinematic renders).

---

## 1. Executive Summary & Preserved Pipeline

Phase 20B refines the physical plausibility, 8x-subframe weapon-to-weapon contact timing, spatial causality, grounded foot contact seating, knee flexion bounds, aerial ballistics, and Before/After credibility of Phase 20A's 10-second two-fighter duel **without** restarting choreography from scratch, adding unrelated techniques, or masking motion issues with camera shake or visual effects.

Preserved contracts:
- 20-bone Rig V2 humanoid skeleton with rigid cuboid mesh geometry and locked Tengen/Gyutaro-inspired skins.
- Isolated AGPL-3.0 authoring workspace in `D:\AnimationEngineProject\out\animstudio-lab` (outside git); only independently exported `.glb` clips and TypeScript metadata cross into the application repository (`git ls-files` AGPL check: `0` matches).
- All Phase 15–20A assets, `COMBAT_MOTION_REGISTRY`, `COMBAT_MOTION_REGISTRY_V2`, compositions, and validators preserved intact.

---

## 2. Phase 20A Forensic Audit (Baseline Defect Evidence)

Auditing Phase 20A (`duel-fighter-a-phase20-v3.glb`, `duel-fighter-b-phase20-v3.glb`) at 8x subframe resolution (`2,400` sub-samples) and inspecting 9 extracted keyframes (`out/phase20b-combat-polish/frames/before-f{008,030,134,155,158,172,209,254,294}.png`) confirmed the following concrete defects:

1. **Hyper-flexed / collapsed knees**: Peak knee flexion reached `A = 168.9°` and `B = 164.8°`, visually folding shins into thighs during deep bends.
2. **Floating grounded stances**: Fighter A's hips and feet floated noticeably during pre-jump takeoff preparation (`f=134`, `0.407m` float), landing squat recovery (`f=172`, `0.308–0.431m` float), and end guard (`f=294`, `0.075m` float); peak grounded sole float reached `A = 0.592m`, `B = 0.247m`.
3. **Midair horizontal velocity artifacts & root acceleration pops**: Fighter A's horizontal velocity shifted unnaturally mid-flight (`-0.71 -> -1.48 -> +0.40 m/s`, pre-contact horizontal `Vx` spread `0.533 m/s`), alongside sharp root horizontal acceleration spikes (`A = 112.3 m/s²`, `B = 45.0 m/s²`).
4. **Weapon-to-body clipping at close exchanges**: Across `2,400` subframes, `38` subframes exhibited negative weapon-to-Head/Torso clearance (worst `-0.197m`), including blade penetrations at `C3` (`f=155..158`, `-0.146m`), `C4` (`-0.172m`), `C5` (`f=209`, `-0.197m`), and `C6` (`f=254`, `-0.147m`), plus close body proximity (`minChestSep = 0.937m`).

---

## 3. Revised Clip Library (`COMBAT_MOTION_REGISTRY_V2B`)

Four targeted V2B revision clips were authored in isolated AnimStudio (`D:\AnimationEngineProject\out\animstudio-lab\build_phase20b_combat_polish.mjs`), exported to `public/assets/voxel-models/combat-v2b/*.glb`, and appended to `src/threejs/animation/combatMotionRegistry.ts` as `COMBAT_MOTION_REGISTRY_V2B` / `getCombatMotionV2B`:

| Clip ID | Duration (Frames) | Min Sole (m) | Max Knee (°) | Foot Slide (m) | Max Seams / Jump (°) | Authored Revision Summary |
|---|---:|---:|---:|---:|---:|---|
| `combat_dash_brake_pivot_v2b` | `1.20s` (`36f`) | `0.0020` | `126.0` | `0.0539` | `58.25` | `collapseRootIntoHips` + smoothed XZ braking, clamped knees, seated support sole |
| `dodge_duck_pass_step_v2b` | `1.40s` (`42f`) | `0.0020` | `132.1` | `0.1803` | `50.91` | Clamped duck knee flexion (`<= 132.1°`), lifted flanking steps, seated pivot sole |
| `combat_pivot_turn_180_v2b` | `1.30s` (`39f`) | `0.0020` | `125.4` | `0.0320` | `13.57` | Seated support pivot sole with alternating `0.2202m` lifted R/L turnaround steps |
| `aerial_jump_cleave_v2b` | `1.80s` (`54f`) | `0.0020` | `133.0` | `0.0337` | `62.49` | Unlocked airborne feet, parabolic apex (`1.961m` clip / `1.978m` duel), constant pre-contact Vx, seated landing squat (`0.407m`) |

---

## 4. Corrected 300-Frame Dual Choreography & Subframe Contact Audit

Exported assets:
- `public/assets/voxel-models/duel-fighter-a-phase20b-v4.glb` (`startPos = [-2.61457, 0, 0]`, `startYaw = 1.570796`, `bladeLengthM = 1.12`)
- `public/assets/voxel-models/duel-fighter-b-phase20b-v4.glb` (`startPos = [2.61457, 0, 0]`, `startYaw = -1.570796`, `bladeLengthM = 0.90`)
- Generated TypeScript telemetry: `src/threejs/animation/phase20bChoreography.ts` (`PHASE20B_STORYBOARD_ACTS`, `PHASE20B_FOOTWORK_METRICS`, `PHASE20B_CONTACT_AUDIT`, `PHASE20B_TRANSITIONS`, `PHASE20B_TELEMETRY`)

### Per-Event 8x-Subframe Contact & Evasion Verification (`8/8 PASS`)

| ID | Label | Type | Intended `f` | Swept Closest `f` | Swept Blade Dist (m) | Discrete Dist (m) | Hit Params `(tA, tB)` | Min Body Clr (m) | Chest Sep (m) | Recoil Frame | Stance `(A / B)` | Pass |
|---|---|---|---:|---:|---:|---:|---|---:|---:|---:|---|---|
| `E1` | Act 1: Sidestep Under Dash Strike | `sidestep_evade` | `30` | `33.88` | `1.1082` | `2.1224` | `(0.00, 1.00)` | `+0.9495` | `2.6044` | `none` | `single_planted` / `both_planted` | `true` |
| `C1` | Act 2 Beat 1: High Diagonal vs Parry | `parry` | `45` | `44.38` | `0.0013` | `0.0150` | `(0.44, 0.46)` | `+0.1252` | `1.8384` | `46` | `single_planted` / `both_planted` | `true` |
| `C2` | Act 2 Beat 2: Riposte vs Low Parry | `parry` | `63` | `63.00` | `0.0142` | `0.0142` | `(0.37, 0.56)` | `+0.2779` | `2.1345` | `64` | `single_planted` / `single_planted` | `true` |
| `E2` | Act 3: B Ducks Under Overhead Sweep | `duck_evade` | `86` | `91.00` | `0.4410` | `1.0919` | `(1.00, 0.00)` | `+0.1744` | `1.6284` | `none` | `single_planted` / `single_planted` | `true` |
| `C3` | Act 4: Aerial Cleave vs Braced High Guard | `aerial_parry` | `156` | `156.25` | `0.0006` | `0.0135` | `(0.82, 0.71)` | `+0.1212` | `2.1240` | `157` | `airborne` / `both_planted` | `true` |
| `C4` | Act 5 Beat 1: Rising Slash vs Parry | `parry` | `188` | `188.00` | `0.0111` | `0.0111` | `(0.74, 0.45)` | `+0.1281` | `1.4895` | `189` | `single_planted` / `both_planted` | `true` |
| `C5` | Act 5 Beat 2: Cross Clash + Recoil | `clash` | `212` | `212.00` | `0.0160` | `0.0160` | `(0.51, 0.47)` | `+0.1110` | `1.4400` | `213` | `both_planted` / `both_planted` | `true` |
| `C6` | Act 6: Decisive Final Clash | `final_clash` | `258` | `257.75` | `0.0001` | `0.0207` | `(0.62, 0.61)` | `+0.1738` | `1.8536` | `259` | `single_planted` / `both_planted` | `true` |

Note: Validator reports `C5 swept=0.0159m@f=212.00`; serialized table rounds `sweptBladeDistM` to `0.016` (`4`-decimal rounding). All 6 contacts hit mid-steel (`tA, tB in [0.37..0.82]`), all 6 recoil/reaction windows start strictly post-contact (`intendedFrame + 1`), and global weapon-to-body penetration across all `2,400` subframes is `0` (`minGlobalBodyClearanceA = 0.1227m`, `minGlobalBodyClearanceB = 0.1564m`).

---

## 5. Footwork, Knee Flexion, Root Kinematics & Transition Continuity

From `PHASE20B_FOOTWORK_METRICS`, `PHASE20B_ACTORS`, and `PHASE20B_TRANSITIONS`:
- **Grounded Sole Contact**: `minSoleA = 0.0010m`, `minSoleB = 0.0010m` (`0` floor sink); `maxGroundedSoleA = 0.0340m`, `maxGroundedSoleB = 0.0340m`.
- **Knee Flexion Range**: `Fighter A = [8.2°, 132.4°]`, `Fighter B = [15.7°, 132.8°]`.
- **Root Horizontal Acceleration & Step**: `maxRootAccelXZA = 39.91 m/s²`, `maxRootAccelXZB = 41.82 m/s²`; `maxRootStepA = 0.2872 m/f`, `maxRootStepB = 0.1966 m/f`.
- **3D Root Acceleration (including takeoff jump impulse)**: `maxRootAccelA = 133.52 m/s²`, `maxRootAccelB = 81.94 m/s²`.
- **Foot Slide Bounds**: `footReportSlideA = 0.0665m`, `footReportSlideB = 0.0211m`; per-frame grounded step delta peak `maxGroundedSlideA = 0.3210 m/f`, `maxGroundedSlideB = 0.3016 m/f`.
- **Turn & Side Switch**: `turnLiftFootA = 0.2202m`; side switch crosses cleanly from `f=0 (xA = -2.715m, xB = 2.715m)` to `f=126 (xA = 0.838m, xB = -1.288m)`.
- **Aerial Ballistics (`flightFrameWindow = [138, 166]`)**: `aerialMaxHipsY = 1.978m`, `aerialPreContactVxSpread = 0.000 m/s`, `landingSquatDepth = 0.407m`.
- **Min Chest Separation**: `1.2857m` (`>= 1.00m`).
- **22/22 Transition Seams (`11 A + 11 B`)**: Maximum quaternion jump across all 22 blended seams is `55.51 deg/f` (Fighter B `dodge_duck_pass_step_v2b -> defense_high_parry_air` @ `f=116`), well within the `<= 60.00 deg/f` budget.

---

## 6. Before (Phase 20A) vs After (Phase 20B) Comparison

| Metric | Before (Phase 20A) | After (Phase 20B) | Change |
|---|---:|---:|---|
| Global Subframe Body Penetrations (`2,400` subsamples) | `38` (worst `-0.197m`) | `0` (`+0.111m` min clearance) | Eliminated |
| Max Grounded Sole Float | `A = 0.592m`, `B = 0.247m` | `A = 0.034m`, `B = 0.034m` | `-94.3%` A / `-86.2%` B |
| Max Knee Flexion Angle | `A = 168.9°`, `B = 164.8°` | `A = 132.4°`, `B = 132.8°` | `-36.5°` A / `-32.0°` B |
| Max Root Horizontal (XZ) Acceleration | `A = 112.3 m/s²`, `B = 45.0 m/s²` | `A = 39.9 m/s²`, `B = 41.8 m/s²` | `-64.5%` A / `-7.1%` B |
| Aerial Pre-Contact Horizontal Velocity Spread | `0.533 m/s` | `0.000 m/s` | Constant ballistic flight |
| Min Chest Separation | `0.937 m` | `1.286 m` | `+0.349 m` breathing room |

---

## 7. Delivered Remotion Compositions, Renders & `ffprobe` Verification

All 5 compositions in `src/threejs/Phase20BCombatPolish.tsx` and registered in `src/threejs/index.tsx` rendered sequentially (`--concurrency=1 --gl=angle --is-production=false`) with `ffprobe.exe` verification:

| Composition ID | Output MP4 | Resolution & Frames | FPS / Duration | Size (bytes) | Bitrate (bps) | Render Time |
|---|---|---|---:|---:|---:|---:|
| `MinecraftCombatPolish20BDebug720p` | `out/phase20b-combat-polish/phase20b-debug-720p.mp4` | `1280x720`, `300f` | `30/1`, `10.00s` | `2,929,213` | `2,339,388` | `50.44s` |
| `MinecraftCombatPolish20BHalfSpeed720p` | `out/phase20b-combat-polish/phase20b-halfspeed-720p.mp4` | `1280x720`, `600f` | `30/1`, `20.00s` | `4,327,579` | `1,727,592` | `68.67s` |
| `Phase20BVsPhase20AAB720p` | `out/phase20b-combat-polish/phase20b-vs-phase20a-ab-720p.mp4` | `1280x720`, `300f` | `30/1`, `10.00s` | `3,909,436` | `3,123,573` | `44.89s` |
| `MinecraftCombatPolish20BFixed1080p` | `out/phase20b-combat-polish/phase20b-fixed-1080p.mp4` | `1920x1080`, `300f` | `30/1`, `10.00s` | `3,847,812` | `3,074,344` | `52.84s` |
| `MinecraftCombatPolish20BCinematic1080p` | `out/phase20b-combat-polish/phase20b-cinematic-1080p.mp4` | `1920x1080`, `300f` | `30/1`, `10.00s` | `9,783,227` | `7,822,705` | `51.24s` |

---

## 8. Visual QA Inspection Findings

Keyframe PNGs were extracted and visually inspected across all four views (`out/phase20b-combat-polish/frames/`):
- **Debug (`debug-f{045,156,172,212,258}.png`)**: Head/Torso safety capsules remain clear of opponent sword shafts at `C1`, `C3`, `C5`, `C6`; foot-plant floor indicators align with grounded soles at `f=172` and `f=258`; green aerial parabolic arc tracks cleanly through `C3`.
- **Before/After A/B (`ab-f{030,134,156,172,210,255,294}.png`)**: Confirms elimination of `f=134` takeoff float, `f=172` landing float, `f=156/210/255` head/torso blade clipping, and `f=294` end-guard float.
- **Fixed & Cinematic 1080p (`hd-fix-f{045,156,172,212,258,294}.png`, `hd-cin-f{045,086,156,212,258}.png`)**: Clean motion-only lighting, grounded floor shadows, crisp mid-blade steel clashes (`C1, C3, C5, C6`), clear low-duck clearance (`E2 @ f=86`), zero debug proxies, zero PixelFX, and zero shake/blur.

---

## 9. Regression & Hygiene Suite Results (All Sequential Runs Passed)

All 10 project checks passed after final edits with exit code `0`:
1. `npm run check` (`tsc --noEmit`) — **PASS**
2. `npm run check:production` — **PASS**
3. `npm run check:assets` — **PASS**
4. `npm run check:threejs-motion` (`900`-frame check, max ankle error `5.43e-16 m`) — **PASS**
5. `node scripts/validate-tengen-duel.mjs` — **PASS**
6. `node scripts/validate-tengen-duel-v2.mjs` — **PASS**
7. `node scripts/validate-phase18-dual-motion.mjs` — **PASS**
8. `node scripts/validate-phase19-library.mjs` — **PASS**
9. `node scripts/validate-phase20-advanced-combat.mjs` — **PASS**
10. `node scripts/validate-phase20b-combat-polish.mjs` — **PASS**

AGPL tracking audit: `git ls-files | Select-String -Pattern "animstudio-lab|\.agpl|src/core/retarget|mcp/server"` returned `0` tracked matches.

---

## 10. Honest Remaining Limitations

1. **3D Vertical Impulse Spike on Takeoff (`maxRootAccelA = 133.52 m/s²`)**: While horizontal XZ root acceleration is bounded to `A = 39.91 m/s²`, `B = 41.82 m/s²`, the jump launch impulse on vertical `Y` produces a brief vertical takeoff acceleration peak.
2. **High-Velocity Step-Slide Windows**: Static-window foot sliding is tight (`footReportSlideA = 0.0665m`, `footReportSlideB = 0.0211m`), though single-frame stance step deltas during fast pivots still reach `maxGroundedSlideA = 0.3210 m/f`, `maxGroundedSlideB = 0.3016 m/f`.
3. **Opening Evasion Spacing (`E1 @ f=30`, `chestSep = 2.6044m`)**: Fighter B's opening sidestep clears Fighter A's dash-brake cleave cleanly (`swept = 1.1082m`, `clr = +0.9495m`), leaving a wide lateral margin rather than a razor-thin dodge.
4. **Split-Screen Crop at `ab-f294` in A/B Preview**: In the narrow side-by-side 640px pane at `f=294`, the recoiled left character approaches the left viewport edge while remaining cleanly visible in `hd-fix-f294.png`.
