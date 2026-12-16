import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

const engineUrl = pathToFileURL(path.resolve('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js')).href;
const ekza = await import(engineUrl);

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase33-recovery';
fs.mkdirSync(OUT_DIR, { recursive: true });

const FPS = 60;

// ============================================================================
// COMPACT DECLARATIVE SCENE SPECIFICATIONS FOR ISOLATED TESTS A-E (SECTION 10)
// Zero per-scene engine code modifications!
// ============================================================================

const TEST_SPECS = [
  // TEST A — Natural Guard (3.5s)
  {
    meta: {
      testId: 'testA_natural_guard',
      title: 'Test A — Natural Guard (3.5s)',
      baselineVideoStartSec: 21.6, // Frozen W9 guard in Phase 30 baseline
      cameraPos: [2.75, 1.34, 0.0],
      cameraLookAt: [0.0, 0.92, 0.0],
    },
    spec: {
      schemaVersion: 'ekza-scene/v1',
      id: 'testA_natural_guard',
      fps: FPS,
      durationSec: 3.5,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.82], startYawRad: 0 },
        { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 0.82], startYawRad: Math.PI },
      ],
      actions: [
        { id: 'yuu_guard_a', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 3.5 },
        { id: 'kai_guard_a', characterId: 'kairyu', primitive: 'guard', startTime: 0.0, duration: 3.5 },
      ],
      interactions: [],
    },
  },

  // TEST B — Natural Approach (3.5s)
  {
    meta: {
      testId: 'testB_natural_approach',
      title: 'Test B — Natural Approach (3.5s)',
      baselineVideoStartSec: 0.0, // Hovering zero-support W1 approach in Phase 30 baseline
      cameraPos: [3.35, 1.38, 0.0],
      cameraLookAt: [0.0, 0.90, 0.0],
    },
    spec: {
      schemaVersion: 'ekza-scene/v1',
      id: 'testB_natural_approach',
      fps: FPS,
      durationSec: 3.5,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -1.48], startYawRad: 0 },
        { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 1.36], startYawRad: Math.PI },
      ],
      actions: [
        { id: 'yuu_poise', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 0.55 },
        { id: 'yuu_step_in', characterId: 'yuu', primitive: 'advance', startTime: 0.55, duration: 1.85, strideM: 0.74 },
        { id: 'yuu_settle', characterId: 'yuu', primitive: 'guard', startTime: 2.40, duration: 1.10 },

        { id: 'kai_poise', characterId: 'kairyu', primitive: 'guard', startTime: 0.0, duration: 0.75 },
        { id: 'kai_measure_step', characterId: 'kairyu', primitive: 'advance', startTime: 0.75, duration: 1.55, strideM: 0.54 },
        { id: 'kai_settle', characterId: 'kairyu', primitive: 'guard', startTime: 2.30, duration: 1.20 },
      ],
      interactions: [],
    },
  },

  // TEST C — Single Sword Slash (2.6s)
  {
    meta: {
      testId: 'testC_single_slash',
      title: 'Test C — Single Sword Slash (2.6s)',
      baselineVideoStartSec: 2.1, // Upper-body-only strike & abrupt reset in Phase 30 baseline
      cameraPos: [2.25, 1.28, 1.15],
      cameraLookAt: [0.0, 0.92, -0.05],
    },
    spec: {
      schemaVersion: 'ekza-scene/v1',
      id: 'testC_single_slash',
      fps: FPS,
      durationSec: 2.6,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.18], startYawRad: 0 },
      ],
      actions: [
        { id: 'yuu_chamber', characterId: 'yuu', primitive: 'anticipation', startTime: 0.0, duration: 0.55, intensity: 1.0 },
        { id: 'yuu_cleave', characterId: 'yuu', primitive: 'diagonalSlash', startTime: 0.55, duration: 1.15, intensity: 1.05 },
        { id: 'yuu_recover', characterId: 'yuu', primitive: 'recovery', startTime: 1.70, duration: 0.90 },
      ],
      interactions: [],
    },
  },

  // TEST D — Single Weapon Clash (3.6s)
  {
    meta: {
      testId: 'testD_single_clash',
      title: 'Test D — Single Weapon Clash (3.6s)',
      baselineVideoStartSec: 11.4, // Crowded 0.83m forearm-jammed clash_3 in Phase 30 baseline
      cameraPos: [2.95, 1.36, 0.0],
      cameraLookAt: [0.0, 0.94, 0.0],
    },
    spec: {
      schemaVersion: 'ekza-scene/v1',
      id: 'testD_single_clash',
      fps: FPS,
      durationSec: 3.6,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.92], startYawRad: 0 },
        { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 0.88], startYawRad: Math.PI },
      ],
      actions: [
        { id: 'yuu_coil', characterId: 'yuu', primitive: 'anticipation', startTime: 0.0, duration: 0.75 },
        { id: 'yuu_attack', characterId: 'yuu', primitive: 'diagonalSlash', startTime: 0.75, duration: 1.15, intensity: 1.05 },
        { id: 'yuu_recoil_step', characterId: 'yuu', primitive: 'recoil', startTime: 1.90, duration: 0.85, intensity: 0.95 },
        { id: 'yuu_post_clash', characterId: 'yuu', primitive: 'recovery', startTime: 2.75, duration: 0.85 },

        { id: 'kai_ready', characterId: 'kairyu', primitive: 'guard', startTime: 0.0, duration: 0.85 },
        { id: 'kai_parry', characterId: 'kairyu', primitive: 'highParry', startTime: 0.85, duration: 1.10 },
        { id: 'kai_brace_step', characterId: 'kairyu', primitive: 'recoil', startTime: 1.95, duration: 0.80, intensity: 0.75 },
        { id: 'kai_post_clash', characterId: 'kairyu', primitive: 'recovery', startTime: 2.75, duration: 0.85 },
      ],
      interactions: [
        {
          id: 'clash_d1',
          kind: 'clash',
          attackerId: 'yuu',
          defenderId: 'kairyu',
          contactTime: 1.34,
          leadInSec: 0.18,
          holdDurationSec: 0.15,
          releaseSec: 0.26,
          targetZone: 'high',
          impulseStrength: 0.92,
        },
      ],
    },
  },

  // TEST E — Continuous Combination (6.8s — Zero neutral guard resets across 5 linked beats!)
  {
    meta: {
      testId: 'testE_continuous_combo',
      title: 'Test E — Continuous Combination (6.8s)',
      baselineVideoStartSec: 4.0, // Repetitive GUARD_BASE reset W3 window in Phase 30 baseline
      cameraPos: [3.35, 1.42, 0.0],
      cameraLookAt: [0.0, 0.94, 0.0],
    },
    spec: {
      schemaVersion: 'ekza-scene/v1',
      id: 'testE_continuous_combo',
      fps: FPS,
      durationSec: 6.8,
      floorY: 0,
      characters: [
        { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -1.21], startYawRad: 0 },
        { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 1.13], startYawRad: Math.PI },
      ],
      actions: [
        // Yuu: Approach -> Opening Cleave (clash 1) -> Offline Slip Evasion -> Forehand Cut (clash 2) -> Continuous Reverse Cut (clash 3) -> Step-Back Guarded Recovery
        { id: 'yuu_e1_advance', characterId: 'yuu', primitive: 'advance', startTime: 0.0, duration: 0.95, strideM: 0.46 },
        { id: 'yuu_e2_slash1', characterId: 'yuu', primitive: 'diagonalSlash', startTime: 0.95, duration: 1.15, intensity: 1.05 },
        { id: 'yuu_e3_slip_dodge', characterId: 'yuu', primitive: 'dodge', startTime: 2.10, duration: 1.05, side: 'L', strideM: 0.34 },
        { id: 'yuu_e4_cut_in', characterId: 'yuu', primitive: 'horizontalSlash', startTime: 3.15, duration: 1.15, intensity: 1.05 },
        { id: 'yuu_e5_reverse_cleave', characterId: 'yuu', primitive: 'diagonalSlash', startTime: 4.30, duration: 1.20, intensity: 1.10 },
        { id: 'yuu_e6_recoil_step', characterId: 'yuu', primitive: 'disengage', startTime: 5.50, duration: 0.75, strideM: 0.48 },
        { id: 'yuu_e7_settle', characterId: 'yuu', primitive: 'recovery', startTime: 6.25, duration: 0.55 },

        // Kairyu: Measure Step -> High Parry (clash 1) -> Immediate Riposte (evaded) -> Deflection Parry (clash 2) -> Heavy Block (clash 3) -> Disengage Step-Back
        { id: 'kai_e1_advance', characterId: 'kairyu', primitive: 'advance', startTime: 0.0, duration: 0.95, strideM: 0.36 },
        { id: 'kai_e2_high_parry', characterId: 'kairyu', primitive: 'highParry', startTime: 0.95, duration: 1.10 },
        { id: 'kai_e3_riposte', characterId: 'kairyu', primitive: 'counterattack', startTime: 2.05, duration: 1.10, intensity: 1.05 },
        { id: 'kai_e4_deflect', characterId: 'kairyu', primitive: 'deflection', startTime: 3.15, duration: 1.15 },
        { id: 'kai_e5_heavy_block', characterId: 'kairyu', primitive: 'block', startTime: 4.30, duration: 1.20 },
        { id: 'kai_e6_disengage', characterId: 'kairyu', primitive: 'disengage', startTime: 5.50, duration: 1.30, strideM: 0.68 },
      ],
      interactions: [
        {
          id: 'clash_e1_opening',
          kind: 'parry',
          attackerId: 'yuu',
          defenderId: 'kairyu',
          contactTime: 1.52,
          leadInSec: 0.18,
          holdDurationSec: 0.14,
          releaseSec: 0.24,
          targetZone: 'high',
          impulseStrength: 0.82,
        },
        {
          id: 'evasion_e1_slip',
          kind: 'evasion',
          attackerId: 'kairyu',
          defenderId: 'yuu',
          contactTime: 2.60,
        },
        {
          id: 'clash_e2_deflect',
          kind: 'deflection',
          attackerId: 'yuu',
          defenderId: 'kairyu',
          contactTime: 3.72,
          leadInSec: 0.16,
          holdDurationSec: 0.12,
          releaseSec: 0.22,
          targetZone: 'mid',
          impulseStrength: 0.78,
        },
        {
          id: 'clash_e3_heavy_finish',
          kind: 'clash',
          attackerId: 'yuu',
          defenderId: 'kairyu',
          contactTime: 4.90,
          leadInSec: 0.18,
          holdDurationSec: 0.16,
          releaseSec: 0.26,
          targetZone: 'high',
          impulseStrength: 0.96,
        },
      ],
    },
  },
];

