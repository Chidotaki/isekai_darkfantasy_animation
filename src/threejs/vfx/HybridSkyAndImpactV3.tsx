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
import {STARDEATH_V3_IMPACTS, type V3MeteorImpactEvent} from './HybridMeteorSystemV3';
import {PixelFxSprite} from './PixelFxSprite';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

/** Smooth vertical crimson-obsidian apocalyptic sky dome that reacts slightly to impact lighting. */
function createApocalypticSkyDome(): SphereGeometry {
  const geo = new SphereGeometry(95, 24, 16);
  const pos = geo.attributes.position as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cZenith = new Color('#080104');
  const cMid = new Color('#30070c');
  const cHorizon = new Color('#6e1b10');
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

function createShatteredSlabGeometry(): BufferGeometry {
  const geo = new IcosahedronGeometry(0.68, 1);
  const pos = geo.attributes.position as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const stretch = 1 + 0.30 * Math.sin(x * 3.1 + z * 2.4);
    pos.setXYZ(i, x * 1.38 * stretch, y * 0.46, z * 1.18);
  }
  pos.needsUpdate = true;
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

const SLAB_COUNT = 48;
const STREAK_COUNT = 40;
const STORM_CLOUDS = 24;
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
  {pos: [0, 0.018, 9.0], rotY: 0.2, len: 16, width: 0.24},
  {pos: [0, 0.018, 9.0], rotY: 1.05, len: 14, width: 0.20},
  {pos: [0, 0.018, 9.0], rotY: 2.15, len: 15, width: 0.22},
  {pos: [-2.6, 0.018, 7.2], rotY: -0.65, len: 9.5, width: 0.16},
  {pos: [2.8, 0.018, 10.6], rotY: 0.78, len: 10.0, width: 0.16},
  {pos: [0, 0.018, 3.2], rotY: 0.05, len: 11.5, width: 0.18},
] as const;

const VoxelTargetEnemy: React.FC<{pose: MinecraftCharacterPose; idx: number}> = ({pose, idx}) => {
  const pelvisY = 12 * MC_PX + pose.pelvisOffsetY;
  return (
    <group
      name={`stardeath-enemy-${idx}`}
      position={[pose.root[0], pose.root[1], pose.root[2]]}
      rotation={[0, pose.yaw, 0]}
    >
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

      <group position={[0, pelvisY, 0]} rotation={[pose.torso[0], pose.torso[1], pose.torso[2]]}>
        <mesh position={[0, 6 * MC_PX, 0]} castShadow>
          <boxGeometry args={[8 * MC_PX, 12 * MC_PX, 4 * MC_PX]} />
          <meshStandardMaterial color="#211d2e" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, 7 * MC_PX, 2.1 * MC_PX]}>
          <boxGeometry args={[2 * MC_PX, 4 * MC_PX, 0.02]} />
          <meshStandardMaterial color="#d94238" emissive="#8f1d18" emissiveIntensity={0.7} />
        </mesh>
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
        <group position={[0, 12 * MC_PX - 0.004, 0]} rotation={[pose.head[0], pose.head[1], pose.head[2]]}>
          <mesh position={[0, 4 * MC_PX, 0]} castShadow>
            <boxGeometry args={[8 * MC_PX, 8 * MC_PX, 8 * MC_PX]} />
            <meshStandardMaterial color="#2a243b" roughness={0.55} />
          </mesh>
          <mesh position={[0, 4.2 * MC_PX, 4.05 * MC_PX]}>
            <boxGeometry args={[5.5 * MC_PX, 1.1 * MC_PX, 0.02]} />
            <meshStandardMaterial color="#ff5c45" emissive="#d92b1e" emissiveIntensity={1.1} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export type ApocalypticPortalV3Props = {
  readonly frame: number;
  readonly fps?: number;
  readonly position?: readonly [number, number, number];
  readonly cloudGeometry: BufferGeometry;
};

/**
 * Reusable PixelFX Hybrid Apocalyptic Sky Portal.
 * Combines a dark 3D parted storm-cloud collar with counter-rotating `phainon-sky-portal-v3`
 * crimson-gold spiral rifts and an emergent `phainon-solar-core-v3` newborn sun eye.
 */
