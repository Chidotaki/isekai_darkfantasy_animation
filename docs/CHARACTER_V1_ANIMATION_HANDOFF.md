# Character Design V1 — Animation Handoff (Codex Integration Guide)

**Status:** `APPROVED — Character Design V1` (Asakura Yuu & Tachibana Kairyū)

This document is the visual and technical contract for reusing the approved V1 Minecraft-style character models in the Three.js + React Three Fiber + Remotion pipeline.

> **Visual Source of Truth:** Do **not** independently redesign faces, hair, 64×64 skins, proportions, or add protruding anatomy/joints. If an integration limitation requires a visual change, report it before modifying the character assets.

---

## 1. Locked V1 Assets & Required Files

| Asset / Module | Path | Role |
| --- | --- | --- |
| Yuu 64×64 skin PNG | `public/assets/voxel-skins/asakura-yuu.png` | Locked V1 skin (`SHA-256: 3D7657CA...00A6A`) |
| Kairyū 64×64 skin PNG | `public/assets/voxel-skins/tachibana-kairyu.png` | Locked V1 skin (`SHA-256: 3D5D8463...68DB7`) |
| Synchronous skin data | `src/threejs/voxelSkinData.ts` | Auto-generated RGBA bytes matching the PNGs for deterministic frame-0 Remotion renders |
| Skin generator/validator | `scripts/generate-minecraft-skins.py` | Reproducible skin painter & validator (0 transparent base pixels) |
| Locked metrics & pose API | `src/threejs/characterV1.ts` | `CHARACTER_V1_LOCK`, `CHARACTER_V1_METRICS`, `MinecraftCharacterPose`, `standingPoseV1`, `seatedPoseV1`, `blendCharacterPoseV1` |
| Reusable Three.js rig | `src/threejs/MinecraftSkinCharacter.tsx` | `<MinecraftSkinCharacter />` R3F component |
| Keyframe motion library | `src/threejs/animation/characterV1Motion.ts` | `idleStandingV1`, `walkSegmentV1`, `stopAndTurnV1`, `sitDownV1`, `sitIdleV1`, `standUpV1`, `chairFrontStandPos` |
| 10s motion test | `src/threejs/VoxelCharacterMotionTest.tsx` | `VoxelCharacterMotionTest` (1920×1080, 30 FPS, 300 frames, silent) |
| Studio & seated previews | `src/threejs/VoxelCharacterRedesignPreview.tsx` | `VoxelCharacterRedesignPreview` & `VoxelSeatedPosePreview` |

Legacy pipelines (`RiggedVoxelCharacter.tsx`, `CleanVoxelCharacter.tsx`, `VoxelBusCinematic30s.tsx`) are preserved untouched until V1 motion tests pass.

---

## 2. Dimensions, Coordinate Conventions & Joint Pivots

- **Coordinate system:** Three.js right-handed **Y-up**. Character faces **`+Z`** at `yaw = 0`. Floor plane is **`y = 0`**. `+X` is character's left, `-X` is character's right.
- **Pixel scale (`MC_PX`):** `0.052 m` per Minecraft pixel (`32 px = 1.664 m` standing height).
- **Character scales:**
  - `asakura-yuu`: `1.00×` (`1.664 m`)
  - `tachibana-kairyu`: `1.02×` (`1.697 m`)
- **Chair / seat calibration:**
  - Cushion top surface: `MC_SEAT_TOP_Y = 5.8 * MC_PX = 0.3016 m`
  - Backrest front face: `z = -0.115 m` (local to chair)
  - Cushion front edge: `z = +0.165 m` (knees clear cleanly past cushion edge; shoes rest flat on `y = 0`)
