/**
 * Phase 15: 3D Weapons & Deterministic Flexible Connecting Chain
 *
 * - `DuelCleaverSword`: Twin notched Nichirin-inspired broad blades for Fighter A, anchored strictly at wrist grip.
 * - `DuelCurvedSickle`: Curved crimson mantis sickles for Fighter B, matching `SICKLE_LOCAL` collision segments.
 * - `FighterAConnectingChain`: 16-link instanced metallic chain solved via `computeFlexibleChainLinks`,
 *   draping with slack, velocity whip lag, and torso/head capsule push-out.
 */
import {useLayoutEffect, useMemo, useRef} from 'react';
import {
  BoxGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import {computeFlexibleChainLinks} from '../animation/tengenDuelKinematics';

const UP_Z = new Vector3(0, 0, 1);

export type DuelCleaverSwordProps = {
  readonly side: 'R' | 'L';
};

/** Flat-shaded notched broad sword mounted at wrist grip [0, 0, 0]; blade extends +Z [0.12..1.12]. */
export const DuelCleaverSword: React.FC<DuelCleaverSwordProps> = ({side}) => {
  const edgeSign = side === 'R' ? 1 : -1;
  return (
    <group name={`duel-cleaver-${side}`}>
      {/* Pommel brass ring & exact chain anchor [-0.15z, +0.02y] */}
      <mesh position={[0, 0.02, -0.15]} castShadow>
        <boxGeometry args={[0.042, 0.042, 0.042]} />
        <meshStandardMaterial color="#d49a34" metalness={0.78} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.005, -0.05]} castShadow>
        <boxGeometry args={[0.044, 0.044, 0.20]} />
        <meshStandardMaterial color="#2a1622" roughness={0.82} />
      </mesh>
      {/* Brass handguard & collar */}
      <mesh position={[0, 0, 0.095]} castShadow>
        <boxGeometry args={[0.085, 0.14, 0.045]} />
        <meshStandardMaterial color="#e0a93e" metalness={0.82} roughness={0.26} />
      </mesh>

      {/* Main lower broad cleaver body [z = 0.12..0.82] */}
      <mesh position={[0, 0.015, 0.47]} castShadow>
        <boxGeometry args={[0.028, 0.145, 0.70]} />
        <meshStandardMaterial color="#1d2430" metalness={0.62} roughness={0.34} />
      </mesh>
      {/* Honed silver-steel lower cutting edge */}
      <mesh position={[0.006 * edgeSign, 0.085, 0.47]}>
        <boxGeometry args={[0.016, 0.032, 0.70]} />
        <meshStandardMaterial
          color="#dce6f2"
          metalness={0.86}
          roughness={0.18}
          emissive="#7289a8"
          emissiveIntensity={0.16}
        />
      </mesh>
      {/* Gold spine band accent */}
      <mesh position={[0, -0.052, 0.34]}>
        <boxGeometry args={[0.032, 0.022, 0.38]} />
        <meshStandardMaterial color="#d49a34" metalness={0.75} roughness={0.30} />
      </mesh>

      {/* Iconic notched upper spine [z = 0.82..1.00] + broad tip [z = 1.00..1.12] */}
      <mesh position={[0, -0.015, 0.90]} castShadow>
        <boxGeometry args={[0.028, 0.075, 0.16]} />
        <meshStandardMaterial color="#1d2430" metalness={0.62} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.022, 1.05]} castShadow>
        <boxGeometry args={[0.026, 0.125, 0.14]} />
        <meshStandardMaterial color="#2a3444" metalness={0.65} roughness={0.30} />
      </mesh>
      <mesh position={[0.004 * edgeSign, 0.082, 0.97]}>
        <boxGeometry args={[0.015, 0.026, 0.30]} />
        <meshStandardMaterial
          color="#e8f0fa"
          metalness={0.88}
          roughness={0.16}
          emissive="#9ab2d4"
          emissiveIntensity={0.18}
        />
      </mesh>
    </group>
  );
};

export type DuelCurvedSickleProps = {
  readonly side: 'R' | 'L';
};

