# Tachibana Kairyū — Blockbench Animation Workflow Evaluation

**Branch:** `feat/kairyu-blockbench-animation-test`  
**Character:** Tachibana Kairyū (**Character Design V1 — Locked**, unchanged 64×64 skin, classic Minecraft proportions, concealed neck & knee joints)  
**Baseline Compared Against:** Kairyū V5 Procedural Turn (`evaluateSteppingTurn90`)

---

## 1. Verified Blockbench Installation & Access (Honest Audit)

- **Executable Located:** `C:\Users\ASUS\AppData\Local\Programs\Blockbench\Blockbench.exe`
- **Verified Version:** `5.2.4` (`5.2.4.0`, Electron desktop build with `resources\app.asar`)
- **GUI / CLI Automation Capability:**
  - **GUI Access:** **None** from this terminal/code agent environment (no OS desktop mouse/keyboard automation over native Windows Electron windows).
  - **Native CLI Export:** **Unsupported.** Blockbench 5.2.4 is a GUI desktop/web application with no built-in headless CLI flag to batch-convert `.bbmodel` to `.glb`/`.gltf`.
  - **Supported Programmatic Interface:** Blockbench's native `.bbmodel` project file is an open, documented JSON format. We can author and edit valid `.bbmodel` files directly in code, compile them deterministically to glTF 2.0 `.glb` via Three.js `GLTFExporter`, and hand the exact `.bbmodel` to a human animator to open in Blockbench 5.2.4 for interactive timeline polishing and GUI glTF export.

---

## 2. Model Format Compatibility Findings

| Blockbench Format | Timeline Animation | glTF / GLB Animation Export | Verdict for This Pipeline |
|-------------------|--------------------|-----------------------------|---------------------------|
| **Generic Model (`"free"`)** *(used here)* | Full bone hierarchy + position/rotation/scale keyframes (`linear`, `catmullrom`, `bezier`) | **Supported natively** (`File → Export → Export glTF Model`) | **Recommended.** Cleanest match for Three.js + Remotion. |
| **Bedrock Entity (`"bedrock"`)** | Supported (Bedrock JSON + Molang) | Requires baking Molang expressions to keyframes; Bedrock pivot/axis quirks | Usable, but unnecessary complexity outside Minecraft Bedrock. |
| **Java Block/Item (`"java_block"`)** | **Unsupported** (no bone animation) | No animation clips | Not suitable for character animation. |
| **Minecraft Skin (`"skin"`)** | **Unsupported** | Static skin only | Not suitable for animation. |

---

## 3. Deliverables & Verified Export Pipeline

1. **Editable Blockbench 5.x Project:** [kairyu-walk-turn.bbmodel](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/assets/blockbench/kairyu-walk-turn.bbmodel) (`93.4 KB`)
   - `model_format: "free"`, `box_uv: false`, exact per-face 64×64 UVs, bit-for-bit embedded `tachibana-kairyu.png`, exact Character Design V1 bone hierarchy (`root → torso → [head, arm_r, arm_l]`, `root → thigh_r → shin_r`, `root → thigh_l → shin_l`) with concealed neck and knee overlaps.
   - Contains authored 5.6-second timeline animation `kairyu_walk_turn_90` (17 key poses covering natural standing → walk forward along `+X` → decelerate + head anticipation → 90° stepping turn → continue walking along `+Z` → settle).
2. **Verified Binary glTF 2.0 Export:** [kairyu-walk-turn.glb](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/kairyu-walk-turn.glb) (`31.8 KB`)
   - Compiled from the saved `.bbmodel` via [build-kairyu-blockbench.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-kairyu-blockbench.mjs).
   - Verified by loading back through Three.js `GLTFLoader` + `THREE.AnimationMixer`:
     - `meshCount`: `12` (all base + overlay cubes + two-segment legs)
     - Embedded 64×64 PNG texture with `NEAREST` (`9728`) glTF sampler
     - `animationCount`: `1` (`kairyu_walk_turn_90`, duration `5.60s`, `10` tracks covering root position/rotation + all 8 articulated child bones)
3. **Three.js + Remotion Playback & Comparison:** [KairyuBlockbenchTest.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/KairyuBlockbenchTest.tsx)
   - Loads `kairyu-walk-turn.glb` via `GLTFLoader` and drives every frame deterministically with `mixer.setTime(t)` (zero procedural animation code).
   - Local rendered previews (`out/motion-test/`, gitignored):
     - [kairyu-blockbench-preview.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-blockbench-preview.mp4) (`1920×1080`, 30 FPS, `168` frames, `5.60s`, H.264, silent — verified via `ffprobe`)
     - [kairyu-blockbench-vs-v5.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-blockbench-vs-v5.mp4) (`1280×720`, 30 FPS, `75` frames, `2.50s` aligned turn comparison)

### Real Export/Integration Gotchas Found & Fixed
1. **glTF 2.0 `flipY = false` UV Origin:** glTF textures sample `v = 0` at the **top** of the PNG (`y = 0`). Writing Three.js `flipY = true` UVs (`1 - y/64`) inverted the skin vertically until `TEXCOORD_0` was switched to glTF's top-left origin (`y / 64`).
2. **`AnimationAction` End-of-Clip Wrap:** Three.js `AnimationAction` defaults to `LoopRepeat`, causing `mixer.setTime(duration)` to wrap to frame 0. Setting `action.setLoop(LoopOnce, 1)` and `action.clampWhenFinished = true` holds the final standing settle cleanly.

