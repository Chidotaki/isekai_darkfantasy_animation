# Phase 17 — Character Animation Pipeline Upgrade Research Report

**Branch:** `feat/phase17-animation-pipeline-research`  
**Baseline Commit:** `78bd362`  
**Date:** 2026-12-05  
**Scope:** Evaluate AI-operable character animation workflows (authored motion, retargeting, IK, layered pose refinement, and visual QA) as a replacement for manual procedural joint-rotation tuning, verify compatibility with our rigid-cuboid Minecraft Character V1 rig, and execute an isolated fixed-camera motion-only Proof of Concept (`No PixelFX`).

---

## Executive Summary

Retargeting authored CC0 motion clips onto a properly structured **20-bone rigid-cuboid `SkinnedMesh`** eliminates the mechanical stiffness observed in Phase 15/16 procedural joint-rotation duels without sacrificing our crisp pixel-art cuboid aesthetic.

In an isolated PoC test outside git (`D:\AnimationEngineProject\out\animstudio-lab`), **Sheggyb/AnimStudio** (`v1.4.0`, `AGPL-3.0-or-later`) auto-detected **20/20** bones on our rigid Minecraft rig (`duel-fighter-a-rig-poc.glb`), mapped **18** humanoid bones in `direction` retarget mode from Quaternius CC0 `Sword_Idle` and `Sword_Attack_RM`, and reduced foot slide from **`0.0552 m`** (and `0.0142 m` floor sink) down to **`0.0011 m`** slide and **`0.0000 m`** sink via `applyStyle({ headLevel: 0.75, plantFeet: true })` and `plantFeet()`. Side-by-side fixed-camera comparison against Phase 16 `Tengen Duel V2` (both stripped of PixelFX) confirms markedly stronger weight transfer, hip/chest counter-twist, knee flexion, and grounded stance control.

Because **AnimStudio** is licensed **`AGPL-3.0-or-later`**, its codebase must remain strictly outside `threejs-voxel-poc`; only exported binary `.glb` animation assets enter our repository. Furthermore, because AnimStudio is a **single-character** editor whose MCP server requires an open browser tab, we recommend a **hybrid staged pipeline**: author/retarget base body locomotion and strikes cleanly in isolated AnimStudio (plus headless `ffmpeg`/Remotion contact-sheet QA), synchronize dual-fighter contact frames and `Weapon_R`/`Weapon_L` socket trails in Remotion Three.js, and keep PixelFX layered strictly downstream.

---

## 1. Repository Research & Comparative Evaluation

We inspected three repositories directly on disk/upstream manifests (no unauthorized Blender or heavyweight ML installs were performed on the workstation):

| Criterion | **Sheggyb/AnimStudio** (Priority 1) | **studioigor/3d-animator-skill** (Priority 2A) | **s0ck3t/VideoIntoBlenderModel (`v2bm`)** (Priority 2B) |
| :--- | :--- | :--- | :--- |
| **Version / Popularity / Files** | `v1.4.0` · 4 stars · 97 files | 54 stars · 29 files | 11 stars · 132 files |
| **License** | **`AGPL-3.0-or-later`** (strict isolation required) | **`MIT`** | **`Apache-2.0`** |
| **Runtime Dependencies** | Node `>=18`, `three ^0.186.0` (only 1 runtime npm dep) | Python `3.9+`, **Blender `4.2+`**, `numpy`, `ffmpeg`, `ffprobe` (+ optional `mediapipe`, `scipy`, `scikit-image`, MPFB) | Python `>=3.10`, `numpy >=1.26.0`, `opencv-python >=4.8.0`, `mediapipe >=1.1.0` (~20 MB weights), `scipy >=1.11.0`, optional `cupy-cuda13x` & Blender `4.2+/5.2` |
| **Motion Source Model** | Built-in procedural/layered motion, imported GLB/FBX/BVH clips, clip sequencing & modifiers | ~2.7 GB optional mocap fetch (`CMU` ~2,500 BVH clips + `100STYLE` + `Mesh2Motion` 45 MB) + BVH probing | Monocular video/image extraction via MediaPipe Pose/Hand/Face + bundled `CC0-1.0` Kenney/Renderpeople rigs & Wikimedia martial arts clips |
| **Retargeting & IK** | `retargetClip()` (`direction` mode + contact preservation), `ik.js`, `contacts.js` (`footReport`), `rootmotion.js`, `style.js` (`applyStyle` / `plantFeet`) | Blender headless scripts (`bvh_probe.py`, `apply_face_curves.py`, `subdiv_keys.py`, `mesh_gate.py`) | 2D-reprojection IK optimizer, stance foot locking, 30-bone hand + 52 ARKit blendshapes, pure-Python FBX/GLB exporters |
| **AI Control / Inspection** | **45 MCP tools** (`mcp/server.mjs`), live camera `snapshot`, headless JS `src/core/*` API | CLI-first workflow + `contact_sheet.py` visual gates (`ffmpeg`/Blender headless) | CLI (`v2bm` pipeline) & Blender 4.2/5.2 extension (`v2bm_extension`); no MCP server |
| **Verified Local Test Result** | `npm test` (`node tests/run.js`): **`48 passed, 0 failed, 17 skipped`** (skipped cases require user-supplied `animations/Quaternius Pack 1.glb`) | Static code & script inspection (`blender_in_path=False`, not installed per Phase 17 constraints) | Static code & module inspection (`v2bm` Python pipeline & exporters) |
| **Best Fit For Our Pipeline** | **Retargeting CC0/Mixamo/BVH clips to rigid `SkinnedMesh` Minecraft GLBs + foot-plant IK + clip sequencing** | **Future batch BVH indexing, automated Blender curve smoothing & lip-sync QA** (if Blender 4.2+ is installed later) | **Custom live-action reference video-to-mocap extraction** (when clean real-actor sword footage exists) |

