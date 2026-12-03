# Phase 5 Report — Facial Expression Polish & NPC Library V1

**Branch:** `feat/phase5-facial-npc-v1`
**Date:** 2026-12-03
**Pipeline:** Three.js + React Three Fiber + Remotion + Cached Face-Region Compositing (Option B)

---

## 1. Executive Summary

Phase 5 completed the final facial expression polish, rendered and visually inspected the 6-second facial animation demo, created a reusable library of **six unique high-school student background NPCs** (`npc-student-01` through `npc-student-06`), integrated them into the canonical excursion bus interior with non-synchronized blinking and subtle facial cues, and delivered both the NPC roster contact sheet and a 6-second 1080p bus crowd animation test.

All three locked Character Design V1 skins (`asakura-yuu.png`, `tachibana-kairyu.png`, `unnamed-classmate.png`) remain **bit-for-bit unchanged**.

---

## 2. Part 1 & Part 2 — Final Facial Expression Polish & 6s Demo

### Targeted Refinements (`src/threejs/animation/facialExpressions.ts`)
Only the three remaining weak presets were refined; `neutral`, `blink`, `attentive`, `surprised`, `eyes_closed`, and `speaking` were preserved unchanged:

1. **`concerned`:** Restrained worried inner-brow raise (`y=11`) with subtle outer-brow softness (`y=12`), gaze-safe sclera protection (`state.gaze === 'center'`), and a closed, subtly uneven mouth (`x=11..12` at `y=15` in `mouthClosed` / `mouthShadow`, eliminating any surprised open-mouth read).
2. **`annoyed`:** Lowered heavy brows (`y=12`), slightly narrowed upper eye row (`y=13` eyelid tint), and a closed compressed frown (`x=11..12` at `y=15` in `mouthClosed` with `skinShade` cheek tension, completely eliminating the prior shouting read).
3. **`subtle_smile`:** Compact warm smile (`x=11..12` at `y=15`) with minimal outer corner lift (`skinShade` at `x=10, 13` on `y=14`), avoiding the prior flat 4px stripe while keeping Yuu's smile restrained and the unnamed classmate's slightly warmer.

### Visual QA Results
- **Close-up 9-panel sheet** (`out/motion-test/facial-expression-sheet.png`): All 9 expressions are clearly distinguishable, authentic to 8×8 Minecraft pixel art, and free of protruding geometry.
- **Bus-distance readability** (`out/motion-test/facial-bus-distance-check.png`, `z = 2.52m, fov = 40`): Neutral, Blink, Surprised, Subtle Smile, Concerned, and Annoyed remain readable at canonical bus Shot 2 framing.
- **6-second facial demo** (`out/motion-test/minecraft-facial-expression-test.mp4`):
  - `ffprobe`: `h264`, `1920×1080`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams.
  - Zero Frame-0 pop-in; smooth deterministic blinks, gaze shifts, expression transitions, and speaking mouth states.

---

## 3. Part 3 & Part 4 — Reusable NPC Library V1 (6 Unique Student Extras)

Generated via `scripts/generate-minecraft-skins.py` (`paint_student_npc()` + `NPC_SPECS`) as validated `64×64` RGBA Minecraft skins, synchronously embedded into `src/threejs/voxelSkinData.ts`, and registered in `src/threejs/characterV1.ts` and `src/threejs/animation/facialExpressions.ts`:

| ID | Display Name | Scale | Prime Blink Seed | Visual Design Summary | SHA256 |
| --- | --- | :---: | :---: | --- | --- |
| `npc-student-01` | NPC 01 (Male) | `0.99` | `409` | Short dark charcoal hair, steel-blue eyes, navy blazer with slate-gray tie | `17F503D638E62A5492F9B47169D9F451DC0D360015E2D69D99EE496E020ACD22` |
| `npc-student-02` | NPC 02 (Female) | `0.96` | `521` | Dark-brown bob haircut, warm amber eyes, navy blazer with burgundy ribbon & skirt | `EAA443FCE96EFC0BAA380945C62AB822DED6B8E0B3060472BB87646B99B5131E` |
| `npc-student-03` | NPC 03 (Male) | `1.01` | `613` | Warm chestnut parted hair, olive-brown eyes, pale-blue shirt with navy tie | `AEAF318B509348EB4F791E55392031BA1DE5FC0008B6EB51495D38679499CF8A` |
| `npc-student-04` | NPC 04 (Female) | `0.97` | `727` | Black shoulder-length hair, deep-slate eyes, navy blazer with crimson ribbon & white socks | `C6255C72C5B2BD8CDDE8DF60E4D5B85FDF972BB3E5247E46A5C8B726ECED9969` |
| `npc-student-05` | NPC 05 (Male) | `1.00` | `829` | Dark ash-brown cropped hair, cool-gray eyes, charcoal vest under blazer with teal tie | `83A2A36090BE7F9C9A182E8CBE62BEF388DE5CA03F5D3B7E22DBA94A99805D83` |
| `npc-student-06` | NPC 06 (Female) | `0.96` | `941` | Side-tucked mid-brown hair, hazel-green eyes, cream vest under blazer with burgundy ribbon | `4303F102898B9EC08C6A387D1F6D5336C7D3C34706F3AD7E27FC139A2038EFD2` |

