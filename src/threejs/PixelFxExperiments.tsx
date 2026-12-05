import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  TubeGeometry,
  Vector3,
} from 'three';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import type {MinecraftCharacterPose, Vec3} from './characterV1';
import {evaluateFaceState} from './animation/facialExpressions';
import {PixelFxSprite} from './vfx/PixelFxSprite';

export type VfxCompareMode = 'original-3d' | 'pixelfx' | 'hybrid';
export type ExperimentScenario = 'meteor' | 'explosion' | 'water';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

/** Procedural irregular rocky basalt boulder with recessed molten cracks (reuses Phase 10 standard). */
function createMeteorRockGeometry(seed: number, radius: number, detail = 2): BufferGeometry {
  const geo = new IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as BufferAttribute;
  const disp = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;
    const wave =
      Math.sin(nx * 3.6 + seed) * Math.cos(ny * 3.2 - seed * 2.1) * Math.sin(nz * 3.0 + seed * 1.4);
    const crack = Math.abs(Math.sin(nx * 4.4 + ny * 3.0 + seed) + Math.cos(nz * 4.5 - ny * 2.4));
    const d = 0.24 * wave + (crack < 0.36 ? -(0.36 - crack) * 0.32 : 0);
    disp[i] = d;
    const s = Math.max(0.65, 1 + d) * (1 + 0.12 * nx * ny);
    pos.setXYZ(i, nx * radius * s, ny * radius * s, nz * radius * s);
  }
  pos.needsUpdate = true;

  const flat = geo.index ? geo.toNonIndexed() : geo;
  flat.computeVertexNormals();
  const fPos = flat.attributes.position as BufferAttribute;
  const cols = new Float32Array(fPos.count * 3);
  const cDark = new Color('#140d14');
  const cMid = new Color('#2c181a');
  const cHot = new Color('#ff921c');
  const tmp = new Color();

  for (let i = 0; i < fPos.count; i++) {
    const r = Math.hypot(fPos.getX(i), fPos.getY(i), fPos.getZ(i)) / radius;
    if (r < 0.86) {
      tmp.copy(cHot);
    } else if (r < 0.96) {
      tmp.copy(cMid).lerp(cHot, 0.35);
    } else {
      tmp.copy(cDark);
    }
    cols[i * 3 + 0] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  flat.setAttribute('color', new BufferAttribute(cols, 3));
  return flat;
}

/** Smooth aqua 3D geometric ribbon used for fair Phase 7–9 Original 3D Water baseline + Hybrid path core. */
function createWaterRibbonGeometry(radiusScale = 1.0): TubeGeometry {
  const curve = new CatmullRomCurve3([
    new Vector3(-1.15, 1.05, 0.15),
    new Vector3(-0.35, 1.55, 0.52),
    new Vector3(0.45, 0.85, -0.28),
    new Vector3(1.35, 1.25, 0.35),
    new Vector3(2.25, 0.72, 0.02),
  ]);
  return new TubeGeometry(curve, 40, 0.09 * radiusScale, 8, false);
}

