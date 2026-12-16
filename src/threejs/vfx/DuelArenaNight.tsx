/**
 * Phase 15: Nocturnal Entertainment District Damaged Rooftop & Courtyard Arena
 *
 * Designed for crystal-clear combat silhouette readability without VFX:
 * - Dark cool slate floor + subtle broken tile strips (never high-frequency distracting clutter).
 * - Ruined wooden roof eaves & distant blazing timber silhouettes pushed strictly behind/outside
 *   combat camera paths (`z > 4.6` or `|x| > 5.8`), leaving the camera-facing arc 100% open.
 * - Moonlight cool directional key + warm firelight rim + clash-synchronized contact point lights.
 */
import {useMemo} from 'react';
import {BufferAttribute, Color, DoubleSide, SphereGeometry} from 'three';
import type {DuelCombatEvent} from '../animation/tengenDuelData';

function createNightSkyDome(): SphereGeometry {
  const geo = new SphereGeometry(85, 24, 16);
  const pos = geo.attributes.position as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cZenith = new Color('#040712');
  const cMid = new Color('#140d1f');
  const cHorizon = new Color('#471117');
  const tmp = new Color();

  for (let i = 0; i < pos.count; i++) {
    const yNorm = Math.max(-0.2, Math.min(1, pos.getY(i) / 85));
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

const SLATE_TILES = [
  [-3.0, 0.008, -1.2, 2.2, 1.4],
  [-0.8, 0.008, 0.4, 2.6, 1.8],
  [1.8, 0.008, -0.6, 2.4, 1.5],
  [3.4, 0.008, 1.2, 2.0, 1.6],
  [-2.2, 0.008, 1.8, 2.2, 1.4],
  [0.2, 0.008, -1.8, 2.6, 1.4],
] as const;

const PERIMETER_BEAMS = [
  // Low broken roof ridges pushed back cleanly so they frame the ground without eating head silhouettes
  [-5.2, 0.22, 6.4, 2.8, 0.44, 1.1, 0.06],
  [-1.8, 0.16, 7.2, 3.6, 0.32, 1.0, -0.04],
  [2.2, 0.20, 6.8, 3.2, 0.40, 1.0, 0.05],
  [5.6, 0.28, 6.2, 2.6, 0.56, 1.1, -0.08],
  // Far lateral scorched rafters (|x| >= 6.8)
  [-7.2, 0.55, 1.6, 1.3, 1.1, 4.4, -0.10],
  [7.2, 0.60, 1.2, 1.3, 1.2, 4.4, 0.12],
  // Distant Edo-style tiled roof silhouettes far in the background (z >= 16)
  [-10.5, 2.0, 16.5, 5.8, 4.0, 3.2, 0.0],
  [0.0, 2.2, 19.5, 7.4, 4.4, 3.6, 0.0],
  [10.8, 2.1, 16.2, 5.6, 4.2, 3.2, 0.0],
] as const;

const DISTANT_LANTERNS = [
  [-6.4, 1.05, 6.8],
  [6.4, 1.15, 6.6],
  [-4.2, 1.45, 12.2],
  [4.6, 1.55, 12.6],
] as const;

export type DuelArenaNightProps = {
  readonly frame: number;
  readonly events: readonly DuelCombatEvent[];
  readonly enableVfx: boolean;
};

export const DuelArenaNight: React.FC<DuelArenaNightProps> = ({
  frame,
  events,
  enableVfx,
}) => {
  const skyDome = useMemo(createNightSkyDome, []);

  // Active contact flash spike when a metal parry/clash occurs (subtle even in motion-only, vivid in VFX)
  let clashFlash = 0;
  let clashPos: readonly [number, number, number] = [0, 1.0, 0];
  for (const evt of events) {
    if (evt.kind === 'duck_evade') continue;
    const dt = frame - evt.contactFrame;
    if (dt >= 0 && dt <= 6) {
      const w = (evt.kind === 'final_clash' ? 1.5 : 1.0) * Math.exp(-dt * 0.55);
      if (w > clashFlash) {
        clashFlash = w;
        clashPos = evt.measuredContactPos;
      }
    }
  }

  return (
    <group name="duel-arena-night">
      <mesh geometry={skyDome}>
        <meshBasicMaterial vertexColors side={DoubleSide} depthWrite={false} />
      </mesh>
      <fogExp2 attach="fog" args={['#110914', 0.022]} />

      {/* Balanced cool moonlight + warm nocturnal fire fill so dark costumes never mud out */}
      <ambientLight intensity={0.62 + clashFlash * 0.14} color="#cbd8f0" />
      <directionalLight
        position={[-4.5, 9.5, -5.5]}
        intensity={1.65}
        color="#d8e8ff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-5}
      />
      {/* Warm firelight back-rim separating silhouettes sharply from night backdrop */}
      <directionalLight position={[4.5, 3.8, 6.2]} intensity={1.35} color="#ff853d" />
      <pointLight position={[0, 2.6, -2.8]} intensity={3.8} distance={14} color="#e2edff" />

      {/* Synchronized clash spark point light */}
      {clashFlash > 0.05 && (
        <pointLight
          position={[clashPos[0], clashPos[1], clashPos[2] - 0.35]}
          intensity={(enableVfx ? 14 : 5) * clashFlash}
          distance={9}
          color={clashFlash > 1.05 ? '#ffe794' : '#ffaa44'}
        />
      )}

      {/* Main damaged dark-slate rooftop combat surface (y = 0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#181c26" roughness={0.86} metalness={0.14} />
      </mesh>

      {/* Subtle scorched rooftop tile slabs flush on ground */}
      {SLATE_TILES.map(([x, y, z, w, d], i) => (
        <mesh key={`tile-${i}`} position={[x, y, z]} receiveShadow>
          <boxGeometry args={[w, 0.016, d]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#222836' : '#28222a'} roughness={0.82} />
        </mesh>
      ))}

      {/* Perimeter broken roof beams & background roof blocks */}
      {PERIMETER_BEAMS.map(([x, y, z, w, h, d, rz], i) => (
        <mesh key={`beam-${i}`} position={[x, y, z]} rotation={[0, 0, rz]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={i >= 6 ? '#0d0f17' : '#261816'} roughness={0.92} />
        </mesh>
      ))}

      {/* Faint nocturnal ember lanterns on perimeter for depth & warm rim */}
      {DISTANT_LANTERNS.map(([x, y, z], i) => (
        <group key={`lantern-${i}`} position={[x, y, z]}>
          <mesh>
            <boxGeometry args={[0.22, 0.30, 0.22]} />
            <meshStandardMaterial
              color="#ff9933"
              emissive="#ff6614"
              emissiveIntensity={1.6}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};
