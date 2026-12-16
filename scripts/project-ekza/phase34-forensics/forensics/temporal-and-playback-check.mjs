globalThis.self ??= globalThis;
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ekza = await import(pathToFileURL('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js').href);
const threeMod = await import(pathToFileURL('D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three/build/three.module.js').href);
const loaderMod = await import(pathToFileURL('D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three/examples/jsm/loaders/GLTFLoader.js').href);
const THREE = threeMod;
const { GLTFLoader } = loaderMod;

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase34/forensics';
fs.mkdirSync(OUT_DIR, { recursive: true });

function buildGuardSpec(fps) {
  return {
    schemaVersion: 'ekza-scene/v1',
    id: `phase34_a5_two_char_guard_${fps}fps`,
    fps,
    durationSec: 3.5,
    floorY: 0,
    characters: [
      { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.82], startYawRad: 0 },
      { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 0.82], startYawRad: Math.PI },
    ],
    actions: [
      { id: 'yuu_guard', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'natural_combat_guard_yuu' },
      { id: 'kai_guard', characterId: 'kairyu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'natural_combat_guard_kairyu' },
    ],
    interactions: [],
  };
}

// 1. Sampling-Rate Temporal Consistency (30, 60, 120 FPS)
const samplingConsistency = {};
const scenesByFps = {};
for (const fps of [30, 60, 120]) {
  const scene = ekza.refineCompiledScene(ekza.compileScene(buildGuardSpec(fps))).refinedScene;
  scenesByFps[fps] = scene;
  const temporal = ekza.validateTemporalMotion(scene, 'stationary_guard');
  samplingConsistency[`fps_${fps}`] = temporal.metrics;
}

// 2. Fresh Compiler Reproducibility + Cross-Rate Pose Agreement at shared timestamps (0.5s, 1.5s, 2.5s, 3.5s)
const s60A = ekza.refineCompiledScene(ekza.compileScene(buildGuardSpec(60))).refinedScene;
const s60B = ekza.refineCompiledScene(ekza.compileScene(buildGuardSpec(60))).refinedScene;
let maxReproErrMm = 0;
for (let fi = 0; fi < s60A.frameCount; fi++) {
  for (const cid of ['yuu', 'kairyu']) {
    for (const bn of s60A.characters[cid].rig.bones) {
      maxReproErrMm = Math.max(
        maxReproErrMm,
        ekza.vec3Dist(s60A.characters[cid].frames[fi].pose.getWorldPos(bn.name), s60B.characters[cid].frames[fi].pose.getWorldPos(bn.name)) * 1000,
      );
    }
  }
}

let maxCrossFpsDiffMm = 0;
for (const sec of [0.5, 1.5, 2.5, 3.5]) {
  const f30 = scenesByFps[30].characters.yuu.frames[Math.round(sec * 30)].pose;
  const f60 = scenesByFps[60].characters.yuu.frames[Math.round(sec * 60)].pose;
  const f120 = scenesByFps[120].characters.yuu.frames[Math.round(sec * 120)].pose;
  for (const bn of f60.rig.bones) {
    maxCrossFpsDiffMm = Math.max(
      maxCrossFpsDiffMm,
      ekza.vec3Dist(f60.getWorldPos(bn.name), f30.getWorldPos(bn.name)) * 1000,
      ekza.vec3Dist(f60.getWorldPos(bn.name), f120.getWorldPos(bn.name)) * 1000,
    );
  }
}

// 3. Engine vs Exported GLB vs Three.js Sequential Playback vs Random Direct Seeking vs Repeated Timestamp Eval
const tmpGlb = path.join(OUT_DIR, 'temp_playback_verify_yuu.glb');
const rtReport = await ekza.exportCompiledCharacterToGlb({
  outPath: tmpGlb,
  track: s60A.characters.yuu,
  times: s60A.times,
});
const buf = fs.readFileSync(tmpGlb);
const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
const mixerSeq = new THREE.AnimationMixer(gltf.scene);
const actSeq = mixerSeq.clipAction(gltf.animations[0]);
actSeq.setLoop(THREE.LoopOnce, 1);
actSeq.clampWhenFinished = true;
actSeq.play();

