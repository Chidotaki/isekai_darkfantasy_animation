import {useLayoutEffect, useMemo, useRef} from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';

export type MeteorImpactEvent = {
  readonly id: string;
  readonly pos: readonly [number, number, number];
  readonly impactFrame: number;
  readonly radius: number;
  readonly isColossal?: boolean;
};

type BarrageMeteorSpec = {
  readonly id: string;
  readonly seed: number;
  readonly radius: number;
  readonly detail: 1 | 2;
  readonly startPos: readonly [number, number, number];
  readonly endPos: readonly [number, number, number];
  readonly startFrame: number;
  readonly impactFrame: number;
  readonly spinVel: readonly [number, number, number];
};

const BARRAGE_METEORS: readonly BarrageMeteorSpec[] = [
  // 4 Prominent Hero Barrage Meteors (Shot 5: f=114..145)
  {
    id: 'barrage-hero-1',
    seed: 101,
    radius: 1.65,
    detail: 2,
    startPos: [-5.2, 22.8, 9.6],
    endPos: [-1.8, 0.25, 8.8],
    startFrame: 113,
    impactFrame: 126,
    spinVel: [1.4, 2.1, -1.1],
  },
  {
    id: 'barrage-hero-2',
    seed: 202,
    radius: 1.38,
    detail: 2,
    startPos: [5.8, 23.2, 8.2],
    endPos: [2.3, 0.25, 8.6],
    startFrame: 116,
    impactFrame: 129,
    spinVel: [-1.7, 1.5, 1.8],
  },
  {
    id: 'barrage-hero-3',
    seed: 303,
    radius: 1.75,
    detail: 2,
    startPos: [2.6, 23.8, 11.4],
    endPos: [0.3, 0.25, 9.2],
    startFrame: 121,
    impactFrame: 135,
    spinVel: [1.9, -1.2, 1.4],
  },
  {
    id: 'barrage-hero-4',
    seed: 404,
    radius: 1.24,
    detail: 2,
    startPos: [-6.8, 22.2, 12.4],
    endPos: [-3.4, 0.25, 10.6],
    startFrame: 127,
    impactFrame: 141,
    spinVel: [-1.3, -2.0, 1.5],
  },
  // 10 Secondary & Distant LOD Barrage Meteors (Shot 5)
  {
    id: 'barrage-lod-01',
    seed: 501,
    radius: 0.78,
    detail: 1,
    startPos: [-9.2, 21.8, 13.8],
    endPos: [-6.4, 0.2, 12.2],
    startFrame: 113,
    impactFrame: 125,
    spinVel: [2.4, 1.2, -1.6],
  },
  {
    id: 'barrage-lod-02',
    seed: 502,
    radius: 0.65,
    detail: 1,
    startPos: [9.4, 22.4, 13.2],
    endPos: [6.8, 0.2, 11.8],
    startFrame: 114,
    impactFrame: 127,
    spinVel: [-2.1, 1.8, 1.3],
  },
  {
    id: 'barrage-lod-03',
    seed: 503,
    radius: 0.85,
    detail: 1,
    startPos: [-2.8, 22.9, 14.5],
    endPos: [-1.2, 0.2, 13.0],
    startFrame: 115,
    impactFrame: 128,
    spinVel: [1.6, -2.3, 0.9],
  },
  {
    id: 'barrage-lod-04',
    seed: 504,
    radius: 0.54,
    detail: 1,
    startPos: [3.9, 22.0, 15.2],
    endPos: [4.2, 0.2, 14.2],
    startFrame: 118,
    impactFrame: 131,
    spinVel: [-1.8, 2.5, -1.2],
  },
  {
    id: 'barrage-lod-05',
    seed: 505,
    radius: 0.72,
    detail: 1,
    startPos: [-7.5, 22.6, 8.6],
    endPos: [-5.1, 0.2, 7.6],
    startFrame: 119,
    impactFrame: 133,
    spinVel: [2.0, 1.4, 2.2],
  },
  {
    id: 'barrage-lod-06',
    seed: 506,
    radius: 0.60,
    detail: 1,
    startPos: [7.6, 23.0, 9.8],
    endPos: [5.4, 0.2, 9.4],
    startFrame: 122,
    impactFrame: 136,
    spinVel: [-2.4, -1.3, 1.7],
  },
  {
    id: 'barrage-lod-07',
    seed: 507,
    radius: 0.82,
    detail: 1,
    startPos: [-1.4, 23.6, 7.4],
    endPos: [-0.8, 0.2, 6.8],
    startFrame: 124,
    impactFrame: 138,
    spinVel: [1.5, 2.2, -1.9],
  },
  {
    id: 'barrage-lod-08',
    seed: 508,
    radius: 0.48,
    detail: 1,
    startPos: [10.6, 21.5, 16.0],
    endPos: [8.4, 0.2, 14.8],
    startFrame: 126,
    impactFrame: 140,
    spinVel: [-1.7, 2.1, -1.4],
  },
  {
    id: 'barrage-lod-09',
    seed: 509,
    radius: 0.68,
    detail: 1,
    startPos: [-10.8, 22.1, 15.6],
    endPos: [-8.2, 0.2, 14.4],
    startFrame: 129,
    impactFrame: 143,
    spinVel: [2.3, -1.6, 1.1],
  },
  {
    id: 'barrage-lod-10',
    seed: 510,
    radius: 0.76,
    detail: 1,
    startPos: [1.5, 23.2, 10.6],
    endPos: [1.9, 0.2, 9.8],
    startFrame: 131,
    impactFrame: 145,
    spinVel: [-1.9, 1.7, 2.0],
  },
];

