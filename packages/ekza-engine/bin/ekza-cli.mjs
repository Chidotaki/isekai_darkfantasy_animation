#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Use tsx/vitest? No — invoke compiled JS or Node --experimental-strip-types (Node 22.6+ supports TS strips, wait: check!).
// Actually, let's check if Node v22.20 runs this directly or via vitest/tsx/esbuild; we'll test right after writing.
const args = process.argv.slice(2);
const cmd = args[0] ?? 'help';
const fileArg = args[1];
const outDir = args[2] ?? 'out/ekza-cli-output';

async function main() {
  const distPath = path.resolve('D:/AnimationEngineProject/packages/ekza-engine/dist/index.js');
  const modPath = pathToFileURL(distPath).href;
  const eng = await import(modPath);

  if (cmd === 'benchmark') {
    const res = eng.runScalabilityBenchmarkSuite();
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (!fileArg || cmd === 'help') {
    console.log(
      JSON.stringify({
        usage: 'node bin/ekza-cli.mjs <validate|compile|analyze|refine|export|benchmark> <scene.json> [outDir]',
      }),
    );
    return;
  }

  const raw = JSON.parse(fs.readFileSync(path.resolve(fileArg), 'utf8'));
  const val = eng.validateSceneSpec(raw);
  if (cmd === 'validate') {
    console.log(JSON.stringify(val, null, 2));
    if (!val.ok) process.exit(1);
    return;
  }
  if (!val.ok) {
    console.error(JSON.stringify(val, null, 2));
    process.exit(1);
  }

  const compiled = eng.compileScene(val.spec);
  if (cmd === 'compile') {
    console.log(JSON.stringify({ ok: true, id: compiled.spec.id, fps: compiled.fps, frameCount: compiled.frameCount }, null, 2));
    return;
  }

  const report = eng.analyzeCompiledScene(compiled);
  if (cmd === 'analyze') {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const refined = eng.refineCompiledScene(compiled);
  if (cmd === 'refine') {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'quality-report.json'), JSON.stringify(refined.afterReport, null, 2));
    fs.writeFileSync(path.join(outDir, 'quality-report.html'), eng.generateQualityReportHtml(refined.afterReport));
    console.log(JSON.stringify({ diff: refined.diff, afterPassed: refined.afterReport.passed }, null, 2));
    return;
  }

  if (cmd === 'export') {
    fs.mkdirSync(outDir, { recursive: true });
    const roundTrips = {};
    for (const [id, tr] of Object.entries(refined.refinedScene.characters)) {
      const glbPath = path.join(outDir, `${id}.glb`);
      const ekzPath = path.join(outDir, `${id}.ekzanim.json`);
      roundTrips[id] = await eng.exportCompiledCharacterToGlb({
        outPath: glbPath,
        track: tr,
        times: refined.refinedScene.times,
      });
      eng.writeEkzanimProjectFile(ekzPath, tr, refined.refinedScene.times, refined.refinedScene.fps);
    }
    fs.writeFileSync(path.join(outDir, 'quality-report.json'), JSON.stringify(refined.afterReport, null, 2));
    fs.writeFileSync(path.join(outDir, 'quality-report.html'), eng.generateQualityReportHtml(refined.afterReport));
    console.log(JSON.stringify({ exported: true, diff: refined.diff, roundTrips }, null, 2));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
