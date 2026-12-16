import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSceneBuilder } from '../src/authoring/api.js';
import { compileScene } from '../src/authoring/compiler.js';
import { validateSceneSpec } from '../src/authoring/schema.js';
import { COMBAT_PRIMITIVE_KINDS, generateCombatPrimitive } from '../src/combat/primitives.js';
import { buildEkzanimProjectDocument } from '../src/interop/ekzanimBridge.js';
import { exportCompiledCharacterToGlb } from '../src/interop/glbExporter.js';
import { evaluateClipIntoPose } from '../src/composition/layers.js';
import { PoseBuffer, createYuuVoxelRig } from '../src/rig/voxelRig.js';

describe('Phase 27 — 20 Combat Primitives, AI Authoring API, Compiler & GLB/.ekzanim Interop', () => {
  it('All 20 combat primitives generate valid finite whole-body multi-bone motion', () => {
    const rig = createYuuVoxelRig();
    const pose = new PoseBuffer(rig);

    for (const kind of COMBAT_PRIMITIVE_KINDS) {
      const gen = generateCombatPrimitive({ kind, duration: 0.8, intensity: 1.0 });
      expect(gen.clip.tracks.length).toBeGreaterThanOrEqual(8);
      for (const frac of [0, 0.25, 0.5, 0.75, 1.0]) {
        evaluateClipIntoPose(gen.clip, frac * 0.8, pose);
        pose.evaluateFK(true);
        const hPos = pose.getWorldPos('Head');
        expect(hPos.every(Number.isFinite)).toBe(true);
      }
    }
  });

  it('Schema validator catches malformed specs and rejects invalid primitives cleanly', () => {
    const bad = { schemaVersion: 'wrong/v0', id: '', fps: 5, durationSec: -1, characters: [], actions: [], interactions: [] };
    const res = validateSceneSpec(bad);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('Fluent AI SceneBuilder compiles deterministically and exports round-trip valid GLB + .ekzanim.json', async () => {
    const spec = createSceneBuilder('test_duel_short')
      .config({ fps: 30 })
      .addCharacter('yuu', 'asakura-yuu', [0, 0, -0.75], 0)
      .addCharacter('kairyu', 'tachibana-kairyu', [0, 0, 0.75], Math.PI)
      .addAction('yuu', 'guard', 0.4)
      .addAction('yuu', 'diagonalSlash', 0.8)
      .addAction('yuu', 'recovery', 0.5)
      .addAction('kairyu', 'guard', 0.4)
      .addAction('kairyu', 'highParry', 0.8)
      .addAction('kairyu', 'recovery', 0.5)
      .addInteraction('clash', 'yuu', 'kairyu', 0.82, { leadInSec: 0.14, holdDurationSec: 0.14, releaseSec: 0.22 })
      .build();

    const compiledA = compileScene(spec);
    const compiledB = compileScene(spec);
    expect(compiledA.frameCount).toBe(compiledB.frameCount);

    // Determinism check: identical poses across repeated runs
    const yHandA = compiledA.characters['yuu']!.frames[25]!.pose.getWorldPos('Hand_R');
    const yHandB = compiledB.characters['yuu']!.frames[25]!.pose.getWorldPos('Hand_R');
    expect(yHandA[0]).toBeCloseTo(yHandB[0], 10);
    expect(yHandA[1]).toBeCloseTo(yHandB[1], 10);
    expect(yHandA[2]).toBeCloseTo(yHandB[2], 10);

    // GLB export & Three.js GLTFLoader round-trip verification
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ekza-glb-'));
    try {
      const yuuGlb = path.join(tmpDir, 'yuu.glb');
      const rt = await exportCompiledCharacterToGlb({
        outPath: yuuGlb,
        track: compiledA.characters['yuu']!,
        times: compiledA.times,
      });
      expect(rt.ok).toBe(true);
      expect(rt.boneCount).toBe(20);
      expect(rt.missingBones).toEqual([]);
      expect(rt.weaponAttachedToWeaponR).toBe(true);
      expect(rt.skinMatchesLocked).toBe(true);
      expect(rt.maxSampleRotErrorDeg).toBeLessThan(0.5);
      expect(rt.maxSamplePosErrorM).toBeLessThan(0.002);

      const ekz = buildEkzanimProjectDocument(compiledA.characters['yuu']!, compiledA.times, compiledA.fps);
      expect(ekz.schema).toBe('ekza-studio-project/v1');
      expect(ekz.layers).toHaveLength(2);
      expect(ekz.layers[0]!.curves.length).toBeGreaterThan(20);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
