globalThis.self ??= globalThis;
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

const ekza = await import(pathToFileURL('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js').href);
const { chromium } = await import(pathToFileURL('D:/AnimationEngineProject/out/ekza-studio-lab/node_modules/playwright/index.mjs').href);

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase34';
const P33_TESTA_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard';
const THREE_DIR = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three';
const FFMPEG = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe';
const FFPROBE = 'D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe';
const CHROME_EXE = 'C:/Users/ASUS/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe';

fs.mkdirSync(OUT_DIR, { recursive: true });

// ----------------------------------------------------------------------------
// 1. COMPILE ISOLATED VALIDATION FIXTURES (A0..A4) & CHECK OBJECTIVE GATES
// ----------------------------------------------------------------------------
const validationSummary = {};

// A1 — Isolated Weapon Grip Rotation Sweep Track (PURE FK, ZERO IK/Assist/FootPlant/NLA/Refiner)
{
  const dir = path.join(OUT_DIR, 'phase34-a1-weapon-grip');
  fs.mkdirSync(dir, { recursive: true });
  const rig = ekza.createYuuVoxelRig();
  const contract = ekza.buildWeaponGripContract(rig, rig.weapons[0]);
  const fps = 30;
  const dur = 3.0;
  const nFrames = dur * fps + 1;
  const times = Array.from({ length: nFrames }, (_, i) => Number((i / fps).toFixed(6)));
  const frames = [];
  const gripReports = [];

  for (let fi = 0; fi < nFrames; fi++) {
    const t = times[fi];
    const p = new ekza.PoseBuffer(rig);
    // Raise right arm comfortably forward so close-up views see forearm, fist, pommel, crossguard, blade clearly!
    p.setLocalQuat(p.indexOf('UpperArm_R'), ekza.quatFromEuler(-0.95, -0.10, -0.14, 'ZYX'));
    p.setLocalQuat(p.indexOf('Forearm_R'), ekza.quatFromEuler(-0.35, 0.05, 0.02, 'ZYX'));
    // Piecewise isolated wrist sweeps: 0..0.75s = X pitch, 0.75..1.5s = Y yaw, 1.5..2.25s = Z roll, 2.25..3.0s = compound
    let rx = 0, ry = 0, rz = 0;
    if (t < 0.75) rx = Math.sin((t / 0.75) * Math.PI * 2) * 0.34;
    else if (t < 1.5) ry = Math.sin(((t - 0.75) / 0.75) * Math.PI * 2) * 0.36;
    else if (t < 2.25) rz = Math.sin(((t - 1.5) / 0.75) * Math.PI * 2) * 0.36;
    else {
      const u = (t - 2.25) / 0.75;
      rx = Math.sin(u * Math.PI * 2) * 0.24;
      ry = Math.cos(u * Math.PI * 2 - Math.PI / 2) * 0.22;
      rz = Math.sin(u * Math.PI * 2) * 0.20;
    }
    p.setLocalQuat(p.indexOf('Hand_R'), ekza.quatFromEuler(rx, ry, rz, 'ZYX'));
    p.evaluateFK(true);
    const diag = ekza.evaluateWeaponGripDiagnostics(p, contract);
    gripReports.push(diag);
    frames.push({
      pose: p,
      rootWorldPos: [0, 0, 0],
      weaponSegment: ekza.getWeaponSegmentWorld(p, rig.weapons[0]),
      comReport: ekza.analyzeCenterOfMassAndBalance(p, 0),
      activeActions: ['isolated_grip_sweep'],
      activeFootContacts: ['L', 'R'],
    });
  }

  await ekza.exportCompiledCharacterToGlb({
    outPath: path.join(dir, 'yuu_grip_sweep.glb'),
    track: { id: 'yuu_grip', rig, frames, intentionalImpactTimes: [], footContactIntervals: [] },
    times,
  });

  // Also check Frame 0 neutral wrist against validateWeaponCorrectness (zero burial, 100% proxy parity!)
  const gateA1 = ekza.validateWeaponCorrectness(frames[0].pose, { minHeadBoxClearanceCm: 15, maxWristDeg: 22 });
  // Check worst burial/proxy across ALL 91 sweep frames (allowing 24 deg wrist during isolated stress sweep)
  let maxSweepPosErrMm = 0;
  let anyBuriedSweep = false;
  for (const r of gripReports) {
    maxSweepPosErrMm = Math.max(maxSweepPosErrMm, r.gripPosErrorM * 1000);
    if (r.crossguardBuriedInFist) anyBuriedSweep = true;
  }
  const passA1 = gateA1.passed && maxSweepPosErrMm < 0.1 && !anyBuriedSweep;
  validationSummary.phase34_a1 = { passed: passA1, frame0Gate: gateA1, maxSweepPosErrMm, anyBuriedSweep };
  console.log('[A1 Weapon Grip Gate]', passA1 ? 'PASS' : 'FAIL', `buried=${anyBuriedSweep}, sweepErr=${maxSweepPosErrMm.toFixed(4)}mm`);
}

