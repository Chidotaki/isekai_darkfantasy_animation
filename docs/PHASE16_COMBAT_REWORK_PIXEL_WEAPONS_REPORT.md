# Phase 16 — Combat Rework Patch: Softer Organic Motion + Full Pixel-Weapon Presentation

**Repository:** `Chidotaki/isekai_darkfantasy_animation`  
**Branch:** `feat/phase16-combat-rework-pixel-weapons` (from `501cb28`)  
**Compositions:**
- `MinecraftTengenDuelV2MotionOnly720p` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Pass 1 Motion-Only Gate)
- `MinecraftTengenDuelV2Diagnostic720p` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Pass 1 Fixed Side Diagnostic + HUD)
- `MinecraftTengenDuelV2PixelPass720p` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Pass 2 Pixel Weapon Integration)
- `MinecraftTengenDuelV2Final1080p` (`1920×1080`, `300` frames @ `30` FPS = `10.00s`, Pass 3 Final Hybrid 1080p)
- `MinecraftTengenDuelV1vsV2AB` (`1280×720`, `300` frames @ `30` FPS = `10.00s`, Phase 15 Old vs Phase 16 Reworked Split-Screen)
- `MinecraftTengenDuelV2ReviewSheet` (`1920×1080`, `1` frame still, 8-Beat Inspection Sheet)

All original Phase 15 code, timelines, locked character skins, and canonical manuscript files remain completely untouched for true A/B comparison.

---

## 1. What Changed in Character Motion ([build-tengen-duel-v2-timeline.mjs](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-tengen-duel-v2-timeline.mjs))

Instead of tweaking particle timing over Phase 15's stiff keyframing, [tengenDuelV2Data.ts](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/tengenDuelV2Data.ts) reworks body mechanics first and proves them cleanly in Pass 1 (`MinecraftTengenDuelV2MotionOnly720p` + `MinecraftTengenDuelV2Diagnostic720p`) with flat placeholder geometry and zero VFX:

1. **8 Spaced Combat Beats (Down from 15 Crowded Beats)**:
   - Replaced uniform rapid hits with readable exchanges containing **Anticipation (`3–6f`) → Explosive Burst (`2–4f`) → Hit-Stop (`1–3f`) → Physical Force Absorption / Recoil (`4–6f`) → Micro-Recovery Settle (`4–8f`)**:
     - `f=0..37`: Planted asymmetric ready stances (`0..18`), deep compression coil (`19..28`), lean-first dash launch (`29..37`).
     - **`B1` (`f=46..47` hit-stop, `parry_heavy`)**: High cleaver clash → Fighter B drops pelvis (`-0.34m`) & bows torso (`+0.42 rad`) to absorb impact while Fighter A rebounds high (`-1.52 rad`).
     - **`B2a` (`f=76` duck) → `B2b` (`f=88..89` hit-stop, `parry_fast`)**: Fighter B leans torso/head back and drops hips *first* (`f=69..74`), shifts feet *second* (`f=72..76`) with `1.6983m` head clearance, then ripostes low against Fighter A (`0.0001m` contact), pushing Fighter A back `-0.24m`.
     - **`B3` (`f=120..121`, `parry_fast`)**: Diagonal flank step with hip-led turn overshoot → cross-parry → mutual hop onto planted pause (`134..144`).
     - **`B4a` (`P1` deflect `f=160..161`) → `B4b` (`P2` duck `f=172`)**: Crisp crimson projectile deflect (`0.0000m`) followed by torso-first low combat duck (`0.4800m` overhead clearance).
     - **`B5a` (`196`), `B5b` (`212..213` chain whip), `B5c` (`226..227`)**: Asymmetric `16f → 14f` tempo variation with torso counter-twist.
     - **`B6` (`f=262..264` 3-frame hit-stop, `final_clash`)**: Climax mutual coil (`239..253`) → 7f burst convergence → heavy lock → violent airborne recoil & landing skid (`265..288`) → planted finish (`288..299`).
2. **Active Lateral Weight Shift & Hip Twist**: Populated `pelvisOffsetX` (`0.1696 m` total span on A & B) and `pelvisYaw` (`0.6022 rad` on A, `0.5789 rad` on B), which were hardcoded to `0` in Phase 15.
3. **Overlapping Channel Offsets**: Sampled pelvis (`+1.8f` lead), torso (`+0.6f` lead), active weapon arm (`0f`), trailing off-arm (`-2.4f` lag), and head (`-1.8f` lag) asynchronously outside hit-stops so limbs do not arrive simultaneously like mannequins.
4. **Non-Linear Per-Segment Easing & True Hit-Stop**: Added `hold`, `anticipation` (`u^1.85`), `burst` (`u^2.55`), `recoil` (`1-(1-u)^2.9`), and `settle` (damped spring overshoot) easing, plus `mapVisualFrameToMotionTime` freezing both bodies completely across `8` hit-stop hold frames (`max root delta = 0.000000 m`) with subtle `±0.011 rad` arm micro-tremor only.
5. **Foot Planting & Camera Framing ([TengenStyleDuelV2.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/TengenStyleDuelV2.tsx))**: Locked feet across static stance/recovery windows (`maxStaticHoldFootSlide = 0.0001 m/f`) and widened camera framing (`z = -4.05..-5.85`, 5 clean shots, limited shake on `B1, B5b, B6` only) so full-body arcs stay readable.

