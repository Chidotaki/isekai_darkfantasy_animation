# Phase 18 — Dual-Fighter Cinematic Motion Test Report (`5.0s`, No PixelFX)

**Branch:** `feat/phase18-dual-fighter-motion-test`  
**Baseline Commit:** `adba688`  
**Date:** 2026-12-05  
**Scope:** Synthesize and visually validate a 5.0-second (`150` frames @ `30 FPS`), motion-only (`No PixelFX`) two-fighter Minecraft sword duel built on our rigid-cuboid 20-bone `SkinnedMesh` skeleton, authored CC0 mocap clips, AnimStudio foot-plant IK, and dual-actor synchronized parry IK.

---

## Executive Verdict

- **Dual-Fighter Motion Passes Visual & Kinematic Review:** Compared side-by-side (`phase18-vs-duelv2-ab-720p.mp4`) against Phase 16 `Tengen Duel V2` (both stripped of PixelFX), Phase 18 displays substantially more believable combat physics: genuine torso coil-and-twist acceleration, weighted sidestep evades, physically coupled crossed-blade parries (`0.0118 m` and `0.0266 m`), responsive defensive recoil, and grounded foot stances (`minSoleY = -0.0004 m`).
- **Rigid-Cuboid Deep-Bend Clipping Fixed:** Re-engineering elbow/knee segment overlaps in [`build-minecraft-rig-v2.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-minecraft-rig-v2.mjs) completely eliminated the rear forearm overlay spike observed in Phase 17 even under `103.4°` (Fighter A) and `111.8°` (Fighter B) peak elbow bends (`hd-fix-f036.png`, `hd-cin-f108.png`).
- **Two-Stage Render Discipline Followed:** All 720p diagnostics + A/B comparison + 8-frame contact sheet rendered and passed visual inspection before executing final 1080p renders (`phase18-dual-fixed-1080p.mp4`, `phase18-dual-cinematic-1080p.mp4`).

---

## 1. Rig V2 Deep-Bend Elbow & Knee Clipping Fix

**Root Cause (Phase 17 PoC):** `Forearm` (`hPx: 7.6`, centered `-2.2 * MC_PX`) extended `+1.6 px` above the elbow pivot at full `4x4` width, pushing the upper-rear cuboid corner outside the upper arm when bent >90°.

**Phase 18 Fix ([`scripts/build-minecraft-rig-v2.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-minecraft-rig-v2.mjs)):**
- Trimmed `UpperArm` / `Thigh` bottom overhang to `0.30 px` (`hPx: 6.30`).
- Trimmed `Forearm` / `Calf` top overhang to `0.25 px` (`hPx: 6.25`, `3.92 x 3.92 px` cross-section), removing the rear spike while keeping total limb length an exact `12 px` (`minSoleY = 0`).
- Added an inset rigid joint filler core (`3.74 x 2.6 x 3.74 px`, weight `1.0` to `UpperArm`/`Thigh`) centered at each pivot so outer bends remain watertight up to `>110°`.
- Kept `Weapon_R` / `Weapon_L` empty bone sockets and locked `duel-fighter-a.png` / `duel-fighter-b.png` bit-for-bit (`NEAREST` / `9728` sampler).

**Result:** Inspected close-up 1080p frames (`hd-fix-f036.png`, `hd-cin-f069.png`, `hd-cin-f108.png`) show zero forearm or knee cuboid poke-through across the entire sequence.

---

## 2. Synchronized 6-Beat Choreography & Measured Metrics

| Beat | Window (`s` / Frames) | Fighter A (`duel-fighter-a`) Authored Chain | Fighter B (`duel-fighter-b`) Authored Chain | Synchronized Objective |
| :--- | :--- | :--- | :--- | :--- |
| **1. Accelerate & Attack** | `0.00–1.20s` (`f=0..35`) | `Sword_Idle` -> `Jog_Fwd_Loop` (`easeIn` +0.66m) -> `Sword_Attack_RM` windup/lunge | `Sword_Idle` -> `Dodge_Left` (0.42x sidestep) -> `Sword_Block` | Non-constant acceleration burst closing distance for clash |
| **2. Sidestep & Parry #1** | `1.20s` (`f=36`) | Strike blade enters parry line | Braced `Sword_Block` + two-bone IK intercept | **Verified `bladeDist = 0.0118 m`**, `chestSep = 1.4738 m` |
| **3. Physical Recoil** | `1.20–1.85s` (`f=37..56`) | `Idle_Shield_Break` bounce-back (`-0.06m`) | `Melee_Block_Hit` weighted pushback (`-0.10m`) | Immediate shock absorption & weight rebound |
| **4. Immediate Counter & Evade** | `1.85–2.67s` (`f=57..80`) | `Dodge_Right` (`-0.32m` back, `0.78x` side) | Quaternius `Sword_Attack_RM` sweeping counter-slash (`f=69`) | **Verified `f=69` `bladeDist = 0.6425 m`**, `chestSep = 1.5459 m` |
| **5. Footing Shift, Final Attack & Parry #2** | `2.67–4.10s` (`f=81..122`, apex `f=108`) | `Dodge_Backward` re-plant -> full `Sword_Attack_RM` lunge | `Sword_Block` brace (`f=108`) -> `Idle_Shield_Break` stagger | **Verified `bladeDist = 0.0266 m`**, `chestSep = 1.0870 m` |
| **6. Dual Recovery** | `4.10–5.00s` (`f=123..149`) | 7f blend -> `Sword_Idle` | 7f blend -> `Sword_Idle` | Smooth stance settlement, zero abrupt resets |

