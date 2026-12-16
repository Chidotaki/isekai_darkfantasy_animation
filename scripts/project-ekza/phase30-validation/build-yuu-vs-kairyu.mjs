import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ENGINE_URL = pathToFileURL('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js').href;
const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-validation';

async function main() {
  const eng = await import(ENGINE_URL);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Author the complete 24-second Yuu vs Kairyu duel declaratively via EkzaSceneBuilder
  const builder = eng
    .createSceneBuilder('yuu_vs_kairyu_24s')
    .config({
      fps: 60,
      durationSec: 24.0,
      floorY: 0,
      enableFootPlanting: true,
      physicsAssist: { weightTransferStrength: 0.38, overlapStrength: 0.45, artisticOverride: 0.15 },
    })
    .addCharacter('yuu', 'asakura-yuu', [0, 0, -1.05], 0)
    .addCharacter('kairyu', 'tachibana-kairyu', [0, 0, 1.05], Math.PI);

  // Yuu Action Timeline (24.0s total) — calibrated strides keep fighters at clean [1.05m..1.25m] engagement spacing
  builder
    .addAction('yuu', 'guard', 0.8)                                  // 0.0 -> 0.8 (z=-1.05)
    .addAction('yuu', 'advance', 0.9, { strideM: 0.42 })             // 0.8 -> 1.7 (z=-0.63)
    .addAction('yuu', 'anticipation', 0.7)                           // 1.7 -> 2.4
    .addAction('yuu', 'diagonalSlash', 1.1, { intensity: 1.05 })     // 2.4 -> 3.5 (+0.168 -> z=-0.46) (Clash #1 @ 2.86)
    .addAction('yuu', 'recoil', 0.7)                                 // 3.5 -> 4.2 (-0.08 -> z=-0.54)
    .addAction('yuu', 'retreat', 1.2, { strideM: 0.34 })             // 4.2 -> 5.4 (-0.34 -> z=-0.88)
    .addAction('yuu', 'sidestep', 0.85, { side: 'R', strideM: 0.72 })// 5.4 -> 6.25 (Evasion #1 @ 6.02)
    .addAction('yuu', 'sidestep', 0.85, { side: 'L', strideM: 0.72 })// 6.25 -> 7.10 (x=0, z=-0.88)
    .addAction('yuu', 'block', 1.1)                                  // 7.10 -> 8.20 (Clash #2 @ 7.62)
    .addAction('yuu', 'recovery', 0.8)                               // 8.20 -> 9.00
    .addAction('yuu', 'horizontalSlash', 1.1, { intensity: 1.0 })    // 9.00 -> 10.10 (+0.14 -> z=-0.74)
    .addAction('yuu', 'diagonalSlash', 1.2, { intensity: 1.0 })      // 10.10 -> 11.30 (+0.16 -> z=-0.58) (Kairyu dodges @ 10.65)
    .addAction('yuu', 'verticalSlash', 1.3, { intensity: 1.05 })     // 11.30 -> 12.60 (+0.168 -> z=-0.41) (Clash #3 @ 12.05)
    .addAction('yuu', 'recovery', 0.9)                               // 12.60 -> 13.50
    .addAction('yuu', 'retreat', 0.9, { strideM: 0.14 })             // 13.50 -> 14.40 (z=-0.55)
    .addAction('yuu', 'guard', 0.9)                                  // 14.40 -> 15.30
    .addAction('yuu', 'highParry', 1.3)                              // 15.30 -> 16.60 (Clash #4 @ 16.05)
    .addAction('yuu', 'stagger', 0.7, { intensity: 0.90 })           // 16.60 -> 17.30 (-0.18 -> z=-0.81)
    .addAction('yuu', 'recovery', 0.7)                               // 17.30 -> 18.00
    .addAction('yuu', 'advance', 0.7, { strideM: 0.28 })             // 18.00 -> 18.70 (z=-0.53)
    .addAction('yuu', 'weaponClash', 1.2)                            // 18.70 -> 19.90 (Clash #5 @ 19.35)
    .addAction('yuu', 'disengage', 1.6, { strideM: 0.48 })           // 19.90 -> 21.50 (z=-0.96)
    .addAction('yuu', 'recovery', 1.0)                               // 21.50 -> 22.50
    .addAction('yuu', 'guard', 1.5);                                 // 22.50 -> 24.00

  // Kairyu Action Timeline (24.0s total, coordinated event-by-event)
  builder
    .addAction('kairyu', 'guard', 0.9)                               // 0.0 -> 0.9 (z=+1.05)
    .addAction('kairyu', 'advance', 0.9, { strideM: 0.42 })          // 0.9 -> 1.8 (z=+0.63)
    .addAction('kairyu', 'guard', 0.6)                               // 1.8 -> 2.4
    .addAction('kairyu', 'highParry', 1.1)                           // 2.4 -> 3.5 (Clash #1 @ 2.86, z=+0.63)
    .addAction('kairyu', 'horizontalSlash', 1.0)                     // 3.5 -> 4.5 (z=+0.49)
    .addAction('kairyu', 'recovery', 0.9)                            // 4.5 -> 5.4
    .addAction('kairyu', 'thrust', 1.2, { intensity: 0.90 })         // 5.4 -> 6.6 (z=+0.27; Yuu evades sideways @ 5.95)
    .addAction('kairyu', 'retreat', 0.5, { strideM: 0.16 })          // 6.6 -> 7.10 (z=+0.43)
    .addAction('kairyu', 'diagonalSlash', 1.1, { intensity: 1.0 })   // 7.10 -> 8.20 (z=+0.27 -> Clash #2 @ 7.62 sep=1.15m!)
    .addAction('kairyu', 'stagger', 0.8, { intensity: 0.90 })        // 8.20 -> 9.00 (z=+0.45)
    .addAction('kairyu', 'lowParry', 1.0)                            // 9.00 -> 10.00
    .addAction('kairyu', 'dodge', 1.2, { side: 'L', strideM: 0.40 }) // 10.00 -> 11.20 (Evades @ 10.65)
    .addAction('kairyu', 'deflection', 1.4)                          // 11.20 -> 12.60 (Clash #3 @ 12.05)
    .addAction('kairyu', 'retreat', 0.9, { strideM: 0.12 })          // 12.60 -> 13.50 (z=+0.62)
    .addAction('kairyu', 'guard', 1.0)                               // 13.50 -> 14.50
    .addAction('kairyu', 'anticipation', 0.8)                        // 14.50 -> 15.30
    .addAction('kairyu', 'counterattack', 1.3, { intensity: 1.1 })   // 15.30 -> 16.60 (z=+0.48 -> Clash #4 @ 16.05 sep=1.11m!)
    .addAction('kairyu', 'recoil', 0.7)                              // 16.60 -> 17.30 (z=+0.56)
    .addAction('kairyu', 'guard', 0.7)                               // 17.30 -> 18.00
    .addAction('kairyu', 'anticipation', 0.7)                        // 18.00 -> 18.70
    .addAction('kairyu', 'diagonalSlash', 1.2, { intensity: 1.0 })   // 18.70 -> 19.90 (z=+0.40 -> Clash #5 @ 19.35 sep=0.98m!)
    .addAction('kairyu', 'disengage', 1.6, { strideM: 0.50 })        // 19.90 -> 21.50 (z=+0.86)
    .addAction('kairyu', 'recovery', 1.0)                            // 21.50 -> 22.50
    .addAction('kairyu', 'guard', 1.5);                              // 22.50 -> 24.00

  // Shared Synchronized Interaction Timeline (5 clashes + 2 verified evasions)
  builder
    .addInteraction('clash', 'yuu', 'kairyu', 2.86, { id: 'clash_1', leadInSec: 0.16, holdDurationSec: 0.16, releaseSec: 0.24, targetZone: 'mid', impulseStrength: 0.95 })
    .addInteraction('evasion', 'kairyu', 'yuu', 6.02, { id: 'evasion_1' })
    .addInteraction('clash', 'kairyu', 'yuu', 7.62, { id: 'clash_2', leadInSec: 0.16, holdDurationSec: 0.14, releaseSec: 0.24, targetZone: 'mid', impulseStrength: 0.90 })
    .addInteraction('evasion', 'yuu', 'kairyu', 10.65, { id: 'evasion_2' })
    .addInteraction('clash', 'yuu', 'kairyu', 12.05, { id: 'clash_3', leadInSec: 0.16, holdDurationSec: 0.18, releaseSec: 0.26, targetZone: 'high', impulseStrength: 1.05 })
    .addInteraction('clash', 'kairyu', 'yuu', 16.05, { id: 'clash_4', leadInSec: 0.18, holdDurationSec: 0.20, releaseSec: 0.28, targetZone: 'high', impulseStrength: 1.15 })
    .addInteraction('clash', 'yuu', 'kairyu', 19.35, { id: 'clash_5', leadInSec: 0.16, holdDurationSec: 0.16, releaseSec: 0.26, targetZone: 'mid', impulseStrength: 1.00 });

  const sceneSpec = builder.build();
  fs.writeFileSync(path.join(OUT_DIR, 'yuu-vs-kairyu.scene.json'), JSON.stringify(sceneSpec, null, 2));

  console.log('Compiling 24s Yuu vs Kairyu scene at 60 FPS...');
  const compiled = eng.compileScene(sceneSpec);

  console.log('Running Automated Motion Quality Analyzer + Reversible Refinement...');
  const refined = eng.refineCompiledScene(compiled);
  fs.writeFileSync(path.join(OUT_DIR, 'quality-before-report.json'), JSON.stringify(refined.beforeReport, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, 'quality-report.json'), JSON.stringify(refined.afterReport, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, 'quality-report.html'), eng.generateQualityReportHtml(refined.afterReport));
  fs.writeFileSync(path.join(OUT_DIR, 'refiner-diff.json'), JSON.stringify(refined.diff, null, 2));

  console.log('Before Score:', refined.beforeReport.score, 'Defects:', refined.beforeReport.defects.length);
  console.log('After  Score:', refined.afterReport.score, 'Defects:', refined.afterReport.defects.length, 'Passed:', refined.afterReport.passed);
  console.log('Clashes:', JSON.stringify(refined.afterReport.clashSummary));
  console.log('Evasions:', JSON.stringify(refined.afterReport.evasionSummary));
  console.log('Yuu Metrics:', JSON.stringify(refined.afterReport.characterMetrics.yuu));
  console.log('Kairyu Metrics:', JSON.stringify(refined.afterReport.characterMetrics.kairyu));

  // Export Character Design V1 GLBs + .ekzanim.json projects + round-trip checks
  const rtYuu = await eng.exportCompiledCharacterToGlb({
    outPath: path.join(OUT_DIR, 'yuu_combat_60fps.glb'),
    track: refined.refinedScene.characters.yuu,
    times: refined.refinedScene.times,
  });
  const rtKai = await eng.exportCompiledCharacterToGlb({
    outPath: path.join(OUT_DIR, 'kairyu_combat_60fps.glb'),
    track: refined.refinedScene.characters.kairyu,
    times: refined.refinedScene.times,
  });

  eng.writeEkzanimProjectFile(path.join(OUT_DIR, 'yuu_combat_60fps.ekzanim.json'), refined.refinedScene.characters.yuu, refined.refinedScene.times, 60);
  eng.writeEkzanimProjectFile(path.join(OUT_DIR, 'kairyu_combat_60fps.ekzanim.json'), refined.refinedScene.characters.kairyu, refined.refinedScene.times, 60);

  // Also dump lightweight per-frame overlay telemetry (skeleton joint worlds, CoM, support, weapon segs, clash markers) for Chromium debug visualizer!
  const debugFrames = [];
  for (let fi = 0; fi < refined.refinedScene.frameCount; fi++) {
    const yf = refined.refinedScene.characters.yuu.frames[fi];
    const kf = refined.refinedScene.characters.kairyu.frames[fi];
    const collectBones = (f) => f.pose.rig.bones.map((b) => ({ name: b.name, parent: b.parentIndex, pos: f.pose.getWorldTransform(b.index).t }));
    debugFrames.push({
      t: refined.refinedScene.times[fi],
      yuu: { bones: collectBones(yf), com: yf.comReport, weapon: yf.weaponSegment, active: yf.activeActions },
      kairyu: { bones: collectBones(kf), com: kf.comReport, weapon: kf.weaponSegment, active: kf.activeActions },
      interactions: refined.refinedScene.interactionDiagnostics[fi] ?? [],
    });
  }
  fs.writeFileSync(path.join(OUT_DIR, 'debug-telemetry.json'), JSON.stringify({ fps: 60, frameCount: refined.refinedScene.frameCount, frames: debugFrames }));
  fs.writeFileSync(path.join(OUT_DIR, 'glb-roundtrip.json'), JSON.stringify({ yuu: rtYuu, kairyu: rtKai }, null, 2));

  console.log('GLB Round-Trip Yuu:', rtYuu.ok, 'bones:', rtYuu.boneCount, 'rotErr:', rtYuu.maxSampleRotErrorDeg, 'skinOk:', rtYuu.skinMatchesLocked);
  console.log('GLB Round-Trip Kai:', rtKai.ok, 'bones:', rtKai.boneCount, 'rotErr:', rtKai.maxSampleRotErrorDeg, 'skinOk:', rtKai.skinMatchesLocked);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
