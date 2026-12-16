import { describe, expect, it } from 'vitest';
import { buildCoMAndSupportOverlay, buildContactAndIkOverlay, buildMotionPathSegments } from '../src/diagnostics/overlays';

describe('Viewport Diagnostic Overlays (Phase 28)', () => {
  it('Generates WebGL line batches for motion paths, CoM/support, and contact normals', () => {
    const path = buildMotionPathSegments(
      [
        [0, 1, 0],
        [0.1, 1.1, 0.2],
        [0.3, 1.0, 0.5],
      ],
      10,
      60,
    );
    expect(path.vertexCount).toBe(4);
    expect(path.positions.length).toBe(12);

    const com = buildCoMAndSupportOverlay([0, 0.9, 0], [-0.1, 0, 0], [0.1, 0, 0], true);
    expect(com.vertexCount).toBe(8);

    const contact = buildContactAndIkOverlay([0, 1, 0], [0, 1, 0], [0.1, 1, 0], [0.12, 1, 0]);
    expect(contact.vertexCount).toBe(4);
  });
});