---

## 2. How Weapons Were Converted to Pixel Style ([generate-pixel-weapons.py](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/generate-pixel-weapons.py), [DuelPixelWeapons.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/DuelPixelWeapons.tsx))

Replaced Phase 15's chunky glossy metallic 3D sword/sickle meshes and metal link boxes with crisp outlined pixel-art sprites stored in `public/assets/pixel-weapons/` (`cornerAlphaMax = 0`, `NearestFilter`, `SRGBColorSpace`):

- **11 Custom Outlined Pixel Sprites**:
  - `pixel-cleaver-idle.png` (`64×24`), `pixel-cleaver-swing.png` (`64×36` golden smear crescent), `pixel-cleaver-clash.png` (`64×28` white-gold clash flare).
  - `pixel-sickle-idle.png` (`56×32`), `pixel-sickle-swing.png` (`56×44` crimson smear extension), `pixel-sickle-clash.png` (`56×36` flash state).
  - `pixel-chain-link.png` (`16×16`), `pixel-chain-whip.png` (`16×16`), `pixel-crimson-wave.png` (`64×48`), `pixel-shockwave-ring.png` (`96×96`), `pixel-debris-tile.png` (`16×16`).
- **Single-Plane Blade-Axis Alignment (`AxialPixelBlade`)**: Initial Pass 2 testing with 3 crossed `±0.50 rad` planes split curved sickles and smears into double "clamshell" silhouettes. Replacing crossed planes with a single crisp sprite rolling strictly around the blade's local `+Z` length axis toward the camera (`Math.atan2(cx >= 0 ? cy : -cy, Math.abs(cx))`) eliminated doubling, prevented edge-on vanishing, and preserved `0.0004m` blade contact accuracy.
- **Velocity & Hit-Stop Texture Swapping**: Fixed `usePixelWeaponTexture` to resolve `entry.image` synchronously during render (eliminating a 1-frame React state lag across `idle`/`swing`/`clash` switches), pairing baked per-frame tip speeds (`tipSpeedAR/L/BR/BL`) and `isHitStop` flags with short translucent trailing weapon smears in Pass 3 (`pixel-final`).
- **Stylized Pixel Chain & Pixel-First VFX ([DuelCombatVfxV2.tsx](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/DuelCombatVfxV2.tsx))**: Replaced heavy steel links with `12` billboarded pixel link rings (`DuelPixelChain`) swapping to gold whip links during fast swings; tightened slash trails (`opacity: 0.86`) and spark bursts so neither fighter's face or silhouette is blown out; and replaced 3D climax clutter with `pixel-crimson-wave.png` projectiles, a flat jagged `pixel-shockwave-ring.png` floor blast, and `24` billboarded `pixel-debris-tile.png` shards.

---

## 3. Numerical Validation & Verification Suite Results

Executed cleanly after the final code edit:

| Check / Script | Scope & Key Measured Outputs | Result |
| --- | --- | :---: |
| `npm run check` | TypeScript (`tsc --noEmit`) | **Passed** (`exit 0`) |
| `npm run check:production` | Production manifests, backgrounds, silence & CFR checks | **Passed** |
| `npm run check:assets` | Public runtime file & voxel asset metadata checks | **Passed** |
| `npm run check:threejs-motion` | Core 900-frame FK/contact suite (`max ankle error 5.43e-16 m`) | **Passed** |
| `node scripts/validate-tengen-duel.mjs` | Phase 15 untouched regression check (`maxBladeContactDist = 0.0397 m`) | **Passed** |
| `node scripts/validate-tengen-duel-v2.mjs` | Phase 16 300f: `maxBladeContactDist = 0.0004 m`, `minSoleY: A=-0.0001 m, B=-0.0001 m`, `minTorsoSeparation = 1.2155 m`, `maxChainStretchRatio = 0.9595`, `minChainBodyClearance = 0.3000 m`, `maxStaticHoldFootSlide: A=0.0001 m/f, B=0.0001 m/f`, `pelvisOffsetX span = 0.1696 m`, `pelvisYaw span = 0.6022/0.5789 rad`, `hitStopHoldFrames = 8` (`root delta = 0.000000 m`) | **Passed** |

