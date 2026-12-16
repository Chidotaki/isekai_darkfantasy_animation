import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

globalThis.self ??= globalThis;
const ekza = await import(pathToFileURL('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js').href);
const threeMod = await import(pathToFileURL('D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three/build/three.module.js').href);
const loaderMod = await import(pathToFileURL('D:/AnimationEngineProject/out/threejs-voxel-poc/node_modules/three/examples/jsm/loaders/GLTFLoader.js').href);
const THREE = threeMod;
const { GLTFLoader } = loaderMod;

const OUT_DIR = 'D:/AnimationEngineProject/out/project-ekza-phase34/forensics';
fs.mkdirSync(OUT_DIR, { recursive: true });
const MC_PX = ekza.MC_PX;

function fmtArr(arr, prec = 4) {
  return Array.from(arr).map((v) => Number(v.toFixed(prec)));
}

function getMatCols(mat) {
  // mat4 is column-major
  return {
    xAxis: fmtArr([mat[0], mat[1], mat[2]], 5),
    yAxis: fmtArr([mat[4], mat[5], mat[6]], 5),
    zAxis: fmtArr([mat[8], mat[9], mat[10]], 5),
    origin: fmtArr([mat[12], mat[13], mat[14]], 5),
  };
}

const ANATOMICAL_DESC = {
  Root: { axis: '[0,1,0] (yaw), XYZ world pos', fn: 'Character world placement & facing' },
  Hips: { axis: 'XYZ full rotation + translation', fn: 'Pelvis / Center-of-Mass carrier' },
  Spine: { axis: 'X pitch, Y yaw, Z roll', fn: 'Lower torso / lumbar torsion' },
  Chest: { axis: 'X pitch, Y yaw, Z roll', fn: 'Ribcage / shoulder carrier (12px torso skinned here)' },
  Neck: { axis: 'X pitch, Y yaw, Z roll', fn: 'Neck pivot inside Chest/Head overlap' },
  Head: { axis: 'X pitch, Y yaw, Z roll', fn: '8x8x8 head + 0.45px hair overlay' },
  UpperArm_R: { axis: 'Ball-socket (-155..155 deg)', fn: 'Right shoulder (pivot -6px, +2px, 0 in Chest)' },
  Forearm_R: { axis: 'Hinge [1,0,0] (-150..10 deg) + axial twist', fn: 'Right elbow (6.25px lower arm + fist skinned here)' },
  Hand_R: { axis: 'Wrist cone + twist (pivot 0, -5.2px, 0 in Forearm_R)', fn: 'Grasp origin (0 vertices skinned in legacy GLB!)' },
  Weapon_R: { axis: 'Fixed/socket (pivot 0,0,0 in Hand_R)', fn: 'Sword attachment child' },
  UpperArm_L: { axis: 'Ball-socket (-155..155 deg)', fn: 'Left shoulder' },
  Forearm_L: { axis: 'Hinge [1,0,0] (-150..10 deg) + axial twist', fn: 'Left elbow (6.25px lower arm + fist skinned here)' },
  Hand_L: { axis: 'Wrist cone + twist', fn: 'Left hand origin (0 vertices skinned in legacy GLB!)' },
  Weapon_L: { axis: 'Fixed/socket', fn: 'Off-hand weapon socket' },
  Thigh_R: { axis: 'Ball-socket (-120..120 deg)', fn: 'Right hip joint (pivot -2px, 0, 0 in Hips)' },
  Calf_R: { axis: 'Knee hinge [1,0,0] (-10..145 deg)', fn: 'Right knee (6.25px lower leg + boot skinned here)' },
  Foot_R: { axis: 'Ankle cone (pivot 0, -6px, 0 in Calf_R)', fn: 'Sole bottom plane center (0 vertices skinned in legacy GLB!)' },
  Thigh_L: { axis: 'Ball-socket (-120..120 deg)', fn: 'Left hip joint (pivot +2px, 0, 0 in Hips)' },
  Calf_L: { axis: 'Knee hinge [1,0,0] (-10..145 deg)', fn: 'Left knee (6.25px lower leg + boot skinned here)' },
  Foot_L: { axis: 'Ankle cone (pivot 0, -6px, 0 in Calf_L)', fn: 'Sole bottom plane center (0 vertices skinned in legacy GLB!)' },
};

