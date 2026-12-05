# Phase 12 Visual QA Notes — Phainon PixelFX Hybrid Wings & Sword Upgrade

- **Branch**: `feat/phase12-phainon-pixel-wings-sword`
- **Preserved Scope**: Existing `phainonStardeathData.ts` blocking (`204` frames @ `30` FPS = `6.80s`), 7-shot camera choreography (`getStardeathCamera`), sky vortex, meteors, environment, `khaslana-test` Character V1 rig/skin, and all existing Phase 10 legacy compositions (`styleVariant="legacy-voxel"`).

---

## 1. Delivered Assets & Compositions

| Asset / Deliverable | Type | Spec / Timing | Output Link |
|---|---|---|---|
| `PhainonPixelGearPreview` | 720p MP4 Preview | `1280×720`, `204` frames @ `30` FPS (`6.80s`) | [phainon-pixel-gear-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/phainon-pixel-gear-720p.mp4) |
| `PhainonWingsSwordAB` | 720p Side-by-Side A/B | `1280×720` (`620×349` true 16:9 panes), `204f` | [phainon-wings-sword-ab-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/phainon-wings-sword-ab-720p.mp4) |
| `PhainonWingsSwordReviewSheet` | 1080p 4×2 Contact Sheet | `1920×1080`, paired Old vs New at `f=18, 48, 63, 88` | [phainon-wings-sword-ab-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/phainon-wings-sword-ab-sheet.png) |
| Shot 1 Review Frame | Extracted Frame | `f=18` (`0.60s`), wing unfold & sentinel dock | [shot1-unfold-f18.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/frames/shot1-unfold-f18.png) |
| Shot 2 Review Frame | Extracted Frame | `f=48` (`1.60s`), close-up sword charge & profile | [shot2-charge-f48.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/frames/shot2-charge-f48.png) |
| Shot 3 Review Frame | Extracted Frame | `f=63` (`2.10s`), sun-halo flare, burst & slash arc | [shot3-flare-f63.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/frames/shot3-flare-f63.png) |
| Shot 4 Review Frame | Extracted Frame | `f=92` (`3.07s`), upward sky vortex wide read | [shot4-wide-f92.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/frames/shot4-wide-f92.png) |
| Shot 5 Review Frame | Extracted Frame | `f=128` (`4.27s`), meteor barrage wide read | [shot5-barrage-f128.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase12-phainon-pixel-gear/frames/shot5-barrage-f128.png) |

---

## 2. Exported PixelFX Sprite Sheets (`public/assets/pixelfx/`)

All 6 sheets passed RGBA transparent-corner checks (`cornerAlpha=0`), stayed well below ANGLE's `4096×4096` limit, and synced into [pixelFxManifest.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/pixelFxManifest.ts):

| Sprite Sheet ID | Source | Sheet Size | Frame Size | Frames / FPS | Mode |
|---|---|---|---|---|---|
| `phainon-wing-gold` | `custom/phainon-wing-gold` | `800×740` | `160×148` | `24` @ `15` FPS | Loop (`1.6s`) |
| `phainon-wing-void` | `custom/phainon-wing-void` | `800×740` | `160×148` | `24` @ `15` FPS | Loop (`1.6s`) |
| `phainon-solar-blade` | `custom/phainon-solar-blade` | `616×576` | `88×192` | `18` @ `15` FPS | Loop (`1.2s`) |
| `phainon-feather-burst` | `holy/feather-burst` (recolored) | `1120×1120` | `160×160` | `46` @ `15` FPS | One-shot (`3.0s`) |
| `phainon-sword-slash` | `melee/sword-slash` (recolored) | `544×416` | `136×104` | `16` @ `20` FPS | One-shot (`0.75s`) |
| `phainon-sword-burst` | `impacts/crit-hit` (recolored) | `864×680` | `216×136` | `19` @ `20` FPS | One-shot (`0.9s`) |

---

## 3. Honest Visual QA Assessment

### What Clearly Improved
1. **Wings feel organic and magical instead of rigid wooden planks**: Replacing the 10 thick rectangular boxes with slender 3D anchor spars plus 3-layer backward-swept PixelFX feather fans (`phainon-wing-gold` on `-X`, `phainon-wing-void` on `+X`) eliminated the stiff fan-of-sticks look. The dark midnight-indigo void wing now has molten-gold spine highlights so it reads crisply against the dark crimson sky in both wide Shots 4–5 and Shot 1.
2. **Dissipating edges & animated energy motion**: Cycling detached feather shards/sparks at the wingtips plus Shot 3 `phainon-feather-burst` shedding make the wings feel alive across holds and camera cuts.
3. **Sword identity & Special-Attack Flare**: Replacing the thick boxy blade with a slim obsidian-gold 3D spine wrapped in crossed `phainon-solar-blade` planes + razor white-gold pixel bevels preserves weapon silhouette without turning into a washed-out bright blob, while the Shot 3 `phainon-sword-slash` crescent + `phainon-sword-burst` crossguard starburst punctuate the sky-tearing release beat cleanly.

### What Still Looks Weak / Angle Limitations
1. **Tight Shot 2 close-up (`f=48`) plane thickness & spine seam**: Under `Shot 2`'s extreme close-up (`fov=34`, near-edge viewing angle along the sword and right wing), the dark 3D central sword spine reads slightly prominently between the two angled pixel blade planes, and a thin slice of the far indigo secondary wing feathers peeks near the right armpit. From Shot 1, Shot 3, and wide Shots 4–5 distance this seam disappears completely.
2. **Shot 3 `feather-burst` puff lobes (`f=63`)**: At `f=63`, `holy/feather-burst` still carries circular smoke/light puff discs behind the wing midsections before clearing into clean floating feathers in Shot 4 (`f=92`).

### Should Either Element Get Another Pass?
- **Wings**: Ready for integration/review; an optional future tweak could replace `holy/feather-burst`'s puffy inner discs with a puffless custom loose-feather emitter if even cleaner feather separation behind Shot 3 shoulders is desired.
- **Sword**: Ready for integration/review; if another close-up pass is ever scheduled specifically for Shot 2, thinning the 3D central obsidian spine further (`0.024m`) or switching its color to dark crimson-bronze (`#4a1418`) would soften that tight-zoom seam.

---

## 4. Verification Summary

- `npm run check` (`tsc --noEmit`): Passed (`0` errors).
- `npm run check:production`: Passed.
- `npm run check:assets`: Passed (`public/assets/pixelfx/` verified).
- `npm run check:threejs-motion`: Passed (`900`-frame rig/contact/seek check).
- `ffprobe`:
  - `phainon-pixel-gear-720p.mp4`: `1280×720`, `30/1` FPS, `204` frames, `6.800000s`.
  - `phainon-wings-sword-ab-720p.mp4`: `1280×720`, `30/1` FPS, `204` frames, `6.800000s`.
- Locked Skins & Story Integrity: Zero modifications to any locked character skin PNGs or canonical story files.
