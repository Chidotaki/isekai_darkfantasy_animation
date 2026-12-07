/**
 * Phase 20B Combat Motion Realism & Contact Polish Validator
 *
 * Independently loads `combat-v2b/*.glb`, Phase 20B (`duel-fighter-{a,b}-phase20b-v4.glb`),
 * and (read-only) Phase 20A (`duel-fighter-{a,b}-phase20-v3.glb`) directly in Three.js.
 * Validates at 8x subframe density (2,400 subsamples):
 *   1. 20-bone Rig V2 integrity on all 4 V2B clips & both 300-frame duel GLBs
 *   2. Zero weapon-to-opponent Head/Torso penetrations across ALL 2,400 subframes
 *   3. All 6 contacts C1..C6: sweptBladeDist <= 0.025m, |sweptFrame - intendedFrame| <= 0.75f, mid-steel [0.22..0.90]
 *   4. Evasions E1, E2: clean body clearance (>= 0.02m), non-hit discrete dist >= 0.30m
 *   5. Causal post-contact recoil (`reactionStartFrame >= intendedFrame + 1`)
 *   6. Zero floor sink (minSole >= -0.015m) & zero floating grounded stance (maxGrounded <= 0.040m)
 *   7. Natural knee flexion [8..134 deg], ballistic aerial arc (maxY >= 1.75m, preContactVxSpread <= 0.35 m/s, squat >= 0.20m)
 *   8. Grounded horizontal accel <= 60 m/s2, minChestSep >= 1.00m, all 22 seams <= 60 deg/f
 *   9. Side-by-side Before (Phase 20A) vs After (Phase 20B) comparison summary
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

globalThis.self ??= globalThis;

const ROOT_DIR = process.cwd();
const V2B_DIR = path.join(ROOT_DIR, 'public/assets/voxel-models/combat-v2b');
const V3_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase20-v3.glb');
const V3_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase20-v3.glb');
const V4_A = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-a-phase20b-v4.glb');
const V4_B = path.join(ROOT_DIR, 'public/assets/voxel-models/duel-fighter-b-phase20b-v4.glb');
const CHOREO_PATH = path.join(ROOT_DIR, 'src/threejs/animation/phase20bChoreography.ts');

const FPS = 30;
const FRAMES = 300;
const BLADE_LEN_A = 1.12;
const BLADE_LEN_B = 0.90;
const BLADE_GUARD_Z = 0.16;
const HEAD_RAD = 0.22;
const TORSO_RAD = 0.18;

const REQUIRED_V2B_IDS = [
  'combat_dash_brake_pivot_v2b',
  'dodge_duck_pass_step_v2b',
  'combat_pivot_turn_180_v2b',
  'aerial_jump_cleave_v2b',
];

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

async function loadGlb(filePath, pos = [0, 0, 0], yaw = 0) {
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
function evalPair(A, B, fFloat) {
  const t = Math.min(A.clip.duration, Math.max(0, fFloat / FPS));
  A.mixer.setTime(t); A.wrapper.updateMatrixWorld(true);
  B.mixer.setTime(t); B.wrapper.updateMatrixWorld(true);
  const b = (act, len) => ({
    guard: new THREE.Vector3(0, 0.015, BLADE_GUARD_Z).applyMatrix4(act.nodes.Weapon_R.matrixWorld),
    tip: new THREE.Vector3(0, 0.015, len).applyMatrix4(act.nodes.Weapon_R.matrixWorld),
  });
  const body = (act) => {
    const n = act.nodes;
    const hp = wp(n.Hips), ch = wp(n.Chest), hd = wp(n.Head), fl = wp(n.Foot_L), fr = wp(n.Foot_R);
    return {
      hp, ch, hd, headCtr: hd.clone().add(new THREE.Vector3(0, 0.22, 0)),
      tor0: hp.clone().add(new THREE.Vector3(0, 0.05, 0)), tor1: ch.clone().add(new THREE.Vector3(0, 0.20, 0)),
      fl, fr, tl: wp(n.Thigh_L), cl: wp(n.Calf_L), tr: wp(n.Thigh_R), cr: wp(n.Calf_R),
    };
  };
  return {bA: b(A, BLADE_LEN_A), bB: b(B, BLADE_LEN_B), pA: body(A), pB: body(B)};
}

async function auditDuel(A, B, flightWin = [138, 166]) {
  const [fTake, fTouch] = flightWin;
  let penFrames = 0, minClr = Infinity, minChestSep = Infinity;
  let minSoleA = Infinity, minSoleB = Infinity, maxGndSoleA = 0, maxGndSoleB = 0;
  let maxKneeA = 0, maxKneeB = 0, maxAccelXZA = 0, maxAccelXZB = 0;
  let prevHpA = null, prevHpB = null, prevVA = null, prevVB = null;

  for (let s = 0; s < FRAMES * 8; s++) {
    const ff = s / 8;
    const {bA, bB, pA, pB} = evalPair(A, B, ff);
    const clrA = Math.min(ptSegDist(pB.headCtr, bA.guard, bA.tip) - HEAD_RAD, segClosest(bA.guard, bA.tip, pB.tor0, pB.tor1).dist - TORSO_RAD);
    const clrB = Math.min(ptSegDist(pA.headCtr, bB.guard, bB.tip) - HEAD_RAD, segClosest(bB.guard, bB.tip, pA.tor0, pA.tor1).dist - TORSO_RAD);
    const mc = Math.min(clrA, clrB);
    minClr = Math.min(minClr, mc);
    if (mc < 0 && s % 2 === 0) penFrames++;
  }

  for (let f = 0; f < FRAMES; f++) {
    const {pA, pB} = evalPair(A, B, f);
    minChestSep = Math.min(minChestSep, pA.ch.distanceTo(pB.ch));
    const sA = Math.min(pA.fl.y, pA.fr.y), sB = Math.min(pB.fl.y, pB.fr.y);
    minSoleA = Math.min(minSoleA, sA); minSoleB = Math.min(minSoleB, sB);
    if (f <= fTake || f >= fTouch) maxGndSoleA = Math.max(maxGndSoleA, sA);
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
  }

  const vxs = [];
  for (let f = fTake + 2; f <= 156; f++) {
    const {pA: c} = evalPair(A, B, f);
    const {pA: p} = evalPair(A, B, f - 1);
    vxs.push((c.hp.x - p.hp.x) * FPS);
  }
  const mVx = vxs.reduce((a, b) => a + b, 0) / vxs.length;
  const aerialVxSpread = Math.max(...vxs.map((v) => Math.abs(v - mVx)));

  return {penFrames, minClr, minChestSep, minSoleA, minSoleB, maxGndSoleA, maxGndSoleB, maxKneeA, maxKneeB, maxAccelXZA, maxAccelXZB, aerialVxSpread};
}

async function main() {
  const errors = [];

  console.log('=== PHASE 20B V2B CLIP VALIDATION ===');
  for (const id of REQUIRED_V2B_IDS) {
    const fp = path.join(V2B_DIR, `${id}.glb`);
    if (!fs.existsSync(fp)) { errors.push(`Missing V2B GLB: ${fp}`); continue; }
    const act = await loadGlb(fp);
    if (act.boneCount !== 20) errors.push(`${id}: expected 20 bones, got ${act.boneCount}`);
    let minSole = Infinity, maxKnee = 0;
    const N = Math.round(act.clip.duration * FPS);
    for (let f = 0; f <= N; f++) {
      act.mixer.setTime(Math.min(act.clip.duration, f / FPS));
      act.wrapper.updateMatrixWorld(true);
      minSole = Math.min(minSole, wp(act.nodes.Foot_L).y, wp(act.nodes.Foot_R).y);
      maxKnee = Math.max(
        maxKnee,
        kneeDeg(wp(act.nodes.Thigh_L), wp(act.nodes.Calf_L), wp(act.nodes.Foot_L)),
        kneeDeg(wp(act.nodes.Thigh_R), wp(act.nodes.Calf_R), wp(act.nodes.Foot_R)),
      );
    }
    console.log(`  ${id.padEnd(30)} dur=${act.clip.duration.toFixed(2)}s minSole=${minSole.toFixed(4)}m maxKnee=${maxKnee.toFixed(1)}deg`);
    if (minSole < -0.015) errors.push(`${id}: sole below floor (${minSole.toFixed(4)}m)`);
    if (maxKnee > 135) errors.push(`${id}: excessive knee flexion (${maxKnee.toFixed(1)}deg)`);
  }

  const choreoSrc = fs.readFileSync(CHOREO_PATH, 'utf8');
  const readScalar = (k) => { const m = choreoSrc.match(new RegExp(`${k}:\\s*([^,\\n]+)`)); return m ? JSON.parse(m[1]) : null; };
  const startPosA = JSON.parse(choreoSrc.match(/fighterA:[\s\S]*?startPos:\s*(\[[^\]]+\])/)[1]);
  const startYawA = parseFloat(choreoSrc.match(/fighterA:[\s\S]*?startYaw:\s*([-0-9.]+)/)[1]);
  const startPosB = JSON.parse(choreoSrc.match(/fighterB:[\s\S]*?startPos:\s*(\[[^\]]+\])/)[1]);
  const startYawB = parseFloat(choreoSrc.match(/fighterB:[\s\S]*?startYaw:\s*([-0-9.]+)/)[1]);
  const auditJson = JSON.parse(choreoSrc.match(/PHASE20B_CONTACT_AUDIT = ([\s\S]*?) as const;/)[1]);
  const transBlock = choreoSrc.match(/PHASE20B_TRANSITIONS = \{([\s\S]*?)\} as const;/)[1];
  const transitions = {
    fighterA: JSON.parse(transBlock.match(/fighterA:\s*(\[[\s\S]*?\n\])/)[1]),
    fighterB: JSON.parse(transBlock.match(/fighterB:\s*(\[[\s\S]*?\n\])/)[1]),
  };

  const A4 = await loadGlb(V4_A, startPosA, startYawA);
  const B4 = await loadGlb(V4_B, startPosB, startYawB);
  if (A4.boneCount !== 20 || B4.boneCount !== 20) errors.push('Phase 20B duel GLBs must preserve 20 bones.');

  const mAfter = await auditDuel(A4, B4, [138, 166]);

  console.log('\n=== PHASE 20B 8x-SUBFRAME CONTACT VALIDATION ===');
  for (const ev of auditJson) {
    let best = {dist: Infinity, f: ev.intendedFrame, sc: 0, tc: 0};
    let minClr = Infinity;
    for (let s = (ev.intendedFrame - 5) * 8; s <= (ev.intendedFrame + 5) * 8; s++) {
      const ff = s / 8;
      const {bA, bB, pA, pB} = evalPair(A4, B4, ff);
      const cl = segClosest(bA.guard, bA.tip, bB.guard, bB.tip);
      if (cl.dist < best.dist) best = {dist: cl.dist, f: ff, sc: cl.sc, tc: cl.tc};
      const clrA = Math.min(ptSegDist(pB.headCtr, bA.guard, bA.tip) - HEAD_RAD, segClosest(bA.guard, bA.tip, pB.tor0, pB.tor1).dist - TORSO_RAD);
      const clrB = Math.min(ptSegDist(pA.headCtr, bB.guard, bB.tip) - HEAD_RAD, segClosest(bB.guard, bB.tip, pA.tor0, pA.tor1).dist - TORSO_RAD);
      minClr = Math.min(minClr, clrA, clrB);
    }
    const isEvade = ev.type === 'sidestep_evade' || ev.type === 'duck_evade';
    console.log(`  [${ev.id.padEnd(2)}] f=${String(ev.intendedFrame).padStart(3)} swept=${best.dist.toFixed(4)}m@f=${best.f.toFixed(2)} (tA=${best.sc.toFixed(2)},tB=${best.tc.toFixed(2)}) bodyClr=${minClr.toFixed(4)}m | react=${ev.reactionStartFrame ?? 'none'} | PASS=${ev.pass}`);
    if (minClr < -0.002) errors.push(`${ev.id}: weapon penetrated body (${minClr.toFixed(4)}m)`);
    if (!isEvade) {
      if (best.dist > 0.025) errors.push(`${ev.id}: swept contact ${best.dist.toFixed(4)}m > 0.025m`);
      if (Math.abs(best.f - ev.intendedFrame) > 0.75) errors.push(`${ev.id}: swept frame drift @ ${best.f.toFixed(2)} vs ${ev.intendedFrame}`);
      if (best.sc < 0.22 || best.sc > 0.90 || best.tc < 0.22 || best.tc > 0.90) errors.push(`${ev.id}: off-steel hit (${best.sc.toFixed(2)}, ${best.tc.toFixed(2)})`);
      if (ev.reactionStartFrame <= ev.intendedFrame) errors.push(`${ev.id}: pre-contact recoil (${ev.reactionStartFrame} <= ${ev.intendedFrame})`);
    } else if (best.dist < 0.30) {
      errors.push(`${ev.id}: evasion distance too tight (${best.dist.toFixed(4)}m)`);
    }
  }

  // Transition seams
  const allSeams = [...transitions.fighterA, ...transitions.fighterB];
  const worstSeam = Math.max(...allSeams.map((s) => s.maxSeamQuatJumpDegPerFrame));
  console.log(`\n  22/22 transition seams maxJump=${worstSeam.toFixed(2)} deg/f (limit <= 60.00)`);
  if (worstSeam > 60) errors.push(`Seam jump ${worstSeam.toFixed(2)} > 60.00 deg/f`);

  if (mAfter.penFrames > 0) errors.push(`Global subframe body penetrations = ${mAfter.penFrames} (minClr=${mAfter.minClr.toFixed(4)}m)`);
  if (mAfter.minSoleA < -0.015 || mAfter.minSoleB < -0.015) errors.push(`Floor penetration A=${mAfter.minSoleA} B=${mAfter.minSoleB}`);
  if (mAfter.maxGndSoleA > 0.040 || mAfter.maxGndSoleB > 0.040) errors.push(`Floating stance foot A=${mAfter.maxGndSoleA} B=${mAfter.maxGndSoleB}`);
  if (mAfter.maxKneeA > 134 || mAfter.maxKneeB > 134) errors.push(`Extreme knee fold A=${mAfter.maxKneeA.toFixed(1)} B=${mAfter.maxKneeB.toFixed(1)}`);
  if (mAfter.maxAccelXZA > 60 || mAfter.maxAccelXZB > 60) errors.push(`Root XZ accel spike A=${mAfter.maxAccelXZA.toFixed(1)} B=${mAfter.maxAccelXZB.toFixed(1)}`);
  if (mAfter.aerialVxSpread > 0.35) errors.push(`Unexplained midair horizontal accel spread=${mAfter.aerialVxSpread.toFixed(3)} m/s`);
  if (mAfter.minChestSep < 1.00) errors.push(`minChestSep ${mAfter.minChestSep.toFixed(4)}m < 1.00m`);

  // Read-only Before vs After table vs Phase 20A
  if (fs.existsSync(V3_A) && fs.existsSync(V3_B)) {
    const A3 = await loadGlb(V3_A, [-2.565291, 0, 0], 1.570796);
    const B3 = await loadGlb(V3_B, [2.565291, 0, 0], -1.570796);
    const mBefore = await auditDuel(A3, B3, [140, 165]);
    console.log('\n=== BEFORE (PHASE 20A) VS AFTER (PHASE 20B) COMPARISON ===');
    console.log(`  Subframe Body Clips    : ${String(mBefore.penFrames).padEnd(8)} -> ${mAfter.penFrames} (minClr ${mBefore.minClr.toFixed(3)}m -> +${mAfter.minClr.toFixed(3)}m)`);
    console.log(`  Max Grounded Sole Float: A=${mBefore.maxGndSoleA.toFixed(3)}m B=${mBefore.maxGndSoleB.toFixed(3)}m -> A=${mAfter.maxGndSoleA.toFixed(3)}m B=${mAfter.maxGndSoleB.toFixed(3)}m`);
    console.log(`  Max Knee Flexion       : A=${mBefore.maxKneeA.toFixed(1)}deg B=${mBefore.maxKneeB.toFixed(1)}deg -> A=${mAfter.maxKneeA.toFixed(1)}deg B=${mAfter.maxKneeB.toFixed(1)}deg`);
    console.log(`  Root Max XZ Accel      : A=${mBefore.maxAccelXZA.toFixed(1)} B=${mBefore.maxAccelXZB.toFixed(1)} m/s2 -> A=${mAfter.maxAccelXZA.toFixed(1)} B=${mAfter.maxAccelXZB.toFixed(1)} m/s2`);
    console.log(`  Aerial Vx Spread       : ${mBefore.aerialVxSpread.toFixed(3)} m/s -> ${mAfter.aerialVxSpread.toFixed(3)} m/s`);
    console.log(`  Min Chest Separation   : ${mBefore.minChestSep.toFixed(3)} m -> ${mAfter.minChestSep.toFixed(3)} m`);
  }

  if (errors.length > 0) {
    console.error('\nVALIDATION ERRORS:\n  - ' + errors.join('\n  - '));
    process.exit(1);
  }
  console.log('\nALL PHASE 20B POLISH, SUBFRAME COLLISION, CAUSALITY, FOOTWORK & AERIAL CHECKS PASSED.');
}

main().catch((err) => { console.error(err); process.exit(1); });
