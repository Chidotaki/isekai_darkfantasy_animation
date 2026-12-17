# Phase 35 · Cinematic neutral

**PENDING_HUMAN_REVIEW** · [Draft PR #15](https://github.com/Chidotaki/isekai_darkfantasy_animation/pull/15)

**Recommendation — B for Yuu.** A reads as more relaxed and C as more alert. B keeps a hint of E04’s inward brow slope with less tension, more open lids and a short, level mouth. Kairyu has a slightly raised brow, more open eyes and a wider resting mouth. Judge both on recognizable identity and continuity into emotion.

The previous intensity blend reduced drawing detail to zero, thickened brows and skipped mouth drawing. The active face now repaints all features on every seek. Expression, reaction, blink, gaze and articulation share each actor’s resting pose. The historical V1 material stands in for the previous E01 in comparisons. All four archived F01 views confirmed they looked identical.

## Local review in `out/phase35/`

- `NEUTRAL_CANDIDATES.png` compares Yuu A–C with V1, prior E01, E04 and E15.
- `NEUTRAL_BEFORE_AFTER.png` shows both actors frontally and at three-quarter view.
- `UPDATED_YUU_EXPRESSIONS.png` and `UPDATED_KAIRYU_EXPRESSIONS.png` show E01–E18.
- `NEUTRAL_TRANSITIONS.mp4` holds the camera and head fixed as Yuu moves into serious, soft smile and worried, returning to neutral each time. The 11-second file decoded at 960×600, 330 frames at 30 fps. Chromium reached the end with three reported playback drops.

Both actors passed all 18 presets at 0, 10, 25, 50, 75 and 100%. Every zero matched the new rest. All 34 full-strength E02–E18 portrait crops matched their previous renders. Inspected intermediate frames retained the same eye and mouth treatment through gaze changes, blinks and recovery. Small contours still step on the voxel grid. Mouth layering passed the existing tests. No dialogue was rendered.

V1 skin hashes and M03, M14 and M04 checks passed. Rig, geometry, motion composition and security controls remain unchanged. Shiori stays in the prior 2D study. For a local rerun use the [existing tools](PHASE35_FACIAL_REVIEW.md#reproduce) and these commands only.

```powershell
node scripts/project-ekza/phase35/check.mjs
node scripts/project-ekza/phase35/build.mjs
node scripts/project-ekza/phase35/neutral.mjs --film
node scripts/project-ekza/phase35/encode.mjs --neutral
```
