# Phase 34 — Static Posture & Visual Pose Audit (`A0–A5`)

**Sources**: [poseLibrary.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/combat/poseLibrary.ts), [forensicValidators.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/analysis/forensicValidators.ts), [phase34-a2-relaxed-standing-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a2-relaxed-standing-sheet.png), [phase34-a3-natural-weapon-hold-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a3-natural-weapon-hold-sheet.png), [phase34-a4-stage-comparison.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a4-stage-comparison.png), [phase34-a5-two-char-guard-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a5-two-char-guard-sheet.png)

---

## 1. Root Causes of Phase 33's Distorted "Natural Guard"

Inspecting Phase 33 `Test A` stage-by-stage proved that even **pure static FK (`T01_static_fk`, before any IK!)** already had unacceptable mechanics (`D-03`), which `T07_add_foot_plant` then doubled:
1. Legacy `stateMachine.ts` lowered pelvis `dipM = -0.074 m` (`Hips.y = 0.556 m`), dropping boot soles `6.46–7.43 cm` underground (`T01`) with `34.73°` front knee flexion (`35.57°` tilted left boot on Kairyu).
2. `footPlant.ts` (`legMax = 0.985 * legReachM`) then forced `Hips` even lower (`~6.2 cm`), cranking Yuu's knees from `34.73°/13.75°` (`T06`) to **`55.21° / 29.33°`** (`T07`) — a heavy combat squat rather than an upright guard.

---

## 2. Calibrated Pure-FK Pose Library (`T01 == T10` Verification)

Four pure-FK voxel poses in [poseLibrary.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/combat/poseLibrary.ts) enforce upright athletic balance, level shins (`<= 3.3°` world tilt), `<= 16°` wrist alignment, and `full_foot / full_foot` contact **before** `footPlant` runs:

| Preset / Fixture | Character | Knee Flexion `(L / R)` | Sole Contact `(L / R)` | Max Sole Tilt | Sole Min `Y` Sink | Head+Hair Clear | Peak Vel (`60 FPS`) |
|---|---|---:|---|---:|---:|---:|---:|
| **Phase 33 Test A (`T10`)** | Yuu | **`55.21° / 29.33°`** | Tilted (`toe/heel`) | `> 25°` | **`4.07 / 6.91 cm`** | `~34 cm` | `17.45 deg/s` |
| **A2 `neutral_relaxed_stance`** | Yuu | **`8.59° / 8.02°`** | `full_foot / full_foot` | **`2.04°`** | **`0.00 cm`** | No weapon | `1.65 deg/s` |
| **A3 `relaxed_weapon_hold`** | Yuu | **`10.31° / 9.17°`** | `full_foot / full_foot` | **`2.50°`** | **`0.00 cm`** | `46.07 cm` | `1.65 deg/s` |
| **A4 `natural_combat_guard_yuu`** | Yuu | **`15.47° / 13.75°`** | `full_foot / full_foot` | **`3.16°`** | **`0.00 cm`** | `31.09 cm` | `7.57 deg/s` |
| **A5 `natural_combat_guard_kairyu`** | Kairyu | **`13.75° / 15.47°`** | `full_foot / full_foot` | **`3.27°`** | **`0.00 cm`** (`0.08 cm` T01 FK, `0 cm` T10) | **`28.10 cm`** (`29.16 cm` `f0`) | `7.23 deg/s` |

Notice the key architectural validation in [phase34-a4-stage-comparison.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a4-stage-comparison.png):
`T01 STATIC FK` (Panel 2) and `T10 REFINED` (Panel 3) are visually indistinguishable (`15.47°/13.75°` -> `15.47°/13.75°`), meaning downstream `assist`, `footPlant`, `constraints`, and `refiner` **preserve** clean upright authoring instead of fighting it into a `55°` squat (Panel 4, `P33 BEFORE`).

---

## 3. Candid Visual Inspection Notes (Rendered Contact Sheets)

- **A2 Relaxed Standing** ([phase34-a2-relaxed-standing-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a2-relaxed-standing-sheet.png)): Upright balanced silhouette, arms softly outside torso, elbows naturally bent, level boots resting on the grid floor across Front, Side, and 3/4 views.
- **A3 Natural Weapon Hold** ([phase34-a3-natural-weapon-hold-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a3-natural-weapon-hold-sheet.png)): Relaxed forward-diagonal weapon carry, flush crossguard outside fist, zero self-clipping.
- **A4 & A5 Guards** ([phase34-a4-natural-combat-guard-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a4-natural-combat-guard-sheet.png), [phase34-a5-two-char-guard-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a5-two-char-guard-sheet.png)): Clear contrast in Row 3 A/B comparison (`LEFT = Phase 33` vs `RIGHT = Phase 34`): squat eliminated, boot penetration eliminated, Kairyu high guard holds clear of his head, Yuu holds balanced mid Pflug.
- **Honest Visual Reservations**: (1) Camera vertical framing in A2–A5 puts the boot soles near the bottom viewport edge; (2) A2–A5 are intentionally stationary/breathing holds — dynamic locomotion, foot lift-off/placement, and strike trajectories require separate Phase 35 isolated review; (3) Final acceptance stays **`PENDING_HUMAN_REVIEW`**.
