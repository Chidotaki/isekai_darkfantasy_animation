# Tachibana Kairyū — Automated Motion Retargeting Test Report

**Branch:** `feat/kairyu-retarget-test`  
**Character:** Tachibana Kairyū (**Character Design V1 — Locked**, unchanged 64×64 skin, classic Minecraft proportions, rigid cuboid limbs, concealed neck & knee joints)  
**User GUI Work Required:** **None** (100% automated pipeline; user reviews rendered MP4s only)

---

## 1. Source Animation Provenance & License

- **Library:** Quaternius — *Universal Animation Library* (Standard Free Edition)
- **Official Page:** https://quaternius.com/packs/universalanimationlibrary.html (distributed on https://quaternius.itch.io/universal-animation-library)
- **License:** **CC0 1.0 Universal (Public Domain)** — full license text stored at [LICENSE](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/assets/external/quaternius-ual/LICENSE)
- **Source Asset:** [AnimationLibrary_Godot_Standard.gltf](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/assets/external/quaternius-ual/AnimationLibrary_Godot_Standard.gltf) + `.bin` (`4.05 MB` total, exported from Blender 4.3 glTF I/O, 53-joint Rigify `DEF-*` humanoid skeleton, **46 real authored clips**).
- **Exact Clips Used in This 3-Second Test:**
  1. `Walk_Loop` (`1.333s`, 159 channels) — `0.00s → 2.15s`
  2. Smooth cross-fade (`2.15s → 2.55s`) into `Idle_Loop` (`2.500s`, 159 channels) — `2.55s → 3.00s`
- **Honest Source Limitation (No Turn Clip in Free Standard Pack):**
  - Inspecting all 46 clips in `AnimationLibrary_Godot_Standard.gltf` confirmed there is **no dedicated 90-degree stepping-turn clip** in the Free Standard edition (locomotion clips included are `Walk_Loop`, `Walk_Formal_Loop`, `Jog_Fwd_Loop`, `Sprint_Loop`, `Crouch_Fwd_Loop`, `Swim_Fwd_Loop`, plus `Idle_Loop`, `Sitting_Enter`/`Exit`/`Idle`/`Talking`, and combat clips `Sword_Idle`, `Sword_Attack`, `Sword_Attack_RM`, `Punch_Jab`, `Punch_Cross`, `Spell_Simple_Shoot`, `Roll`, `Hit_Chest`, `Death01`).
  - Per project guidelines, we **did not synthesize a fake procedural turn**; this test evaluates genuine authored walking and stopping motion.

---

## 2. Rig Compatibility Findings (`SkeletonUtils.retargetClip()` vs. Rigid Minecraft Cuboids)

- **Why `SkeletonUtils.retargetClip()` cannot be applied directly:**
  - Kairyū V1 (`MinecraftSkinCharacter.tsx` and our Blockbench GLBs) intentionally uses **rigid cuboid `THREE.Mesh`es parented to transform `THREE.Group`s** (no `THREE.SkinnedMesh` / `THREE.Skeleton` vertex skinning) so the character never deforms into rubbery human anatomy.
  - Three.js `SkeletonUtils.retargetClip(target, source, clip)` requires a `THREE.SkinnedMesh` / `THREE.Skeleton` on the target and assumes matching bone rest-pose axes.
- **Automated Retargeting Solution Implemented ([retarget-quaternius-kairyu.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/retarget-quaternius-kairyu.mjs)):**
  - Loads the real Quaternius glTF skeleton and evaluates `Walk_Loop` and `Idle_Loop` at 30 FPS via `THREE.AnimationMixer`.
  - Extracts world-space orientation deltas (`DEF-hips`, `DEF-spine.003`, `DEF-head` relative to `Idle_Loop` rest) and world-space bone direction vectors (`DEF-upper_arm → DEF-hand`, `DEF-thigh → DEF-shin → DEF-foot`).
  - Scales displacements by exact leg-length ratio (`kairyuLegLen / sourceLegLen = 0.6365m / 0.8298m = 0.767`).
  - Applies right-hand-rule outward arm roll clearance so rigid arms clear the blazer cleanly, and `0.68×` sagittal knee damping so rigid 4px Minecraft leg blocks stay concealed with zero joint gaps.
  - Integrates forward root displacement (`1.4766 m` over 3.0s) directly from the source clip's lowest stance foot (`-dFootZ * legScale`) and locks the lowest shoe sole flush to `y = 0.000 m`.
  - Outputs reusable deterministic frame data ([quaterniusRetargetData.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/quaterniusRetargetData.ts)) rendered synchronously on Frame 0 (zero GLB pop-in).

---

## 3. Delivered Previews & Visual Verification

- **Compositions:** [KairyuRetargetTest.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/KairyuRetargetTest.tsx) (registered in [src/threejs/index.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/index.tsx)).
- **Local Rendered MP4s (`out/motion-test/`, gitignored):**
  - **Standalone 3.0s Test (1080p, 30 FPS, 90f):** [kairyu-retarget-normal.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-retarget-normal.mp4)
  - **Side-by-Side Comparison vs. Previous Procedural Walk (720p, 30 FPS, 90f):** [kairyu-retarget-vs-procedural.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/kairyu-retarget-vs-procedural.mp4)

### Honest Visual QA Assessment
- **Clear visual improvement over procedural walk:**
  - **Weight & rhythm:** Genuine human walking cadence, opposing shoulder/hip counter-rotation, head stabilization, and natural arm swing (`maxArmDeg = 30.16°`).
  - **Natural stopping:** Smoothly settles into an asymmetric, relaxed contrapposto `Idle_Loop` stance instead of freezing into a stiff symmetrical pillar.
  - **Character V1 fidelity:** 100% preserved — brown hair, 64×64 skin, blazer, concealed neck & knees, zero mesh distortion, zero frame-0 pop-in.
- **Remaining limitations:**
  1. **No 90° turning clip** in the Free Standard pack (requires either Quaternius Pro/extended CC0 turn clip or a separate CC0 mocap turn source like Bandi/Mixamo-licensed alternative).
  2. **Rigid block ankles:** Preserving rigid two-segment Minecraft legs means no separate ankle/toe-roll hinge.

---

## 4. Recommendation for Future Walking, Bus, and Combat Clips

- **Adopt this automated retargeting pipeline (`Quaternius CC0 glTF → retarget-quaternius-kairyu.mjs → Three.js + Remotion`)** as the primary motion engine for Kairyū and Yuu!
  - **Already available today in the downloaded CC0 file (zero extra installs or GUI work):**
    - Locomotion: `Walk_Loop`, `Walk_Formal_Loop`, `Jog_Fwd_Loop`, `Sprint_Loop`, `Idle_Loop`, `Idle_Talking_Loop`
    - Bus / Dialogue: `Sitting_Enter`, `Sitting_Idle_Loop`, `Sitting_Talking_Loop`, `Sitting_Exit`
    - Future Dark-Fantasy Combat: `Sword_Idle`, `Sword_Attack`, `Sword_Attack_RM`, `Punch_Jab`, `Punch_Cross`, `Spell_Simple_Shoot`, `Roll`, `Hit_Chest`, `Death01`
  - **For 90° turning shots later:** Source a real authored CC0/licensed turning clip (e.g., Quaternius Universal Animation Library Pro or another CC0 humanoid glTF pack) and run it through the exact same automated retargeter — no manual 3D animation required from the user.
