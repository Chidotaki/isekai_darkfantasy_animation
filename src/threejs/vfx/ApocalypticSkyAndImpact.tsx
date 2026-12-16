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
  SphereGeometry,
  Vector3,
} from 'three';
import {MC_PX, type MinecraftCharacterPose} from '../characterV1';
import {STARDEATH_IMPACT_EVENTS} from './StardeathMeteorSystem';

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

/** Smooth vertical crimson-obsidian apocalyptic sky dome using vertex colors (zero external texture). */
function createApocalypticSkyDome(): SphereGeometry {
  const geo = new SphereGeometry(95, 24, 16);
  const pos = geo.attributes.position as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cZenith = new Color('#0c0206');
  const cMid = new Color('#380a10');
  const cHorizon = new Color('#7c2214');
  const tmp = new Color();

  for (let i = 0; i < pos.count; i++) {
    const yNorm = Math.max(-0.2, Math.min(1, pos.getY(i) / 95));
    if (yNorm < 0.25) {
      tmp.copy(cHorizon).lerp(cMid, Math.max(0, yNorm + 0.2) / 0.45);
    } else {
      tmp.copy(cMid).lerp(cZenith, (yNorm - 0.25) / 0.75);
    }
    colors[i * 3 + 0] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  return geo;
}

/** Faceted irregular slab/boulder geometry for ground debris and shattered basalt plates. */
function createShatteredSlabGeometry(): BufferGeometry {
  const geo = new IcosahedronGeometry(0.65, 1);
  const pos = geo.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const stretch = 1 + 0.28 * Math.sin(x * 3.1 + z * 2.4);
    pos.setXYZ(i, x * 1.35 * stretch, y * 0.42, z * 1.15);
  }
  pos.needsUpdate = true;
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

const SLAB_COUNT = 40;
const STREAK_COUNT = 48;
const CLOUD_BILLOWS = 28;
const ARENA_PILLARS = [
  [-21, 3.8, 22, 1.8, 7.6, 1.8, 0.14],
  [-15, 2.9, 26, 1.5, 5.8, 1.5, -0.18],
  [-8, 4.4, 29, 2.0, 8.8, 2.0, 0.08],
  [8, 4.2, 29, 1.9, 8.4, 1.9, -0.12],
  [16, 3.2, 26, 1.6, 6.4, 1.6, 0.16],
  [22, 4.0, 22, 1.9, 8.0, 1.9, -0.10],
  [-24, 3.0, 14, 1.6, 6.0, 1.6, 0.22],
  [24, 3.1, 14, 1.7, 6.2, 1.7, -0.20],
] as const;

const GROUND_CRACKS = [
  {pos: [0, 0.015, 9.0], rotY: 0.2, len: 14, width: 0.22},
  {pos: [0, 0.015, 9.0], rotY: 1.05, len: 12, width: 0.18},
  {pos: [0, 0.015, 9.0], rotY: 2.15, len: 13, width: 0.20},
  {pos: [-2.4, 0.015, 7.2], rotY: -0.65, len: 8.5, width: 0.14},
  {pos: [2.8, 0.015, 10.6], rotY: 0.78, len: 9.0, width: 0.14},
  {pos: [0, 0.015, 3.2], rotY: 0.05, len: 10.5, width: 0.16},
] as const;

/** Simplified non-canonical dark-fantasy Tide enemy voxel guard rendered cleanly in the battlefield. */
const VoxelTargetEnemy: React.FC<{pose: MinecraftCharacterPose; idx: number}> = ({pose, idx}) => {
  const pelvisY = 12 * MC_PX + pose.pelvisOffsetY;
  return (
    <group
      name={`stardeath-enemy-${idx}`}
      position={[pose.root[0], pose.root[1], pose.root[2]]}
      rotation={[0, pose.yaw, 0]}
    >
      {/* Articulated Legs */}
      <group position={[0, pelvisY, 0]}>
        <group position={[-2 * MC_PX, 0, 0]} rotation={[pose.thighR[0], 0, pose.thighR[2]]}>
          <mesh position={[0, -3.4 * MC_PX, 0]} castShadow>
            <boxGeometry args={[4 * MC_PX, 6.8 * MC_PX, 4 * MC_PX]} />
            <meshStandardMaterial color="#1a1726" roughness={0.7} />
          </mesh>
          <group position={[0, -6 * MC_PX, 0]} rotation={[pose.kneeR, 0, 0]}>
            <mesh position={[0, -2.2 * MC_PX, 0]} castShadow>
              <boxGeometry args={[4 * MC_PX, 6.2 * MC_PX, 4 * MC_PX]} />
              <meshStandardMaterial color="#271d33" roughness={0.7} />
            </mesh>
          </group>
        </group>
        <group position={[2 * MC_PX, 0, 0]} rotation={[pose.thighL[0], 0, pose.thighL[2]]}>
          <mesh position={[0, -3.4 * MC_PX, 0]} castShadow>
            <boxGeometry args={[4 * MC_PX, 6.8 * MC_PX, 4 * MC_PX]} />
            <meshStandardMaterial color="#1a1726" roughness={0.7} />
          </mesh>
          <group position={[0, -6 * MC_PX, 0]} rotation={[pose.kneeL, 0, 0]}>
            <mesh position={[0, -2.2 * MC_PX, 0]} castShadow>
              <boxGeometry args={[4 * MC_PX, 6.2 * MC_PX, 4 * MC_PX]} />
              <meshStandardMaterial color="#271d33" roughness={0.7} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Upper Body */}
      <group position={[0, pelvisY, 0]} rotation={[pose.torso[0], pose.torso[1], pose.torso[2]]}>
        <mesh position={[0, 6 * MC_PX, 0]} castShadow>
          <boxGeometry args={[8 * MC_PX, 12 * MC_PX, 4 * MC_PX]} />
          <meshStandardMaterial color="#211d2e" roughness={0.6} metalness={0.3} />
        </mesh>
        {/* Crimson Tide core trim on chest */}
        <mesh position={[0, 7 * MC_PX, 2.1 * MC_PX]}>
          <boxGeometry args={[2 * MC_PX, 4 * MC_PX, 0.02]} />
          <meshStandardMaterial color="#d94238" emissive="#8f1d18" emissiveIntensity={0.7} />
        </mesh>
        {/* Arms */}
        <group position={[-6 * MC_PX, 10 * MC_PX, 0]} rotation={[pose.armR[0], pose.armR[1], pose.armR[2]]}>
          <mesh position={[0, -4 * MC_PX, 0]} castShadow>
            <boxGeometry args={[4 * MC_PX, 12 * MC_PX, 4 * MC_PX]} />
            <meshStandardMaterial color="#2b263d" roughness={0.55} />
          </mesh>
        </group>
        <group position={[6 * MC_PX, 10 * MC_PX, 0]} rotation={[pose.armL[0], pose.armL[1], pose.armL[2]]}>
          <mesh position={[0, -4 * MC_PX, 0]} castShadow>
            <boxGeometry args={[4 * MC_PX, 12 * MC_PX, 4 * MC_PX]} />
            <meshStandardMaterial color="#2b263d" roughness={0.55} />
          </mesh>
        </group>
        {/* Head */}
        <group position={[0, 12 * MC_PX - 0.004, 0]} rotation={[pose.head[0], pose.head[1], pose.head[2]]}>
          <mesh position={[0, 4 * MC_PX, 0]} castShadow>
            <boxGeometry args={[8 * MC_PX, 8 * MC_PX, 8 * MC_PX]} />
            <meshStandardMaterial color="#2a243b" roughness={0.55} />
          </mesh>
          {/* Glowing crimson visor eyes */}
          <mesh position={[0, 4.2 * MC_PX, 4.05 * MC_PX]}>
            <boxGeometry args={[5.5 * MC_PX, 1.1 * MC_PX, 0.02]} />
            <meshStandardMaterial color="#ff5c45" emissive="#d92b1e" emissiveIntensity={1.1} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export type ApocalypticSkyAndImpactProps = {
  readonly frame: number;
  readonly fps?: number;
  readonly enemyPoses: readonly MinecraftCharacterPose[];
  readonly blockoutOnly?: boolean;
};

export const ApocalypticSkyAndImpact: React.FC<ApocalypticSkyAndImpactProps> = ({
  frame,
  fps = 30,
  enemyPoses,
  blockoutOnly = false,
}) => {
  const tSec = frame / fps;

  const geos = useMemo(
    () => ({
      skyDome: createApocalypticSkyDome(),
      slab: createShatteredSlabGeometry(),
      cloudChunk: new IcosahedronGeometry(1.0, 1),
    }),
    [],
  );

  const slabInstancedRef = useRef<InstancedMesh | null>(null);
  const streakInstancedRef = useRef<InstancedMesh | null>(null);

  // Displaced jagged stone slabs / flying foreground rock silhouettes (initialized in useLayoutEffect)
  useLayoutEffect(() => {
    const mesh = slabInstancedRef.current;
    if (!mesh) return;
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    const post = Math.max(0, frame - 156);
    const activeBlast = !blockoutOnly && frame >= 156;

    for (let i = 0; i < SLAB_COUNT; i++) {
      // First 32 sit as cracked crater rim & upheaved ground plates around z=9.0
      if (i < 32) {
        const ang = (i / 32) * Math.PI * 2 + hash01(i * 17) * 0.25;
        const baseR = 2.8 + (i % 4) * 2.2 + hash01(i * 23) * 1.4;
        const heaveT = activeBlast ? Math.min(1, post / 10) : 0;
        const expandR = baseR + heaveT * (3.2 + hash01(i * 31) * 4.5);
        const yArc = activeBlast
          ? Math.max(0.18, Math.sin(Math.min(1, post / 24) * Math.PI) * (1.8 + hash01(i * 41) * 4.8) + 0.25)
          : 0.08 + hash01(i * 19) * 0.14;
        pos.set(Math.cos(ang) * expandR, yArc, 9.0 + Math.sin(ang) * expandR);
        quat.setFromAxisAngle(
          new Vector3(Math.cos(i), 0.3, Math.sin(i)).normalize(),
          (activeBlast ? post * 0.12 : 0) + 0.35 + hash01(i * 59) * 0.8,
        );
        const s = 0.75 + hash01(i * 67) * 1.45;
        scale.set(s, s * 0.85, s * 1.15);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      } else {
        // Last 8: Dynamic dark shattered rock silhouettes flying past screen edges on Shot 6 contact (f=156..168)
        const j = i - 32;
        if (!activeBlast || frame > 170) {
          m4.makeScale(0, 0, 0);
          mesh.setMatrixAt(i, m4);
          continue;
        }
        const u = Math.min(1, (frame - 156) / 12);
        const sideSign = j % 2 === 0 ? -1 : 1;
        const spreadX = sideSign * (2.6 + (j % 4) * 1.35 + u * 2.4);
        const flyY = 1.9 + (j % 3) * 1.45 + u * 2.2;
        const flyZ = 8.4 - u * (4.6 + (j % 2) * 1.2);
        pos.set(spreadX, flyY, flyZ);
        quat.setFromAxisAngle(new Vector3(0.8, j * 0.4, 0.5).normalize(), tSec * 4.2 + j);
        const s = 0.65 + hash01(j * 97) * 0.65;
        scale.set(s, s * 0.68, s * 1.1);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, tSec, blockoutOnly]);

  // Distant falling fiery meteor debris streaks across Shot 5..7 (initialized in useLayoutEffect)
  useLayoutEffect(() => {
    const mesh = streakInstancedRef.current;
    if (!mesh) return;
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    const active = !blockoutOnly && frame >= 110 && frame <= 190;

    if (!active) {
      const zero = new Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < STREAK_COUNT; i++) mesh.setMatrixAt(i, zero);
      mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    const baseQuat = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.14);
    for (let i = 0; i < STREAK_COUNT; i++) {
      const cycle = ((tSec * (1.2 + hash01(i * 19) * 0.9) + hash01(i * 31)) % 1.0);
      const sx = (hash01(i * 41) - 0.5) * 32;
      const sz = 6 + hash01(i * 53) * 18;
      const sy = 25 - cycle * 26;
      pos.set(sx, sy, sz);
      scale.set(1, 0.8 + hash01(i * 71) * 1.4, 1);
      m4.compose(pos, baseQuat, scale);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, tSec, blockoutOnly]);

  // Cloud vortex visibility & spin (Shots 4 & 5: tearing celestial sky ring above battlefield)
  const cloudRingIntensity =
    frame < 62
      ? 0.25
      : frame < 112
        ? 0.35 + ((frame - 62) / 50) * 0.65
        : frame < 156
          ? 0.95
          : Math.max(0.2, 0.95 - (frame - 156) / 36);

  // Colossal Sky Solar Beam (Shot 5 start: f=113..128)
  const beamAlpha =
    !blockoutOnly && frame >= 112 && frame <= 128
      ? Math.sin(Math.min(1, (frame - 112) / 16) * Math.PI)
      : 0;

  // Colossal Impact Spikes & Ground Flash (Shot 6: f=156..168)
  const colossalPost = frame - 156;
  const colossalFlash =
    !blockoutOnly && frame >= 156 && frame <= 167
      ? Math.exp(-colossalPost * 0.22)
      : 0;

  // Radial Shockwave Dome & Mushroom Plume (Shot 7: f=162..203)
  const shockPost = Math.max(0, frame - 161);
  const shockActive = !blockoutOnly && frame >= 161;
  const shockProgress = Math.min(1, shockPost / 38);
  const shockFade = frame < 185 ? 1 : Math.max(0.18, 1 - (frame - 185) / 22);

  // Meteor directional light tracks approaching barrage / colossal meteor
  const meteorLightY = frame >= 146 && frame <= 160 ? 26 - ((frame - 146) / 14) * 20 : 24;
  const meteorLightIntensity =
    frame >= 94 && frame <= 168 ? 2.4 + Math.sin(tSec * 5) * 0.3 : 1.1;

  const craterHeat = frame >= 156 ? Math.max(0.45, 1.0 - (frame - 156) / 55) : frame >= 115 ? 0.35 : 0.12;

  return (
    <group name="apocalyptic-sky-and-impact">
      {/* === 1. APOCALYPTIC SKY DOME & LIGHTING === */}
      <mesh geometry={geos.skyDome}>
        <meshBasicMaterial vertexColors side={DoubleSide} depthWrite={false} />
      </mesh>
      <fogExp2 attach="fog" args={['#26070a', blockoutOnly ? 0.008 : 0.017 + colossalFlash * 0.014]} />

      <ambientLight intensity={blockoutOnly ? 0.85 : 0.56} color="#ffd0b8" />
      <directionalLight
        position={[-6, meteorLightY, -4]}
        intensity={meteorLightIntensity}
        color="#ffaa5c"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      {/* Front-right hero key light so Khaslana's silver hair, gold eyes & ivory chest read crisply */}
      <directionalLight position={[3.2, 4.6, 6.2]} intensity={1.38} color="#ffe3c2" />
      <pointLight position={[0, 2.9, 2.2]} intensity={3.8} distance={9} color="#ffd59e" />
      {/* Warm molten up-bounce lighting Khaslana & rock undersides from crater / vortex */}
      <pointLight
        position={[0, 2.5, 9.0]}
        intensity={frame >= 156 ? 14 * craterHeat : frame >= 113 ? 7 : 2}
        distance={26}
        color="#ff7a24"
      />
      <pointLight position={[0, 24, 8.5]} intensity={10 * cloudRingIntensity} distance={34} color="#ffae3d" />

      {/* === 2. RUINED DARK-FANTASY BATTLEFIELD ARENA === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 6]} receiveShadow>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial color="#1a0e12" roughness={0.92} metalness={0.08} />
      </mesh>

      {/* Glowing ground fissure veins intensifying with crater damage */}
      {GROUND_CRACKS.map((c, idx) => (
        <mesh
          key={`ground-crack-${idx}`}
          position={[c.pos[0], c.pos[1], c.pos[2]]}
          rotation={[-Math.PI / 2, 0, c.rotY]}
        >
          <planeGeometry args={[c.width * (1 + craterHeat), c.len]} />
          <meshStandardMaterial
            color="#ff9124"
            emissive="#ff5e12"
            emissiveIntensity={0.45 + craterHeat * 1.4}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Molten impact crater ring etched around ground zero on colossal impact */}
      {frame >= 156 && (
        <mesh position={[0, 0.025, 9.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.2, Math.min(11.5, 3.0 + colossalPost * 0.75), 32]} />
          <meshBasicMaterial
            color="#ff8c1a"
            transparent
            opacity={0.72 * craterHeat}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Horizon ruined monolith silhouettes framing the arena sightlines */}
      {ARENA_PILLARS.map(([x, y, z, w, h, d, tilt], i) => (
        <mesh key={`monolith-${i}`} position={[x, y, z]} rotation={[0.06, i * 0.4, tilt]} castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#160b0f" roughness={0.95} />
        </mesh>
      ))}

      {/* 3 Target Tide Enemy Voxel Guards */}
      {enemyPoses.map((ePose, i) => (
        <VoxelTargetEnemy key={`enemy-${i}`} pose={ePose} idx={i} />
      ))}

      {/* === 3. PARTED STORM CLOUD VORTEX RING & SOLAR EYE (Shots 4 & 5) === */}
      <group position={[0, 23.5, 8.6]} rotation={[0, tSec * 0.24, 0]}>
        {Array.from({length: CLOUD_BILLOWS}, (_, i) => {
          const ang = (i / CLOUD_BILLOWS) * Math.PI * 2;
          const rOuter = 11.8 + (i % 3) * 1.8;
          const rInner = 8.4 + (i % 2) * 1.1;
          return (
            <group key={`cloud-${i}`} rotation={[0, ang, 0]}>
              {/* Dark outer storm cloud mass */}
              <mesh
                position={[rOuter, (i % 3) * 0.9 - 0.8, 0]}
                scale={[2.6, 1.35, 3.2]}
                geometry={geos.cloudChunk}
              >
                <meshStandardMaterial
                  color="#240b14"
                  emissive="#4a1114"
                  emissiveIntensity={0.4 * cloudRingIntensity}
                  roughness={0.9}
                  flatShading
                />
              </mesh>
              {/* Inner glowing gold-lit vortex cloud rim */}
              <mesh
                position={[rInner, -0.4, 0]}
                scale={[1.8, 0.95, 2.2]}
                geometry={geos.cloudChunk}
              >
                <meshStandardMaterial
                  color="#c95a16"
                  emissive="#ff9f24"
                  emissiveIntensity={(blockoutOnly ? 0.55 : 1.15) * cloudRingIntensity}
                  roughness={0.7}
                  flatShading
                />
              </mesh>
            </group>
          );
        })}

        {/* Swirling solar crack web inside the parted vortex eye */}
        {!blockoutOnly && cloudRingIntensity > 0.3 && (
          <group position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, tSec * 0.4]}>
            <mesh>
              <ringGeometry args={[2.5, 8.8, 28]} />
              <meshBasicMaterial
                color="#ff7a18"
                transparent
                opacity={0.26 * cloudRingIntensity}
                blending={AdditiveBlending}
                side={DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {[0, 1, 2, 3, 4].map((k) => (
              <mesh key={`vortex-crack-${k}`} rotation={[0, 0, (k * Math.PI) / 5 + 0.3]} position={[0, 0, -0.05]}>
                <planeGeometry args={[0.35, 13.5]} />
                <meshBasicMaterial
                  color="#ffd966"
                  transparent
                  opacity={0.34 * cloudRingIntensity}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      {/* === 4. DISTANT FALLING METEOR STREAKS (InstancedMesh) === */}
      <instancedMesh ref={streakInstancedRef} args={[undefined, undefined, STREAK_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.03, 0.09, 2.2, 5]} />
        <meshBasicMaterial
          color="#ffb347"
          transparent
          opacity={0.55}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* === 5. DISPLACED BASALT FLOOR SLABS & FOREGROUND SHATTERED ROCKS === */}
      <instancedMesh
        ref={slabInstancedRef}
        args={[geos.slab, undefined, SLAB_COUNT]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <meshStandardMaterial color="#1f1417" roughness={0.88} flatShading />
      </instancedMesh>

      {/* === 6. SYNCHRONIZED VFX IMPACTS (Skipped in Stage B/C blockoutOnly mode) === */}
      {!blockoutOnly && (
        <>
          {/* Shot 5 Central Vertical Solar Beam */}
          {beamAlpha > 0.02 && (
            <group position={[0, 11.5, 9.0]}>
              <mesh>
                <cylinderGeometry args={[0.55, 1.35, 24, 12, 1, true]} />
                <meshBasicMaterial
                  color="#fff3b0"
                  transparent
                  opacity={0.58 * beamAlpha}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh>
                <cylinderGeometry args={[1.45, 2.8, 24, 12, 1, true]} />
                <meshBasicMaterial
                  color="#ff6a14"
                  transparent
                  opacity={0.34 * beamAlpha}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}

          {/* Shot 5 Barrage Sequential Ground Explosions */}
          {STARDEATH_IMPACT_EVENTS.filter((e) => !e.isColossal).map((evt) => {
            const dt = frame - evt.impactFrame;
            if (dt < 0 || dt > 14) return null;
            const u = dt / 14;
            const ringR = evt.radius * (1.0 + u * 3.8);
            const fade = Math.max(0, 1 - u);
            return (
              <group key={`burst-${evt.id}`} position={[evt.pos[0], 0.1, evt.pos[2]]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[ringR * 0.65, ringR, 20]} />
                  <meshBasicMaterial
                    color="#ffae38"
                    transparent
                    opacity={0.55 * fade}
                    blending={AdditiveBlending}
                    side={DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                <mesh position={[0, u * 2.8, 0]} scale={[1 + u * 0.9, 1 + u * 2.1, 1 + u * 0.9]}>
                  <icosahedronGeometry args={[evt.radius * 0.95, 1]} />
                  <meshBasicMaterial
                    color="#ff5e12"
                    transparent
                    opacity={0.38 * fade}
                    blending={AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            );
          })}

          {/* Shot 6 Colossal Impact Diagonal Plasma Spikes & Core Flare (f=156..167) */}
          {colossalFlash > 0.03 && (
            <group position={[0, 1.4, 9.0]}>
              {[-0.65, -0.32, 0.0, 0.34, 0.68].map((tilt, i) => (
                <mesh
                  key={`impact-spike-${i}`}
                  position={[tilt * 4.5, 5.2 + colossalPost * 0.6, 0]}
                  rotation={[0.08 * (i - 2), 0, -tilt]}
                >
                  <coneGeometry args={[1.35 + (i % 2) * 0.5, 14 + colossalPost * 1.1, 8, 1, true]} />
                  <meshBasicMaterial
                    color={i % 2 === 0 ? '#ffe680' : '#ff6f1a'}
                    transparent
                    opacity={0.44 * colossalFlash}
                    blending={AdditiveBlending}
                    side={DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              ))}
              {/* Core fiery globe (non-full-screen, grounded at impact center) */}
              <mesh scale={[1 + colossalPost * 0.55, 1 + colossalPost * 0.45, 1 + colossalPost * 0.55]}>
                <icosahedronGeometry args={[4.4, 2]} />
                <meshBasicMaterial
                  color="#ffb838"
                  transparent
                  opacity={0.42 * colossalFlash}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}

          {/* Shot 7 Colossal Radial Shockwave Dome & Inverted Fiery Mushroom Plume (f=161..203) */}
          {shockActive && (
            <group position={[0, 0.25, 9.0]}>
              {/* Rapidly expanding radial shockwave disc along arena floor */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}>
                <ringGeometry args={[3.5 + shockProgress * 11, 6.2 + shockProgress * 18, 36]} />
                <meshBasicMaterial
                  color="#ffae33"
                  transparent
                  opacity={0.48 * shockFade}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>

              {/* Incandescent fiery dome hemisphere over ground zero */}
              <mesh
                position={[0, 0.4, 0]}
                scale={[6.5 + shockProgress * 13.5, 3.6 + shockProgress * 4.2, 6.5 + shockProgress * 13.5]}
              >
                <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                <meshBasicMaterial
                  color="#ff6e14"
                  transparent
                  opacity={0.30 * shockFade}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>

              {/* Towering dark crimson-lit ash canopy (Reference Frame 12 dramatic mushroom cloud!) */}
              <group position={[0, 4.2 + shockProgress * 4.2, 0]} rotation={[0, tSec * 0.15, 0]}>
                {Array.from({length: 12}, (_, i) => {
                  const ang = (i / 12) * Math.PI * 2;
                  const rad = 5.4 + shockProgress * 8.2;
                  return (
                    <mesh
                      key={`canopy-${i}`}
                      position={[Math.cos(ang) * rad, (i % 3) * 0.85, Math.sin(ang) * rad]}
                      scale={[4.2 + shockProgress * 2.0, 2.2, 4.2 + shockProgress * 2.0]}
                      geometry={geos.cloudChunk}
                    >
                      <meshStandardMaterial
                        color="#3b1114"
                        emissive="#c94614"
                        emissiveIntensity={0.65 * shockFade}
                        roughness={0.92}
                        transparent
                        opacity={0.86 * shockFade}
                        flatShading
                      />
                    </mesh>
                  );
                })}
              </group>
            </group>
          )}
        </>
      )}
    </group>
  );
};