/** Synchronous camera update in render body so sibling PixelFxSprite billboards align on Frame 0. */
const ExperimentCameraRig = ({
  scenario,
  localTime,
  orbitBoost = 1,
}: {
  scenario: ExperimentScenario;
  localTime: number;
  orbitBoost?: number;
}) => {
  const {camera} = useThree();

  let pos: Vec3 = [0.2, 2.55, 6.2];
  let tgt: Vec3 = [-0.2, 1.2, 0];
  let fov = 44;

  if (scenario === 'meteor') {
    const u = clamp01(localTime / 3.0);
    const az = lerp(-0.24, 0.28 * orbitBoost, u);
    const r = lerp(6.8, 6.1, smoothstep(u));
    pos = [Math.sin(az) * r, lerp(3.05, 2.35, u), Math.cos(az) * r];
    tgt = [lerp(-0.15, 0.35, smoothstep(u)), lerp(1.65, 1.15, smoothstep(u)), 0];
    fov = 45;
  } else if (scenario === 'explosion') {
    const u = clamp01(localTime / 3.0);
    const az = lerp(-0.18, 0.32 * orbitBoost, u);
    const r = lerp(6.2, 6.7, u);
    pos = [Math.sin(az) * r, lerp(2.25, 2.85, u), Math.cos(az) * r];
    tgt = [0.25, lerp(1.15, 1.45, u), 0];
    fov = 45;
  } else {
    // Water cast: front-3/4 azimuth sweep around caster & target to verify billboard/depth integrity
    const u = clamp01(localTime / 3.0);
    const az = lerp(-0.16, 0.42 * orbitBoost, u);
    const r = lerp(5.4, 5.1, u);
    pos = [Math.sin(az) * r, lerp(1.85, 2.15, u), Math.cos(az) * r];
    tgt = [0.35, 1.02, 0];
    fov = 42;
  }

  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
  if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

/** Shared dark-fantasy stone platform + target monolith + casting Minecraft character. */
const StonePlatformAndActors = ({
  scenario,
  localFrame,
  fps,
  highlightColor,
  highlightIntensity,
}: {
  scenario: ExperimentScenario;
  localFrame: number;
  fps: number;
  highlightColor: string;
  highlightIntensity: number;
}) => {
  const t = localFrame / fps;

  // Caster performs a clear anticipation -> forward release -> recovery grounded pose
  const casterPose = useMemo<MinecraftCharacterPose>(() => {
    const castPeak =
      scenario === 'water'
        ? smoothstep(clamp01((t - 0.10) / 0.24)) * (1 - 0.55 * smoothstep(clamp01((t - 1.5) / 1.0)))
        : smoothstep(clamp01((t - 0.05) / 0.25)) * (1 - 0.65 * smoothstep(clamp01((t - 1.2) / 1.0)));
    return {
      root: [-1.75, 0, scenario === 'water' ? 0.05 : -0.35],
      yaw: scenario === 'water' ? Math.PI * 0.48 : Math.PI * 0.38,
      sitBlend: 0,
      pelvisOffsetY: -0.02 * castPeak,
      torso: [0.06 * castPeak, -0.18 * castPeak, 0],
      head: [-0.08 * castPeak, 0.14 * castPeak, 0],
      armR: [-0.45 - 1.15 * castPeak, 0.12, -0.18],
      armL: [-0.30 - 0.85 * castPeak, -0.10, 0.22],
      thighR: [0.08 * castPeak, 0, -0.04],
      thighL: [-0.10 * castPeak, 0, 0.04],
      kneeR: 0.14 * castPeak,
      kneeL: 0.06,
    };
  }, [scenario, t]);

  const faceState = evaluateFaceState({
    character: 'combat-test-caster',
    frame: localFrame,
    fps,
    cues: [{fromFrame: 0, toFrame: 999, preset: 'annoyed', gaze: 'left'}],
  });

  // Target stone monolith recoil on hit
  const hitT = scenario === 'meteor' ? 0.62 : scenario === 'explosion' ? 0.25 : 0.45;
  const hitDt = Math.max(0, t - hitT);
  const recoilTilt = t > hitT ? -Math.sin(Math.min(1, hitDt * 4) * Math.PI) * Math.exp(-hitDt * 2.4) * 0.22 : 0;

  return (
    <group name="stone-platform-stage">
      <color attach="background" args={['#11131c']} />
      <fog attach="fog" args={['#11131c', 12, 34]} />
      <ambientLight intensity={0.65} color="#cbd7ea" />
      <hemisphereLight args={['#8aa8d6', '#1a1d26', 0.65]} />
      <directionalLight
        position={[-4.2, 7.5, 5.2]}
        intensity={1.55}
        color="#f2ebe2"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[4.5, 4.0, -4.5]} intensity={0.75} color="#76b8de" />
      {highlightIntensity > 0.01 && (
        <pointLight
          position={[0.45, 1.35, 0.15]}
          intensity={highlightIntensity}
          distance={12}
          color={highlightColor}
        />
      )}

      {/* Tiered recessed dark-fantasy stone platform */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[9.6, 0.44, 6.4]} />
        <meshStandardMaterial color="#252936" roughness={0.9} metalness={0.08} />
      </mesh>
      <mesh position={[0, -0.52, 0]} receiveShadow>
        <boxGeometry args={[10.8, 0.30, 7.4]} />
        <meshStandardMaterial color="#181b24" roughness={0.94} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.68, 0]}>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color="#0e1017" roughness={0.98} />
      </mesh>

      {/* Recessed stone floor slab grid markings */}
      {[-3.0, -1.5, 0.0, 1.5, 3.0].map((x, idx) => (
        <mesh key={`tile-${idx}`} position={[x, 0.004, 0]} receiveShadow>
          <boxGeometry args={[1.38, 0.008, 4.4]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#2f3545' : '#262b38'} roughness={0.88} />
        </mesh>
      ))}

      {/* Background dark stone ruins pillars */}
      {[
        [-3.8, 2.2, -2.6, 0.72, 4.4],
        [-1.3, 1.7, -2.9, 0.62, 3.4],
        [1.4, 2.0, -2.9, 0.66, 4.0],
        [3.9, 2.4, -2.5, 0.76, 4.8],
      ].map(([x, y, z, w, h], i) => (
        <mesh key={`pillar-${i}`} position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, w]} />
          <meshStandardMaterial color="#1e222e" roughness={0.92} />
        </mesh>
      ))}

      {/* Target Stone Rune Monolith on right (x = +2.35) */}
      <group position={[2.35, 0, 0]} rotation={[0, 0, recoilTilt]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.44, 0.92]} />
          <meshStandardMaterial color="#232836" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 1.15, 0.56]} />
          <meshStandardMaterial color="#2e3445" roughness={0.86} />
        </mesh>
        <mesh position={[-0.29, 0.96, 0]}>
          <boxGeometry args={[0.02, 0.45, 0.24]} />
          <meshStandardMaterial
            color={scenario === 'water' ? '#58e3e6' : '#ffaa38'}
            emissive={scenario === 'water' ? '#24c8d1' : '#e05b14'}
            emissiveIntensity={0.45 + Math.min(1.5, highlightIntensity * 0.25)}
          />
        </mesh>
      </group>

      {/* Isolated Minecraft Test Character */}
      <MinecraftSkinCharacter character="combat-test-caster" pose={casterPose} faceState={faceState} />
    </group>
  );
};