/** Curved dark-crimson voxel mantis sickle matching SICKLE_LOCAL exact reach & collision segments. */
export const DuelCurvedSickle: React.FC<DuelCurvedSickleProps> = ({side}) => {
  const hookTilt = side === 'R' ? -0.08 : 0.08;
  return (
    <group name={`duel-sickle-${side}`} rotation={[0, hookTilt, 0]}>
      {/* Wrapped dark hilt */}
      <mesh position={[0, 0, 0.02]} castShadow>
        <boxGeometry args={[0.038, 0.038, 0.22]} />
        <meshStandardMaterial color="#181216" roughness={0.85} />
      </mesh>
      {/* Segment 1 shaft -> elbow bend [0,0.02,0.08] -> [0,0.10,0.44] */}
      <mesh position={[0, 0.06, 0.26]} rotation={[-0.22, 0, 0]} castShadow>
        <boxGeometry args={[0.026, 0.068, 0.38]} />
        <meshStandardMaterial color="#360d18" metalness={0.55} roughness={0.36} />
      </mesh>
      {/* Segment 2 curved crescent arc [0,0.10,0.44] -> [0,0.12,0.64] */}
      <mesh position={[0, 0.115, 0.54]} rotation={[-0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.024, 0.082, 0.22]} />
        <meshStandardMaterial color="#591224" metalness={0.58} roughness={0.32} />
      </mesh>
      {/* Outer crimson razor edge */}
      <mesh position={[0, 0.155, 0.54]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.014, 0.024, 0.23]} />
        <meshStandardMaterial
          color="#d92244"
          emissive="#a6122c"
          emissiveIntensity={0.48}
          metalness={0.70}
          roughness={0.22}
        />
      </mesh>
      {/* Hooked mantis tip [0,0.12,0.64] -> [0,0.02,0.82] */}
      <mesh position={[0, 0.065, 0.74]} rotation={[0.52, 0, 0]} castShadow>
        <boxGeometry args={[0.020, 0.056, 0.22]} />
        <meshStandardMaterial
          color="#b81936"
          emissive="#8a0d22"
          emissiveIntensity={0.42}
          metalness={0.68}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
};

export type FighterAConnectingChainProps = {
  readonly anchorR: readonly [number, number, number];
  readonly anchorL: readonly [number, number, number];
  readonly prevAnchorR: readonly [number, number, number];
  readonly prevAnchorL: readonly [number, number, number];
  readonly torsoCenter: readonly [number, number, number];
  readonly headCenter: readonly [number, number, number];
  readonly linkCount?: number;
};

/**
 * 16-link flexible metallic chain solved dynamically from Fighter A's exact pommel anchors,
 * alternating perpendicular link rolls so the chain clearly reads as articulated steel rings.
 */
export const FighterAConnectingChain: React.FC<FighterAConnectingChainProps> = ({
  anchorR,
  anchorL,
  prevAnchorR,
  prevAnchorL,
  torsoCenter,
  headCenter,
  linkCount = 16,
}) => {
  const meshRef = useRef<InstancedMesh | null>(null);

  const linkGeo = useMemo(() => new BoxGeometry(0.052, 0.036, 1.0), []);
  const linkMat = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#dbe6f5',
        metalness: 0.88,
        roughness: 0.22,
        emissive: '#586c8a',
        emissiveIntensity: 0.32,
      }),
    [],
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const sol = computeFlexibleChainLinks(
      new Vector3(...anchorR),
      new Vector3(...anchorL),
      new Vector3(...prevAnchorR),
      new Vector3(...prevAnchorL),
      new Vector3(...torsoCenter),
      new Vector3(...headCenter),
      linkCount,
      2.05,
    );

    const m4 = new Matrix4();
    const mid = new Vector3();
    const dir = new Vector3();
    const qBase = new Quaternion();
    const qTwist = new Quaternion();
    const scale = new Vector3();

    for (let i = 0; i < linkCount; i++) {
      const a = sol.points[i];
      const b = sol.points[i + 1];
      mid.addVectors(a, b).multiplyScalar(0.5);
      dir.subVectors(b, a);
      const len = Math.max(0.02, dir.length());
      dir.multiplyScalar(1 / len);

      qBase.setFromUnitVectors(UP_Z, dir);
      qTwist.setFromAxisAngle(dir, (i % 2) * (Math.PI / 2));
      qBase.premultiply(qTwist);

      // Slight overlap across alternating link rings so links visually interlock cleanly
      scale.set(1, 1, len * 1.18);
      m4.compose(mid, qBase, scale);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [anchorR, anchorL, prevAnchorR, prevAnchorL, torsoCenter, headCenter, linkCount]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[linkGeo, linkMat, linkCount]}
      castShadow
      frustumCulled={false}
    />
  );
};
