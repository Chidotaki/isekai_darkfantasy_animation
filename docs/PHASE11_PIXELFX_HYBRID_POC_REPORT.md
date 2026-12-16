# Phase 11 Report — PixelFX Hybrid VFX Proof of Concept (`Minecraft + PixelFX`)

## 1. PixelFX Verification, Skill Separation & MIT License Record

- **Official Repository**: `https://github.com/patch-gg/pixelfx` (`v0.3.1`, checked out at commit `5294518ce7c72e48b6100a744596e0acf57f2826`).
- **License**: **MIT License** (Copyright © 2026 Patch, Copyright © 2026 Hugo Duprez; parts adapted from Hugo Duprez's Sprite Fusion open-source effects under MIT).
- **Runtime vs. Skill Separation**:
  - **Executable Runtime (Isolated, untracked outside project deps)**: `D:\AnimationEngineProject\out\pixelfx-lab` — runs directly on Windows **Node.js v22.20.0** with **zero runtime npm dependencies** (`node tools/render.mjs ...`). No project `package.json` dependencies were modified.
  - **Agent Skill**: Installed cleanly into `D:\AnimationEngineProject\.agents\skills\pixelfx\SKILL.md`.
- **Export Schema Verified (`tools/lib/fxlib.mjs` via `node tools/render.mjs <id> --sheet`)**:
  - Outputs transparent `RGBA8888` PNG sprite sheets and Aseprite-compatible JSON (`frames[]` pixel rects + `meta.size`, `meta.pixelfx.{id, name, fps, loop, frames, frameSize, pivot, columns}`).

---

## 2. Candidate Evaluation & Selected Sprite Sheets

Rendered and visually inspected all 7 original candidate contact sheets (`out/pixelfx-poc/contacts-orig/`), then generated palette-adjusted, bloom-controlled sprite sheets (`out/pixelfx-poc/contacts-recolored/`) and validated them into [`public/assets/pixelfx/`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/pixelfx/) + typed manifest [`pixelFxManifest.ts`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/pixelFxManifest.ts):

| Scenario | Selected Effect | Evaluated & Rejected / Note | Sheet Size | Frame Size | Frames @ FPS | Pivot `[ox, oy]` | Palette Direction |
|---|---|---|---|---:|---|---:|---|
| **Meteor** | `fire/meteor` | `moves/meteor-call` tested and omitted because it bakes a 2D stock dummy caster | `2992×2552` | `272×232` | `121f @ 24fps` (one-shot) | `[150, 208]` | Deep crimson → dark orange → gold → bright core; dark basalt rocks |
| **Explosion A** | `explosions/big-explosion` | Exported at `15fps` to stay `<= 4096×4096` for ANGLE WebGL | `3600×3300` | `360×300` | `109f @ 15fps` (one-shot) | `[180, 262]` | Gold & amber fireball, dark edges, sculpted top-lit mushroom smoke |
| **Explosion B** | `explosions/plasma-explosion` | Clean no-smoke secondary burst / shockwave ring | `1568×1200` | `224×200` | `42f @ 24fps` (one-shot) | `[112, 100]` | Deep navy rim → aqua → cyan-white core & lightning arcs |
| **Water (Cast)** | `water/water-jet` | Continuous directional stream with breaking droplets | `752×480` | `188×80` | `24f @ 24fps` (`loop: true`) | `[14, 32]` | Deep teal → aqua → cyan → pale turquoise highlights |
| **Water (Wave)** | `water/wave-crash` | Rolling barrel curl + white foam spray | `1568×1248` | `224×104` | `78f @ 24fps` (one-shot) | `[112, 86]` | Deep teal → aqua → cyan → pale turquoise highlights |
| **Water (Impact)** | `water/splash` | Rendered with `"stone": false` so no 2D grey pebble spawns at `f=0` | `1056×1100` | `176×100` | `61f @ 24fps` (one-shot) | `[88, 78]` | Deep teal → aqua → cyan → pale turquoise highlights |

All 6 PNGs passed automated RGBA/alpha-corner/size (`<= 4096×4096`)/JSON-sync validation via [`sync-pixelfx-manifest.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/sync-pixelfx-manifest.mjs).

---

## 3. Reusable Three.js + Remotion Playback Architecture ([`PixelFxSprite.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/PixelFxSprite.tsx))

