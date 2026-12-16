import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

globalThis.self ??= globalThis;
const ekza = await import(pathToFileURL('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js').href);
const loaderMod = await import(pathToFileURL('D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three/examples/jsm/loaders/GLTFLoader.js').href);
const threeMod = await import(pathToFileURL('D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three/build/three.module.js').href);
const THREE = threeMod;
const { GLTFLoader } = loaderMod;

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase34/forensics';
fs.mkdirSync(OUT_DIR, { recursive: true });
const MC_PX = ekza.MC_PX;

const testASpec = JSON.parse(
  fs.readFileSync('D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard/testA_natural_guard.scene.json', 'utf8'),
);

function inspectPostureMetrics(scenePose, rig, cid) {
  scenePose.evaluateFK(true);
  const s = rig.metadata.scale;
  const kneeL = +(ekza.quatToEuler(scenePose.getLocalQuat(scenePose.indexOf('Calf_L')))[0] * 180 / Math.PI).toFixed(2);
  const kneeR = +(ekza.quatToEuler(scenePose.getLocalQuat(scenePose.indexOf('Calf_R')))[0] * 180 / Math.PI).toFixed(2);
  const handRe = ekza.quatToEuler(scenePose.getLocalQuat(scenePose.indexOf('Hand_R'))).map((v) => +(v * 180 / Math.PI).toFixed(2));
  const hipsPos = scenePose.getWorldPos('Hips').map((v) => +v.toFixed(4));

  // Rendered sole corners (Calf box bottom: y = -6.0 * MC_PX * s, x/z = +/- 1.96 * MC_PX * s)
  const hx = 1.96 * MC_PX * s;
  const hz = 1.96 * MC_PX * s;
  const by = -6.0 * MC_PX * s;
  const soles = {};
  for (const side of ['L', 'R']) {
    const cXf = scenePose.getWorldTransform(scenePose.indexOf('Calf_' + side));
    const ys = [[-hx, by, -hz], [hx, by, -hz], [-hx, by, hz], [hx, by, hz]].map((lp) => ekza.transformPoint(cXf, lp)[1]);
    const cUp = ekza.quatRotateVec3(cXf.q, [0, 1, 0]);
    soles[side] = {
      minCornerY: +Math.min(...ys).toFixed(4),
      maxCornerY: +Math.max(...ys).toFixed(4),
      undergroundSinkCm: +Math.max(0, -Math.min(...ys) * 100).toFixed(2),
      tiltDeg: +(Math.acos(Math.max(-1, Math.min(1, cUp[1]))) * 180 / Math.PI).toFixed(2),
    };
  }

  // Head 8x8x8 + 0.45px hair overlay true 3D distance from weapon blade [0..tipZ]
  const wXf = scenePose.getWorldTransform(scenePose.indexOf('Weapon_R'));
  const headInv = ekza.xfInvert(scenePose.getWorldTransform(scenePose.indexOf('Head')));
  const tipZ = rig.weapons[0]?.tipOffsetLocal[2] ?? 0.86;
  let minHeadBoxDistM = 999;
  for (let i = 0; i <= 20; i++) {
    const z = (i / 20) * tipZ;
    const pInHead = ekza.transformPoint(headInv, ekza.transformPoint(wXf, [0, 0, z]));
    const pad = 0.45 * MC_PX * s;
    const dx = Math.max(0, Math.abs(pInHead[0]) - (4 * MC_PX * s + pad));
    const dy = Math.max(0, Math.max(-pad - pInHead[1], pInHead[1] - (8 * MC_PX * s + pad)));
    const dz = Math.max(0, Math.abs(pInHead[2]) - (4 * MC_PX * s + pad));
    minHeadBoxDistM = Math.min(minHeadBoxDistM, Math.hypot(dx, dy, dz));
  }

  // Crossguard burial inside Forearm_R 4x4 fist box
  const faInv = ekza.xfInvert(scenePose.getWorldTransform(scenePose.indexOf('Forearm_R')));
  const guardInFa = ekza.transformPoint(faInv, ekza.transformPoint(wXf, [0, 0, 0.07])).map((v) => +(v / (MC_PX * s)).toFixed(2));
  const gripInFa = ekza.transformPoint(faInv, ekza.transformPoint(wXf, [0, 0, 0.0])).map((v) => +(v / (MC_PX * s)).toFixed(2));
  const guardInsideFist = Math.abs(guardInFa[0]) < 1.96 && guardInFa[1] > -6.0 && guardInFa[1] < 0.25 && Math.abs(guardInFa[2]) < 1.96;

  return {
    cid,
    hipsPos,
    kneeDeg: { L: kneeL, R: kneeR },
    handRLocalEulerDeg: handRe,
    soles,
    minBladeToHeadPlusHairBoxCm: +(minHeadBoxDistM * 100).toFixed(2),
    gripInForearmPx: gripInFa,
    crossguardInForearmPx: guardInFa,
    crossguardBuriedInsideFist: guardInsideFist,
  };
}

