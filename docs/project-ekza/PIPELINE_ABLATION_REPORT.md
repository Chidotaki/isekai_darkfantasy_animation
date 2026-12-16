# Phase 34 — Pipeline Stage Differential & Minus-One Ablation Report

**Datasets**: [phase34-ablation-and-telemetry-before.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-ablation-and-telemetry-before.json), [phase34-ablation-and-telemetry-after.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-ablation-and-telemetry-after.json)  
**Script**: [ablation-and-telemetry.mjs](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/ablation-and-telemetry.mjs)  

---

## 1. Cumulative Stage-by-Stage Ablation (`T00` -> `T11`) on Stationary `Test A`

Compare **BEFORE** (Phase 33 `Test A`) vs **AFTER** (Phase 34 calibrated poses & root-cause fixes) at each individual stage:

| Stage | BEFORE Yuu Knees `(L/R)` | BEFORE Sole Sink `(L/R)` | BEFORE `Calf_L` Vel | BEFORE Kai Head Clear | AFTER Yuu Knees `(L/R)` | AFTER Sole Sink `(L/R)` | AFTER `Calf_L` Vel | AFTER Kai Head Clear |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `T00_rest_rig` | `0 / 0°` | `0 / 0 cm` | `0 deg/s` | `57.71 cm` | `0 / 0°` | `0 / 0 cm` | `0 deg/s` | `57.71 cm` |
| `T01_static_fk` | `34.73 / 13.75°` | `6.46 / 6.85 cm` | `0 deg/s` | **`0.85 cm`** | **`15.47 / 13.75°`** | **`0 / 0 cm`** | `0 deg/s` | **`29.17 cm`** |
| `T02_static_fk_weapon` | `34.73 / 13.75°` | `6.46 / 6.85 cm` | `0 deg/s` | `0.85 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0 deg/s` | `29.17 cm` |
| `T03_base_anim_only` | `34.73 / 13.75°` | `7.02 / 7.38 cm` | `0 deg/s` | **`0.03 cm`** | `15.47 / 13.75°` | `0 / 0 cm` | `0 deg/s` | **`29.16 cm`** |
| `T04_nla` | `34.73 / 13.75°` | `7.02 / 7.38 cm` | `0 deg/s` | `0.03 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0 deg/s` | `29.16 cm` |
| `T05_nla_inertialize` | `34.73 / 13.75°` | `7.02 / 7.38 cm` | `0 deg/s` | `0.03 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0 deg/s` | `29.16 cm` |
| `T06_root_and_assist` | `34.41 / 19.46°` | `6.69 / 7.35 cm` | `0.37 deg/s` | `0.03 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0 deg/s` | `29.16 cm` |
| `T07_add_foot_plant` | **`55.21 / 29.33°`** | `4.07 / 6.91 cm` | **`17.45 deg/s`** | `0.03 cm` | **`15.47 / 13.75°`** | **`0 / 0 cm`** | **`0.68 deg/s`** | `29.16 cm` |
| `T08_add_temporal_ik` | `55.21 / 29.33°` | `4.07 / 6.91 cm` | `17.45 deg/s` | `0.03 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0.68 deg/s` | `29.16 cm` |
| `T09_add_constraints` | `55.21 / 29.33°` | `4.07 / 6.91 cm` | `17.45 deg/s` | `0.03 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0.68 deg/s` | `29.16 cm` |
| `T10_refinement` | `55.21 / 29.33°` | `4.07 / 6.91 cm` | `17.45 deg/s` | `0.03 cm` | `15.47 / 13.75°` | `0 / 0 cm` | `0.68 deg/s` | `29.16 cm` |
| `T11_exported_glb` | `55.21 / 29.33°` | `4.07 / 6.91 cm` | `17.45 deg/s` | `0.03 cm` | **`15.47 / 13.75°`** | **`0 / 0 cm`** | **`0.68 deg/s`** | **`29.16 cm`** |

*(Note: Kairyu's `T01_static_fk` had `0.08 cm` `soleSink` before `T07/T10` normalized it cleanly to `0 / 0 cm`.)*

---

## 2. Minus-One Ablation Matrix (Stage Causality Proof)

Removing one stage at a time from full compilation proved:
- **BEFORE `full_without_footplant`**: Yuu knees jumped down from `55.21° -> 34.41°` and `Calf_L` pumping vanished (`17.45 -> 0.37 deg/s`), proving **`footPlant` created `+20.8°` extra knee flexion and `+17.08 deg/s` pumping** trying to rescue `T01`'s `7 cm` sunken stance!
- **BEFORE `full_without_temporal_ik` & `full_without_refiner`**: Identical to full pipeline (`55.21°`, `4.07/6.91 cm` sink, `17.45 deg/s`), refuting Hypothesis `H-R2` that smoothing/refiner could cure authoring or foot-planting bugs.
- **AFTER (All 6 Minus-One Variants)**: `yuuKnees = 15.47 / 13.75°`, `soleSink = 0 / 0 cm`, `kaiHeadClear = 29.16 cm`, `calfLMaxVel <= 0.68 deg/s` — **every downstream stage is genuinely non-destructive on clean authoring!**

---

## 3. Section 3 Phase 33 Regression Telemetry Diagnosis

| Phase 33 Metric (`24s` Legacy Trace) | Measured Value | Exact Stage & Root Cause | Phase 34 Resolution |
|---|---|---|---|
| NLA pre-inertialize peak velocity `4634.4 deg/s` (`f145`, `76.92°` UpperArm) | Confirmed (`nla_layers` in `recovered24sStageTransitions`) | `D-04`: `NLATimeline` blended single `trackIndex=0` strip `(1 - totalW)` toward bind T-pose (`38.37°` isolated repro at `+5 ms`). | **Fixed (`0.49°`)**: base strips never lerp to `restLocal`. |
| Foot-plant bone delta `65.463°` (`Thigh_R` @ `f869`) / `0.58876 m` shift | Confirmed (`foot_planting` in `recovered24sStageTransitions`) | `D-06`: `mergeFootIntervals` `0.50 m` threshold + unsplit interval pulled planted leg to stale anchor (`40.02°` isolated repro). | Clamped `mergeFootIntervals` excursion to `0.36 m` + 4-corner `anchorY`. |
| Interaction delta `101.772°` (`Forearm_R` @ `f727`) / `0.866 m` tip shift | Confirmed (`interaction`) | Frame-by-frame sword-reach correction over uncalibrated poses (`H-U1`). | Deferred to Phase 35 with Option F (`poseLibrary + WeaponGripContract`). |
| Refiner delta `26.618°` (`f1199`) / `0.453 m` tip shift | Confirmed (`refinement`) | C2 refiner aggressively rewriting post-interaction peaks (`PeakVel 2564.8 -> 2551.8 deg/s`). | Kept Pass 3 4-corner floor lift cleanly non-invasive (`<= 0.003°` on guard). |
