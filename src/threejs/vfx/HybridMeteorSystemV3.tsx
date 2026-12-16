import {useLayoutEffect, useMemo, useRef} from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import {PixelFxSprite} from './PixelFxSprite';

export type V3MeteorImpactEvent = {
  readonly id: string;
  readonly pos: readonly [number, number, number];
  readonly impactFrame: number;
  readonly radius: number;
  readonly isColossal?: boolean;
};

type V3BarrageMeteorSpec = {
  readonly id: string;
  readonly seed: number;
  readonly radius: number;
  readonly detail: 1 | 2;
  readonly startPos: readonly [number, number, number];
  readonly groundPos: readonly [number, number, number];
  readonly startFrame: number;
  readonly impactFrame: number;
  readonly spinVel: readonly [number, number, number];
};

// Synchronized barrage meteors launching cleanly out of the sky portal [0, 23.5, 8.6]
const BARRAGE_METEORS_V3: readonly V3BarrageMeteorSpec[] = [
  // 4 Hero Barrage Meteors (Shot 5)
  {
    id: 'v3-hero-1',
    seed: 101,
    radius: 1.85,
    detail: 2,
    startPos: [-4.6, 23.4, 8.8],
    groundPos: [-2.1, 0, 8.8],
    startFrame: 113,
    impactFrame: 126,
    spinVel: [1.5, 2.2, -1.2],
  },
  {
    id: 'v3-hero-2',
    seed: 202,
    radius: 1.55,
    detail: 2,
    startPos: [5.0, 23.6, 8.2],
    groundPos: [2.5, 0, 8.6],
    startFrame: 116,
    impactFrame: 129,
    spinVel: [-1.8, 1.6, 1.9],
  },
  {
    id: 'v3-hero-3',
    seed: 303,
    radius: 1.95,
    detail: 2,
    startPos: [2.2, 23.8, 10.6],
    groundPos: [0.4, 0, 9.2],
    startFrame: 121,
    impactFrame: 135,
    spinVel: [2.0, -1.3, 1.5],
  },
  {
    id: 'v3-hero-4',
    seed: 404,
    radius: 1.48,
    detail: 2,
    startPos: [-6.2, 23.2, 11.4],
    groundPos: [-3.8, 0, 10.8],
    startFrame: 127,
    impactFrame: 141,
    spinVel: [-1.4, -2.1, 1.6],
  },
  // 8 Secondary & Distant Volcanic Meteors
  {
    id: 'v3-sec-01',
    seed: 501,
    radius: 0.92,
    detail: 1,
    startPos: [-7.8, 22.8, 12.6],
    groundPos: [-6.2, 0, 12.0],
    startFrame: 113,
    impactFrame: 125,
    spinVel: [2.4, 1.2, -1.6],
  },
  {
    id: 'v3-sec-02',
    seed: 502,
    radius: 0.80,
    detail: 1,
    startPos: [7.6, 23.0, 12.2],
    groundPos: [6.4, 0, 11.6],
    startFrame: 114,
    impactFrame: 127,
    spinVel: [-2.1, 1.8, 1.3],
  },
  {
    id: 'v3-sec-03',
    seed: 503,
    radius: 1.05,
    detail: 1,
    startPos: [-2.4, 23.4, 13.0],
    groundPos: [-1.2, 0, 12.8],
    startFrame: 115,
    impactFrame: 128,
    spinVel: [1.6, -2.3, 0.9],
  },
  {
    id: 'v3-sec-04',
    seed: 504,
    radius: 0.72,
    detail: 1,
    startPos: [3.6, 23.0, 13.8],
    groundPos: [4.2, 0, 14.0],
    startFrame: 118,
    impactFrame: 131,
    spinVel: [-1.8, 2.5, -1.2],
  },
  {
    id: 'v3-sec-05',
    seed: 505,
    radius: 0.88,
    detail: 1,
    startPos: [-6.8, 23.1, 7.6],
    groundPos: [-5.2, 0, 7.8],
    startFrame: 119,
    impactFrame: 133,
    spinVel: [2.0, 1.4, 2.2],
  },
  {
    id: 'v3-sec-06',
    seed: 506,
    radius: 0.78,
    detail: 1,
    startPos: [6.6, 23.3, 9.2],
    groundPos: [5.4, 0, 9.4],
    startFrame: 122,
    impactFrame: 136,
    spinVel: [-2.4, -1.3, 1.7],
  },
  {
    id: 'v3-sec-07',
    seed: 507,
    radius: 0.96,
    detail: 1,
    startPos: [-1.2, 23.7, 7.2],
    groundPos: [-0.8, 0, 7.0],
    startFrame: 124,
    impactFrame: 138,
    spinVel: [1.5, 2.2, -1.9],
  },
  {
    id: 'v3-sec-08',
    seed: 508,
    radius: 0.86,
    detail: 1,
    startPos: [1.4, 23.5, 9.8],
    groundPos: [1.9, 0, 9.8],
    startFrame: 131,
    impactFrame: 145,
    spinVel: [-1.9, 1.7, 2.0],
  },
];