async function auditCharacter(presetId, glbPath) {
  const rig = presetId === 'asakura-yuu' ? ekza.createYuuVoxelRig() : ekza.createKairyuVoxelRig();
  const restPose = new ekza.PoseBuffer(rig);
  restPose.evaluateFK(true);

  // Inspect actual GLB skinning & geometry bounds via GLTFLoader
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const gltf = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  gltf.scene.updateMatrixWorld(true);

  const skinnedVertsByBone = new Map(rig.bones.map((b) => [b.name, { count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], meshes: new Set() }]));
  const threeBones = new Map();
  let skeletonBindInverses = [];
  gltf.scene.traverse((obj) => {
    if (obj.isBone) threeBones.set(obj.name, obj);
    if (obj.isSkinnedMesh) {
      if (skeletonBindInverses.length === 0 && obj.skeleton?.boneInverses) {
        skeletonBindInverses = obj.skeleton.bones.map((b, bi) => ({
          name: b.name,
          inverse: fmtArr(obj.skeleton.boneInverses[bi].elements, 5),
        }));
      }
      const pos = obj.geometry.attributes.position;
      const si = obj.geometry.attributes.skinIndex;
      const sw = obj.geometry.attributes.skinWeight;
      const bones = obj.skeleton.bones;
      for (let vi = 0; vi < pos.count; vi++) {
        for (let k = 0; k < 4; k++) {
          const w = sw.array[vi * 4 + k];
          if (w > 0.01) {
            const bn = bones[si.array[vi * 4 + k]]?.name;
            const rec = skinnedVertsByBone.get(bn);
            if (rec) {
              rec.count++;
              rec.meshes.add(obj.name);
              const x = pos.array[vi * 3];
              const y = pos.array[vi * 3 + 1];
              const z = pos.array[vi * 3 + 2];
              rec.min[0] = Math.min(rec.min[0], x); rec.min[1] = Math.min(rec.min[1], y); rec.min[2] = Math.min(rec.min[2], z);
              rec.max[0] = Math.max(rec.max[0], x); rec.max[1] = Math.max(rec.max[1], y); rec.max[2] = Math.max(rec.max[2], z);
            }
          }
        }
      }
    }
  });

  // Check PixelSword local geometry bounds under Weapon_R
  const weapNode = threeBones.get('Weapon_R');
  let swordMeshBounds = null;
  if (weapNode) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    const children = [];
    weapNode.traverse((c) => {
      if (c.isMesh) {
        c.geometry.computeBoundingBox();
        const bb = c.geometry.boundingBox;
        const p = c.position;
        const bMin = [bb.min.x + p.x, bb.min.y + p.y, bb.min.z + p.z];
        const bMax = [bb.max.x + p.x, bb.max.y + p.y, bb.max.z + p.z];
        children.push({ name: c.name || 'part', pos: fmtArr([p.x, p.y, p.z], 4), min: fmtArr(bMin, 4), max: fmtArr(bMax, 4) });
        for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], bMin[a]); max[a] = Math.max(max[a], bMax[a]); }
      }
    });
    swordMeshBounds = { totalMinInWeaponR: fmtArr(min, 4), totalMaxInWeaponR: fmtArr(max, 4), parts: children };
  }

  const boneTable = rig.bones.map((b) => {
    const parentName = b.parentIndex >= 0 ? rig.bones[b.parentIndex].name : null;
    const bindMat = restPose.getWorldMatrix(b.index);
    const invBindMat = ekza.mat4Invert(bindMat);
    const sk = skinnedVertsByBone.get(b.name);
    const invRec = skeletonBindInverses.find((x) => x.name === b.name);
    return {
      index: b.index,
      name: b.name,
      parent: parentName,
      restTranslationM: fmtArr(b.restLocal.t, 5),
      restRotationQuat: fmtArr(b.restLocal.q, 5),
      bindWorldAxesAndPivot: getMatCols(bindMat),
      engineInvBindDiag: fmtArr([invBindMat[12], invBindMat[13], invBindMat[14]], 5),
      glbThreeInvBindDiag: invRec ? fmtArr([invRec.inverse[12], invRec.inverse[13], invRec.inverse[14]], 5) : null,
      anatomicalAxis: ANATOMICAL_DESC[b.name].axis,
      intendedFunction: ANATOMICAL_DESC[b.name].fn,
      jointLimitsDeg: {
        maxSwingDeg: +(b.limit.maxSwingRad * 180 / Math.PI).toFixed(1),
        minTwistDeg: +(b.limit.minTwistRad * 180 / Math.PI).toFixed(1),
        maxTwistDeg: +(b.limit.maxTwistRad * 180 / Math.PI).toFixed(1),
        hingeRangeDeg: b.limit.hingeAxis ? [+(b.limit.minHingeRad * 180 / Math.PI).toFixed(1), +(b.limit.maxHingeRad * 180 / Math.PI).toFixed(1)] : null,
      },
      skinnedVertexCount: sk.count,
      skinnedWorldBindBoundsM: sk.count > 0 ? { min: fmtArr(sk.min, 4), max: fmtArr(sk.max, 4) } : null,
      skinnedMeshes: Array.from(sk.meshes),
    };
  });

  // Coordinate Convention & Yaw Invariance Test (0, 90, 180, 270 deg)
  const testAnglesDeg = [0, 90, 180, 270];
  const asymPoseFn = (yawRad) => {
    const p = new ekza.PoseBuffer(rig);
    p.setLocalQuat(p.indexOf('Root'), ekza.quatFromAxisAngle([0, 1, 0], yawRad));
    p.setLocalQuat(p.indexOf('Hips'), ekza.quatFromEuler(0.08, -0.22, -0.04, 'ZYX'));
    p.setLocalQuat(p.indexOf('Spine'), ekza.quatFromEuler(0.12, 0.14, 0.03, 'ZYX'));
    p.setLocalQuat(p.indexOf('Chest'), ekza.quatFromEuler(0.09, 0.24, -0.05, 'ZYX'));
    p.setLocalQuat(p.indexOf('Head'), ekza.quatFromEuler(-0.14, -0.18, 0.04, 'ZYX'));
    p.setLocalQuat(p.indexOf('UpperArm_R'), ekza.quatFromEuler(-0.92, -0.28, -0.34, 'ZYX'));
    p.setLocalQuat(p.indexOf('Forearm_R'), ekza.quatFromEuler(-0.68, 0.12, 0.08, 'ZYX'));
    p.setLocalQuat(p.indexOf('Hand_R'), ekza.quatFromEuler(0.42, 0.15, -0.10, 'ZYX'));
    p.setLocalQuat(p.indexOf('Thigh_L'), ekza.quatFromEuler(-0.34, 0.08, 0.06, 'ZYX'));
    p.setLocalQuat(p.indexOf('Calf_L'), ekza.quatFromEuler(0.52, 0, 0, 'ZYX'));
    p.evaluateFK(true);
    return p;
  };

  // A. Pure FK yaw invariance (rotating Root back to 0 should match yaw=0 identically!)
  const refFk = asymPoseFn(0);
  const fkYawInvariance = {};
  const assistYawInvariance = {};
  for (const deg of testAnglesDeg) {
    const yawRad = (deg * Math.PI) / 180;
    const invRootQ = ekza.quatInvert(ekza.quatFromAxisAngle([0, 1, 0], yawRad));
    const pFk = asymPoseFn(yawRad);
    let maxFkErrM = 0;
    for (const b of rig.bones) {
      const wRef = refFk.getWorldPos(b.name);
      const wRot = ekza.quatRotateVec3(invRootQ, pFk.getWorldPos(b.name));
      maxFkErrM = Math.max(maxFkErrM, ekza.vec3Dist(wRef, wRot));
    }
    fkYawInvariance[`deg_${deg}`] = +maxFkErrM.toExponential(3);

    // B. NOW applyWeightTransferAssist (Tests whether physics/assist.ts breaks yaw invariance!)
    const pAssRef = asymPoseFn(0);
    // Inject asymmetric forward lean so applyWeightTransferAssist actually activates!
    pAssRef.setLocalQuat(pAssRef.indexOf('Chest'), ekza.quatFromEuler(0.55, 0.24, -0.05, 'ZYX'));
    pAssRef.evaluateFK(true);
    ekza.applyWeightTransferAssist(pAssRef, 0.65);
    pAssRef.evaluateFK(true);

    const pAssYaw = asymPoseFn(yawRad);
    pAssYaw.setLocalQuat(pAssYaw.indexOf('Chest'), ekza.quatFromEuler(0.55, 0.24, -0.05, 'ZYX'));
    pAssYaw.evaluateFK(true);
    ekza.applyWeightTransferAssist(pAssYaw, 0.65);
    pAssYaw.evaluateFK(true);

    let maxAssistJointErrM = 0;
    let hipsDeltaErrM = 0;
    for (const b of rig.bones) {
      const wRef = pAssRef.getWorldPos(b.name);
      const wRot = ekza.quatRotateVec3(invRootQ, pAssYaw.getWorldPos(b.name));
      const err = ekza.vec3Dist(wRef, wRot);
      maxAssistJointErrM = Math.max(maxAssistJointErrM, err);
      if (b.name === 'Hips') hipsDeltaErrM = err;
    }
    assistYawInvariance[`deg_${deg}`] = {
      maxWorldAlignedJointErrM: +maxAssistJointErrM.toFixed(5),
      hipsPosErrM: +hipsDeltaErrM.toFixed(5),
    };
  }

  // C. Mathematical parity check: engine ZYX Euler vs Three.js Euler('ZYX'), engine mat4Compose vs THREE.Matrix4.compose
  let maxEulerQuatDiff = 0;
  let maxMat4Diff = 0;
  const sampleEul = [-0.92, 0.44, -0.31];
  const engQ = ekza.quatFromEuler(sampleEul[0], sampleEul[1], sampleEul[2], 'ZYX');
  const thrQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(sampleEul[0], sampleEul[1], sampleEul[2], 'ZYX'));
  maxEulerQuatDiff = Math.max(
    Math.abs(engQ[0] - thrQ.x), Math.abs(engQ[1] - thrQ.y), Math.abs(engQ[2] - thrQ.z), Math.abs(engQ[3] - thrQ.w),
  );
  const engMat = ekza.mat4Compose({ t: [0.12, 0.65, -0.4], q: engQ, s: [1, 1, 1] });
  const thrMat = new THREE.Matrix4().compose(new THREE.Vector3(0.12, 0.65, -0.4), thrQ, new THREE.Vector3(1, 1, 1));
  for (let i = 0; i < 16; i++) maxMat4Diff = Math.max(maxMat4Diff, Math.abs(engMat[i] - thrMat.elements[i]));

  return {
    rigId: rig.metadata.id,
    scale: rig.metadata.scale,
    mcPxM: MC_PX,
    glbPath,
    boneCount: rig.bones.length,
    bones: boneTable,
    swordMeshBoundsInWeaponR: swordMeshBounds,
    coordinateParity: {
      eulerZyxVsThreeQuatMaxDiff: +maxEulerQuatDiff.toExponential(3),
      mat4ComposeVsThreeMatrix4MaxDiff: +maxMat4Diff.toExponential(3),
    },
    pureFkYawInvarianceMaxErrM: fkYawInvariance,
    weightTransferAssistYawInvariance: assistYawInvariance,
  };
}

