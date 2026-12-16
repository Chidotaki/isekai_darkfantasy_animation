# Phase 34 — Rig, Skeleton, Skinning & Coordinate Frame Audit

**Generated From**: [phase34-rig-audit-before.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-rig-audit-before.json), [phase34-rig-audit-after.json](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/phase34-rig-audit-after.json)  
**Audit Script**: [rig-audit.mjs](file:///D:/AnimationEngineProject/out/project-ekza-phase34/forensics/rig-audit.mjs)  

---

## 1. Complete 20-Bone Skeleton Inventory (Asakura Yuu `scale = 1.0`, `1 px = 0.052 m`)

All bones share rest orientation `q = [0, 0, 0, 1]` and axes `+X` left, `+Y` up, `+Z` forward (`heightM = 32 px = 1.664 m` Yuu; `scale = 1.02`, `heightM = 1.69728 m` Kairyu).

| # | Bone | Parent | Rest Translation (m) | Bind Origin (m) | Anatomical Axis / Limits | Skinned Verts |Bind Bounds Findings |
|---|---|---|---|---|---|---:|---|
| 0 | `Root` | `null` | `[0, 0, 0]` | `[0, 0, 0]` | World yaw `[0,1,0]`, XZ pos | `0` | Structural ground origin (`y=0`). |
| 1 | `Hips` | `Root` | `[0, 0.624, 0]` | `[0, 0.624, 0]` | XYZ rot+pos (`±70°` swing) | `0` | Pelvis CoM carrier; carries thighs. |
| 2 | `Spine` | `Hips` | `[0, 0.208, 0]` | `[0, 0.832, 0]` | `±45°` swing/twist | `0` | Lumbar virtual pivot (`Chest` skins torso). |
| 3 | `Chest` | `Spine` | `[0, 0.208, 0]` | `[0, 1.040, 0]` | `±50°` swing, `±55°` twist | `48` | `Body + Overlay` (`8×12×4 px`, `y ∈ [0.611, 1.261] m`). |
| 4 | `Neck` | `Chest` | `[0, 0.208, 0]` | `[0, 1.248, 0]` | Cone `25°/35°` | `0` | Neck pivot. |
| 5 | `Head` | `Neck` | `[0, 0.001, 0]` | `[0, 1.249, 0]` | `±70°` swing, `±80°` twist | `48` | **`8×8×8 px + 0.45 px` hair overlay (`±4.45 px = ±0.231 m`)**! |
| 6 | `UpperArm_R` | `Chest` | `[-0.312, 0.104, 0]` | `[-0.312, 1.144, 0]` | Shoulder ball (`±135°` swing) | `48` | Rigid shoulder cuboid (`4×6.25×4 px` upper). |
| 7 | `Forearm_R` | `UpperArm_R` | `[0, -0.208, 0]` | `[-0.312, 0.936, 0]` | Elbow hinge `[-1,0,0]` (`0..145°`) | `24` | **Carries the ENTIRE `4×4` fist (`y ∈ [0.624, 0.949] m`)!** |
| 8 | `Hand_R` | `Forearm_R` | `[0, -0.2704, 0]` | `[-0.312, 0.6656, 0]` | Wrist cone `45°/55°` | **`0`** | **CRITICAL FINDING (D-02)**: 0 skinned vertices! Rotating `Hand_R` rotates the sword WITHOUT rotating the rigid fist! |
| 9 | `Weapon_R` | `Hand_R` | `[0, 0, 0]` | `[-0.312, 0.6656, 0]` | Weapon socket | `0` | Rigidly parented weapon group (`[-0.024,-0.072,-0.1672]..[0.024,0.072,0.94]` m). |
| 10–13 | `UpperArm_L..Weapon_L` | `Chest..Hand_L` | Mirror `+0.312` X | Mirror `+0.312` X | Symmetric left arm | `48 / 24 / 0 / 0` | `Hand_L` & `Weapon_L` likewise have `0` skinned vertices. |
| 14 | `Thigh_R` | `Hips` | `[-0.104, 0, 0]` | `[-0.104, 0.624, 0]` | Hip ball (`±120°` swing) | `48` | Upper leg (`4×6.25×4 px`). |
| 15 | `Calf_R` | `Thigh_R` | `[0, -0.312, 0]` | `[-0.104, 0.312, 0]` | Knee hinge `[1,0,0]` (`-10..145°`) | `24` | **Carries the ENTIRE `4×6.25×4` shin + boot sole down to `y = 0`!** |
| 16 | `Foot_R` | `Calf_R` | `[0, -0.312, 0]` | `[-0.104, 0, 0]` | Ankle cone | **`0`** | **CRITICAL FINDING (D-03)**: 0 skinned vertices! `Foot_R` is only a point marker (`sole` geometry is rigidly on `Calf_R`). |
| 17–19 | `Thigh_L..Foot_L` | `Hips..Calf_L` | Mirror `+0.104` X | Mirror `+0.104` X | Symmetric left leg | `48 / 24 / 0` | `Foot_L` has `0` skinned vertices. |

---

## 2. Coordinate Convention & Three.js Parity Verification (`H-R1 REJECTED`)

- **Euler Order Parity (`ZYX`)**: Engine `quatFromEuler` vs `THREE.Quaternion.setFromEuler('ZYX')` max element diff = **`0.0000000`**.
- **Matrix Composition Parity**: Engine `mat4Compose` vs `THREE.Matrix4.compose` max element diff = **`0.0000000`**.
- **GLB Inverse-Bind Matrices**: Engine `engineInvBindDiag` vs `THREE.SkinnedMesh.skeleton.boneInverses` match to `0.00000` across all 20 bones for both Yuu and Kairyu.
- **Character V1 Skin Integrity**: Character skins (`asakura-yuu.png` SHA `3D7657...`, `tachibana-kairyu.png` SHA `3D5D84...`) and rigid `64×64` cuboid skinning were preserved unmodified.

---

## 3. Root-Yaw Coordinate Bug (`D-01`) vs Pure-FK Yaw Invariance

Rotating `Root` by `0° / 90° / 180° / 270°` and rotating world positions back by `quatInvert(Root_yaw)`:

| Test Condition | Character | `0°` Error | `90°` Error | `180°` Error | `270°` Error | Root Cause |
|---|---|---:|---:|---:|---:|---|
| **Pure FK** (Before & After) | Yuu | `0 m` | `1.11e-16 m` | `5.72e-17 m` | `7.85e-17 m` | Exact float64 invariance (`H-R1` rejected). |
| **Pure FK** (Before & After) | Kairyu | `0 m` | `1.24e-16 m` | `2.29e-16 m` | `2.22e-16 m` | Exact float64 invariance. |
| **`applyWeightTransferAssist` BEFORE (`D-01`)** | Yuu | `0 m` | **`0.09041 m`** | **`0.12786 m`** | **`0.09041 m`** | World `[dx,0,dz]` added to Root-local `Hips.position`! |
| **`applyWeightTransferAssist` BEFORE (`D-01`)** | Kairyu | `0 m` | **`0.09222 m`** | **`0.13041 m`** | **`0.09222 m`** | Pushed `180°`-facing Kairyu **away** from balance by `13.04 cm`! |
| **`applyWeightTransferAssist` AFTER (Fixed)** | Yuu | `0 m` | **`0.00000 m`** | **`0.00000 m`** | **`0.00000 m`** | `quatRotateVec3(quatInvert(Root.worldQuat), [dx*scale, 0, dz*scale])`. |
| **`applyWeightTransferAssist` AFTER (Fixed)** | Kairyu | `0 m` | **`0.00000 m`** | **`0.00000 m`** | **`0.00000 m`** | Exact yaw invariance restored in [assist.ts](file:///D:/AnimationEngineProject/packages/ekza-engine/src/physics/assist.ts#L45-L49). |

Visual verification: Row 3 of [phase34-a0-static-rig-sheet.png](file:///D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a0-static-rig-sheet.png) visually confirms identical mirrored silhouettes across `0° / 90° / 180° / 270°`.
