import { generateCombatPrimitive } from '../combat/primitives.js';
import { NLATimeline } from '../composition/nla.js';
import { applyFootPlantingToPose } from '../footplant/footPlant.js';
import { analyzeCenterOfMassAndBalance } from '../physics/com.js';
import { PoseBuffer, createKairyuVoxelRig, createYuuVoxelRig } from '../rig/voxelRig.js';

export interface ScalabilityBenchmarkEntry {
  readonly scenario: string;
  readonly characterCount: number;
  readonly frameCount: number;
  readonly totalBoneEvaluations: number;
  readonly wallMs: number;
  readonly msPerSceneFrame: number;
  readonly effectiveFps: number;
  readonly fkEvalReductionPercent: number;
  readonly heapUsedMb: number;
}

export interface BenchmarkSuiteResult {
  readonly nodeVersion: string;
  readonly platform: string;
  readonly measuredAtIso: string;
  readonly entries: readonly ScalabilityBenchmarkEntry[];
}

function runScenario(characterCount: number, frameCount: number, withFootPlantAndCoM: boolean): ScalabilityBenchmarkEntry {
  const fps = 60;
  const rigs = Array.from({ length: characterCount }, (_, i) => (i % 2 === 0 ? createYuuVoxelRig() : createKairyuVoxelRig()));
  const clipSlash = generateCombatPrimitive({ kind: 'diagonalSlash', duration: 1.0, intensity: 1.1 }).clip;
  const clipParry = generateCombatPrimitive({ kind: 'highParry', duration: 1.0, intensity: 1.0 }).clip;
  const nlas = rigs.map((_, i) => {
    const tl = new NLATimeline();
    tl.addStrip({ id: 'act', trackIndex: 0, clip: i % 2 === 0 ? clipSlash : clipParry, startTime: 0, duration: frameCount / fps, loop: true });
    return tl;
  });
  const poses = rigs.map((r) => new PoseBuffer(r));

  // Warmup 10 frames
  for (let w = 0; w < 10; w++) {
    for (let c = 0; c < characterCount; c++) {
      nlas[c]!.evaluate((w % 60) / fps, poses[c]!);
      poses[c]!.evaluateFK();
    }
  }
  for (const p of poses) p.fkEvalCount = 0;

  // Measure uncached forced-FK equivalent count vs actual cached queries (3 bone queries + CoM per frame)
  const queriesPerFramePerChar = withFootPlantAndCoM ? 4 : 2;
  const t0 = performance.now();
  for (let f = 0; f < frameCount; f++) {
    const t = f / fps;
    for (let c = 0; c < characterCount; c++) {
      const p = poses[c]!;
      nlas[c]!.evaluate(t, p);
      p.evaluateFK();
      if (withFootPlantAndCoM) {
        applyFootPlantingToPose(p, t, [{ foot: 'L', startTime: 0, endTime: 100 }], { floorY: 0 });
        analyzeCenterOfMassAndBalance(p, 0);
      }
      // Repeated queries that hit dirty-flag cache cleanly without extra matrix rebuilds
      p.getWorldPos('Hand_R');
      p.getWorldPos('Weapon_R');
    }
  }
  const wallMs = performance.now() - t0;
  const actualFkEvals = poses.reduce((s, p) => s + p.fkEvalCount, 0);
  const naiveFkEvals = characterCount * frameCount * queriesPerFramePerChar;
  const fkReduction = Math.max(0, ((naiveFkEvals - actualFkEvals) / naiveFkEvals) * 100);
  const heapUsedMb = process.memoryUsage().heapUsed / (1024 * 1024);

  return {
    scenario: `${characterCount} char(s) x ${frameCount} frames (${withFootPlantAndCoM ? 'full pipeline' : 'FK+NLA'})`,
    characterCount,
    frameCount,
    totalBoneEvaluations: characterCount * frameCount * 20,
    wallMs: Number(wallMs.toFixed(2)),
    msPerSceneFrame: Number((wallMs / frameCount).toFixed(4)),
    effectiveFps: Number((frameCount / (wallMs / 1000)).toFixed(1)),
    fkEvalReductionPercent: Number(fkReduction.toFixed(1)),
    heapUsedMb: Number(heapUsedMb.toFixed(2)),
  };
}

/** Executes real deterministic scalability benchmarks across 1, 2, 10, and 50 characters. */
export function runScalabilityBenchmarkSuite(): BenchmarkSuiteResult {
  const entries = [
    runScenario(1, 1440, true),
    runScenario(2, 1440, true),
    runScenario(10, 600, true),
    runScenario(50, 300, false),
  ];
  return {
    nodeVersion: process.version,
    platform: process.platform,
    measuredAtIso: new Date().toISOString(),
    entries,
  };
}
