# Phase 34 — 6-DOF Weapon Grip, Fist Grasp, & Head-Box Clearance Forensics

**Sources**: [weaponGrip.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/rig/weaponGrip.ts), [voxelRig.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/rig/voxelRig.ts), [glbExporter.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/interop/glbExporter.ts), [phase34-a1-weapon-grip-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a1-weapon-grip-sheet.png)

---

## 1. Anatomical Constraint Discovered in `Forearm_R` / `Hand_R`

Because classic-4px Minecraft anatomy (`glbExporter.ts`) skins **24 lower-arm vertices to `Forearm_R`** (`wPx = 3.92`, `hPx = 6.25`, `dPx = 3.92`, bounds `x,z ∈ [-1.96 px, +1.96 px]`, `y ∈ [-6.00 px, +0.25 px]`) and **0 vertices to `Hand_R` (`y = -5.20 px`)**:
- The visible `4×4` fist cuboid moves rigidly with **`Forearm_R`**.
- Any uncompensated `Hand_R` Euler twist rotates the sword relative to the frozen fist (`D-02`). Our calibrated presets restrict `Hand_R` tilt relative to `Forearm_R` to `<= 16°` (visualized cleanly in `A3`, `A4`, `A5`).

---

## 2. Explicit 6-DOF Coordinate Contract ([weaponGrip.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/rig/weaponGrip.ts))

We cleanly separated all nine coordinate entities: `wristBone (Hand_R)`, `palmCenterInForearmLocal ([0, -5.2px, 0])`, `palmGraspVolumeInForearm`, `characterGripLocal`, `socketBone (Weapon_R)`, `weaponGripLocal`, `handleSpanLocal`, `crossguardBoundsLocal`, and `bladeBaseLocal -> bladeTipLocal`.

```
weaponWorld = handWorld * characterGripLocal * inverse(weaponGripLocal)   (no double transform)
```

### Legacy vs Corrected `Weapon_R` Geometry Bounds (Yuu `scale = 1.0`, `1 px = 0.052 m`)

| Part (in `Weapon_R`) | Phase 33 Legacy (`D-02`) | Initial Phase 34 (`D-02b`) | Final Phase 34 (`D-02b` Fixed) | Physical Meaning in `4×4` Fist (`±1.96 px = ±0.1019 m`) |
|---|---|---|---|---|
| **Handle (`handleSpanLocal`)** | Overlapping/legacy cylinder `z ∈ [-0.10, +0.07]` | `[-2.95 px, +2.02 px]` | **`[-2.85 px, +2.60 px]` (`[-0.1482, +0.1352] m`)** | Passes directly through `±1.96 px` fist interior; pommel clears `-1.96 px` palm back. |
| **Crossguard (`crossguardBoundsLocal`)** | `z = +1.35 px` (`+0.0702 m`) | `z ∈ [2.03, 2.66] px` (`3.6 mm` margin) | **`z ∈ [2.60, 3.22] px` (`[+0.1352, +0.1674] m`)** | **`+3.3 cm` forward knuckle clearance** ahead of `+1.96 px = +0.1019 m` fist front! |
| **Blade (`bladeBaseLocal..Tip`)** | Starts at `~1.5 px` | `[2.65 px, 0.94 m]` | **`[3.22 px (+0.1674 m), 0.94 m]` (Kairyu `0.92 m`)** | Driven directly from `WeaponGripContract` in `glbExporter.ts` and `collision.ts`. |

---

## 3. Fixture A1 (`±20°` Wrist Sweep) & Collision Proxy Parity

- **Initial Phase 34 (`2.03 px` guard)**: Pitching/yawing `Hand_R` by `±20°` swung the `±7.2 cm` tall crossguard top/bottom wings `2.46 cm` backward into the `±1.96 px` rigid fist (`buried = true`).
- **Post `3.22 px` Knuckle Clearance (`D-02b` fix)**: Rendered close-ups ([phase34-a1-weapon-grip-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a1-weapon-grip-sheet.png) Rows 1 & 2) and programmatic sweeps across `X/Y/Z ∈ [-20°, 0°, +20°]` verified:
  - `crossguardBuriedInFist === false` across all tested wrist axes (`[A1 Weapon Grip Gate] PASS buried=false`).
  - `handleToPalmOverlapRatio >= 0.50` (`>= 45%` gate).
  - Collision proxy `getWeaponSegmentWorld()` vs rendered mesh `bladeBaseWorld..bladeTipWorld`: **`0.0000 mm` mismatch** (`sweepErr = 0.0000mm`, eliminating separate hand-tuned constants).

---

## 4. Kairyu Head+Hair 3D OBB Self-Collision Forensic Fix (`D-02`)

Legacy `analyzer.ts` evaluated `Head` intersection using distance from blade to the single `Head` bone **point origin at `Neck` (`y = 0`)**, completely missing the `8×8×8 px + 0.45 px` hair cuboid extending up to `8.45 px` (`44.8 cm`) above `Neck`.

| Character & Stage | Blade-to-`8×8×8+hair` OBB Clearance | Outcome |
|---|---:|---|
| Kairyu Rest Pose (`T00`) | `57.71 cm` | Clear |
| Kairyu **Phase 33 Test A** (`T01` FK) | `0.85 cm` | Near-clip (`Vom Tag` crossed over ear/hair) |
| Kairyu **Phase 33 Test A** (`T03..T11`) | **`0.03 cm`** (`0.3 mm`!) | Effective hair clipping undetected by legacy analyzer |
| Kairyu **Phase 34 A5** (`natural_combat_guard_kairyu`) | **`29.17 cm` (`T01`) / `29.16 cm` (`f0`) / `28.10 cm` (worst frame)** | Cleanly abducted `UpperArm_R [-0.98, -0.18, -0.44]` (`>= 20 cm` gate) |
| Yuu **Phase 34 A3 / A4** | **`46.07 cm` (`A3`) / `31.09 cm` (`A4`)** | Cleanly ahead & right of torso/head |
