# Phase 34 — Foot Planting, 4-Corner Sole Geometry & Leg-Pulling Root-Cause Analysis

**Sources**: [soleGeometry.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/soleGeometry.ts), [footPlant.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/footPlant.ts), [compiler.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/authoring/compiler.ts), [refiner.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/refiner.ts)

---

## 1. Three Compounding Foot-Planting Bugs (`D-03`, `D-05b`, `D-06`)

### 1.1 Point Ankle Marker vs Rendered 4-Corner Boot Sole (`D-03`)
Because `Foot_L` and `Foot_R` have **`0` skinned vertices** (`RIG_AND_COORDINATE_AUDIT.md`), the visible `4×6.25×4 px` boot (`glbExporter.ts`) rotates rigidly with **`Calf_L` / `Calf_R`**. In world coordinates, the 4 sole bottom corners span `[±1.96 px, -6 px, ±1.96 px]` in `Calf` local space (`19.6 cm × 19.6 cm`).
- **Bug**: Legacy `compiler.ts` and `footPlant.ts` locked the **single point pivot** `[0, -6px, 0]` (`Foot_L/R.y`) at `floorY = 0`. Whenever the shin tilted by `θ = 25°–35°`, the leading/trailing boot edge rotated downward by `1.96 * px * √2 * sin(θ) ≈ 4.1–7.4 cm` **straight through the floor** while legacy `Foot_L.y >= 0` reported zero error!
- **Fix ([soleGeometry.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/footplant/soleGeometry.ts))**: Added `evaluateFootSoleGeometry()` and `evaluateGroundSupportGeometry()`, transforming all 4 rendered `Calf` sole corners to world space, classifying `full_foot` / `heel_only` / `toe_supported` / `airborne`, computing exact true support-polygon convex hull, anchoring `anchorY = max(floorY, footWorld.y - sole.minCornerY)` in `compiler.ts`, and lifting `Hips.y` by `minCornerY` in `refiner.ts` Pass 3. Result: **`0.00 cm` underground penetration** across `A2–A5`.

### 1.2 Mandatory `20°` Squat Constraint `legMax = 0.985 * legReachM` + Binary Pass-Through (`D-03`, `D-05b`)
- **`legMax = 0.985 * legReachM` (`footPlant.ts`)**: Mathematically, `2 * 0.5 * legReach * cos(θ/2) = 0.985 * legReach` forces `cos(θ/2) = 0.985` -> **minimum `θ ≈ 19.9°` knee bend on EVERY upright pose**, triggering an unwanted pelvis drop (`neededDrop`) on relaxed standing (`8°–11°` knees) and pulling shins downward into deep squats.
- **Fix**: Raised `legMax = 0.9965 * legReachM` (allowing natural `~9.6°` athletic knees without triggering artificial pelvis drop) and added a smooth $C^2$ `quinticStep((distToLock - 0.0022) / 0.0045)` passive lock pass-through.
- **Binary Cliff Catch (`D-05b`)**: An intermediate binary `if (lockW >= 0.999 && distToLock <= 0.0025)` caused `107.65 / 215.8 / 431.8 deg/s` (`30/60/120 FPS`) 1-frame `Foot_R`/`Calf_L` snaps when breathing crossed `2.5 mm` or `blendOut` dropped `lockW` below `0.999`. Removing the `lockW >= 0.999` check and using pure $C^2$ `effLockW = lockW * lockErrScale` cut `peakCalfVel` down to **`7.21 / 7.23 / 7.23 deg/s`** across `30/60/120 FPS` (and `0.68 deg/s` in ablation `Test A`).

### 1.3 Stale Multi-Action Anchors Causing Legacy `65.46°` / `0.589 m` Pull (`D-06`)
In [phase34-ablation-and-telemetry-before.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-ablation-and-telemetry-before.json) Section 3:
- On the legacy 24s 48-action trace, Phase 33 removed mid-loop `iv.endTime` truncation and `mergeFootIntervals` merged intervals up to `0.50 m` hip displacement, explaining why `physical_assist -> foot_planting` jumped from `44.44° / 0.225 m` (`Phase 30`) to **`65.463° Thigh_R` / `0.58876 m` foot shift** (`Phase 33`, `f869`).
- **Controlled Regression Repro (`ablation-and-telemetry.mjs`)**: Shifting `Hips` `0.48 m` forward from `lockPos = [-0.106, 0, 0]` (`hipToStaleAnchorM = 0.7376 m > legReachM = 0.63648 m`) with an unsplit interval applied **`rightLockWeight = 1.000`** (`40.02°` / `44.38°` `Thigh_R` yank) because `reach-fade` evaluated against dropped hip (`hipW.y - 0.18`).
- **Fix ([compiler.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/authoring/compiler.ts#L70-L105))**: Lowered `mergeFootIntervals` maximum allowed hip excursion threshold from `0.50 m` -> **`0.36 m`** and anchored `lockPos.y` via 4-corner sole height.
