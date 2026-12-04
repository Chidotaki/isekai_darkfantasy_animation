# Phase 6 Report — 30-Second Chapter 1 Bus Cinematic Integration

**Branch:** `feat/phase6-bus-cinematic-30s`
**Date:** 2026-12-03
**Composition:** `BusCinematic30sV1` (`1920×1080`, `30` FPS, `900` frames, `30.000s`, silent H.264)

---

## 1. Objective & Integrated Systems

Rebuilt the canonical 30-second Chapter 1 excursion bus scene (`S001: The empty seat`) as a coherent, natural-looking Minecraft cinematic combining all approved production foundations:

- **Approved Character Design V1:** `asakura-yuu` (seated by left window, holding phone) and `unnamed-classmate` (distinct unnamed male student — **not** Tachibana Kairyū). All locked V1 skin SHA256 hashes remain bit-for-bit unchanged.
- **Quaternius Authored-Motion Retargeting (CC0 1.0):** `scripts/retarget-bus-cinematic-30s.mjs` → `src/threejs/animation/busCinematic30sData.ts` (`900` frames @ `30` FPS using `Walk_Loop`, `Idle_Loop`, `Idle_Talking_Loop`, and `Sitting_Idle_Loop` with world-space foot grounding and alternating two-step corrective turn foot lifts).
- **Facial Expression V1 (Option B Cached Face-Region Compositing):** Deterministic Remotion-frame facial states (`neutral`, `attentive`, `subtle_smile`, `concerned`, gaze shifts, asynchronous blinking). Because this is a silent initial visual pass with no canonical dialogue WAVs yet, **zero fabricated lip-sync mouth movement** is used; the interaction is carried cleanly by physical blocking, gaze, and restrained expressions.
- **NPC Library V1:** All six unique background student extras (`npc-student-01` through `npc-student-06`) populate Rows 2 and 3 in `src/threejs/BusInterior.tsx` (`v1Mode = true`) with long prime-like non-synchronized behavior periods (`11s, 13s, 17s, 19s, 23s, 29s`) and independent prime blink seeds (`409, 521, 613, 727, 829, 941`).
- **Canonical Bus Environment & Morning Lighting:** `BusInterior` + `BusLighting` (`Three.js` + `React Three Fiber` + `Remotion`).

---

## 2. Cinematic Shot & Performance Continuity (900 Frames / 30.00s)

All five story beats share one absolute scene clock, consistent morning light, and the same side of the interaction axis (zero debug overlays, zero rapid cuts):

| Shot | Time (Frames) | Camera & Staging | Performance & Facial Integration |
| --- | --- | --- | --- |
| **Shot 1: Cabin Establishing** | `0.00–6.50s` (`0–194`) | Gentle wide aisle push-in (`fov 46`). Frames Yuu alone by the left window, the empty adjacent seat, and all 6 unique background NPCs. | Yuu calmly looks at his phone (`neutral`, subtle window glance at `3.4–5.7s`); background NPCs exhibit quiet secondary life; unnamed classmate begins walking forward at `5.0s`. |
| **Shot 2: Approach & Stepped Turn** | `6.50–12.50s` (`195–374`) | Restrained aisle medium-wide (`fov 43`) exposing feet and aisle clearance. | Unnamed classmate walks forward via retargeted `Walk_Loop`, decelerates cleanly to planted stop at `z = 0.2400`, and executes a two-step turn (`11.0–12.1s`, `0° → -61.9°`) while Yuu begins looking up. |
| **Shot 3: The Question (Two-Shot)** | `12.50–16.80s` (`375–503`) | Balanced medium two-shot (`fov 41`): Yuu left, empty seat center, classmate right with clean headroom. | Classmate blends `Idle_Talking_Loop` + restrained right-hand gesture toward empty seat (`subtle_smile`, gaze left); Yuu lowers phone slightly and listens (`attentive`, gaze right). |
| **Shot 4A: Yuu Close-Up** | `16.80–19.60s` (`504–587`) | Intimate medium close-up on Yuu (`fov 34`) with `npc-student-01` & `02` naturally framed behind. | Showcases Facial Expression V1 clearly: Yuu gives a calm brief reply nod + subtle glance toward the empty seat (`attentive`, independent blink, closed mouth). |
| **Shot 4B: Hesitation Two-Shot** | `19.60–22.50s` (`588–674`) | Return to balanced two-shot (`fov 41`). | Classmate glances back over shoulder toward other students (`concerned`, gaze right), hesitates, gives a polite apologetic nod (`subtle_smile`), and begins turning away. |
| **Shot 5A: Departure** | `22.50–26.80s` (`675–803`) | Wide aisle departure (`fov 43`). | Classmate completes his two-step turn (`21.9–22.85s`, `-61.9° → -180°`) and walks smoothly back down the aisle via `Walk_Loop` toward the other students; Yuu briefly watches (`concerned` → `neutral`). |
| **Shot 5B: Empty Seat Hold** | `26.80–30.00s` (`804–899`) | Quiet empty-seat hold (`fov 38`). | Yuu calmly lowers his gaze back to his phone beside the vacant seat as morning trees glide past the window. |