### Locked Character Design V1 Hash Verification (Unchanged)
| File | Locked SHA256 | Status |
| --- | --- | --- |
| `public/assets/voxel-skins/asakura-yuu.png` | `3D7657CAFFFF92F6763FB55439F28C559C3218A0E7ED086FFC5F1BE2E0D00A6A` | **MATCH (Unchanged)** |
| `public/assets/voxel-skins/tachibana-kairyu.png` | `3D5D84638568F19905F6579E50329DFD3D17FC9B02F784BEE3ED5EFD78868DB7` | **MATCH (Unchanged)** |
| `public/assets/voxel-skins/unnamed-classmate.png` | `64DC6684A70FE3648BDE212750B0396BFE32C1C9023F539CACC5300E64ECA6B1` | **MATCH (Unchanged)** |

---

## 4. Part 5, 6 & 7 — Bus Integration, Roster Preview & Crowd Animation Test

### Bus Interior Integration (`src/threejs/BusInterior.tsx`)
- Updated `V1BackgroundStudent` (`v1Mode = true`) to populate all six background seats with `npc-student-01` through `npc-student-06` (never reusing Yuu or Kairyū).
- Each NPC uses `evaluateFaceState()` with its own prime `defaultBlinkSeed` and distinct non-synchronized seated behavior:
  - `npc-student-01` & `npc-student-02` (Row 2 left): quietly conversing (`attentive` → `subtle_smile`, subtle speaking envelope on `npc-student-02`).
  - `npc-student-03` (Row 3 left-aisle): briefly turns head toward the aisle (`attentive`, gaze right) then settles forward.
  - `npc-student-04` (Row 3 right-aisle) & `npc-student-06` (Row 2 right-window): calm window-gazing with subtle drift.
  - `npc-student-05` (Row 3 right-window): attentive posture slightly angled toward seatmate.
- Legacy `Student` (`v1Mode = false`) remains untouched for backward compatibility.

### Visual QA — Roster & Crowd Test (`src/threejs/NpcLibraryAndCrowdTest.tsx`)
1. **Roster Contact Sheet (`MinecraftNpcLibraryPreview` → `out/motion-test/npc-library-preview.png`):**
   - Verified all 6 NPCs in Front (neutral), 3/4 (expressive), and Seated (`0.302m` studio seat) views.
   - All silhouettes are distinct, clean, and cohesive with the approved high-school uniform palette; zero exposed neck pegs or floating shoes.
2. **Low-Res Crowd Preview (`MinecraftNpcCrowdTestLowRes` → `out/motion-test/npc-crowd-test-lowres.mp4`, `854×480`):**
   - Inspected first; identified slight Row 3 occlusion behind `npc-student-02` and understated window-gaze on `npc-student-06`.
   - Adjusted aisle camera height/parallax (`y = 1.48 → 1.44`, `x = 0.68 → 0.58`) and added gentle window-gaze drift to `npc-student-06`.
3. **Final 1080p Crowd Test (`MinecraftNpcCrowdTest` → `out/motion-test/npc-crowd-test.mp4`):**
   - `ffprobe`: `h264`, `1920×1080`, `30/1` CFR, `180` frames, `6.000000s`, `0` audio streams, `4.7 MB`.
   - Visually verified: Asakura Yuu seated by the left window with phone, subtle glance up and return; all 6 unique background NPCs clearly visible, blinking non-synchronously with restrained, natural background life and zero Frame-0 pop-in.

---

## 5. Part 8 — Performance, Texture Cache & Verification

- **Texture Cache Architecture:** Bounded 256-entry LRU cache (`getCachedFaceTexture()`) storing `64×64` RGBA `THREE.DataTexture` instances (`16 KB` raw texture memory per unique `(character, preset, gaze, blink, mouth)` key; `< 4 MB` worst-case VRAM ceiling).
- **Render Performance (16 GB RAM / RTX 3050, `--concurrency=1 --gl=angle --is-production=false`):**
  - `MinecraftNpcCrowdTest` (`1920×1080`, 180 frames, 7 animated V1 characters inside canonical bus): **`33.66s` total wall time** (~`0.187s/frame` including bundling and H.264 CRF-18 encoding).
  - Zero memory leaks or browser tab crashes under sequential rendering.
- **Automated Checks:**
  - `npm run check` (`tsc --noEmit`): **PASSED**
  - `npm run check:production`: **PASSED**
  - `npm run check:assets`: **PASSED**

---

## 6. Remaining Limitations & Next-Step Readiness

- All 6 NPCs currently share classic 4px-arm Steve-style geometry (matching Character Design V1); slim 3px-arm variants can be added later if desired without changing the facial compositing system.
- Background NPCs in the bus currently perform seated micro-behaviors; standing/walking crowd placement can reuse the existing Quaternius retargeting pipeline directly since every NPC conforms to `CharacterV1Id`.
