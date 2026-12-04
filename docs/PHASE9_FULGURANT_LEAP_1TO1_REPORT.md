# Phase 9 Report — Dan Heng IL `Fulgurant Leap` 1:1 Minecraft Recreation Test

**Branch:** `feat/phase9-fulgurant-leap-recreation`
**Date:** 2026-12-05
**Composition:** `FulgurantLeap1to1` (`1920×1080`, `30` FPS, `180` frames, `6.000s` — matching exact `1×` reference duration)

---

## 1. Exact Reference Identification & Verified Timestamps

- **Reference Video:** `https://www.youtube.com/watch?v=N3MLz93jrB4` — *"Dan Heng IL Gameplay Showcase All Animations (Idle, Skill & Ultimate) | Honkai: Star Rail"* (Channel: `Andryh The Weeb`, total duration `2:06`, played at **1× normal speed**).
- **Verified Ability Separation (Directly Inspected via Browser Frame Scrubbing):**
  - Normal Basic ATK (*Beneficent Lotus*): `1:18 – 1:21`
  - 1-SP Enhanced Basic ATK (*Transcendence*): `1:25 – 1:29`
  - 2-SP Enhanced Basic ATK (*Divine Spear*): `1:34 – 1:39`
  - Skill Enhancement Stance (*Dracore Libre*, 3-stack power-up): `1:40 – 1:42.5`
  - **TARGET — 3-SP Enhanced Basic ATK (*Fulgurant Leap*, 7-hit Blast):** **`1:42.8 – 1:48.8` (`6.00 seconds`, `180` frames @ `30 FPS`)**
  - Ultimate (*Azure's Aqua Ablutes All*, excluded): `1:53 – 2:04`

---

## 2. Frame-by-Frame Reference Breakdown & Pose Storyboard

| Shot | Reference Time | Recreation Time (Frames) | Observed Reference Action & Camera | Minecraft Recreation Execution |
| :--- | :---: | :---: | :--- | :--- |
| **Shot 1: Activation Close-Up** | `1:42.8–1:43.7` | `0.00–0.90s` (`0–26`) | Tight Dutch-tilted portrait; black/gold orb beside cupped palms; spiky cyan dragon-mantle + thin gold shoulder arc. | `fov 34→31°`, `roll -0.15→-0.18 rad`; cupped hands draw inward around obsidian-and-gold orb; cyan dragon-mantle ribbons & gold arc halo. |
| **Shot 2: Initial Water Burst** | `1:43.7–1:44.3` | `0.90–1.50s` (`27–44`) | Rear 3/4 wide combat shot; sweeping arm release; spiky cyan burst on target + horizontal gold streaks. | `fov 46°` rear 3/4 left; sweeping cast toward `+X` (`f=30, 39` bursts); radiating cyan water cones + 3 horizontal gold streaks. |
| **Shot 3: Dragon Pool Dive & Coil** | `1:44.3–1:45.15` | `1.50–2.35s` (`45–70`) | Side/3-4 medium-wide; profile stance directing attack; cyan water dragon plunges into glowing circular pool and coils upward; flat gold ink-wash clouds. | Profile stance left (`x=-2.38`, `armL` extended); circular cyan pool beneath target + **22-segment `ArticulatedWaterDragon`** diving & coiling upward + 3 flat gold clouds (`f=54, 64`). |
| **Shot 4: Front Hand Seal** | `1:45.15–1:45.7` | `2.35–2.90s` (`71–86`) | Sudden symmetrical front close-up; intense gaze + upright palm seal beside face; white/cyan petals swirl upward. | Front close-up `fov 30°`; clear gaze + vertical left palm seal offset cleanly beside face (`armL = [-2.10, -0.06, 0.22]`); 24 rising instanced petals. |
| **Shot 5: Leap & Water Lotus** | `1:45.7–1:46.35` | `2.90–3.55s` (`87–106`) | Camera whip into low-angle wide shot; high airborne bent-knee leap upper-left; huge multi-petaled glowing water lotus erupts from floor. | Whip roll (`-0.08→+0.04`), `fov 48°`; `root.y -> +0.98m` airborne bent-knee leap; 16-petal two-tier cyan-white blooming lotus + central spire (`f=96`). |
| **Shot 6: Vortex & Golden Rings** | `1:46.35–1:47.55` | `3.55–4.75s` (`107–142`) | Low-angle hero shot; iconic one-legged hovering poise left; towering vertical water-dragon vortex + twin tilted rotating golden rings. | Hero shot `roll +0.06 rad`, `fov 47°`; iconic one-legged hover (`rootY=0.28m`, `thighR=-0.94, kneeR=1.28`, vertical seal); 5.1m translucent vortex + **2nd `ArticulatedWaterDragon`** coiling UP + **2 counter-rotating golden arcs** (`f=122`). |
| **Shot 7: Shatter & Recovery** | `1:47.55–1:48.8` | `4.75–6.00s` (`143–179`) | Radial white-cyan energy shatter across arena; graceful touch-down back to neutral idle holding orb. | `f=143` (`4.767s`) radial flash + 84 white-cyan shatter wisps + peak `-0.48 rad` recoil; soft touch-down (`rootY -> 0.00m`, `minFootY = -0.049mm`) holding floating black/gold orb. |

---

## 3. Articulated Animated Dragon & Stage A Verification

- **Dragon Rig (`src/threejs/vfx/ArticulatedWaterDragon.tsx`):** Built an original 22-segment spline-driven Eastern water dragon using twist-free **parallel-transport quaternion propagation** (`initialLookRotation` + incremental `setFromUnitVectors`), sculpted snout & opening lower jaw with luminous throat core, twin branching antler-like horns, dual animated 4-segment whiskers, serrated dorsal water-fin ridge, 4 wispy claw limbs, and tapered flowing tail fins.
- **Standalone Dragon Preview (`out/fulgurant-leap/dragon-model-preview.mp4`):** Verified close-up head/horn/jaw detail (`0–1.2s`) and full-body figure-8 undulating spline flight (`1.2–3.0s`) with zero gimbal flips or segment gaps (tail cone attach tightened cleanly after initial inspection).
- **Stage A Fixed Full-Body Motion Diagnostic (`out/fulgurant-leap/fulgurant-leap-motion-only.mp4`):** Inspected all 6.00 seconds on a fixed `42°` camera before adding VFX. Verified clear silhouette transitions (cupped orb → extended profile direct → front hand seal → `+0.98m` airborne bent-knee leap → one-legged hover poise → grounded recovery).

---

## 4. Reference-vs-Recreation Comparison (Honest Assessment)

| Criterion | Match Assessment | Where Recreation Matches | Where It Differs / Simplified for Minecraft |
| :--- | :---: | :--- | :--- |
| **1. Character Pose & Timing** | **Strong Match (`~85%`)** | All 7 key poses and exact `6.00s` rhythm match the 1× reference: cupped orb, profile direct, symmetrical seal, high airborne leap, iconic one-legged hover, and orb idle recovery. | Rigid 4×12×4 cuboid arms/legs omit finger mudras, wrist twists, and elbow bending (handled cleanly via torso yaw and shoulder offsets so Shot 1 & Shot 4 faces remain readable). |
| **2. Camera Composition** | **Strong Match (`~90%`)** | Reproduced Shot 1 Dutch close-up, Shot 2 rear 3/4, Shot 3 profile+pool wide, Shot 4 front close-up, Shot 5 low whip leap/lotus, Shot 6 hero vortex angle, and Shot 7 shatter/recovery. | Cuts are crisp deterministic cuts without post-process motion-blur smears on Shot 5's whip pan. |
| **3. Dragon Scale & Silhouette** | **Strong Match (`~80%`)** | Large multi-segment cyan water dragon with recognizable horns, snout, whiskers, serrated dorsal fins, claws, and undulating tail spanning ~4m across pool & vortex. | Built from faceted translucent cylinders/cones/boxes matching Minecraft voxel aesthetic rather than high-poly PBR sculpted scales & translucent membrane shaders. |
| **4. Dragon Movement** | **Good Match (`~80%`)** | Smooth dive into circular pool, upward recoil splash (Shot 3), and continuous vertical spiral up the roaring Shot 6 vortex column with twist-free parallel transport. | Slight geometric spacing visible between tight spiral segments vs continuously skinned organic mesh deformation. |
| **5. Energy Patterns** | **Good Match (`~75%`)** | Floating black/gold orb, cyan dragon mantle, spiky bursts, gold streaks & clouds, giant two-tier water lotus, towering vortex with twin golden rings, and radial shatter wisps. | Clean Three.js additive rings/cones/ribbons replace custom Star Rail UV-distortion shaders, screen-space refraction, and stylized painted 2D fish/cloud textures. |
| **6. Effect Timing & 7-Hit Recoil** | **Strong Match (`~90%`)** | All 7 hits (`f=30, 39, 54, 64, 96, 122, 143`) synchronize target recoil, impact flash, and orb/vortex transitions frame-for-frame. | Single training target block recoils cleanly instead of multiple enemy hitstop/UI damage popups. |
| **7. Impact Intensity** | **Good Match (`~75%`)** | Multi-tier target recoil (`-0.48 rad`), radial 84-shard shatter, shockwave ring, and dynamic lighting communicate weighty climax without washing out the character. | No full-screen post-processing bloom/chromatic aberration/hitstop freeze frames (kept off for clean hardware determinism). |

---

## 5. Technical Limitations Observed

1. **No custom screen-space distortion / HDR bloom pipeline:** Relying strictly on native Three.js additive blending keeps GPU cost tiny on an RTX 3050 / 16 GB RAM laptop, but multi-layer overlapping cones (`Shot 5` lotus, `Shot 6` vortex) must stay at carefully tuned opacity (`0.24–0.56`) to avoid washing out into solid white.
2. **Discrete cuboid joints vs high-poly cloth/sleeves/hair:** Without skinned sleeves, coat tails, or flowing long hair strands, silhouette dynamism relies purely on limb, torso, jump, and dragon/mantle motion.
3. **Segment discretization vs skinned spine:** The 22-segment dragon with parallel transport handles dives and coils smoothly without gimbal flips, though a custom procedural `BufferGeometry` skinned spine would give even smoother organic curvature at extreme close-ups.

---

## 6. Performance & Verification Results

- **Hardware / Flags:** Windows, 16 GB RAM, RTX 3050 Laptop GPU, `--concurrency=1 --gl=angle --is-production=false`.
- **Render Wall Times:**
  - `FulgurantLeap1to1Preview720p` (`1280×720`, 180 frames): **`28.11s`**
  - `FulgurantLeap1to1` (`1920×1080`, 180 frames, CRF-18): **`31.35s`** (`4.9 MB`)
- **`ffprobe` Stream Audit:**
  - `out/fulgurant-leap/dragon-model-preview.mp4`: `h264`, `1280×720`, `30/1` CFR, `90` frames, `3.000000s`, `0` audio streams.
  - `out/fulgurant-leap/fulgurant-leap-motion-only.mp4`: `h264`, `1280×720`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/fulgurant-leap/fulgurant-leap-720p.mp4`: `h264`, `1280×720`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - `out/fulgurant-leap/fulgurant-leap-1to1-1080p.mp4`: `h264`, `1920×1080`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
- **Locked Skin SHA256 Integrity (Unchanged):**
  - `asakura-yuu.png`: `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` (**MATCH**)
  - `tachibana-kairyu.png`: `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` (**MATCH**)
  - `unnamed-classmate.png`: `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` (**MATCH**)
  - `combat-test-caster.png`: `C0BB206876667B6F6C341DB9BAED14815F958B37B52188FED02F149C0D4F0925` (**MATCH**)
- **Automated Checks:** `npm run check`, `npm run check:production`, `npm run check:assets`, and `npm run check:threejs-motion` all **PASSED**.