export const ApocalypticPortalV3: React.FC<ApocalypticPortalV3Props> = ({
  frame,
  fps = 30,
  position = [0, 23.5, 8.6],
  cloudGeometry,
}) => {
  const tSec = frame / fps;
  const openScale = 0.35 + 0.65 * smoothstep(56, 86, frame);
  const closeFade = frame < 150 ? 1 : Math.max(0.18, 1 - (frame - 150) / 42);
  const solarCoreOpacity =
    smoothstep(74, 90, frame) * (1 - smoothstep(118, 146, frame)) * 0.85;

  return (
    <group name="apocalyptic-portal-v3" position={[position[0], position[1], position[2]]}>
      {/* Sculpted dark storm-cloud ring framing the luminous PixelFX rift (no yellow donut ring) */}
      <group rotation={[0, tSec * 0.18, 0]} scale={[openScale, 1, openScale]}>
        {Array.from({length: STORM_CLOUDS}, (_, i) => {
          const ang = (i / STORM_CLOUDS) * Math.PI * 2;
          const rad = 12.6 + (i % 3) * 1.9;
          return (
            <group key={`storm-cloud-${i}`} rotation={[0, ang, 0]}>
              <mesh
                position={[rad, (i % 3) * 0.85 - 0.6, 0]}
                scale={[2.8, 1.35, 3.4]}
                geometry={cloudGeometry}
              >
                <meshStandardMaterial
                  color="#160509"
                  emissive="#4a1114"
                  emissiveIntensity={0.35 * closeFade}
                  roughness={0.94}
                  flatShading
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Primary Outer Apocalyptic Crimson-Gold Vortex Plane */}
      {frame >= 54 && (
        <PixelFxSprite
          effectId="phainon-sky-portal-v3"
          frame={frame}
          fps={fps}
          orientation="world"
          worldHeight={28 * openScale}
          position={[0, 0, 0]}
          rotation={[Math.PI / 2, 0, tSec * 0.22]}
          opacity={0.95 * closeFade}
          renderOrder={2}
        />
      )}

      {/* Recessed Counter-Rotating Inner Portal Depth Layer */}
      {frame >= 62 && (
        <PixelFxSprite
          effectId="phainon-sky-portal-v3"
          frame={frame + 12}
          fps={fps}
          orientation="world"
          worldHeight={18.5 * openScale}
          position={[0, -0.55, 0]}
          rotation={[Math.PI / 2, 0, -tSec * 0.36]}
          opacity={0.78 * closeFade}
          additive
          tint="#ffd066"
          renderOrder={3}
        />
      )}

      {/* Shot 4 Newborn Sunburst Eye Illuminating the Rift Center */}
      {solarCoreOpacity > 0.02 && (
        <PixelFxSprite
          effectId="phainon-solar-core-v3"
          frame={frame}
          fps={fps}
          orientation="world"
          worldHeight={16 * openScale}
          position={[0, -0.85, 0]}
          rotation={[Math.PI / 2, 0, tSec * 0.15]}
          opacity={solarCoreOpacity}
          additive
          renderOrder={3}
        />
      )}
    </group>
  );
};

export type HybridImpactExplosionProps = {
  readonly event: V3MeteorImpactEvent;
  readonly frame: number;
  readonly fps?: number;
};

/**
 * Reusable Layered PixelFX + 3D Ground Explosion for barrage & colossal meteor collisions.
 */
export const HybridImpactExplosion: React.FC<HybridImpactExplosionProps> = ({
  event,
  frame,
  fps = 30,
}) => {
  const dt = frame - event.impactFrame;

  if (event.isColossal) {
    // Phase B/C/D for Colossal Impact at f=156..203
    if (dt < 0) return null;
    const shockProgress = Math.min(1, dt / 40);
    const craterHeat = Math.max(0.35, 1 - dt / 58);
    const ringFade = dt < 28 ? 1 : Math.max(0, 1 - (dt - 28) / 18);

    const craterR = Math.min(8.4, 3.0 + shockProgress * 6.4);

    return (
      <group position={[event.pos[0], 0, event.pos[2]]}>
        {/* Ground-level dark volcanic crater pit disc + tight molten crater-lip glow (no flat tan carpet!) */}
        <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[craterR, 32]} />
          <meshBasicMaterial color="#080305" />
        </mesh>
        <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(2.0, craterR - 0.9), craterR + 0.45, 36]} />
          <meshBasicMaterial
            color="#ff5a14"
            transparent
            opacity={0.46 * craterHeat}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Ground-hugging horizontal shockwave ripple (thin crisp band, clears quickly before aftermath) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
          <ringGeometry args={[3.4 + shockProgress * 12.0, 4.4 + shockProgress * 13.5, 36]} />
          <meshBasicMaterial
            color="#ffba42"
            transparent
            opacity={0.36 * ringFade}
            blending={AdditiveBlending}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Layer 1: Phase B Collision Shock Crest & Cracks (`phainon-ground-slam-v3`) */}
        <PixelFxSprite
          effectId="phainon-ground-slam-v3"
          frame={frame}
          fps={fps}
          startFrame={event.impactFrame}
          playbackSpeed={1.25}
          orientation="cylindrical-billboard"
          worldHeight={18.0}
          position={[0, 0, 0]}
          opacity={0.96}
          renderOrder={5}
        />

        {/* Layer 2: Phase C/D Towering Colossal Blast & Smoke Column (`big-explosion`) */}
        <PixelFxSprite
          effectId="big-explosion"
          frame={frame}
          fps={fps}
          startFrame={event.impactFrame}
          playbackSpeed={1.35}
          orientation="cylindrical-billboard"
          worldHeight={19.0}
          position={[0, 0, -0.3]}
          opacity={0.98}
          renderOrder={6}
        />

        {/* Secondary Depth-Offset Blast Lobe for 3D Volcanic Plume Volume */}
        <PixelFxSprite
          effectId="big-explosion"
          frame={frame}
          fps={fps}
          startFrame={event.impactFrame + 1}
          playbackSpeed={1.35}
          orientation="cylindrical-billboard"
          worldHeight={14.5}
          position={[1.1, 0, 1.4]}
          opacity={0.74}
          renderOrder={5}
        />
      </group>
    );
  }

  // Barrage Impact Event: grounded PixelFX small-explosion + glowing persistent crater scorch
  if (dt < 0) return null;
  const scorchFade = Math.max(0.22, 1 - dt / 48);

  return (
    <group position={[event.pos[0], 0, event.pos[2]]}>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[event.radius * 1.15, 20]} />
        <meshStandardMaterial
          color="#120507"
          emissive="#8c2608"
          emissiveIntensity={0.75 * scorchFade}
          roughness={0.95}
        />
      </mesh>
      <PixelFxSprite
        effectId="phainon-barrage-blast-v3"
        frame={frame}
        fps={fps}
        startFrame={event.impactFrame}
        playbackSpeed={1.2}
        orientation="cylindrical-billboard"
        worldHeight={6.6 + event.radius * 2.2}
        position={[0, 0, 0]}
        opacity={0.95}
        renderOrder={5}
      />
    </group>
  );
};