- **Joint pivots (unscaled local meters):**
  - Pelvis root: `y = 12.0 * MC_PX` standing (`0.624 m`), `y = 6.2 * MC_PX` seated (`0.3224 m`)
  - Head pivot (from torso base): `[0, 12.0 * MC_PX - 0.004, 0]` — **flush on collar, zero exposed neck peg**
  - Right / Left shoulder pivots (from torso base): `[-6 * MC_PX, 10 * MC_PX, 0]` / `[+6 * MC_PX, 10 * MC_PX, 0]`
  - Right / Left hip pivots (from pelvis): `[-2 * MC_PX, 0, 0]` / `[+2 * MC_PX, 0, 0]`
  - Knee pivot (from hip): `[0, -6.0 * MC_PX, 0]` — **concealed inside thigh overlap**

---

## 3. How to Import & Animate in R3F / Remotion

```tsx
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {
  standingPoseV1,
  seatedPoseV1,
  blendCharacterPoseV1,
  type MinecraftCharacterPose,
} from './characterV1';

// Static approved poses
<MinecraftSkinCharacter character="asakura-yuu" stance="standing" position={[0, 0, 0]} />
<MinecraftSkinCharacter character="tachibana-kairyu" stance="seated" position={[0.7, 0, 0]} />

// Articulated animation pose (frame-driven)
const pose: MinecraftCharacterPose = {
  ...standingPoseV1('asakura-yuu', [x, 0, z], yaw),
  pelvisOffsetY: Math.abs(Math.sin(phase)) * 0.014,
  torso: [0.03, 0, 0],
  head: [0.04, lookYaw, 0],
  armR: [-Math.sin(phase) * 0.42, 0, 0.06],
  armL: [Math.sin(phase) * 0.42, 0, -0.06],
  thighR: [Math.sin(phase) * 0.45, 0, 0],
  thighL: [-Math.sin(phase) * 0.45, 0, 0],
  kneeR: Math.max(0, -Math.sin(phase)) * 0.35,
  kneeL: Math.max(0, Math.sin(phase)) * 0.35,
};

<MinecraftSkinCharacter character="asakura-yuu" pose={pose} />
```

### Recommended Usage for the 6 Motion Tests
1. **Idle standing:** Start from `standingPoseV1(id)`; add subtle breathing (`pelvisOffsetY: sin(t * 2) * 0.004`), small head glances (`head`), and gentle arm sway (`±0.02 rad`).
2. **Walking:** Keep `sitBlend: 0`; drive opposite-phase `thighR`/`thighL` (`±0.40–0.50 rad`), positive-only `kneeR`/`kneeL` (`0..0.38 rad` on swing leg), counter-swing `armR`/`armL`, and small `pelvisOffsetY` bounce so stance feet stay planted on `y = 0`.
3. **Stopping:** Ease stride amplitude to `0` over `0.35–0.50 s`, returning to `standingPoseV1` with brief weight settle (`pelvisOffsetY` dip `-0.01 m -> 0`).
4. **Turning:** Animate `yaw` smoothly with a small leading `head[1]` anticipation (`±0.15 rad`) and subtle stepping foot alternation so feet do not skate rigidly.
5. **Sitting down:** Align character in front of chair (`z = chairZ + 0.02`), turn to face chair front (`yaw = chairYaw`), then call `blendCharacterPoseV1(standingPoseV1(...), seatedPoseV1(...), sitProgress)` with a slight forward torso lean (`torso[0] += sin(sitProgress * PI) * 0.14`) for natural weight transfer.
6. **Rising from a chair:** Reverse `blendCharacterPoseV1(seatedPoseV1(...), standingPoseV1(...), riseProgress)` with a brief forward torso anticipation lean before lifting `pelvisY` and stepping forward.

---

## 4. Quality Checklist for the 8–10s Animation Test

- [ ] No exposed neck peg or gap between head and collar during head pitch/yaw.
- [ ] No knee gaps or coplanar z-fighting during walk swing or sit/stand transitions.
- [ ] Feet maintain clean `y = 0` floor contact without sinking or floating.
- [ ] Pelvis and thighs clear the chair backrest/cushion without clipping.
- [ ] No protruding anatomy, extra decorative blocks, or skin modifications.
- [ ] Preview with `--concurrency=1 --gl=angle` on 16 GB RAM hardware.
