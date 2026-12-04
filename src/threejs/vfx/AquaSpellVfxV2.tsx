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

const hash01 = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/**
 * V2 Serpent-Like Fluid Energy Trajectory:
 * Stronger organic curvature with graceful upward crest, fluid lateral S-weave,
 * and decisive dive straight into the exact strike point at u = 1.
 */
export function evalSpellTrajectoryV2(
  u: number,
  startPos: Vec3,
  endPos: Vec3,
  time: number,
  out = new Vector3(),
): Vector3 {
  const t = clamp01(u);
  const x = lerp(startPos[0], endPos[0], t);
  const env = Math.sin(t * Math.PI);
  const archY = env * 0.64 + Math.sin(t * Math.PI * 2.0) * 0.18 * env;
  const y = lerp(startPos[1], endPos[1], t) + archY;
  const wavePhase = t * Math.PI * 3.0 - time * 6.2;
  const z = lerp(startPos[2], endPos[2], t) + env * (0.44 * Math.sin(wavePhase) + 0.14 * Math.cos(t * Math.PI * 1.6));
  return out.set(x, y, z);
}

const TaperedRibbonV2 = ({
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
          opacity={opacity * 0.86}
          blending={AdditiveBlending}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
};

const PARTICLE_COUNT = 84;

/**
 * Reusable Phase 7 V2 Aqua-Energy Combat VFX System.
 * Synchronized tightly to palmWorldPos during charging & draw-back, detaches cleanly at releaseTime,
 * accelerates with layered serpent-like tapered flow, and triggers synchronized target impact burst.
 */
export const AquaSpellVfxV2 = ({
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
  // === 1. PALM ENERGY FORMATION (0.85s .. releaseTime + 0.08s; moves with palm during coil & thrust!) ===
  const gatherIn = smoothstep((time - 0.85) / 0.45);
  const gatherOut = 1 - smoothstep((time - (releaseTime - 0.03)) / 0.14);
  const gatherAlpha = clamp01(gatherIn * gatherOut);
  const chargeIntensity = smoothstep((time - 1.0) / 1.15);
  const pulseBeat = 1 + 0.09 * Math.sin(time * 18.0);
  const orbRadius = (0.044 + 0.068 * chargeIntensity) * pulseBeat;

  // === 2. FLUID SERPENT CURRENT (releaseTime .. impactTime + 0.38s) ===
  const travelDur = Math.max(0.2, impactTime - releaseTime);
  const rawU = (time - releaseTime) / travelDur;
  const currentActive = time >= releaseTime && time <= impactTime + 0.40;
  // Clear acceleration curve (launches crisply and rockets into impact at u=1)
  const uHead = clamp01(Math.pow(clamp01(rawU), 1.32));
  const tailLag = 0.48;
  const uTail = clamp01((rawU - tailLag) / (1 - tailLag * 0.42));
  const currentFadeIn = smoothstep((time - releaseTime) / 0.07);
  const currentFadeOut = 1 - smoothstep((time - (impactTime + 0.03)) / 0.34);
  const currentAlpha = currentActive ? clamp01(currentFadeIn * currentFadeOut) : 0;

  const headPos = useMemo(() => new Vector3(), []);
  const headPrev = useMemo(() => new Vector3(), []);
  const headQuat = useMemo(() => new Quaternion(), []);
  if (currentActive) {
    evalSpellTrajectoryV2(uHead, releasePalmPos, strikePos, time, headPos);
    evalSpellTrajectoryV2(Math.max(0, uHead - 0.03), releasePalmPos, strikePos, time, headPrev);
    const dir = headPos.clone().sub(headPrev);
    if (dir.lengthSq() > 1e-6) {
      headQuat.setFromUnitVectors(new Vector3(1, 0, 0), dir.normalize());
    }
  }

  // === 3. SYNCHRONIZED IMPACT BURST (strictly t >= impactTime) ===
  const dtImp = time - impactTime;
  const impactActive = dtImp >= 0 && dtImp <= 1.55;
  const impactFlash = impactActive ? Math.exp(-dtImp * 12.0) : 0;
  const ring1U = impactActive ? clamp01(dtImp / 0.46) : 0;
  const ring1Scale = 0.14 + 1.62 * Math.pow(ring1U, 0.56);
  const ring1Opacity = impactActive ? (1 - smoothstep(ring1U)) * 0.88 : 0;

  const ring2U = impactActive ? clamp01((dtImp - 0.05) / 0.58) : 0;
  const ring2Scale = 0.12 + 2.05 * Math.pow(ring2U, 0.60);
  const ring2Opacity = impactActive && dtImp > 0.05 ? (1 - smoothstep(ring2U)) * 0.60 : 0;

  // === 4. BOUNDED INSTANCED PARTICLES (84 instances, initialized in useLayoutEffect) ===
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
      const m = hash01(i * 19.3 + 7);
      tmpColor.set(m > 0.62 ? '#b8fffb' : m > 0.25 ? '#36e8e0' : '#12a4b8');
      mesh.setColorAt(i, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tmpColor]);

  useLayoutEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let scale = 0;
      if (i < 24) {
        // Group A: Gather drift sparks anchored to moving palmPos
        if (gatherAlpha > 0.01) {
          const seed = i + 11;
          const period = 0.68 + hash01(seed * 3.1) * 0.44;
          const phase = ((time - 0.80) / period + hash01(seed * 7.7)) % 1;
          const r = lerp(0.54, 0.05, smoothstep(phase));
          const ang = hash01(seed * 13.3) * Math.PI * 2 + phase * 3.8;
          const elev = (hash01(seed * 5.9) - 0.45) * 0.42 * (1 - phase * 0.7);
          dummyPos.set(
            palmPos[0] + Math.cos(ang) * r,
            palmPos[1] + elev + phase * 0.06,
            palmPos[2] + Math.sin(ang) * r,
          );
          scale = (0.013 + hash01(seed * 17.1) * 0.015) * Math.sin(phase * Math.PI) * gatherAlpha;
        }
      } else if (i < 52) {
        // Group B: Fluid wake embers along trajectory
        const j = i - 24;
        const spawnU = 0.04 + (j / 28) * 0.92;
        const spawnT = releaseTime + Math.pow(spawnU, 1 / 1.32) * travelDur;
        const age = time - spawnT;
        const life = 0.60 + hash01(j * 9.7 + 41) * 0.48;
        if (age > 0 && age < life) {
          const p = age / life;
          evalSpellTrajectoryV2(spawnU, releasePalmPos, strikePos, spawnT, dummyPos);
          dummyPos.x += (hash01(j * 3.7 + 101) - 0.5) * 0.24 * p;
          dummyPos.y += ((hash01(j * 5.3 + 202) - 0.25) * 0.30 + age * 0.28) * p;
          dummyPos.z += (hash01(j * 8.1 + 303) - 0.5) * 0.34 * p;
          scale = (0.016 + hash01(j * 11.3 + 5) * 0.018) * (1 - smoothstep(p));
        }
      } else {
        // Group C: 32 directional impact burst shards dissipating through recovery
        const k = i - 52;
        const age = time - impactTime;
        const life = 0.85 + hash01(k * 6.3 + 73) * 1.55;
        if (age > 0 && age < life) {
          const p = age / life;
          const drag = 1 - Math.exp(-age * 2.8);
          const theta = (hash01(k * 11.9 + 19) - 0.5) * Math.PI * 1.65;
          const phi = (hash01(k * 15.1 + 31) - 0.35) * Math.PI * 0.95;
          const speed = 0.95 + hash01(k * 4.7 + 53) * 1.65;
          const vx = -Math.abs(Math.cos(theta)) * 0.62 * speed + (hash01(k * 2.9) - 0.5) * 0.95;
          const vy = (0.38 + Math.sin(phi) * 0.88) * speed;
          const vz = Math.sin(theta) * speed;
          dummyPos.set(
            strikePos[0] + vx * drag * 1.05,
            Math.max(0.04, strikePos[1] + vy * drag * 0.85 - 0.30 * age * age),
            strikePos[2] + vz * drag * 1.05,
          );
          scale = (0.019 + hash01(k * 13.7 + 9) * 0.024) * (1 - smoothstep(p));
        }
      }

      if (scale <= 0.001) {
        dummyScale.set(0, 0, 0);
        dummyPos.set(0, -10, 0);
      } else {
        dummyScale.set(scale, scale * 1.5, scale);
      }
      dummyQuat.setFromAxisAngle(new Vector3(0.4, 1, 0.2).normalize(), time * 3.8 + i);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      mesh.setMatrixAt(i, dummyMat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [
    time,
    palmPos,
    releasePalmPos,
    strikePos,
    releaseTime,
    impactTime,
    travelDur,
    gatherAlpha,
    dummyMat,
    dummyPos,
    dummyQuat,
    dummyScale,
  ]);

  const palmLightIntensity =
    gatherAlpha * (1.8 + 1.2 * chargeIntensity) +
    (time >= releaseTime - 0.05 && time < releaseTime + 0.22
      ? 1.8 * Math.exp(-Math.max(0, time - releaseTime) * 11)
      : 0);
  const travelLightIntensity = currentActive ? 3.5 * currentAlpha : 0;
  const impactLightIntensity = impactActive ? 5.6 * Math.exp(-dtImp * 6.0) : 0;

  return (
    <group name="Aqua Spell VFX V2">
      {/* === 1. PALM FORMATION CORE & 3 CURVED RIBBONS (locked to palmPos) === */}
      <group position={[palmPos[0], palmPos[1], palmPos[2]]} visible={gatherAlpha > 0.01}>
        <mesh scale={[orbRadius, orbRadius, orbRadius]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial color="#d8fffe" transparent opacity={gatherAlpha * 0.92} />
        </mesh>
        <mesh scale={[orbRadius * 1.72, orbRadius * 1.72, orbRadius * 1.72]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial
            color="#24ded6"
            transparent
            opacity={gatherAlpha * 0.34}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {[0, 1, 2].map((ri) => {
        const tilt = (ri * Math.PI) / 3 + 0.35;
        const speed = 3.5 + ri * 0.6;
        const rBase = (0.15 + ri * 0.036) * (0.85 + 0.22 * chargeIntensity);
        return (
          <TaperedRibbonV2
            key={`gather-${ri}`}
            segments={18}
            color={ri === 0 ? '#96fff9' : '#22d4ce'}
            opacity={gatherAlpha * (ri === 0 ? 0.78 : 0.56)}
            visible={gatherAlpha > 0.01}
            samplePoint={(s, out) => {
              const ang = time * speed + ri * 2.094 + s * Math.PI * 1.35;
              const r = rBase * (0.72 + 0.28 * Math.sin(s * Math.PI));
              out.set(
                palmPos[0] + Math.cos(ang) * r,
                palmPos[1] + Math.sin(ang) * r * Math.cos(tilt),
                palmPos[2] + Math.sin(ang) * r * Math.sin(tilt),
              );
            }}
            sampleWidth={(s) => 0.028 * Math.sin(s * Math.PI) * gatherAlpha}
          />
        );
      })}

      {palmLightIntensity > 0.02 && (
        <pointLight
          position={[palmPos[0] + 0.06, palmPos[1] + 0.05, palmPos[2] + 0.14]}
          color="#42eee6"
          intensity={palmLightIntensity}
          distance={3.8}
          decay={2}
        />
      )}

      {/* === 2. FLUID SERPENT-LIKE ENERGY CURRENT === */}
      {/* Core aqua spine with sculpted serpent-crest bulge & razor wispy tail */}
      <TaperedRibbonV2
        segments={48}
        color="#4cf0e8"
        opacity={currentAlpha * 0.88}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectoryV2(u, releasePalmPos, strikePos, time, out);
        }}
        sampleWidth={(s) => {
          const headTaper = s > 0.86 ? (1 - s) / 0.14 : 1;
          const crestBulge = s > 0.72 && s <= 0.90 ? 1 + 0.35 * Math.sin(((s - 0.72) / 0.18) * Math.PI) : 1;
          return 0.185 * Math.pow(s, 0.78) * headTaper * crestBulge * currentAlpha;
        }}
      />

      {/* Luminous inner core thread (narrower cyan-white, avoids white washout) */}
      <TaperedRibbonV2
        segments={44}
        color="#d4fffe"
        opacity={currentAlpha * 0.72}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectoryV2(u, releasePalmPos, strikePos, time, out);
        }}
        sampleWidth={(s) => {
          const headTaper = s > 0.88 ? (1 - s) / 0.12 : 1;
          return 0.068 * Math.pow(s, 0.85) * headTaper * currentAlpha;
        }}
      />

      {/* Intertwining seafoam stream A */}
      <TaperedRibbonV2
        segments={44}
        color="#9cfff9"
        opacity={currentAlpha * 0.76}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectoryV2(u, releasePalmPos, strikePos, time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 19.0 - time * 13.0;
          out.y += Math.sin(ph) * 0.18 * env;
          out.z += Math.cos(ph) * 0.18 * env;
        }}
        sampleWidth={(s) => 0.062 * Math.sin(s * Math.PI) * currentAlpha}
      />

      {/* Deep jade-teal counter-helix B */}
      <TaperedRibbonV2
        segments={44}
        color="#10a8bc"
        opacity={currentAlpha * 0.82}
        visible={currentActive && uHead > uTail + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(uTail, uHead, s);
          evalSpellTrajectoryV2(u, releasePalmPos, strikePos, time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 16.0 - time * 10.5 + Math.PI;
          out.y += Math.sin(ph) * 0.22 * env;
          out.z += Math.cos(ph) * 0.22 * env;
        }}
        sampleWidth={(s) => 0.088 * Math.sin(s * Math.PI) * currentAlpha}
      />

      {/* Sculpted leading crest spark at uHead */}
      {currentActive && uHead < 0.995 && (
        <group position={[headPos.x, headPos.y, headPos.z]} quaternion={headQuat}>
          <mesh scale={[0.16, 0.052, 0.052]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial
              color="#d8fffe"
              transparent
              opacity={currentAlpha * 0.92}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh scale={[0.28, 0.11, 0.11]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshBasicMaterial
              color="#22e2da"
              transparent
              opacity={currentAlpha * 0.36}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {travelLightIntensity > 0.02 && (
        <pointLight
          position={[headPos.x, headPos.y + 0.1, headPos.z + 0.22]}
          color="#3cf0e8"
          intensity={travelLightIntensity}
          distance={5.4}
          decay={2}
        />
      )}

      {/* === 3. SYNCHRONIZED IMPACT FLASH, SHOCKWAVE RINGS & 5 SPLASH WISPS === */}
      {impactActive && (
        <group position={[strikePos[0], strikePos[1], strikePos[2]]}>
          {impactFlash > 0.02 && (
            <>
              <mesh scale={[0.28 * impactFlash + 0.06, 0.28 * impactFlash + 0.06, 0.28 * impactFlash + 0.06]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial
                  color="#e2fffe"
                  transparent
                  opacity={impactFlash * 0.88}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
              <mesh scale={[0.52 * impactFlash + 0.12, 0.52 * impactFlash + 0.12, 0.52 * impactFlash + 0.12]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial
                  color="#22e2d8"
                  transparent
                  opacity={impactFlash * 0.28}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </>
          )}

          {ring1Opacity > 0.01 && (
            <mesh rotation={[0.14, Math.PI * 0.34, 0]} scale={[ring1Scale, ring1Scale, 1]}>
              <ringGeometry args={[0.72, 0.96, 40]} />
              <meshBasicMaterial
                color="#96fff9"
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
              <ringGeometry args={[0.80, 0.95, 40]} />
              <meshBasicMaterial
                color="#1ecfd0"
                transparent
                opacity={ring2Opacity}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
          )}
          {ring1Opacity > 0.01 && (
            <mesh
              position={[0.15, -strikePos[1] + 0.03, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[ring1Scale * 0.95, ring1Scale * 0.95, 1]}
            >
              <ringGeometry args={[0.76, 0.96, 40]} />
              <meshBasicMaterial
                color="#32e4dc"
                transparent
                opacity={ring1Opacity * 0.58}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
          )}

          {[0, 1, 2, 3, 4].map((wi) => {
            const wU = clamp01(dtImp / 0.58);
            const wOp = (1 - smoothstep(wU)) * 0.85;
            const ang = (wi - 2) * 0.65 + 0.18;
            return (
              <TaperedRibbonV2
                key={`splash-${wi}`}
                segments={16}
                color={wi % 2 === 0 ? '#2ae0d8' : '#c6fffc'}
                opacity={wOp}
                visible={wOp > 0.01}
                samplePoint={(s, out) => {
                  const r = (0.14 + 1.25 * Math.pow(wU, 0.62)) * s;
                  const curl = Math.sin(s * Math.PI) * 0.20;
                  out.set(
                    -r * 0.56 - curl,
                    Math.sin(ang) * r + 0.22 * s * s,
                    Math.cos(ang) * r * 0.92,
                  );
                }}
                sampleWidth={(s) => 0.065 * Math.sin(s * Math.PI) * (1 - wU * 0.55)}
              />
            );
          })}

          {impactLightIntensity > 0.02 && (
            <pointLight
              position={[-0.28, 0.12, 0.25]}
              color="#58fff6"
              intensity={impactLightIntensity}
              distance={6.5}
              decay={2}
            />
          )}
        </group>
      )}

      {/* === 4. BOUNDED INSTANCED PARTICLE FIELD (84 shards) === */}
      <instancedMesh ref={instRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.86}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
};