function measurePoseSetStats(poses, fps) {
  let maxVel = 0;
  let maxAcc = 0;
  let maxJerk = 0;
  let calfLMaxVel = 0;
  let calfLMaxAcc = 0;
  const velsPrevBone = new Array(poses[0].rig.bones.length).fill(0);
  const accPrevBone = new Array(poses[0].rig.bones.length).fill(0);
  for (let fi = 1; fi < poses.length; fi++) {
    const p0 = poses[fi - 1];
    const p1 = poses[fi];
    for (const b of p0.rig.bones) {
      const angDeg = (ekza.quatAngle(p0.getLocalQuat(b.index), p1.getLocalQuat(b.index)) * 180) / Math.PI;
      const vel = angDeg * fps;
      if (vel > maxVel) maxVel = vel;
      if (b.name === 'Calf_L' && vel > calfLMaxVel) calfLMaxVel = vel;
      if (fi >= 2) {
        const acc = Math.abs(vel - velsPrevBone[b.index]) * fps;
        if (acc > maxAcc) maxAcc = acc;
        if (b.name === 'Calf_L' && acc > calfLMaxAcc) calfLMaxAcc = acc;
        if (fi >= 3) {
          const j = Math.abs(acc - accPrevBone[b.index]) * fps;
          if (j > maxJerk) maxJerk = j;
        }
        accPrevBone[b.index] = acc;
      }
      velsPrevBone[b.index] = vel;
    }
  }
  return {
    maxVelDegPerSec: +maxVel.toFixed(2),
    maxAccDegPerSec2: +maxAcc.toFixed(1),
    maxJerkDegPerSec3: +maxJerk.toFixed(0),
    calfLMaxVelDegPerSec: +calfLMaxVel.toFixed(2),
    calfLMaxAccDegPerSec2: +calfLMaxAcc.toFixed(1),
  };
}

function measureStageDiff(posesA, posesB) {
  let sumRot = 0, samples = 0, maxRot = 0, maxBone = 'Root', maxFrame = 0, maxPosShift = 0;
  for (let fi = 0; fi < posesA.length; fi++) {
    const a = posesA[fi], b = posesB[fi];
    a.evaluateFK(); b.evaluateFK();
    for (const bn of a.rig.bones) {
      const r = (ekza.quatAngle(a.getLocalQuat(bn.index), b.getLocalQuat(bn.index)) * 180) / Math.PI;
      sumRot += r; samples++;
      if (r > maxRot) { maxRot = r; maxBone = bn.name; maxFrame = fi; }
      maxPosShift = Math.max(maxPosShift, ekza.vec3Dist(a.getWorldPos(bn.name), b.getWorldPos(bn.name)));
    }
  }
  return {
    meanRotDeltaDeg: +(sumRot / Math.max(1, samples)).toFixed(4),
    maxRotDeltaDeg: +maxRot.toFixed(3),
    worstBone: maxBone,
    worstFrame: maxFrame,
    maxWorldPosDeltaM: +maxPosShift.toFixed(5),
  };
}