- **Deterministic Frame Indexing**: Computes `spriteFrameIdx = floor(((frame - startFrame) / fps) * playbackSpeed * meta.fps)` strictly from Remotion's absolute frame (supports one-shot, loop, `holdLastFrame`, and `flipX`).
- **Crisp Pixel Rendering & Texture Sharing**:
  - Decodes each sheet PNG once globally (`HTMLImageElement` cache), then binds one `NearestFilter` (`generateMipmaps = false`, `SRGBColorSpace`, `flipY = true`) `Texture` **per `WebGLRenderer`** (`WeakMap`) so multi-viewport comparison canvases never conflict.
  - Updates ONLY the 4 UV coordinates of each sprite's local `PlaneGeometry` in `useLayoutEffect`, and shifts vertices by exact `meta.pivot` (`[ox, oy]`) so ground explosions/splashes sit flush at `y = 0.02m` with zero clipping.
- **Remotion `frameloop="never"` + `delayRender` Discovery**:
  - `@remotion/three`'s `<ThreeCanvas>` evaluates R3F with `frameloop="never"` and calls `advance()` only on initial mount or `[frame]` changes. Calling `delayRender()` synchronously in `useState` and explicitly calling `advance(performance.now())` inside `useLayoutEffect` right before `continueRender()` guarantees 100% deterministic Frame-0 rendering across single-canvas stills, MP4s, and 9-canvas grids.
- **Depth & Orientation**: Supports `'billboard'`, `'cylindrical-billboard'` (keeps ground impacts upright while turning smoothly on XZ camera azimuth), and `'world'` Euler orientation; uses `depthTest: true, depthWrite: false, alphaTest: 0.015`.

---

## 4. Rendered Deliverables & Visual QA Findings

Implemented all demos and comparisons in [`PixelFxExperiments.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/PixelFxExperiments.tsx), registered in [`index.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx):

| Deliverable | Resolution | Frames / Duration | Wall Time | File Size | Visual Notes |
|---|---|---|---|---:|---|
| [`MinecraftPixelFxComparisonSheet`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/pixelfx-poc/minecraft-pixelfx-comparison-sheet.png) | `1920×1080` | `1f` (`3×3` `16:9`) | `24.83s` | — | Crisp pixel art across all 9 cells; real depth sorting front & back |
| [`PixelFxMeteorTest`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/pixelfx-poc/pixelfx-meteor-test.mp4) | `1280×720` | `150f` (`5.0s` @ `30fps`) | `28.64s` | `1.27 MB` | Hybrid 3D irregular boulder + PixelFX smoke trail & impact burst |
| [`PixelFxExplosionTest`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/pixelfx-poc/pixelfx-explosion-test.mp4) | `1280×720` | `150f` (`5.0s` @ `30fps`) | `24.94s` | `2.19 MB` | Side-by-side A/B/C explosion timing & mushroom plume comparison |
| [`PixelFxWaterTest`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/pixelfx-poc/pixelfx-water-test.mp4) | `1280×720` | `120f` (`4.0s` @ `30fps`) | `21.97s` | `1.30 MB` | Side-by-side A/B/C water cast, depth occlusion & orbit check |
| [`MinecraftPixelFxComparison`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/pixelfx-poc/minecraft-pixelfx-comparison.mp4) | `1280×720` | `270f` (`9.0s` @ `30fps`) | `36.90s` | `5.06 MB` | Master 3-column comparison: Meteor (`0–3s`), Explosion (`3–6s`), Water (`6–9s`) |