### Key Module Inspection Highlights (AnimStudio `out/animstudio-lab`)
- `src/core/retarget.js` (252 lines): Supports `direction` retargeting (`retargetClip`) mapping source humanoid bone directions onto target rest poses rather than copying raw local Euler rotations — crucial for Minecraft proportions (short limbs, blocky spine).
- `src/core/contacts.js` & `src/core/ik.js` (155 lines): `footReport()` computes `maxSlide`, floor `sink`, and `floating` height; `plantFeet` applies ankle/leg IK corrections without distorting hip trajectory.
- `src/core/style.js` (186 lines): `applyStyle({ headLevel, plantFeet, ... })` layers stance height, speed scaling, and foot-plant enforcement non-destructively over retargeted clips.
- `src/core/rootmotion.js` (149 lines) & `src/core/ops.js`: Handles `sequence_clips` crossfade stitching and root-motion preservation/trimming (`sequenceClips`).
- `src/io/sockets.js` (83 lines) & `src/io/exporter.js` (134 lines): Preserves empty attachment nodes (`Weapon_R`, `Weapon_L`) and exports binary `.glb` animations compatible with Three.js `GLTFLoader`.

---

## 2. Verified AnimStudio MCP Capabilities & Setup

We inspected `mcp/server.mjs` (302 lines), `server.cjs`, `src/app/bridge.js` (652 lines), `.mcp.json`, and `tests/mcp.test.js`, and executed a direct Node stdio JSON-RPC handshake test (`initialize` supporting protocol versions `2025-11-25` down to `2024-11-05` + `2026-07-28`, `tools/list`, and `tools/call status`).

### Verified Tool Surface (45 Tools)
`status`, `list_models`, `load_model`, `build_skeleton`, `get_rig`, `list_clips`, `select_clip`, `play`, `set_time`, `list_motion_types`, `generate_motion`, `regenerate_motion`, `adjust_motion`, `create_clip`, `key_pose`, `delete_clip`, `rename_clip`, `set_loop`, `delete_keys`, `apply_modifier`, `analyze_clip`, `sequence_clips`, `list_moves`, `add_move`, `library_save`, `library_build_move`, `select_bones`, `snapshot`, `set_view`, `export_glb`, `open_project`, `save_project`, `add_sockets`, `save_rigged_model`, `list_props`, `attach_prop`, `update_prop`, `key_weapon_pose`, `weapon_animation`, `key_support_hand`, `remove_prop`, `undo`, `redo`, `list_commands`, `run_command`.

