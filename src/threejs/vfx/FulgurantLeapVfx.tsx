import {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import {ArticulatedWaterDragon} from './ArticulatedWaterDragon';
import type {Vec3} from '../characterV1';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const hash01 = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/** Preallocated tapered ribbon strip for dynamic streaks & vortex coils. */
const TaperedRibbon = ({
  segments,
  color,
  opacity,
  visible,
  samplePoint,
  sampleWidth,
}: {
  segments: number;
  color: string;
  opacity: number;
  visible: boolean;
  samplePoint: (s: number, out: Vector3) => void;
  sampleWidth: (s: number) => number;
}) => {
  const {geoA, geoB} = useMemo(() => {
    const makeStrip = () => {
      const vertCount = (segments + 1) * 2;
      const positions = new Float32Array(vertCount * 3);
      const indices: number[] = [];
      for (let i = 0; i < segments; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(positions, 3));
      g.setIndex(indices);
      return g;
    };
    return {geoA: makeStrip(), geoB: makeStrip()};
  }, [segments]);

  useEffect(
    () => () => {
      geoA.dispose();
      geoB.dispose();
    },
    [geoA, geoB],
  );

  if (visible && opacity > 0.005) {
    const posA = geoA.getAttribute('position') as BufferAttribute;
    const posB = geoB.getAttribute('position') as BufferAttribute;
    const pCur = new Vector3();
    const pNext = new Vector3();
    const pPrev = new Vector3();
    const tangent = new Vector3();
    const up = new Vector3(0, 1, 0);
    const sideA = new Vector3();
    const sideB = new Vector3();

    for (let i = 0; i <= segments; i++) {
      const s = i / segments;
      samplePoint(s, pCur);
      if (i < segments) {
        samplePoint(Math.min(1, s + 1 / segments), pNext);
        tangent.subVectors(pNext, pCur);
      } else {
        samplePoint(Math.max(0, s - 1 / segments), pPrev);
        tangent.subVectors(pCur, pPrev);
      }
      if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0);
      else tangent.normalize();

      sideA.crossVectors(tangent, up);
      if (sideA.lengthSq() < 1e-5) sideA.set(0, 0, 1);
      else sideA.normalize();
      sideB.crossVectors(tangent, sideA).normalize();

      const halfW = sampleWidth(s) * 0.5;
      const idx = i * 2;
      posA.setXYZ(idx, pCur.x + sideA.x * halfW, pCur.y + sideA.y * halfW, pCur.z + sideA.z * halfW);
      posA.setXYZ(idx + 1, pCur.x - sideA.x * halfW, pCur.y - sideA.y * halfW, pCur.z - sideA.z * halfW);
      posB.setXYZ(idx, pCur.x + sideB.x * halfW, pCur.y + sideB.y * halfW, pCur.z + sideB.z * halfW);
      posB.setXYZ(idx + 1, pCur.x - sideB.x * halfW, pCur.y - sideB.y * halfW, pCur.z - sideB.z * halfW);
    }
    posA.needsUpdate = true;
    posB.needsUpdate = true;
    geoA.computeBoundingSphere();
    geoB.computeBoundingSphere();
  }

  return (
    <group visible={visible && opacity > 0.005}>
      <mesh geometry={geoA} frustumCulled={false}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={geoB} frustumCulled={false}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity * 0.85}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
};

/** Shot 3 spline: Dragon dives cleanly from mid-air into target pool and coils upward out of splash. */
function evalDragonDivePath(u: number, targetPos: Vec3, out = new Vector3()): Vector3 {
  const tx = targetPos[0];
  const tz = targetPos[2];
  // u in [-0.6, 1.3]: enters from upper-left (-0.2), plunges into pool at u=0.55 (y=0.18), coils upward & out at u=1.0+
  if (u <= 0.55) {
    const s = u / 0.55;
    const x = lerp(tx - 3.0, tx - 0.15, s);
    const y = lerp(2.15, 0.22, s) + Math.sin(s * Math.PI) * 0.85;
    const z = tz + Math.sin(s * Math.PI * 1.1) * 0.55 - 0.15;
    return out.set(x, y, z);
  }
  const s = (u - 0.55) / 0.65;
  const ang = s * Math.PI * 1.15;
  const r = lerp(0.55, 1.45, s);
  const x = tx - 0.15 + Math.sin(ang) * r * 1.25;
  const y = 0.22 + s * 1.65 + Math.sin(s * Math.PI * 0.7) * 0.35;
  const z = tz + Math.cos(ang) * r * 0.85 - 0.45 * s;
  return out.set(x, y, z);
}

