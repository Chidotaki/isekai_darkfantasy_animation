# Phase 13 Visual QA Notes — Phainon PixelFX Final Wings & Sword Polish (V2 & 1080p)

- **Branch**: `feat/phase13-phainon-pixelfx-final-polish`
- **Preserved Scope**: Existing `phainonStardeathData.ts` blocking (`204` frames @ `30` FPS = `6.80s`), camera choreography (`getStardeathCamera` except the requested Shot 2 sword-framing pull-back), sky vortex, meteors, environment, `khaslana-test` Character V1 rig/skin, and prior `legacy-voxel` & `pixel-hybrid` (v1) compositions for direct comparison.

---

## 1. Rendered Deliverables

| Deliverable | Spec | Output Link |
|---|---|---|
| `PhainonPixelGearFinal1080p` (Full Final 1080p) | `1920×1080`, `204` frames @ `30` FPS (`6.80s`) | [phainon-pixelfx-final-1080p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/phainon-pixelfx-final-1080p.mp4) |
| `PhainonPixelV1vsV2AB` (Short V1 vs V2 A/B MP4) | `1280×720`, `115` frames @ `30` FPS (`3.83s`, Shots 1–4) | [phainon-pixelfx-v1-vs-v2-ab-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/phainon-pixelfx-v1-vs-v2-ab-720p.mp4) |
| `PhainonPixelV1vsV2Sheet` (4×2 Paired Review Sheet) | `1920×1080`, `f=8, 48, 61, 90` | [phainon-pixelfx-v1-vs-v2-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/phainon-pixelfx-v1-vs-v2-sheet.png) |
| Shot 1 Fold (`f=6`) & Unfold (`f=26`) | `1920×1080` extracted frames | [1080p-shot1-fold-f06.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot1-fold-f06.png) / [1080p-shot1-unfold-f26.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot1-unfold-f26.png) |
| Shot 2 Full Sword Framing (`f=48`) | `1920×1080` extracted frame | [1080p-shot2-sword-f48.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot2-sword-f48.png) |
| Shot 3 Trajectory Sweep (`f=61`, `f=64`) | `1920×1080` extracted frames | [1080p-shot3-sweep-f61.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot3-sweep-f61.png) / [1080p-shot3-settle-f64.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot3-settle-f64.png) |
| Shot 4 (`f=92`), Shot 5 (`f=128`), Shot 7 (`f=184`) | `1920×1080` extracted frames | [1080p-shot4-wide-f92.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot4-wide-f92.png) / [1080p-shot5-barrage-f128.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot5-barrage-f128.png) / [1080p-shot7-aftermath-f184.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase13-phainon-final-polish/frames/1080p-shot7-aftermath-f184.png) |

---

## 2. Verification Against All 10 Polish Priorities

1. **Reduced excessive small glowing particles in the wings**: Cut drifting wingtip particles from 18 per wing (`p.dot` + `p.glow`) down to 4 crisp pixels and 1 subtle spine glint per loop, plus replaced the `46`-frame smoky/sparkly `holy/feather-burst` with a puffless `9`-feather `phainon-wing-shed-v2` sheet.
2. **Stronger layered-feather silhouette**: Rendered all feathers at solid alpha (`a = 1.0`, `hot = 0`) in `phainon-wing-gold-v2` and `phainon-wing-void-v2`, eliminating the internal Bayer dither black/white speckles present in v1 and widening primary/secondary/covert vanes with dark shadow tier edges.
3. **Preserved blue & gold wing palette**: Maintained asymmetric `-X` solar gold/amber and `+X` deep sapphire/midnight-indigo plumage with molten-gold leading-edge spine highlights.
4. **Improved wing articulation**: Added distinct Shot 1 tucked-to-open unfold (`f=2..34` with subtle overshoot), Shot 2 poised back-sweep + pre-flare anticipation (`f=48..57`), Shot 3 explosive flare + `2.5`-frame lagged secondary tier follow-through, Shot 5 rhythmic barrage pulse, and Shot 6 meteor impact recoil (`f=156..170`).
5. **Strengthened main sword blade silhouette**: Built `phainon-solar-blade-v2` with a bolder broadsword belly, notched ricasso collar, crisp `2px` razor cutting edge, segmented obsidian fuller runes, and co-planar front/back sprite faces laminated onto a thin tapered crimson-obsidian 3D core with a subtle perpendicular edge fin.
6. **Reduced sword/wing overlap & removed ghost blade**: Removed the detached `cylindrical-billboard` sword aura sprite that produced a rogue vertical spear behind Khaslana in v1, and positioned the greatsword slightly forward/outward (`+Z`, `-X`) clear of the backward-swept right wing.
7. **Adjusted Shot 2 sword close-up framing**: Pulled Shot 2's camera slightly wider and left-centered (`fov 42→39`) and rotated the greatsword (`rotY: -0.52`) so the pommel, grip, crossguard, solar core gem, and broad ornate blade face are clearly visible alongside Khaslana's right gauntlet. *(Honest note: at mid-Shot-2 `f=48`, the very top ~5% spearpoint tip slightly touches the top border of the 16:9 frame while leaving the full crossguard, fuller, and blade body cleanly framed.)*
8. **Trajectory-matched sword trails**: During the `f=58..66` outward sweep (`rotZ: -0.34 → +1.34 rad`), `PhainonPixelSwordV2` renders two exact lagged blade afterimages (`frame - 1` and `frame - 2`) from `getSwordPose()`, and mounts `phainon-sword-slash` in the un-rotated sweep pivot so the crescent follows the actual blade tip arc.
9. **Visual coherence across camera changes**: Verified across all 7 camera cuts (`Shot 1` back-3/4, `Shot 2` close-up, `Shot 3` front, `Shot 4` low upward, `Shot 5` wide barrage, `Shot 7` high aftermath) with zero edge-on disappearing slabs or awkward gaps.
10. **Crisp PixelFX without flat sticker look**: Kept `NearestFilter` pixel crisping combined with multi-tiered `world`-space wing angles, 3D wing-root spars, and laminated 3D greatsword geometry.

---

## 3. Verification Suite

- `npm run check` (`tsc --noEmit`): Passed (`0` errors).
- `npm run check:production`: Passed.
- `npm run check:assets`: Passed (`16` PixelFX sheets registered in [pixelFxManifest.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/pixelFxManifest.ts)).
- `npm run check:threejs-motion`: Passed (`900`-frame rig/contact/seek check).
- `ffprobe`:
  - `phainon-pixelfx-final-1080p.mp4`: `1920×1080`, `30/1` FPS, `204` frames, `6.800000s`.
  - `phainon-pixelfx-v1-vs-v2-ab-720p.mp4`: `1280×720`, `30/1` FPS, `115` frames, `3.833333s`.
- Locked Skins & Story Integrity: Zero modifications to any locked character skin PNGs or canonical story files.
