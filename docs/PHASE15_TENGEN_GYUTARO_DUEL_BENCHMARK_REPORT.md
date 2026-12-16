# Phase 15 (Phase 10 Benchmark) — Tengen vs Gyutaro Minecraft Combat Benchmark

**Repository:** `Chidotaki/isekai_darkfantasy_animation`  
**Branch:** `feat/phase15-tengen-gyutaro-duel-benchmark` (from `db1f273`)  
**Compositions:**
- `MinecraftTengenStyleDuelTest` (`1920×1080`, `300` frames @ `30` FPS = `10.00s`, Final 1080p PixelFX Hybrid MP4)
- `MinecraftTengenStyleDuelTest720p` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Stage D VFX Preview)
- `MinecraftTengenDuelMotionOnly720p` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Motion-Only Quality Gate)
- `MinecraftTengenDuelDiagnostic720p` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Fixed Side Diagnostic Camera + Beat HUD)
- `MinecraftTengenDuelReviewSheet` (`1920×1080`, `1` frame still, 8-Beat Inspection Contact Sheet)

**PixelFX Attribution:** Custom & recolored PixelFX combat sprites exported from the MIT-licensed [`patch-gg/pixelfx`](https://github.com/patch-gg/pixelfx) engine in `D:\AnimationEngineProject\out\pixelfx-lab`.

---

## 1. Reference Research & Structural Breakdown

Before authoring poses, a live YouTube reference inspection was completed via headless browser on `https://www.youtube.com/watch?v=tYTMynYPsRg` (*"Tengen vs Gyutaro FULL FIGHT (Demon Slayer) 8k 60fps"*, channel `Tuifir`, `3:10` — note: fan 60fps interpolated/trimmed edit of *Demon Slayer* Entertainment District Arc Ep. 10, as no official Crunchyroll clip appeared in VN search results).

Twelve inspected player timestamps defined the choreography rhythm, camera grammar, and dual-wield silhouette language (original Minecraft assets only; zero copyrighted footage/assets/audio used):
- **Preparation & Stances (`0:19`, `0:38`, `0:57`)**: Crimson-aura predatory crouch (`0:19`), dual notched broad cleavers bridged by a taut over-shoulder chain (`0:38`), and low-centered pre-sprint coil (`0:57`).
- **Sprints, Whip Arcs & Sparks (`1:31`, `1:36`, `1:41`)**: Extreme low diagonal sprint lean (`1:31`), close-up upward broad-cleaver whip arc (`1:36`), and side-on metal clash with a dead-center starburst (`1:41`).
- **Zero-Distance Barrage, Back-Arch Counter & Climax (`1:51`, `1:56`, `2:06`, `2:26–2:41`)**: Rear-3/4 golden vs crimson barrage (`1:51`), overhead chain whip + low back-arch evade (`1:56`), chest-to-chest blade lock (`2:06`), and final spherical shockwave + smoky fiery separation (`2:26–2:41`).

---

## 2. Two Original Experimental Combat Fighters (Canonical Skins Untouched)

Two new experimental `64×64` RGBA skins were added in [generate-minecraft-skins.py](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/generate-minecraft-skins.py), exported to `public/assets/voxel-skins/`, synced into [voxelSkinData.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/voxelSkinData.ts), and registered in [characterV1.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/characterV1.ts) and [facialExpressions.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/facialExpressions.ts):

| Fighter ID | Aesthetic Inspiration | Scale | Resolution & Integrity | SHA-256 |
| --- | --- | :---: | --- | --- |
| [`duel-fighter-a.png`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-skins/duel-fighter-a.png) | Twin-cleaver flamboyant shinobi (white headband, navy tunic, exposed biceps, gold gauntlet trim) | `1.08` | `64×64` RGBA, `0` transparent base pixels, `21` unique base colors | `94AA6B73F87E64077B765DC36367E7031EF9F00C9C40A15F40268A28CA69B141` |
| [`duel-fighter-b.png`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-skins/duel-fighter-b.png) | Ferocious twin-sickle demon (pale ash skin, crimson markings, dark jagged cropped hair, black loincloth) | `0.96` | `64×64` RGBA, `0` transparent base pixels, `15` unique base colors | `5A09A757C10953C7553288A1A236C6E9E1EF844E76A6C3E062B061076FD72C7A` |

All locked canonical character skins and canonical story manuscript files remain 100% unmodified (`git status --short` verified zero edits to existing PNGs or story text).

---

## 3. Shared FK Kinematics, Dual-Wield Grips, Dynamic Chain & Blade Contact Solver

- **Wrist Hand Slots**: [MinecraftSkinCharacter.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/MinecraftSkinCharacter.tsx) was extended with `rightHandSlot?: ReactNode` and `leftHandSlot?: ReactNode` mounted at the exact local wrist grip `[0, -9.2 * MC_PX, 0]`.
- **Dual-Wielded 3D Weapons & Dynamic Chain ([DuelWeaponsAndChain.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/DuelWeaponsAndChain.tsx))**:
  - `DuelCleaverSword` (`side: 'R' | 'L'`): Broad flat-shaded notched cleavers (`z = 0.12..1.12 m` in hand local space) with brass handguards and pommel chain rings at `[0, 0.02, -0.15]`.
  - `DuelCurvedSickle` (`side: 'R' | 'L'`): Swept mantis-curved crimson edge blades matching the solver's dual-segment sickle collider.
  - `FighterAConnectingChain`: `16`-link instanced metallic chain (`InstancedMesh`) evaluated per frame by `computeFlexibleChainLinks`, modeling parabolic slack, velocity-lag whip, and deterministic capsule push-out (`>= 0.30 m` torso/head clearance).
- **Shared Kinematics & Trajectory Generator**:
  - [tengenDuelKinematics.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/tengenDuelKinematics.ts): Exact JS mirror of the `MinecraftSkinCharacter` bone hierarchy (`root`, `hipGroup`, `pelvisGroup`, `upperBodyGroup`, `head`, `armR/L`, `forearmR/L`, `thighR/L`, `shinR/L`), plus `closestSegmentDistance`, `closestWeaponPairDistance`, and `computeFlexibleChainLinks`.
  - [build-tengen-duel-timeline.mjs](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-tengen-duel-timeline.mjs): Blends sampled Quaternius `Idle_Loop` and `Sprint_Loop` locomotion with reference-guided 6-phase poses, runs coordinate-descent optimization on all `12` metal contact frames (`E1..E11`), and enforces exact sole-to-floor grounding (`y = 0`) into [tengenDuelData.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/tengenDuelData.ts) (`300` frames, `15` logged combat events `E1..E11`, `2` crimson blade-wave projectiles `P1`, `P2`).

---

## 4. Duel Validation Metrics ([validate-tengen-duel.mjs](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/validate-tengen-duel.mjs))

Executed directly on all `300` frames of `tengenDuelData.ts` after the final build:

| Metric | Observed Measurement | Limit / Threshold | Status |
| --- | --- | --- | :---: |
| **Max Blade-to-Blade / Deflect Distance (`12` hits + `P1`)** | `0.0397 m` (`E10R` double lock; all single parries `<= 0.0004 m`) | `<= 0.0800 m` | Passed |
| **Minimum Evade Clearances (`E2a` f=60, `E5b` f=158)** | `1.5788 m` (`E2a`), `0.4200 m` (`E5b`) | Clean non-clipping | Passed |
| **Minimum Sole-to-Floor Y (`A`, `B`)** | `A = -0.0001 m`, `B = -0.0001 m` | `>= -0.005 m` | Passed |
| **Minimum Torso Separation** | `1.1542 m` | `>= 1.1000 m` | Passed |
| **Max Chain Stretch Ratio** | `0.9193` | `<= 1.0500` | Passed |
| **Minimum Chain-to-Body Clearance** | `0.3000 m` | `>= 0.2500 m` | Passed |
| **Static Hold Max Foot Slide** | `A = 0.0000 m/f`, `B = 0.0000 m/f` | Zero skate on holds | Passed |

---

## 5. Choreography & Camera Staging ([TengenStyleDuel.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/TengenStyleDuel.tsx))

The `10.00s` (`300`-frame) duel spans 6 distinct phases over a 6-shot readable camera language (`getDuelCamera`) inside [DuelArenaNight.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/DuelArenaNight.tsx) (dark nocturnal rooftop slate tiles, distant amber lantern buildings pushed strictly behind `z >= 6.2 m` / `|x| >= 6.8 m`, and moonlight key + warm rim + contact-reactive flash lights):

| Phase | Frames (`Time`) | Choreographed Beats |
| --- | :---: | :--- |
| **1. Standoff & Coil** | `0–35` (`0.00–1.17s`) | Guarded stealth standoff, deep sprint crouch coil, then explosive simultaneous dash closure. |
| **2. First High-Speed Clash** | `36–71` (`1.20–2.37s`) | `E1 (f=45)` airborne opening parry (`0.0004 m`), `E2a (f=60)` deep duck evade (`1.5788 m` clear), `E2b (f=65)` low counter parry (`0.0001 m`). |
| **3. Rapid Blade Exchange** | `72–128` (`2.40–4.27s`) | Fast footwork pivot across roof tiles with `E3 (f=81, 0.0002 m)` and `E4 (f=99, 0.0004 m)` mid-exchange clashes. |
| **4. Crimson Slashes & Dash** | `129–185` (`4.30–6.17s`) | Fighter B whips out flying crimson arcs `P1 (f=140→148)` deflected at `0.0000 m` (`E5a`) and `P2 (f=150→158)` ducked cleanly at `0.4200 m` (`E5b`), followed by gap-closing lunge parry `E6 (f=177, 0.0003 m)`. |
| **5. Musical Score Barrage** | `186–254` (`6.20–8.47s`) | Overhead chain-whip barrage `E7 (f=195)`, `E8 (f=213)`, `E9a (f=229)`, `E9b (f=236)` (`<= 0.0003 m`) escalating into chest-to-chest `E10 (f=248)` twin-blade lock (`0.0376 m` L / `0.0397 m` R). |
| **6. Final Clash & Separation** | `255–299` (`8.50–9.97s`) | Decisive `E11 (f=265, 0.0001 m)` heavy clash detonation, airborne slide recoil, flying voxel debris, smoke trail, and low-guard recovery (`f=290..299`). |

---

## 6. Stage A/B Motion-Only & Diagnostic Camera Gate (Zero VFX)

Before adding any combat VFX, **Pass 1** diagnostic and motion-only renders exposed three clarity issues that were resolved in **Pass 2**:
1. **Stance & Silhouette Contrast**: Early mid-duel poses stood too upright; Pass 2 deepened torso lean, bent knees, raised guard height for overhead parries (`E10`), and lowered duck clearance (`E2a`).
2. **Chain Readability**: Initial thin chain links blended into dark slate shadows; widened links (`0.052 m` pitch/width) with brighter metallic specular + `2.05 m` flexible slack length made every chain whip clearly legible in Pass 2 motion-only renders.
3. **Horizon Contrast**: Re-spaced distant dark roof silhouettes away from torso level and added cool moonlight rim separation.

Pass 2 renders ([tengen-duel-motion-only-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-motion-only-720p.mp4) and [tengen-duel-diagnostic-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-diagnostic-720p.mp4)) passed full frame inspection cleanly before Stage C/D VFX integration.

---

## 7. PixelFX Hybrid Combat Suite ([DuelCombatVfx.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/DuelCombatVfx.tsx))

Six custom-palette combat sprites were exported from `pixelfx-lab` to `public/assets/pixelfx/`, verified with `cornerAlpha = 0`, synced into [pixelFxManifest.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/pixelFxManifest.ts) (`27` total registered sheets) via [sync-pixelfx-manifest.mjs](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/sync-pixelfx-manifest.mjs), and verified cleanly in `MinecraftTengenDuelReviewSheet` and Stage D `720p`/`1080p` renders:

| Effect ID | Sheet Size | Frames / FPS | Role in Scene |
| --- | :---: | :---: | :--- |
| `duel-gold-slash` | `680×520` | `24f` @ `30` FPS | Fighter A sweeping golden cleaver slash arcs (`±0.22 rad` world pitch fix applied after ReviewSheet v1) |
| `duel-crimson-slash` | `680×520` | `24f` @ `30` FPS | Fighter B crimson slash arcs & deflect burst |
| `duel-crimson-reap` | `1104×928` | `43f` @ `20` FPS | Projectile (`P1`/`P2`) wave launch & dissipate rings |
| `duel-blade-parry` | `1000×784` | `31f` @ `30` FPS | Heavy parry & blade-lock starburst anchored at `-0.446 * worldHeight` Y-offset |
| `duel-hit-spark` | `544×320` | `16f` @ `30` FPS | Rapid barrage collision & chain spark accents (`-0.35 * worldHeight` Y-offset) |
| `duel-foot-dust` | `704×720` | `33f` @ `20` FPS | Dash sprints, landing cushions, and aftermath slide plumes |

Paired 3D hybrid elements: swept crimson projectile meshes (`P1`/`P2`), expanding ground shockwave ring on `E11 (f=265)`, afterimage ghost trail on dash (`f=140`), and lateral/rear ballistic debris slabs (`f=266..299`).

---

## 8. RTX 3050 Sequential Render Benchmarks & `ffprobe` Stream Audit

All Remotion renders ran sequentially (`--concurrency=1 --gl=angle --is-production=false`) on Windows + NVIDIA RTX 3050 Laptop GPU:

| Composition | Resolution | FPS / Frames | Render Time | File Size | `ffprobe` Video Stream |
| --- | :---: | :---: | :---: | :---: | --- |
| `MinecraftTengenDuelMotionOnly720p` | `1280×720` | `30` / `300` (`10.00s`) | `42.80s` | `5,231,233` B (`~4.99 MiB`) | `h264`, `1280×720`, `30/1` |
| `MinecraftTengenDuelDiagnostic720p` | `1280×720` | `30` / `300` (`10.00s`) | `38.90s` | `2,215,193` B (`~2.11 MiB`) | `h264`, `1280×720`, `30/1` |
| `MinecraftTengenStyleDuelTest720p` | `1280×720` | `30` / `300` (`10.00s`) | `39.71s` | `7,109,642` B (`~6.78 MiB`) | `h264`, `1280×720`, `30/1` |
| `MinecraftTengenStyleDuelTest` | `1920×1080` | `30` / `300` (`10.00s`) | `49.06s` | `11,755,231` B (`~11.21 MiB`) | `h264`, `1920×1080`, `30/1` |
| `MinecraftTengenDuelReviewSheet` | `1920×1080` | Still (`1f`) | `18.27s` | PNG still | — |

---

## 9. Honest Visual QA & Remaining Limitations

All 8 panels of [tengen-duel-review-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-review-sheet.png) and 9 extracted `1080p` keyframes (`f=12, 45, 60, 140, 148, 158, 213, 248, 265, 290`) were inspected directly after the final build:
- **Verified Strengths**: Dynamic crouched silhouettes, legible silver 16-link chain wrapping without torso clipping, dead-on `P1` deflect (`f=148`), clean `E2a`/`E5b` evades, tight `E10` overhead blade lock (`0.0397 m`), punchy `E11` ground shockwave (`f=265`), and clear post-clash debris separation (`f=290`).
- **Remaining Limitations (Observed Honestly)**:
  1. **Flash Exposure at Peak Parry/Climax (`f=45`, `f=265`)**: Additive starburst glow (`duel-blade-parry`) plus central white-gold bloom sphere at `E11` (`f=265`) slightly blows out Fighter B's pale cheek highlight (`f=45`) and lower-torso/ground contrast directly beneath the climax collision (`f=265`).
  2. **Parry Ground Ring Placement**: `duel-blade-parry` includes both a starburst core and a lower shock ring in its authored sprite sheet, so elevated overhead clashes (`f=45`, `f=248`) show the sprite's circular secondary flare near chest/waist height beneath the blade cross.
  3. **Cubic Arm Rig Constraints**: Standard Minecraft `4×12×4` box limbs lack elbow/wrist twist sub-joints; wide sweeping trajectories rely on shoulder + hip yaw choreography rather than anatomical forearm pronation.

---

## 10. Automated Verification Suite Results (Post-Final Edit)

Executed cleanly after the final edit (`git status --short` clean of any stray tracked changes):
- `npm run check` (`tsc --noEmit`): **Passed** (exit `0`)
- `npm run check:production`: **Passed** (`production compatibility, clip backgrounds, delivery preview clocks, narration/subtitles, silence and CFR timing checks`)
- `npm run check:assets`: **Passed** (`registered runtime files exist inside public/; voxel media metadata matches delivered files`)
- `npm run check:threejs-motion`: **Passed** (`900-frame FK/contact, sole-floor, aisle, quaternion and arbitrary-seek checks`; max ankle error `5.43e-16 m`)
- `node scripts/validate-tengen-duel.mjs`: **Passed** (`ALL DUEL VALIDATION CHECKS PASSED`; `maxBladeContactDist = 0.0397 m`)

---

## 11. Benchmark Comparison: Dan Heng IL vs Phainon V3 vs Tengen vs Gyutaro

| Benchmark Dimension | Dan Heng IL (`Phase 9`, `FulgurantLeap1to1`) | Phainon V3 (`Phase 14`, `PhainonV3Final1080p`) | Tengen vs Gyutaro (`Phase 15`, `MinecraftTengenStyleDuelTest`) |
| --- | --- | --- | --- |
| **Duration / Resolution / `1080p` Time** | `6.00s` (`180f`) · `1920×1080` · `31.35s` | `6.80s` (`204f`) · `1920×1080` · `35.81s` | `10.00s` (`300f`) · `1920×1080` · `49.06s` |
| **Active Rig Complexity** | `1` caster + `22`-segment parallel-transport water dragon + static target | `1` winged caster + PixelFX wings/sword + sky portal + `13` meteors | **2 interactive fighters** + **4 dual-wielded weapons** + **16-link flexible chain** |
| **VFX Pipeline** | Native 3D Three.js additive bursts/lotus/vortex | 3D + PixelFX hybrid (`21` total runtime sheets) | 3D + PixelFX hybrid (`27` total runtime sheets, `6` new melee/impact sprites) |
| **Contact & Spatial Constraint Rigor** | Keyframed leap/hover vs fixed target recoil (`7` hit beats) | Trajectory-locked meteor descent to ground zero (`[0, 0, 9.0]`) | **Shared FK contact solver** across `12` metal clashes + `2` evades + `P1` deflect (`<= 0.0397 m`) |
| **Pipeline Readiness Assessment** | Proved single-character spell choreography & 3D spline creature fidelity | Proved PixelFX hybrid fixes rigid 3D VFX stiffness on large spectacle | **Proved fast, two-character coordinated melee combat works cleanly in Three.js + Remotion** |

### Conclusion
The Three.js + Remotion + PixelFX Hybrid pipeline is mature enough to choreograph and deterministically validate fast two-character melee sword fights—provided clash accuracy is solved through shared forward kinematics (`tengenDuelKinematics.ts`), motion is gated independently of VFX (`MinecraftTengenDuelMotionOnly720p`), and directional PixelFX slash/parry sprites reinforce blade momentum rather than replacing readable body silhouettes.

---

## 12. Deliverables & Inspection Links

- **Final `1080p` Combat MP4**: [tengen-duel-final-1080p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-final-1080p.mp4)
- **Stage D `720p` VFX Preview**: [tengen-duel-vfx-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-vfx-720p.mp4)
- **Motion-Only `720p` Gate**: [tengen-duel-motion-only-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-motion-only-720p.mp4)
- **Diagnostic Camera `720p`**: [tengen-duel-diagnostic-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-diagnostic-720p.mp4)
- **8-Beat Contact Sheet**: [tengen-duel-review-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/tengen-duel-review-sheet.png)
- **Extracted `1080p` Frames**:
  - [01-standoff-f012.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/01-standoff-f012.png)
  - [02-first-clash-f045.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/02-first-clash-f045.png)
  - [03-duck-evade-f060.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/03-duck-evade-f060.png)
  - [04-crimson-launch-f140.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/04-crimson-launch-f140.png)
  - [05-slash-deflect-f148.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/05-slash-deflect-f148.png)
  - [06-chain-whip-f213.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/06-chain-whip-f213.png)
  - [07-double-lock-f248.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/07-double-lock-f248.png)
  - [08-final-clash-f265.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/08-final-clash-f265.png)
  - [09-aftermath-f290.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase15-tengen-duel/frames/09-aftermath-f290.png)