### Honest Side-by-Side Comparison (`A · Original 3D` vs `B · PixelFX` vs `C · Hybrid`)

1. **Test 1 — Meteor Strike**:
   - **Original 3D (A)**: Strong 3D mass, shadow, and radial crater, but smooth geometric re-entry cones look stiff and conical compared to animated flames.
   - **PixelFX Only (B)**: Animated pixel comet trail, spark arcs, and smoke dissipation look lively and cohesive with Minecraft voxels — **however**, during flight without a 3D core it casts zero 3D shadow on the floor, its horizontal shockwave ring reads as a flat vertical card cut near ground level, and camera parallax reveals it is a 2D plane.
   - **Hybrid (C — CLEAR WINNER)**: Keeping the faceted 3D irregular boulder provides real weight, floor shadow, and 3D flying shards, while PixelFX replaces artificial additive cones with energetic animated flame/smoke puffs and a snappy contact flash. *(Minor note: a `0.72m` radius boulder covers part of `fire/meteor`'s fiery head during mid-flight, so pairing a slightly tighter rock core with trailing `fire/meteor` / ember sprites reads best.)*
2. **Test 2 — Ground Explosion**:
   - **Original 3D (A)**: Three flat-shaded `icosahedron` spheres + triangle spikes look noticeably boxy and artificial next to B and C.
   - **PixelFX Only (B)**: Massive visual upgrade — sculpted cel-shaded smoke billows, secondary sparks, flying embers, and clean silhouette beat geometric spheres decisively.
   - **Hybrid (C — CLEAR WINNER)**: Combines `explosions/big-explosion`'s hand-crafted pixel fireball & rising mushroom cloud with real 3D flying basalt slabs, dynamic orange point lighting on the character/monolith, and a true perspective ground crater ring. *(Honest limitation observed: `big-explosion` draws a baked horizontal row of ground fires along `y=262`, which reads as a flat horizontal line on the 3D stone floor unless grounded with 3D crater rims.)*
3. **Test 3 — Water Energy Cast**:
   - **Original 3D (A)**: Clean 3D parallax thickness as the camera orbits around `combat-test-caster` and the monolith, though its smooth `TubeGeometry` spline looks slightly plastic/geometric.
   - **PixelFX Only (B)**: Depth sorting behind and in front of both the caster and monolith works properly, and the curling `wave-crash` + crackling droplets look energetic — **however**, during a `±24°` camera orbit, `water/wave-crash` reveals its baked `1px` horizontal surface baseline hovering across the 3D stone floor, and the narrow horizontal `water-jet` sprite reads noticeably flat when viewed obliquely (`comp_water_orbit.png`).
   - **Hybrid (C)**: Pairing the 3D curved aqua `TubeGeometry` spine with crisp PixelFX `water-jet` surge highlights and ground `wave-crash`/`splash` accents works well from front-3/4 angles, though wide camera orbits (`> 30°`) still expose flat ground-line cards on `wave-crash` unless baked baseline pixels are masked or replaced with radial 3D/plane ripples.

---

## 5. Measured RTX 3050 Performance & Memory Findings

Measured **strictly sequentially** on Windows (`16 GB RAM`, NVIDIA RTX 3050 Laptop GPU, `--concurrency=1 --gl=angle --is-production=false`) over 60-frame `1280×720` identical single-viewport runs (`PixelFxBench3D`, `PixelFxBenchSprite`, `PixelFxBenchHybrid`):

| Benchmark (`60f @ 720p`) | Wall Time (Run 1) | Avg ms/Frame | Output Note |
|---|---:|---:|---|
| `PixelFxBench3D` (Geometric 3D Explosion + 16 Shards) | `17.45s` | `291 ms/f` | Negligible GPU texture memory |
| `PixelFxBenchSprite` (PixelFX `big-explosion` + `plasma-explosion`) | `16.59s` | `277 ms/f` | Decodes `3600×3300` (`47.5 MB` RGBA) + `1568×1200` (`7.5 MB` RGBA) |
| `PixelFxBenchHybrid` (3D Shards + Crater + Both PixelFX Sprites) | `17.09s` | `285 ms/f` | Combines full 3D & sprite passes with virtually zero overhead delta |

**Honest Finding**: PixelFX is **NOT magically faster** in Remotion offline rendering (`~277 ms/f` vs `~291 ms/f`, only ~`5%` difference) because Remotion's webpack bundling, `public/` asset copy (`28 MB`), and Chromium/ANGLE frame readback dominate total render time (~`15–18s` fixed overhead per render). Memory-wise, keeping sheets `<= 4096×4096` (`big-explosion` exported at `15fps` = `3600×3300`, `47.5 MB` uncompressed GPU RGBA) is mandatory on an 8 GB VRAM / 16 GB RAM laptop to prevent ANGLE mipmap/texture stalls.

---

## 6. Verification & Integrity Summary

- `npm run check` (`tsc --noEmit`): **Passed** (exit `0`)
- `npm run check:production`: **Passed**
- `npm run check:assets`: **Passed**
- `npm run check:threejs-motion`: **Passed** (`Max ankle error 5.43e-16 m`, `minimum sole 0.0130 m`)
- `ffprobe.exe`: All 4 main MP4s verified `h264`, `1280×720`, `30/1` FPS, exact frame counts (`150f`, `150f`, `120f`, `270f`) and durations (`5.0s`, `5.0s`, `4.0s`, `9.0s`).
- Locked character skin PNGs (`asakura-yuu`, `tachibana-kairyu`, `unnamed-classmate`, `npc-student-01..06`, `combat-test-caster`, `khaslana-test`): **All 11 SHA256 hashes byte-for-byte unchanged**. Zero canonical story files or existing scenes modified.

---

## 7. Recommendations for Dan Heng IL & Phainon Cinematics

**Verdict: Adopt Hybrid VFX (`3D Core Geometry & Lighting + PixelFX Secondary Impact/Trail Accents`). Do NOT replace the core 3D pipeline with pure 2D sprites.**

1. **Phainon — `Foundation: Stardeath Verdict` (`PhainonStardeath1080p`)**:
   - **Keep in 3D**: The `9.2m` irregular dark-basalt hero meteor boulder, 14 plunging rocky meteors, dynamic directional/crater lighting, and 3D displaced basalt floor slabs (essential for dramatic low-angle sky shots and camera motion).
   - **Upgrade with PixelFX**: Replace the Shot 5/6 simple additive cone impact plumes (`StardeathMeteorSystem` / `ApocalypticSkyAndImpact`) and Shot 7 brown `icosahedron` ash canopy chunks with **gold/crimson `big-explosion`** mushroom plumes (`cylindrical-billboard`) and **`fire/meteor` spark/ember bursts** layered on the impact cores — eliminating Shot 7's rigid polygonal smoke spheres while preserving 3D spatial depth.
2. **Dan Heng IL — `Fulgurant Leap` (`FulgurantLeap1to1`)**:
   - **Keep in 3D**: The 22-segment articulated `ArticulatedWaterDragon` (`TubeGeometry` spline), orbital golden rings, and character leaping choreography (essential because the dragon coils in 3D around wide camera sweeps where 2D sprites flatten).
   - **Upgrade with PixelFX**: Layer **`water/splash`** bursts (`"stone": false`) and **`explosions/plasma-explosion`** (aqua/cyan palette) on the 7 contact beats (`FULGURANT_SEVEN_HITS`) and add subtle **`water/water-jet`** highlights along straight dash segments rather than replacing the 3D dragon itself.
3. **Practical Art-Pass Rule Before Production Use**:
   - For ground-contact sprites used under rotating cameras (`big-explosion`, `wave-crash`), strip out wide horizontal 1px floor baseline lines (or mask bottom rows in PixelFX options / alpha cutout) so sprites blend seamlessly into 3D ground ripples and crater rings without revealing rectangular ground lines.