### Critical Operational Requirement (HTTP-to-SSE Browser Bridge)
`mcp/server.mjs` does **not** run Three.js animation logic inside Node directly. It forwards MCP tool invocations over HTTP (`/api/bridge/*`) to `server.cjs` (ports `5173–5183` / `.port`), which relays commands over SSE to an **active AnimStudio browser tab** executing `src/app/bridge.js`.
- Verified stdio response when browser UI is closed: `"AnimStudio server is not running. Start AnimStudio (start.bat, or npm start) and open it in the browser."` (`server.cjs` returns HTTP `503 AnimStudio is not open in a browser`).
- However, AnimStudio's pure ES modules (`src/core/*`, `src/io/*`) **do** execute completely headlessly inside Node scripts (`tests/glb-node.js` and our `run_poc_retarget.mjs`) when automated batch retargeting + GLB export is preferred over interactive browser MCP.

### Optional Antigravity `mcp_config.json` Integration
Currently `C:\Users\ASUS\.gemini\antigravity\mcp_config.json` does not exist (`mcp_config_exists=False`). To enable interactive browser-bridged AnimStudio MCP later without polluting the repository, start `npm start` inside `D:\AnimationEngineProject\out\animstudio-lab`, open `http://localhost:5173` in a browser tab, and add:

```json
{
  "mcpServers": {
    "animstudio": {
      "command": "node",
      "args": ["D:/AnimationEngineProject/out/animstudio-lab/mcp/server.mjs"]
    }
  }
}
```

### AGPL-3.0 Isolation Boundary
- `D:\AnimationEngineProject\out\animstudio-lab` lives strictly outside `D:\AnimationEngineProject\out\threejs-voxel-poc`.
- Zero source files from AnimStudio are copied into `threejs-voxel-poc`. Only exported `.glb` output assets (`public/assets/voxel-models/duel-fighter-a-animstudio-poc.glb`) cross into our repo.

---

## 3. Minecraft Character V1 Rigid-Cuboid Rig Compatibility Proof

AnimStudio's `autoRig()` is intended for multi-part static props (producing a flat `Root -> Part_bone` list without humanoid IK chains). Instead of using `autoRig()`, we built an MIT/internal Three.js builder script, [`scripts/build-minecraft-rig-poc.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-minecraft-rig-poc.mjs), implementing exact Minecraft Character V1 dimensions as a standard **`SkinnedMesh` GLB**.

### Rig Specification (`out/phase17-anim-research/duel-fighter-a-rig-poc.glb`)
- **File size:** `26,316 bytes`
- **Bone hierarchy (`20` bones):** `Root` -> `Hips` -> Spine/Chest/Neck/Head, Shoulders/UpperArms/Forearms/Hands (`L`/`R`), Thighs/Shins/Feet (`L`/`R`)
- **Rigid Minecraft skinning (`weight = 1.0`):** Each cuboid body part and second-layer overlay binds strictly `1.0` to its owning bone (`DuelFighterA_Body` & `DuelFighterA_Overlay`), eliminating rubbery vertex stretching.
- **Concealed 2-segment elbows & knees:** Exact V1 pixel proportions (`12px` limbs split cleanly with internal overlap caps) so deep bends stay watertight along outer limb silhouettes.
- **Weapon sockets:** Empty bone-parented attachment nodes `Weapon_R` and `Weapon_L`.
- **Texture fidelity:** `duel-fighter-a.png` embedded bit-for-bit in binary glTF with `NEAREST` (`9728`) min/mag sampling and glTF `flipY = false` UVs.

### Isolated Retarget & Foot-Plant IK Results (`run_poc_retarget.mjs`)
Using Quaternius CC0 `AnimationLibrary_Godot_Standard.gltf` (`46` clips, 53 `DEF-*` joints, clips `Sword_Idle` `1.667s` and `Sword_Attack_RM` `1.500s`) inside `out/animstudio-lab`:

| Stage / Metric | Measured Output |
| :--- | :--- |
| `analyzeRig()` bone detection | **20 / 20 bones** (`height: 1.8235`, `ground: 0.0000`, `rootBone: 0`) |
| Auto-detected IK chains | `["hand.L", "foot.L", "hand.R", "foot.R"]` |
| Auto-detected sockets | `Weapon_R`, `Weapon_L` |
| `retargetClip()` mapping (`direction` mode) | **18 bones** mapped (`contact: true`) |
| `footReport` BEFORE `plantFeet()` | `maxSlide = 0.0552 m`, `sink = 0.0142 m`, `floating = 0 m` |
| `footReport` AFTER `applyStyle({headLevel: 0.75, plantFeet: true})` | `maxSlide = 0.0009 m`, `sink = 0 m`, `floating = 0 m`, `speed = 0.029` |
| Sequenced clip (`Sword_Idle` `0..0.75s` -> `Sword_Attack_RM` `1.500s` -> `Sword_Idle` `0..1.15s`, 6f crossfades + final `plantFeet()`) | **`3.0000s`** exact (`maxSlide = 0.0011 m`, `sink = 0 m`, `floating = 0 m`) |
| Exported PoC asset | [`duel-fighter-a-animstudio-poc.glb`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/public/assets/voxel-models/duel-fighter-a-animstudio-poc.glb) (`61,380 bytes`) |

