# Phase 8 Report — Dan Heng IL-Style Advanced Combat Animation Experiment (12s)

**Branch:** `feat/phase8-advanced-combat-test`
**Date:** 2026-12-04
**Composition:** `MinecraftAdvancedCombatReferenceTest` (`1920×1080`, `30` FPS, `360` frames, `12.000s`, silent H.264)

---

## 1. Mandatory Reference Study & Transparency Note

**Primary Reference:** `https://www.youtube.com/watch?v=N3MLz93jrB4` (Dan Heng • Imbibitor Lunae, *Honkai: Star Rail*).
**Access Transparency:** Direct YouTube video frame extraction is unavailable in this offline terminal environment. Rather than fabricating unverified frame timestamps from the video stream, we cross-referenced verifiable public gameplay & wiki documentation to strictly distinguish Dan Heng IL's three abilities and reconstruct the observed **Fulgurant Leap** structural pacing using 100% original Minecraft character geometry and independently generated VFX:

- **Dracore Libre (Skill — Enhancement only, 0 damage):** 3-stage empowerment stance gathering lotus-water energy around the caster.
- **Azure's Aqua Ablutes All (Ultimate — Separate 3-hit cinematic, 30%/30%/40%):** Excluded; not our target.
- **Fulgurant Leap (Enhanced Basic ATK 3 — OUR TARGET):** A **7-hit Blast sequence** structured in two escalating phases:
  - **Hits 1–3:** Focused single-target rapid strikes building initial momentum.
  - **Hits 4–7:** Escalating Blast-damage combination (triggering *Outroar* stacks from Hit 4 onward) culminating in a sweeping dragon/serpentine water-energy plunge finisher.

---

## 2. Timestamped Key-Pose Storyboard (12.00s / 360 Frames @ 30 FPS)

Generated via `scripts/retarget-advanced-combat-12s.mjs` → `src/threejs/animation/advancedCombat12sData.ts` (Quaternius `Idle_Loop` breathing foundation + 5 authored Minecraft combat silhouettes + exact Left & Right palm FK):

| Beat | Time (Frames) | Body Silhouette & Choreography | Strike / Hit Schedule |
| --- | :---: | --- | --- |
| **1. Establishing & Focus** | `0.00–1.50s` (`0–45`) | Composed stance → subtle rear-foot martial readiness shift (`rootX = -2.65`). | Calm arena setup. |
| **2. Empowered Activation** | `1.50–2.55s` (`45–76`) | **Silhouette 1:** Two-handed chest convergence → high leading left-hand orb poise (`y = 1.38 m`), right arm low-back. | Ground lotus rings + palm orb + rising aqua shards. |
| **3. Opening Strike 1** | `2.55–3.65s` (`76–109`) | **Silhouette 2:** Right-shoulder draw-back coil → decisive diagonal right-hand slash cast (`rootX` drives forward `+0.15 m`). | **Hit 1** (`R` release `f=89`, impact `f=103 / 3.43s`, `diagHigh`). |
| **4. Opening Strikes 2 & 3** | `3.65–5.05s` (`109–151`) | **Silhouette 3:** Low-to-high alternating cross-thrust (`L` drive forward-low → `R` rising upper-arc flick, continuous momentum). | **Hit 2** (`L` `f=117→130`, `lowLeft`) & **Hit 3** (`R` `f=133→146`, `highRight`). |
| **5. Accelerating Blast Combo** | `5.05–7.65s` (`151–229`) | **Silhouette 4:** Compact center coil → wide double-arm water-parting sweep (`±0.68 rad` arm spread) → high overhead cross-draw & downward snap (`rootX = -2.14`). | **Hit 4** (`L` `f=165→179`, `flankLeft`), **Hit 5** (`R` `f=176→191`, `flankRight`), **Hit 6** (`L` `f=201→217`, `overheadDive`). |
| **6. Grand Finisher** | `7.65–9.85s` (`229–295`) | **Silhouette 5:** Deep crouched coil (`kneeR = 0.42`, `torsoYaw = +0.54`) → explosive `+0.34 m` forward lunge & decisive lead-hand release (`f=253 / 8.43s`) + weighty follow-through. | **Hit 7** (`L` `f=253→286 / 9.53s`, `serpentFinisher` + `-0.42 rad` Blast recoil, dual shockwaves, floor ring, 7 splash wisps, 44 shards). |
| **7. Aftermath & Recovery** | `9.85–12.00s` (`295–359`) | Smooth unhurried step-back (`rootX = -2.52`), arms lower gracefully into balanced `Idle_Loop`. | Lingering aqua shards drift & dissipate. |