// ============================================================================
// PART 1: CUMULATIVE T00..T11 ABLATION + MINUS-ONE VARIANTS ON TEST A
// ============================================================================
function runTestACustom(opts) {
  const fps = testASpec.fps;
  const dur = testASpec.durationSec;
  const dt = 1 / fps;
  const frameCount = Math.round(dur * fps) + 1;
  const times = Array.from({ length: frameCount }, (_, i) => Number((i * dt).toFixed(6)));
  const out = { yuu: [], kairyu: [] };

  for (const ch of testASpec.characters) {
    const rig = ch.rigPreset === 'asakura-yuu' ? ekza.createYuuVoxelRig() : ekza.createKairyuVoxelRig();
    const act = testASpec.actions.find((a) => a.characterId === ch.id);
    const inState = ekza.createInitialCombatState(ch.rigPreset);
    const gen = ekza.generateCombatPrimitive({
      kind: act.primitive,
      startTime: act.startTime,
      duration: act.duration,
      scale: rig.metadata.scale,
      inState,
    });
    const timeline = new ekza.NLATimeline();
    timeline.addStrip({ id: act.id, trackIndex: 0, clip: gen.clip, startTime: act.startTime, duration: act.duration, blendInSec: 0, blendOutSec: 0, inertializeSec: 0.14 });
    const inertializer = new ekza.PoseInertializer();
    const anchorCache = new Map();
    let prevNlaPose = null;
    let prevFinalPose = null;
    let prevPelvisDropM;

    for (let fi = 0; fi < frameCount; fi++) {
      const t = times[fi];
      const pose = new ekza.PoseBuffer(rig);

      if (opts.stage === 'T00') {
        // Rest pose and raw rig
      } else if (opts.stage === 'T01' || opts.stage === 'T02') {
        // Static FK posture only
        const refPose = ekza.buildReferencePosture(inState.guardLine, inState.leadFoot, inState.style);
        const setRot = (bn, e) => pose.setLocalQuat(pose.indexOf(bn), ekza.quatFromEuler(e[0], e[1], e[2], 'ZYX'));
        pose.setLocalPos(pose.indexOf('Hips'), [refPose.hipsPos[0], 12 * MC_PX * rig.metadata.scale + refPose.hipsPos[1], refPose.hipsPos[2]]);
        setRot('Hips', refPose.hipsRot); setRot('Spine', refPose.spineRot); setRot('Chest', refPose.chestRot); setRot('Head', refPose.headRot);
        setRot('UpperArm_R', refPose.armR); setRot('Forearm_R', refPose.forearmR); setRot('Hand_R', refPose.handR);
        setRot('UpperArm_L', refPose.armL); setRot('Forearm_L', refPose.forearmL);
        setRot('Thigh_R', refPose.thighR); setRot('Calf_R', refPose.calfR);
        setRot('Thigh_L', refPose.thighL); setRot('Calf_L', refPose.calfL);
      } else if (opts.stage === 'T03') {
        ekza.evaluateClipIntoPose(gen.clip, t, pose);
      } else {
        timeline.evaluate(t, pose);
        if (opts.useInertialize && prevNlaPose) {
          inertializer.applyToPose(t, pose);
        }
        prevNlaPose = pose.clone();
      }

      if (opts.useRoot) {
        pose.setLocalPos(pose.indexOf('Root'), [...ch.startPos]);
        pose.setLocalQuat(pose.indexOf('Root'), ekza.quatFromAxisAngle([0, 1, 0], ch.startYawRad));
      }
      pose.evaluateFK(true);

      if (opts.useAssist) {
        ekza.applyWeightTransferAssist(pose, 0.25 * 0.65);
        if (opts.useOverlap && prevFinalPose) {
          ekza.applyMomentumOverlap(prevFinalPose, pose, dt, { weightTransferStrength: 0.25, overlapStrength: 0.35, artisticOverride: 0.15 });
        }
        pose.evaluateFK(true);
      }

      if (opts.useFootPlant) {
        const resolved = [];
        for (const iv of gen.footContacts) {
          if (t >= iv.startTime && t <= iv.endTime) {
            let anchor = anchorCache.get(iv);
            if (!anchor) {
              const fn = iv.foot === 'L' ? 'Foot_L' : 'Foot_R';
              const fp = pose.getWorldPos(fn);
              const sole = ekza.evaluateFootSoleGeometry(pose, iv.foot, 0);
              const ay = isAfter ? Math.max(0, fp[1] - sole.minCornerY) : 0;
              anchor = { pos: [fp[0], ay, fp[2]], q: pose.getWorldQuat(fn) };
              anchorCache.set(iv, anchor);
            }
            resolved.push({ ...iv, lockPos: anchor.pos, lockQuat: anchor.q, blendIn: 0, blendOut: 0 });
          }
        }
        const fp = ekza.applyFootPlantingToPose(pose, t, resolved, {
          floorY: 0, maxPelvisDropM: 0.18,
          prevPose: opts.useTemporalIk ? prevFinalPose : undefined,
          prevPelvisDropM, dt,
        });
        prevPelvisDropM = fp.pelvisDropCompM;
      }

      if (opts.useConstraints) {
        ekza.evaluateConstraintGraph(pose, [], t, { prevPose: opts.useTemporalIk ? prevFinalPose : undefined, dt });
      }
      pose.evaluateFK(true);
      prevFinalPose = pose.clone();
      out[ch.id].push(pose);
    }
  }
  return out;
}

