# Phase 14 — Phainon V3 Full Meteor Cinematic Rebuild with PixelFX Hybrid

**Branch:** `feat/phase14-phainon-v3-meteor-rebuild`  
**Baseline:** `feat/phase13-phainon-pixelfx-final-polish` (`7bd5355`)  
**Compositions:** `PhainonV3Final1080p` (`1920×1080`), `PhainonV3Preview720p` (`1280×720`), `PhainonV3vsOriginalAB` (`1280×720`), `PhainonV3ReviewSheet` (`1920×1080`)  
**Duration:** `204` frames @ `30` FPS (`6.80s`)  
**PixelFX Attribution:** Custom & recolored PixelFX sprites built with the MIT-licensed [`patch-gg/pixelfx`](https://github.com/patch-gg/pixelfx) procedural pixel VFX engine.

---

## 1. Architecture & Reusable Components

Phase 14 preserves the visually approved **PixelFX V2 Wings & Sword** (`PhainonPixelWingsV2`, `PhainonPixelSwordV2`), `khaslana-test` Character V1 rig/skin, shot blocking (`phainonStardeathData.ts`), canonical novel files, and all prior `legacy`/V1/V2 Remotion compositions for direct A/B comparison, while rebuilding the meteor attack, sky rift, lighting progression, and ground destruction pipeline in two modular components:

1. **[HybridMeteorSystemV3.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/HybridMeteorSystemV3.tsx)**
   - **`HybridMeteorBody`**: Reusable 3D+PixelFX meteor entity pairing a dark charred-basalt volcanic boulder (`crustGeo` with `#070406`/`#140a0d` crust and `#a62606`/`#ffd048` fissure creases + recessed incandescent `magmaGeo` core) with trajectory-locked multi-plane `phainon-meteor-trail-v3` PixelFX fire/smoke wakes oriented strictly opposite `velocityDir` (zero detached billboards, zero rigid geometric cones).
   - **`HybridMeteorSystemV3`**: Drives `12` synchronized barrage meteors (`4` hero + `8` secondary/distant) launching directly out of the sky portal (`y ≈ 23.5, z ≈ 8.6..11.4`), the `10.8m` (`radius=5.4`) Colossal Hero Meteor emerging through the portal in Shot 4 (`f=86..112`) and plunging onto ground zero `[0, 0, 9.0]` in Shot 6 (`f=145..161`, physical collision at `f=156`), plus instanced wake boulders and ballistic crater ejecta (`FRAGMENT_COUNT = 112`).

2. **[HybridSkyAndImpactV3.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/HybridSkyAndImpactV3.tsx)**
   - **`ApocalypticPortalV3`**: Anchored at `[0, 23.5, 8.6]` above Khaslana, combining a dark crimson-charred storm cloud collar (`STORM_CLOUDS = 24`), counter-rotating `phainon-sky-portal-v3` PixelFX vortex layers, and a crimson-gold `phainon-solar-core-v3` center (`f=56..192`).
   - **`HybridImpactExplosion`**: Synchronized to `STARDEATH_V3_IMPACTS` (`12` barrage impacts + colossal impact at `[0, 0, 9.0]`, `impactFrame = 156`). Barrage hits spawn grounded `phainon-barrage-blast-v3` explosions and embers; the colossal impact triggers `phainon-ground-slam-v3`, dual `big-explosion` volumetric plumes (`19.0m` primary + `14.5m` depth-offset lobe), a thin crisp ground-hugging shockwave ring, and a permanent blackened crater pit (`#080305`, radius up to `8.4m`) ringed by tight molten fissures.
   - **`HybridSkyAndImpactV3`**: Adds displaced shattered basalt crater rim slabs (`SLAB_COUNT = 48`), atmospheric falling ember streaks (`STREAK_COUNT = 40`), and a 5-stage lighting/exposure curve (dark brooding anticipation → rising portal glow → accelerated meteor key → decisive `f=156` impact flash → scorched dust aftermath).

3. **[PhainonStardeathVerdict.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/PhainonStardeathVerdict.tsx) & [index.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx)**
   - Added `sceneVersion?: 'legacy' | 'v3'` and `v3CameraPolish` camera tuning for Shots 2, 4, 6, and 7 without modifying legacy V1/V2 compositions.

---

## 2. V3 PixelFX Asset Suite & Manifest

Synced into [pixelFxManifest.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/pixelFxManifest.ts) (`21` total runtime sprite sheets) via [sync-pixelfx-manifest.mjs](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/sync-pixelfx-manifest.mjs). All V3 sheets use RGBA transparency with zero opaque corner pixels and stay safely under WebGL ANGLE's `4096×4096` texture cap:

| Effect ID | Source | Sheet Size | Frame Size | Frames | FPS | Loop | Role in V3 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `phainon-meteor-trail-v3` | Custom (`phainon-meteor-trail-v3.js`) | `720×672` | `144×224` | `15` | `15` | `true` | Velocity-locked meteor fire & smoke wake |
| `phainon-sky-portal-v3` | Custom (`phainon-sky-portal-v3.js`) | `1440×1440` | `240×240` | `36` | `15` | `true` | Apocalyptic swirling sky portal rift |
| `phainon-solar-core-v3` | Recolored `holy/sunburst` | `896×896` | `128×128` | `48` | `12` | `true` | Radiant portal center fissure |
| `phainon-ground-slam-v3` | Recolored `impacts/ground-slam` | `1728×1872` | `288×208` | `49` | `15` | `false` | Colossal collision shock crest & fissures |
| `phainon-barrage-blast-v3` | Recolored `explosions/small-explosion` | `2700×2400` | `300×240` | `82` | `15` | `false` | Barrage meteor ground detonations |

---

## 3. Honest Visual QA & Stage D Fixes

Every beat was audited on still grids (`PhainonV3ReviewSheet`), Stage D moving 720p footage (`PhainonV3Preview720p`), A/B side-by-side (`PhainonV3vsOriginalAB`), and full 1080p extracts (`PhainonV3Final1080p`):

- **Beat 1 — Wings & Sword Showcase (`f=18`, `f=48`, `f=61`)**: V2 PixelFX blue/gold feathered wings, full sword showcase framing, and blade-aligned slash trail + starburst impact remain crisp and unoccluded.
- **Beat 2 — Sky Portal Activation (`f=82`)**: Counter-rotating swirling portal (`23.5m` altitude) opens behind Khaslana's halo with solar bursts and dark storm cloud perimeter.
- **Beat 3 — Colossal Meteor Emergence (`f=104`)**: Lowered Shot 4 emergence height (`29.0 → 18.8`) and darkened volcanic basalt crust (`#070406`/`#140a0d`) so the `10.8m` jagged boulder clearly breaches underneath the glowing portal rim.
- **Beat 4 — Barrage Meteor Descent (`f=128`, `f=152`)**: Barrage meteors descend from the rift with velocity-aligned multi-plane `phainon-meteor-trail-v3` fire wakes and trigger grounded `phainon-barrage-blast-v3` impacts across the arena.
- **Beat 5 — Ground Contact (`f=156`)**: Colossal boulder physically slams into `[0, 0, 9.0]` as its towering fire column extends back toward the sky rift while Khaslana hovers clear to the right.
- **Beat 6 — Peak Explosion (`f=160`–`164`)**: `phainon-ground-slam-v3` shockwave dome and dual `big-explosion` plumes detonate cleanly at ground zero.
  - *Stage D Fixes Applied*: Initial 720p motion QA revealed that wide crater rim slabs (`settleR` reaching `17.3m` at `z = -8.3m`, `y = 5m+`) and ballistic ejecta boulders flying toward the `-Z` camera hemisphere blocked frames `f=160` and `f=174`, while a wide additive floor `ringGeometry` (`1.6m–13.2m`) turned the aftermath floor into a flat tan disk (`f=188`). Restricting front-arc slab heave (`isCameraFacingArc`), limiting ejecta azimuth to `[-0.20π, +1.20π]` (`scale 0.42–1.04m`), replacing the floor carpet ring with a `#080305` basalt crater pit + tight crater-lip glow, and widening Shot 7 framing resolved all lens blocking and unclipped the mushroom cloud.
- **Beat 7 — Destruction Aftermath (`f=184`–`188`)**: Wide Shot 7 pull-back reveals the darkened `8.4m` crater pit, displaced basalt rim slabs, glowing ground fissures, rising volcanic mushroom plume, and winged Khaslana in the foreground.

### Remaining Limitations (Observed Honestly)
- Along the far crater boundary behind Khaslana (`07-aftermath-crater-f184.png`), the cylindrical billboard base of `big-explosion` / `phainon-ground-slam-v3` meets the flat ground plane along a horizontal quad seam (`z=9.0, y=0`).
- All sprite sheets run at `12–15` FPS inside a `30` FPS 3D pass, yielding an intentional crisp pixel-cadence motion rather than interpolated 60 FPS fluid simulation.

---

## 4. RTX 3050 Sequential Render Benchmarks & Stream Verification

All Remotion renders executed sequentially (`--concurrency=1 --gl=angle --is-production=false`) on Windows + NVIDIA RTX 3050:

| Composition | Resolution | Frames / FPS | Render Time | File Size | `ffprobe` Codec & Stream |
| --- | --- | --- | --- | --- | --- |
| `PhainonV3Preview720p` | `1280×720` | `204f` / `30` FPS (`6.80s`) | `32.49s` | `10,205,091` B (`~9.73 MiB`) | `h264`, `1280×720`, `30/1` |
| `PhainonV3vsOriginalAB` | `1280×720` | `204f` / `30` FPS (`6.80s`) | `30.79s` | `5,709,974` B (`~5.45 MiB`) | `h264`, `1280×720`, `30/1` |
| `PhainonV3Final1080p` | `1920×1080` | `204f` / `30` FPS (`6.80s`) | `35.81s` | `17,570,260` B (`~16.76 MiB`) | `h264`, `1920×1080`, `30/1` |

---

## 5. Verification Suite Results

Executed cleanly after the final code edit:
- `npm run check` (`tsc --noEmit`): **Passed** (exit `0`)
- `npm run check:production`: **Passed** (`production compatibility, clip backgrounds, delivery preview clocks, narration/subtitles, silence and CFR timing checks`)
- `npm run check:assets`: **Passed** (`registered runtime files exist inside public/; voxel media metadata matches delivered files`)
- `npm run check:threejs-motion`: **Passed** (`900-frame FK/contact, sole-floor, aisle, quaternion and arbitrary-seek checks`; max ankle error `5.43e-16 m`)

---

## 6. Deliverables & Inspection Media

- Final 1080p MP4: [phainon-v3-final-1080p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/phainon-v3-final-1080p.mp4)
- Stage D 720p Preview MP4: [phainon-v3-preview-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/phainon-v3-preview-720p.mp4)
- Original-vs-V3 A/B Comparison MP4: [phainon-v3-vs-original-ab-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/phainon-v3-vs-original-ab-720p.mp4)
- 8-Beat Review Sheet: [phainon-v3-review-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/phainon-v3-review-sheet.png)
- Extracted 1080p Keyframes:
  - [01-wings-sword-f048.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/01-wings-sword-f048.png)
  - [01b-sword-slash-f061.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/01b-sword-slash-f061.png)
  - [02-portal-activation-f082.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/02-portal-activation-f082.png)
  - [03-meteor-emergence-f104.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/03-meteor-emergence-f104.png)
  - [04-meteor-descent-f128.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/04-meteor-descent-f128.png)
  - [04b-colossal-plunge-f152.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/04b-colossal-plunge-f152.png)
  - [05-ground-contact-f156.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/05-ground-contact-f156.png)
  - [06-peak-explosion-f162.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/06-peak-explosion-f162.png)
  - [07-aftermath-crater-f184.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/07-aftermath-crater-f184.png)
- Extracted A/B Comparison Frames:
  - [ab-barrage-f128.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/ab-barrage-f128.png)
  - [ab-impact-f156.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/ab-impact-f156.png)
  - [ab-aftermath-f184.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase14-phainon-v3/frames/ab-aftermath-f184.png)