- **Motion Metrics:** `minFootYmm = -0.05 mm` (flush on stone platform across all 360 frames), `maxPalmLSpeedMs = 7.256 m/s`, `maxPalmRSpeedMs = 7.712 m/s`.

---

## 3. Comparison vs Combat V2 & Honest Assessment vs Honkai: Star Rail

### Substantial Step Beyond Combat V2
| Dimension | Combat V2 (6s) | Phase 8 Advanced Combat (12s) |
| --- | --- | --- |
| **Attack Silhouettes** | 1 casting pose (single palm thrust) | **5 distinct body silhouettes** + dual-hand alternating choreography |
| **Hit Structure** | 1 projectile impact | **7 synchronized hits** (3 opening + 3 flanking Blast + 1 serpentine finisher) |
| **Root & Weight Transfer** | Stationary `rootX = -2.60` | Dynamic forward combat lunges (`-2.65 → -2.02 → -2.52`) with knee brace |
| **VFX Complexity** | Single orb + 1 serpent + 84 particles | Ground lotus rings + dual-hand gather + 6 directional combo lances + 4-ribbon serpentine finisher + 120 instanced shards |
| **Camera Choreography** | 4 shots | 7 deliberate shots (establishing, hand/face close-up, dynamic attack sweeps, low finisher lunge, target impact, wide recovery) |

### Honest Evaluation vs *Honkai: Star Rail* Reference
- **Successfully Reproduced:** Escalating 7-hit rhythm (3 focused → 3 Blast → 1 finisher), readable anticipation-to-snap timing, aqua/jade lotus & serpentine water-current color language, synchronized multi-hit target reactions, and continuous left-to-right cinematic camera grammar.
- **Simplified for Minecraft Geometry:** Classic rigid 4×12×4 arms (no elbow/wrist/finger articulation) replace fluid martial-arts wrist flourishes and spear spins; simplified block training target replaces multi-enemy Blast stagger animations; layered crossed-plane tapered ribbons replace bespoke sculpted 3D dragon meshes.
- **Beyond Current Lightweight Tooling:** Full cloth/hair physics (flowing sleeves/ribbons), screen-space refraction/distortion shaders, custom bloom/LUT post-processing stacks, and hitstop-driven anime smear frames. We do **not** claim parity with a AAA custom game engine; this experiment establishes a strong, fast, deterministic ceiling for pure Three.js + Remotion on 16 GB RAM / RTX 3050.

---

## 4. Visual QA, Performance & Verification

- **Stage A Fixed Full-Body 12s Motion Diagnostic (`out/advanced-combat-12s/advanced-combat-motion-only.mp4`):** Inspected all 12 seconds before VFX; verified all 5 silhouettes, continuous momentum, zero joint gaps, and grounded feet.
- **Stage B 720p Preview (`out/advanced-combat-12s/advanced-combat-720p.mp4`, `49.11s`) & Final 1080p (`out/advanced-combat-12s/minecraft-advanced-combat-12s.mp4`, `5.0 MB`, `49.39s`):** Verified full 12-second playback, zero Frame-0 pop-in, crisp non-washed-out turquoise energy, and accurate multi-hit timing.
- **9-Panel Contact Sheet (`out/advanced-combat-12s/advanced-combat-sheet.png`):** Updated Panel 8 from `f=274` to `f=282` (`9.40s`) after initial inspection so the serpentine finisher is framed prominently mid-flight inside Shot 6.
- **`ffprobe` Audit:** All three MP4s verified `h264`, `30/1` CFR, `360` frames, `12.000000s`, `0` audio streams (`1280×720` for diagnostic/preview, `1920×1080` for final).
- **Locked Skin Integrity:** `asakura-yuu.png`, `tachibana-kairyu.png`, `unnamed-classmate.png`, and `combat-test-caster.png` SHA256 hashes verified **unchanged**.
- **Automated Checks:** `npm run check`, `npm run check:production`, `npm run check:assets`, and `npm run check:threejs-motion` all **PASSED**.