const STAGE_CONFIGS = [
  { id: 'T00_rest_rig', stage: 'T00', useInertialize: false, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T01_static_fk', stage: 'T01', useInertialize: false, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T02_static_fk_weapon', stage: 'T02', useInertialize: false, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T03_base_anim_only', stage: 'T03', useInertialize: false, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T04_nla', stage: 'T04', useInertialize: false, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T05_nla_inertialize', stage: 'T05', useInertialize: true, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T06_root_and_assist', stage: 'T06', useInertialize: true, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: false, useTemporalIk: false, useConstraints: false },
  { id: 'T07_add_foot_plant', stage: 'T07', useInertialize: true, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: true, useTemporalIk: false, useConstraints: false },
  { id: 'T08_add_temporal_ik', stage: 'T08', useInertialize: true, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: true, useTemporalIk: true, useConstraints: false },
  { id: 'T09_add_constraints', stage: 'T09', useInertialize: true, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: true, useTemporalIk: true, useConstraints: true },
];

const isAfter = process.argv.includes('--after');
const fullCompiled = ekza.compileScene(testASpec);
const fullRefined = ekza.refineCompiledScene(fullCompiled).refinedScene;

// T10 = fullRefined; T11 = exported GLB playback
const glbSamples = { yuu: [], kairyu: [] };
for (const cid of ['yuu', 'kairyu']) {
  const glbPath = isAfter
    ? `D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a5-two-char-guard/${cid}.glb`
    : `D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard/${cid}.glb`;
  if (isAfter) {
    fs.mkdirSync(path.dirname(glbPath), { recursive: true });
    await ekza.exportCompiledCharacterToGlb({ outPath: glbPath, track: fullRefined.characters[cid], times: fullRefined.times });
  }
  const buf = fs.readFileSync(glbPath);
  const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const action = mixer.clipAction(gltf.animations[0]);
  action.play();
  const rig = fullRefined.characters[cid].rig;
  for (let fi = 0; fi < fullRefined.frameCount; fi++) {
    action.paused = false;
    mixer.setTime(Math.min(gltf.animations[0].duration - 1e-5, fullRefined.times[fi]));
    gltf.scene.updateMatrixWorld(true);
    const p = new ekza.PoseBuffer(rig);
    for (const b of rig.bones) {
      const tb = gltf.scene.getObjectByName(b.name);
      if (tb) {
        p.setLocalPos(b.index, [tb.position.x, tb.position.y, tb.position.z]);
        p.setLocalQuat(b.index, [tb.quaternion.x, tb.quaternion.y, tb.quaternion.z, tb.quaternion.w]);
      }
    }
    p.evaluateFK(true);
    glbSamples[cid].push(p);
  }
}

