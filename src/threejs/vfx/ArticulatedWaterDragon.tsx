import {useMemo} from 'react';
import {
  AdditiveBlending,
  DoubleSide,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const SEGMENT_COUNT = 22;

/** Initial upright orientation basis (+Z forward, +Y close to world up). */
function initialLookRotation(forward: Vector3, upHint = new Vector3(0, 1, 0)): Quaternion {
  const z = forward.clone().normalize();
  if (z.lengthSq() < 1e-6) return new Quaternion();
  const refUp = Math.abs(z.dot(upHint)) > 0.94 ? new Vector3(1, 0, 0) : upHint;
  const x = new Vector3().crossVectors(refUp, z).normalize();
  const y = new Vector3().crossVectors(z, x).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

/**
 * Sculpted Articulated Water-Energy Dragon Head:
 * Elongated snout, articulated opening jaw with luminous core, glowing eyes & brow crests,
 * signature branching swept horns, animated multi-segment flowing whiskers, and radial mane fins.
 */
const WaterDragonHead = ({
  scale,
  opacity,
  time,
}: {
  scale: number;
  opacity: number;
  time: number;
}) => {
  const whiskerWave = Math.sin(time * 9.5) * 0.16;
  const jawOpen = 0.18 + 0.08 * Math.sin(time * 7.5);

  return (
    <group scale={[scale, scale, scale]}>
      {/* Cranium */}
      <mesh position={[0, 0.04, 0.05]}>
        <boxGeometry args={[0.38, 0.28, 0.44]} />
        <meshStandardMaterial
          color="#17b4be"
          emissive="#3cf5ee"
          emissiveIntensity={1.25}
          transparent
          opacity={opacity * 0.92}
          roughness={0.22}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0, 0.05, 0.06]} scale={[1.15, 1.15, 1.14]}>
        <boxGeometry args={[0.38, 0.28, 0.44]} />
        <meshBasicMaterial
          color="#86fff9"
          transparent
          opacity={opacity * 0.26}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Tapered Upper Snout */}
      <mesh position={[0, 0.02, 0.40]}>
        <boxGeometry args={[0.25, 0.15, 0.36]} />
        <meshStandardMaterial
          color="#24ced6"
          emissive="#54faf4"
          emissiveIntensity={1.35}
          transparent
          opacity={opacity * 0.94}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.06, 0.56]} rotation={[0.30, 0, 0]}>
        <boxGeometry args={[0.19, 0.11, 0.14]} />
        <meshBasicMaterial color="#c4fffd" transparent opacity={opacity * 0.92} />
      </mesh>

      {/* Articulated Lower Jaw + Luminous Throat Core */}
      <group position={[0, -0.07, 0.16]} rotation={[jawOpen, 0, 0]}>
        <mesh position={[0, -0.03, 0.20]}>
          <boxGeometry args={[0.20, 0.09, 0.36]} />
          <meshStandardMaterial
            color="#128b99"
            emissive="#2ce0dc"
            emissiveIntensity={1.1}
            transparent
            opacity={opacity * 0.9}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 0.02, 0.14]}>
          <boxGeometry args={[0.13, 0.06, 0.24]} />
          <meshBasicMaterial
            color="#ebfffe"
            transparent
            opacity={opacity * 0.9}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Bilateral Features: Eyes, Branching Antler Horns, Animated Whiskers & Mane Frills */}
      {[-1, 1].map((side) => (
        <group key={`head-side-${side}`}>
          <mesh position={[side * 0.195, 0.08, 0.18]}>
            <boxGeometry args={[0.03, 0.065, 0.12]} />
            <meshBasicMaterial color="#f5fffe" transparent opacity={opacity} />
          </mesh>
          <mesh position={[side * 0.18, 0.14, 0.14]} rotation={[0.12, side * 0.15, side * -0.25]}>
            <boxGeometry args={[0.07, 0.055, 0.28]} />
            <meshBasicMaterial color="#9efffa" transparent opacity={opacity * 0.92} />
          </mesh>

          {/* Branching Swept Dragon Horns */}
          <group position={[side * 0.14, 0.18, -0.04]} rotation={[-0.55, side * 0.24, side * -0.32]}>
            <mesh position={[0, 0.30, -0.14]}>
              <cylinderGeometry args={[0.020, 0.052, 0.66, 6]} />
              <meshStandardMaterial
                color="#5ef7f0"
                emissive="#98fffb"
                emissiveIntensity={1.55}
                transparent
                opacity={opacity * 0.95}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[side * 0.08, 0.44, -0.06]} rotation={[0.35, 0, side * -0.45]}>
              <cylinderGeometry args={[0.014, 0.032, 0.32, 6]} />
              <meshBasicMaterial color="#d2fffe" transparent opacity={opacity * 0.92} />
            </mesh>
            <mesh position={[0, 0.24, -0.24]} rotation={[-0.6, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.028, 0.25, 6]} />
              <meshBasicMaterial color="#7cfbf5" transparent opacity={opacity * 0.88} />
            </mesh>
          </group>

          {/* Animated Multi-Segment Flowing Whiskers */}
          <group position={[side * 0.13, -0.01, 0.44]}>
            {[0, 1, 2, 3].map((wi) => {
              const frac = wi / 3;
              const wx = side * (0.12 + frac * 0.48) + Math.sin(time * 8 + wi * 1.1) * 0.06 * frac;
              const wy = -0.05 - frac * 0.12 + whiskerWave * frac;
              const wz = -0.12 - frac * 0.54;
              return (
                <mesh
                  key={wi}
                  position={[wx, wy, wz]}
                  rotation={[0.18 + whiskerWave * 0.4, side * -0.55, side * 0.35]}
                >
                  <boxGeometry args={[0.028 * (1 - frac * 0.55), 0.022 * (1 - frac * 0.5), 0.25]} />
                  <meshBasicMaterial
                    color={wi % 2 === 0 ? '#d8fffe' : '#4af2ea'}
                    transparent
                    opacity={opacity * (0.86 - frac * 0.4)}
                    blending={AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              );
            })}
          </group>

          {/* Radiating Cheek/Mane Fin Frills */}
          <mesh position={[side * 0.24, 0.02, -0.14]} rotation={[0.25, side * 0.48, side * -0.35]}>
            <coneGeometry args={[0.095, 0.46, 4]} />
            <meshBasicMaterial
              color="#58f5ee"
              transparent
              opacity={opacity * 0.74}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}

      {/* Crown Dorsal Mane Crest */}
      <mesh position={[0, 0.22, -0.18]} rotation={[-0.78, 0, 0]}>
        <coneGeometry args={[0.10, 0.50, 4]} />
        <meshBasicMaterial
          color="#a8fffb"
          transparent
          opacity={opacity * 0.85}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

/**
 * Real Articulated Spline-Driven Cyan Water-Energy Dragon.
 * Uses twist-free parallel transport along 22 segments so steep vertical coils and dives
 * never gimbal-flip, with serrated dorsal water spines, translucent scaled torso,
 * luminous core spine, wispy claws, and a flared flowing tail fin.
 */
export const ArticulatedWaterDragon = ({
  time,
  headU,
  bodyLengthU = 0.58,
  scale = 1.0,
  opacity = 1.0,
  visible = true,
  evalPath,
}: {
  time: number;
  headU: number;
  bodyLengthU?: number;
  scale?: number;
  opacity?: number;
  visible?: boolean;
  evalPath: (u: number, out: Vector3) => Vector3;
}) => {
  const segments = useMemo(() => {
    if (!visible || opacity <= 0.01) return [];
    const out: {
      pos: [number, number, number];
      quat: [number, number, number, number];
      radius: number;
      len: number;
      spineH: number;
      frac: number;
      idx: number;
    }[] = [];

    const pts: Vector3[] = [];
    const fwds: Vector3[] = [];
    const pCur = new Vector3();
    const pAhead = new Vector3();
    const pBehind = new Vector3();

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const frac = i / (SEGMENT_COUNT - 1);
      const u = headU - frac * bodyLengthU;
      evalPath(u, pCur);
      evalPath(u + 0.018, pAhead);
      evalPath(u - 0.018, pBehind);

      const undulEnv = Math.sin(frac * Math.PI);
      const undulZ = Math.sin(time * 9.5 - frac * 7.5) * 0.11 * scale * undulEnv;
      const undulY = Math.cos(time * 7.5 - frac * 6.0) * 0.06 * scale * undulEnv;
      pCur.y += undulY;
      pCur.z += undulZ;
      pts.push(pCur.clone());

      const fwd = pAhead.clone().sub(pBehind);
      if (fwd.lengthSq() < 1e-6) fwd.set(1, 0, 0);
      else fwd.normalize();
      fwds.push(fwd);
    }

    // Parallel transport frame from head -> tail (zero gimbal flips on vertical spirals!)
    let curQuat = initialLookRotation(fwds[0]);
    const rotDelta = new Quaternion();

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      if (i > 0) {
        rotDelta.setFromUnitVectors(fwds[i - 1], fwds[i]);
        curQuat = rotDelta.multiply(curQuat).normalize();
      }
      const frac = i / (SEGMENT_COUNT - 1);
      const profile =
        frac < 0.18
          ? 0.78 + (frac / 0.18) * 0.22
          : Math.pow(Math.max(0.14, 1 - (frac - 0.18) / 0.82), 0.76);
      const radius = 0.23 * profile * scale;

      const stepDist =
        i < SEGMENT_COUNT - 1
          ? pts[i].distanceTo(pts[i + 1])
          : pts[Math.max(0, i - 1)].distanceTo(pts[i]);
      const len = Math.max(0.24 * scale, Math.min(0.68 * scale, stepDist * 1.28));
      const spineH = (0.36 - frac * 0.18) * scale * (i % 2 === 0 ? 1.14 : 0.86);

      out.push({
        pos: [pts[i].x, pts[i].y, pts[i].z],
        quat: [curQuat.x, curQuat.y, curQuat.z, curQuat.w],
        radius,
        len,
        spineH,
        frac,
        idx: i,
      });
    }
    return out;
  }, [visible, opacity, headU, bodyLengthU, scale, time, evalPath]);

  if (!visible || opacity <= 0.01 || segments.length === 0) return null;

  const head = segments[0];
  const tail = segments[segments.length - 1];

  return (
    <group name="Articulated Water-Energy Dragon">
      <group position={head.pos} quaternion={head.quat}>
        <WaterDragonHead scale={scale} opacity={opacity} time={time} />
      </group>

      {segments.map((seg) => {
        const isClawSeg = seg.idx === 4 || seg.idx === 12;
        const bodyFade = clamp01(1 - seg.frac * 0.22);
        return (
          <group key={seg.idx} position={seg.pos} quaternion={seg.quat}>
            {/* Core glowing cyan-white water spine */}
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[seg.radius * 0.56, seg.len * 1.05, seg.radius * 0.52]}>
              <cylinderGeometry args={[0.85, 1.0, 1, 8]} />
              <meshBasicMaterial
                color="#c8fffd"
                transparent
                opacity={opacity * 0.68 * bodyFade}
                blending={AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {/* Translucent faceted turquoise water body segment */}
            <mesh rotation={[Math.PI / 2, 0, 0]} scale={[seg.radius * 1.05, seg.len * 1.12, seg.radius * 0.94]}>
              <cylinderGeometry args={[0.88, 1.02, 1, 6]} />
              <meshStandardMaterial
                color="#14a8b8"
                emissive="#2ce8e0"
                emissiveIntensity={1.15}
                transparent
                opacity={opacity * 0.78 * bodyFade}
                roughness={0.22}
                metalness={0.08}
              />
            </mesh>

            {/* Serrated dorsal water-fin ridge */}
            <mesh position={[0, seg.radius * 0.94, -seg.len * 0.06]} rotation={[-0.68, 0, 0]}>
              <coneGeometry args={[seg.radius * 0.42, seg.spineH, 4]} />
              <meshBasicMaterial
                color={seg.idx % 2 === 0 ? '#8cfff9' : '#26dcd6'}
                transparent
                opacity={opacity * 0.84 * bodyFade}
                blending={AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {/* Side water-frill fins */}
            {seg.idx > 0 && seg.idx < 16 && seg.idx % 3 === 0 && (
              <>
                <mesh position={[seg.radius * 0.86, 0, -0.05]} rotation={[0.3, 0.55, -0.8]}>
                  <coneGeometry args={[seg.radius * 0.26, seg.spineH * 0.82, 4]} />
                  <meshBasicMaterial
                    color="#4ef2ea"
                    transparent
                    opacity={opacity * 0.64}
                    blending={AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
                <mesh position={[-seg.radius * 0.86, 0, -0.05]} rotation={[0.3, -0.55, 0.8]}>
                  <coneGeometry args={[seg.radius * 0.26, seg.spineH * 0.82, 4]} />
                  <meshBasicMaterial
                    color="#4ef2ea"
                    transparent
                    opacity={opacity * 0.64}
                    blending={AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              </>
            )}

            {/* Wispy dragon claws at segments 4 & 12 */}
            {isClawSeg &&
              [-1, 1].map((side) => (
                <group
                  key={`claw-${side}`}
                  position={[side * seg.radius * 0.95, -seg.radius * 0.32, 0]}
                  rotation={[0.45 + Math.sin(time * 6 + seg.idx) * 0.15, side * 0.35, side * -0.55]}
                >
                  <mesh position={[0, -0.14 * scale, 0.08 * scale]}>
                    <boxGeometry args={[0.09 * scale, 0.28 * scale, 0.09 * scale]} />
                    <meshStandardMaterial
                      color="#22ccd4"
                      emissive="#54faf4"
                      emissiveIntensity={1.2}
                      transparent
                      opacity={opacity * 0.86}
                    />
                  </mesh>
                  {[-0.04, 0, 0.04].map((cx, ci) => (
                    <mesh key={ci} position={[cx * scale, -0.30 * scale, 0.14 * scale]} rotation={[0.6, 0, 0]}>
                      <coneGeometry args={[0.022 * scale, 0.12 * scale, 4]} />
                      <meshBasicMaterial color="#e0fffe" transparent opacity={opacity * 0.9} />
                    </mesh>
                  ))}
                </group>
              ))}
          </group>
        );
      })}

      {/* Flared Flowing Tail Fin (base attached flush to tail segment, sharp tip streaming toward -Z) */}
      <group position={tail.pos} quaternion={tail.quat}>
        <mesh position={[0, 0.01, -0.18 * scale]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.12 * scale, 0.44 * scale, 4]} />
          <meshBasicMaterial
            color="#6efaf3"
            transparent
            opacity={opacity * 0.78}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.02, -0.26 * scale]} rotation={[-Math.PI / 2 + 0.08, 0, Math.PI / 4]}>
          <coneGeometry args={[0.075 * scale, 0.58 * scale, 4]} />
          <meshBasicMaterial
            color="#d8fffe"
            transparent
            opacity={opacity * 0.68}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
};