---

## 3. Motion Retargeting & Visual QA Results

### Retargeting Metrics (`BUS_CINEMATIC_30S_METRICS`)
- **Yuu seated alignment:** `yuuSeatCushionTopY = 0.3016 m`, `yuuShoeBottomY = 0.0000 m` (shoes flush on bus floor, zero seat/armrest clipping).
- **Classmate aisle path (`x = 0.58 m`):** `startZ = -2.6505 m` → `stopZ = 0.2400 m` → `endZ = -2.1134 m`.
- **Planted-foot drift (straight walk):** `3.133 mm` max world-space stance drift.
- **Floor clearance:** `classmateMinFootYmm = -0.05 mm` (flush on aisle floor).
- **Turn foot-lift audit:** Alternating lifted steps verified on Turn 1 (`+20.19 mm` L, `+9.01 mm` R) and Turn 2 (`+11.99 mm` R, `+17.87 mm` L) with support foot locked at `0.0 mm`.

### Visual QA Findings & Corrections Applied
1. **Representative Frame Sheet (`out/bus-cinematic-30s/bus-cinematic-30s-sheet.png`):** Initial pass revealed tight top headroom above the standing classmate in Shot 2 (`f=345`) and Shot 4B (`f=615`). Raised `target.y` (`+0.06 m`) and pulled camera `z` back slightly (`+0.12 m`, `fov 41–43`) in Shots 2, 3, and 4B before rendering the video passes; confirmed clean headroom in updated sheet and final MP4.
2. **Full 30-Second Low-Res Preview (`out/bus-cinematic-30s/bus-cinematic-30s-lowres.mp4`, `854×480`, `87.94s` render):** Inspected across all 30 seconds at playback speed. Verified smooth walk/deceleration/stop, natural seated posture and phone hold, readable facial expressions in close-up and two-shot, non-synchronized background NPC life, and zero Frame-0 pop-in.
3. **Final 1080p Render (`out/bus-cinematic-30s/bus-cinematic-30s.mp4`, `1920×1080`, `22.4 MB`, `111.86s` render @ `--concurrency=1 --gl=angle`):** Inspected across all 30 seconds; confirmed crisp textures, consistent morning lighting, zero clipping, and zero Frame-0 pop-in.

---

## 4. Verification Results

### `ffprobe` Stream Audit
- **`out/bus-cinematic-30s/bus-cinematic-30s.mp4`:** `codec_name=h264`, `width=1920`, `height=1080`, `r_frame_rate=30/1`, `nb_frames=900`, `duration=30.000000`, `audio_streams=0`.
- **`out/bus-cinematic-30s/bus-cinematic-30s-lowres.mp4`:** `codec_name=h264`, `width=854`, `height=480`, `r_frame_rate=30/1`, `nb_frames=900`, `duration=30.000000`, `audio_streams=0`.

### Locked V1 Skin Integrity (Unchanged)
| File | SHA256 | Status |
| --- | --- | --- |
| `public/assets/voxel-skins/asakura-yuu.png` | `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` | **MATCH** |
| `public/assets/voxel-skins/tachibana-kairyu.png` | `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` | **MATCH** |
| `public/assets/voxel-skins/unnamed-classmate.png` | `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` | **MATCH** |

### Automated Checks
- `npm run check` (`tsc --noEmit`): **PASSED**
- `npm run check:production`: **PASSED**
- `npm run check:assets`: **PASSED**
- `npm run check:threejs-motion`: **PASSED**

---

## 5. Remaining Animation Limitations

1. **Turning clips:** Quaternius UAL CC0 does not include dedicated 90°/180° stepping-turn mocap clips; turns remain cleanly authored via alternating two-step corrective foot lifts layered over `Idle_Loop` and paired with restrained camera framing.
2. **Dialogue audio & lip-sync:** Intentionally omitted in this silent initial visual pass; once approved Chapter 1 dialogue WAVs and timestamps are provided, `CharacterSpeechCue` envelopes can be plugged directly into `evaluateFaceState()` in `BusCinematic30sV1.tsx` without changing blocking or rigging.
3. **Hand/finger articulation:** Minecraft V1 characters use classic 4×12×4 arms without articulated fingers; phone grip relies on clean wrist/arm inward positioning over Yuu's lap.