const cumulativeAblations = [];
let prevStagePoses = null;
for (const cfg of STAGE_CONFIGS) {
  const res = runTestACustom(cfg);
  const y0 = inspectPostureMetrics(res.yuu[0], res.yuu[0].rig, 'yuu');
  const k0 = inspectPostureMetrics(res.kairyu[0], res.kairyu[0].rig, 'kairyu');
  const rec = {
    stageId: cfg.id,
    yuuFrame0: y0,
    kairyuFrame0: k0,
    yuuTemporal: measurePoseSetStats(res.yuu, 60),
    kairyuTemporal: measurePoseSetStats(res.kairyu, 60),
    deltaFromPrevStage: prevStagePoses ? {
      yuu: measureStageDiff(prevStagePoses.yuu, res.yuu),
      kairyu: measureStageDiff(prevStagePoses.kairyu, res.kairyu),
    } : null,
  };
  cumulativeAblations.push(rec);
  prevStagePoses = res;
}

// Add T10 and T11
for (const [sid, pSet] of [
  ['T10_refinement', { yuu: fullRefined.characters.yuu.frames.map((f) => f.pose), kairyu: fullRefined.characters.kairyu.frames.map((f) => f.pose) }],
  ['T11_exported_glb', glbSamples],
]) {
  cumulativeAblations.push({
    stageId: sid,
    yuuFrame0: inspectPostureMetrics(pSet.yuu[0], pSet.yuu[0].rig, 'yuu'),
    kairyuFrame0: inspectPostureMetrics(pSet.kairyu[0], pSet.kairyu[0].rig, 'kairyu'),
    yuuTemporal: measurePoseSetStats(pSet.yuu, 60),
    kairyuTemporal: measurePoseSetStats(pSet.kairyu, 60),
    deltaFromPrevStage: {
      yuu: measureStageDiff(prevStagePoses.yuu, pSet.yuu),
      kairyu: measureStageDiff(prevStagePoses.kairyu, pSet.kairyu),
    },
  });
  prevStagePoses = pSet;
}

// Minus-One Ablations on Test A
const MINUS_ONE_CONFIGS = [
  { id: 'full_without_inertialization', cfg: { stage: 'T09', useInertialize: false, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: true, useTemporalIk: true, useConstraints: true }, note: 'Valid; guard has single strip so NLA boundary inertialization is inactive.' },
  { id: 'full_without_momentum_overlap', cfg: { stage: 'T09', useInertialize: true, useRoot: true, useAssist: true, useOverlap: false, useFootPlant: true, useTemporalIk: true, useConstraints: true }, note: 'Valid.' },
  { id: 'full_without_physical_assist', cfg: { stage: 'T09', useInertialize: true, useRoot: true, useAssist: false, useOverlap: false, useFootPlant: true, useTemporalIk: true, useConstraints: true }, note: 'Valid; removes WeightTransferAssist + MomentumOverlap.' },
  { id: 'full_without_footplant', cfg: { stage: 'T09', useInertialize: true, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: false, useTemporalIk: true, useConstraints: true }, note: 'Valid for isolation; exposes raw authored + assist knees and soles.' },
  { id: 'full_without_temporal_ik', cfg: { stage: 'T09', useInertialize: true, useRoot: true, useAssist: true, useOverlap: true, useFootPlant: true, useTemporalIk: false, useConstraints: true }, note: 'Disables prevPose history seeding & trust region.' },
  { id: 'full_without_refiner', cfg: null, note: 'Raw compiler output before refineCompiledScene.' },
];