export type HybridSkyAndImpactV3Props = {
  readonly frame: number;
  readonly fps?: number;
  readonly enemyPoses: readonly MinecraftCharacterPose[];
};

export const HybridSkyAndImpactV3: React.FC<HybridSkyAndImpactV3Props> = ({
  frame,
  fps = 30,
  enemyPoses,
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

  // Displaced jagged 3D crater slabs & permanent shattered rim (initialized cleanly in useLayoutEffect)
  useLayoutEffect(() => {
    const mesh = slabInstancedRef.current;
    if (!mesh) return;
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();

    const preTremble = frame >= 149 && frame < 156 ? Math.sin((frame - 149) * 2.4) * 0.08 : 0;
    const post = Math.max(0, frame - 156);
    const activeBlast = frame >= 156;

    for (let i = 0; i < SLAB_COUNT; i++) {
      if (i < 36) {
        // Arena crater rim slabs that heave violently outward & settle permanently tilted around z=9.0
        const ang = (i / 36) * Math.PI * 2 + hash01(i * 17) * 0.22;
        const isCameraFacingArc = Math.sin(ang) < -0.25;
        const baseR = 3.8 + (i % 4) * 1.15 + hash01(i * 23) * 0.75;
        const heaveT = activeBlast ? Math.min(1, post / 10) : 0;
        const maxExpand = isCameraFacingArc ? 1.4 + hash01(i * 31) * 1.1 : 2.6 + hash01(i * 31) * 3.0;
        const settleR = Math.min(isCameraFacingArc ? 8.6 : 12.2, baseR + heaveT * maxExpand);
        const liftAmp = isCameraFacingArc ? 0.5 + hash01(i * 41) * 0.75 : 1.8 + hash01(i * 41) * 3.4;
        const blastLift =
          activeBlast && post < 24
            ? Math.sin((post / 24) * Math.PI) * liftAmp
            : 0;
        const permanentRimY = activeBlast ? 0.24 + hash01(i * 19) * 0.28 : 0.08 + hash01(i * 19) * 0.12 + preTremble;

        pos.set(Math.cos(ang) * settleR, Math.max(0.12, permanentRimY + blastLift), 9.0 + Math.sin(ang) * settleR);
        quat.setFromAxisAngle(
          new Vector3(Math.cos(i), 0.3, Math.sin(i)).normalize(),
          (activeBlast ? Math.min(1.1, post * 0.08) : 0) + 0.35 + hash01(i * 59) * 0.85,
        );
        const s = (isCameraFacingArc ? 0.55 : 0.72) + hash01(i * 67) * (isCameraFacingArc ? 0.45 : 1.05);
        scale.set(s, s * 0.82, s * 1.12);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      } else {
        // 12 outer flank shattered basalt silhouettes flying outward laterally (keeps front camera lane clear)
        const j = i - 36;
        if (!activeBlast || frame > 172) {
          m4.makeScale(0, 0, 0);
          mesh.setMatrixAt(i, m4);
          continue;
        }
        const u = Math.min(1, post / 14);
        const sideSign = j % 2 === 0 ? -1 : 1;
        pos.set(
          sideSign * (5.2 + (j % 4) * 1.6 + u * 3.8),
          1.4 + (j % 3) * 1.15 + u * 2.2,
          9.0 + (j % 3 - 0.5) * 2.4,
        );
        quat.setFromAxisAngle(new Vector3(0.8, j * 0.4, 0.5).normalize(), tSec * 4.5 + j);
        const s = 0.48 + hash01(j * 97) * 0.52;
        scale.set(s, s * 0.68, s * 1.1);
        m4.compose(pos, quat, scale);
        mesh.setMatrixAt(i, m4);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, tSec]);

  // Distant atmospheric falling ember streaks (Shots 5-7)
  useLayoutEffect(() => {
    const mesh = streakInstancedRef.current;
    if (!mesh) return;
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scale = new Vector3();
    const active = frame >= 112 && frame <= 192;

    if (!active) {
      const zero = new Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < STREAK_COUNT; i++) mesh.setMatrixAt(i, zero);
      mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    const baseQuat = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.14);
    for (let i = 0; i < STREAK_COUNT; i++) {
      const cycle = ((tSec * (1.2 + hash01(i * 19) * 0.9) + hash01(i * 31)) % 1.0);
      pos.set(
        (hash01(i * 41) - 0.5) * 32,
        25 - cycle * 26,
        6 + hash01(i * 53) * 18,
      );
      scale.set(1, 0.8 + hash01(i * 71) * 1.4, 1);
      m4.compose(pos, baseQuat, scale);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, tSec]);

  // === CONTROLLED DYNAMIC LIGHTING PROGRESSION ===
  // 1. Dark brooding anticipation (Shots 1-2) -> 2. Rising portal glow (Shots 3-4)
  // 3. Meteor exposure (Shots 5-6 pre) -> 4. Decisive Impact Peak (f=156..162) -> 5. Dust aftermath (Shot 7)
  const portalGlow = smoothstep(58, 92, frame) * (1 - smoothstep(148, 192, frame) * 0.75);
  const colossalPost = Math.max(0, frame - 156);
  const impactSpike = frame >= 156 && frame <= 168 ? Math.exp(-colossalPost * 0.30) : 0;
  const meteorExposure =
    frame >= 146 && frame < 156
      ? 1.5 + smoothstep(146, 155, frame) * 1.4
      : frame >= 113 && frame < 146
        ? 1.85 + Math.sin(tSec * 5) * 0.25
        : 0.95;

  const meteorLightY = frame >= 146 && frame <= 156 ? 24 - ((frame - 146) / 10) * 18 : 24;
  const craterHeat =
    frame >= 156
      ? Math.max(0.40, 1.0 - (frame - 156) / 58)
      : frame >= 146
        ? 0.35 + ((frame - 146) / 10) * 0.55
        : frame >= 115
          ? 0.35
          : 0.12;
  const aftermathDustFog = frame >= 162 ? smoothstep(162, 185, frame) * 0.008 : 0;

  return (
    <group name="hybrid-sky-and-impact-v3">
      {/* === 1. SKY DOME & CONTROLLED DYNAMIC LIGHTING === */}
      <mesh geometry={geos.skyDome}>
        <meshBasicMaterial vertexColors side={DoubleSide} depthWrite={false} />
      </mesh>
      <fogExp2 attach="fog" args={['#1d0508', 0.015 + impactSpike * 0.008 + aftermathDustFog]} />

      {/* Restrained ambient preserves shadow contrast during anticipation */}
      <ambientLight intensity={0.42 + portalGlow * 0.14 + impactSpike * 0.25} color="#ffd0b8" />

      {/* Meteor-tracked key/sun directional light */}
      <directionalLight
        position={[-6, meteorLightY, -4]}
        intensity={meteorExposure + impactSpike * 1.6}
        color="#ffaa5c"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      {/* Crisp hero key on Khaslana's face, hair & V2 wings/sword */}
      <directionalLight position={[3.2, 4.6, 6.2]} intensity={1.32} color="#ffe3c2" />
      <pointLight position={[0, 2.9, 2.2]} intensity={3.2 + portalGlow * 1.0} distance={9} color="#ffd59e" />

      {/* Crater / Collision point light peaking decisively at f=156 */}
      <pointLight
        position={[0, 3.0, 9.0]}
        intensity={frame >= 156 ? 10 * craterHeat + 20 * impactSpike : frame >= 113 ? 6 + meteorExposure * 1.5 : 1.5}
        distance={30}
        color={impactSpike > 0.4 ? '#ffe088' : '#ff7a24'}
      />

      {/* Overhead sky portal illumination */}
      <pointLight position={[0, 23, 8.6]} intensity={2 + 11 * portalGlow} distance={36} color="#ffae3d" />

      {/* === 2. RUINED DARK-FANTASY BATTLEFIELD ARENA === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 6]} receiveShadow>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial color="#160a0e" roughness={0.94} metalness={0.06} />
      </mesh>

      {GROUND_CRACKS.map((c, idx) => (
        <mesh
          key={`ground-crack-${idx}`}
          position={[c.pos[0], c.pos[1], c.pos[2]]}
          rotation={[-Math.PI / 2, 0, c.rotY]}
        >
          <planeGeometry args={[c.width * (0.9 + craterHeat * 1.25), c.len]} />
          <meshStandardMaterial
            color="#ff9124"
            emissive="#ff5e12"
            emissiveIntensity={0.35 + craterHeat * 1.65 + impactSpike * 1.4}
            roughness={0.4}
          />
        </mesh>
      ))}

      {ARENA_PILLARS.map(([x, y, z, w, h, d, tilt], i) => (
        <mesh key={`monolith-${i}`} position={[x, y, z]} rotation={[0.06, i * 0.4, tilt]} castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#14090d" roughness={0.95} />
        </mesh>
      ))}

      {enemyPoses.map((ePose, i) => (
        <VoxelTargetEnemy key={`enemy-${i}`} pose={ePose} idx={i} />
      ))}

      {/* === 3. PIXELFX HYBRID APOCALYPTIC SKY PORTAL === */}
      <ApocalypticPortalV3 frame={frame} fps={fps} cloudGeometry={geos.cloudChunk} />

      {/* === 4. DISTANT FALLING METEOR STREAKS === */}
      <instancedMesh ref={streakInstancedRef} args={[undefined, undefined, STREAK_COUNT]} frustumCulled={false}>
        <cylinderGeometry args={[0.025, 0.08, 2.2, 5]} />
        <meshBasicMaterial
          color="#ffb347"
          transparent
          opacity={0.50}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* === 5. PERMANENTLY SHATTERED CRATER BASALT SLABS === */}
      <instancedMesh
        ref={slabInstancedRef}
        args={[geos.slab, undefined, SLAB_COUNT]}
        castShadow
        receiveShadow
        frustumCulled={false}
      >
        <meshStandardMaterial color="#1d1115" roughness={0.90} flatShading />
      </instancedMesh>

      {/* === 6. LAYERED PIXELFX + 3D METEOR IMPACTS === */}
      {STARDEATH_V3_IMPACTS.map((evt) => (
        <HybridImpactExplosion key={evt.id} event={evt} frame={frame} fps={fps} />
      ))}
    </group>
  );
};