export const STARDEATH_V3_IMPACTS: readonly V3MeteorImpactEvent[] = [
  ...BARRAGE_METEORS_V3.slice(0, 6).map((m) => ({
    id: m.id,
    pos: m.groundPos,
    impactFrame: m.impactFrame,
    radius: m.radius,
  })),
  {
    id: 'v3-hero-colossal-impact',
    pos: [0, 0, 9.0] as const,
    impactFrame: 156,
    radius: 5.4,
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
 * Generates an irregular faceted volcanic meteor crust with deep glowing fissures
 * and a superheated leading face (`ny < 0`), paired with an inset molten magma core.
 */
function createVolcanicMeteorGeometries(
  seed: number,
  radius: number,
  detail: 0 | 1 | 2 | 3,
  cragginess = 0.34,
): {crustGeo: BufferGeometry; magmaGeo: BufferGeometry} {
  const baseGeo = new IcosahedronGeometry(radius, detail);
  const posAttr = baseGeo.attributes.position as BufferAttribute;
  const vCount = posAttr.count;
  const dispFactors = new Float32Array(vCount);
  const prowHeat = new Float32Array(vCount);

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

    const waveA = Math.sin(nx * 3.6 + p1) * Math.cos(ny * 3.2 - p2) * Math.sin(nz * 3.1 + p3);
    const waveB = Math.sin(nx * 7.6 - p2) * Math.sin(ny * 7.0 + p3) * Math.cos(nz * 6.5 - p1);
    const crackMask = Math.abs(Math.sin(nx * 4.5 + ny * 3.4 + p1) + Math.cos(nz * 4.9 - ny * 2.5 + p2));
    const isCrack = crackMask < 0.38 ? -(0.38 - crackMask) * 1.55 : 0;

    // Asymmetric jagged asteroid silhouette
    const asym = 1.0 + 0.16 * nx * ny - 0.12 * nz * nx + 0.08 * ny;
    const disp = cragginess * (waveA * 0.7 + waveB * 0.3) + isCrack * 0.24;
    dispFactors[i] = disp;
    prowHeat[i] = Math.max(0, -ny * 0.65 + 0.22);

    const rScale = asym * Math.max(0.54, 1 + disp);
    posAttr.setXYZ(i, nx * radius * rScale, ny * radius * rScale, nz * radius * rScale);
  }
  posAttr.needsUpdate = true;

  const uvAttr = baseGeo.attributes.uv as BufferAttribute;
  for (let i = 0; i < vCount; i++) {
    uvAttr.setXY(i, dispFactors[i], prowHeat[i]);
  }
  uvAttr.needsUpdate = true;

  const crustGeo = baseGeo.toNonIndexed();
  crustGeo.computeVertexNormals();

  const crustPos = crustGeo.attributes.position as BufferAttribute;
  const crustUv = crustGeo.attributes.uv as BufferAttribute;
  const colors = new Float32Array(crustPos.count * 3);

  const cCharredDark = new Color('#070406');
  const cBasalt = new Color('#140a0d');
  const cEmber = new Color('#a62606');
  const cMolten = new Color('#ffd048');
  const tmp = new Color();

  for (let i = 0; i < crustPos.count; i += 3) {
    const avgDisp = (crustUv.getX(i) + crustUv.getX(i + 1) + crustUv.getX(i + 2)) / 3;
    const avgHeat = (crustUv.getY(i) + crustUv.getY(i + 1) + crustUv.getY(i + 2)) / 3;

    if (avgDisp < -0.10) {
      tmp.copy(cMolten);
    } else if (avgDisp < -0.025) {
      tmp.copy(cEmber).lerp(cMolten, (Math.abs(avgDisp) - 0.025) / 0.075);
    } else if (avgDisp < 0.06) {
      tmp.copy(cBasalt).lerp(cEmber, Math.max(0, (0.06 - avgDisp) / 0.09) * 0.42);
    } else {
      tmp.copy(cCharredDark).lerp(cBasalt, Math.min(1, avgDisp * 2.5));
    }

    // Subtle atmospheric entry heat rim only on sharpest leading edges
    if (avgHeat > 0.52 && avgDisp >= -0.025) {
      tmp.lerp(cEmber, (avgHeat - 0.52) * 0.35);
    }

    for (let k = 0; k < 3; k++) {
      const idx = (i + k) * 3;
      colors[idx] = tmp.r;
      colors[idx + 1] = tmp.g;
      colors[idx + 2] = tmp.b;
    }
  }
  crustGeo.setAttribute('color', new BufferAttribute(colors, 3));

  const magmaGeo = new IcosahedronGeometry(radius * 0.85, Math.max(1, detail - 1));
  const magPos = magmaGeo.attributes.position as BufferAttribute;
  for (let i = 0; i < magPos.count; i++) {
    const x = magPos.getX(i);
    const y = magPos.getY(i);
    const z = magPos.getZ(i);
    const s = 1 + 0.09 * Math.sin((x + y + z) * 1.3 + p1);
    magPos.setXYZ(i, x * s, y * s, z * s);
  }
  magPos.needsUpdate = true;
  magmaGeo.computeVertexNormals();

  return {crustGeo, magmaGeo};
}

function evalAcceleratedDescent(
  startPos: readonly [number, number, number],
  endPos: readonly [number, number, number],
  rawT: number,
): [number, number, number] {
  const t = Math.max(0, Math.min(1, rawT));
  const accelT = 0.16 * t + 0.84 * t * t;
  return [
    startPos[0] + (endPos[0] - startPos[0]) * accelT,
    startPos[1] + (endPos[1] - startPos[1]) * accelT,
    startPos[2] + (endPos[2] - startPos[2]) * accelT,
  ];
}

const UP_VEC = new Vector3(0, 1, 0);

export type HybridMeteorBodyProps = {
  readonly crustGeo: BufferGeometry;
  readonly magmaGeo: BufferGeometry;
  readonly radius: number;
  readonly position: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  /** Normalized direction of travel (tail stretches strictly along -velocityDir). */
  readonly velocityDir: readonly [number, number, number];
  /** 0..1 normalized acceleration speed controlling tail stretch & heat. */
  readonly speedNorm: number;
  readonly frame: number;
  readonly fps: number;
  readonly frameOffset?: number;
  readonly isColossal?: boolean;
  readonly scale?: number;
  readonly fade?: number;
};

/**
 * Reusable Hybrid 3D + PixelFX Meteor component.
 * Pairs a jagged 3D volcanic crust & incandescent magma core with velocity-locked,
 * multi-plane `phainon-meteor-trail-v3` PixelFX fire/smoke tails (no rigid cones).
 */
export const HybridMeteorBody: React.FC<HybridMeteorBodyProps> = ({
  crustGeo,
  magmaGeo,
  radius,
  position,
  rotation,
  velocityDir,
  speedNorm,
  frame,
  fps,
  frameOffset = 0,
  isColossal = false,
  scale = 1,
  fade = 1,
}) => {
  const trailQuat = useMemo(() => {
    const opp = new Vector3(-velocityDir[0], -velocityDir[1], -velocityDir[2]).normalize();
    return new Quaternion().setFromUnitVectors(UP_VEC, opp);
  }, [velocityDir[0], velocityDir[1], velocityDir[2]]);

  const trailHeight = radius * (isColossal ? 4.35 : 4.15);
  const trailStretchY = 0.78 + speedNorm * 0.55;
  const trailWidthScale = isColossal ? 1.12 : 1.04;
  const planeAngles = isColossal ? [0, Math.PI / 3, -Math.PI / 3] : [0, Math.PI / 2];

  if (fade <= 0.02 || scale <= 0.02) return null;

  return (
    <group position={[position[0], position[1], position[2]]} scale={[scale, scale, scale]}>
      {/* 1. Physical Irregular 3D Volcanic Boulder & Recessed Magma Fissure Core */}
      <group rotation={[rotation[0], rotation[1], rotation[2]]}>
        <mesh geometry={crustGeo} castShadow receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={0.92}
            metalness={0.12}
            emissive="#ff4408"
            emissiveIntensity={0.02 * fade}
            flatShading
          />
        </mesh>
        <mesh geometry={magmaGeo}>
          <meshStandardMaterial
            color="#fff099"
            emissive="#ff9c18"
            emissiveIntensity={(isColossal ? 2.2 : 1.9) * fade}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* 2. Trajectory-Locked Multi-Plane PixelFX Fire & Volcanic Smoke Wake */}
      <group quaternion={trailQuat}>
        {planeAngles.map((ang, i) => (
          <PixelFxSprite
            key={i}
            effectId="phainon-meteor-trail-v3"
            frame={frame + frameOffset + i * 3}
            fps={fps}
            orientation="world"
            worldHeight={trailHeight}
            position={[0, 0, 0]}
            rotation={[0, ang, 0]}
            scale={[trailWidthScale, trailStretchY, 1]}
            opacity={(i === 0 ? 0.96 : 0.88) * fade}
            renderOrder={4}
          />
        ))}
      </group>
    </group>
  );
};

