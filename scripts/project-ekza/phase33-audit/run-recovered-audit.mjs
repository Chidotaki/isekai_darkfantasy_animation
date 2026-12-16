import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const engineUrl = pathToFileURL(path.resolve('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js')).href;
const ekza = await import(engineUrl);

const scenePath = 'D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu.scene.json';
const spec = JSON.parse(fs.readFileSync(scenePath, 'utf8'));

const PROBLEM_WINDOWS = [
  { id: 'W1_rigid_guard_approach', range: [0.0, 1.5] },
  { id: 'W2_unnatural_strike_contact_recovery', range: [2.5, 3.5] },
  { id: 'W3_repetitive_guard_resets', range: [4.0, 9.0] },
  { id: 'W4_close_spacing_weak_evasion', range: [10.0, 11.0] },
  { id: 'W5_crowded_weapon_arm', range: [11.7, 12.7] },
  { id: 'W6_insufficient_natural_movement', range: [13.0, 14.5] },
  { id: 'W7_excessive_upper_body_dependence', range: [15.0, 17.5] },
  { id: 'W8_crowded_clash_awkward_silhouette', range: [19.1, 20.1] },
  { id: 'W9_mechanical_return_to_guard', range: [21.5, 24.0] },
];

console.log('Running 11-stage Phase 33 recovered differential tracer on yuu-vs-kairyu.scene.json...');
const diffReport = ekza.runRecoveredStageDifferentialTrace(spec, PROBLEM_WINDOWS);

const compiled = ekza.compileScene(spec);
const refineRes = ekza.refineCompiledScene(compiled);
const afterRep = refineRes.afterReport;

const out = {
  generatedAtIso: new Date().toISOString(),
  baselineScenePath: scenePath,
  differentialReport: diffReport,
  qualitySummary: {
    passed: afterRep.passed,
    technicalCorrectnessPassed: afterRep.technicalCorrectnessPassed,
    biomechanicalProxyPassed: afterRep.biomechanicalProxyPassed,
    productionReady: afterRep.productionReady,
    milestoneClassification: afterRep.milestoneClassification,
    score: afterRep.score,
    defectCount: afterRep.defects.length,
    defects: afterRep.defects,
    categories: afterRep.categories,
    characterMetrics: afterRep.characterMetrics,
    minFighterChestSeparationM: afterRep.minFighterChestSeparationM,
    minClashFighterChestSeparationM: afterRep.minClashFighterChestSeparationM,
    clashSummary: afterRep.clashSummary,
    evasionSummary: afterRep.evasionSummary,
    refinerDiff: refineRes.diff,
  },
};

const outFile = 'D:/AnimationEngineProject/out/project-ekza-phase33-audit/after-stage-diagnostics.json';
fs.writeFileSync(outFile, JSON.stringify(out, null, 2));

console.log('Saved after-stage-diagnostics.json.');
console.log('Quality Summary:', JSON.stringify(out.qualitySummary, null, 2));
console.log('Window Diagnostics:', JSON.stringify(diffReport.windowDiagnostics, null, 2));
console.log('Stage Transitions (Yuu):', JSON.stringify(diffReport.stageTransitionsByCharacter.yuu, null, 2));
console.log('Stage Transitions (Kairyu):', JSON.stringify(diffReport.stageTransitionsByCharacter.kairyu, null, 2));