export const STARDEATH_IMPACT_EVENTS: readonly MeteorImpactEvent[] = [
  ...BARRAGE_METEORS.slice(0, 6).map((m) => ({
    id: m.id,
    pos: m.endPos,
    impactFrame: m.impactFrame,
    radius: m.radius,
  })),
  {
    id: 'hero-colossal-impact',
    pos: [0, 0, 9.0] as const,
    impactFrame: 156,
    radius: 4.6,
    isColossal: true,
  },
];

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

/**
 * Generates an actual faceted 3D irregular rocky asteroid mesh with recessed glowing magma fracture creases.
 * Uses deterministic directional ridge/crater displacement on the indexed geometry first so adjacent triangles
 * stay watertight, then splits into flat-shaded non-indexed triangles with basalt->ember->gold vertex colors.
 */
function createRockyMeteorGeometries(
  seed: number,
  radius: number,
  detail: 0 | 1 | 2 | 3,
  cragginess = 0.28,
): {crustGeo: BufferGeometry; magmaGeo: BufferGeometry} {
  const baseGeo = new IcosahedronGeometry(radius, detail);
  const posAttr = baseGeo.attributes.position as BufferAttribute;
  const vCount = posAttr.count;
  const dispFactors = new Float32Array(vCount);

  const p1 = seed * 1.37;
  const p2 = seed * 2.91;
  const p3 = seed * 4.13;

  for (let i = 0; i < vCount; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    // Multi-frequency rocky crag + deep fracture crevice carving
    const waveA = Math.sin(nx * 3.4 + p1) * Math.cos(ny * 3.1 - p2) * Math.sin(nz * 2.9 + p3);
    const waveB = Math.sin(nx * 7.2 - p2) * Math.sin(ny * 6.8 + p3) * Math.cos(nz * 6.4 - p1);
    const crackMask = Math.abs(Math.sin(nx * 4.2 + ny * 3.1 + p1) + Math.cos(nz * 4.7 - ny * 2.3 + p2));
    const isCrack = crackMask < 0.34 ? -(0.34 - crackMask) * 1.45 : 0;

    // Subtle global asteroid elongation so it reads as an asymmetrical rock boulder
    const asym = 1.0 + 0.14 * nx * ny - 0.10 * nz * nx;
    const disp = cragginess * (waveA * 0.72 + waveB * 0.28) + isCrack * 0.22;
    dispFactors[i] = disp;

    const rScale = asym * Math.max(0.58, 1 + disp);
    posAttr.setXYZ(i, nx * radius * rScale, ny * radius * rScale, nz * radius * rScale);
  }
  posAttr.needsUpdate = true;

  // Store displacement before non-indexed expansion by tagging UV.x as displacement factor
  const uvAttr = baseGeo.attributes.uv as BufferAttribute;
  for (let i = 0; i < vCount; i++) {
    uvAttr.setX(i, dispFactors[i]);
  }
  uvAttr.needsUpdate = true;

  const crustGeo = baseGeo.toNonIndexed();
  crustGeo.computeVertexNormals();

  const crustPos = crustGeo.attributes.position as BufferAttribute;
  const crustUv = crustGeo.attributes.uv as BufferAttribute;
  const colors = new Float32Array(crustPos.count * 3);

  const cCrustDark = new Color('#0c0709');
  const cCrustMid = new Color('#1c0e10');
  const cEmber = new Color('#a8260a');
  const cMolten = new Color('#ffc238');
  const tmp = new Color();

  for (let i = 0; i < crustPos.count; i += 3) {
    // Evaluate triangle average crevice depth so whole facets light up crisply as glowing veins or dark basalt plates
    const avgDisp =
      (crustUv.getX(i) + crustUv.getX(i + 1) + crustUv.getX(i + 2)) / 3;
    if (avgDisp < -0.10) {
      tmp.copy(cMolten);
    } else if (avgDisp < -0.02) {
      tmp.copy(cEmber).lerp(cMolten, (Math.abs(avgDisp) - 0.02) / 0.08);
    } else if (avgDisp < 0.08) {
      tmp.copy(cCrustMid).lerp(cEmber, Math.max(0, (0.08 - avgDisp) / 0.12) * 0.55);
    } else {
      tmp.copy(cCrustDark).lerp(cCrustMid, Math.min(1, avgDisp * 3));
    }
    for (let k = 0; k < 3; k++) {
      const idx = (i + k) * 3;
      colors[idx] = tmp.r;
      colors[idx + 1] = tmp.g;
      colors[idx + 2] = tmp.b;
    }
  }
  crustGeo.setAttribute('color', new BufferAttribute(colors, 3));

  // Inner molten magma core (slightly inset irregular core that shines brightly out of every rock canyon!)
  const magmaGeo = new IcosahedronGeometry(radius * 0.87, Math.max(1, detail - 1));
  const magPos = magmaGeo.attributes.position as BufferAttribute;
  for (let i = 0; i < magPos.count; i++) {
    const x = magPos.getX(i);
    const y = magPos.getY(i);
    const z = magPos.getZ(i);
    const s = 1 + 0.08 * Math.sin((x + y + z) * 1.4 + p1);
    magPos.setXYZ(i, x * s, y * s, z * s);
  }
  magPos.needsUpdate = true;
  magmaGeo.computeVertexNormals();

  return {crustGeo, magmaGeo};
}

