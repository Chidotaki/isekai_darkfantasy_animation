# Motion evidence and authoring

## Reference boundary

[Squared Academy](https://www.youtube.com/watch?v=41WcPlXcanI), [Desert Arena Survival](https://www.youtube.com/watch?v=3_4sKuOsxBA) and [Songs of War](https://songs-of-war-wiki.fandom.com/wiki/Songs_of_War) were reference leads. I could verify listings, descriptions or promotional imagery, but the available pages did not provide playable sequences for frame inspection. I cannot attribute specific timing, poses, curves or rig settings to those films or to Black Plasma Studios. The video analysis tool had no supplied copy of the films. No footage was downloaded. The frame observations below come from local Ekza animation.

The [Animation Mentor breakdown example](https://content.animationmentor.com/pdfs/TipsAndTricks_Volume1.pdf#page=97) illustrates how intermediate spacing changes timing between fixed extremes. The [Blender motion path workflow](https://docs.blender.org/manual/en/latest/animation/motion_paths.html) makes point motion inspectable over time. I applied those ideas to the original pose sequence and authored original intermediate poses. The new curves and relative timing are reconstruction choices.

## Why the 34.1 motion reads as repositioning

The historic `seamless/motion.mjs` prop function interpolates six independent joint blocks with cosine easing. Each block stops the affected channels before the next. The left arm and leg angles remain constant. Hips and chest turn, moving both feet. There is no world-space orientation curve or roll objective. The six-degree grip contract already existed. A different skin or a stronger grip lock would leave those angle choices intact.

I sampled all 144 frames of the prior textured export through Three.js, using the geometry-only loader for telemetry. The first 96 samples and last 48 represent separate speeds. No displacement across the restart enters these statistics.

| Original frame | Grip X in m | Long axis XYZ | Tip XYZ in m |
|---|---:|---|---|
| 96 | −0.44 | −.62, .41, .66 | −1.02, 1.13, .43 |
| 110 | −0.50 | −.38, .88, .27 | −.84, 1.75, −.07 |
| 120 | −0.63 | .28, .86, .42 | −.35, 1.89, .16 |
| 124 | −0.47 | .44, .85, .31 | −.06, 1.75, .64 |
| 128 | .18 | .61, .74, −.27 | .75, 1.58, .15 |
| 136 | .22 | .63, .58, −.52 | .80, 1.34, −.25 |
| 143 | −.18 | .68, .60, .42 | .46, 1.33, .79 |

During frames 120–129 the grip traveled 1.398 m and the tip 1.726 m. Subtracting grip displacement per sample left 0.801 m of relative tip path. These path lengths cannot be added as scalar contributions. Orientation traveled 150.6° in quaternion space, yet the largest long-axis separation was only 46.7° and elevation stayed between 47.8° and 60.5°. The edge changes from (.94, −.17, −.29) at 120 to (−.79, .54, −.30) at 128. Much of the rotation changes the face.

Across the normal take, local wrist travel was 83.4°, shoulder 153.2°, elbow 61.5°, chest 71.4°, hips 87.2° and socket 0°. Long-axis separation reaches 119.6° across the whole take. The finding is a combined translation, turning body and arm rotation with persistently positive elevation. A constant world quaternion would be an incorrect diagnosis. The previous slash remains unaccepted.

## Coordinate contract

[Frame inspector](../../../scripts/project-ekza/phase34-2/frame.mjs) measures the six exported boxes in group space. The largest core extent gives the long axis, signed toward the tip cap. The perpendicular offset of the bright strip gives the designated edge. Edge cross long gives the broad face normal. The right-handed basis is ordered face, edge, long. The reverse directions are the negatives of these axes. A unit determinant check, measured axial extents and a handle containment check guard the interpretation. This is specific to the current axis-aligned PixelSword.

Yuu's grasp and model origin coincide. The handle center sits 1.82 mm forward of that point. Pommel and guard centers have local Z −0.1542 and 0.16796 m. The core starts at (0, .008, .18408), its center is (0, .008, .54079) and the forward cap center is (0, .014, .94). These actual surface samples differ from the engineering centerline. The older 32 mm radius capsule misses part of the strip reaching 53 mm from center. Narrow phase uses the measured boxes against skinned triangles. The handle and pommel are excluded from this check.

The expected transform is hand world × character grip local × inverse weapon grip local. The visible group inherits the actual socket exactly once. The check compares its world pose against that product. The V2 palm offset is −0.7 px along hand Y. V1 has different distal pivots and a different guard offset, so the principal four-panel comparison uses the two V2 profiles. `data/original-144.json` and each study record the bounds, matrices as translation and quaternion pairs, body pivots, axes, contacts and trajectories.

## Authoring and playback

[Studies](../../../scripts/project-ekza/phase34-2/studies.mjs) use an actor-facing reach orbit. Each key stores normalized time, orbit azimuth, elevation, elbow aperture, bank, pitch, roll, hip yaw, total chest yaw, lean, lateral shift, lowering, free-arm angle and gaze pitch. Travel follows a shape-preserving cubic. The reach parameters and measured arm lengths define a grip target relative to the moving shoulder. The same orbit plus bank, pitch and roll defines the complete intended orientation. Analytic chain decomposition shares bank with the upper arm and leaves the local elbow a hinge. The wrist closes the remaining frame. There is no animated prop correction or separate viewmodel.

The plane is a directional reference for blocking and evaluation. Its origin and basis are in the actor frame. Local +Y is up and +Z is forward. Plotted directions use the yaw-zero take. At other headings the actor frame rotates the entire orbit. The plane does not project the mesh onto a flat path. The evaluated tip and target share the authored parametric model. Their residual measures export and reconstruction error, independently of whether the authored trajectory looks convincing.

| Study | Main tip displacement XYZ in m | Largest plane distance in m | Bright side leading |
|---|---|---:|---:|
| Horizontal | 1.97, −.37, .09 | .23 | 100% |
| Descending diagonal | 1.24, −1.65, .99 | .45 | 0% |
| Vertical | .17, −1.44, 1.79 | .15 | 9% |
| Rising diagonal | 1.79, 1.26, −.11 | .45 | 100% |

The main window is 39–74% of each take. The last column counts positive strip-axis dot products with the next tip displacement. The opposite side leads most descending frames. The bright strip is a visual convention. A future art decision is whether the same side should lead every category. The horizontal arc drops 37 cm. The diagonal sweeps depart visibly from their nominal planes. These are real deviations.

The pose sheets show preparation at 27–40%, the passing pose at 50%, the transition at 59%, the extension around 70% and the exit. S1 opens broadly and turns across the body. It can disappear edge-on from the front, so the elevated view matters. S2 descends across the silhouette. S3 has strong depth foreshortening from the front and reads better from the side. S4 starts below the waist and rises before settling. S6 begins with a low hold, builds into S2 and recovers at a different height. The free arm, pelvis, head, torso and stance use separate channels. Their rhythm still needs visual review.

[Debug example](evidence/debug.png) shows front, side, top and oblique projections. The cyan and gold curves are the measured cap and grip. Dashed white indicates intent, red connects divergent endpoints, rose shows the bright side and green the face. Tiny errors can make the target and evaluation coincide. Numeric residuals and frame stepping remain available. The small dots are every tenth 60 Hz sample. No diagnostic path appears in the clean films.
