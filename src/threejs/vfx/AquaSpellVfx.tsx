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
import type {Vec3} from '../characterV1';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};

/** Deterministic hash in [0, 1) for seeded particle motion (zero Math.random). */
const hash01 = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/**
 * Evaluates a point along the original serpent-like fluid spell trajectory from releasePalmPos to strikePos.
 * Produces an elegant arched & sinuous S-curve with smooth directional acceleration.
 */
export function evalSpellTrajectory(
  u: number,
  startPos: Vec3,
  endPos: Vec3,
  time: number,
  out = new Vector3(),
): Vector3 {
  const t = clamp01(u);
  // Base cubic-like arch from palm up and across to target strike emblem
  const x = lerp(startPos[0], endPos[0], t);
  const archY = Math.sin(t * Math.PI) * 0.56 + Math.sin(t * Math.PI * 2.0) * 0.14;
  const y = lerp(startPos[1], endPos[1], t) + archY;

  // Fluid serpent-like lateral weave that tapers cleanly to 0 at start & exact impact
  const env = Math.sin(t * Math.PI);
  const wavePhase = t * Math.PI * 2.6 - time * 5.2;
  const z = lerp(startPos[2], endPos[2], t) + env * (0.36 * Math.sin(wavePhase) + 0.12 * Math.cos(t * Math.PI * 1.5));

  return out.set(x, y, z);
}

/**
 * Reusable preallocated tapered ribbon mesh (crossed twin-plane quad strip so it reads
 * cleanly from any camera angle without looking like a rigid constant-width pipe).
 */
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
          opacity={opacity * 0.88}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
};

const PARTICLE_COUNT = 72;

/**
 * Reusable Phase 7 Aqua-Energy Combat VFX System.
 * Strictly deterministic from absolute Remotion `time`; zero physics state or per-frame allocations.
 */
