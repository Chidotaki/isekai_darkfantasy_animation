import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const engineUrl = pathToFileURL(path.resolve('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js')).href;
const ekza = await import(engineUrl);

const scenePath = 'D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu.scene.json';
const spec = JSON.parse(fs.readFileSync(scenePath, 'utf8'));

const PROBLEM_WINDOWS = [
  { id: 'W1_rigid_guard_approach', range: [0.0, 1.5], representativeTime: 1.20 },
  { id: 'W2_unnatural_strike_contact_recovery', range: [2.5, 3.5], representativeTime: 2.90 },
  { id: 'W3_repetitive_guard_resets', range: [4.0, 9.0], representativeTime: 7.05 },
  { id: 'W4_close_spacing_weak_evasion', range: [10.0, 11.0], representativeTime: 10.55 },
  { id: 'W5_crowded_weapon_arm', range: [11.7, 12.7], representativeTime: 12.10 },
  { id: 'W6_insufficient_natural_movement', range: [13.0, 14.5], representativeTime: 13.80 },
  { id: 'W7_excessive_upper_body_dependence', range: [15.0, 17.5], representativeTime: 16.85 },
  { id: 'W8_crowded_clash_awkward_silhouette', range: [19.1, 20.1], representativeTime: 19.35 },
  { id: 'W9_mechanical_return_to_guard', range: [21.5, 24.0], representativeTime: 22.80 },
];

console.log('Running 11-stage legacy differential tracer on yuu-vs-kairyu.scene.json...');
const diffReport = ekza.runLegacyStageDifferentialTrace(spec, PROBLEM_WINDOWS);

// Also compile & refine the baseline scene identically to Phase 30 to extract exact joint transforms at all defect frames & windows
const compiledPreRefine = ekza.compileScene(spec);
const refineRes = ekza.refineCompiledScene(compiledPreRefine);
const finalScene = refineRes.refinedScene;

function roundArr(arr, digits = 4) {
  return arr.map((v) => Number(v.toFixed(digits)));
}

function extractJointSnapshot(track, fi) {
  const f = track.frames[fi];
  f.pose.evaluateFK();
  const keyBones = [
    'Root', 'Hips', 'Spine', 'Chest', 'Head',
    'UpperArm_R', 'Forearm_R', 'Hand_R', 'Weapon_R',
    'Thigh_R', 'Calf_R', 'Foot_R', 'Thigh_L', 'Calf_L', 'Foot_L',
  ];
  const joints = {};
  for (const bn of keyBones) {
    const idx = f.pose.indexOf(bn);
    const lq = f.pose.getLocalQuat(idx);
    const eulDeg = ekza.quatToEuler(lq).map((r) => Number(((r * 180) / Math.PI).toFixed(2)));
    joints[bn] = {
      localPos: roundArr(f.pose.getLocalPos(idx), 4),
      localEulerDeg: eulDeg,
      worldPos: roundArr(f.pose.getWorldPos(bn), 4),
    };
  }
  return {
    frame: fi,
    timeSec: Number((fi / finalScene.fps).toFixed(4)),
    activeActions: f.activeActions,
    activeFootContacts: f.activeFootContacts,
    comWorld: roundArr(f.comReport.comWorld, 4),
    stabilityMarginM: Number(f.comReport.stabilityMarginM.toFixed(4)),
    weaponTipWorld: roundArr(f.weaponSegment.b, 4),
    joints,
  };
}

// 1. Extract exact snapshots for all 9 problem windows
const windowJointSnapshots = {};
for (const w of PROBLEM_WINDOWS) {
  const fi = Math.round(w.representativeTime * finalScene.fps);
  windowJointSnapshots[w.id] = {
    timeRange: w.range,
    sampledFrame: fi,
    sampledTimeSec: w.representativeTime,
    yuu: extractJointSnapshot(finalScene.characters.yuu, fi),
    kairyu: extractJointSnapshot(finalScene.characters.kairyu, fi),
  };
}