const minusOneResults = [];
for (const m of MINUS_ONE_CONFIGS) {
  const pSet = m.cfg
    ? runTestACustom(m.cfg)
    : { yuu: fullCompiled.characters.yuu.frames.map((f) => f.pose), kairyu: fullCompiled.characters.kairyu.frames.map((f) => f.pose) };
  minusOneResults.push({
    variantId: m.id,
    note: m.note,
    yuuFrame0: inspectPostureMetrics(pSet.yuu[0], pSet.yuu[0].rig, 'yuu'),
    kairyuFrame0: inspectPostureMetrics(pSet.kairyu[0], pSet.kairyu[0].rig, 'kairyu'),
    yuuTemporal: measurePoseSetStats(pSet.yuu, 60),
    kairyuTemporal: measurePoseSetStats(pSet.kairyu, 60),
    deltaVsT10Refined: {
      yuu: measureStageDiff({ yuu: fullRefined.characters.yuu.frames.map((f) => f.pose) }.yuu, pSet.yuu),
      kairyu: measureStageDiff({ kairyu: fullRefined.characters.kairyu.frames.map((f) => f.pose) }.kairyu, pSet.kairyu),
    },
  });
}

// ============================================================================
// PART 2: SECTION 3 CONTROLLED TELEMETRY REGRESSION INVESTIGATION (24s SCENE)
// ============================================================================
const before24 = JSON.parse(fs.readFileSync('D:/AnimationEngineProject/out/project-ekza-phase33-audit/before-stage-diagnostics.json', 'utf8'));
const after24 = JSON.parse(fs.readFileSync('D:/AnimationEngineProject/out/project-ekza-phase33-audit/after-stage-diagnostics.json', 'utf8'));
const spec24 = JSON.parse(fs.readFileSync('D:/AnimationEngineProject/out/project-ekza-validation/yuu-vs-kairyu.scene.json', 'utf8'));

// Run recovered compiler trace + identical-input controlled check on frame 869 (worst foot_planting 65.46 deg!), frame 145 (NLA 77.2 deg / 4634 deg/s), frame 805 / 1199 (refiner 0.453m)!
const testARecoveredTrace = ekza.runRecoveredStageDifferentialTrace(testASpec, []);

// Measure identical-pose footPlant comparison at Thigh_R / Foot_R reach limit vs normal stance:
const legRig = ekza.createKairyuVoxelRig();
const pCtrlA = new ekza.PoseBuffer(legRig);
pCtrlA.setLocalPos(pCtrlA.indexOf('Hips'), [0, 0.56, 0.48]); // shifted 48cm forward from ankle anchor!
pCtrlA.evaluateFK(true);
const thighPos = pCtrlA.getWorldPos('Thigh_R');
const distToStaleAnchor = ekza.vec3Dist(thighPos, [-0.106, 0, 0]);
const fpCtrlOut = pCtrlA.clone();
const fpCtrlDiag = ekza.applyFootPlantingToPose(fpCtrlOut, 14.48, [{
  foot: 'R', startTime: 10.0, endTime: 16.0, blendIn: 0.1, blendOut: 0.1, lockPos: [-0.106, 0, 0],
}], { floorY: 0, maxPelvisDropM: 0.18 });
const fpCtrlDeltaDeg = (ekza.quatAngle(pCtrlA.getLocalQuat(pCtrlA.indexOf('Thigh_R')), fpCtrlOut.getLocalQuat(fpCtrlOut.indexOf('Thigh_R'))) * 180) / Math.PI;

// Measure identical-pose NLA T-pose boundary snap with blendInSec=0.12 on single strip:
const nlaRig = ekza.createYuuVoxelRig();
const nlaTimeline = new ekza.NLATimeline();
const genG = ekza.generateCombatPrimitive({ kind: 'guard', duration: 1.0, inState: ekza.createInitialCombatState('asakura-yuu') });
nlaTimeline.addStrip({ id: 's1', trackIndex: 0, clip: genG.clip, startTime: 2.0, duration: 1.0, blendInSec: 0.12, blendOutSec: 0 });
const nlaPre = new ekza.PoseBuffer(nlaRig);
nlaTimeline.evaluate(2.005, nlaPre); // weight ~ 0.005 -> should be guard, NOT 99% T-pose!
const nlaFull = new ekza.PoseBuffer(nlaRig);
nlaTimeline.evaluate(2.20, nlaFull);
const nlaBoundarySnapDeg = +(ekza.quatAngle(nlaPre.getLocalQuat(nlaRig.boneIndexByName.get('UpperArm_R')), nlaFull.getLocalQuat(nlaRig.boneIndexByName.get('UpperArm_R'))) * 180 / Math.PI).toFixed(2);

