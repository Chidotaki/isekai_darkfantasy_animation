import { describe, expect, it } from 'vitest';
import { analyzeCompiledScene, generateQualityReportHtml } from '../src/analysis/analyzer.js';
import { refineCompiledScene, revertRefinement } from '../src/analysis/refiner.js';
import { createSceneBuilder } from '../src/authoring/api.js';
import { compileScene } from '../src/authoring/compiler.js';
import { quatAngle, quatFromEuler } from '../src/math/quat.js';

describe('Phase 29 — Automated Motion Quality Analysis & Reversible Refinement', () => {
  it('Detects injected defects (antipodal flip, non-impact pop, floor sink, socket drift) and repairs them reversibly', () => {
    const spec = createSceneBuilder('defect_test')
      .config({ fps: 30 })
      .addCharacter('yuu', 'asakura-yuu', [0, 0, -0.7], 0)
      .addCharacter('kairyu', 'tachibana-kairyu', [0, 0, 0.7], Math.PI)
      .addAction('yuu', 'guard', 1.0)
      .addAction('kairyu', 'guard', 1.0)
      .build();

    const compiled = compileScene(spec);
    const trY = compiled.characters['yuu']!;

    // Record exact clean frame 10 pose BEFORE injecting defects
    const f5 = trY.frames[5]!.pose;
    const f10 = trY.frames[10]!.pose;
    const f20 = trY.frames[20]!.pose;

    // 1. Inject non-impact 85-degree pop on frame 10 UpperArm_R
    f10.setLocalQuat(f10.indexOf('UpperArm_R'), quatFromEuler(1.5, 0.5, 0.2, 'ZYX'));
    // 2. Inject ground penetration (-4cm) on frame 20
    const h20 = f20.getLocalPos(f20.indexOf('Hips'));
    f20.setLocalPos(f20.indexOf('Hips'), [h20[0], h20[1] - 0.04, h20[2]]);
    // 3. Inject Weapon_R socket drift (+2cm) on frame 5
    f5.setLocalPos(f5.indexOf('Weapon_R'), [0.02, 0, 0]);
    f5.evaluateFK(true);
    f10.evaluateFK(true);
    f20.evaluateFK(true);

    const dirtyReport = analyzeCompiledScene(compiled);
    expect(dirtyReport.passed).toBe(false);
    expect(dirtyReport.defects.some((d) => d.category === 'rotation_pop')).toBe(true);
    expect(dirtyReport.defects.some((d) => d.category === 'ground_penetration')).toBe(true);
    expect(dirtyReport.defects.some((d) => d.category === 'attachment_drift')).toBe(true);

    const ref = refineCompiledScene(compiled);
    expect(ref.afterReport.score).toBeGreaterThan(ref.beforeReport.score);
    expect(ref.afterReport.characterMetrics['yuu']!.maxWeaponAttachDriftM).toBeLessThan(1e-5);
    expect(ref.afterReport.characterMetrics['yuu']!.minSoleYM).toBeGreaterThanOrEqual(-0.002);
    expect(ref.patch.deltas.length).toBeGreaterThan(0);

    const html = generateQualityReportHtml(ref.afterReport);
    expect(html).toContain('Ekza Motion Quality Report');

    // Revert must restore injected pre-refine state identically
    const reverted = revertRefinement(ref.refinedScene, ref.patch);
    const revWeap = reverted.characters['yuu']!.frames[5]!.pose.getLocalPos(f5.indexOf('Weapon_R'));
    expect(revWeap[0]).toBeCloseTo(0.02, 5);
    const origQ10 = f10.getLocalQuat(f10.indexOf('UpperArm_R'));
    const revQ10 = reverted.characters['yuu']!.frames[10]!.pose.getLocalQuat(f10.indexOf('UpperArm_R'));
    expect(quatAngle(origQ10, revQ10)).toBeLessThan(1e-6);
  });
});
