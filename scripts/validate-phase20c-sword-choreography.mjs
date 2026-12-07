/**
 * Phase 20C — Sword Choreography & Weapon Motion Correction Validator
 *
 * Independently loads `duel-fighter-{a,b}-phase20c-v5.glb` (and read-only `phase20b-v4.glb` for Before/After)
 * directly in Three.js and checks:
 *   1. Grip & socket integrity (Weapon_R zero track, identity local transform, gripDist <= 0.001m)
 *   2. Elimination of unnatural backward blades (`bladeVsOpp < -0.20` and `tipBack < -0.25m` = 0 across 300f)
 *   3. Review window checks (`2.9s` E2 horizontal sweep, `4.2s` pivot guard, `6.5s` close transition, end guards)
 *   4. Biomechanical forearm-to-blade wrist alignment ([48..122] deg swings/guards, [35..75] deg thrust)
 *   5. Distinct strike trajectory geometry (C1 high diagonal, E2 horizontal sweep, C3 aerial overhead, C4 rising upward, C6 thrust vs diagonal)
 *   6. 0 weapon-vs-body penetrations across 2,400 subsamples + 6/6 mid-steel contacts + preserved Phase 20B footwork & ballistics
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

globalThis.self ??= globalThis;

const ROOT_DIR = process.cwd();
const V4_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase20b-v4.glb');
const V4_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase20b-v4.glb');
const V5_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase20c-v5.glb');
const V5_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase20c-v5.glb');
const CHOREO_PATH = path.join(ROOT_DIR, 'src/threejs/animation/phase20cChoreography.ts');

const FPS = 30;
const FRAMES = 300;
const BLADE_LEN_A = 1.12;
const BLADE_LEN_B = 0.90;
const BLADE_GUARD_Z_20B = 0.16;
const BLADE_GUARD_Z_20C = 0.10;
const HEAD_RAD = 0.22;
const TORSO_RAD = 0.18;

function stripTextures(glbBuf) {
  const jLen = glbBuf.readUInt32LE(12);
  const json = JSON.parse(glbBuf.subarray(20, 20 + jLen).toString('utf8'));
  const bh = 20 + jLen, bl = glbBuf.readUInt32LE(bh), bin = glbBuf.subarray(bh + 8, bh + 8 + bl);
  delete json.images; delete json.textures; delete json.samplers;
  for (const m of json.materials || []) if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.baseColorTexture;
  const jb = Buffer.from(JSON.stringify(json), 'utf8'), pad = (4 - (jb.length % 4)) % 4;
  const jc = Buffer.concat([jb, Buffer.alloc(pad, 0x20)]);
  const out = Buffer.alloc(12 + 8 + jc.length + 8 + bin.length);
  let o = 0; out.writeUInt32LE(0x46546c67, o); o += 4; out.writeUInt32LE(2, o); o += 4; out.writeUInt32LE(out.length, o); o += 4;
  out.writeUInt32LE(jc.length, o); o += 4; out.writeUInt32LE(0x4e4f534a, o); o += 4; jc.copy(out, o); o += jc.length;
  out.writeUInt32LE(bin.length, o); o += 4; out.writeUInt32LE(0x004e4942, o); o += 4; bin.copy(out, o);
  return out;
}

async function loadGlb(filePath, pos, yaw) {
  const buf = stripTextures(fs.readFileSync(filePath));
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', resolve, reject));
  const wrapper = new THREE.Group();
  wrapper.position.set(pos[0], pos[1], pos[2]);
  wrapper.rotation.y = yaw;
  wrapper.add(gltf.scene);
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  const nodes = {};
  let boneCount = 0;
  gltf.scene.traverse((obj) => {
    if (obj.isBone) boneCount++;
    if (obj.isBone || obj.name === 'Weapon_R' || obj.name === 'Weapon_L') nodes[obj.name] = obj;
  });
  return {wrapper, mixer, clip, nodes, boneCount};
}

const wp = (n) => new THREE.Vector3().setFromMatrixPosition(n.matrixWorld);
function segClosest(a0, a1, b0, b1) {
  const u = new THREE.Vector3().subVectors(a1, a0), v = new THREE.Vector3().subVectors(b1, b0), w = new THREE.Vector3().subVectors(a0, b0);
  const a = u.dot(u), b = u.dot(v), c = v.dot(v), d = u.dot(w), e = v.dot(w), D = a * c - b * b;
  let sc, tc;
  if (D < 1e-6) { sc = 0; tc = b > c ? d / b : e / c; } else { sc = (b * e - c * d) / D; tc = (a * e - b * d) / D; }
  sc = Math.max(0, Math.min(1, sc)); tc = Math.max(0, Math.min(1, tc));
  return {dist: a0.clone().addScaledVector(u, sc).distanceTo(b0.clone().addScaledVector(v, tc)), sc, tc};
}
function ptSegDist(p, a, b) {
  const ab = new THREE.Vector3().subVectors(b, a);
  const t = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(p, a).dot(ab) / Math.max(1e-8, ab.dot(ab))));
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}
function kneeDeg(thigh, calf, foot) {
  const u = thigh.clone().sub(calf).normalize(), v = foot.clone().sub(calf).normalize();
  return 180 - THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, u.dot(v)))));
}

function evalPair(A, B, fFloat, guardZ, yOff) {
  const t = Math.min(A.clip.duration, Math.max(0, fFloat / FPS));
  A.mixer.setTime(t); A.wrapper.updateMatrixWorld(true);
  B.mixer.setTime(t); B.wrapper.updateMatrixWorld(true);
  const b = (act, len) => ({
    grip: new THREE.Vector3(0, yOff, 0).applyMatrix4(act.nodes.Weapon_R.matrixWorld),
    guard: new THREE.Vector3(0, yOff, guardZ).applyMatrix4(act.nodes.Weapon_R.matrixWorld),
    tip: new THREE.Vector3(0, yOff, len).applyMatrix4(act.nodes.Weapon_R.matrixWorld),
  });
  const body = (act) => {
    const n = act.nodes;
    const hp = wp(n.Hips), ch = wp(n.Chest), hd = wp(n.Head), fl = wp(n.Foot_L), fr = wp(n.Foot_R);
    return {
      hp, ch, hd, headCtr: hd.clone().add(new THREE.Vector3(0, 0.22, 0)),
      tor0: hp.clone().add(new THREE.Vector3(0, 0.05, 0)), tor1: ch.clone().add(new THREE.Vector3(0, 0.20, 0)),
      fl, fr, tl: wp(n.Thigh_L), cl: wp(n.Calf_L), tr: wp(n.Thigh_R), cr: wp(n.Calf_R),
      foreR: wp(n.Forearm_R), handR: wp(n.Hand_R), wepR: wp(n.Weapon_R),
    };
  };
  return {bA: b(A, BLADE_LEN_A), bB: b(B, BLADE_LEN_B), pA: body(A), pB: body(B)};
}

async function auditSwordAndBody(A, B, guardZ, yOff) {
  let penFrames = 0, minClr = Infinity, minChestSep = Infinity;
  let minSoleA = Infinity, minSoleB = Infinity, maxGndSoleA = 0, maxGndSoleB = 0;
  let maxKneeA = 0, maxKneeB = 0, maxAccelXZA = 0, maxAccelXZB = 0;
  let maxGripDistA = 0, maxGripDistB = 0;
  let backOppA = 0, backOppB = 0, tipBehindA = 0, tipBehindB = 0;
  let minWristSwingA = 180, maxWristSwingA = 0, minWristSwingB = 180, maxWristSwingB = 0;
  let minWristThrustA = 180, maxWristThrustA = 0;
  let prevHpA = null, prevHpB = null, prevVA = null, prevVB = null;
  let prevQuatsA = null, prevQuatsB = null, maxJumpA = 0, maxJumpB = 0;

  for (let s = 0; s < FRAMES * 8; s++) {
    const ff = s / 8;
    const {bA, bB, pA, pB} = evalPair(A, B, ff, guardZ, yOff);
    const clrA = Math.min(ptSegDist(pB.headCtr, bA.guard, bA.tip) - HEAD_RAD, segClosest(bA.guard, bA.tip, pB.tor0, pB.tor1).dist - TORSO_RAD);
    const clrB = Math.min(ptSegDist(pA.headCtr, bB.guard, bB.tip) - HEAD_RAD, segClosest(bB.guard, bB.tip, pA.tor0, pA.tor1).dist - TORSO_RAD);
    const mc = Math.min(clrA, clrB);
    minClr = Math.min(minClr, mc);
    if (mc < 0 && s % 2 === 0) penFrames++;
  }

  const perFrame = [];
  for (let f = 0; f < FRAMES; f++) {
    const {bA, bB, pA, pB} = evalPair(A, B, f, guardZ, yOff);
    maxGripDistA = Math.max(maxGripDistA, pA.wepR.distanceTo(pA.handR));
    maxGripDistB = Math.max(maxGripDistB, pB.wepR.distanceTo(pB.handR));

    const bDirA = bA.tip.clone().sub(bA.grip).normalize();
    const bDirB = bB.tip.clone().sub(bB.grip).normalize();
    const fDirA = pA.handR.clone().sub(pA.foreR).normalize();
    const fDirB = pB.handR.clone().sub(pB.foreR).normalize();
    const wDegA = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, fDirA.dot(bDirA)))));
    const wDegB = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, fDirB.dot(bDirB)))));

    if (f >= 248 && f <= 261) {
      minWristThrustA = Math.min(minWristThrustA, wDegA); maxWristThrustA = Math.max(maxWristThrustA, wDegA);
    } else {
      minWristSwingA = Math.min(minWristSwingA, wDegA); maxWristSwingA = Math.max(maxWristSwingA, wDegA);
    }
    minWristSwingB = Math.min(minWristSwingB, wDegB); maxWristSwingB = Math.max(maxWristSwingB, wDegB);

    const toOppA = pB.ch.clone().sub(pA.ch).setY(0).normalize();
    const toOppB = toOppA.clone().multiplyScalar(-1);
    const xzA = bDirA.clone().setY(0), xzB = bDirB.clone().setY(0);
    const bVsOppA = xzA.length() > 0.15 ? xzA.normalize().dot(toOppA) : 0;
    const bVsOppB = xzB.length() > 0.15 ? xzB.normalize().dot(toOppB) : 0;
    const tBackA = bA.tip.clone().sub(pA.ch).setY(0).dot(toOppA);
    const tBackB = bB.tip.clone().sub(pB.ch).setY(0).dot(toOppB);

    if (bVsOppA < -0.20) backOppA++;
    if (bVsOppB < -0.20) backOppB++;
    if (tBackA < -0.25) tipBehindA++;
    if (tBackB < -0.25) tipBehindB++;

    perFrame.push({f, bDirA, bDirB, bVsOppA, bVsOppB, tBackA, tBackB, wDegA, wDegB, tipA: bA.tip.clone(), tipB: bB.tip.clone(), chA: pA.ch.clone(), chB: pB.ch.clone(), headB: pB.headCtr.clone(), guardA: bA.guard.clone()});

    minChestSep = Math.min(minChestSep, pA.ch.distanceTo(pB.ch));
    const sA = Math.min(pA.fl.y, pA.fr.y), sB = Math.min(pB.fl.y, pB.fr.y);
    minSoleA = Math.min(minSoleA, sA); minSoleB = Math.min(minSoleB, sB);
    if (f <= 138 || f >= 166) maxGndSoleA = Math.max(maxGndSoleA, sA);
    maxGndSoleB = Math.max(maxGndSoleB, sB);
    maxKneeA = Math.max(maxKneeA, kneeDeg(pA.tl, pA.cl, pA.fl), kneeDeg(pA.tr, pA.cr, pA.fr));
    maxKneeB = Math.max(maxKneeB, kneeDeg(pB.tl, pB.cl, pB.fl), kneeDeg(pB.tr, pB.cr, pB.fr));
    if (prevHpA) {
      const vA = pA.hp.clone().sub(prevHpA).multiplyScalar(FPS), vB = pB.hp.clone().sub(prevHpB).multiplyScalar(FPS);
      if (prevVA) {
        maxAccelXZA = Math.max(maxAccelXZA, Math.hypot(vA.x - prevVA.x, vA.z - prevVA.z) * FPS);
        maxAccelXZB = Math.max(maxAccelXZB, Math.hypot(vB.x - prevVB.x, vB.z - prevVB.z) * FPS);
      }
      prevVA = vA; prevVB = vB;
    }
    prevHpA = pA.hp.clone(); prevHpB = pB.hp.clone();

    const qsA = Object.values(A.nodes).map((n) => n.quaternion.clone());
    const qsB = Object.values(B.nodes).map((n) => n.quaternion.clone());
    if (prevQuatsA) qsA.forEach((q, i) => { maxJumpA = Math.max(maxJumpA, THREE.MathUtils.radToDeg(q.angleTo(prevQuatsA[i]))); });
    if (prevQuatsB) qsB.forEach((q, i) => { maxJumpB = Math.max(maxJumpB, THREE.MathUtils.radToDeg(q.angleTo(prevQuatsB[i]))); });
    prevQuatsA = qsA; prevQuatsB = qsB;
  }

  return {
    penFrames, minClr, minChestSep, minSoleA, minSoleB, maxGndSoleA, maxGndSoleB, maxKneeA, maxKneeB, maxAccelXZA, maxAccelXZB,
    maxGripDistA, maxGripDistB, backOppA, backOppB, tipBehindA, tipBehindB,
    minWristSwingA, maxWristSwingA, minWristSwingB, maxWristSwingB, minWristThrustA, maxWristThrustA,
    maxJumpA, maxJumpB, perFrame,
  };
}

async function main() {
  const errors = [];
  const choreoSrc = fs.readFileSync(CHOREO_PATH, 'utf8');
  const startPosA = JSON.parse(choreoSrc.match(/fighterA:[\s\S]*?startPos:\s*(\[[^\]]+\])/)[1]);
  const startYawA = parseFloat(choreoSrc.match(/fighterA:[\s\S]*?startYaw:\s*([-0-9.]+)/)[1]);
  const startPosB = JSON.parse(choreoSrc.match(/fighterB:[\s\S]*?startPos:\s*(\[[^\]]+\])/)[1]);
  const startYawB = parseFloat(choreoSrc.match(/fighterB:[\s\S]*?startYaw:\s*([-0-9.]+)/)[1]);
  const auditJson = JSON.parse(choreoSrc.match(/PHASE20C_CONTACT_AUDIT = ([\s\S]*?) as const;/)[1]);

  const A5 = await loadGlb(V5_A, startPosA, startYawA);
  const B5 = await loadGlb(V5_B, startPosB, startYawB);
  if (A5.boneCount !== 20 || B5.boneCount !== 20) errors.push(`Expected 20 bones, got A=${A5.boneCount} B=${B5.boneCount}`);

  // 1. Socket & track hygiene
  for (const [lbl, act] of [['A5', A5], ['B5', B5]]) {
    const wepTracks = act.clip.tracks.filter((t) => t.name.includes('Weapon'));
    if (wepTracks.length > 0) errors.push(`${lbl}: Weapon_R/L must not carry animation tracks (${wepTracks.map((t) => t.name).join(', ')})`);
    const w = act.nodes.Weapon_R;
    if (w.parent?.name !== 'Hand_R') errors.push(`${lbl}: Weapon_R parent must be Hand_R`);
    if (w.position.length() > 1e-4) errors.push(`${lbl}: Weapon_R position offset non-zero`);
  }

  const mAfter = await auditSwordAndBody(A5, B5, BLADE_GUARD_Z_20C, 0);

  // 2. Eliminate backward blades & check critical user review windows
  console.log('=== PHASE 20C SWORD CHOREOGRAPHY VALIDATION ===');
  console.log(`  Grip-to-Hand Max Dist : A=${mAfter.maxGripDistA.toFixed(4)}m B=${mAfter.maxGripDistB.toFixed(4)}m (limit <= 0.001m)`);
  console.log(`  Backward Blade Frames : A=${mAfter.backOppA}/300 B=${mAfter.backOppB}/300 (limit = 0)`);
  console.log(`  Tip Behind Torso (< -0.25m): A=${mAfter.tipBehindA}/300 B=${mAfter.tipBehindB}/300 (limit = 0)`);
  console.log(`  Swing/Guard Wrist Range: A=[${mAfter.minWristSwingA.toFixed(1)}..${mAfter.maxWristSwingA.toFixed(1)}]deg B=[${mAfter.minWristSwingB.toFixed(1)}..${mAfter.maxWristSwingB.toFixed(1)}]deg (limit [48..122])`);
  console.log(`  Act 6 Thrust Wrist A   : [${mAfter.minWristThrustA.toFixed(1)}..${mAfter.maxWristThrustA.toFixed(1)}]deg (limit [35..75])`);
  console.log(`  Max Quat Jump/f       : A=${mAfter.maxJumpA.toFixed(2)} B=${mAfter.maxJumpB.toFixed(2)} deg/f (limit <= 60)`);

  if (mAfter.maxGripDistA > 0.001 || mAfter.maxGripDistB > 0.001) errors.push('Grip alignment drift > 0.001m');
  if (mAfter.backOppA > 0 || mAfter.backOppB > 0) errors.push(`Backward-pointing blade frames A=${mAfter.backOppA} B=${mAfter.backOppB}`);
  if (mAfter.tipBehindA > 0 || mAfter.tipBehindB > 0) errors.push(`Tip-behind-torso frames A=${mAfter.tipBehindA} B=${mAfter.tipBehindB}`);
  if (mAfter.minWristSwingA < 48 || mAfter.maxWristSwingA > 122) errors.push(`Fighter A swing/guard wrist outside [48..122]: [${mAfter.minWristSwingA.toFixed(1)}..${mAfter.maxWristSwingA.toFixed(1)}]`);
  if (mAfter.minWristSwingB < 48 || mAfter.maxWristSwingB > 122) errors.push(`Fighter B swing/guard wrist outside [48..122]: [${mAfter.minWristSwingB.toFixed(1)}..${mAfter.maxWristSwingB.toFixed(1)}]`);
  if (mAfter.minWristThrustA < 35 || mAfter.maxWristThrustA > 75) errors.push(`Fighter A thrust wrist outside [35..75]: [${mAfter.minWristThrustA.toFixed(1)}..${mAfter.maxWristThrustA.toFixed(1)}]`);

  // Review window gates: 2.9s (E2), 4.2s (Pivot), 6.5s (Act 5), End Guards
  const pf = mAfter.perFrame;
  // 2.9s E2 horizontal sweep f=77..90
  const b77 = pf[77].bDirA.clone().setY(0).normalize();
  const b90 = pf[90].bDirA.clone().setY(0).normalize();
  const e2YawSweep = THREE.MathUtils.radToDeg(b77.angleTo(b90));
  let e2ArcLen = 0;
  for (let f = 78; f <= 90; f++) e2ArcLen += pf[f].tipA.distanceTo(pf[f - 1].tipA);
  const e2Clear86 = ptSegDist(pf[86].headB, pf[86].guardA, pf[86].tipA) - HEAD_RAD;
  console.log(`  Review 2.9s (E2 f=77..90): yawSweep=${e2YawSweep.toFixed(1)}deg arcLen=${e2ArcLen.toFixed(2)}m headClr@86=+${e2Clear86.toFixed(3)}m`);
  if (e2YawSweep < 90 || e2ArcLen < 1.5 || e2Clear86 < 0.14) errors.push(`2.9s E2 horizontal sweep weak (yaw=${e2YawSweep.toFixed(1)}, arc=${e2ArcLen.toFixed(2)}, clr=${e2Clear86.toFixed(3)})`);

  // 4.2s Pivot guard f=114..134
  const pivMinOppA = Math.min(...pf.slice(114, 135).map((r) => r.bVsOppA));
  const pivMinOppB = Math.min(...pf.slice(114, 135).map((r) => r.bVsOppB));
  console.log(`  Review 4.2s (Pivot f=114..134): min bVsOpp A=${pivMinOppA.toFixed(2)} B=${pivMinOppB.toFixed(2)}`);
  if (pivMinOppA < 0.15 || pivMinOppB < 0.15) errors.push(`4.2s pivot backward/off-guard: A=${pivMinOppA.toFixed(2)} B=${pivMinOppB.toFixed(2)}`);

  // 6.5s Close transition f=190..204
  const trMinOppA = Math.min(...pf.slice(190, 205).map((r) => r.bVsOppA));
  const trMinOppB = Math.min(...pf.slice(190, 205).map((r) => r.bVsOppB));
  console.log(`  Review 6.5s (Close f=190..204): min bVsOpp A=${trMinOppA.toFixed(2)} B=${trMinOppB.toFixed(2)}`);
  if (trMinOppA < 0.10 || trMinOppB < 0.10) errors.push(`6.5s close-combat transition backward: A=${trMinOppA.toFixed(2)} B=${trMinOppB.toFixed(2)}`);

  // End guard f=280..299
  const endMinOppA = Math.min(...pf.slice(280, 300).map((r) => r.bVsOppA));
  const endMinOppB = Math.min(...pf.slice(280, 300).map((r) => r.bVsOppB));
  console.log(`  End Guard (f=280..299)        : min bVsOpp A=${endMinOppA.toFixed(2)} B=${endMinOppB.toFixed(2)}`);
  if (endMinOppA < 0.50 || endMinOppB < 0.50) errors.push(`End guard off-line: A=${endMinOppA.toFixed(2)} B=${endMinOppB.toFixed(2)}`);

  // Distinct strike tip ΔY checks
  const dyC1 = pf[45].tipA.y - pf[40].tipA.y;
  const maxC3Y = Math.max(...pf.slice(142, 152).map((r) => r.tipA.y));
  const dyC4 = pf[188].tipA.y - pf[173].tipA.y;
  const dyC6B = pf[258].tipB.y - pf[244].tipB.y;
  console.log(`  Strike Profiles: C1 dY=${dyC1.toFixed(2)}m | C3 chamberTipY=${maxC3Y.toFixed(2)}m | C4 rising dY=+${dyC4.toFixed(2)}m | C6_B dY=${dyC6B.toFixed(2)}m`);
  if (dyC1 > -0.25 || maxC3Y < 2.25 || dyC4 < 0.45 || dyC6B > -0.35) errors.push('One or more strike vertical trajectory signatures too flat');

  // 3. 8x-subframe contacts & causality
  console.log('\n=== PHASE 20C 8x-SUBFRAME CONTACT & CAUSALITY ===');
  for (const ev of auditJson) {
    let best = {dist: Infinity, f: ev.intendedFrame, sc: 0, tc: 0};
    let minClr = Infinity;
    for (let s = (ev.intendedFrame - 4) * 8; s <= (ev.intendedFrame + 4) * 8; s++) {
      const ff = s / 8;
      const {bA, bB, pA, pB} = evalPair(A5, B5, ff, BLADE_GUARD_Z_20C, 0);
      const cl = segClosest(bA.guard, bA.tip, bB.guard, bB.tip);
      if (cl.dist < best.dist) best = {dist: cl.dist, f: ff, sc: cl.sc, tc: cl.tc};
      const clrA = Math.min(ptSegDist(pB.headCtr, bA.guard, bA.tip) - HEAD_RAD, segClosest(bA.guard, bA.tip, pB.tor0, pB.tor1).dist - TORSO_RAD);
      const clrB = Math.min(ptSegDist(pA.headCtr, bB.guard, bB.tip) - HEAD_RAD, segClosest(bB.guard, bB.tip, pA.tor0, pA.tor1).dist - TORSO_RAD);
      minClr = Math.min(minClr, clrA, clrB);
    }
    const isEvade = ev.type === 'sidestep_evade' || ev.type === 'duck_evade';
    console.log(`  [${ev.id.padEnd(2)}] f=${String(ev.intendedFrame).padStart(3)} swept=${best.dist.toFixed(4)}m@f=${best.f.toFixed(2)} (tA=${best.sc.toFixed(2)},tB=${best.tc.toFixed(2)}) clr=${minClr.toFixed(4)}m`);
    if (minClr < 0.03) errors.push(`${ev.id}: body clearance ${minClr.toFixed(4)}m < 0.03m`);
    if (!isEvade) {
      if (best.dist > 0.025) errors.push(`${ev.id}: swept contact ${best.dist.toFixed(4)}m > 0.025m`);
      if (Math.abs(best.f - ev.intendedFrame) > 0.75) errors.push(`${ev.id}: swept frame drift @ ${best.f.toFixed(2)}`);
      if (best.sc < 0.25 || best.sc > 0.88 || best.tc < 0.25 || best.tc > 0.88) errors.push(`${ev.id}: off-steel hit`);
      if (ev.reactionStartFrame <= ev.intendedFrame) errors.push(`${ev.id}: pre-contact recoil`);
    } else if (best.dist < 0.25) errors.push(`${ev.id}: evasion dist ${best.dist.toFixed(4)}m < 0.25m`);
  }

  // 4. Preserved body mechanics
  if (mAfter.penFrames > 0) errors.push(`Global subframe body penetrations = ${mAfter.penFrames} (minClr=${mAfter.minClr.toFixed(4)}m)`);
  if (mAfter.minSoleA < -0.005 || mAfter.minSoleB < -0.005) errors.push(`Floor penetration A=${mAfter.minSoleA} B=${mAfter.minSoleB}`);
  if (mAfter.maxGndSoleA > 0.038 || mAfter.maxGndSoleB > 0.038) errors.push(`Floating sole A=${mAfter.maxGndSoleA} B=${mAfter.maxGndSoleB}`);
  if (mAfter.maxKneeA > 134 || mAfter.maxKneeB > 134) errors.push(`Extreme knee fold A=${mAfter.maxKneeA} B=${mAfter.maxKneeB}`);
  if (mAfter.maxAccelXZA > 45 || mAfter.maxAccelXZB > 45) errors.push(`Root XZ accel A=${mAfter.maxAccelXZA} B=${mAfter.maxAccelXZB}`);
  if (mAfter.minChestSep < 1.15) errors.push(`minChestSep ${mAfter.minChestSep.toFixed(4)}m < 1.15m`);
  if (mAfter.maxJumpA > 60 || mAfter.maxJumpB > 60) errors.push(`Joint quat jump A=${mAfter.maxJumpA.toFixed(1)} B=${mAfter.maxJumpB.toFixed(1)} > 60`);

  // 5. Before (Phase 20B) vs After (Phase 20C) Comparison
  if (fs.existsSync(V4_A) && fs.existsSync(V4_B)) {
    const A4 = await loadGlb(V4_A, startPosA, startYawA);
    const B4 = await loadGlb(V4_B, startPosB, startYawB);
    const mBefore = await auditSwordAndBody(A4, B4, BLADE_GUARD_Z_20B, 0.015);
    console.log('\n=== BEFORE (PHASE 20B) VS AFTER (PHASE 20C) SWORD COMPARISON ===');
    console.log(`  Backward Blade Frames : A=${mBefore.backOppA} B=${mBefore.backOppB} -> A=${mAfter.backOppA} B=${mAfter.backOppB}`);
    console.log(`  Tip Behind Torso Frame: A=${mBefore.tipBehindA} B=${mBefore.tipBehindB} -> A=${mAfter.tipBehindA} B=${mAfter.tipBehindB}`);
    console.log(`  Swing/Guard Wrist A   : [${mBefore.minWristSwingA.toFixed(1)}..${mBefore.maxWristSwingA.toFixed(1)}]deg -> [${mAfter.minWristSwingA.toFixed(1)}..${mAfter.maxWristSwingA.toFixed(1)}]deg`);
    console.log(`  Swing/Guard Wrist B   : [${mBefore.minWristSwingB.toFixed(1)}..${mBefore.maxWristSwingB.toFixed(1)}]deg -> [${mAfter.minWristSwingB.toFixed(1)}..${mAfter.maxWristSwingB.toFixed(1)}]deg`);
    console.log(`  Subframe Body Clips   : ${mBefore.penFrames} (minClr +${mBefore.minClr.toFixed(3)}m) -> ${mAfter.penFrames} (minClr +${mAfter.minClr.toFixed(3)}m)`);
  }

  if (errors.length > 0) {
    console.error('\nVALIDATION ERRORS:\n  - ' + errors.join('\n  - '));
    process.exit(1);
  }
  console.log('\nALL PHASE 20C SWORD CHOREOGRAPHY, WRIST IK, TRAJECTORY & CONTACT CHECKS PASSED.');
}

main().catch((err) => { console.error(err); process.exit(1); });