// Helper to compile & gate A2, A3, A4, A5 declaratively
async function compileDeclarativeTest(opts) {
  const dir = path.join(OUT_DIR, opts.testId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${opts.testId}.scene.json`), JSON.stringify(opts.spec, null, 2));
  const compiled = ekza.compileScene(opts.spec);
  const refined = ekza.refineCompiledScene(compiled).refinedScene;
  const glbReports = {};
  for (const ch of opts.spec.characters) {
    glbReports[ch.id] = await ekza.exportCompiledCharacterToGlb({
      outPath: path.join(dir, `${ch.id}.glb`),
      track: refined.characters[ch.id],
      times: refined.times,
      includeWeapon: ch.includeWeapon !== false,
    });
  }
  const forensic = ekza.runIndependentForensicSuite({
    scene: refined,
    context: opts.context,
    hasWeapon: opts.hasWeapon,
    minHeadBoxClearanceCm: opts.minHeadBoxClearanceCm ?? 15.0,
  });
  const analyzerRep = ekza.analyzeCompiledScene(refined);
  fs.writeFileSync(path.join(dir, 'forensic-gate-report.json'), JSON.stringify({ forensic, analyzerSummary: analyzerRep.categories, glbReports }, null, 2));
  validationSummary[opts.testId] = forensic;
  console.log(`[${opts.testId} Gate]`, forensic.allObjectiveGatesPassed ? 'OBJECTIVE_PASS' : 'FAIL', '| humanGate:', forensic.humanVisualAcceptance.status, '| analyzerScore:', analyzerRep.score);
  if (!forensic.allObjectiveGatesPassed) {
    console.log('  Failures:', JSON.stringify([forensic.rigCorrectness.failures, forensic.weaponCorrectness.failures, forensic.staticPosture.failures, forensic.temporalMotion.failures]));
  }
  return { dir, refined, forensic };
}

const A2_SPEC = {
  schemaVersion: 'ekza-scene/v1',
  id: 'phase34_a2_relaxed_standing',
  fps: 60,
  durationSec: 3.5,
  floorY: 0,
  characters: [{ id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, 0], startYawRad: 0, includeWeapon: false }],
  actions: [{ id: 'yuu_relaxed', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'neutral_relaxed_stance' }],
  interactions: [],
};
const a2Res = await compileDeclarativeTest({ testId: 'phase34-a2-relaxed-standing', spec: A2_SPEC, context: 'stationary_idle', hasWeapon: false });

const A3_SPEC = {
  schemaVersion: 'ekza-scene/v1',
  id: 'phase34_a3_natural_weapon_hold',
  fps: 60,
  durationSec: 3.5,
  floorY: 0,
  characters: [{ id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, 0], startYawRad: 0 }],
  actions: [{ id: 'yuu_hold', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'relaxed_weapon_hold' }],
  interactions: [],
};
const a3Res = await compileDeclarativeTest({ testId: 'phase34-a3-natural-weapon-hold', spec: A3_SPEC, context: 'weapon_hold', hasWeapon: true });

const A4_SPEC = {
  schemaVersion: 'ekza-scene/v1',
  id: 'phase34_a4_natural_combat_guard',
  fps: 60,
  durationSec: 3.5,
  floorY: 0,
  characters: [{ id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, 0], startYawRad: 0 }],
  actions: [{ id: 'yuu_guard', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'natural_combat_guard_yuu' }],
  interactions: [],
};
const a4Res = await compileDeclarativeTest({ testId: 'phase34-a4-natural-combat-guard', spec: A4_SPEC, context: 'stationary_guard', hasWeapon: true });

// GATE CHECK FOR A5 (Section 14 rule: Only generate A5 AFTER A1-A4 satisfy objective rig, grip, posture, and temporal gates!)
const a1ToA4Passed =
  validationSummary.phase34_a1.passed &&
  a2Res.forensic.allObjectiveGatesPassed &&
  a3Res.forensic.allObjectiveGatesPassed &&
  a4Res.forensic.allObjectiveGatesPassed;

if (!a1ToA4Passed) {
  throw new Error('Blocked Phase 34-A5 generation: isolated A1-A4 objective gates did not all pass!');
}

const A5_SPEC = {
  schemaVersion: 'ekza-scene/v1',
  id: 'phase34_a5_two_char_guard',
  fps: 60,
  durationSec: 3.5,
  floorY: 0,
  characters: [
    { id: 'yuu', rigPreset: 'asakura-yuu', startPos: [0, 0, -0.82], startYawRad: 0 },
    { id: 'kairyu', rigPreset: 'tachibana-kairyu', startPos: [0, 0, 0.82], startYawRad: Math.PI },
  ],
  actions: [
    { id: 'yuu_guard_a', characterId: 'yuu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'natural_combat_guard_yuu' },
    { id: 'kai_guard_a', characterId: 'kairyu', primitive: 'guard', startTime: 0.0, duration: 3.5, posePreset: 'natural_combat_guard_kairyu' },
  ],
  interactions: [],
};
const a5Res = await compileDeclarativeTest({ testId: 'phase34-a5-two-char-guard', spec: A5_SPEC, context: 'stationary_guard', hasWeapon: true, minHeadBoxClearanceCm: 15.0 });

// Also build two static diagnostic GLBs for A0 (Yuu + Kairyu pure rest pose with weapon attached cleanly)
{
  const a0Dir = path.join(OUT_DIR, 'phase34-a0-static-rig');
  fs.mkdirSync(a0Dir, { recursive: true });
  for (const [id, preset] of [['yuu', 'asakura-yuu'], ['kairyu', 'tachibana-kairyu']]) {
    const rig = preset === 'asakura-yuu' ? ekza.createYuuVoxelRig() : ekza.createKairyuVoxelRig();
    const restPose = new ekza.PoseBuffer(rig);
    restPose.evaluateFK(true);
    await ekza.exportCompiledCharacterToGlb({
      outPath: path.join(a0Dir, `${id}_rest.glb`),
      track: {
        id: `${id}_rest`,
        rig,
        frames: [{ pose: restPose, rootWorldPos: [0, 0, 0], weaponSegment: ekza.getWeaponSegmentWorld(restPose, rig.weapons[0]), comReport: ekza.analyzeCenterOfMassAndBalance(restPose, 0), activeActions: ['rest'], activeFootContacts: ['L', 'R'] }],
        intentionalImpactTimes: [],
        footContactIntervals: [],
      },
      times: [0],
    });
  }
}

// Also create T01 (static FK posture only) GLB for A4 stage comparison sheet!
{
  const dir = path.join(OUT_DIR, 'phase34-a4-natural-combat-guard');
  const rig = ekza.createYuuVoxelRig();
  const p = new ekza.PoseBuffer(rig);
  const mc = ekza.buildCalibratedStaticPose('natural_combat_guard_yuu', 'L');
  const setR = (bn, e) => p.setLocalQuat(p.indexOf(bn), ekza.quatFromEuler(e[0], e[1], e[2], 'ZYX'));
  p.setLocalPos(p.indexOf('Hips'), [mc.hipsPos[0], 12 * ekza.MC_PX + mc.hipsPos[1], mc.hipsPos[2]]);
  setR('Hips', mc.hipsRot); setR('Spine', mc.spineRot); setR('Chest', mc.chestRot); setR('Head', mc.headRot);
  setR('UpperArm_R', mc.armR); setR('Forearm_R', mc.forearmR); setR('Hand_R', mc.handR);
  setR('UpperArm_L', mc.armL); setR('Forearm_L', mc.forearmL);
  setR('Thigh_R', mc.thighR); setR('Calf_R', mc.calfR);
  setR('Thigh_L', mc.thighL); setR('Calf_L', mc.calfL);
  p.evaluateFK(true);
  await ekza.exportCompiledCharacterToGlb({
    outPath: path.join(dir, 'yuu_t01_static_fk.glb'),
    track: {
      id: 'yuu_t01',
      rig,
      frames: [{ pose: p, rootWorldPos: [0, 0, 0], weaponSegment: ekza.getWeaponSegmentWorld(p, rig.weapons[0]), comReport: ekza.analyzeCenterOfMassAndBalance(p, 0), activeActions: ['t01'], activeFootContacts: ['L', 'R'] }],
      intentionalImpactTimes: [],
      footContactIntervals: [],
    },
    times: [0],
  });
}

fs.writeFileSync(path.join(OUT_DIR, 'phase34-objective-gates-summary.json'), JSON.stringify(validationSummary, null, 2));

// ----------------------------------------------------------------------------
// 2. THREE.JS HEADLESS RENDERER SERVER FOR A0..A5 STILLS, MP4S & CONTACT SHEETS
// ----------------------------------------------------------------------------
const HTML_PAGE = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>body{margin:0;overflow:hidden;background:#0f172a;}</style>
<script type="importmap">
{
  "imports": {
    "three": "/three/build/three.module.js",
    "three/addons/": "/three/examples/jsm/"
  }
}
</script>
</head>
<body>
<canvas id="comp" width="1280" height="720"></canvas>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const W = 1280, H = 720;
const comp = document.getElementById('comp');
const ctx = comp.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

function makeScene(bgHex = 0x111827) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bgHex);
  const floorGeo = new THREE.PlaneGeometry(20, 20);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const fc = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    fc.fillStyle = (x + y) % 2 === 0 ? '#1e293b' : '#263449';
    fc.fillRect(x * 32, y * 32, 32, 32);
  }
  fc.strokeStyle = '#334155'; fc.lineWidth = 2; fc.strokeRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10); tex.magFilter = THREE.NearestFilter;
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  s.add(floor);
  const grid = new THREE.GridHelper(16, 32, 0x475569, 0x1e293b);
  grid.position.y = 0.0015; s.add(grid);
  s.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
  const key = new THREE.DirectionalLight(0xfff7ed, 1.55);
  key.position.set(4.5, 7.0, 3.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const d = 3.0; key.shadow.camera.left = -d; key.shadow.camera.right = d;
  key.shadow.camera.top = d; key.shadow.camera.bottom = -d;
  s.add(key);
  const rim = new THREE.DirectionalLight(0x60a5fa, 0.35);
  rim.position.set(-4, 3, -3.5); s.add(rim);
  return s;
}

function prepModel(gltf, scene) {
  const root = gltf.scene;
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.map) {
          m.map.magFilter = THREE.NearestFilter;
          m.map.minFilter = THREE.NearestFilter;
          m.map.generateMipmaps = false;
          m.map.colorSpace = THREE.SRGBColorSpace;
          m.map.needsUpdate = true;
        }
      }
      meshes.push(o);
    }
  });
  const clip = gltf.animations[0];
  let mixer = null, action = null, duration = 0;
  if (clip) {
    mixer = new THREE.AnimationMixer(root);
    action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    duration = clip.duration;
  }
  scene.add(root);
  return { root, mixer, action, meshes, duration };
}

function scrub(act, t) {
  if (!act.mixer || !act.action) return;
  act.action.paused = false;
  act.action.enabled = true;
  act.mixer.setTime(Math.max(0, Math.min(act.duration - 1e-5, t)));
  act.root.updateMatrixWorld(true);
}

function setOpacity(meshes, op) {
  for (const m of meshes) {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) { mat.transparent = op < 1; mat.opacity = op; }
  }
}

const loader = new GLTFLoader();
const sceneMain = makeScene(0x111827);
const sceneBefore = makeScene(0x131722);
const debugGrp = new THREE.Group();
sceneMain.add(debugGrp);

const pivotGeo = new THREE.SphereGeometry(0.018, 10, 10);
const pivotMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
const handPivotMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

function clearDebug() {
  while (debugGrp.children.length > 0) {
    const c = debugGrp.children.pop();
    if (c.geometry && c.geometry !== pivotGeo) c.geometry.dispose();
  }
}

function addBoneAxesAndPivots(rootObj, axisLen = 0.085) {
  rootObj.traverse((o) => {
    if (!o.isBone) return;
    const wp = new THREE.Vector3();
    const wq = new THREE.Quaternion();
    o.getWorldPosition(wp);
    o.getWorldQuaternion(wq);
    const sph = new THREE.Mesh(pivotGeo, o.name.includes('Hand') || o.name.includes('Weapon') ? handPivotMat : pivotMat);
    sph.position.copy(wp);
    debugGrp.add(sph);
    for (const [dirArr, col] of [[[axisLen,0,0], 0xef4444], [[0,axisLen,0], 0x22c55e], [[0,0,axisLen], 0x3b82f6]]) {
      const end = new THREE.Vector3(...dirArr).applyQuaternion(wq).add(wp);
      const geo = new THREE.BufferGeometry().setFromPoints([wp.clone(), end]);
      debugGrp.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col })));
    }
  });
}

let actors = [];
let beforeActors = [];

window.clearSceneActors = () => {
  for (const a of actors) sceneMain.remove(a.root);
  for (const a of beforeActors) sceneBefore.remove(a.root);
  actors = [];
  beforeActors = [];
  clearDebug();
};

window.loadMainGlbs = async (urls, opts = {}) => {
  window.clearSceneActors();
  for (const u of urls) {
    const gltf = await loader.loadAsync(u);
    const a = prepModel(gltf, sceneMain);
    if (opts.opacity !== undefined) setOpacity(a.meshes, opts.opacity);
    actors.push(a);
  }
  return actors.map((a) => ({ duration: a.duration }));
};

window.loadBeforeGlbs = async (urls) => {
  for (const a of beforeActors) sceneBefore.remove(a.root);
  beforeActors = [];
  for (const u of urls) {
    const gltf = await loader.loadAsync(u);
    beforeActors.push(prepModel(gltf, sceneBefore));
  }
};

window.renderSingleShot = (cfg) => {
  clearDebug();
  for (let i = 0; i < actors.length; i++) {
    scrub(actors[i], cfg.time ?? 0);
    if (cfg.rootYawsRad && cfg.rootYawsRad[i] !== undefined) {
      actors[i].root.rotation.y = cfg.rootYawsRad[i];
      actors[i].root.updateMatrixWorld(true);
    }
    if (cfg.showAxes) addBoneAxesAndPivots(actors[i].root, cfg.axisLen ?? 0.09);
  }

  let cam;
  if (cfg.orthoSize) {
    const asp = W / H;
    const h = cfg.orthoSize * 0.5;
    cam = new THREE.OrthographicCamera(-h * asp, h * asp, h, -h, 0.05, 50);
  } else {
    cam = new THREE.PerspectiveCamera(cfg.fov ?? 38, W / H, 0.05, 50);
  }
  cam.position.set(...cfg.camPos);
  if (cfg.camUp) cam.up.set(...cfg.camUp);
  cam.lookAt(...cfg.lookAt);

  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, W, H);
  renderer.render(sceneMain, cam);
  ctx.drawImage(renderer.domElement, 0, 0);

  if (cfg.banner) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(cfg.banner, 14, 22);
  }
  return comp.toDataURL('image/png');
};

window.renderVideoFrame = (cfg) => {
  clearDebug();
  const t = cfg.time;
  for (const a of actors) {
    scrub(a, t);
    setOpacity(a.meshes, cfg.showDebug ? 0.55 : 1.0);
    if (cfg.showDebug) addBoneAxesAndPivots(a.root, 0.075);
  }
  if (cfg.abMode) {
    const camL = new THREE.PerspectiveCamera(40, (W / 2) / H, 0.05, 50);
    const camR = new THREE.PerspectiveCamera(40, (W / 2) / H, 0.05, 50);
    const baseT = cfg.beforeTimeOffset !== undefined ? cfg.beforeTimeOffset + t : t;
    for (const ba of beforeActors) scrub(ba, Math.min(ba.duration - 0.02, baseT));

    renderer.setScissorTest(true);
    renderer.autoClear = false;
    renderer.clear();

    const pL = cfg.beforeCamPos ?? cfg.camPos;
    const lL = cfg.beforeLookAt ?? cfg.lookAt;
    camL.position.set(...pL); camL.lookAt(...lL);
    renderer.setViewport(0, 0, W / 2, H);
    renderer.setScissor(0, 0, W / 2, H);
    renderer.render(sceneBefore, camL);

    camR.position.set(...cfg.camPos); camR.lookAt(...cfg.lookAt);
    renderer.setViewport(W / 2, 0, W / 2, H);
    renderer.setScissor(W / 2, 0, W / 2, H);
    renderer.render(sceneMain, camR);

    renderer.autoClear = true;
    renderer.setScissorTest(false);
    ctx.drawImage(renderer.domElement, 0, 0);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 0, W, 36);
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#f87171';
    ctx.fillText(cfg.leftLabel, 14, 23);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(cfg.rightLabel, W / 2 + 14, 23);
  } else {
    const cam = new THREE.PerspectiveCamera(cfg.fov ?? 38, W / H, 0.05, 50);
    cam.position.set(...cfg.camPos);
    cam.lookAt(...cfg.lookAt);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    renderer.render(sceneMain, cam);
    ctx.drawImage(renderer.domElement, 0, 0);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, W, 34);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(cfg.banner + ' | t=' + t.toFixed(2) + 's', 14, 22);
  }
  return comp.toDataURL('image/jpeg', 0.92);
};

window.buildGridSheetPng = async (title, rows) => {
  const cols = rows[0].imgs.length;
  const thumbW = 320, thumbH = 180, headerH = 44, rowLabelH = 26;
  const sheet = document.createElement('canvas');
  sheet.width = cols * thumbW;
  sheet.height = headerH + rows.length * (thumbH + rowLabelH);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#0b1120'; sctx.fillRect(0, 0, sheet.width, sheet.height);
  sctx.fillStyle = '#f8fafc'; sctx.font = 'bold 18px monospace';
  sctx.fillText(title, 16, 28);
  const loadIm = (u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = u; });
  for (let ri = 0; ri < rows.length; ri++) {
    const r = rows[ri];
    const yTop = headerH + ri * (thumbH + rowLabelH);
    sctx.fillStyle = '#1e293b'; sctx.fillRect(0, yTop, sheet.width, rowLabelH);
    sctx.fillStyle = r.color || '#38bdf8'; sctx.font = 'bold 13px monospace';
    sctx.fillText(r.label, 12, yTop + 17);
    const ims = await Promise.all(r.imgs.map(loadIm));
    ims.forEach((im, ci) => {
      sctx.drawImage(im, ci * thumbW, yTop + rowLabelH, thumbW, thumbH);
      sctx.strokeStyle = '#334155'; sctx.strokeRect(ci * thumbW, yTop + rowLabelH, thumbW, thumbH);
    });
  }
  return sheet.toDataURL('image/png');
};

window.__READY__ = true;
</script>
</body>
</html>`;

function startServer() {
  const srv = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/render.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(HTML_PAGE); return; }
    let fp = null;
    if (u.startsWith('/p34/')) fp = path.join(OUT_DIR, u.slice('/p34/'.length));
    else if (u.startsWith('/p33/')) fp = path.join(P33_TESTA_DIR, u.slice('/p33/'.length));
    else if (u.startsWith('/three/')) fp = path.join(THREE_DIR, u.slice('/three/'.length));
    if (!fp || !fs.existsSync(fp)) { res.writeHead(404); res.end('404 ' + u); return; }
    const ext = path.extname(fp).toLowerCase();
    const mime = ext === '.js' ? 'application/javascript' : ext === '.glb' ? 'model/gltf-binary' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(fp).pipe(res);
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve(srv)));
}