const landmarks = ['Head', 'Hand_R', 'Weapon_R', 'Foot_L', 'Foot_R'];
let maxSeqEngineDiffMm = 0;
let maxRandomSeekDiffMm = 0;
let maxRepeatEvalDiffMm = 0;
let loopClampJumpMm = 0;

function sampleThreeLandmarks(t) {
  actSeq.paused = false;
  actSeq.enabled = true;
  mixerSeq.setTime(Math.min(gltf.animations[0].duration - 1e-5, t));
  gltf.scene.updateMatrixWorld(true);
  const res = {};
  for (const bn of landmarks) {
    const v = new THREE.Vector3();
    gltf.scene.getObjectByName(bn).getWorldPosition(v);
    res[bn] = [v.x, v.y, v.z];
  }
  // Also measure Weapon_R tip landmark (+0.94m Z)
  const wTip = new THREE.Vector3(0, 0, 0.94).applyMatrix4(gltf.scene.getObjectByName('Weapon_R').matrixWorld);
  res.WeaponTip = [wTip.x, wTip.y, wTip.z];
  return res;
}

const seqHistory = [];
for (let fi = 0; fi < s60A.frameCount; fi++) {
  const lm = sampleThreeLandmarks(s60A.times[fi]);
  seqHistory.push(lm);
  const p = s60A.characters.yuu.frames[fi].pose;
  for (const bn of landmarks) {
    maxSeqEngineDiffMm = Math.max(maxSeqEngineDiffMm, ekza.vec3Dist(p.getWorldPos(bn), lm[bn]) * 1000);
  }
  maxSeqEngineDiffMm = Math.max(maxSeqEngineDiffMm, ekza.vec3Dist(s60A.characters.yuu.frames[fi].weaponSegment.b, lm.WeaponTip) * 1000);
}

// Random backwards/forwards seeking (would catch stale cache or LoopOnce freeze!)
for (const fi of [205, 12, 180, 0, 144, 67, 210, 3]) {
  const lmSeek = sampleThreeLandmarks(s60A.times[fi]);
  const lmRepeat = sampleThreeLandmarks(s60A.times[fi]);
  for (const k of [...landmarks, 'WeaponTip']) {
    maxRandomSeekDiffMm = Math.max(maxRandomSeekDiffMm, ekza.vec3Dist(seqHistory[fi][k], lmSeek[k]) * 1000);
    maxRepeatEvalDiffMm = Math.max(maxRepeatEvalDiffMm, ekza.vec3Dist(lmSeek[k], lmRepeat[k]) * 1000);
  }
}

// Verify what happens if LoopOnce is NOT reset after hitting t >= duration vs our scrubActor fix!
mixerSeq.setTime(gltf.animations[0].duration + 0.5);
const lmAfterClamp = sampleThreeLandmarks(0.5);
for (const k of [...landmarks, 'WeaponTip']) {
  loopClampJumpMm = Math.max(loopClampJumpMm, ekza.vec3Dist(seqHistory[30][k], lmAfterClamp[k]) * 1000);
}

const out = {
  generatedAtIso: new Date().toISOString(),
  samplingConsistency30vs60vs120Fps: samplingConsistency,
  determinism: {
    freshCompileMaxLandmarkDiffMm: +maxReproErrMm.toExponential(2),
    crossSamplingRateSharedTimeMaxDiffMm: +maxCrossFpsDiffMm.toFixed(4),
  },
  glbAndThreeRuntimeParity: {
    glbRoundTripOk: rtReport.ok,
    glbMaxSampleRotErrorDeg: +rtReport.maxSampleRotErrorDeg.toFixed(5),
    seqPlaybackVsEngineMaxLandmarkDiffMm: +maxSeqEngineDiffMm.toFixed(4),
    randomDirectSeekVsSeqMaxDiffMm: +maxRandomSeekDiffMm.toFixed(5),
    repeatedIdenticalTimestampMaxDiffMm: +maxRepeatEvalDiffMm.toFixed(5),
    scrubAfterDurationClampRecoveryDiffMm: +loopClampJumpMm.toFixed(5),
  },
};

fs.unlinkSync(tmpGlb);
const outPath = path.join(OUT_DIR, 'phase34-temporal-and-playback-verification.json');
fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log('Saved ' + outPath);
console.log(JSON.stringify(out, null, 2));