---

## 4. Visual QA & Honest Workflow Verdict

### Perceived Motion Quality vs. Kairyū V5
- **Clear visual improvement over V5:** In `kairyu-blockbench-vs-v5.mp4`, V5 looks stiff and pillar-legged during the turn and freezes abruptly at the end. The Blockbench GLB playback shows readable knee flexion, hip drop, head-leads-turn anticipation, clear stepping transfer, and a continuous walk-out along `+Z` while preserving Character Design V1 identically.
- **Clean Three.js runtime:** Rendering becomes trivial (`GLTFLoader` + `AnimationMixer.setTime(t)`), decoupling character acting from React/Three.js scene code.

### Remaining Limitations
1. **No headless Blockbench CLI:** Automated CI/agent regeneration of `.glb` from `.bbmodel` requires either our compiler script (`build-kairyu-blockbench.mjs`) or a human clicking `File → Export → Export glTF Model` in Blockbench 5.2.4.
2. **FK interpolation vs. runtime IK foot lock:** Pure `.bbmodel`/`.glb` keyframe playback interpolates bone rotations in FK between keys, so very long stance intervals can exhibit slight mid-interval foot float unless breakdown keyframes are placed closely (or baked from IK).
3. **Rigid block ankles:** Preserving Character Design V1's rigid two-segment Minecraft legs means no separate ankle/toe-roll hinge.

### Recommendation
**Adopt Blockbench (`free` Generic Model `.bbmodel` → `.glb` → Three.js `AnimationMixer`) as the primary authoring workflow for expressive character shots**, using:
- **Blockbench 5.2.4 GUI** for human keyframe blocking, timing tweaks, and expressive upper-body acting/gestures.
- **`.bbmodel` → `.glb` → Three.js + Remotion** as the standardized playback and video-rendering pipeline (keeping our existing Remotion + Three.js pipeline untouched).

---

## 5. V2 Visual Motion Correction — Controlled Upright Turn-Only Pass

### What Was Corrected
After reviewing the initial Blockbench vs. V5 comparison, we identified excessive knee crouching (`pelvisY` dropping to `11.42 px`) and forward torso lean (`3–4°`). We created a dedicated **2.6-second turn-only** animation ([kairyu-turn-only.bbmodel](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/assets/blockbench/kairyu-turn-only.bbmodel) → [kairyu-turn-only.glb](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/kairyu-turn-only.glb)) via [build-kairyu-turn-only-bbmodel.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-kairyu-turn-only-bbmodel.mjs):
- **Upright posture restored:** `maxTorsoPitchDeg = 0.8°`, `maxStanceKneeDeg = 12.87°` (supporting leg stays nearly straight; no squat/hunch).
- **Clear intentional footsteps:** Swing foot lifts `~0.68–0.72 px` (`~3.7 cm`), keeping `minFootYmm = -0.09 mm` (flush ground contact in side profile).
- **Coordinated turn sequence:** Calm upright start → head & shoulders lead toward `+Z` → subtle weight shift onto Left → Right steps cleanly toward `+Z` → double-support transfer → Left repositions beside Right → calm upright settle.

### Dual-Angle Turn-Only Previews (Local `out/motion-test/`, gitignored)
- **Normal speed (3/4 + Side Profile, 1080p, 2.6s):** [kairyu-bb-turn-normal.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-bb-turn-normal.mp4)
- **Half speed (3/4 + Side Profile, 720p, 5.2s, 0.5×):** [kairyu-bb-turn-halfspeed.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-bb-turn-halfspeed.mp4)
- **Direct V5 vs. Blockbench V2 Comparison (720p, 2.6s):** [kairyu-bb-turn-vs-v5.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-bb-turn-vs-v5.mp4)

### Honest Ceiling & Comparison Against Dedicated Cinematic Animation Tools
While V2 eliminates the crouch/hunch and reads cleanly in both 3/4 and side profile, **code-authored keyframes without live interactive GUI scrubbing hit a natural ceiling**: subtle ease-in/ease-out tangents, overlapping secondary motion, and organic timing are much harder to judge numerically than interactively at 30 FPS. Rather than continuing repeated numerical adjustments in scripts, here is the practical tool comparison:

| Tool | Strengths | Limitations | When to Choose |
|------|-----------|-------------|----------------|
| **Blockbench 5.2.4 (Interactive GUI)** | Already installed, native Minecraft rig/UVs, fast timeline scrubbing, direct `.glb` export. | No built-in full-body FK/IK switching or physics center-of-mass solver; no native headless CLI. | **Immediate best choice for human-polished Minecraft locomotion, turns, and dialogue beats** (open `kairyu-turn-only.bbmodel` directly). |
| **Blender (Dedicated Cinematic Tool)** | Full FK/IK rig with foot-lock constraints, F-Curve Graph Editor, Dope Sheet overlap, NLA blending, native `.glb` export into Three.js + Remotion. | Heavier setup; requires one-time clean Character V1 rig template in `.blend`. | **Recommended if future episodes require cinematic acting, multi-character interaction, or dark-fantasy combat.** |
| **Cascadeur** | Physics-assisted center-of-mass, momentum, and ballistic arcs. | Extra external tool + retargeting overhead; unnecessary for calm dialogue/walking shots. | **Only for acrobatic/combat action sequences.** |