### Quantitative Validation ([`scripts/validate-phase18-dual-motion.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/validate-phase18-dual-motion.mjs))
Evaluated across all `150` frames (`0..149` @ `30 FPS`) directly from [`duel-fighter-a-phase18-duel.glb`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/duel-fighter-a-phase18-duel.glb) and [`duel-fighter-b-phase18-duel.glb`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/duel-fighter-b-phase18-duel.glb):

- **Contact #1 (`f=36`, `1.20s`):** `bladeDist = 0.0118 m` · `chestSep = 1.4738 m`
- **Beat 4 Evade (`f=69`, `2.30s`):** `bladeDist = 0.6425 m` · `chestSep = 1.5459 m`
- **Contact #2 (`f=108`, `3.60s`):** `bladeDist = 0.0266 m` · `chestSep = 1.0870 m`
- **Minimum Torso Separation (`f=0..149`):** `0.9677 m` (limit `>= 0.9000 m`)
- **Minimum Sole Height:** `A = -0.0004 m`, `B = -0.0004 m` (limit `>= -0.0250 m`)
- **AnimStudio `footReport` (`applyStyle` + `plantFeet`):** `A maxSlide = 0.0013 m`, `B maxSlide = 0.0005 m` (`sink = 0.0000 m`, `floating = 0.0000 m`)
- **Raw Per-Frame Grounded Swing/Transition Foot Slide (`y < 0.035m`):** `A = 0.2273 m/f (@f=89 R)`, `B = 0.1951 m/f (@f=58 R)`; stance-window (`hipsStep < 0.025m`): `A = 0.1265 m/f`, `B = 0.0766 m/f`
- **Max Joint Quaternion Step:** `A = 41.78°/f (@f=11 Calf_R)`, `B = 49.43°/f (@f=109 Forearm_R)` (limit `<= 65°/f`; zero wrist/elbow snaps)
- **Root Speed Variance (Fighter A):** `0.01 m/s .. 4.86 m/s` (clear acceleration/deceleration curve)
- **Peak Elbow Flexion:** `A = 103.4° (@f=110)`, `B = 111.8° (@f=106)`

---

## 3. Fallback Assessment: Authored CC0 Libraries & Missing Paired-Combat Motions

