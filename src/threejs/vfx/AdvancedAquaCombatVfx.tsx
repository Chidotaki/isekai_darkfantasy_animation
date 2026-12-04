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
import type {CombatStrikeSpec} from '../animation/advancedCombat12sData';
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

/** Evaluates distinct directional curved trajectories for each of the 7 Fulgurant Leap-inspired hits. */
export function evalMultiHitTrajectory(
  u: number,
  origin: Vec3,
  strikePos: Vec3,
  arcType: string,
  time: number,
  out = new Vector3(),
): Vector3 {
  const t = clamp01(u);
  const env = Math.sin(t * Math.PI);
  const x = lerp(origin[0], strikePos[0], t);
  let y = lerp(origin[1], strikePos[1], t);
  let z = lerp(origin[2], strikePos[2], t);

  if (arcType === 'diagHigh') {
    y += env * 0.52;
    z += env * 0.35;
  } else if (arcType === 'lowLeft') {
    y -= env * 0.22;
    z -= env * 0.48;
  } else if (arcType === 'highRight') {
    y += env * 0.62;
    z += env * 0.44;
  } else if (arcType === 'flankLeft') {
    y += env * 0.32;
    z -= env * 1.05;
  } else if (arcType === 'flankRight') {
    y += env * 0.36;
    z += env * 1.05;
  } else if (arcType === 'overheadDive') {
    y += env * 1.28;
    z += env * 0.20 * Math.sin(t * Math.PI * 2);
  } else {
    // 'serpentFinisher': grand sweeping sinuous water-dragon current
    y += env * 0.88 + Math.sin(t * Math.PI * 2.0) * 0.22 * env;
    const wave = t * Math.PI * 3.2 - time * 6.8;
    z += env * (0.58 * Math.sin(wave) + 0.16 * Math.cos(t * Math.PI * 1.5));
  }
  return out.set(x, y, z);
}

/** Preallocated crossed-plane tapered ribbon strip (zero per-frame geometry allocation). */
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

const PARTICLE_COUNT = 120;

/**
 * Phase 8 Reusable Multi-Hit & Serpentine Finisher Aqua VFX System (12s, 7 hits).
 * Strictly deterministic from absolute Remotion `time`; zero physics state or per-frame allocations.
 */