const isAfter = process.argv.includes('--after');
const glbDir = isAfter
  ? 'D:/AnimationEngineProject/out/project-ekza-phase34/phase34-a5-two-char-guard'
  : 'D:/AnimationEngineProject/out/project-ekza-phase33-recovery/testA_natural_guard';

const report = {
  generatedAtIso: new Date().toISOString(),
  phaseBaseline: isAfter ? 'Phase 34 (post-fix)' : 'Phase 33 (pre-Phase 34 fixes)',
  yuu: await auditCharacter('asakura-yuu', `${glbDir}/yuu.glb`),
  kairyu: await auditCharacter('tachibana-kairyu', `${glbDir}/kairyu.glb`),
};

const outPath = path.join(OUT_DIR, isAfter ? 'phase34-rig-audit-after.json' : 'phase34-rig-audit-before.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log('Saved ' + outPath);
for (const cid of ['yuu', 'kairyu']) {
  const r = report[cid];
  console.log(`\n=== RIG AUDIT: ${cid.toUpperCase()} ===`);
  console.log('  Euler ZYX vs Three maxDiff:', r.coordinateParity.eulerZyxVsThreeQuatMaxDiff, '| Mat4 maxDiff:', r.coordinateParity.mat4ComposeVsThreeMatrix4MaxDiff);
  console.log('  Pure FK yaw invariance error (0/90/180/270):', JSON.stringify(r.pureFkYawInvarianceMaxErrM));
  console.log('  applyWeightTransferAssist yaw invariance (0/90/180/270):', JSON.stringify(r.weightTransferAssistYawInvariance));
  console.log('  Bones with ZERO skinned vertices:', r.bones.filter((b) => b.skinnedVertexCount === 0).map((b) => b.name).join(', '));
  console.log('  Sword mesh bounds in Weapon_R:', JSON.stringify(r.swordMeshBoundsInWeaponR.totalMinInWeaponR), 'to', JSON.stringify(r.swordMeshBoundsInWeaponR.totalMaxInWeaponR));
  const fa = r.bones.find((b) => b.name === 'Forearm_R');
  console.log('  Forearm_R skinned local/world bind Y range:', fa.skinnedWorldBindBoundsM.min[1], '..', fa.skinnedWorldBindBoundsM.max[1], '| Hand_R bind Y:', r.bones.find((b) => b.name === 'Hand_R').bindWorldAxesAndPivot.origin[1]);
}