const outPayload = {
  generatedAtIso: new Date().toISOString(),
  testAAblationCumulative: cumulativeAblations,
  testAAblationMinusOne: minusOneResults,
  testARecoveredStageDifferential: testARecoveredTrace,
  section3RegressionAnalysis: {
    legacy24sStageTransitions: before24.differentialReport.stageTransitions,
    recovered24sStageTransitions: after24.differentialReport.stageTransitions,
    controlledIdenticalPoseChecks: {
      staleFootAnchor48cmExcursion: {
        legReachM: legRig.metadata.legReachM,
        hipToStaleAnchorM: +distToStaleAnchor.toFixed(4),
        rightLockWeightApplied: +fpCtrlDiag.rightLockWeight.toFixed(3),
        thighRotChangeDeg: +fpCtrlDeltaDeg.toFixed(2),
        explanation: 'Phase 33 removed mid-loop iv.endTime truncation and allowed mergeFootIntervals up to 0.50m; on legacy multi-action chains where hips traveled 0.59m on an unsplit anchor, footPlant reached up to 65.46 deg and 0.589m delta.',
      },
      nlaSingleStripBlendInSnap: {
        stripStartTime: 2.0,
        blendInSec: 0.12,
        sampledTime: 2.005,
        upperArmRDeltaFromFullPoseDeg: nlaBoundarySnapDeg,
        explanation: 'NLATimeline.evaluate() lines 119-122 blended (1 - totalW) with bind T-pose restLocal.q even on trackIndex=0 base strips, snapping every sequential strip boundary toward T-pose (4634.4 deg/s peak before inertialization).',
      },
    },
    legacy24sActionCount: spec24.actions.length,
  },
};

const outPath = path.join(OUT_DIR, isAfter ? 'phase34-ablation-and-telemetry-after.json' : 'phase34-ablation-and-telemetry-before.json');
fs.writeFileSync(outPath, JSON.stringify(outPayload, null, 2));
console.log('Saved ' + outPath);
console.log('\n=== TEST A CUMULATIVE STAGE SUMMARY (FRAME 0 YUU / KAIRYU) ===');
for (const c of cumulativeAblations) {
  console.log(
    c.stageId.padEnd(22),
    `Yuu knee(L/R)=${c.yuuFrame0.kneeDeg.L}/${c.yuuFrame0.kneeDeg.R}deg soleSink=${c.yuuFrame0.soles.L.undergroundSinkCm}/${c.yuuFrame0.soles.R.undergroundSinkCm}cm calfLVel=${c.yuuTemporal.calfLMaxVelDegPerSec}deg/s |`,
    `Kai knee(L/R)=${c.kairyuFrame0.kneeDeg.L}/${c.kairyuFrame0.kneeDeg.R}deg soleSink=${c.kairyuFrame0.soles.L.undergroundSinkCm}/${c.kairyuFrame0.soles.R.undergroundSinkCm}cm headClear=${c.kairyuFrame0.minBladeToHeadPlusHairBoxCm}cm`,
  );
}
console.log('\n=== CONTROLLED REGRESSION PROBES ===');
console.log('Stale 48cm anchor footPlant Thigh_R delta:', fpCtrlDeltaDeg.toFixed(2), 'deg | rightLockWeight:', fpCtrlDiag.rightLockWeight.toFixed(3));
console.log('NLA single-strip blendIn T-pose snap at +5ms:', nlaBoundarySnapDeg, 'deg');
