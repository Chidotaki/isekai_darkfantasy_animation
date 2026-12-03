# Phase 3: 12-Second Bus Interaction Test — Visual QA Report

**Branch:** `feat/bus-interaction-12s`  
**Target Spec:** `1920×1080`, `30 FPS`, `360 frames`, `12.00s`, H.264, silent (verified via `ffprobe`)  
**Characters:**
- **Asakura Yuu** (`asakura-yuu`, locked Character Design V1 — SHA256 unchanged: `3D7657CA...0A6A`)
- **Unnamed Male Classmate** (`unnamed-classmate`, distinct Character Design V1 skin: short ash-sandy hair, slate-green eyes, buttoned navy blazer with charcoal vest peek — clearly NOT Tachibana Kairyū; Kairyū SHA256 unchanged: `3D5D8463...8DB7`)

**Authored Motion Source:** Quaternius *Universal Animation Library* (Standard Free Edition, CC0 1.0 Universal) — verified clips `Walk_Loop`, `Idle_Loop`, `Idle_Talking_Loop`, `Sitting_Idle_Loop` retargeted via [retarget-bus-interaction-12s.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/retarget-bus-interaction-12s.mjs) → [busInteraction12sData.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/busInteraction12sData.ts).

---

## 1. Scene & Story Blocking (12.00s, 3 Restrained Shots)

| Time | Shot | Camera | Story & Animation Beats |
|------|------|--------|-------------------------|
| `0.00s – 4.50s` | Shot 1 — Aisle Establish | Slow micro-drift `[0.96, 1.24, 2.78] → [0.88, 1.24, 2.58]` | Yuu sits quietly alone beside the window (`Sitting_Idle_Loop`). Unnamed classmate walks down the aisle (`Walk_Loop`, `z: -1.44m → +0.26m`), slows smoothly (`Walk_Loop → Idle_Loop`), and stops beside the empty aisle seat. |
| `4.50s – 8.10s` | Shot 2 — Quiet Two-Shot | Restrained medium close-up `[0.84, 1.36, 2.16] → [0.78, 1.36, 2.06]` | Yuu notices him and looks up gently. Classmate orients toward Yuu & the empty seat, hesitates (`Idle_Loop` + `0.42×` `Idle_Talking_Loop` micro-gesture + glance down at the empty seat), then begins turning away. |
| `8.10s – 12.00s` | Shot 3 — Aisle Departure | Calm wide hold `[0.92, 1.24, 2.70] → [0.95, 1.24, 2.82]` | Classmate completes his turn toward `-Z`, accelerates smoothly (`Idle_Loop → Walk_Loop`), and walks away toward the other students (`z: +0.26m → -1.92m`). Yuu lowers his gaze back toward the window. |

---

## 2. Quality-Gate Audit (Low-Res Preview → Polish → 1080p Final)

| Quality Gate | Result | Evidence / Fix Applied |
|--------------|--------|------------------------|
| **Foot sliding & ground contact** | **PASS** | `classmateMaxStanceDriftMm = 3.254 mm`, `classmateMinFootYmm = -0.049 mm` across all 360 frames (bus aisle floor `y = 0`). |
| **Seat contact & bus adaptation** | **PASS** | Yuu's pelvis rests flush on the canonical `BusInterior` cushion (`y = 0.490 m`), thighs clear the front seat edge, and shoes rest on a sleek cantilevered coach footrest at `y = 0.265 m` (replaces twin vertical posts spotted in low-res preview). |
| **Frame-0 model visibility** | **PASS** | Both characters decode `VOXEL_SKIN_RGBA_B64` synchronously and camera updates synchronously — zero Frame-0 pop-in. |
| **Continuity across cuts** | **PASS** | Shots 1, 2, and 3 sample one continuous 360-frame timeline; character world positions match across `4.50s` and `8.10s` cuts with zero teleporting. |
| **Framing & headroom** | **PASS** | Low-res preview caught tight top-right headroom on the classmate in Shot 2; pulled Shot 2 back `0.42 m` before 1080p render — verified clean headroom on both characters. |
| **Seat & aisle clipping** | **PASS** | Classmate walks down the center of the aisle (`x = 0.58 m`) with restrained `0.88×` arm swing, clearing seat armrests cleanly on both approach and departure. |
| **Character Design V1 consistency** | **PASS** | Unnamed classmate matches Yuu's exact block proportions, concealed neck/knees, and 64×64 skin fidelity while remaining unmistakably distinct from Kairyū. |

---

## 3. Deliverables (Local `out/motion-test/`, gitignored)

- **Final 12-Second 1080p MP4:** [bus-interaction-12s.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/bus-interaction-12s.mp4) (`9.4 MB`, `1920×1080`, `30/1` CFR, `360` frames, `12.000s`, `h264`, `0` audio streams).
- **Low-Res QA Preview MP4:** [bus-interaction-12s-lowres.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/bus-interaction-12s-lowres.mp4) (`854×480`, `360` frames).
- **6-Frame Representative Sheet PNG:** [bus-interaction-12s-sheet.png](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/bus-interaction-12s-sheet.png).
- **Reusable Integration:** [BusInteraction12s.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/BusInteraction12s.tsx), [busInteraction12sData.ts](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/animation/busInteraction12sData.ts), [retarget-bus-interaction-12s.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/retarget-bus-interaction-12s.mjs).

---

## 4. Honest Notes on Remaining Motion Limitations

1. **In-place turn orientation (`yaw` blend during pause):** Because the Free Standard Quaternius pack lacks a dedicated 90°/180° stepping-turn clip, the classmate's body yaw rotation at `3.45–4.35s` and `7.15–8.05s` is blended over `Idle_Loop` / `Walk_Loop` entry with head-leads-turn anticipation rather than an authored mocap pivot step. In Shot 2 (medium close-up) this reads cleanly, and in Shot 3 the departure immediately enters `Walk_Loop`, but wide full-body turns in future shots will still benefit from sourcing a real CC0/Pro authored turning clip.
2. **Subtle facial & finger expression:** Locked Character Design V1 skins have static painted eyes/mouth and rigid block hands, so emotional nuance relies on head angle, pacing, and body orientation rather than facial blendshapes or blinking.
3. **Background students in `BusInterior.tsx`:** Background seated classmates still use the existing `BusInterior` legacy props (`CleanHead`/`CleanJacket`); we intentionally left `BusInterior.tsx` untouched to preserve the existing 30-second bus composition.
