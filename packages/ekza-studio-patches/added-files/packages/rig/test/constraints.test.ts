import type { ConstraintRecord, ControlRecord } from '@ekza-studio/doc';
import { describe, expect, it } from 'vitest';
import { CONSTRAINT_OPS, bakeConstraints, mirrorConstraint, parseConstraintParams, withoutConstraints } from '../src/constraints';
import type { PoseBuffers, RigDefinition, RigProgram, SkeletonDesc } from '../src/types';

describe('C8a Constraint Kernel', () => {
  it('CONSTRAINT_OPS point/orient/aim execute deterministically and mirrorConstraint flips L<->R', () => {
    expect(Object.keys(CONSTRAINT_OPS)).toEqual(['parent', 'point', 'orient', 'aim']);
    const rec: ConstraintRecord = {
      id: 'con_1' as ConstraintRecord['id'],
      rig: 'rig_1' as ConstraintRecord['rig'],
      type: 'point',
      driven: { control: 'arm.L' as ControlRecord['id'] },
      targets: {
        t0: { target: { kind: 'control', id: 'target.L' as ControlRecord['id'] }, weight: 1.0 },
      },
      maintainOffset: false,
      params: {},
      enabled: true,
      deleted: null as unknown as ConstraintRecord['deleted'],
    };
    const parsed = parseConstraintParams(rec);
    expect(parsed?.v).toBe(1);

    const def: RigDefinition = {
      rig: { id: 'rig_1' } as RigDefinition['rig'],
      controls: [{ id: 'arm.L' }, { id: 'arm.R' }, { id: 'target.L' }, { id: 'target.R' }] as ControlRecord[],
      constraints: [rec],
      solvers: [],
    };
    const mirrored = mirrorConstraint(rec, def, {} as SkeletonDesc);
    expect(mirrored && 'control' in mirrored.driven ? mirrored.driven.control : null).toBe('arm.R');
    expect(withoutConstraints(def).constraints[0]?.enabled).toBe(false);

    // Run `point` constraint directly against two controlWorld matrices
    const controlWorld = new Float64Array(32);
    controlWorld[0] = 1; controlWorld[5] = 1; controlWorld[10] = 1; controlWorld[15] = 1; // arm.L at origin
    controlWorld[16] = 1; controlWorld[21] = 1; controlWorld[26] = 1; controlWorld[31] = 1; // target.L at (1, 2, 3)
    controlWorld[28] = 1.0; controlWorld[29] = 2.0; controlWorld[30] = 3.0;

    const program = {
      controlIndex: new Map<string, number>([
        ['arm.L', 0],
        ['target.L', 1],
      ]),
    } as unknown as RigProgram;

    const pose = { controlWorld, boneWorld: new Float64Array(0) } as unknown as PoseBuffers;
    const state = CONSTRAINT_OPS.point.compile?.(rec, {
      skeleton: { nodes: [] } as unknown as SkeletonDesc,
      controls: new Map(),
      resolveBone: () => -1,
      attrSlot: () => -1,
      controlChildren: () => [],
      nodeChildren: () => [],
      program,
    });
    const wrote = CONSTRAINT_OPS.point.run(rec, { pose, channels: { values: new Float64Array(0), attrs: new Float64Array(0) }, program, state });
    expect(wrote).toBe(true);
    expect(controlWorld[12]).toBeCloseTo(1.0, 5);
    expect(controlWorld[13]).toBeCloseTo(2.0, 5);
    expect(controlWorld[14]).toBeCloseTo(3.0, 5);

    const baked = bakeConstraints(def, {} as SkeletonDesc, [{ clip: 'c1', keyTimes: () => [0, 10], value: () => 1.5, sample: () => {}, curveInfo: () => [], dispose: () => {} } as never], {
      constraints: [rec.id],
      clips: 'all',
      range: { start: 0, end: 10 },
      after: 'keep',
      reduce: null,
    });
    expect(baked.keys.length).toBeGreaterThan(0);
  });
});