/** Fair Original 3D & Hybrid Meteor Effects at impact center [0.45, 0.02, 0.0]. */
const MeteorVfxLayer = ({
  mode,
  localFrame,
  fps,
}: {
  mode: VfxCompareMode;
  localFrame: number;
  fps: number;
}) => {
  const t = localFrame / fps;
  const HIT_T = 0.62;
  const impactFrame = Math.round(HIT_T * fps); // f ~ 19

  const rockGeo = useMemo(() => createMeteorRockGeometry(17, 0.72, 2), []);
  const shardGeo = useMemo(() => createMeteorRockGeometry(31, 0.14, 0), []);
  useEffect(() => () => {
    rockGeo.dispose();
    shardGeo.dispose();
  }, [rockGeo, shardGeo]);

  const shardRef = useRef<InstancedMesh | null>(null);
  const uFlight = clamp01(t / HIT_T);
  const accel = 0.28 * uFlight + 0.72 * uFlight * uFlight;
  const meteorPos: Vec3 = [lerp(-2.06, 0.45, accel), lerp(3.62, 0.42, accel), lerp(-0.04, 0.0, accel)];
  const postImpact = Math.max(0, t - HIT_T);

  // Initialize & animate 18 flying 3D shards cleanly in useLayoutEffect
  useLayoutEffect(() => {
    const mesh = shardRef.current;
    if (!mesh) return;
    const zero = new Matrix4().makeScale(0, 0, 0);
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const sc = new Vector3();
    const show3dShards = mode === 'original-3d' || mode === 'hybrid';

    for (let i = 0; i < 18; i++) {
      if (!show3dShards || postImpact <= 0 || postImpact > 1.35) {
        mesh.setMatrixAt(i, zero);
        continue;
      }
      const pU = postImpact / 1.35;
      const ang = (i / 18) * Math.PI * 2 + hash01(i * 19);
      const speed = 1.6 + hash01(i * 29) * 2.4;
      const arcY = Math.max(0.08, (2.4 + hash01(i * 37) * 1.6) * Math.sin(pU * Math.PI));
      pos.set(
        0.45 + Math.cos(ang) * speed * pU * 1.4,
        arcY,
        0.0 + Math.sin(ang) * speed * pU * 1.4,
      );
      quat.setFromAxisAngle(new Vector3(Math.cos(i), 1, Math.sin(i)).normalize(), t * 6 + i);
      const s = (0.7 + hash01(i * 43) * 0.8) * (1 - smoothstep((pU - 0.65) / 0.35));
      sc.set(s, s * 0.8, s);
      m4.compose(pos, quat, sc);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [mode, postImpact, t]);

  const boulderVisible = (mode === 'original-3d' || mode === 'hybrid') && t < HIT_T + 0.10;
  const rockFade = t > HIT_T ? Math.max(0.01, 1 - (t - HIT_T) / 0.10) : 1;
  const ringScale = 0.6 + postImpact * 6.5;
  const ringFade = postImpact > 0 && postImpact < 0.7 ? 1 - postImpact / 0.7 : 0;

  return (
    <group name={`meteor-vfx-${mode}`}>
      {/* Substantial 3D irregular rocky meteor core (Original 3D & Hybrid) */}
      {boulderVisible && (
        <group position={meteorPos} scale={[rockFade, rockFade, rockFade]}>
          <mesh geometry={rockGeo} rotation={[t * 3.1, t * 2.4, t * 1.8]} castShadow>
            <meshStandardMaterial
              vertexColors
              roughness={0.86}
              emissive="#ff5912"
              emissiveIntensity={0.22}
              flatShading
            />
          </mesh>
          {/* Original 3D uses geometric additive re-entry cones */}
          {mode === 'original-3d' && (
            <group rotation={[0, 0, 0.56]}>
              <mesh position={[0, 1.35, 0]}>
                <coneGeometry args={[0.96, 3.2, 10, 1, true]} />
                <meshBasicMaterial
                  color="#ff4810"
                  transparent
                  opacity={0.34}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 1.1, 0]}>
                <coneGeometry args={[0.55, 2.5, 8, 1, true]} />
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
      )}

      {/* Original 3D Impact Shockwave + Fiery Dome */}
      {mode === 'original-3d' && postImpact > 0 && postImpact < 0.9 && (
        <group position={[0.45, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[ringScale, ringScale, 1]}>
            <ringGeometry args={[0.55, 0.85, 24]} />
            <meshBasicMaterial
              color="#ffb638"
              transparent
              opacity={0.62 * ringFade}
              blending={AdditiveBlending}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh scale={[1 + postImpact * 3.5, 1 + postImpact * 4.2, 1 + postImpact * 3.5]}>
            <icosahedronGeometry args={[0.62, 1]} />
            <meshBasicMaterial
              color="#ff5a14"
              transparent
              opacity={0.42 * Math.max(0, 1 - postImpact / 0.55)}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Glowing ground crater mark on Original 3D & Hybrid */}
      {(mode === 'original-3d' || mode === 'hybrid') && postImpact > 0 && postImpact < 2.2 && (
        <mesh position={[0.45, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18, 1.15, 20]} />
          <meshBasicMaterial
            color="#ff7a18"
            transparent
            opacity={0.48 * Math.max(0, 1 - postImpact / 2.2)}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* 3D Fragment Shards InstancedMesh (always mounted & managed via useLayoutEffect) */}
      <instancedMesh ref={shardRef} args={[shardGeo, undefined, 18]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.85} emissive="#ff6614" emissiveIntensity={0.45} flatShading />
      </instancedMesh>

      {/* PixelFX Sprites */}
      {mode === 'pixelfx' && (
        <PixelFxSprite
          effectId="meteor"
          frame={localFrame}
          fps={fps}
          startFrame={0}
          worldHeight={5.2}
          position={[0.45, 0.02, 0.0]}
          orientation="cylindrical-billboard"
        />
      )}

      {mode === 'hybrid' && (
        <>
          {/* PixelFX fire trail & impact flames layered around the 3D rocky descent & contact */}
          <PixelFxSprite
            effectId="meteor"
            frame={localFrame}
            fps={fps}
            startFrame={0}
            worldHeight={5.2}
            position={[0.45, 0.02, 0.04]}
            orientation="cylindrical-billboard"
          />
          {/* Secondary crisp explosion plume at exact contact frame */}
          <PixelFxSprite
            effectId="big-explosion"
            frame={localFrame}
            fps={fps}
            startFrame={impactFrame}
            playbackSpeed={1.6}
            worldHeight={3.6}
            position={[0.45, 0.02, 0.14]}
            orientation="cylindrical-billboard"
            opacity={0.92}
          />
        </>
      )}
    </group>
  );
};

/** Fair Original 3D & Hybrid Explosion Effects on the stone platform [0.45, 0.02, 0.0]. */
const ExplosionVfxLayer = ({
  mode,
  localFrame,
  fps,
}: {
  mode: VfxCompareMode;
  localFrame: number;
  fps: number;
}) => {
  const t = localFrame / fps;
  const DET_T = 0.25;
  const detFrame = Math.round(DET_T * fps); // f ~ 8
  const post = Math.max(0, t - DET_T);

  const chunkGeo = useMemo(() => createMeteorRockGeometry(53, 0.22, 0), []);
  useEffect(() => () => chunkGeo.dispose(), [chunkGeo]);
  const debrisRef = useRef<InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const mesh = debrisRef.current;
    if (!mesh) return;
    const zero = new Matrix4().makeScale(0, 0, 0);
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const sc = new Vector3();
    const show = mode === 'original-3d' || mode === 'hybrid';

    for (let i = 0; i < 16; i++) {
      if (!show || post <= 0 || post > 1.7) {
        mesh.setMatrixAt(i, zero);
        continue;
      }
      const pU = post / 1.7;
      const ang = (i / 16) * Math.PI * 2 + 0.3;
      const dist = (0.8 + hash01(i * 13) * 1.4) + pU * 2.2;
      const yArc = Math.max(0.1, Math.sin(Math.min(1, pU * 1.2) * Math.PI) * (1.4 + hash01(i * 23) * 1.6));
      pos.set(0.45 + Math.cos(ang) * dist, yArc, Math.sin(ang) * dist);
      quat.setFromAxisAngle(new Vector3(0.7, Math.sin(i), 0.4).normalize(), t * 4.5 + i);
      const s = (0.65 + hash01(i * 41) * 0.75) * (1 - smoothstep((pU - 0.7) / 0.3));
      sc.set(s, s * 0.55, s);
      m4.compose(pos, quat, sc);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [mode, post, t]);

  return (
    <group name={`explosion-vfx-${mode}`}>
      {/* Original 3D Geometric Explosion (Fire Core + Diagonal Spikes + Smoke + Ring) */}
      {mode === 'original-3d' && post > 0 && (
        <group position={[0.45, 0.04, 0]}>
          {post < 0.75 && (
            <>
              <mesh
                position={[0, 0.55 + post * 1.6, 0]}
                scale={[1 + post * 2.8, 1 + post * 3.4, 1 + post * 2.8]}
              >
                <icosahedronGeometry args={[0.72, 1]} />
                <meshBasicMaterial
                  color="#ff7e1a"
                  transparent
                  opacity={0.55 * (1 - post / 0.75)}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              {[-0.55, 0, 0.55].map((tilt, i) => (
                <mesh
                  key={`exp-spike-${i}`}
                  position={[tilt * 0.8, 1.3 + post * 1.8, 0]}
                  rotation={[0.1 * (i - 1), 0, -tilt]}
                >
                  <coneGeometry args={[0.32, 2.8 + post * 2.0, 6, 1, true]} />
                  <meshBasicMaterial
                    color="#ffe066"
                    transparent
                    opacity={0.48 * (1 - post / 0.75)}
                    blending={AdditiveBlending}
                    side={DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </>
          )}
          {post < 1.1 && (
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[1 + post * 5.2, 1 + post * 5.2, 1]}
            >
              <ringGeometry args={[0.48, 0.72, 28]} />
              <meshBasicMaterial
                color="#ffb43a"
                transparent
                opacity={0.6 * (1 - post / 1.1)}
                blending={AdditiveBlending}
                side={DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
          {/* Geometric smoke spheres */}
          {post < 2.4 && (
            <group position={[0, 1.2 + post * 1.1, 0]}>
              {[
                [0, 0.4, 0, 0.85],
                [-0.55, 0.1, 0.3, 0.65],
                [0.58, 0.15, -0.25, 0.68],
              ].map(([sx, sy, sz, sr], k) => (
                <mesh key={`smk-${k}`} position={[sx, sy, sz]} scale={[1 + post * 0.6, 0.78, 1 + post * 0.6]}>
                  <icosahedronGeometry args={[sr, 1]} />
                  <meshStandardMaterial
                    color="#3a282c"
                    emissive="#a83614"
                    emissiveIntensity={Math.max(0, 0.7 - post * 0.5)}
                    transparent
                    opacity={Math.max(0, 0.82 - post * 0.36)}
                    flatShading
                  />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {/* Ground molten crack ring for Original 3D & Hybrid */}
      {(mode === 'original-3d' || mode === 'hybrid') && post > 0 && (
        <mesh position={[0.45, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 1.45, 24]} />
          <meshBasicMaterial
            color="#ff8c1a"
            transparent
            opacity={0.52 * Math.max(0, 1 - post / 2.6)}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      <instancedMesh ref={debrisRef} args={[chunkGeo, undefined, 16]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.86} emissive="#ff5e12" emissiveIntensity={0.4} flatShading />
      </instancedMesh>

      {/* PixelFX & Hybrid Sprites */}
      {(mode === 'pixelfx' || mode === 'hybrid') && (
        <>
          <PixelFxSprite
            effectId="big-explosion"
            frame={localFrame}
            fps={fps}
            startFrame={detFrame}
            playbackSpeed={1.75}
            worldHeight={5.1}
            position={[0.45, 0.02, 0.05]}
            orientation="cylindrical-billboard"
          />
          <PixelFxSprite
            effectId="plasma-explosion"
            frame={localFrame}
            fps={fps}
            startFrame={detFrame + 1}
            playbackSpeed={1.15}
            worldHeight={2.6}
            position={[0.45, 0.92, 0.18]}
            orientation="billboard"
            tint="#ffd98a"
            additive
            opacity={0.82}
          />
        </>
      )}
    </group>
  );
};

/** Fair Original 3D & Hybrid Water Energy Effects casting in front/around caster toward monolith. */
const WaterVfxLayer = ({
  mode,
  localFrame,
  fps,
}: {
  mode: VfxCompareMode;
  localFrame: number;
  fps: number;
}) => {
  const t = localFrame / fps;
  const ribbonGeo = useMemo(() => createWaterRibbonGeometry(1.0), []);
  const coreGeo = useMemo(() => createWaterRibbonGeometry(0.45), []);
  useEffect(() => () => {
    ribbonGeo.dispose();
    coreGeo.dispose();
  }, [ribbonGeo, coreGeo]);

  const castU = smoothstep(clamp01((t - 0.16) / 0.55));
  const fadeOut = 1 - smoothstep(clamp01((t - 2.35) / 0.55));
  const show3dRibbon = (mode === 'original-3d' || mode === 'hybrid') && castU > 0.02 && fadeOut > 0.01;

  return (
    <group name={`water-vfx-${mode}`}>
      {/* Sweeping 3D Geometric Water Ribbon (Original 3D & Hybrid path spine) */}
      {show3dRibbon && (
        <group scale={[castU, 1, 1]} position={[-1.1 * (1 - castU), 0, 0]}>
          <mesh geometry={ribbonGeo}>
            <meshBasicMaterial
              color="#1ca8bd"
              transparent
              opacity={(mode === 'original-3d' ? 0.62 : 0.45) * fadeOut}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh geometry={coreGeo}>
            <meshBasicMaterial
              color="#aefaf6"
              transparent
              opacity={(mode === 'original-3d' ? 0.72 : 0.55) * fadeOut}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Original 3D Geometric Splash Crown + Ripples around target monolith */}
      {mode === 'original-3d' && t > 0.42 && fadeOut > 0.01 && (
        <group position={[2.2, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[0.7 + ((t - 0.42) % 1.2) * 1.4, 0.7 + ((t - 0.42) % 1.2) * 1.4, 1]}>
            <ringGeometry args={[0.62, 0.86, 24]} />
            <meshBasicMaterial
              color="#6ef2f0"
              transparent
              opacity={0.58 * fadeOut}
              blending={AdditiveBlending}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[0, t * 2.5, 0]}>
            <cylinderGeometry args={[0.92, 0.42, 1.3, 12, 1, true]} />
            <meshBasicMaterial
              color="#32c7d4"
              transparent
              opacity={0.34 * fadeOut}
              blending={AdditiveBlending}
              side={DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* PixelFX & Hybrid Layered Depth Water Sprites */}
      {(mode === 'pixelfx' || mode === 'hybrid') && (
        <>
          {/* Directional world-space water-jet blasting from hand across the arena */}
          {t >= 0.16 && t < 2.6 && (
            <PixelFxSprite
              effectId="water-jet"
              frame={localFrame}
              fps={fps}
              startFrame={5}
              worldHeight={1.65}
              position={[-0.95, 1.05, 0.22]}
              rotation={[0, 0.05, -0.04]}
              orientation="world"
              opacity={fadeOut}
            />
          )}

          {/* Secondary splash placed BEHIND caster/platform z=-0.55 to prove genuine depth occlusion */}
          <PixelFxSprite
            effectId="splash"
            frame={localFrame}
            fps={fps}
            startFrame={6}
            worldHeight={2.05}
            position={[-0.55, 0.02, -0.62]}
            orientation="cylindrical-billboard"
            opacity={0.85}
          />

          {/* Hero breaking wave crashing cleanly in front of target monolith */}
          <PixelFxSprite
            effectId="wave-crash"
            frame={localFrame}
            fps={fps}
            startFrame={8}
            playbackSpeed={1.2}
            worldHeight={2.15}
            position={[1.25, 0.02, 0.28]}
            orientation="cylindrical-billboard"
          />

          {/* Impact splash blooming around target monolith ground zero */}
          <PixelFxSprite
            effectId="splash"
            frame={localFrame}
            fps={fps}
            startFrame={16}
            worldHeight={2.35}
            position={[2.28, 0.02, 0.15]}
            orientation="cylindrical-billboard"
          />
        </>
      )}
    </group>
  );
};

export const PixelFxScenarioScene = ({
  scenario,
  mode,
  localFrame,
  fps,
  orbitBoost = 1,
}: {
  scenario: ExperimentScenario;
  mode: VfxCompareMode;
  localFrame: number;
  fps: number;
  orbitBoost?: number;
}) => {
  const t = localFrame / fps;
  let highlightColor = '#ff9d2e';
  let highlightIntensity = 0.6;

  if (scenario === 'meteor') {
    const post = Math.max(0, t - 0.62);
    highlightColor = '#ff7b1c';
    highlightIntensity = t < 0.62 ? 1.8 : Math.max(0.2, 6.2 * Math.exp(-post * 1.4));
  } else if (scenario === 'explosion') {
    const post = Math.max(0, t - 0.25);
    highlightColor = '#ffae2e';
    highlightIntensity = t < 0.25 ? 0.5 : Math.max(0.2, 7.2 * Math.exp(-post * 1.3));
  } else {
    const active = t >= 0.18 && t < 2.6 ? 1 : 0.15;
    highlightColor = '#3ce3eb';
    highlightIntensity = (mode === 'pixelfx' ? 0.8 : 3.2) * active;
  }

  return (
    <>
      <ExperimentCameraRig scenario={scenario} localTime={t} orbitBoost={orbitBoost} />
      <StonePlatformAndActors
        scenario={scenario}
        localFrame={localFrame}
        fps={fps}
        highlightColor={highlightColor}
        highlightIntensity={highlightIntensity}
      />
      {scenario === 'meteor' && <MeteorVfxLayer mode={mode} localFrame={localFrame} fps={fps} />}
      {scenario === 'explosion' && <ExplosionVfxLayer mode={mode} localFrame={localFrame} fps={fps} />}
      {scenario === 'water' && <WaterVfxLayer mode={mode} localFrame={localFrame} fps={fps} />}
    </>
  );
};

const ColumnBadge = ({title, accent}: {title: string; accent: string}) => (
  <div
    style={{
      position: 'absolute',
      top: 10,
      left: 10,
      right: 10,
      padding: '6px 10px',
      borderRadius: 6,
      backgroundColor: 'rgba(10, 13, 22, 0.88)',
      border: `1px solid ${accent}`,
      color: '#f2f6ff',
      fontSize: 13,
      fontWeight: 700,
      letterSpacing: 0.4,
      textAlign: 'center',
    }}
  >
    {title}
  </div>
);

const ThreeColumnSplit = ({
  scenario,
  localFrame,
  fps,
  bannerTitle,
}: {
  scenario: ExperimentScenario;
  localFrame: number;
  fps: number;
  bannerTitle: string;
}) => {
  const {width, height} = useVideoConfig();
  const topPad = 42;
  const colW = Math.floor((width - 24) / 3);
  const colH = height - topPad - 12;

  const cols: readonly {mode: VfxCompareMode; label: string; color: string}[] = [
    {mode: 'original-3d', label: 'A · ORIGINAL 3D VFX', color: 'rgba(255, 168, 76, 0.55)'},
    {mode: 'pixelfx', label: 'B · PIXELFX SPRITES', color: 'rgba(106, 228, 255, 0.55)'},
    {mode: 'hybrid', label: 'C · HYBRID (3D + PIXELFX)', color: 'rgba(116, 255, 178, 0.65)'},
  ];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090b12',
        padding: 8,
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div
        style={{
          height: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px',
          color: '#e5ecfa',
          fontSize: 14,
          fontWeight: 700,
        }}
      >
        <span>{bannerTitle}</span>
        <span style={{color: '#9db0d4', fontSize: 12}}>
          t = {(localFrame / fps).toFixed(2)}s (f={localFrame}) · 30 FPS
        </span>
      </div>
      <div style={{display: 'flex', gap: 6, justifyContent: 'center', marginTop: 4}}>
        {cols.map((c) => (
          <div
            key={c.mode}
            style={{
              position: 'relative',
              width: colW,
              height: colH,
              borderRadius: 6,
              overflow: 'hidden',
              border: `1px solid ${c.color}`,
              backgroundColor: '#11131c',
            }}
          >
            <ThreeCanvas
              width={colW}
              height={colH}
              shadows="percentage"
              camera={{fov: 44, near: 0.08, far: 100}}
              gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
            >
              <PixelFxScenarioScene
                scenario={scenario}
                mode={c.mode}
                localFrame={localFrame}
                fps={fps}
              />
            </ThreeCanvas>
            <ColumnBadge title={c.label} accent={c.color} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** 1. Test 1 — Pixel Meteor Hybrid Demonstration (1280x720, 150f = 5.0s). */
export const PixelFxMeteorTest = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#11131c'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 45, near: 0.08, far: 100}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PixelFxScenarioScene scenario="meteor" mode="hybrid" localFrame={frame} fps={fps} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 2. Test 2 — Pixel Explosion 3-Way Comparison (1280x720, 150f = 5.0s). */
export const PixelFxExplosionTest = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <ThreeColumnSplit
      scenario="explosion"
      localFrame={frame}
      fps={fps}
      bannerTitle="TEST 2 · GROUND EXPLOSION — ORIGINAL 3D vs PIXELFX vs HYBRID"
    />
  );
};

/** 3. Test 3 — Pixel Water Energy 3-Way Comparison (1280x720, 120f = 4.0s). */
export const PixelFxWaterTest = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <ThreeColumnSplit
      scenario="water"
      localFrame={frame}
      fps={fps}
      bannerTitle="TEST 3 · WATER ENERGY CAST — ORIGINAL 3D vs PIXELFX vs HYBRID"
    />
  );
};

/** 4. Mandatory Master Side-by-Side Comparison across all 3 scenarios (1280x720, 270f = 9.0s). */
export const MinecraftPixelFxComparison = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const scenario: ExperimentScenario =
    frame < 90 ? 'meteor' : frame < 180 ? 'explosion' : 'water';
  const localFrame = frame < 90 ? frame : frame < 180 ? frame - 90 : frame - 180;
  const label =
    scenario === 'meteor'
      ? 'PART 1/3 · METEOR STRIKE'
      : scenario === 'explosion'
        ? 'PART 2/3 · GROUND EXPLOSION'
        : 'PART 3/3 · WATER ENERGY CAST';

  return (
    <ThreeColumnSplit
      scenario={scenario}
      localFrame={localFrame}
      fps={fps}
      bannerTitle={`MINECRAFT PIXELFX BENCHMARK · ${label}`}
    />
  );
};

/** 5. High-Res 3x3 Visual Comparison Contact Sheet (1920x1080, 1 frame). */
const SHEET_ROWS: readonly {
  scenario: ExperimentScenario;
  frame: number;
  rowLabel: string;
}[] = [
  {scenario: 'meteor', frame: 26, rowLabel: 'Meteor Impact (t=0.87s)'},
  {scenario: 'explosion', frame: 18, rowLabel: 'Explosion Peak (t=0.60s)'},
  {scenario: 'water', frame: 36, rowLabel: 'Water Cast & Crash (t=1.20s)'},
];

const SHEET_COLS: readonly {mode: VfxCompareMode; colLabel: string}[] = [
  {mode: 'original-3d', colLabel: 'A · Original 3D'},
  {mode: 'pixelfx', colLabel: 'B · PixelFX'},
  {mode: 'hybrid', colLabel: 'C · Hybrid 3D+PixelFX'},
];

export const MinecraftPixelFxComparisonSheet = () => {
  const fps = 30;
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090b12',
        padding: 12,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 624px)',
        gridTemplateRows: 'repeat(3, 344px)',
        gap: 10,
        justifyContent: 'center',
        alignContent: 'center',
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      {SHEET_ROWS.flatMap((r) =>
        SHEET_COLS.map((c) => (
          <div
            key={`${r.scenario}-${c.mode}`}
            style={{
              position: 'relative',
              width: 624,
              height: 344,
              borderRadius: 6,
              overflow: 'hidden',
              border: '1px solid #303a52',
              backgroundColor: '#11131c',
            }}
          >
            <ThreeCanvas
              width={624}
              height={344}
              shadows="percentage"
              camera={{fov: 44, near: 0.08, far: 100}}
              gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
            >
              <PixelFxScenarioScene
                scenario={r.scenario}
                mode={c.mode}
                localFrame={r.frame}
                fps={fps}
              />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                left: 8,
                top: 8,
                padding: '3px 8px',
                borderRadius: 4,
                backgroundColor: 'rgba(10, 13, 22, 0.86)',
                color: '#eef4ff',
                fontSize: 12,
                fontWeight: 700,
                border: '1px solid rgba(130, 175, 255, 0.42)',
              }}
            >
              {`${c.colLabel} · ${r.rowLabel}`}
            </div>
          </div>
        )),
      )}
    </AbsoluteFill>
  );
};

/** 6. Single-Viewport 720p Performance Benchmark Wrappers (60f each, identical camera & arena). */
const makeSingleBench = (mode: VfxCompareMode) => () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#11131c'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 45, near: 0.08, far: 100}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.06}}
      >
        <PixelFxScenarioScene scenario="explosion" mode={mode} localFrame={frame} fps={fps} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const PixelFxBench3D = makeSingleBench('original-3d');
export const PixelFxBenchSprite = makeSingleBench('pixelfx');
export const PixelFxBenchHybrid = makeSingleBench('hybrid');