/** Shot 6 spline: Dragon spirals vertically UP the towering water vortex pillar around target. */
function evalDragonVortexPath(u: number, targetPos: Vec3, out = new Vector3()): Vector3 {
  const tx = targetPos[0];
  const tz = targetPos[2];
  const theta = u * Math.PI * 3.1 - 0.8;
  const r = lerp(1.15, 0.72, clamp01(u));
  const y = -0.3 + u * 4.8;
  return out.set(tx + Math.cos(theta) * r, y, tz + Math.sin(theta) * r);
}

const PARTICLE_COUNT = 140;

/**
 * 1:1 Fulgurant Leap Multi-Layer VFX Recreation (180 frames @ 30 FPS = 6.00s).
 * Includes:
 *  - Floating black & gold eclipse orb + cyan dragon-mantle (Shots 1 & 7)
 *  - Spiky water bursts & horizontal gold cloud streaks (Shot 2)
 *  - Glowing water pool, stylized gold clouds & diving/coiling ArticulatedWaterDragon (Shot 3)
 *  - Swirling white petals around hand seal (Shot 4)
 *  - Giant multi-petaled glowing cyan-white water lotus eruption (Shot 5)
 *  - Towering vertical water vortex + ascending dragon + twin tilted golden rings (Shot 6)
 *  - Radial white-cyan shatter explosion & dissipation (Shot 7)
 */
