# Phase 10 Report — Phainon (Khaslana) `Foundation: Stardeath Verdict` High-Fidelity Minecraft Recreation Benchmark

## 1. Verified Reference Source & Timing

- **Primary Reference Video**: [Phainon English Battle Voice Lines](https://www.youtube.com/watch?v=kx3_c64i4PQ) — Channel: `Zenki Ch.`
- **Verified Ability**: **Foundation: Stardeath Verdict** (Enhanced Skill 2 — `Bounce` icon highlighted, top battle banner explicitly displays `Foundation: Stardeath Verdict`, consumes 4 Scourge stacks `7/4 → 3/4`, spoken line *"With this newborn sun, tear open the sky!"*).
  - Strictly isolated from Phainon's Ultimate transformation (*He Who Bears the World Must Burn*), Enhanced Basic ATK (*Creation: Bloodthorn Ferry*), Counter Enhanced Skill (*Calamity: Soulscorch Edict*), and exit finisher.
- **Verified Battle Speed**: **1× normal speed** (Honkai: Star Rail top-right `>>` speed toggle icon is unlit throughout the Clip A window; YouTube playback speed `1.0x`, `1080p60`).
- **Exact Measured Window**: `111.35s` (`1:51.35`) to `118.13s` (`1:58.13`) = **`6.78s`** → **`204` frames @ `30` FPS (`6.80s`)**.
  - Reference-matched runtime was used directly rather than forcing an arbitrary 6.0s or 12.0s cutoff.

---

## 2. Stage A Reference-Aligned 7-Shot Breakdown (`204` frames @ `30` FPS)

| Shot | Frames (`@30fps`) | Time (`s`) | Ref Offset | Camera Composition | Khaslana Pose & Action | Meteors & Environment |
|---|---:|---:|---:|---|---|---|
| **1 — Target Lock & Hand Raise** | `0..38` | `0.00–1.30` | `0.00–1.30s` | High back-left 3/4 behind hovering Khaslana looking toward enemy squad (`z = 9.0m`) | Hovers (`rootY = 1.48→1.62m`); right gold gauntlet poised at side; left dark arm extends then lifts with igniting gold aura | Cracked dark-crimson arena; 3 voxel Tide enemies at `z = 9.0m` |
| **2 — Over-the-Gauntlet Close-Up** | `39..58` | `1.30–1.95` | `1.30–1.95s` | Tight 3/4 close-up past raised right golden gauntlet | Torso twists right (`yaw = 0.44`); right gold gauntlet sweeps across foreground chest; `annoyed` eyes + speech mouth | Rim-lit crimson background gradient |
| **3 — Sun-Halo Arms Wide Spread** | `59..74` | `1.95–2.50` | `1.95–2.50s` | Heroic symmetrical front-facing medium close-up | Throws both arms wide open in sun-herald cruciform stance; full 8-spiked gold halo behind head; maximum wing flare | Dark obsidian wings (`+X`) & gold wings (`-X`) frame left/right |
| **4 — Sky Vortex & Newborn Sun** | `75..112` | `2.50–3.75` | `2.50–3.75s` | Extreme low upward wide tilt (`fov 64→68°`) | Ascends (`rootY = 1.86→2.18m`) arms raised upward near bottom-center | Giant parted crimson/gold storm cloud vortex tears open overhead; colossal `9.2m` rocky meteor core breaks through upper vortex rim (`f=92..112`) |
| **5 — Horizon Barrage & Beam** | `113..145` | `3.75–4.85` | `3.75–4.85s` | Wide battlefield horizon (`z = -8.8m`, `fov 60°`) | Regal airborne command hover watching barrage left-of-center | Cloud ring spans top of frame; central vertical solar beam strikes `[0,0,9.0]` (`f=113..126`), followed by 14 staggered 3D irregular rocky meteors with fiery cones & trailing fragments causing 5 ground bursts + enemy stagger |
| **6 — Colossal Plunge & Shatter** | `146..166` | `4.85–5.55` | `4.85–5.55s` | Low dramatic upward battlefield angle with damped impact recoil | Holds high aerial command hover against blast wind | `9.2m` irregular magma-cracked hero boulder plunges into `[0,0,9.0]` at `f=156`; diagonal golden-white plasma spikes erupt while 8 shattered basalt slabs fly past frame periphery (zero flat whiteout) |
| **7 — Shockwave Dome & Aftermath** | `167..203` | `5.55–6.80` | `5.55–6.80s` | High wide pull-back (`z = -3.4→-5.4m`) | Calm floating follow-through above crater rim | Radial fiery shockwave ring expands across arena (`radius → 24m`), towering crimson-lit ash mushroom canopy rises, glowing molten crater fissures remain while enemies crouch staggered back |

---

## 3. Isolated Character Design & 3D Asset Architecture

### A. Non-Canonical Test Character (`khaslana-test`)
- Generated via [`paint_khaslana_test()`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/generate-minecraft-skins.py) into [`khaslana-test.png`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-skins/khaslana-test.png) (`64×64` RGBA, classic 4px arms, 0 transparent base pixels, `scale: 1.04`).
- Registered solely as an isolated benchmark entry in [`characterV1.ts`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/characterV1.ts) and [`facialExpressions.ts`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/facialExpressions.ts).
- **Asymmetrical UV painting**: Right arm `(40,16)` painted independently as ivory bicep + ornate gold gauntlet; left arm `(32,48)` painted independently as dark midnight-indigo armor + glowing gold solar cracks (no `mirror_box_x` across arms); torso splits ivory/gold-cracked right armor from dark-indigo left armor; pale ivory spiky hair and luminous gold eyes.
- **Voxel Attachments** ([`KhaslanaAttachments.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/KhaslanaAttachments.tsx)): Restrained blocky additions strictly parented via `MinecraftCharacterPose` pelvis/torso/head FK — asymmetrical 5-blade gold (`-X`) and dark-indigo (`+X`) wings, 8-spiked golden sun-halo, palm glow aura, and a floating obsidian-and-gold dark-fantasy greatsword.
  - **Honest Weapon Compromise Note**: In the verified *Honkai: Star Rail* gameplay footage, Khaslana triggers and channels `Foundation: Stardeath Verdict` bare-handed (with golden gauntlet and dark-armored left hand) while levitating. To stay faithful to the reference hand gestures while also fulfilling the requirement for a large dark-fantasy sword silhouette, our voxel greatsword is mounted floating diagonally behind his right flank/hip rather than forcing fake two-handed sword-swing key poses that would diverge from the reference choreography.
- **Motion Generation**: [`retarget-phainon-stardeath.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/retarget-phainon-stardeath.mjs) samples Quaternius CC0 `Idle_Loop` spine/head micro-breathing blended into the 7 reference-timed keyframe beats and 3 enemy stagger tracks → [`phainonStardeathData.ts`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/phainonStardeathData.ts).

### B. 3D Irregular Rocky Meteor & Environment Pipeline
- **Actual 3D Faceted Meteors** ([`StardeathMeteorSystem.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/StardeathMeteorSystem.tsx)):
  - Deterministic ridge + crevice displacement on indexed `IcosahedronGeometry` followed by flat-shaded non-indexed expansion and basalt → crimson ember → molten gold vertex colors, paired with an inset emissive magma core (`0.87×` scale) so glowing cracks shine directly out of geometric canyons. Zero smooth glowing spheres.
  - **3 LOD Tiers**: 1 colossal hero meteor (`detail=3`, `4.6m` radius ≈ `9.2m` diameter — ~5.5× taller than the `1.66m` Minecraft characters), 4 prominent mid-ground barrage meteors (`detail=2`, `1.24–1.75m`), and 10 distant/secondary barrage meteors (`detail=1`, `0.48–0.85m`).
  - **Instanced Debris**: `96`-instance `InstancedMesh` of faceted rock chunks (`detail=0`) trailing behind active meteors and hero shatter. All matrices initialized inside `useLayoutEffect` so Frame 0 never shows uninitialized unit geometry at `[0,0,0]`.
- **Apocalyptic Sky & Impact Destruction** ([`ApocalypticSkyAndImpact.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/vfx/ApocalypticSkyAndImpact.tsx)):
  - Vertex-colored crimson-obsidian sky dome (`95m` radius), exponential horizon fog, dynamic directional meteor lighting + front-right character fill light, `28`-chunk dual-tone parted cloud vortex ring (`y = 23.5m`), `48`-instance falling distant streaks, `40`-instance displaced basalt slabs & Shot 6 periphery-flying foreground rock silhouettes, Shot 5 central beam + sequential bursts, Shot 6 diagonal plasma spikes + glowing crater, and Shot 7 radial shockwave dome + ash canopy.

---

## 4. Honest Visual Comparison vs. Original Reference

| Beat | What Matches the HSR Reference Well | Honest Differences & Stylized Simplifications |
|---|---|---|
| **Shots 1–3 (Caster Prep & Halo Spread)** | Hover posture, left-arm cast raise, over-the-gauntlet close-up twist, asymmetrical gold/dark wings, 8-spiked halo silhouette, front sun-herald wide-open pose, and mouth/eye expression cues align cleanly with `1:51.35–1:53.85`. | HSR uses high-poly draped cloth simulation, anime rim/screen-space bloom shaders, and custom claw fingers; our recreation adheres strictly to rigid Minecraft 4px cuboids and classic pixel textures. |
| **Shot 4 (Sky Vortex & Newborn Sun)** | Low upward framing, tiny winged caster silhouette near bottom-center, parted orange/dark cloud ring overhead, and colossal blazing meteor emerging through the upper vortex rim match Frames 5–6 compositionally. | HSR renders swirling volumetric fluid storm clouds with soft refraction and subtle optical blur; Three.js recreates this with faceted flat-shaded cloud masses and additive solar crack planes. |
| **Shot 5 (Horizon Meteor Barrage)** | Wide battlefield horizon with top-spanning cloud ring, bright central solar beam, 14 staggered diagonally descending meteors, trailing rock chips, and distant streaks read clearly. | HSR stacks dozens of soft alpha-textured embers, speed lines, and directional screen-space streaks (`AdditiveBlending` particles); our version caps instanced streaks (`48`) and fragments (`96`) to control overdraw. |
| **Shots 6–7 (Colossal Plunge & Shockwave Dome)** | `9.2m` irregular dark-crust meteor with blazing molten cracks dwarfs enemies before contact; diagonal impact spikes, flying periphery basalt boulders, molten crater ring, and expanding radial dome/canopy capture Frames 9–12 without degenerating into a blank white screen. | HSR uses multi-frame distortion heatwaves, post-process radial motion blur, and animated crater smoke simulation; our real-time-safe pass uses discrete geometric spikes, crater decals, and faceted dome/smoke chunks. |

---

## 5. Staged Deliverables & Measured Render Performance

Environment: **Windows**, **16 GB RAM**, **NVIDIA RTX 3050 Laptop GPU**, Remotion `--concurrency=1 --gl=angle --is-production=false` (rendered **strictly sequentially**).

| Composition / Artifact | Resolution | Frames / Duration | Wall Time | Avg ms/Frame | File Size (`ffprobe`) | Deliverable Link |
|---|---|---|---:|---:|---:|---|
| `PhainonMotionOnly` (Stage C1 Motion Diagnostic) | `1280×720` | `204f` / `6.80s` @ `30fps` | `33.74s` | `165 ms/f` | `2.18 MB` | [phainon-motion-only.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase10-phainon/phainon-motion-only.mp4) |
| `PhainonMeteorBlockout` (Stage B/C2 Blockout) | `1280×720` | `204f` / `6.80s` @ `30fps` | `34.90s` | `171 ms/f` | `2.57 MB` | [phainon-meteor-blockout.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase10-phainon/phainon-meteor-blockout.mp4) |
| `PhainonStardeath720p` (Stage E 720p QA) | `1280×720` | `204f` / `6.80s` @ `30fps` | `34.37s` | `168 ms/f` | `4.05 MB` | [phainon-stardeath-720p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase10-phainon/phainon-stardeath-720p.mp4) |
| **`PhainonStardeath1080p` (Final Silent H.264)** | **`1920×1080`** | **`204f` / `6.80s` @ `30fps`** | **`41.01s`** | **`201 ms/f`** | **`7.60 MB`** | [phainon-stardeath-1080p.mp4](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase10-phainon/phainon-stardeath-1080p.mp4) |
| `PhainonStardeathSheet` (9-Panel 16:9 Grid) | `1920×1080` | `1f` | `19.89s` | — | — | [phainon-stardeath-contact-sheet.png](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/out/phase10-phainon/phainon-stardeath-contact-sheet.png) |

---

## 6. Technical Limitations & Compromises

1. **No Post-Processing Bloom / Motion Blur Composer**: Rendered cleanly in single-pass `@react-three/fiber` + `ACESFilmicToneMapping` without `@react-three/postprocessing` (`EffectComposer`) so ANGLE WebGL memory stays well below RTX 3050 limits at 1080p (`~41s` render). Energy brightness comes from emissive materials and layered low-opacity additive cones rather than full-frame Gaussian bloom.
2. **Stylized Faceted Clouds vs. Volumetric Fluid Sim**: Parted sky vortex clouds and the Shot 7 ash canopy use faceted `IcosahedronGeometry` clusters (`CLOUD_BILLOWS = 28`, canopy `= 12`) to match crisp voxel/low-poly aesthetics and maintain deterministic evaluation without expensive 3D noise raymarching.
3. **Silent Video Output**: As specified, all benchmark MP4s contain a single H.264 video stream with no synthesized or extracted copyrighted audio.
4. **Enemy Targets**: Enemies are simplified dark-fantasy voxel sentinel figures rather than HSR's copyrighted *Tide-Eroded Blade* creatures.

---

## 7. Verification Results

- **`npm run check`** (`tsc --noEmit`): **Passed** (exit `0`).
- **`npm run check:production`**: **Passed** (`Passed: production compatibility, clip backgrounds, delivery preview clocks, narration/subtitles, silence and CFR timing checks.`).
- **`npm run check:assets`**: **Passed** (`Passed: registered runtime files exist inside public/; voxel media metadata matches delivered files.`).
- **`npm run check:threejs-motion`**: **Passed** (`Passed 900-frame FK/contact, sole-floor, aisle, quaternion and arbitrary-seek checks. Max ankle error 5.43e-16 m; minimum sole 0.0130 m; max root/frame 0.0247 m.`).
- **`ffprobe.exe` Video Stream Verification**: All 4 MP4s verified `codec_name=h264`, `r_frame_rate=30/1`, `nb_frames=204`, `duration=6.800000`, `1280×720` (previews) and `1920×1080` (`phainon-stardeath-1080p.mp4`), zero broken streams.
- **Locked Character Skin SHA256 Integrity**:
  - `asakura-yuu.png`: `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` (unchanged)
  - `tachibana-kairyu.png`: `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` (unchanged)
  - `unnamed-classmate.png`: `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` (unchanged)
  - `npc-student-01..06.png`: all 6 hashes byte-for-byte unchanged
  - `combat-test-caster.png`: `C0BB206876667B6F6C341DB9BAED14815F958B37B52188FED02F149C0D4F0925` (unchanged)
  - `khaslana-test.png` (new non-canonical benchmark asset): `CF81553A50CF48F538094C912AF3518D78EDE419BC04E17385D61B44BC95A830`