---

## 4. Recommended Staged Production Workflow

1. **Rig Generation (Inside Repo, Apache/MIT clean):** Maintain a reusable `build-minecraft-rig` script outputting locked Character V1/V2 skeletons (`20` bones, `Weapon_R`/`Weapon_L`, `weight=1.0`, `NEAREST` skin textures).
2. **Authored Motion Sourcing (CC0 / Mixamo / CMU):** Source base locomotion, sword guards, dashes, aerial flips, and slashes from authored mocap (`Quaternius`, `CMU`/`100STYLE`, or Mixamo) instead of authoring Euler arcs by hand.
3. **Retarget, Sequence & Foot-Plant IK (Isolated AnimStudio Lab):**
   - For scripted batch assembly: invoke `retargetClip(..., { mode: 'direction' })`, `applyStyle({ plantFeet: true, headLevel })`, `sequenceClips()`, and `exportGlb()` in `out/animstudio-lab`.
   - For interactive pose tweaking: launch AnimStudio + open browser tab + drive `key_pose`, `adjust_motion`, and `snapshot` via MCP.
4. **Scene Synchronization & Clash Solving (Three.js / Remotion):** Load both fighters' exported GLB clips via `SkeletonUtils.clone` + `AnimationMixer`, normalize clip entry yaw/root translation, drive dual-fighter clash timing, camera choreography, and hit-stop holds in TypeScript, and attach PixelFX weapons + particle/ribbon trails onto `Weapon_R` / `Weapon_L` portals.
5. **Visual Contact-Sheet Gate:** Always inspect extracted video frames and an 8-frame contact sheet (`No PixelFX`) before turning VFX back on, ensuring body mechanics read clearly on their own.

---

## 5. Motion-Only Comparison PoC Results & Visual QA