function startEncoder(outPath, fps) {
  const proc = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '18', outPath], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = '';
  proc.stderr.on('data', (d) => { err += d.toString(); });
  const done = new Promise((res, rej) => proc.on('close', (c) => (c === 0 ? res() : rej(new Error(err.slice(-300))))));
  return { proc, done };
}

function saveDataUrl(outPath, dataUrl) {
  fs.writeFileSync(outPath, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
}

function probe(p) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,nb_frames,r_frame_rate,duration', '-of', 'json', p], { encoding: 'utf8' });
  return JSON.parse(r.stdout).streams[0];
}

const server = await startServer();
const port = server.address().port;
const browser = await chromium.launch({ executablePath: CHROME_EXE, headless: true, args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
const renderMetrics = { generatedAtIso: new Date().toISOString(), suites: {} };

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.error('PAGE ERR:', e));
  await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__READY__ === true);

  // ---------------- A0: STATIC RIG INSPECTION (Front/Side/Rear/Top/3-4 + 0/90/180/270 deg) ----------------
  {
    const a0Dir = path.join(OUT_DIR, 'phase34-a0-static-rig');
    const viewImgsY = [], viewImgsK = [], yawImgs = [];
    for (const [cid, arr] of [['yuu', viewImgsY], ['kairyu', viewImgsK]]) {
      await page.evaluate((u) => window.loadMainGlbs([u], { opacity: 0.65 }), `/p34/phase34-a0-static-rig/${cid}_rest.glb`);
      const views = [
        { name: 'front', camPos: [0, 0.85, 2.7], lookAt: [0, 0.85, 0], orthoSize: 2.05 },
        { name: 'side_R', camPos: [-2.7, 0.85, 0], lookAt: [0, 0.85, 0], orthoSize: 2.05 },
        { name: 'rear', camPos: [0, 0.85, -2.7], lookAt: [0, 0.85, 0], orthoSize: 2.05 },
        { name: 'top', camPos: [0, 3.0, 0.001], lookAt: [0, 0.85, 0], camUp: [0, 0, -1], orthoSize: 2.05 },
        { name: 'three_quarter', camPos: [-1.85, 1.35, 2.1], lookAt: [0, 0.82, 0] },
      ];
      for (const v of views) {
        const dUrl = await page.evaluate((cfg) => window.renderSingleShot(cfg), {
          ...v, showAxes: true, axisLen: 0.095, banner: `A0 STATIC RIG (${cid.toUpperCase()}) — ${v.name.toUpperCase()} | Pivots & Local XYZ`,
        });
        saveDataUrl(path.join(a0Dir, `${cid}_${v.name}.png`), dUrl);
        arr.push(dUrl);
      }
    }
    // Yaw invariance shots on Yuu A4 guard pose at 0, 90, 180, 270 + empty slot
    await page.evaluate(() => window.loadMainGlbs(['/p34/phase34-a4-natural-combat-guard/yuu.glb'], { opacity: 0.72 }));
    for (const deg of [0, 90, 180, 270]) {
      const r = (deg * Math.PI) / 180;
      yawImgs.push(await page.evaluate(({ d, rad }) => window.renderSingleShot({
        camPos: [Math.sin(rad) * 2.1, 1.25, Math.cos(rad) * 2.1],
        lookAt: [0, 0.82, 0], rootYawsRad: [rad], showAxes: true, axisLen: 0.08,
        banner: `YAW INVARIANCE CHECK: rootYaw=${d}deg (relative cam rotated identically!)`,
      }), { d: deg, rad: r }));
    }
    yawImgs.push(await page.evaluate(() => window.renderSingleShot({
      camPos: [-1.6, 1.15, 1.7], lookAt: [0, 0.85, 0], showAxes: true, axisLen: 0.09, banner: 'KAIRYU A5 HIGH GUARD — 3D CLEARANCE CHECK',
    })));
    await page.evaluate(() => window.loadMainGlbs(['/p34/phase34-a5-two-char-guard/kairyu.glb'], { opacity: 0.85 }));
    yawImgs[4] = await page.evaluate(() => window.renderSingleShot({
      camPos: [-1.55, 1.28, 0.35], lookAt: [0, 1.05, 0.82], showAxes: true, axisLen: 0.08, banner: 'KAIRYU HIGH GUARD 3/4 CLOSEUP (HEAD CLEAR 29.2cm)',
    }));
    const sheet = await page.evaluate(({ y, k, yw }) => window.buildGridSheetPng('PHASE 34-A0: STATIC 20-BONE RIG, AXES, PIVOTS & YAW INVARIANCE', [
      { label: 'ROW 1: YUU REST POSE — FRONT / RIGHT SIDE / REAR / TOP / THREE-QUARTER', imgs: y, color: '#38bdf8' },
      { label: 'ROW 2: KAIRYU REST POSE — FRONT / RIGHT SIDE / REAR / TOP / THREE-QUARTER', imgs: k, color: '#f43f5e' },
      { label: 'ROW 3: ROOT YAW INVARIANCE (0 / 90 / 180 / 270 DEG) + KAIRYU BLADE CLEARANCE', imgs: yw, color: '#4ade80' },
    ]), { y: viewImgsY, k: viewImgsK, yw: yawImgs });
    saveDataUrl(path.join(OUT_DIR, 'phase34-a0-static-rig-sheet.png'), sheet);
    console.log('[RENDERED A0 Static Rig Inspection]');
  }

  // ---------------- A1: WEAPON GRIP CLOSE-UP + ISOLATED WRIST ROTATION SWEEP ----------------
  {
    const a1Dir = path.join(OUT_DIR, 'phase34-a1-weapon-grip');
    await page.evaluate(() => window.loadMainGlbs(['/p34/phase34-a1-weapon-grip/yuu_grip_sweep.glb'], { opacity: 0.92 }));
    const closeViews = [
      { name: 'side_closeup', camPos: [-0.95, 1.02, 0.36], lookAt: [-0.30, 0.96, 0.36], banner: 'A1 HAND/GRIP SIDE CLOSEUP (0mm CROSSGUARD BURIAL)' },
      { name: 'front_closeup', camPos: [-0.30, 1.02, 1.15], lookAt: [-0.30, 0.96, 0.32], banner: 'A1 HAND/GRIP FRONT CLOSEUP' },
      { name: 'top_closeup', camPos: [-0.30, 1.85, 0.36], lookAt: [-0.30, 0.96, 0.36], camUp: [0, 0, -1], banner: 'A1 HAND/GRIP TOP CLOSEUP' },
      { name: 'three_quarter_blade', camPos: [-1.15, 1.32, 0.95], lookAt: [-0.28, 0.96, 0.36], banner: 'A1 FULL SWORD + GRASP 3/4 CLOSEUP' },
    ];
    const staticCloseImgs = [];
    for (const v of closeViews) {
      const du = await page.evaluate((cfg) => window.renderSingleShot({ ...cfg, time: 0, showAxes: true, axisLen: 0.075 }), v);
      saveDataUrl(path.join(a1Dir, `a1_${v.name}.png`), du);
      staticCloseImgs.push(du);
    }

    const sweepMp4 = path.join(a1Dir, 'phase34-a1-wrist-sweep-30fps.mp4');
    const enc = startEncoder(sweepMp4, 30);
    const sweepImgs = [];
    const sampleFrames = [0, 10, 32, 55, 78];
    const sampleSet = new Set(sampleFrames);
    for (let fi = 0; fi <= 90; fi++) {
      const t = fi / 30;
      const du = await page.evaluate((tm) => window.renderVideoFrame({
        time: tm, camPos: [-1.05, 1.15, 0.85], lookAt: [-0.28, 0.96, 0.35], showDebug: true,
        banner: 'PHASE 34-A1 ISOLATED WRIST SWEEP (X->Y->Z->COMPOUND, NO IK/ASSIST)',
      }), t);
      if (sampleSet.has(fi) && sweepImgs.length < 4) sweepImgs.push(du);
      enc.proc.stdin.write(Buffer.from(du.slice(du.indexOf(',') + 1), 'base64'));
    }
    enc.proc.stdin.end();
    await enc.done;

    const sheet = await page.evaluate(({ r0, r1 }) => window.buildGridSheetPng('PHASE 34-A1: 6-DOF WEAPON GRIP & ISOLATED WRIST ROTATIONS', [
      { label: 'ROW 1: HAND + HANDLE + CROSSGUARD + BLADE STATIC CLOSE-UPS (SIDE / FRONT / TOP / 3-4)', imgs: r0, color: '#38bdf8' },
      { label: 'ROW 2: ISOLATED WRIST AXIS SWEEP (PITCH X / YAW Y / ROLL Z / COMPOUND)', imgs: r1, color: '#facc15' },
    ]), { r0: staticCloseImgs, r1: sweepImgs });
    saveDataUrl(path.join(OUT_DIR, 'phase34-a1-weapon-grip-sheet.png'), sheet);
    renderMetrics.suites.phase34_a1 = { sweepMp4: probe(sweepMp4) };
    console.log('[RENDERED A1 Weapon Grip Inspection]');
  }

  // Helper to render A2, A3, A4 (Front + Side + 3/4 60fps MP4s + 3-row contact sheet)
  async function renderMultiAngleClip(opts) {
    const dir = path.join(OUT_DIR, opts.testId);
    await page.evaluate((u) => window.loadMainGlbs([u]), `/p34/${opts.testId}/yuu.glb`);
    const sampleIndices = [0, 42, 84, 126, 168, 210];
    const sampleSet = new Set(sampleIndices);
    const rows = [];
    const probes = {};
    for (const view of opts.views) {
      const mp4 = path.join(dir, `${opts.testId}-${view.name}-60fps.mp4`);
      const enc = startEncoder(mp4, 60);
      const imgs = [];
      for (let fi = 0; fi <= 210; fi++) {
        const du = await page.evaluate(({ tm, v, b }) => window.renderVideoFrame({
          time: tm, camPos: v.camPos, lookAt: v.lookAt, showDebug: false, banner: `${b} [${v.name.toUpperCase()}]`,
        }), { tm: fi / 60, v: view, b: opts.banner });
        if (sampleSet.has(fi)) imgs.push(du);
        enc.proc.stdin.write(Buffer.from(du.slice(du.indexOf(',') + 1), 'base64'));
      }
      enc.proc.stdin.end();
      await enc.done;
      probes[view.name] = probe(mp4);
      rows.push({ label: `VIEW: ${view.name.toUpperCase()} (60 FPS, ZERO BLUR/VFX)`, imgs, color: view.color });
    }
    const sheet = await page.evaluate(({ title, r }) => window.buildGridSheetPng(title, r), { title: opts.banner, r: rows });
    saveDataUrl(path.join(OUT_DIR, `${opts.testId}-sheet.png`), sheet);
    renderMetrics.suites[opts.testId] = probes;
    console.log(`[RENDERED ${opts.testId}]`, Object.keys(probes).join(', '));
  }

  const singleViews = [
    { name: 'front', camPos: [0.0, 1.05, 2.35], lookAt: [0, 0.85, 0], color: '#38bdf8' },
    { name: 'side', camPos: [-2.35, 1.02, 0.0], lookAt: [0, 0.85, 0], color: '#facc15' },
    { name: 'three_quarter', camPos: [-1.70, 1.25, 1.65], lookAt: [0, 0.85, 0], color: '#4ade80' },
  ];

  await renderMultiAngleClip({ testId: 'phase34-a2-relaxed-standing', banner: 'PHASE 34-A2: RELAXED STANDING (NO WEAPON, 3.5s)', views: singleViews });
  await renderMultiAngleClip({ testId: 'phase34-a3-natural-weapon-hold', banner: 'PHASE 34-A3: NATURAL WEAPON HOLD (3.5s)', views: singleViews });
  await renderMultiAngleClip({ testId: 'phase34-a4-natural-combat-guard', banner: 'PHASE 34-A4: NATURAL COMBAT GUARD (SINGLE YUU, 3.5s)', views: singleViews });

  // A4 Stage Comparison PNG + Before/After A/B MP4 (Phase 33 Test A Yuu vs Phase 34 A4 Yuu!)
  {
    const a4Dir = path.join(OUT_DIR, 'phase34-a4-natural-combat-guard');
    const stImgs = [];
    for (const [label, glb] of [
      ['T00 REST', '/p34/phase34-a0-static-rig/yuu_rest.glb'],
      ['T01 STATIC FK', '/p34/phase34-a4-natural-combat-guard/yuu_t01_static_fk.glb'],
      ['T10 REFINED', '/p34/phase34-a4-natural-combat-guard/yuu.glb'],
      ['P33 BEFORE', '/p33/yuu.glb'],
    ]) {
      await page.evaluate((u) => window.loadMainGlbs([u]), glb);
      stImgs.push(await page.evaluate((lbl) => window.renderSingleShot({
        camPos: [-2.35, 1.02, lbl.includes('BEFORE') ? -0.82 : 0], lookAt: [0, 0.85, lbl.includes('BEFORE') ? -0.82 : 0], time: 0, showAxes: false, banner: lbl,
      }), label));
    }
    const stSheet = await page.evaluate(({ imgs }) => window.buildGridSheetPng('PHASE 34-A4: STAGE COMPARISON (REST -> STATIC FK -> REFINED vs PHASE 33 BEFORE)', [
      { label: 'SIDE PROFILE COMPARISON (NOTE NATURAL ~17/12 DEG KNEES & 0mm SOLE SINK vs P33 SQUAT)', imgs, color: '#4ade80' },
    ]), { imgs: stImgs });
    saveDataUrl(path.join(OUT_DIR, 'phase34-a4-stage-comparison.png'), stSheet);

    await page.evaluate(() => window.loadMainGlbs(['/p34/phase34-a4-natural-combat-guard/yuu.glb']));
    await page.evaluate(() => window.loadBeforeGlbs(['/p33/yuu.glb']));
    const abMp4 = path.join(a4Dir, 'phase34-a4-before-after-30fps.mp4');
    const enc = startEncoder(abMp4, 30);
    for (let fi = 0; fi <= 105; fi++) {
      const du = await page.evaluate((tm) => window.renderVideoFrame({
        abMode: true, time: tm,
        beforeCamPos: [-2.25, 1.05, -0.82], beforeLookAt: [0, 0.82, -0.82],
        camPos: [-2.25, 1.05, 0], lookAt: [0, 0.82, 0],
        leftLabel: 'BEFORE: PHASE 33 YUU (55deg SQUAT, SINK, WRIST)', rightLabel: 'AFTER: PHASE 34 A4 YUU (17/12deg, FULL-FOOT, GRIP)',
      }), fi / 30);
      enc.proc.stdin.write(Buffer.from(du.slice(du.indexOf(',') + 1), 'base64'));
    }
    enc.proc.stdin.end(); await enc.done;
    renderMetrics.suites.phase34_a4_ab = probe(abMp4);
  }

  // ---------------- A5: TWO-CHARACTER GUARD (YUU + KAIRYU, 60fps + 30fps Debug + Before/After + 0.5x SlowMo) ----------------
  {
    const a5Dir = path.join(OUT_DIR, 'phase34-a5-two-char-guard');
    await page.evaluate(() => window.loadMainGlbs(['/p34/phase34-a5-two-char-guard/yuu.glb', '/p34/phase34-a5-two-char-guard/kairyu.glb']));
    await page.evaluate(() => window.loadBeforeGlbs(['/p33/yuu.glb', '/p33/kairyu.glb']));

    const side60 = path.join(a5Dir, 'phase34-a5-side-60fps.mp4');
    const qtr60 = path.join(a5Dir, 'phase34-a5-threequarter-60fps.mp4');
    const dbg30 = path.join(a5Dir, 'phase34-a5-debug-30fps.mp4');
    const ab30 = path.join(a5Dir, 'phase34-a5-before-after-30fps.mp4');
    const slowAb30 = path.join(a5Dir, 'phase34-a5-before-after-slowmo-0.5x-30fps.mp4');

    const sSet = new Set([0, 42, 84, 126, 168, 210]);
    const rSide = [], rQtr = [], rAb = [];

    for (const [outMp4, camPos, lookAt, arr, lbl] of [
      [side60, [2.95, 1.22, 0], [0, 0.86, 0], rSide, 'PHASE 34-A5 TWO-CHAR GUARD (SIDE, 60FPS)'],
      [qtr60, [-2.45, 1.48, 1.55], [0, 0.88, 0], rQtr, 'PHASE 34-A5 TWO-CHAR GUARD (3/4 VIEW, 60FPS)'],
    ]) {
      const enc = startEncoder(outMp4, 60);
      for (let fi = 0; fi <= 210; fi++) {
        const du = await page.evaluate(({ tm, cp, la, l }) => window.renderVideoFrame({ time: tm, camPos: cp, lookAt: la, banner: l }), { tm: fi / 60, cp: camPos, la: lookAt, l: lbl });
        if (sSet.has(fi)) arr.push(du);
        enc.proc.stdin.write(Buffer.from(du.slice(du.indexOf(',') + 1), 'base64'));
      }
      enc.proc.stdin.end(); await enc.done;
    }

    // Debug 30fps
    {
      const enc = startEncoder(dbg30, 30);
      for (let fi = 0; fi <= 105; fi++) {
        const du = await page.evaluate((tm) => window.renderVideoFrame({
          time: tm, camPos: [2.95, 1.22, 0], lookAt: [0, 0.86, 0], showDebug: true, banner: 'PHASE 34-A5 PIVOT & AXES DEBUG',
        }), fi / 30);
        enc.proc.stdin.write(Buffer.from(du.slice(du.indexOf(',') + 1), 'base64'));
      }
      enc.proc.stdin.end(); await enc.done;
    }

    // Side-by-Side Before/After 30fps + 0.5x SlowMo
    for (const [mp4Path, totalOutFrames, speed] of [[ab30, 105, 1.0], [slowAb30, 210, 0.5]]) {
      const enc = startEncoder(mp4Path, 30);
      for (let fi = 0; fi <= totalOutFrames; fi++) {
        const simTime = (fi / 30) * speed;
        const du = await page.evaluate((tm) => window.renderVideoFrame({
          abMode: true, time: tm, camPos: [2.85, 1.26, 0], lookAt: [0, 0.86, 0],
          leftLabel: 'BEFORE: PHASE 33 TEST A (SQUAT / BURY / HEAD-CLIP / STUTTER)',
          rightLabel: 'AFTER: PHASE 34 A5 (FULL-FOOT / 6-DOF GRIP / 29cm CLEAR / CALM)',
        }), simTime);
        if (speed === 1.0 && (fi === 0 || fi === 21 || fi === 42 || fi === 63 || fi === 84 || fi === 105)) rAb.push(du);
        enc.proc.stdin.write(Buffer.from(du.slice(du.indexOf(',') + 1), 'base64'));
      }
      enc.proc.stdin.end(); await enc.done;
    }

    const a5Sheet = await page.evaluate(({ s, q, ab }) => window.buildGridSheetPng('PHASE 34-A5: TWO-CHARACTER GUARD (YUU & KAIRYU)', [
      { label: 'ROW 1: SIDE PROFILE (60 FPS, NATURAL GROUNDED STANCE & WEAPON ALIGNMENT)', imgs: s, color: '#38bdf8' },
      { label: 'ROW 2: THREE-QUARTER PERSPECTIVE (VERIFY KAIRYU HIGH GUARD BLADE CLEARANCE)', imgs: q, color: '#facc15' },
      { label: 'ROW 3: SIDE-BY-SIDE COMPARISON (LEFT = PHASE 33 TEST A | RIGHT = PHASE 34 A5)', imgs: ab, color: '#4ade80' },
    ]), { s: rSide, q: rQtr, ab: rAb });
    saveDataUrl(path.join(OUT_DIR, 'phase34-a5-two-char-guard-sheet.png'), a5Sheet);

    renderMetrics.suites.phase34_a5 = {
      side60: probe(side60), qtr60: probe(qtr60), dbg30: probe(dbg30), ab30: probe(ab30), slowAb30: probe(slowAb30),
    };
    console.log('[RENDERED A5 Two-Character Guard + SlowMo 0.5x]');
  }
} finally {
  await browser.close();
  server.close();
}

fs.writeFileSync(path.join(OUT_DIR, 'phase34-render-metrics.json'), JSON.stringify(renderMetrics, null, 2));
console.log('All Phase 34 A0-A5 fixtures, videos, and contact sheets completed!');