function evalMeteorPosition(
  startPos: readonly [number, number, number],
  endPos: readonly [number, number, number],
  rawT: number,
): [number, number, number] {
  const t = Math.max(0, Math.min(1, rawT));
  // Gravity-accelerated descent curve (slow high up, accelerating steeply toward ground impact)
  const accelT = 0.25 * t + 0.75 * t * t;
  return [
    startPos[0] + (endPos[0] - startPos[0]) * accelT,
    startPos[1] + (endPos[1] - startPos[1]) * accelT,
    startPos[2] + (endPos[2] - startPos[2]) * accelT,
  ];
}

export type StardeathMeteorSystemProps = {
  readonly frame: number;
  readonly fps?: number;
  /** When true (Stage B/C blockout), renders rocky 3D meteors & trajectory guides without heavy additive fire cones. */
  readonly blockoutOnly?: boolean;
};

const FRAGMENT_COUNT = 96;

export const StardeathMeteorSystem: React.FC<StardeathMeteorSystemProps> = ({
  frame,
  fps = 30,
  blockoutOnly = false,
}) => {
  const tSec = frame / fps;

  // Deterministic procedural rocky meteor meshes built once per mount
  const geometries = useMemo(() => {
    const hero = createRockyMeteorGeometries(777, 4.6, 3, 0.30);
    const barrage = BARRAGE_METEORS.map((m) => ({
      spec: m,
      ...createRockyMeteorGeometries(m.seed, m.radius, m.detail, 0.28),
    }));
    const fragBase = createRockyMeteorGeometries(999, 0.26, 0, 0.32).crustGeo;
    return {hero, barrage, fragBase};
  }, []);

  const fragInstancedRef = useRef<InstancedMesh | null>(null);

  // Initialize and update InstancedMesh in useLayoutEffect so Frame 0 NEVER renders giant unit cubes at [0,0,0]
  useLayoutEffect(() => {
    const mesh = fragInstancedRef.current;
    if (!mesh) return;

    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    const zeroScale = new Matrix4().makeScale(0, 0, 0);

    for (let i = 0; i < FRAGMENT_COUNT; i++) {
      // Assign first 56 fragments to Shot 5 barrage trails, remaining 40 to Hero colossal meteor wake/shatter
      if (i < 56) {
        const meteor = BARRAGE_METEORS[i % BARRAGE_METEORS.length];
        const span = Math.max(1, meteor.impactFrame - meteor.startFrame);
        const u = (frame - meteor.startFrame) / span;
        if (u < 0 || u > 1.12) {
          mesh.setMatrixAt(i, zeroScale);
          continue;
        }
        const mPos = evalMeteorPosition(meteor.startPos, meteor.endPos, Math.min(1, u));
        const dx = meteor.endPos[0] - meteor.startPos[0];
        const dy = meteor.endPos[1] - meteor.startPos[1];
        const dz = meteor.endPos[2] - meteor.startPos[2];
        const trailFrac = -(0.12 + hash01(i * 19 + 3) * 0.24);
        const spreadR = (0.35 + hash01(i * 31 + 7) * 0.95) * meteor.radius;
        const ang = hash01(i * 43 + 11) * Math.PI * 2;
        pos.set(
          mPos[0] + dx * trailFrac + Math.cos(ang) * spreadR,
          Math.max(0.25, mPos[1] + dy * trailFrac + hash01(i * 17) * 0.6),
          mPos[2] + dz * trailFrac + Math.sin(ang) * spreadR,
        );
        quat.setFromAxisAngle(new Vector3(Math.cos(i), 0.7, Math.sin(i)).normalize(), tSec * 4.5 + i);
        const s = (0.45 + hash01(i * 53) * 0.85) * (u > 1 ? Math.max(0, 1 - (u - 1) * 8) : 1);
        scale.set(s, s * 0.82, s * 1.15);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      } else {
        // Colossal Hero Meteor wake & impact fragments (Shots 4 emergence & 6 plunge)
        const j = i - 56;
        const inShot4 = frame >= 92 && frame <= 112;
        const inShot6 = frame >= 145 && frame <= 172;
        if (!inShot4 && !inShot6) {
          mesh.setMatrixAt(i, zeroScale);
          continue;
        }
        let cx = 0;
        let cy = 28;
        let cz = 8.4;
        if (inShot4) {
          const u4 = (frame - 92) / 20;
          cy = 35.5 - u4 * 9.0;
          cz = 8.2 + u4 * 0.4;
        } else {
          const u6 = Math.min(1, (frame - 146) / 10);
          const p6 = evalMeteorPosition([1.4, 26.5, 5.8], [0, 2.2, 9.0], u6);
          cx = p6[0];
          cy = p6[1];
          cz = p6[2];
        }
        const postImpact = frame > 156 ? (frame - 156) / 16 : 0;
        const radial = (3.4 + hash01(j * 37 + 5) * 4.2) * (1 + postImpact * 2.4);
        const theta = hash01(j * 61 + 13) * Math.PI * 2;
        const heightOff =
          frame > 156
            ? hash01(j * 71) * 6.5 * Math.sin(Math.min(1, postImpact * 1.3) * Math.PI)
            : 1.5 + hash01(j * 71) * 8.5;
        pos.set(
          cx + Math.cos(theta) * radial,
          Math.max(0.3, cy + heightOff),
          cz + Math.sin(theta) * radial,
        );
        quat.setFromAxisAngle(new Vector3(Math.sin(j), 1, Math.cos(j)).normalize(), tSec * 3.8 + j);
        const s = (1.1 + hash01(j * 89) * 1.65) * (frame > 165 ? Math.max(0, 1 - (frame - 165) / 7) : 1);
        scale.set(s, s * 0.78, s * 1.12);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, tSec]);

  // Compute Colossal Hero Meteor active transform for Shot 4 (sky emergence) or Shot 6 (battlefield plunge)
  const heroInShot4 = frame >= 92 && frame <= 112;
  const heroInShot6 = frame >= 145 && frame <= 162;

  let heroPos: [number, number, number] = [0, 40, 8.5];
  let heroScale = 1.0;
  let heroTrailDir = new Vector3(0, 1, 0);

  if (heroInShot4) {
    const u4 = Math.max(0, Math.min(1, (frame - 92) / 20));
    heroPos = [0, 35.8 - u4 * 9.2, 8.2 + u4 * 0.4];
    heroScale = 0.85 + u4 * 0.15;
    heroTrailDir.set(0, 1, -0.04).normalize();
  } else if (heroInShot6) {
    const u6 = Math.max(0, Math.min(1, (frame - 146) / 10));
    const p6 = evalMeteorPosition([1.1, 22.8, 6.2], [0, 2.0, 9.0], u6);
    heroPos = p6;
    const post = Math.max(0, frame - 156);
    heroScale = post > 0 ? Math.max(0.01, 1 - post * 0.18) : 1.0;
    heroTrailDir.set(1.1, 20.8, -2.8).normalize();
  }

  const heroTrailQuat = useMemo(() => {
    const q = new Quaternion();
    q.setFromUnitVectors(new Vector3(0, 1, 0), heroTrailDir);
    return q;
  }, [heroTrailDir.x, heroTrailDir.y, heroTrailDir.z]);

  const heroFade = frame > 156 ? Math.max(0, 1 - (frame - 156) / 5) : 1;

  return (
    <group name="stardeath-meteor-system">
      {/* === 1. SHOT 5 BARRAGE METEORS (14 Actual 3D Irregular Rocky Polyhedra) === */}
      {geometries.barrage.map(({spec, crustGeo, magmaGeo}) => {
        const span = Math.max(1, spec.impactFrame - spec.startFrame);
        const u = (frame - spec.startFrame) / span;
        const active = u >= 0 && u <= 1.04;
        if (!active) return null;

        const mPos = evalMeteorPosition(spec.startPos, spec.endPos, Math.min(1, u));
        const trailVec = new Vector3(
          spec.startPos[0] - spec.endPos[0],
          spec.startPos[1] - spec.endPos[1],
          spec.startPos[2] - spec.endPos[2],
        ).normalize();
        const trailQuat = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), trailVec);
        const trailLen = spec.radius * 5.2;

        return (
          <group key={spec.id}>
            <group
              position={mPos}
              rotation={[
                tSec * spec.spinVel[0],
                tSec * spec.spinVel[1],
                tSec * spec.spinVel[2],
              ]}
            >
              {/* Charred faceted volcanic basalt crust + vertex magma veins */}
              <mesh geometry={crustGeo} castShadow receiveShadow>
                <meshStandardMaterial
                  vertexColors
                  roughness={0.88}
                  metalness={0.18}
                  emissive="#ff4408"
                  emissiveIntensity={0.06}
                  flatShading
                />
              </mesh>
              {/* Inset glowing molten core shining out through rock fractures */}
              <mesh geometry={magmaGeo}>
                <meshStandardMaterial
                  color="#ffe47a"
                  emissive="#ff9918"
                  emissiveIntensity={blockoutOnly ? 0.65 : 1.85}
                  roughness={0.3}
                />
              </mesh>
            </group>

            {/* Velocity-aligned trajectory flame cone (or thin clean guide line in blockoutOnly mode) */}
            {blockoutOnly ? (
              <group position={mPos} quaternion={trailQuat}>
                <mesh position={[0, trailLen * 0.5, 0]}>
                  <cylinderGeometry args={[0.04, 0.14, trailLen, 6]} />
                  <meshBasicMaterial color="#ff9d2e" transparent opacity={0.55} />
                </mesh>
              </group>
            ) : (
              <group position={mPos} quaternion={trailQuat}>
                {/* Outer fiery crimson-orange plasma wake cone */}
                <mesh position={[0, trailLen * 0.45, 0]}>
                  <coneGeometry args={[spec.radius * 1.48, trailLen, 10, 1, true]} />
                  <meshBasicMaterial
                    color="#ff4810"
                    transparent
                    opacity={0.34}
                    blending={AdditiveBlending}
                    side={DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                {/* Inner hot gold core jet */}
                <mesh position={[0, trailLen * 0.38, 0]}>
                  <coneGeometry args={[spec.radius * 0.85, trailLen * 0.85, 8, 1, true]} />
                  <meshBasicMaterial
                    color="#ffd452"
                    transparent
                    opacity={0.44}
                    blending={AdditiveBlending}
                    side={DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            )}
          </group>
        );
      })}

      {/* === 2. COLOSSAL HERO METEOR (9.2m Irregular Rocky Body — Shots 4 & 6) === */}
      {(heroInShot4 || heroInShot6) && heroFade > 0.02 && (
        <group>
          <group
            name="colossal-hero-meteor"
            position={heroPos}
            scale={[heroScale, heroScale, heroScale]}
            rotation={[tSec * 0.45, tSec * 0.62, tSec * 0.28]}
          >
            {/* Colossal faceted dark basalt body with blazing magma fault canyons */}
            <mesh geometry={geometries.hero.crustGeo} castShadow receiveShadow>
              <meshStandardMaterial
                vertexColors
                roughness={0.90}
                metalness={0.16}
                emissive="#ff4408"
                emissiveIntensity={0.06}
                flatShading
              />
            </mesh>
            {/* Incandescent molten-gold core blasting out of deep fracture chasms */}
            <mesh geometry={geometries.hero.magmaGeo}>
              <meshStandardMaterial
                color="#fff099"
                emissive="#ffaa1c"
                emissiveIntensity={blockoutOnly ? 0.8 : 2.1 * heroFade}
                roughness={0.25}
              />
            </mesh>
          </group>

          {!blockoutOnly && (
            <group position={heroPos} quaternion={heroTrailQuat}>
              {/* Outer colossal re-entry fire sheath */}
              <mesh position={[0, 11.5, 0]}>
                <coneGeometry args={[7.2, 26, 16, 1, true]} />
                <meshBasicMaterial
                  color="#ff3d0a"
                  transparent
                  opacity={0.30 * heroFade}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              {/* Inner golden plasma sheath */}
              <mesh position={[0, 9.5, 0]}>
                <coneGeometry args={[5.3, 21, 14, 1, true]} />
                <meshBasicMaterial
                  color="#ffc43b"
                  transparent
                  opacity={0.36 * heroFade}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* === 3. INSTANCED DETACHED ROCKY FRAGMENTS (Initialized in useLayoutEffect) === */}
      <instancedMesh
        ref={fragInstancedRef}
        args={[geometries.fragBase, undefined, FRAGMENT_COUNT]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.78}
          emissive="#ff6e14"
          emissiveIntensity={blockoutOnly ? 0.2 : 0.65}
          flatShading
        />
      </instancedMesh>
    </group>
  );
};