const summary = [];

for (const item of TEST_SPECS) {
  const { testId, title } = item.meta;
  const specDir = path.join(OUT_DIR, testId);
  fs.mkdirSync(specDir, { recursive: true });

  const specJson = JSON.stringify(item.spec, null, 2);
  const specPath = path.join(specDir, `${testId}.scene.json`);
  fs.writeFileSync(specPath, specJson);

  const t0 = performance.now();
  const compiled = ekza.compileScene(item.spec);
  const refineRes = ekza.refineCompiledScene(compiled);
  const compileMs = Number((performance.now() - t0).toFixed(2));

  const finalScene = refineRes.refinedScene;
  const report = refineRes.afterReport;

  // Export GLBs + verify Three.js GLTFLoader round-trip
  const glbExports = {};
  for (const ch of item.spec.characters) {
    const glbPath = path.join(specDir, `${ch.id}.glb`);
    const tExp0 = performance.now();
    const rt = await ekza.exportCompiledCharacterToGlb({
      outPath: glbPath,
      track: finalScene.characters[ch.id],
      times: finalScene.times,
    });
    glbExports[ch.id] = {
      ...rt,
      exportMs: Number((performance.now() - tExp0).toFixed(2)),
      glbPath,
    };
  }

  // Export debug telemetry for skeleton/CoM/support/trajectory/contact rendering
  const debugTelemetry = {
    sceneId: testId,
    title,
    fps: finalScene.fps,
    frameCount: finalScene.frameCount,
    durationSec: item.spec.durationSec,
    meta: item.meta,
    frames: Array.from({ length: finalScene.frameCount }, (_, fi) => {
      const chars = {};
      for (const [cid, tr] of Object.entries(finalScene.characters)) {
        const fr = tr.frames[fi];
        fr.pose.evaluateFK();
        const boneWorld = {};
        for (const b of tr.rig.bones) {
          boneWorld[b.name] = fr.pose.getWorldPos(b.name).map((v) => Number(v.toFixed(4)));
        }
        chars[cid] = {
          bones: boneWorld,
          com: fr.comReport.comWorld.map((v) => Number(v.toFixed(4))),
          supportCenter: fr.comReport.supportCenterXZ.map((v) => Number(v.toFixed(4))),
          balanced: fr.comReport.isBalanced,
          weaponGrip: fr.weaponSegment.a.map((v) => Number(v.toFixed(4))),
          weaponTip: fr.weaponSegment.b.map((v) => Number(v.toFixed(4))),
          activeActions: fr.activeActions,
          activeFeet: fr.activeFootContacts,
          guardLine: fr.guardLine,
        };
      }
      const inter = (finalScene.interactionDiagnostics[fi] ?? []).map((d) => ({
        eventId: d.eventId,
        kind: d.kind,
        weight: Number(d.activeWeight.toFixed(3)),
        gapM: Number(d.bladeSurfaceGapM.toFixed(4)),
        point: d.contactPointWorld.map((v) => Number(v.toFixed(4))),
      }));
      return {
        frame: fi,
        time: finalScene.times[fi],
        characters: chars,
        interactions: inter,
      };
    }),
  };

  fs.writeFileSync(path.join(specDir, 'debug-telemetry.json'), JSON.stringify(debugTelemetry));
  fs.writeFileSync(path.join(specDir, 'quality-report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(specDir, 'quality-report.html'), ekza.generateQualityReportHtml(report));

  const stageTrace = ekza.runRecoveredStageDifferentialTrace(item.spec, [
    { id: 'full_clip', range: [0, item.spec.durationSec] },
  ]);
  fs.writeFileSync(path.join(specDir, 'stage-diagnostics.json'), JSON.stringify(stageTrace, null, 2));

  const entry = {
    testId,
    title,
    durationSec: item.spec.durationSec,
    frameCount: finalScene.frameCount,
    specBytes: Buffer.byteLength(specJson, 'utf8'),
    specLines: specJson.split('\n').length,
    engineModificationsForScene: 0,
    compileAndRefineMs: compileMs,
    passed: report.passed,
    technicalCorrectnessPassed: report.technicalCorrectnessPassed,
    biomechanicalProxyPassed: report.biomechanicalProxyPassed,
    productionReady: report.productionReady,
    automatedProxyScore: report.score,
    defectCount: report.defects.length,
    defects: report.defects,
    categoryStatuses: Object.fromEntries(Object.entries(report.categories).map(([k, v]) => [k, v.status])),
    minFighterChestSeparationM: report.minFighterChestSeparationM,
    minClashFighterChestSeparationM: report.minClashFighterChestSeparationM,
    clashSummary: report.clashSummary,
    evasionSummary: report.evasionSummary,
    glbRoundTripOk: Object.values(glbExports).every((g) => g.ok),
    glbMaxRotErrDeg: Math.max(...Object.values(glbExports).map((g) => g.maxSampleRotErrorDeg)),
  };
  summary.push(entry);
  console.log(
    `[${testId}] compile=${compileMs}ms | spec=${entry.specLines}L (${entry.specBytes}B) | tech=${entry.technicalCorrectnessPassed} | bio=${entry.biomechanicalProxyPassed} | score=${entry.automatedProxyScore} | defects=${entry.defectCount} | GLB=${entry.glbRoundTripOk}`,
  );
  if (entry.defectCount > 0) {
    console.log('  Defects:', entry.defects.map((d) => `${d.characterId} f${d.frame} ${d.bone ?? ''} ${d.category}: ${d.message}`));
  }
}

fs.writeFileSync(path.join(OUT_DIR, 'tests-a-to-e-compile-summary.json'), JSON.stringify(summary, null, 2));
console.log('Saved tests-a-to-e-compile-summary.json');