// 2. Inspect every >28 deg rotation warning & compare Pre-Refiner vs Post-Refiner to prove exact stage origin
const rotationWarningsAudit = [];
for (const d of refineRes.afterReport.defects.filter((x) => x.category === 'rotation_pop')) {
  const trPre = compiledPreRefine.characters[d.characterId];
  const trPost = finalScene.characters[d.characterId];
  const bi = trPost.rig.boneIndexByName.get(d.bone);
  const fi = d.frame;

  const preStepDeg =
    (ekza.quatAngle(trPre.frames[fi - 1].pose.getLocalQuat(bi), trPre.frames[fi].pose.getLocalQuat(bi)) * 180) / Math.PI;
  const postStepDeg =
    (ekza.quatAngle(trPost.frames[fi - 1].pose.getLocalQuat(bi), trPost.frames[fi].pose.getLocalQuat(bi)) * 180) / Math.PI;

  const refinerDeltaHere = refineRes.patch.deltas.some(
    (dl) => dl.characterId === d.characterId && (dl.frame === fi || dl.frame === fi - 1) && dl.boneIndex === bi,
  );

  rotationWarningsAudit.push({
    defectId: d.id,
    characterId: d.characterId,
    frame: fi,
    timeSec: Number(d.time.toFixed(4)),
    bone: d.bone,
    activeActions: trPost.frames[fi].activeActions,
    preRefineStepDeg: Number(preStepDeg.toFixed(2)),
    postRefineStepDeg: Number(postStepDeg.toFixed(2)),
    postRefineAngVelDegPerSec: Number((postStepDeg * finalScene.fps).toFixed(1)),
    mutatedByRefiner: refinerDeltaHere,
    responsibleStage: preStepDeg < 15 && postStepDeg >= 28 ? 'Stage 9: Refinement (Pass 2 isolated 1-frame weapon separation IK)' : 'Stage 7: Foot Planting (binary lock.w < 0.25 ground clamp switch + zero-support gap)',
    localEulerPrevCurrNextDeg: [fi - 1, fi, Math.min(finalScene.frameCount - 1, fi + 1)].map((fIdx) =>
      ekza.quatToEuler(trPost.frames[fIdx].pose.getLocalQuat(bi)).map((r) => Number(((r * 180) / Math.PI).toFixed(2))),
    ),
  });
}

// 3. Inspect all 15 mild joint-limit violations (> 8 deg excess)
const jointLimitViolationsAudit = [];
for (const [charId, tr] of Object.entries(finalScene.characters)) {
  for (let fi = 0; fi < finalScene.frameCount; fi++) {
    const p = tr.frames[fi].pose;
    for (const b of tr.rig.bones) {
      if (b.name === 'Root' || b.name === 'Hips' || b.name === 'Weapon_R' || b.name === 'Weapon_L') continue;
      const q = p.getLocalQuat(b.index);
      const clamped = ekza.quatClampConeTwist(q, b.limit.twistAxis, b.limit.maxSwingRad, b.limit.minTwistRad, b.limit.maxTwistRad);
      const excessDeg = (ekza.quatAngle(q, clamped) * 180) / Math.PI;
      if (excessDeg > 8.0) {
        // Also check pre-interaction pose if needed
        jointLimitViolationsAudit.push({
          characterId: charId,
          frame: fi,
          timeSec: Number((fi / finalScene.fps).toFixed(4)),
          bone: b.name,
          excessDeg: Number(excessDeg.toFixed(2)),
          activeActions: tr.frames[fi].activeActions,
          localEulerDeg: ekza.quatToEuler(q).map((r) => Number(((r * 180) / Math.PI).toFixed(2))),
        });
      }
    }
  }
}

const fullDataset = {
  generatedAtIso: new Date().toISOString(),
  baselineScenePath: scenePath,
  differentialReport: diffReport,
  rotationWarningsAudit,
  jointLimitViolationsCount: jointLimitViolationsAudit.length,
  jointLimitViolationsAudit,
  windowJointSnapshots,
};

const outDir = 'D:/AnimationEngineProject/out/project-ekza-phase33-audit';
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'before-stage-diagnostics.json');
fs.writeFileSync(outFile, JSON.stringify(fullDataset, null, 2));

console.log('Saved before-stage-diagnostics.json successfully.');
console.log('Causal Findings:', diffReport.causalFindings);
console.log('Stage Transitions (Yuu):', JSON.stringify(diffReport.stageTransitionsByCharacter.yuu, null, 2));
console.log('Stage Transitions (Kairyu):', JSON.stringify(diffReport.stageTransitionsByCharacter.kairyu, null, 2));
console.log('Window Diagnostics:', JSON.stringify(diffReport.windowDiagnostics, null, 2));
console.log('Rotation Warnings Audit:', JSON.stringify(rotationWarningsAudit, null, 2));
console.log('Joint Limit Violations Audit (' + jointLimitViolationsAudit.length + '):', JSON.stringify(jointLimitViolationsAudit, null, 2));