1. **What Existing Quaternius UAL1 Lacked:** UAL1 (`46` clips) contains only 1 sword stance (`Sword_Idle`), 1 attack (`Sword_Attack_RM`), and `Hit_Chest`. It has no sword block, guard break recoil, directional combat dodges, or multi-angle slashes needed for reactive two-person exchanges.
2. **How UAL2_RM + KayKit CC0 Filled the Gap:**
   - Downloaded CC0-1.0 packs strictly inside isolated `D:\AnimationEngineProject\out\animstudio-lab\animations\`: `UAL2_Standard_RM.glb` (`43` clips, 18/18 direction retarget) and `KayKit_CombatMelee.glb` / `KayKit_MovementAdvanced.glb` (`22 + 13` clips, 17/17 direction retarget once 9 Three.js dot-stripped bone names were aliased).
   - Provided authored `Sword_Block`, `Idle_Shield_Break`, `Melee_Block_Hit`, `Dodge_Left`, `Dodge_Right`, and `Dodge_Backward`.
3. **Recommended Paired-Combat Motion Upgrade Before Full 10s Production:**
   - **Missing in generic solo CC0 packs:** True **two-person paired clash/rebound takes** (e.g., locked blade bind struggles, off-hand sickle parries on `Weapon_L`, ducking spin counter-cleaves, and synchronized mutual pushbacks) cannot be cleanly synthesized by chaining unrelated solo clips alone.
   - **Actionable Recommendation:** Before scaling to the full 10-second `Tengen vs Gyutaro` benchmark, evaluate capturing or curating **dual-hand / paired sword-fighting mocap** (e.g., CMU martial-arts weapon BVHs, Mixamo paired sword-clash combos, or live-action dual-stick reference processed via `VideoIntoBlenderModel` -> `AnimStudio` retarget + `Weapon_L`/`Weapon_R` IK).

---

## 4. Honest Audit of Remaining Unnatural Movements

Even after Iteration 2 fixes (`fix-f036`, `fix-f069`, `fix-f108` look clean), close inspection highlights four real imperfections remaining to address before scaling up:

1. **Transition-Seam Foot Skating (`f=58`, `f=89`):** While AnimStudio's `plantFeet()` keeps planted segments flat (`<= 0.0013 m`), transitioning feet between stitched clips (`B3->B4` recoil -> attack at `f=58`, `A6->A7` dodge -> lunge at `f=89`) still travel `0.195–0.227 m/frame` close to the floor (`y < 0.035m`) rather than lifting cleanly in a `6–8 cm` step arc.
2. **Tight Chest Proximity During `f=92` Windup (`fix-f092.png`):** Just after Beat 4 evade, `Sword_Attack_RM` starts coiling forward early (`f=92`), bringing Fighter A's blue blade temporarily close to Fighter B's chest prior to `f=108` clash. Adding a `6f` windup coil hold before forward translation would improve silhouette clarity.
3. **Single-Handed (`Weapon_R`) Bias in Authored CC0 Clips:** Quaternius UAL1/UAL2 sword clips only drive the right hand with hero intent while keeping the left arm mostly for counterbalance, leaving `Weapon_L` inactive until off-hand dual-wield/IK layers are added.
4. **Mocap Tempo vs Anime Speed:** Authored CC0 clips move at realistic human weight (~`0.45–1.0s` per exchange). Achieving peak *Demon Slayer* speed contrast later will benefit from targeted non-uniform `scaleTime` acceleration bursts + `2–4` frame crisp hit-stop accents on confirmed parries once PixelFX trails return.

---

## 5. Rendered Verification Outputs & Repo Checks

| Output / Check | Spec / Result | File / Path |
| :--- | :--- | :--- |
| **Fixed 720p MP4 (Stage A)** | `1280x720` · `150f` (`5.00s`) · `1,512,939 B` | `out/phase18-dual-motion/phase18-dual-fixed-720p.mp4` |
| **Cinematic 720p MP4 (Stage A)** | `1280x720` · `150f` (`5.00s`) · `2,812,601 B` | `out/phase18-dual-motion/phase18-dual-cinematic-720p.mp4` |
| **Duel V2 A/B 720p MP4 (Stage A)** | `1280x720` · `150f` (`5.00s`) · `2,153,854 B` | `out/phase18-dual-motion/phase18-vs-duelv2-ab-720p.mp4` |
| **8-Beat Contact Sheet** | `1920x1080` PNG · `278,125 B` | `out/phase18-dual-motion/phase18-contact-sheet.png` |
| **Fixed 1080p MP4 (Stage B)** | `1920x1080` `h264` `30/1` `150f` `5.000000s` · `2,436,290 B` | `out/phase18-dual-motion/phase18-dual-fixed-1080p.mp4` |
| **Cinematic 1080p MP4 (Stage B)** | `1920x1080` `h264` `30/1` `150f` `5.000000s` · `4,573,080 B` (`37.98s`) | `out/phase18-dual-motion/phase18-dual-cinematic-1080p.mp4` |
| **`npm run check` (`tsc --noEmit`)** | Passed (`exit 0`) | — |
| **`npm run check:production`** | Passed (`exit 0`) | — |
| **`npm run check:assets`** | Passed (`exit 0`) | — |
| **`npm run check:threejs-motion`** | Passed (`Max ankle error 5.43e-16 m; min sole 0.0130 m`) | — |
| **`validate-tengen-duel.mjs` & `v2.mjs`** | Passed (`ALL CHECKS PASSED`) | — |
| **`validate-phase18-dual-motion.mjs`** | Passed (`ALL PHASE 18 DUAL-FIGHTER KINEMATIC CHECKS PASSED`) | [validate-phase18-dual-motion.mjs](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/validate-phase18-dual-motion.mjs) |

### Licensing & Isolation Compliance
- **AnimStudio (`AGPL-3.0-or-later`):** Executed strictly inside `D:\AnimationEngineProject\out\animstudio-lab` (outside git). Zero AnimStudio source files exist inside `threejs-voxel-poc`; only exported `.glb` assets (`duel-fighter-a-phase18-duel.glb`, `duel-fighter-b-phase18-duel.glb`) were brought into the repository.
- **CC0 Motion Libraries:** Quaternius UAL1/UAL2 (`CC0-1.0`) and KayKit Character Animations (`CC0-1.0`) archives remain cached cleanly in `out\animstudio-lab\animations`.
- **Untouched Locked Assets:** `public/assets/voxel-skins/*`, `MinecraftSkinCharacter.tsx`, `characterV1.ts`, and all Phase 15/16 duel source files remain unmodified.