Registered three fixed-camera, zero-PixelFX evaluation compositions in [`src/threejs/AnimStudioRigPoc.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/AnimStudioRigPoc.tsx) and [`src/threejs/index.tsx`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx), rendered sequentially (`--concurrency=1 --gl=angle --is-production=false`):

| Deliverable | Spec (`ffprobe`) & Render Time | Size | Visual Inspection Summary |
| :--- | :--- | :--- | :--- |
| **Solo AnimStudio PoC MP4** (`AnimStudioSwordPoc1080p`) | `1920x1080`, `h264`, `30/1`, `90f`, `3.000000s` · `28.84s` | `970,004 B` | Inspected `solo-f000.png` & `solo-f044.png`: crisp NEAREST skin UVs, grounded soles, upright `Weapon_R` placeholder blade tracking forearm torsion accurately. |
| **A/B Comparison MP4** (`AnimStudioVsDuelV2AB`) | `1280x720`, `h264`, `30/1`, `90f`, `3.000000s` · `26.48s` | `1,197,565 B` | Inspected `ab-f000, 012, 026, 036, 044, 056, 078`: Right (AnimStudio) exhibits deeper crouch coiling, clear hip/chest counter-rotation (`ab-f044`), continuous lunge weight shift (`ab-f056`), and smooth idle recovery (`ab-f078`) vs stiffer upright trunk on Left (Duel V2). |
| **8-Frame Contact Sheet** (`AnimStudioPocContactSheet`) | `1920x1080` PNG still · `21.57s` | `242,700 B` | Inspected `animstudio-poc-contact-sheet.png` after fixing `requestAnimationFrame` `delayRender` release: all 8 panels (`f=5, 18, 28, 36, 44, 52, 64, 82`) populate cleanly and trace guard -> windup -> lunge slash -> recovery without foot hover/sink. |

### Repository & Hygiene Checks (Executed After Final Edit)
- `npm run check` (`tsc --noEmit`): **Passed**
- `npm run check:production`: **Passed**
- `npm run check:assets`: **Passed**
- `npm run check:threejs-motion`: **Passed** (900-frame checks; `Max ankle error 5.43e-16 m; minimum sole 0.0130 m; max root/frame 0.0247 m`)
- `node scripts/validate-tengen-duel.mjs`: **Passed** (`ALL DUEL VALIDATION CHECKS PASSED.`)
- `node scripts/validate-tengen-duel-v2.mjs`: **Passed** (`ALL V2 DUEL VALIDATION CHECKS PASSED.`)
- `git status --short`: Only our 5 Phase 17 files (`docs/PHASE17_CHARACTER_ANIMATION_PIPELINE_RESEARCH.md` once written, `scripts/build-minecraft-rig-poc.mjs`, `public/assets/voxel-models/duel-fighter-a-animstudio-poc.glb`, `src/threejs/AnimStudioRigPoc.tsx`, `src/threejs/index.tsx`). Zero locked skins, `MinecraftSkinCharacter.tsx`, `characterV1.ts`, Phase 15/16 duel files, or AGPL code touched.

---

## 6. Actual Technical Limitations Discovered

1. **Single-Character Authoring Scope in AnimStudio:** AnimStudio rigs, retargets, and exports one character per clip. Coordinated two-fighter melee beats (parries within `bladeDist <= 0.06m`, simultaneous hit-stop holds, ducking under opponent swings) still require a dual-actor solver or keyframed offset pass inside Remotion Three.js (or multi-rig Blender) after base motion export.
2. **MCP Server Browser-Tab Coupling:** `mcp/server.mjs` requires AnimStudio open in a live browser tab (`server.cjs` returns `503` otherwise). Fully unattended CLI builds should invoke AnimStudio's `src/core/*` and `src/io/*` modules directly via Node inside the isolated lab rather than relying on interactive MCP calls.
3. **Rigid Cuboid Sleeve Overlay Clipping on Deep >90° Bends:** Visually observed in `ab-f044.png` and `solo-f044.png` — when the right elbow flexes sharply past 90°, the corner of the rigid forearm overlay cuboid (`weight=1.0`) clips slightly past the upper-arm sleeve boundary. Concealed internal limb caps prevent hollow gaps, but slight forearm/upper-arm cuboid inset or pose-angle clamping is needed for extreme close-ups.
4. **Root-Motion Facing & Displacement Alignment:** Quaternius `Sword_Attack_RM` lunges slightly diagonally relative to the starter idle facing direction (`ab-f056.png`, `ab-f078.png`). Production integration needs explicit clip entry-yaw normalization (`atan2` on root delta or target bearing) before chaining clips toward an opponent.
5. **License Boundary (`AGPL-3.0-or-later`):** Embedding or importing AnimStudio source modules inside `threejs-voxel-poc` would trigger copyleft obligations; the workflow must stay strictly separated at `.glb` asset boundaries.
6. **Multi-Canvas WebGL Stills Timing in Remotion:** Rendering multiple `ThreeCanvas` elements simultaneously (as in the 8-panel contact sheet) requires holding Remotion's `delayRender()` handle until after `GLTFLoader` resolves, `AnimationMixer.setTime()` poses the skeleton, `advance(performance.now())` renders, and `requestAnimationFrame` flushes the WebGL swap — calling `continueRender()` on asset load resolution alone causes trailing panels (`f=64, 82`) to capture empty grids.

---

## 7. Required Software & Configuration Changes

- **Keep Immediately (Already Verified Zero-Cost):**
  - Maintain `D:\AnimationEngineProject\out\animstudio-lab` strictly outside git as an isolated Node retarget/IK workstation (`node >= 18`, `three ^0.186.0` already installed inside it).
  - Add reusable rig compilation via [`scripts/build-minecraft-rig-poc.mjs`](file:///D:/AnimationEngineProject/out/threejs-voxel-poc/scripts/build-minecraft-rig-poc.mjs) for Character V1/V2 skins.
- **Optional Future Additions (Require Explicit User Approval Before Installing):**
  - **Interactive AnimStudio MCP:** Start `npm start` in `out/animstudio-lab`, keep `http://localhost:5173` open, and add the `animstudio` entry to `C:\Users\ASUS\.gemini\antigravity\mcp_config.json`.
  - **Blender `4.2+` + `3d-animator-skill` / `v2bm`:** Only install if we decide to harvest custom movements directly from live-action reference video (`v2bm` + MediaPipe) or run batch BVH library curation across `CMU`/`100STYLE` (~2.7 GB).