export type HybridMeteorSystemV3Props = {
  readonly frame: number;
  readonly fps?: number;
};

const FRAGMENT_COUNT = 112;

export const HybridMeteorSystemV3: React.FC<HybridMeteorSystemV3Props> = ({frame, fps = 30}) => {
  const tSec = frame / fps;

  const geometries = useMemo(() => {
    const hero = createVolcanicMeteorGeometries(777, 5.4, 3, 0.34);
    const barrage = BARRAGE_METEORS_V3.map((m) => ({
      spec: m,
      ...createVolcanicMeteorGeometries(m.seed, m.radius, m.detail, 0.32),
    }));
    const fragBase = createVolcanicMeteorGeometries(999, 0.28, 0, 0.34).crustGeo;
    return {hero, barrage, fragBase};
  }, []);

  const fragInstancedRef = useRef<InstancedMesh | null>(null);

  // Instanced 3D burning wake rocks + ballistic impact ejecta (always initialized in useLayoutEffect)
  useLayoutEffect(() => {
    const mesh = fragInstancedRef.current;
    if (!mesh) return;

    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    const zeroScale = new Matrix4().makeScale(0, 0, 0);

    for (let i = 0; i < FRAGMENT_COUNT; i++) {
      // First 56: barrage trailing rock fragments
      if (i < 56) {
        const meteor = BARRAGE_METEORS_V3[i % BARRAGE_METEORS_V3.length];
        const span = Math.max(1, meteor.impactFrame - meteor.startFrame);
        const endPos: [number, number, number] = [
          meteor.groundPos[0],
          meteor.radius * 0.35,
          meteor.groundPos[2],
        ];
        const u = (frame - meteor.startFrame) / span;
        if (u < 0 || u > 1.18) {
          mesh.setMatrixAt(i, zeroScale);
          continue;
        }
        const mPos = evalAcceleratedDescent(meteor.startPos, endPos, Math.min(1, u));
        const dx = endPos[0] - meteor.startPos[0];
        const dy = endPos[1] - meteor.startPos[1];
        const dz = endPos[2] - meteor.startPos[2];
        const trailFrac = -(0.08 + hash01(i * 19 + 3) * 0.24);
        const spreadR = (0.35 + hash01(i * 31 + 7) * 0.95) * meteor.radius;
        const ang = hash01(i * 43 + 11) * Math.PI * 2;

        if (u <= 1) {
          pos.set(
            mPos[0] + dx * trailFrac + Math.cos(ang) * spreadR,
            Math.max(0.22, mPos[1] + dy * trailFrac + hash01(i * 17) * 0.7),
            mPos[2] + dz * trailFrac + Math.sin(ang) * spreadR,
          );
        } else {
          // Ballistic splatter outward from ground contact
          const postU = (u - 1) / 0.18;
          pos.set(
            endPos[0] + Math.cos(ang) * spreadR * (1 + postU * 2.6),
            Math.max(0.18, Math.sin(postU * Math.PI) * (1.5 + hash01(i * 59) * 2.4)),
            endPos[2] + Math.sin(ang) * spreadR * (1 + postU * 2.6),
          );
        }

        quat.setFromAxisAngle(new Vector3(Math.cos(i), 0.7, Math.sin(i)).normalize(), tSec * 4.8 + i);
        const s = (0.48 + hash01(i * 53) * 0.92) * (u > 1 ? Math.max(0, 1 - (u - 1) / 0.18) : 1);
        scale.set(s, s * 0.80, s * 1.15);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      } else {
        // Remaining 56: Colossal Hero Meteor wake rocks (f=88..155) -> heavy ballistic impact ejecta (f=156..203)
        const j = i - 56;
        const inShot4 = frame >= 86 && frame <= 112;
        const inShot6Plus = frame >= 145;
        if (!inShot4 && !inShot6Plus) {
          mesh.setMatrixAt(i, zeroScale);
          continue;
        }

        if (frame < 156) {
          let cx = 0;
          let cy = 28;
          let cz = 8.6;
          if (inShot4) {
            const u4 = Math.max(0, (frame - 86) / 26);
            cy = 29.0 - u4 * 10.2;
            cz = 8.6;
          } else {
            const u6 = Math.min(1, (frame - 145) / 11);
            const p6 = evalAcceleratedDescent([1.0, 24.5, 6.2], [0, 4.4, 9.0], u6);
            cx = p6[0];
            cy = p6[1];
            cz = p6[2];
          }
          const radial = 3.6 + hash01(j * 37 + 5) * 4.6;
          const theta = hash01(j * 61 + 13) * Math.PI * 2;
          const heightOff = 1.8 + hash01(j * 71) * 9.5;
          pos.set(cx + Math.cos(theta) * radial, Math.max(0.35, cy + heightOff), cz + Math.sin(theta) * radial);
          quat.setFromAxisAngle(new Vector3(Math.sin(j), 1, Math.cos(j)).normalize(), tSec * 3.8 + j);
          const s = 1.1 + hash01(j * 89) * 1.7;
          scale.set(s, s * 0.78, s * 1.14);
          m4.compose(pos, quat, scale);
          mesh.setMatrixAt(i, m4);
        } else {
          // Ballistic ejecta launched from ground zero [0, 0.5, 9.0]; skip front camera cone so rocks never block lens
          const postSec = (frame - 156) / fps;
          // Restrict ejection arc to lateral + rear hemisphere [-0.20*PI .. +1.20*PI] (avoids camera side z < 4)
          const theta = -0.20 * Math.PI + hash01(j * 61 + 13) * (1.40 * Math.PI);
          const hSpeed = 4.2 + hash01(j * 41) * 10.8;
          const vSpeed = 6.8 + hash01(j * 53) * 11.2;
          const gravity = 24.0;
          const rawY = 0.5 + vSpeed * postSec - 0.5 * gravity * postSec * postSec;
          const settleY = Math.max(0.22, rawY);
          const travelDist = rawY > 0.22 ? hSpeed * postSec : hSpeed * Math.min(postSec, (vSpeed + Math.sqrt(vSpeed * vSpeed)) / gravity + 0.22);

          pos.set(
            Math.cos(theta) * (2.2 + travelDist),
            settleY,
            9.0 + Math.sin(theta) * (2.2 + travelDist),
          );
          const spinMul = rawY > 0.22 ? 5.2 : 0.4;
          quat.setFromAxisAngle(new Vector3(Math.sin(j), 1, Math.cos(j)).normalize(), postSec * spinMul + j);
          const s = (0.42 + hash01(j * 89) * 0.62) * (frame > 192 ? Math.max(0.35, 1 - (frame - 192) / 14) : 1);
          scale.set(s, s * 0.76, s * 1.16);
          m4.compose(pos, quat, scale);
          mesh.setMatrixAt(i, m4);
        }
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, fps, tSec]);

  // Compute Colossal Hero Meteor active trajectory across Shot 4 emergence and Shot 6 collision
  const heroInShot4 = frame >= 86 && frame <= 112;
  const heroInShot6 = frame >= 145 && frame <= 161;

  let heroPos: [number, number, number] = [0, 38, 8.6];
  let heroScale = 1.0;
  let heroVelDir: [number, number, number] = [0, -1, 0];
  let heroSpeedNorm = 0.5;
  let heroFade = 1.0;

  if (heroInShot4) {
    const u4 = Math.max(0, Math.min(1, (frame - 86) / 26));
    // Breach cleanly below y=23.5m sky portal so the 10.8m boulder looms visibly underneath the rift
    heroPos = [0, 29.0 - u4 * 10.2, 8.6];
    heroScale = 0.78 + u4 * 0.22;
    heroVelDir = [0, -0.999, 0.04];
    heroSpeedNorm = 0.40 + u4 * 0.42;
  } else if (heroInShot6) {
    const u6 = Math.max(0, Math.min(1, (frame - 145) / 11));
    const start6: [number, number, number] = [1.0, 24.5, 6.2];
    const contact6: [number, number, number] = [0, 4.4, 9.0];
    const post = Math.max(0, frame - 156);
    if (post === 0) {
      heroPos = evalAcceleratedDescent(start6, contact6, u6);
      heroScale = 0.92 + u6 * 0.08;
      heroSpeedNorm = 0.45 + u6 * 0.55;
      heroFade = 1.0;
    } else {
      // Physically contacts and buries into crater before shattering out of sight at f=161
      heroPos = [0, Math.max(1.8, 4.4 - post * 0.65), 9.0];
      heroScale = Math.max(0.05, 1.0 - post * 0.16);
      heroSpeedNorm = 1.0;
      heroFade = Math.max(0, 1 - post / 4.5);
    }
    const dir = new Vector3(
      contact6[0] - start6[0],
      contact6[1] - start6[1],
      contact6[2] - start6[2],
    ).normalize();
    heroVelDir = [dir.x, dir.y, dir.z];
  }

  return (
    <group name="hybrid-meteor-system-v3">
      {/* === 1. BARRAGE METEORS WITH TRAJECTORY-LOCKED PIXELFX FIRE TRAILS === */}
      {geometries.barrage.map(({spec, crustGeo, magmaGeo}, idx) => {
        const span = Math.max(1, spec.impactFrame - spec.startFrame);
        const endPos: [number, number, number] = [
          spec.groundPos[0],
          spec.radius * 0.35,
          spec.groundPos[2],
        ];
        const u = (frame - spec.startFrame) / span;
        if (u < 0 || u > 1.10) return null;

        const mPos = evalAcceleratedDescent(spec.startPos, endPos, Math.min(1, u));
        const post = Math.max(0, frame - spec.impactFrame);
        const scale = post > 0 ? Math.max(0.05, 1 - post * 0.25) : 0.72 + Math.min(1, u) * 0.28;
        const fade = post > 0 ? Math.max(0, 1 - post / 3.2) : 1;

        const dir = new Vector3(
          endPos[0] - spec.startPos[0],
          endPos[1] - spec.startPos[1],
          endPos[2] - spec.startPos[2],
        ).normalize();

        return (
          <HybridMeteorBody
            key={spec.id}
            crustGeo={crustGeo}
            magmaGeo={magmaGeo}
            radius={spec.radius}
            position={mPos}
            rotation={[tSec * spec.spinVel[0], tSec * spec.spinVel[1], tSec * spec.spinVel[2]]}
            velocityDir={[dir.x, dir.y, dir.z]}
            speedNorm={Math.min(1, 0.25 + u * 0.75)}
            frame={frame}
            fps={fps}
            frameOffset={idx * 2}
            scale={scale}
            fade={fade}
          />
        );
      })}

      {/* === 2. COLOSSAL 10.8M HERO METEOR (Shot 4 Emergence & Shot 6 Contact) === */}
      {(heroInShot4 || heroInShot6) && heroFade > 0.02 && (
        <HybridMeteorBody
          crustGeo={geometries.hero.crustGeo}
          magmaGeo={geometries.hero.magmaGeo}
          radius={5.4}
          position={heroPos}
          rotation={[tSec * 0.42, tSec * 0.58, tSec * 0.26]}
          velocityDir={heroVelDir}
          speedNorm={heroSpeedNorm}
          frame={frame}
          fps={fps}
          isColossal
          scale={heroScale}
          fade={heroFade}
        />
      )}

      {/* === 3. INSTANCED 3D WAKE & BALLISTIC EJECTA FRAGMENTS === */}
      <instancedMesh
        ref={fragInstancedRef}
        args={[geometries.fragBase, undefined, FRAGMENT_COUNT]}
        castShadow
        frustumCulled={false}
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.78}
          emissive="#ff6e14"
          emissiveIntensity={0.62}
          flatShading
        />
      </instancedMesh>
    </group>
  );
};
