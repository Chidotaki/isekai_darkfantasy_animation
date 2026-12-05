/**
 * Phase 16 Validation Script: Organic Reworked Tengen vs Gyutaro Timeline (V2)
 * Verifies:
 *   1. maxBladeContactDist <= 0.06m across all 7 metal clashes
 *   2. minSoleY >= -0.005m across all 300 frames
 *   3. minTorsoSeparation >= 1.10m across all 300 frames
 *   4. maxChainStretchRatio <= 1.05 & minChainBodyClearance >= 0.25m
 *   5. maxStaticHoldFootSlide <= 0.001m/f on [0..18], [134..144], [288..299]
 *   6. Active pelvisOffsetX & pelvisYaw variance confirming hip weight shift & twist
 *   7. Verified hit-stop freeze frames (root delta === 0 during hit-stop hold frames)
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import ts from 'typescript';
import * as THREE from 'three';

const require = createRequire(import.meta.url);
const ROOT_DIR = process.cwd();
const ANIM_DIR = path.resolve(ROOT_DIR, 'src/threejs/animation');

require.extensions['.ts'] = (module, filename) => {
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
    fileName: filename,
  });
  module._compile(compiled.outputText, filename);
};

const {
  evalFighterWorldKinematics,
  closestWeaponPairDistance,
  computeFlexibleChainLinks,
} = require(path.join(ANIM_DIR, 'tengenDuelKinematics.ts'));
const {DUEL_V2_FRAMES, DUEL_V2_EVENTS} = require(path.join(ANIM_DIR, 'tengenDuelV2Data.ts'));

let maxContactErr = 0;
let minSoleA = Infinity;
let minSoleB = Infinity;
let maxChainStretch = 0;
let minChainClearance = Infinity;
let minTorsoDist = Infinity;

const staticHoldRanges = [
  [0, 18],
  [134, 144],
  [288, 299],
];
let maxStaticSlideA = 0;
let maxStaticSlideB = 0;

let minPxA = Infinity;
let maxPxA = -Infinity;
let minPyawA = Infinity;
let maxPyawA = -Infinity;
let minPxB = Infinity;
let maxPxB = -Infinity;
let minPyawB = Infinity;
let maxPyawB = -Infinity;
let maxHitStopRootDelta = 0;
let hitStopHoldCount = 0;

let prevKA = null;
let prevKB = null;

for (let f = 0; f < DUEL_V2_FRAMES.length; f++) {
  const fr = DUEL_V2_FRAMES[f];
  const kA = evalFighterWorldKinematics(fr.fighterA, 'A');
  const kB = evalFighterWorldKinematics(fr.fighterB, 'B');

  minSoleA = Math.min(minSoleA, kA.soleMinY);
  minSoleB = Math.min(minSoleB, kB.soleMinY);
  assert.ok(kA.soleMinY >= -0.005, `Fighter A sole sank below floor at f=${f}: ${kA.soleMinY}`);
  assert.ok(kB.soleMinY >= -0.005, `Fighter B sole sank below floor at f=${f}: ${kB.soleMinY}`);

  const torsoDist = Math.hypot(kA.torsoCenter.x - kB.torsoCenter.x, kA.torsoCenter.z - kB.torsoCenter.z);
  minTorsoDist = Math.min(minTorsoDist, torsoDist);
  assert.ok(torsoDist >= 1.10, `Fighters clip too closely at f=${f}: torsoDist=${torsoDist.toFixed(3)}m`);

  const pAnchorR = prevKA ? prevKA.chainAnchorR : kA.chainAnchorR;
  const pAnchorL = prevKA ? prevKA.chainAnchorL : kA.chainAnchorL;
  const chain = computeFlexibleChainLinks(
    kA.chainAnchorR,
    kA.chainAnchorL,
    pAnchorR,
    pAnchorL,
    kA.torsoCenter,
    kA.headCenter,
  );
  maxChainStretch = Math.max(maxChainStretch, chain.stretchRatio);
  minChainClearance = Math.min(minChainClearance, chain.minBodyClearance);

  const pxA = fr.fighterA.pelvisOffsetX ?? 0;
  const pyawA = fr.fighterA.pelvisYaw ?? 0;
  const pxB = fr.fighterB.pelvisOffsetX ?? 0;
  const pyawB = fr.fighterB.pelvisYaw ?? 0;
  minPxA = Math.min(minPxA, pxA);
  maxPxA = Math.max(maxPxA, pxA);
  minPyawA = Math.min(minPyawA, pyawA);
  maxPyawA = Math.max(maxPyawA, pyawA);
  minPxB = Math.min(minPxB, pxB);
  maxPxB = Math.max(maxPxB, pxB);
  minPyawB = Math.min(minPyawB, pyawB);
  maxPyawB = Math.max(maxPyawB, pyawB);

  if (prevKA && prevKB) {
    const inStaticHold = staticHoldRanges.some(([s, e]) => f > s && f <= e);
    if (inStaticHold) {
      maxStaticSlideA = Math.max(maxStaticSlideA, kA.soleR.distanceTo(prevKA.soleR), kA.soleL.distanceTo(prevKA.soleL));
      maxStaticSlideB = Math.max(maxStaticSlideB, kB.soleR.distanceTo(prevKB.soleR), kB.soleL.distanceTo(prevKB.soleL));
    }
  }

  prevKA = kA;
  prevKB = kB;
}

console.log('=== PHASE 16 V2 DUEL VALIDATION ===');
for (const evt of DUEL_V2_EVENTS) {
  const fr = DUEL_V2_FRAMES[evt.contactFrame];
  const kA = evalFighterWorldKinematics(fr.fighterA, 'A');
  const kB = evalFighterWorldKinematics(fr.fighterB, 'B');
  if (evt.kind === 'parry' || evt.kind === 'clash' || evt.kind === 'final_clash') {
    const segA = evt.attacker === 'A'
      ? (evt.attackerHand === 'R' ? kA.weaponSegmentsR : kA.weaponSegmentsL)
      : (evt.defenderHand === 'R' ? kA.weaponSegmentsR : kA.weaponSegmentsL);
    const segB = evt.attacker === 'B'
      ? (evt.attackerHand === 'R' ? kB.weaponSegmentsR : kB.weaponSegmentsL)
      : (evt.defenderHand === 'R' ? kB.weaponSegmentsR : kB.weaponSegmentsL);
    const hit = closestWeaponPairDistance(segA, segB);
    maxContactErr = Math.max(maxContactErr, hit.dist);
    console.log(`  [${evt.id.padEnd(4)}] f=${String(evt.contactFrame).padStart(3)}..${String(evt.holdEndFrame).padStart(3)} ${evt.kind.padEnd(12)} bladeDist=${hit.dist.toFixed(4)}m`);
    assert.ok(hit.dist <= 0.06, `Event ${evt.id} blade gap too large: ${hit.dist}m`);
  } else {
    console.log(`  [${evt.id.padEnd(4)}] f=${String(evt.contactFrame).padStart(3)}..${String(evt.holdEndFrame).padStart(3)} ${evt.kind.padEnd(18)} clearance=${evt.measuredBladeDistM.toFixed(4)}m`);
  }

  // Verify true hit-stop root freeze inside `[contactFrame + 1 .. holdEndFrame]`
  if (evt.holdEndFrame > evt.contactFrame) {
    for (let hf = evt.contactFrame + 1; hf <= evt.holdEndFrame; hf++) {
      hitStopHoldCount++;
      const prevF = DUEL_V2_FRAMES[hf - 1];
      const curF = DUEL_V2_FRAMES[hf];
      const dA = Math.hypot(
        curF.fighterA.root[0] - prevF.fighterA.root[0],
        curF.fighterA.root[1] - prevF.fighterA.root[1],
        curF.fighterA.root[2] - prevF.fighterA.root[2],
      );
      const dB = Math.hypot(
        curF.fighterB.root[0] - prevF.fighterB.root[0],
        curF.fighterB.root[1] - prevF.fighterB.root[1],
        curF.fighterB.root[2] - prevF.fighterB.root[2],
      );
      maxHitStopRootDelta = Math.max(maxHitStopRootDelta, dA, dB);
      assert.ok(dA <= 0.0005 && dB <= 0.0005, `Hit-stop root moved at f=${hf}: dA=${dA}, dB=${dB}`);
    }
  }
}

const pxSpanA = maxPxA - minPxA;
const pyawSpanA = maxPyawA - minPyawA;
const pxSpanB = maxPxB - minPxB;
const pyawSpanB = maxPyawB - minPyawB;

assert.ok(maxStaticSlideA <= 0.001 && maxStaticSlideB <= 0.001, `Static foot slide exceeded 0.001m/f: A=${maxStaticSlideA}, B=${maxStaticSlideB}`);
assert.ok(pxSpanA > 0.08 && pxSpanB > 0.08, `Insufficient pelvisOffsetX weight shift: A=${pxSpanA}, B=${pxSpanB}`);
assert.ok(pyawSpanA > 0.30 && pyawSpanB > 0.30, `Insufficient pelvisYaw hip twist: A=${pyawSpanA}, B=${pyawSpanB}`);
assert.ok(maxChainStretch <= 1.05, `Chain overstretched: ${maxChainStretch}`);
assert.ok(minChainClearance >= 0.25, `Chain intersects torso/head: ${minChainClearance}`);
assert.ok(hitStopHoldCount >= 6, `Expected >= 6 hit-stop hold frames, got ${hitStopHoldCount}`);

console.log('Summary metrics:');
console.log(`  maxBladeContactDist   : ${maxContactErr.toFixed(4)} m (limit <= 0.0600 m)`);
console.log(`  minSoleY              : A=${minSoleA.toFixed(4)} m, B=${minSoleB.toFixed(4)} m`);
console.log(`  minTorsoSeparation    : ${minTorsoDist.toFixed(4)} m (limit >= 1.1000 m)`);
console.log(`  maxChainStretchRatio  : ${maxChainStretch.toFixed(4)} (limit <= 1.0500)`);
console.log(`  minChainBodyClearance : ${minChainClearance.toFixed(4)} m`);
console.log(`  maxStaticHoldFootSlide: A=${maxStaticSlideA.toFixed(4)} m/f, B=${maxStaticSlideB.toFixed(4)} m/f`);
console.log(`  pelvisOffsetX span    : A=${pxSpanA.toFixed(4)} m, B=${pxSpanB.toFixed(4)} m`);
console.log(`  pelvisYaw span        : A=${pyawSpanA.toFixed(4)} rad, B=${pyawSpanB.toFixed(4)} rad`);
console.log(`  hitStopHoldFrames     : ${hitStopHoldCount} frames (max root delta=${maxHitStopRootDelta.toFixed(6)} m)`);
console.log('ALL V2 DUEL VALIDATION CHECKS PASSED.');