export const AdvancedAquaCombatVfx = ({
  time,
  casterRoot,
  palmLPos,
  palmRPos,
  strikePos,
  strikes,
}: {
  time: number;
  casterRoot: Vec3;
  palmLPos: Vec3;
  palmRPos: Vec3;
  strikePos: Vec3;
  strikes: readonly CombatStrikeSpec[];
}) => {
  // === 1. EMPOWERED ACTIVATION LOTUS RING & PALM ORBS (1.40 - 2.65s) + FINISHER CHARGE (7.55 - 8.48s) ===
  const actIn = smoothstep((time - 1.38) / 0.42);
  const actOut = 1 - smoothstep((time - 2.48) / 0.28);
  const actAlpha = clamp01(actIn * actOut);

  const finChargeIn = smoothstep((time - 7.55) / 0.45);
  const finChargeOut = 1 - smoothstep((time - 8.38) / 0.16);
  const finChargeAlpha = clamp01(finChargeIn * finChargeOut);

  const gatherCenter: Vec3 =
    finChargeAlpha > 0.05
      ? [
          (palmLPos[0] + palmRPos[0]) * 0.5 + 0.06,
          (palmLPos[1] + palmRPos[1]) * 0.5 + 0.02,
          (palmLPos[2] + palmRPos[2]) * 0.5,
        ]
      : time < 1.95
        ? [
            (palmLPos[0] + palmRPos[0]) * 0.5,
            (palmLPos[1] + palmRPos[1]) * 0.5,
            (palmLPos[2] + palmRPos[2]) * 0.5,
          ]
        : palmLPos;

  const orbAlpha = Math.max(actAlpha, finChargeAlpha);
  const orbRadius = (0.048 + 0.062 * (finChargeAlpha > 0.1 ? finChargeAlpha * 1.25 : actAlpha)) * (1 + 0.08 * Math.sin(time * 20));

  // === 2. FINISHER SERPENTINE CURRENT STATE (Hit 7) ===
  const finisher = strikes[strikes.length - 1];
  const finTravelDur = Math.max(0.2, finisher.impactTime - finisher.releaseTime);
  const finRawU = (time - finisher.releaseTime) / finTravelDur;
  const finActive = time >= finisher.releaseTime && time <= finisher.impactTime + 0.48;
  const finHeadU = clamp01(Math.pow(clamp01(finRawU), 1.28));
  const finTailU = clamp01((finRawU - 0.52) / (1 - 0.52 * 0.42));
  const finAlpha = finActive
    ? clamp01(smoothstep((time - finisher.releaseTime) / 0.08) * (1 - smoothstep((time - (finisher.impactTime + 0.05)) / 0.40)))
    : 0;

  const finHeadPos = useMemo(() => new Vector3(), []);
  const finHeadPrev = useMemo(() => new Vector3(), []);
  const finHeadQuat = useMemo(() => new Quaternion(), []);
  if (finActive) {
    evalMultiHitTrajectory(finHeadU, finisher.originPos, strikePos, 'serpentFinisher', time, finHeadPos);
    evalMultiHitTrajectory(Math.max(0, finHeadU - 0.03), finisher.originPos, strikePos, 'serpentFinisher', time, finHeadPrev);
    const dir = finHeadPos.clone().sub(finHeadPrev);
    if (dir.lengthSq() > 1e-6) finHeadQuat.setFromUnitVectors(new Vector3(1, 0, 0), dir.normalize());
  }

  // === 3. AGGREGATE MULTI-HIT IMPACT LIGHT & FINISHER BLAST ===
  let impactLightIntensity = 0;
  for (const s of strikes) {
    const dt = time - s.impactTime;
    if (dt >= 0 && dt < 0.7) {
      const base = s.phase === 'finisher' ? 6.4 : s.phase === 'blast' ? 3.8 : 2.6;
      impactLightIntensity += base * Math.exp(-dt * (s.phase === 'finisher' ? 5.2 : 9.5));
    }
  }
  const dtFin = time - finisher.impactTime;
  const finImpactActive = dtFin >= 0 && dtFin <= 2.3;
  const finFlash = finImpactActive ? Math.exp(-dtFin * 11.5) : 0;
  const finRing1U = finImpactActive ? clamp01(dtFin / 0.52) : 0;
  const finRing2U = finImpactActive ? clamp01((dtFin - 0.06) / 0.66) : 0;

  // === 4. BOUNDED INSTANCED PARTICLE FIELD (120 shards, initialized in useLayoutEffect) ===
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
      tmpColor.set(m > 0.65 ? '#c8fffc' : m > 0.28 ? '#38ece4' : '#12a4b8');
      mesh.setColorAt(i, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tmpColor]);

  useLayoutEffect(() => {
    const mesh = instRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let scale = 0;
      if (i < 28) {
        // Group A (0..27): Rising lotus activation & finisher charge sparks around caster/palm
        if (orbAlpha > 0.01) {
          const seed = i + 17;
          const period = 0.72 + hash01(seed * 3.1) * 0.45;
          const phase = ((time - 1.3) / period + hash01(seed * 7.7)) % 1;
          const r = lerp(0.72, 0.08, smoothstep(phase));
          const ang = hash01(seed * 13.3) * Math.PI * 2 + phase * 3.8;
          const elev = (hash01(seed * 5.9) - 0.45) * 0.65 + phase * 0.25;
          dummyPos.set(
            gatherCenter[0] + Math.cos(ang) * r,
            Math.max(0.08, gatherCenter[1] + elev),
            gatherCenter[2] + Math.sin(ang) * r,
          );
          scale = (0.014 + hash01(seed * 17.1) * 0.016) * Math.sin(phase * Math.PI) * orbAlpha;
        }
      } else if (i < 76) {
        // Group B (28..75): Multi-hit impact sparks for Hits 1..6 (8 shards per hit)
        const idx = i - 28;
        const hitIdx = Math.floor(idx / 8);
        const sub = idx % 8;
        const s = strikes[hitIdx];
        const age = time - s.impactTime;
        const life = 0.48 + hash01(idx * 5.7 + 13) * 0.35;
        if (age >= 0 && age < life) {
          const p = age / life;
          const drag = 1 - Math.exp(-age * 3.5);
          const ang = (sub / 8) * Math.PI * 2 + hitIdx * 0.9;
          const spd = (s.phase === 'blast' ? 1.45 : 1.05) + hash01(idx * 9.3) * 0.8;
          dummyPos.set(
            strikePos[0] - Math.abs(Math.cos(ang)) * 0.45 * spd * drag,
            Math.max(0.05, strikePos[1] + (0.28 + Math.sin(ang) * 0.75) * spd * drag - 0.3 * age * age),
            strikePos[2] + Math.cos(ang) * spd * drag,
          );
          scale = (0.016 + hash01(idx * 11.1) * 0.018) * (1 - smoothstep(p));
        }
      } else {
        // Group C (76..119): 44 Finisher Blast shards & lingering aftermath embers (Hit 7 .. 12.0s)
        const k = i - 76;
        const age = time - finisher.impactTime;
        const life = 0.95 + hash01(k * 6.3 + 73) * 1.65;
        if (age >= 0 && age < life) {
          const p = age / life;
          const drag = 1 - Math.exp(-age * 2.5);
          const theta = (hash01(k * 11.9 + 19) - 0.5) * Math.PI * 1.7;
          const phi = (hash01(k * 15.1 + 31) - 0.32) * Math.PI * 0.95;
          const speed = 1.1 + hash01(k * 4.7 + 53) * 1.9;
          dummyPos.set(
            strikePos[0] + (-Math.abs(Math.cos(theta)) * 0.65 * speed + (hash01(k * 2.9) - 0.5) * 1.1) * drag * 1.1,
            Math.max(0.04, strikePos[1] + (0.42 + Math.sin(phi) * 0.95) * speed * drag * 0.9 - 0.28 * age * age),
            strikePos[2] + Math.sin(theta) * speed * drag * 1.1,
          );
          scale = (0.020 + hash01(k * 13.7 + 9) * 0.024) * (1 - smoothstep(p));
        }
      }

      if (scale <= 0.001) {
        dummyScale.set(0, 0, 0);
        dummyPos.set(0, -10, 0);
      } else {
        dummyScale.set(scale, scale * 1.5, scale);
      }
      dummyQuat.setFromAxisAngle(new Vector3(0.4, 1, 0.2).normalize(), time * 4.2 + i);
      dummyMat.compose(dummyPos, dummyQuat, dummyScale);
      mesh.setMatrixAt(i, dummyMat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [time, orbAlpha, gatherCenter, strikePos, strikes, finisher, dummyMat, dummyPos, dummyQuat, dummyScale]);

  return (
    <group name="Phase 8 Advanced Multi-Hit Aqua VFX">
      {/* === 1. EMPOWERED ACTIVATION GROUND LOTUS RING & PALM ORB === */}
      {(actAlpha > 0.01 || finChargeAlpha > 0.01) && (
        <group position={[casterRoot[0], 0.03, casterRoot[2]]} rotation={[-Math.PI / 2, 0, time * 1.2]}>
          <mesh scale={[0.85 + 0.35 * orbAlpha, 0.85 + 0.35 * orbAlpha, 1]}>
            <ringGeometry args={[0.82, 0.96, 36]} />
            <meshBasicMaterial
              color="#42eee6"
              transparent
              opacity={orbAlpha * 0.52}
              blending={AdditiveBlending}
              depthWrite={false}
              side={DoubleSide}
            />
          </mesh>
          <mesh scale={[0.55 + 0.20 * orbAlpha, 0.55 + 0.20 * orbAlpha, 1]}>
            <ringGeometry args={[0.86, 0.96, 24]} />
            <meshBasicMaterial
              color="#b8fffb"
              transparent
              opacity={orbAlpha * 0.45}
              blending={AdditiveBlending}
              depthWrite={false}
              side={DoubleSide}
            />
          </mesh>
        </group>
      )}

      <group position={[gatherCenter[0], gatherCenter[1], gatherCenter[2]]} visible={orbAlpha > 0.01}>
        <mesh scale={[orbRadius, orbRadius, orbRadius]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial color="#e0fffe" transparent opacity={orbAlpha * 0.92} />
        </mesh>
        <mesh scale={[orbRadius * 1.75, orbRadius * 1.75, orbRadius * 1.75]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshBasicMaterial
            color="#24ded6"
            transparent
            opacity={orbAlpha * 0.35}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {[0, 1, 2].map((ri) => {
        const tilt = (ri * Math.PI) / 3 + 0.35;
        const speed = 3.8 + ri * 0.65;
        const rBase = (0.16 + ri * 0.04) * (finChargeAlpha > 0.1 ? 1.25 : 1.0);
        return (
          <TaperedRibbon
            key={`orb-rib-${ri}`}
            segments={16}
            color={ri === 0 ? '#a4fffb' : '#24dcd6'}
            opacity={orbAlpha * (ri === 0 ? 0.80 : 0.56)}
            visible={orbAlpha > 0.01}
            samplePoint={(s, out) => {
              const ang = time * speed + ri * 2.094 + s * Math.PI * 1.4;
              const r = rBase * (0.72 + 0.28 * Math.sin(s * Math.PI));
              out.set(
                gatherCenter[0] + Math.cos(ang) * r,
                gatherCenter[1] + Math.sin(ang) * r * Math.cos(tilt),
                gatherCenter[2] + Math.sin(ang) * r * Math.sin(tilt),
              );
            }}
            sampleWidth={(s) => 0.030 * Math.sin(s * Math.PI) * orbAlpha}
          />
        );
      })}

      {orbAlpha > 0.02 && (
        <pointLight
          position={[gatherCenter[0] + 0.08, gatherCenter[1] + 0.06, gatherCenter[2] + 0.18]}
          color="#46f0e8"
          intensity={orbAlpha * (finChargeAlpha > 0.1 ? 3.8 : 2.6)}
          distance={4.2}
          decay={2}
        />
      )}

      {/* === 2. HITS 1..6: DISTINCT DIRECTIONAL AQUA STRIKE RIBBONS & QUICK IMPACT RINGS === */}
      {strikes.slice(0, 6).map((s) => {
        const travelDur = Math.max(0.15, s.impactTime - s.releaseTime);
        const rawU = (time - s.releaseTime) / travelDur;
        const active = time >= s.releaseTime && time <= s.impactTime + 0.28;
        const uH = clamp01(Math.pow(clamp01(rawU), 1.25));
        const uT = clamp01((rawU - 0.52) / (1 - 0.52 * 0.45));
        const alpha = active
          ? clamp01(smoothstep((time - s.releaseTime) / 0.05) * (1 - smoothstep((time - (s.impactTime + 0.02)) / 0.24)))
          : 0;
        const dtImp = time - s.impactTime;
        const impActive = dtImp >= 0 && dtImp <= 0.42;
        const impU = impActive ? clamp01(dtImp / 0.36) : 0;
        const isBlast = s.phase === 'blast';
        const baseW = isBlast ? 0.145 : 0.105;

        return (
          <group key={`hit-${s.hit}`}>
            <TaperedRibbon
              segments={28}
              color={isBlast ? '#48f0e8' : '#78fff9'}
              opacity={alpha * 0.88}
              visible={active && uH > uT + 0.01}
              samplePoint={(ss, out) => {
                const u = lerp(uT, uH, ss);
                evalMultiHitTrajectory(u, s.originPos, strikePos, s.arcType, time, out);
              }}
              sampleWidth={(ss) => {
                const headTaper = ss > 0.86 ? (1 - ss) / 0.14 : 1;
                return baseW * Math.pow(ss, 0.72) * headTaper * alpha;
              }}
            />
            <TaperedRibbon
              segments={24}
              color="#d8fffe"
              opacity={alpha * 0.72}
              visible={active && uH > uT + 0.01}
              samplePoint={(ss, out) => {
                const u = lerp(uT, uH, ss);
                evalMultiHitTrajectory(u, s.originPos, strikePos, s.arcType, time, out);
                const env = Math.sin(ss * Math.PI);
                out.y += Math.sin(u * 16 - time * 12 + s.hit) * 0.08 * env;
              }}
              sampleWidth={(ss) => baseW * 0.42 * Math.sin(ss * Math.PI) * alpha}
            />
            {impActive && (
              <group position={[strikePos[0], strikePos[1], strikePos[2]]}>
                <mesh
                  rotation={[0.14 * (s.hit % 2 ? 1 : -1), Math.PI * 0.36, 0]}
                  scale={[0.15 + (isBlast ? 1.25 : 0.85) * Math.pow(impU, 0.58), 0.15 + (isBlast ? 1.25 : 0.85) * Math.pow(impU, 0.58), 1]}
                >
                  <ringGeometry args={[0.74, 0.96, 32]} />
                  <meshBasicMaterial
                    color={isBlast ? '#62fff8' : '#a8fffb'}
                    transparent
                    opacity={(1 - smoothstep(impU)) * 0.82}
                    blending={AdditiveBlending}
                    depthWrite={false}
                    side={DoubleSide}
                  />
                </mesh>
              </group>
            )}
          </group>
        );
      })}

      {/* === 3. HIT 7 FINISHER: GRAND MULTI-LAYERED SERPENTINE WATER-ENERGY CURRENT === */}
      <TaperedRibbon
        segments={52}
        color="#3cf0e8"
        opacity={finAlpha * 0.90}
        visible={finActive && finHeadU > finTailU + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(finTailU, finHeadU, s);
          evalMultiHitTrajectory(u, finisher.originPos, strikePos, 'serpentFinisher', time, out);
        }}
        sampleWidth={(s) => {
          const headTaper = s > 0.86 ? (1 - s) / 0.14 : 1;
          const crest = s > 0.70 && s <= 0.90 ? 1 + 0.42 * Math.sin(((s - 0.70) / 0.20) * Math.PI) : 1;
          return 0.23 * Math.pow(s, 0.76) * headTaper * crest * finAlpha;
        }}
      />
      <TaperedRibbon
        segments={48}
        color="#dcfffe"
        opacity={finAlpha * 0.76}
        visible={finActive && finHeadU > finTailU + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(finTailU, finHeadU, s);
          evalMultiHitTrajectory(u, finisher.originPos, strikePos, 'serpentFinisher', time, out);
        }}
        sampleWidth={(s) => 0.075 * Math.pow(s, 0.84) * (s > 0.88 ? (1 - s) / 0.12 : 1) * finAlpha}
      />
      <TaperedRibbon
        segments={46}
        color="#98fff9"
        opacity={finAlpha * 0.80}
        visible={finActive && finHeadU > finTailU + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(finTailU, finHeadU, s);
          evalMultiHitTrajectory(u, finisher.originPos, strikePos, 'serpentFinisher', time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 20.0 - time * 13.5;
          out.y += Math.sin(ph) * 0.22 * env;
          out.z += Math.cos(ph) * 0.22 * env;
        }}
        sampleWidth={(s) => 0.074 * Math.sin(s * Math.PI) * finAlpha}
      />
      <TaperedRibbon
        segments={46}
        color="#0ea6bc"
        opacity={finAlpha * 0.84}
        visible={finActive && finHeadU > finTailU + 0.01}
        samplePoint={(s, out) => {
          const u = lerp(finTailU, finHeadU, s);
          evalMultiHitTrajectory(u, finisher.originPos, strikePos, 'serpentFinisher', time, out);
          const env = Math.sin(s * Math.PI);
          const ph = u * 16.0 - time * 10.5 + Math.PI;
          out.y += Math.sin(ph) * 0.26 * env;
          out.z += Math.cos(ph) * 0.26 * env;
        }}
        sampleWidth={(s) => 0.098 * Math.sin(s * Math.PI) * finAlpha}
      />

      {finActive && finHeadU < 0.995 && (
        <>
          <group position={[finHeadPos.x, finHeadPos.y, finHeadPos.z]} quaternion={finHeadQuat}>
            <mesh scale={[0.18, 0.058, 0.058]}>
              <icosahedronGeometry args={[1, 1]} />
              <meshBasicMaterial color="#e0fffe" transparent opacity={finAlpha * 0.92} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          <pointLight position={[finHeadPos.x, finHeadPos.y + 0.12, finHeadPos.z + 0.24]} color="#42f2ea" intensity={4.2 * finAlpha} distance={6.0} decay={2} />
        </>
      )}

      {/* === 4. FINISHER BLAST IMPACT (f=286 / 9.533s) === */}
      {finImpactActive && (
        <group position={[strikePos[0], strikePos[1], strikePos[2]]}>
          {finFlash > 0.02 && (
            <>
              <mesh scale={[0.32 * finFlash + 0.07, 0.32 * finFlash + 0.07, 0.32 * finFlash + 0.07]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial color="#e4fffe" transparent opacity={finFlash * 0.90} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
              <mesh scale={[0.60 * finFlash + 0.14, 0.60 * finFlash + 0.14, 0.60 * finFlash + 0.14]}>
                <icosahedronGeometry args={[1, 2]} />
                <meshBasicMaterial color="#1ee0d8" transparent opacity={finFlash * 0.30} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            </>
          )}
          {finRing1U < 1 && (
            <mesh rotation={[0.14, Math.PI * 0.34, 0]} scale={[0.16 + 1.95 * Math.pow(finRing1U, 0.56), 0.16 + 1.95 * Math.pow(finRing1U, 0.56), 1]}>
              <ringGeometry args={[0.72, 0.96, 40]} />
              <meshBasicMaterial color="#9efffb" transparent opacity={(1 - smoothstep(finRing1U)) * 0.90} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
          )}
          {dtFin > 0.06 && finRing2U < 1 && (
            <mesh rotation={[-0.12, Math.PI * 0.44, 0]} scale={[0.14 + 2.45 * Math.pow(finRing2U, 0.60), 0.14 + 2.45 * Math.pow(finRing2U, 0.60), 1]}>
              <ringGeometry args={[0.80, 0.95, 40]} />
              <meshBasicMaterial color="#1ecfd0" transparent opacity={(1 - smoothstep(finRing2U)) * 0.65} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
          )}
          {finRing1U < 1 && (
            <mesh position={[0.15, -strikePos[1] + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.2 + 2.2 * Math.pow(finRing1U, 0.58), 0.2 + 2.2 * Math.pow(finRing1U, 0.58), 1]}>
              <ringGeometry args={[0.76, 0.96, 40]} />
              <meshBasicMaterial color="#32e4dc" transparent opacity={(1 - smoothstep(finRing1U)) * 0.65} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
            </mesh>
          )}
          {[0, 1, 2, 3, 4, 5, 6].map((wi) => {
            const wU = clamp01(dtFin / 0.64);
            const wOp = (1 - smoothstep(wU)) * 0.85;
            const ang = (wi - 3) * 0.52 + 0.12;
            return (
              <TaperedRibbon
                key={`fin-splash-${wi}`}
                segments={16}
                color={wi % 2 === 0 ? '#2ae0d8' : '#c8fffc'}
                opacity={wOp}
                visible={wOp > 0.01}
                samplePoint={(s, out) => {
                  const r = (0.16 + 1.55 * Math.pow(wU, 0.62)) * s;
                  const curl = Math.sin(s * Math.PI) * 0.24;
                  out.set(-r * 0.55 - curl, Math.sin(ang) * r + 0.26 * s * s, Math.cos(ang) * r * 0.95);
                }}
                sampleWidth={(s) => 0.072 * Math.sin(s * Math.PI) * (1 - wU * 0.55)}
              />
            );
          })}
        </group>
      )}

      {impactLightIntensity > 0.02 && (
        <pointLight position={[strikePos[0] - 0.30, strikePos[1] + 0.12, strikePos[2] + 0.28]} color="#56fff6" intensity={Math.min(7.0, impactLightIntensity)} distance={7.2} decay={2} />
      )}

      {/* === 5. BOUNDED INSTANCED PARTICLE FIELD (120 shards) === */}
      <instancedMesh ref={instRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.86} blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};
