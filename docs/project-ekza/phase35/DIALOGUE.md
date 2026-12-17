# Yuu and Kairyū · Vietnamese dialogue test

Noncanonical study for human review. The approved [neutral study](NEUTRAL_CORRECTION.md) at `0756a22` supplies the face, viewer and GLBs. Its video SHA-256 remains `c30d3463f540e182010e987e988e2ba9dc1aacfdecb69f254334ef5f6c6ef623`.

## Local outputs

Both files are under `D:\AnimationEngineProject\out\ekza-seamless-v2\out\dialogue\`.

| File | Contents |
|---|---|
| FACIAL_HEAD_PREVIEW.mp4 | 640×360, 6 seconds from scene time 2.5–8.5, 180 frames with audio |
| YUU_KAIRYU_DIALOGUE.mp4 | 1280×720, 15 seconds, 450 frames at 30 fps, H.264 and mono AAC |

## Implementation

- `src/threejs/animation/ekzaFace/dialogue.mjs` layers smooth head rotations, partner gaze, brow accents and articulation over the existing expression and blink controller. `surface.mjs` exposes the same painter for evaluated poses. For moving bodies, sample the mixer first, pass each fresh local head quaternion to `turn`, then call both `perform` functions with the other actor’s eye point. The study uses the standing bind poses.
- `scripts/prepare-speech.mjs` now shares its PCM reader, level analysis and WAV writer through `scripts/speech-pcm.mjs`. In `scripts/project-ekza/phase35/dialogue/`, `voice.ps1`, `takes.json` and `mix.mjs` create two local Microsoft An takes with distinct pitch and pacing. “Kai Riu” guides pronunciation. Yuu’s track spans 3.03–6.33 s and Kairyū’s spans 9.00–12.57 s. Smoothed audio energy drives opening. Twenty-one word markers guide authored vowel families and lip closures. Expression corners remain active.
- `scripts/project-ekza/phase35/build.mjs` adds a separate dialogue build. The dialogue folder holds acting keys in `score.mjs`, staging in `scene.mjs`, and the browser, capture and encoding steps in `entry.mjs`, `render.mjs` and `encode.mjs`. The two-shot cuts to Yuu at 2.8 s, Kairyū at 7.1 s and back at 12.9 s.

## Review and limits

I listened to both takes and inspected preview frames, then widened the reverse angles to keep the listener readable and softened tooth highlights. Samples from the encoded scene show Yuu’s hesitant glance, Kairyū’s turn, the pause after “Chưa đâu” and Yuu’s closing nod. Voxel contours and fine collar edges still step at close range. The two voices share a synthetic timbre. Word-level shaping approximates pronunciation without phoneme alignment. Body poses stay fixed. No human approval is implied.

FFprobe decoded both videos. Chromium played the final file through with zero reported drops. Decoded audio levels aligned with both source mixes to the nearest frame. Across 450 frames, head rotation stayed below one degree per frame, speech retained emotional corners and silent actors kept their underlying mouth pose. Repeated seeks, expression tests, skin hashes and M03, M14 and M04 checks passed.

## Reproduce locally

Use the existing development tools and Windows PowerShell 5.1 with a Vietnamese voice. Alternatively supply the two local 16-bit PCM WAVs at the manifest paths. Remove stale word sidecars for replacement takes to use amplitude alone. Keep takes and renders local.

```powershell
$dir = 'scripts/project-ekza/phase35'
powershell.exe -NoProfile -File "$dir/dialogue/voice.ps1"
node "$dir/dialogue/mix.mjs"
node "$dir/build.mjs" --dialogue
node "$dir/dialogue/render.mjs" --preview
node "$dir/dialogue/encode.mjs" --preview
node "$dir/dialogue/render.mjs" --final
node "$dir/dialogue/encode.mjs"
```