export const FulgurantLeapVfx = ({
  time,
  casterRoot,
  casterYaw,
  palmLPos,
  orbPos,
  targetRoot,
}: {
  time: number;
  casterRoot: Vec3;
  casterYaw: number;
  palmLPos: Vec3;
  orbPos: Vec3;
  targetRoot: Vec3;
}) => {
  const tx = targetRoot[0];
  const tz = targetRoot[2];

  // === SHOT 1 (0.00 - 0.90s) & SHOT 7 RECOVERY (5.30 - 6.00s): ORB & DRAGON MANTLE ===
  const orbActiveShot1 = smoothstep((0.88 - time) / 0.18);
  const orbActiveShot7 = smoothstep((time - 5.25) / 0.35);
  const orbAlpha = Math.max(orbActiveShot1, orbActiveShot7);
  const mantleAlpha = clamp01(smoothstep(time / 0.14) * (1 - smoothstep((time - 0.78) / 0.16)));

  // === SHOT 2 (0.90 - 1.50s): WATER BURSTS & GOLDEN STREAKS ===
  const shot2Active = time >= 0.88 && time <= 1.65;
  const burst1U = shot2Active ? clamp01((time - 0.96) / 0.42) : 0;
  const burst2U = shot2Active ? clamp01((time - 1.24) / 0.40) : 0;

  // === SHOT 3 (1.50 - 2.38s): WATER POOL + DIVING ARTICULATED DRAGON + GOLD CLOUDS ===
  const shot3In = smoothstep((time - 1.48) / 0.16);
  const shot3Out = 1 - smoothstep((time - 2.32) / 0.14);
  const shot3Alpha = time >= 1.45 && time <= 2.48 ? clamp01(shot3In * shot3Out) : 0;
  const dragonDiveHeadU = lerp(0.10, 1.18, clamp01((time - 1.48) / 0.88));

  // === SHOT 4 (2.35 - 2.92s): HAND SEAL PETAL BURST ===
  const shot4Alpha =
    time >= 2.34 && time <= 2.94
      ? clamp01(smoothstep((time - 2.34) / 0.10) * (1 - smoothstep((time - 2.82) / 0.12)))
      : 0;

  // === SHOT 5 (2.90 - 3.62s): GIANT WATER LOTUS ERUPTION ===
  const shot5Active = time >= 2.88 && time <= 3.72;
  const lotusU = shot5Active ? clamp01((time - 2.92) / 0.56) : 0;
  const lotusBloom = smoothstep(lotusU);
  const lotusAlpha = shot5Active
    ? clamp01(smoothstep((time - 2.88) / 0.12) * (1 - smoothstep((time - 3.50) / 0.22)))
    : 0;

  // === SHOT 6 (3.55 - 4.78s): TOWERING VORTEX, ASCENDING DRAGON & TWIN GOLDEN RINGS ===
  const shot6Active = time >= 3.52 && time <= 4.82;
  const vortexU = shot6Active ? clamp01((time - 3.55) / 0.50) : 0;
  const vortexAlpha = shot6Active
    ? clamp01(smoothstep((time - 3.52) / 0.16) * (1 - smoothstep((time - 4.72) / 0.10)))
    : 0;
  const dragonVortexHeadU = lerp(0.22, 1.05, clamp01((time - 3.55) / 1.15));

  // === SHOT 7 (4.75 - 6.00s): SHATTER EXPLOSION (strictly t >= 4.767s / f=143) ===
  const shatterTime = 4.7667;
  const dtShatter = time - shatterTime;
  const shatterActive = dtShatter >= 0 && dtShatter <= 1.25;
  const shatterFlash = shatterActive ? Math.exp(-dtShatter * 11.0) : 0;

  // === BOUNDED 140-INSTANCE SHARD/PETAL FIELD (useLayoutEffect initialized!) ===
  const instRef = useRef<InstancedMesh | null>(null);
  const dummyMat = useMemo(() => new Matrix4(), []);
  const dummyPos = useMemo(() => new Vector3(), []);
  const dummyQuat = useMemo(() => new Quaternion(), []);
  const dummyScale = useMemo(() => new Vector3(), []);
  const tmpColor = useMemo(() => new Color(), []);

  useEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const m = hash01(i * 17.3 + 5);
      if (i >= 24 && i < 40) {
        // Golden flecks during Shots 1-3
        tmpColor.set('#ffd96b');
      } else {
        tmpColor.set(m > 0.55 ? '#f0fffe' : m > 0.25 ? '#66fff8' : '#22ced8');
      }
      mesh.setColorAt(i, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tmpColor]);

  useLayoutEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let sx = 0;
      let sy = 0;
      let sz = 0;

      if (i < 24) {
        // Shot 4: White/pale-cyan lotus petals swirling vertically around front hand seal
        if (shot4Alpha > 0.01) {
          const seed = i + 31;
          const phase = ((time - 2.34) * 1.45 + hash01(seed * 4.3)) % 1;
          const r = lerp(0.18, 0.78, hash01(seed * 7.1));
          const ang = hash01(seed * 11.7) * Math.PI * 2 + phase * 2.8;
          dummyPos.set(
            palmLPos[0] + Math.cos(ang) * r,
            palmLPos[1] - 0.35 + phase * 1.15,
            palmLPos[2] + Math.sin(ang) * r * 0.45 + 0.12,
          );
          const s = (0.028 + hash01(seed * 13.1) * 0.032) * Math.sin(phase * Math.PI) * shot4Alpha;
          sx = s * 0.7;
          sy = s * 1.9;
          sz = s * 0.4;
        }
      } else if (i < 56) {
        // Shots 3 & 5 & 6: Pool splash & rising vortex spray droplets + gold flecks
        const j = i - 24;
        const poolVis = Math.max(shot3Alpha, lotusAlpha, vortexAlpha);
        if (poolVis > 0.01) {
          const seed = j + 91;
          const period = 0.65 + hash01(seed * 3.7) * 0.45;
          const phase = (time / period + hash01(seed * 8.9)) % 1;
          const ang = hash01(seed * 12.3) * Math.PI * 2 + time * 2.6;
          const r = 0.65 + hash01(seed * 5.1) * 1.65;
          const hMax = vortexAlpha > 0.2 ? 3.8 : 1.75;
          dummyPos.set(
            tx + Math.cos(ang) * r,
            0.08 + phase * hMax * (0.45 + hash01(seed * 6.7) * 0.55),
            tz + Math.sin(ang) * r,
          );
          const s = (0.022 + hash01(seed * 14.9) * 0.026) * Math.sin(phase * Math.PI) * poolVis;
          sx = s;
          sy = s * 1.8;
          sz = s * 0.6;
        }
      } else {
        // Shot 7: 84 Screen-filling radial white-cyan shatter wisps & petals (strictly dtShatter >= 0)
        const k = i - 56;
        if (shatterActive) {
          const life = 0.72 + hash01(k * 5.9 + 19) * 0.62;
          if (dtShatter < life) {
            const p = dtShatter / life;
            const drag = 1 - Math.exp(-dtShatter * 3.1);
            const theta = (hash01(k * 11.3 + 41) - 0.5) * Math.PI * 2;
            const phi = (hash01(k * 15.7 + 73) - 0.25) * Math.PI * 0.85;
            const speed = 2.2 + hash01(k * 4.1 + 97) * 3.6;
            const centerH = 1.65;
            dummyPos.set(
              tx + Math.cos(theta) * Math.cos(phi) * speed * drag,
              Math.max(0.08, centerH + Math.sin(phi) * speed * drag * 0.85 - 0.25 * dtShatter * dtShatter),
              tz + Math.sin(theta) * Math.cos(phi) * speed * drag * 0.75,
            );
            const s = (0.036 + hash01(k * 13.7 + 9) * 0.048) * (1 - smoothstep(p));
            sx = s * 0.85;
            sy = s * 2.1;
            sz = s * 0.45;
          }
        }
      }

      if (sx <= 0.001) {
        dummyScale.set(0, 0, 0);
        dummyPos.set(0, -15, 0);
      } else {
        dummyScale.set(sx, sy, sz);
      }
      dummyQuat.setFromAxisAngle(
        new Vector3(hash01(i * 3.1) - 0.5, 1, hash01(i * 7.3) - 0.5).normalize(),
        time * 5.5 + i * 0.7,
      );
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      mesh.setMatrixAt(i, dummyMat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [
    time,
    palmLPos,
    tx,
    tz,
    shot4Alpha,
    shot3Alpha,
    lotusAlpha,
    vortexAlpha,
    shatterActive,
    dtShatter,
    dummyMat,
    dummyPos,
    dummyQuat,
    dummyScale,
  ]);

  const dragonPoolOp =
    shot3Alpha > 0.02
      ? clamp01(smoothstep((time - 1.48) / 0.14) * (1 - smoothstep((time - 2.28) / 0.16)))
      : 0;

  return (
    <group name="Fulgurant Leap 1:1 VFX">
      {/* === SHOT 1 & SHOT 7 RECOVERY: FLOATING BLACK-AND-GOLD ECLIPSE ORB === */}
      {orbAlpha > 0.01 && (
        <group position={[orbPos[0], orbPos[1], orbPos[2]]}>
          {/* Dark obsidian inner sphere */}
          <mesh scale={[0.105, 0.105, 0.105]}>
            <icosahedronGeometry args={[1, 2]} />
            <meshStandardMaterial color="#0b0d12" roughness={0.25} metalness={0.35} transparent opacity={orbAlpha} />
          </mesh>
          {/* Bright gold equator crescent band */}
          <mesh rotation={[0.45, time * 2.2, 0.25]} scale={[0.132, 0.132, 0.132]}>
            <torusGeometry args={[1, 0.09, 8, 28]} />
            <meshBasicMaterial color="#ffe48f" transparent opacity={orbAlpha * 0.92} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          {/* Soft gold outer aura halo */}
          <mesh scale={[0.165, 0.165, 0.165]}>
            <icosahedronGeometry args={[1, 2]} />
            <meshBasicMaterial color="#f5b83d" transparent opacity={orbAlpha * 0.24} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          <pointLight color="#ffd670" intensity={1.0 * orbAlpha} distance={2.5} decay={2} />
        </group>
      )}

      {/* === SHOT 1: CYAN DRAGON-MANTLE WRAP & GOLD SHOULDER ARC === */}
      {mantleAlpha > 0.01 && (
        <group position={[casterRoot[0], casterRoot[1] + 1.15, casterRoot[2]]} rotation={[0, casterYaw, 0]}>
          {[0, 1].map((ri) => (
            <TaperedRibbon
              key={`mantle-${ri}`}
              segments={24}
              color={ri === 0 ? '#2cd6ce' : '#7efcf6'}
              opacity={mantleAlpha * (ri === 0 ? 0.66 : 0.48)}
              visible
              samplePoint={(s, out) => {
                const ang = lerp(-Math.PI * 0.72, Math.PI * 0.72, s);
                const r = 0.44 + ri * 0.08 + Math.sin(s * Math.PI) * 0.14;
                out.set(
                  Math.sin(ang) * r,
                  0.16 - s * 0.22 + Math.sin(s * Math.PI * 3 + time * 4) * 0.05,
                  -Math.cos(ang) * r * 0.65 - 0.05,
                );
              }}
              sampleWidth={(s) => (0.20 + 0.08 * Math.sin(s * 14)) * Math.sin(s * Math.PI) * mantleAlpha}
            />
          ))}
          {/* Thin golden arc halo behind shoulders */}
          <mesh position={[-0.08, 0.22, -0.22]} rotation={[0.18, 0.25, 0.22]} scale={[0.68, 0.68, 1]}>
            <ringGeometry args={[0.92, 0.96, 36, 1, 0.3, Math.PI * 1.1]} />
            <meshBasicMaterial color="#ffe282" transparent opacity={mantleAlpha * 0.72} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
          </mesh>
          <pointLight position={[0.15, 0.12, 0.22]} color="#42f2ea" intensity={1.25 * mantleAlpha} distance={3.0} decay={2} />
        </group>
      )}

      {/* === SHOT 2 (0.90 - 1.50s): SPIKY WATER BURSTS & GOLDEN STREAKS === */}
      {shot2Active && (
        <group position={[tx, 1.1, tz]}>
          {/* Radiating jagged cyan water burst spikes */}
          {[0, 1, 2, 3, 4, 5, 6].map((si) => {
            const ang = (si - 3) * 0.42 + 0.15;
            const len = (0.75 + 0.65 * Math.sin(burst1U * Math.PI)) * (si % 2 === 0 ? 1.15 : 0.85);
            const op = (1 - smoothstep(burst1U)) * 0.88;
            return (
              <mesh
                key={`spike-${si}`}
                position={[Math.cos(ang) * len * 0.35 - 0.15, Math.sin(ang) * len * 0.45, (si % 3 - 1) * 0.18]}
                rotation={[0, 0, ang - Math.PI / 2]}
              >
                <coneGeometry args={[0.11, len, 4]} />
                <meshBasicMaterial color={si % 2 === 0 ? '#72fff8' : '#26dce0'} transparent opacity={op} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            );
          })}
          {/* Stylized golden horizontal energy streaks (referencing golden fish/cloud dashes) */}
          {[0, 1, 2].map((gi) => {
            const gU = clamp01((time - (0.94 + gi * 0.10)) / 0.38);
            const gOp = Math.sin(gU * Math.PI) * 0.85;
            const gx = lerp(-3.6, 1.4, smoothstep(gU));
            const gy = 0.25 + (gi - 1) * 0.48;
            const gz = (gi - 1) * 0.55;
            return (
              <mesh key={`gold-streak-${gi}`} position={[gx, gy, gz]} rotation={[0, 0, Math.PI / 2]} scale={[0.10, 1.35, 0.04]}>
                <coneGeometry args={[1, 1, 4]} />
                <meshBasicMaterial color="#ffd566" transparent opacity={gOp} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            );
          })}
          {burst1U > 0.01 && (
            <pointLight position={[-0.25, 0.1, 0.25]} color="#4ef5ee" intensity={3.8 * (1 - burst1U) + 2.6 * Math.sin(burst2U * Math.PI)} distance={6.0} decay={2} />
          )}
        </group>
      )}

      {/* === SHOT 3 (1.50 - 2.38s): WATER POOL + DIVING/COILING ARTICULATED DRAGON + GOLD CLOUDS === */}
      {shot3Alpha > 0.01 && (
        <group>
          {/* Glowing circular cyan water pool on arena floor */}
          <group position={[tx - 0.15, 0.026, tz]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh scale={[2.35 * (0.65 + 0.35 * shot3Alpha), 2.35 * (0.65 + 0.35 * shot3Alpha), 1]}>
              <circleGeometry args={[1, 44]} />
              <meshBasicMaterial color="#169ca8" transparent opacity={shot3Alpha * 0.42} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh scale={[1.65 + 0.55 * ((time * 2.2) % 1), 1.65 + 0.55 * ((time * 2.2) % 1), 1]}>
              <ringGeometry args={[0.84, 0.96, 40]} />
              <meshBasicMaterial color="#a4fffb" transparent opacity={shot3Alpha * 0.72 * (1 - ((time * 2.2) % 1) * 0.6)} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh scale={[1.15, 1.15, 1]}>
              <ringGeometry args={[0.76, 0.95, 36]} />
              <meshBasicMaterial color="#d8fffe" transparent opacity={shot3Alpha * 0.68} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* Plunge splash spikes erupting where dragon strikes pool */}
          {time > 1.72 && (
            <group position={[tx - 0.15, 0.12, tz]}>
              {[0, 1, 2, 3, 4, 5].map((pi) => {
                const ang = (pi / 6) * Math.PI * 2 + time * 1.4;
                const spU = clamp01((time - 1.72) / 0.55);
                return (
                  <mesh
                    key={`plunge-sp-${pi}`}
                    position={[Math.cos(ang) * (0.45 + spU * 0.4), 0.35 * Math.sin(spU * Math.PI), Math.sin(ang) * (0.45 + spU * 0.4)]}
                    rotation={[Math.sin(ang) * 0.45, 0, -Math.cos(ang) * 0.45]}
                  >
                    <coneGeometry args={[0.14, 0.95 * (0.5 + 0.5 * Math.sin(spU * Math.PI)), 4]} />
                    <meshBasicMaterial color="#9efffa" transparent opacity={shot3Alpha * 0.78} blending={AdditiveBlending} depthWrite={false} />
                  </mesh>
                );
              })}
            </group>
          )}

          {/* REAL ARTICULATED WATER DRAGON diving into pool & coiling upward! */}
          <ArticulatedWaterDragon
            time={time}
            headU={dragonDiveHeadU}
            bodyLengthU={0.78}
            scale={1.08}
            opacity={dragonPoolOp}
            visible={dragonPoolOp > 0.02}
            evalPath={(u, out) => evalDragonDivePath(u, targetRoot, out)}
          />

          {/* Stylized flat warm-gold ink-wash clouds framing foreground & sky */}
          {[
            [tx - 1.1, 0.16, 1.85, 1.35, 0.14],
            [tx + 1.3, 2.85, -1.65, 1.65, 0.18],
            [tx - 3.2, 2.35, -1.45, 1.15, 0.12],
          ].map(([cx, cy, cz, cw, ch], ci) => (
            <mesh key={`cloud-${ci}`} position={[cx, cy, cz]} scale={[cw, ch, 0.08]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshBasicMaterial color="#e8be56" transparent opacity={shot3Alpha * 0.62} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
          <pointLight position={[tx - 0.1, 1.2, 0.6]} color="#42f2ea" intensity={3.8 * shot3Alpha} distance={7.0} decay={2} />
        </group>
      )}

      {/* === SHOT 5 (2.90 - 3.65s): GIANT MULTI-PETALED GLOWING WATER LOTUS === */}
      {shot5Active && lotusAlpha > 0.01 && (
        <group position={[tx - 0.15, 0.02, tz]}>
          {/* Floor glow disc */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[2.9 * lotusBloom, 2.9 * lotusBloom, 1]}>
            <circleGeometry args={[1, 44]} />
            <meshBasicMaterial color="#24e2d8" transparent opacity={lotusAlpha * 0.48} blending={AdditiveBlending} depthWrite={false} />
          </mesh>

          {/* Outer Tier: 8 huge opening cyan-teal lotus petals (restrained opacity to preserve crisp cyan color!) */}
          {Array.from({length: 8}, (_, pi) => {
            const ang = (pi / 8) * Math.PI * 2 + 0.18;
            const tiltOut = lerp(0.28, 0.92, lotusBloom);
            const h = 2.45 * (0.25 + 0.75 * lotusBloom);
            return (
              <group key={`lotus-out-${pi}`} rotation={[0, ang, 0]}>
                <group position={[0.42 * lotusBloom, 0, 0]} rotation={[0, 0, -tiltOut]}>
                  <mesh position={[0, h * 0.48, 0]} scale={[0.15, h, 0.74]}>
                    <coneGeometry args={[0.70, 1, 4]} />
                    <meshBasicMaterial color="#12c4bc" transparent opacity={lotusAlpha * 0.56} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
                  </mesh>
                  {/* Crisp inner petal rib */}
                  <mesh position={[0.04, h * 0.46, 0]} scale={[0.05, h * 0.90, 0.16]}>
                    <coneGeometry args={[0.65, 1, 4]} />
                    <meshBasicMaterial color="#b4fffc" transparent opacity={lotusAlpha * 0.62} blending={AdditiveBlending} depthWrite={false} />
                  </mesh>
                </group>
              </group>
            );
          })}

          {/* Inner Tier: 8 steep vertical inner petals */}
          {Array.from({length: 8}, (_, pi) => {
            const ang = (pi / 8) * Math.PI * 2 + Math.PI / 8 + 0.18;
            const tiltOut = lerp(0.12, 0.46, lotusBloom);
            const h = 2.85 * (0.22 + 0.78 * lotusBloom);
            return (
              <group key={`lotus-in-${pi}`} rotation={[0, ang, 0]}>
                <group position={[0.22 * lotusBloom, 0, 0]} rotation={[0, 0, -tiltOut]}>
                  <mesh position={[0, h * 0.5, 0]} scale={[0.13, h, 0.52]}>
                    <coneGeometry args={[0.65, 1, 4]} />
                    <meshBasicMaterial color="#3ce8e0" transparent opacity={lotusAlpha * 0.48} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
                  </mesh>
                </group>
              </group>
            );
          })}

          {/* Central rising cyan-white lotus spire */}
          <mesh position={[0, 2.2 * lotusBloom, 0]} scale={[0.50, 4.4 * lotusBloom + 0.2, 0.50]}>
            <cylinderGeometry args={[0.16, 0.64, 1, 12]} />
            <meshBasicMaterial color="#6efaf3" transparent opacity={lotusAlpha * 0.52} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          <pointLight position={[-0.2, 1.5, 0.5]} color="#4ef8f0" intensity={4.2 * lotusAlpha} distance={8.5} decay={2} />
        </group>
      )}

      {/* === SHOT 6 (3.55 - 4.78s): TOWERING VORTEX, ASCENDING DRAGON & TWIN GOLDEN RINGS === */}
      {shot6Active && vortexAlpha > 0.01 && (
        <group>
          <group position={[tx - 0.15, 0.02, tz]}>
            {/* Churning white-cyan base wave pool */}
            <mesh rotation={[-Math.PI / 2, 0, time * 3.0]} scale={[2.8, 2.8, 1]}>
              <ringGeometry args={[0.52, 0.98, 40]} />
              <meshBasicMaterial color="#6efaf3" transparent opacity={vortexAlpha * 0.58} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, -time * 4.0]} scale={[2.1, 2.1, 1]}>
              <ringGeometry args={[0.35, 0.88, 36]} />
              <meshBasicMaterial color="#d2fffe" transparent opacity={vortexAlpha * 0.48} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>

            {/* Roaring translucent cyan vertical vortex column (restrained opacity so coiling dragon pops cleanly!) */}
            <mesh position={[0, 2.55, 0]} rotation={[0, time * 5.2, 0]}>
              <cylinderGeometry args={[1.05, 0.58, 5.1 * (0.4 + 0.6 * vortexU), 16, 1, true]} />
              <meshBasicMaterial color="#18c8c4" transparent opacity={vortexAlpha * 0.24} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
            <mesh position={[0, 2.55, 0]} rotation={[0, -time * 7.0, 0]}>
              <cylinderGeometry args={[0.52, 0.34, 5.1 * (0.4 + 0.6 * vortexU), 12, 1, true]} />
              <meshBasicMaterial color="#9efffa" transparent opacity={vortexAlpha * 0.28} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>

            {/* Swirling base water splash ribbons */}
            {[0, 1].map((wi) => (
              <TaperedRibbon
                key={`vortex-wave-${wi}`}
                segments={32}
                color={wi === 0 ? '#b4fffc' : '#24dcd6'}
                opacity={vortexAlpha * 0.82}
                visible
                samplePoint={(s, out) => {
                  const ang = s * Math.PI * 2.2 + time * (4.5 + wi) + wi * Math.PI;
                  const r = lerp(0.55, 2.35, s);
                  out.set(Math.cos(ang) * r, 0.12 + s * 0.95 + Math.sin(s * 9) * 0.08, Math.sin(ang) * r);
                }}
                sampleWidth={(s) => 0.24 * Math.sin(s * Math.PI) * vortexAlpha}
              />
            ))}

            {/* TWO HUGE TILTED, COUNTER-ROTATING GOLDEN RINGS / HALO ARCS */}
            <group position={[0, 2.65, 0]} rotation={[0.42, 0.15, 0.22]}>
              <mesh rotation={[Math.PI / 2, 0, time * 2.1]} scale={[2.05, 2.05, 1]}>
                <ringGeometry args={[0.82, 0.98, 44, 1, 0.2, Math.PI * 1.45]} />
                <meshBasicMaterial color="#f5cf64" transparent opacity={vortexAlpha * 0.86} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
              </mesh>
            </group>
            <group position={[0, 3.15, 0]} rotation={[-0.36, -0.20, -0.26]}>
              <mesh rotation={[Math.PI / 2, 0, -time * 2.6 + 1.8]} scale={[1.68, 1.68, 1]}>
                <ringGeometry args={[0.78, 0.96, 44, 1, 0.4, Math.PI * 1.35]} />
                <meshBasicMaterial color="#ffe48f" transparent opacity={vortexAlpha * 0.88} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
              </mesh>
            </group>
            <pointLight position={[-0.3, 1.8, 0.8]} color="#4ef8f0" intensity={5.4 * vortexAlpha} distance={9.0} decay={2} />
          </group>

          {/* Articulated Water Dragon coiling straight UP the towering vortex column! */}
          <ArticulatedWaterDragon
            time={time}
            headU={dragonVortexHeadU}
            bodyLengthU={0.72}
            scale={0.96}
            opacity={vortexAlpha}
            visible
            evalPath={(u, out) => evalDragonVortexPath(u, targetRoot, out)}
          />
        </group>
      )}

      {/* === SHOT 7 (4.767 - 6.00s): SCREEN-FILLING RADIAL SHATTER EXPLOSION === */}
      {shatterActive && (
        <group position={[tx - 0.15, 1.55, tz]}>
          {shatterFlash > 0.02 && (
            <>
              <mesh scale={[0.55 * shatterFlash + 0.12, 0.55 * shatterFlash + 0.12, 0.55 * shatterFlash + 0.12]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial color="#f2fffe" transparent opacity={shatterFlash * 0.92} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh scale={[1.15 * shatterFlash + 0.24, 1.15 * shatterFlash + 0.24, 1.15 * shatterFlash + 0.24]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial color="#36efe7" transparent opacity={shatterFlash * 0.36} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            </>
          )}
          {/* Expanding shatter ring */}
          {dtShatter < 0.55 && (
            <mesh rotation={[0.12, Math.PI * 0.22, 0]} scale={[0.3 + 3.4 * Math.pow(dtShatter / 0.55, 0.58), 0.3 + 3.4 * Math.pow(dtShatter / 0.55, 0.58), 1]}>
              <ringGeometry args={[0.84, 0.98, 44]} />
              <meshBasicMaterial color="#ccfffe" transparent opacity={(1 - smoothstep(dtShatter / 0.55)) * 0.85} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
          )}
          <pointLight position={[-0.2, 0.2, 0.8]} color="#78fff9" intensity={6.2 * Math.exp(-dtShatter * 6.5)} distance={10.0} decay={2} />
        </group>
      )}

      {/* === 140 BOUNDED INSTANCED PETALS, WATER DROPLETS & SHATTER WISPS === */}
      <instancedMesh ref={instRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.90} blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};
