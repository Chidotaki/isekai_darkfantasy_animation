// Focused rig validation, not a renderer substitute. Uses the installed TypeScript compiler.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const {Vector3, Quaternion} = require('three');
const directory = path.resolve(__dirname, '../src/threejs/animation');
require.extensions['.ts'] = (module, filename) => {
  assert.ok(filename.startsWith(directory + path.sep), 'Only local animation sources may be loaded');
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}, fileName: filename,
  });
  module._compile(compiled.outputText, filename);
};
const {classmatePerformance, yuuPerformance, contactPlan} = require('../src/threejs/animation/busPerformance.ts');
const {q, dimensions} = require('../src/threejs/animation/pose.ts');
const capture = performance => JSON.stringify(performance);
let maxContactError = 0, minimumSole = Infinity, largestRootStep = 0;
for (const sample of [classmatePerformance, yuuPerformance]) {
  let previous;
  const expected = [];
  for (let frame = 0; frame < 900; frame++) {
    const performance = sample(frame / 30);
    const {pose, feet} = performance;
    expected.push(capture(performance));
    assert.ok(pose.rotations.neck.angleTo(new Quaternion()) < 1e-8, 'Neck must remain quiet');
    assert.ok(pose.rotations.head.angleTo(new Quaternion()) < .55, `Excessive independent head swivel at ${frame}`);
    if (previous) largestRootStep = Math.max(largestRootStep, new Vector3(...pose.root).distanceTo(new Vector3(...previous.pose.root)));
    if (previous) for (const joint of ['head','neck','torso']) {
      const delta = previous.pose.rotations[joint].angleTo(pose.rotations[joint]);
      assert.ok(delta < .12, `Abrupt ${joint} transition at frame ${frame}: ${delta}`);
    }
    for (const rotation of Object.values(pose.rotations)) assert.ok(Math.abs(rotation.length()-1)<1e-8, 'Non-unit joint quaternion');
    for (const [i,side] of ['L','R'].entries()) {
      const hipQ = q([0,pose.yaw,0]).multiply(pose.rotations.hips);
      const hip = new Vector3(i?.105:-.105,-.012,0).applyQuaternion(hipQ)
        .add(new Vector3(...pose.root)).add(new Vector3(0,pose.height,0));
      const upper = hipQ.clone().multiply(pose.rotations[`thigh${side}`]);
      const lower = upper.clone().multiply(pose.rotations[`shin${side}`]);
      const ankle = hip.clone().add(new Vector3(0,-dimensions.thigh,0).applyQuaternion(upper))
        .add(new Vector3(0,-dimensions.shin,0).applyQuaternion(lower));
      const error = ankle.distanceTo(new Vector3(...feet[i].position));
      maxContactError = Math.max(maxContactError,error);
      assert.ok(error < .0001, `Unreachable/incorrect ankle at frame ${frame}, ${side}: ${error}`);
      const footQ = lower.clone().multiply(pose.rotations[`foot${side}`]);
      for (const x of [-.0815,.0815]) for (const z of [-.0865,.1585]) {
        const corner = new Vector3(x,-.09,z).applyQuaternion(footQ).add(ankle);
        minimumSole = Math.min(minimumSole,corner.y);
        assert.ok(corner.y >= .0119, `Sole below floor at frame ${frame}, ${side}: ${corner.y}`);
        // Floor clearance between the actual seat pedestals; toes may cross the trim stripe while turning.
        if (sample === classmatePerformance) assert.ok(corner.x>.26 && corner.x<.85, `Foot outside clear floor at ${frame}: ${corner.x}`);
      }
      if (previous && feet[i].planted && previous.feet[i].planted) {
        assert.deepEqual(feet[i].position,previous.feet[i].position, `Sliding contact at ${frame}`);
        assert.equal(feet[i].yaw,previous.feet[i].yaw, `Rotating planted sole at ${frame}`);
      }
    }
    previous = performance;
  }
  // Deliberately reverse and scramble frame order; no previous frame may affect the pose.
  for (const frame of [899,0,690,390,570,269,270,271,42,480,1,810]) assert.equal(capture(sample(frame/30)),expected[frame]);
}
assert.ok(largestRootStep < .06, `Root discontinuity: ${largestRootStep}`);
for (const step of contactPlan.steps) assert.ok(step.land>step.lift);
console.log(`Passed 900-frame FK/contact, sole-floor, aisle, quaternion and arbitrary-seek checks. Max ankle error ${maxContactError.toExponential(2)} m; minimum sole ${minimumSole.toFixed(4)} m; max root/frame ${largestRootStep.toFixed(4)} m.`);