export const AquaSpellVfx = ({
  time,
  palmPos,
  releasePalmPos,
  strikePos,
  releaseTime,
  impactTime,
}: {
  time: number;
  palmPos: Vec3;
  releasePalmPos: Vec3;
  strikePos: Vec3;
  releaseTime: number;
  impactTime: number;
}) => {
  // === 1. ENERGY FORMATION AT PALM (0.90s .. releaseTime + 0.18s) ===
  const gatherIn = smoothstep((time - 0.90) / 0.45);
  const gatherOut = 1 - smoothstep((time - (releaseTime - 0.04)) / 0.22);
  const gatherAlpha = clamp01(gatherIn * gatherOut);
  const pulseBeat = 1 + 0.08 * Math.sin(time * 16.0);
  const orbRadius = (0.045 + 0.062 * smoothstep((time - 0.95) / 0.95)) * pulseBeat;

  // === 2. SERPENT-LIKE FLUID MAGICAL CURRENT (releaseTime .. impactTime + 0.35s) ===
  const travelDur = Math.max(0.2, impactTime - releaseTime);
  const rawU = (time - releaseTime) / travelDur;
  const currentActive = time >= releaseTime - 0.02 && time <= impactTime + 0.42;
  // Accelerating head progress; tail catches up into the impact point cleanly
  const uHead = clamp01(Math.pow(clamp01(rawU), 1.24));
  const tailLag = 0.44;
  const uTail = clamp01((rawU - tailLag) / (1 - tailLag * 0.45));
  const currentFadeIn = smoothstep((time - releaseTime) / 0.10);
  const currentFadeOut = 1 - smoothstep((time - (impactTime + 0.04)) / 0.34);
  const currentAlpha = currentActive ? clamp01(currentFadeIn * currentFadeOut) : 0;

  // Head position & tangent for leading crest + traveling point light
  const headPos = useMemo(() => new Vector3(), []);
  const headNext = useMemo(() => new Vector3(), []);
  const headQuat = useMemo(() => new Quaternion(), []);
  if (currentActive) {
    evalSpellTrajectory(uHead, releasePalmPos, strikePos, time, headPos);
    evalSpellTrajectory(Math.max(0, uHead - 0.03), releasePalmPos, strikePos, time, headNext);
    const dir = headPos.clone().sub(headNext);
    if (dir.lengthSq() > 1e-6) {
      headQuat.setFromUnitVectors(new Vector3(1, 0, 0), dir.normalize());
    }
  }

  // === 3. IMPACT FLASH & EXPANDING RINGS (strictly t >= impactTime) ===
  const dtImp = time - impactTime;
  const impactActive = dtImp >= 0 && dtImp <= 1.25;
  const impactFlash = impactActive ? Math.exp(-dtImp * 10.5) : 0;
  const ring1U = impactActive ? clamp01(dtImp / 0.48) : 0;
  const ring1Scale = 0.14 + 1.38 * Math.pow(ring1U, 0.58);
  const ring1Opacity = impactActive ? (1 - smoothstep(ring1U)) * 0.85 : 0;

  const ring2U = impactActive ? clamp01((dtImp - 0.06) / 0.58) : 0;
  const ring2Scale = 0.12 + 1.75 * Math.pow(ring2U, 0.62);
  const ring2Opacity = impactActive && dtImp > 0.06 ? (1 - smoothstep(ring2U)) * 0.55 : 0;

  // === 4. BOUNDED INSTANCED PARTICLE FIELD (72 seeded diamonds, zero allocations) ===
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
      const hueMix = hash01(i * 19.3 + 7);
      tmpColor.set(hueMix > 0.55 ? '#b8fffb' : hueMix > 0.25 ? '#42ece4' : '#1bb5c2');
      mesh.setColorAt(i, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tmpColor]);

  // Deterministically update all 72 particle transforms in useLayoutEffect so even frame 0
  // of a single-frame still never renders uninitialized unit-scale instances at [0, 0, 0].
  useLayoutEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let scale = 0;
      if (i < 24) {
        // Group A (0..23): Gather drift sparks drawn softly into palm (0.90..2.25s)
        if (gatherAlpha > 0.01) {
          const seed = i + 11;
          const period = 0.72 + hash01(seed * 3.1) * 0.48;
          const phase = ((time - 0.85) / period + hash01(seed * 7.7)) % 1;
          const r = lerp(0.58, 0.06, smoothstep(phase));
          const ang = hash01(seed * 13.3) * Math.PI * 2 + phase * 3.4;
          const elev = (hash01(seed * 5.9) - 0.45) * 0.45 * (1 - phase * 0.7);
          dummyPos.set(
            palmPos[0] + Math.cos(ang) * r,
            palmPos[1] + elev + phase * 0.08,
            palmPos[2] + Math.sin(ang) * r,
          );
          scale = (0.014 + hash01(seed * 17.1) * 0.016) * Math.sin(phase * Math.PI) * gatherAlpha;
        }
      } else if (i < 48) {
        // Group B (24..47): Serpent wake trail embers along trajectory (releaseTime..impactTime+1.0s)
        const j = i - 24;
        const spawnU = 0.04 + (j / 24) * 0.92;
        const spawnT = releaseTime + Math.pow(spawnU, 1 / 1.24) * travelDur;
        const age = time - spawnT;
        const life = 0.65 + hash01(j * 9.7 + 41) * 0.45;
        if (age > 0 && age < life) {
          const p = age / life;
          evalSpellTrajectory(spawnU, releasePalmPos, strikePos, spawnT, dummyPos);
          const scatterX = (hash01(j * 3.7 + 101) - 0.5) * 0.24;
          const scatterY = (hash01(j * 5.3 + 202) - 0.25) * 0.30 + age * 0.26;
          const scatterZ = (hash01(j * 8.1 + 303) - 0.5) * 0.32;
          dummyPos.x += scatterX * p;
          dummyPos.y += scatterY * p;
          dummyPos.z += scatterZ * p;
          scale = (0.016 + hash01(j * 11.3 + 5) * 0.018) * (1 - smoothstep(p));
        }
      } else {
        // Group C (48..71): Directional impact shards & lingering recovery embers (impactTime..6.0s)
        const k = i - 48;
        const age = time - impactTime;
        const life = 0.85 + hash01(k * 6.3 + 73) * 1.45;
        if (age > 0 && age < life) {
          const p = age / life;
          const drag = 1 - Math.exp(-age * 2.6);
          const theta = (hash01(k * 11.9 + 19) - 0.5) * Math.PI * 1.5;
          const phi = (hash01(k * 15.1 + 31) - 0.35) * Math.PI * 0.9;
          const speed = 0.75 + hash01(k * 4.7 + 53) * 1.45;
          // Cone biased outward/back from target impact face (-X / radial / +Y)
          const vx = -Math.abs(Math.cos(theta)) * 0.55 * speed + (hash01(k * 2.9) - 0.5) * 0.9;
          const vy = (0.35 + Math.sin(phi) * 0.85) * speed;
          const vz = Math.sin(theta) * speed;
          dummyPos.set(
            strikePos[0] + vx * drag * 0.95,
            Math.max(0.04, strikePos[1] + vy * drag * 0.78 - 0.32 * age * age),
            strikePos[2] + vz * drag * 0.95,
          );
          scale = (0.018 + hash01(k * 13.7 + 9) * 0.022) * (1 - smoothstep(p));
        }
      }

      if (scale <= 0.001) {
        dummyScale.set(0, 0, 0);
        dummyPos.set(0, -10, 0);
      } else {
        dummyScale.set(scale, scale * 1.45, scale);
      }
      dummyQuat.setFromAxisAngle(new Vector3(0.4, 1, 0.2).normalize(), time * 3.5 + i);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      mesh.setMatrixAt(i, dummyMat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [time, palmPos, releasePalmPos, strikePos, releaseTime, impactTime, travelDur, gatherAlpha, dummyMat, dummyPos, dummyQuat, dummyScale]);

  // Dynamic light intensities (restrained so caster & stone never blow out)
  const palmLightIntensity = gatherAlpha * 2.4 + (time >= releaseTime - 0.06 && time < releaseTime + 0.25 ? 1.4 * Math.exp(-(Math.max(0, time - releaseTime)) * 10) : 0);
  const travelLightIntensity = currentActive ? 3.2 * currentAlpha : 0;
  const impactLightIntensity = impactActive ? 5.2 * Math.exp(-dtImp * 6.5) : 0;

  return (
    <group name="Aqua Spell VFX">
      {/* === 1. PALM ENERGY SPHERE & 3 CURVED GATHER RIBBONS === */}
      <group position={[palmPos[0], palmPos[1], palmPos[2]]} visible={gatherAlpha > 0.01}>
        {/* Crisp white-cyan inner core */}
        <mesh scale={[orbRadius, orbRadius, orbRadius]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial color="#e8fffe" transparent opacity={gatherAlpha * 0.95} />
        </mesh>
        {/* Restrained turquoise halo shell */}
        <mesh scale={[orbRadius * 1.65, orbRadius * 1.65, orbRadius * 1.65]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial
            color="#2ee6de"
            transparent
            opacity={gatherAlpha * 0.36}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {[0, 1, 2].map((ri) => {
        const tilt = (ri * Math.PI) / 3 + 0.35;
        const speed = 3.2 + ri * 0.55;
        const rBase = 0.16 + ri * 0.035;
        return (
          <TaperedRibbon
            key={`gather-${ri}`}
            segments={18}
            color={ri === 0 ? '#a8fffb' : '#2cded8'}
            opacity={gatherAlpha * (ri === 0 ? 0.78 : 0.56)}
            visible={gatherAlpha > 0.01}
            samplePoint={(s, out) => {
              const ang = time * speed + ri * 2.094 + s * Math.PI * 1.35;
              const r = rBase * (0.72 + 0.28 * Math.sin(s * Math.PI));
              const lx = Math.cos(ang) * r;
              const ly = Math.sin(ang) * r * Math.cos(tilt);
              const lz = Math.sin(ang) * r * Math.sin(tilt);
              out.set(palmPos[0] + lx, palmPos[1] + ly, palmPos[2] + lz);
            }}
            sampleWidth={(s) => 0.028 * Math.sin(s * Math.PI) * gatherAlpha}
          />
        );
      })}

      {/* Controlled illumination on caster's hand and face */}
      {palmLightIntensity > 0.02 && (
        <pointLight
          position={[palmPos[0] + 0.06, palmPos[1] + 0.05, palmPos[2] + 0.12]}
          color="#4cf0e8"
          intensity={palmLightIntensity}
          distance={3.6}
          decay={2}
        />
      )}

      {/* === 2. SERPENT-LIKE FLUID AQUA ENERGY CURRENT === */}
      {/* Primary fluid tapered spine */}
      <TaperedRibbon
        segments={44}
        color="#7afff8"
        opacity={currentAlpha * 0.92}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectory(u, releasePalmPos, strikePos, time, out);
        }}
        sampleWidth={(s) => {
          // Razor tail at s=0 -> graceful serpent-crest bulge at s=0.88 -> pointed tip at s=1.0
          const headTaper = s > 0.88 ? (1 - s) / 0.12 : 1;
          const bodyProfile = Math.pow(s, 0.75) * headTaper;
          return 0.165 * bodyProfile * currentAlpha;
        }}
      />

      {/* Secondary intertwining aqua stream A (bright seafoam) */}
      <TaperedRibbon
        segments={44}
        color="#c6fffc"
        opacity={currentAlpha * 0.78}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectory(u, releasePalmPos, strikePos, time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 18.0 - time * 12.0;
          out.y += Math.sin(ph) * 0.16 * env;
          out.z += Math.cos(ph) * 0.16 * env;
        }}
        sampleWidth={(s) => 0.062 * Math.sin(s * Math.PI) * currentAlpha}
      />

      {/* Secondary intertwining aqua stream B (deeper jade-teal counter-helix) */}
      <TaperedRibbon
        segments={44}
        color="#14b8c8"
        opacity={currentAlpha * 0.80}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectory(u, releasePalmPos, strikePos, time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 15.0 - time * 10.0 + Math.PI;
          out.y += Math.sin(ph) * 0.20 * env;
          out.z += Math.cos(ph) * 0.20 * env;
        }}
        sampleWidth={(s) => 0.078 * Math.sin(s * Math.PI) * currentAlpha}
      />

      {/* Fine trailing seafoam wisp C for fluid organic breakup */}
      <TaperedRibbon
        segments={36}
        color="#e6fffe"
        opacity={currentAlpha * 0.65}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectory(u, releasePalmPos, strikePos, time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 22.0 - time * 14.0 + 1.9;
          out.y += Math.cos(ph) * 0.12 * env + 0.04 * env;
          out.z += Math.sin(ph) * 0.14 * env;
        }}
        sampleWidth={(s) => 0.032 * Math.sin(s * Math.PI) * currentAlpha}
      />

      {/* Sleek leading fluid crest spark at uHead */}
      {currentActive && uHead < 0.995 && (
        <group position={[headPos.x, headPos.y, headPos.z]} quaternion={headQuat}>
          <mesh scale={[0.14, 0.046, 0.046]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial
              color="#f2fffe"
              transparent
              opacity={currentAlpha * 0.95}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh scale={[0.24, 0.095, 0.095]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial
              color="#34e8e0"
              transparent
              opacity={currentAlpha * 0.38}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Traveling dynamic aqua light sweeping across the stone platform */}
      {travelLightIntensity > 0.02 && (
        <pointLight
          position={[headPos.x, headPos.y + 0.1, headPos.z + 0.2]}
          color="#46f2ea"
          intensity={travelLightIntensity}
          distance={5.0}
          decay={2}
        />
      )}

      {/* === 3. IMPACT FLASH, EXPANDING RINGS & SPLASH RIBBONS (strictly t >= impactTime) === */}
      {impactActive && (
        <group position={[strikePos[0], strikePos[1], strikePos[2]]}>
          {/* Crisp impact core flash */}
          {impactFlash > 0.02 && (
            <>
              <mesh scale={[0.36 * impactFlash + 0.08, 0.36 * impactFlash + 0.08, 0.36 * impactFlash + 0.08]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial
                  color="#f0fffe"
                  transparent
                  opacity={impactFlash * 0.95}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <mesh scale={[0.72 * impactFlash + 0.16, 0.72 * impactFlash + 0.16, 0.72 * impactFlash + 0.16]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial
                  color="#2ee8df"
                  transparent
                  opacity={impactFlash * 0.45}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </>
          )}

          {/* Expanding concentric impact rings angled cleanly for 3/4 camera readability */}
          {ring1Opacity > 0.01 && (
            <mesh rotation={[0.15, Math.PI * 0.34, 0]} scale={[ring1Scale, ring1Scale, 1]}>
              <ringGeometry args={[0.74, 0.96, 36]} />
              <meshBasicMaterial
                color="#9efffb"
                transparent
                opacity={ring1Opacity}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
          )}
          {ring2Opacity > 0.01 && (
            <mesh rotation={[-0.12, Math.PI * 0.44, 0]} scale={[ring2Scale, ring2Scale, 1]}>
              <ringGeometry args={[0.82, 0.94, 36]} />
              <meshBasicMaterial
                color="#25d4d0"
                transparent
                opacity={ring2Opacity}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
          )}
          {/* Subtle floor shockwave ring beneath the target */}
          {ring1Opacity > 0.01 && (
            <mesh position={[0.15, -strikePos[1] + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[ring1Scale * 0.85, ring1Scale * 0.85, 1]}>
              <ringGeometry args={[0.78, 0.96, 36]} />
              <meshBasicMaterial
                color="#3ce8e0"
                transparent
                opacity={ring1Opacity * 0.55}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
          )}

          {/* 3 short curling aqua splash wisps radiating off the impact face */}
          {[0, 1, 2].map((wi) => {
            const wU = clamp01(dtImp / 0.52);
            const wOp = (1 - smoothstep(wU)) * 0.82;
            const ang = (wi - 1) * 0.95 + 0.25;
            return (
              <TaperedRibbon
                key={`splash-${wi}`}
                segments={14}
                color={wi === 1 ? '#d8fffe' : '#32e5de'}
                opacity={wOp}
                visible={wOp > 0.01}
                samplePoint={(s, out) => {
                  const r = (0.12 + 0.95 * Math.pow(wU, 0.65)) * s;
                  const curl = Math.sin(s * Math.PI) * 0.16;
                  out.set(
                    -r * 0.52 - curl,
                    Math.sin(ang) * r + 0.18 * s * s,
                    Math.cos(ang) * r * 0.85,
                  );
                }}
                sampleWidth={(s) => 0.055 * Math.sin(s * Math.PI) * (1 - wU * 0.6)}
              />
            );
          })}

          {/* Controlled impact light */}
          {impactLightIntensity > 0.02 && (
            <pointLight
              position={[-0.25, 0.1, 0.2]}
              color="#64fff8"
              intensity={impactLightIntensity}
              distance={6.0}
              decay={2}
            />
          )}
        </group>
      )}

      {/* === 4. BOUNDED INSTANCED PARTICLE SHARDS (72 instances) === */}
      <instancedMesh ref={instRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.88}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
};