`git status --short` confirmed zero modifications to Phase 15 files, locked skins, or canonical story files.

---

## 4. RTX 3050 Sequential Render Timings & `ffprobe` Stream Audit

All renders ran sequentially (`--concurrency=1 --gl=angle --is-production=false`) on Windows + NVIDIA RTX 3050:

| Deliverable | Composition | Resolution / Format | Render Time | File Size | `ffprobe` Stream |
| --- | --- | :---: | :---: | :---: | --- |
| Pass 1 Motion-Only | `MinecraftTengenDuelV2MotionOnly720p` | `1280×720`, `300f` @ `30` FPS | `59.34s` | `4,080,834` B (`~3.89 MiB`) | `h264`, `1280×720`, `30/1`, `10.000s` |
| Pass 1 Diagnostic | `MinecraftTengenDuelV2Diagnostic720p` | `1280×720`, `300f` @ `30` FPS | `57.87s` | `1,960,511` B (`~1.87 MiB`) | `h264`, `1280×720`, `30/1`, `10.000s` |
| Pass 2 Pixel Weapons | `MinecraftTengenDuelV2PixelPass720p` | `1280×720`, `300f` @ `30` FPS | `64.11s` | `5,978,980` B (`~5.70 MiB`) | `h264`, `1280×720`, `30/1`, `10.000s` |
| Pass 3 Final Hybrid | `MinecraftTengenDuelV2Final1080p` | `1920×1080`, `300f` @ `30` FPS | `80.05s` | `10,963,149` B (`~10.46 MiB`) | `h264`, `1920×1080`, `30/1`, `10.000s` |
| Old vs Reworked A/B | `MinecraftTengenDuelV1vsV2AB` | `1280×720`, `300f` @ `30` FPS | `71.31s` | `10,632,238` B (`~10.14 MiB`) | `h264`, `1280×720`, `30/1`, `10.000s` |
| 8-Beat Review Sheet | `MinecraftTengenDuelV2ReviewSheet` | `1920×1080` PNG still | `32.14s` | PNG still | — |

---

## 5. Honest Visual QA & Remaining Limitations

All 10 Pass 1 frames, 6 Pass 2 frames, 8 Pass 3 `1080p` frames, 4 V1-vs-V2 A/B frames, and the 8-beat Review Sheet were directly inspected via `read_file`:
- **Verified Improvements**: Side-by-side frames (`ab-f046`, `ab-f076`, `ab-f160`, `ab-f263`) show clear gains over Phase 15: stronger anticipation coils, visible post-parry crouch absorption (`p3-f053`), wider readable camera framing, zero whiteout spheres blocking Fighter B's face (`ab-f046`), crisp outlined pixel blades swapping dynamically between idle/swing/clash states, and unified pixel ground shockwave (`p3-f263`) + flying pixel tiles (`p3-f286`).
- **Remaining Limitations (Observed Honestly)**:
  1. **Low Back-Swing Floor Grazing (`p3-f028`)**: At deep compression coil (`f=28`), Fighter A's drawn-back R-cleaver (`cleaverSwing`) visual smear rim grazes close to the slate floor plane (`y ≈ 0`) while his soles stay grounded at `-0.0001 m`.
  2. **Pixel Chain Link Connectors**: `DuelPixelChain` pairs square billboarded `pixel-chain-link.png` nodes with thin dark 3D `boxGeometry` struts; at close quarters (`p3-f046`, `p3-f263`), those straight struts between square pixel rings still read slightly segmented compared to interlocked hand-drawn chain loops.
  3. **Cubic Arm Rig Constraints**: Standard Minecraft `4×12×4` box arms still lack elbow bend or forearm twist sub-joints, so wide sweeping curves continue to rely on torso/hip twist, axial blade roll, and PixelFX slash crescents.

---

## 6. Deliverables & Inspection Links

- **Pass 1 — Motion-Only (`720p`):** [pass1-motion-only-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/pass1-motion-only-720p.mp4)
- **Pass 1 — Fixed Diagnostic (`720p`):** [pass1-diagnostic-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/pass1-diagnostic-720p.mp4)
- **Pass 2 — Pixel Weapon Integration (`720p`):** [pass2-pixel-weapons-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/pass2-pixel-weapons-720p.mp4)
- **Pass 3 — Final Hybrid (`1080p`):** [pass3-final-hybrid-1080p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/pass3-final-hybrid-1080p.mp4)
- **Side-by-Side Comparison (`720p`):** [v1-vs-v2-comparison-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/v1-vs-v2-comparison-720p.mp4)
- **8-Beat Contact Sheet (`1080p` PNG):** [tengen-duel-v2-review-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/tengen-duel-v2-review-sheet.png)
- **Extracted `1080p` Frames & A/B Stills:** [frames/](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/frames) · [ab-frames/](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase16-combat-rework/ab-frames)
