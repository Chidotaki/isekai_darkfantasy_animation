# Phase 3 Final Polish: 12-Second Bus Interaction — Before / After Report

**Branch:** `feat/bus-interaction-12s`  
**Final Deliverable:** [bus-interaction-12s.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/bus-interaction-12s.mp4) (`9.7 MB`, `1920×1080`, `30/1` CFR, `360` frames, `12.000s`, H.264, silent — `ffprobe` verified)  
**Representative Sheet:** [bus-interaction-12s-sheet.png](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/bus-interaction-12s-sheet.png)  
**Low-Res QA Preview:** [bus-interaction-12s-lowres.mp4](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/out/motion-test/bus-interaction-12s-lowres.mp4)

---

## 1. Before vs. After Summary

| Area | Before (Initial Phase 3) | After (Final Polish) |
|------|--------------------------|----------------------|
| **Yuu's Seated Contact** | Seated on legacy `0.490 m` tall seat with shoes floating at `0.265 m` concealed by an artificial footrest. | Added optional `v1Mode` seat height (`0.302 m = MC_SEAT_TOP_Y`) in [BusInterior.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/BusInterior.tsx) (legacy 30s scene untouched). Removed artificial footrest completely. Yuu sits with approved V1 `sitBlend = 1`: pelvis flush on cushion, **both shoes resting directly on `y = 0.000 m` bus floor**. |
| **Classmate's Turns (`3.45–4.25s`, `7.20–8.00s`)** | Pure root-yaw interpolation over static idle legs. | Added explicit two-step corrective foot lifts (`+9–20 mm` alternating foot lifts verified in world space; `maxStanceDriftMm = 2.29 mm`, `minFootYmm = -0.05 mm`) paired with restrained camera cuts (`4.15s`, `7.95s`). **Honest note:** Still corrective stepping layered on `Idle_Loop`, NOT an authored mocap turn (no turn clip exists in the Free Standard Quaternius pack). |
| **Story-Specific Acting** | Yuu stared blankly at window; classmate paused without a clear reason to leave. | Restored **Yuu's smartphone** parented to his right hand in [MinecraftSkinCharacter.tsx](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/src/threejs/MinecraftSkinCharacter.tsx). Canonical sequence: Yuu looks at phone → classmate stops & gestures gently toward empty seat (`Idle_Talking_Loop`) → Yuu lowers phone, looks up, gives brief reply nod → classmate glances back over shoulder at the other students seated ahead → polite nod & leaves to join them → Yuu returns quietly to his phone. |
| **Visual Continuity & Shot 2 Framing** | Legacy `CleanHead`/`CleanJacket` background puppets clashed with V1 characters; classmate loomed large on right edge of Shot 2. | Replaced background students in `v1Mode` with consistent **Character Design V1 `MinecraftSkinCharacter`** seated students. Pulled Shot 2 camera left and back (`[0.38, 1.24, 2.56]`, `target [-0.06, 1.04, 0.08]`) for balanced two-shot headroom with the empty seat centered between them. |

---

## 2. World-Space Turn Foot Verification

Verified in [retarget-bus-interaction-12s.mjs](file:///d:/AnimationEngineProject/out/threejs-voxel-poc/scripts/retarget-bus-interaction-12s.mjs):
- **Turn 1 (`3.45–4.25s`, `0° → -62°`):** `f=110` Left lifts `+19.97 mm` while Right stays planted (`0.02 mm`); `f=122` Right lifts `+8.92 mm` while Left stays planted (`0.03 mm`).
- **Turn 2 (`7.20–8.00s`, `-62° → -180°`):** `f=222` Right lifts `+11.54 mm` while Left stays planted (`0.03 mm`); `f=234` Left lifts `+18.89 mm` while Right stays planted (`-0.02 mm`), stepping directly into `Walk_Loop`.

---

## 3. Honest Remaining Limitations

1. **No authored CC0 turning clip in Free Standard Quaternius pack:** Corrective two-step lifts + restrained cuts greatly reduce mechanical spinning, but full-body wide turns in future shots will still benefit from sourcing a dedicated CC0/Pro authored turning clip.
2. **Tight bus seat armrest clearance:** On narrow coach seats (`x = ±0.31`), Yuu's outer left sleeve grazes the inner armrest edge slightly; widening the seat armrest spacing by ~2 cm in a future bus-interior pass would eliminate that minor contact without changing Character Design V1.
3. **Static V1 facial textures:** Emotional beats remain driven by head angle, pacing, and body orientation rather than facial animation.
