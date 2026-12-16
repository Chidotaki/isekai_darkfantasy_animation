/**
 * Phase 15: Synchronized PixelFX Hybrid Combat VFX for Tengen vs Gyutaro Benchmark
 *
 * Every sprite and 3D debris particle is strictly driven by `DUEL_COMBAT_EVENTS`,
 * `DUEL_PROJECTILES`, and `DUEL_FRAMES` so sparks, arcs, and shockwaves align
 * physically with real blade contacts and footwork (zero random ungrounded clutter).
 */
import {useLayoutEffect, useMemo, useRef} from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import {
  DUEL_COMBAT_EVENTS,
  DUEL_FRAMES,
  DUEL_PROJECTILES,
} from '../animation/tengenDuelData';
import {PixelFxSprite} from './PixelFxSprite';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

type SlashCue = {
  readonly id: string;
  readonly startFrame: number;
  readonly fighter: 'A' | 'B';
  readonly hand: 'R' | 'L';
  readonly pos: readonly [number, number, number];
  readonly rot: readonly [number, number, number];
  readonly worldHeight: number;
  readonly flipX?: boolean;
};

const SLASH_CUES_SPEC: readonly {
  readonly id: string;
  readonly startFrame: number;
  readonly anchorFrame: number;
  readonly fighter: 'A' | 'B';
  readonly hand: 'R' | 'L';
  readonly rot: readonly [number, number, number];
  readonly yBoost: number;
  readonly worldHeight: number;
  readonly flipX?: boolean;
}[] = [
  // Fighter A Golden Cleaver Arcs (gentle Z-tilt keeps crescent centered right on chest/shoulder blade zone)
  {id: 'sa-E1',  startFrame: 42,  anchorFrame: 45,  fighter: 'A', hand: 'R', rot: [0.10, 0.12, -0.22], yBoost: 0.34, worldHeight: 2.15},
  {id: 'sa-E2a', startFrame: 57,  anchorFrame: 60,  fighter: 'A', hand: 'L', rot: [0.30, -0.18, -0.12], yBoost: 0.42, worldHeight: 2.15},
  {id: 'sa-E3',  startFrame: 78,  anchorFrame: 81,  fighter: 'A', hand: 'L', rot: [-0.15, 0.15, 0.12], yBoost: 0.24, worldHeight: 2.05},
  {id: 'sa-E5a', startFrame: 145, anchorFrame: 148, fighter: 'A', hand: 'R', rot: [0.08, 0.10, -0.18], yBoost: 0.34, worldHeight: 2.10},
  {id: 'sa-E7',  startFrame: 192, anchorFrame: 195, fighter: 'A', hand: 'R', rot: [0.14, -0.12, -0.20], yBoost: 0.32, worldHeight: 2.10},
  {id: 'sa-E8',  startFrame: 210, anchorFrame: 213, fighter: 'A', hand: 'L', rot: [-0.22, 0.24, 0.08], yBoost: 0.34, worldHeight: 2.20},
  {id: 'sa-E9a', startFrame: 226, anchorFrame: 229, fighter: 'A', hand: 'L', rot: [0.12, -0.14, 0.10], yBoost: 0.28, worldHeight: 1.95},
  {id: 'sa-E9b', startFrame: 233, anchorFrame: 236, fighter: 'A', hand: 'R', rot: [0.12, 0.14, -0.18], yBoost: 0.30, worldHeight: 2.05},
  {id: 'sa-E11', startFrame: 262, anchorFrame: 265, fighter: 'A', hand: 'R', rot: [0.10, 0.08, -0.22], yBoost: 0.34, worldHeight: 2.35},

  // Fighter B Crimson Sickle Arcs
  {id: 'sb-E2b', startFrame: 62,  anchorFrame: 65,  fighter: 'B', hand: 'L', rot: [-0.16, 0.14, -0.12], yBoost: 0.22, worldHeight: 1.90, flipX: true},
  {id: 'sb-E4',  startFrame: 96,  anchorFrame: 99,  fighter: 'B', hand: 'R', rot: [0.16, -0.20, 0.16], yBoost: 0.28, worldHeight: 1.95, flipX: true},
  {id: 'sb-P1',  startFrame: 134, anchorFrame: 137, fighter: 'B', hand: 'R', rot: [0.10, 0.08, 0.14], yBoost: 0.28, worldHeight: 2.00, flipX: true},
  {id: 'sb-P2',  startFrame: 141, anchorFrame: 144, fighter: 'B', hand: 'L', rot: [-0.12, -0.10, -0.12], yBoost: 0.32, worldHeight: 2.00, flipX: true},
  {id: 'sb-E6',  startFrame: 174, anchorFrame: 177, fighter: 'B', hand: 'R', rot: [0.12, 0.12, 0.14], yBoost: 0.24, worldHeight: 1.85, flipX: true},
];

const FOOT_DUST_CUES = [
  {id: 'fd-A1', frameStart: 35,  fighter: 'A' as const},
  {id: 'fd-B1', frameStart: 35,  fighter: 'B' as const},
  {id: 'fd-A2', frameStart: 137, fighter: 'A' as const},
  {id: 'fd-B2', frameStart: 144, fighter: 'B' as const},
  {id: 'fd-A3', frameStart: 257, fighter: 'A' as const},
  {id: 'fd-B3', frameStart: 257, fighter: 'B' as const},
  {id: 'fd-A4', frameStart: 279, fighter: 'A' as const},
  {id: 'fd-B4', frameStart: 279, fighter: 'B' as const},
] as const;

const DEBRIS_COUNT = 28;

export type DuelCombatVfxProps = {
  readonly frame: number;
  readonly fps?: number;
};

export const DuelCombatVfx: React.FC<DuelCombatVfxProps> = ({frame, fps = 30}) => {
  const debrisRef = useRef<InstancedMesh | null>(null);
  const debrisGeo = useMemo(() => new BoxGeometry(0.14, 0.07, 0.22), []);

  // Anchor slash crescents at each fighter's foot origin + vertical boost so the PixelFX arc wraps the swinging blade
  const slashCues: readonly SlashCue[] = useMemo(() => {
    return SLASH_CUES_SPEC.map((s) => {
      const fr = DUEL_FRAMES[Math.min(DUEL_FRAMES.length - 1, s.anchorFrame)];
      const root = s.fighter === 'A' ? fr.fighterA.root : fr.fighterB.root;
      return {
        ...s,
        pos: [root[0], root[1] + s.yBoost, root[2]] as const,
      };
    });
  }, []);

  // 3D shattered roof-slate/timber splinters on Phase 6 Final Clash (f=265..299), keeping front -Z camera lane clear
  useLayoutEffect(() => {
    const mesh = debrisRef.current;
    if (!mesh) return;
    const zero = new Matrix4().makeScale(0, 0, 0);
    if (frame < 265) {
      for (let i = 0; i < DEBRIS_COUNT; i++) mesh.setMatrixAt(i, zero);
      mesh.instanceMatrix.needsUpdate = true;
      return;
    }

    const postSec = (frame - 265) / fps;
    const m4 = new Matrix4();
    const pos = new Vector3();
    const quat = new Quaternion();
    const scl = new Vector3();
    const color = new Color();

    for (let i = 0; i < DEBRIS_COUNT; i++) {
      // Lateral + rearward hemisphere [-0.15*PI .. +1.15*PI] so zero chips block the front -Z camera lens
      const theta = -0.15 * Math.PI + hash01(i * 53 + 7) * 1.30 * Math.PI;
      const hSpd = 2.8 + hash01(i * 41) * 5.2;
      const vSpd = 4.2 + hash01(i * 67) * 6.4;
      const g = 16.5;
      const rawY = 0.75 + vSpd * postSec - 0.5 * g * postSec * postSec;
      const y = Math.max(0.04, rawY);
      const tFlight = rawY > 0.04 ? postSec : (vSpd + Math.sqrt(vSpd * vSpd + 1.42 * g)) / g;
      const dist = 0.4 + hSpd * tFlight;

      pos.set(Math.cos(theta) * dist, y, 0.2 + Math.sin(theta) * dist);
      quat.setFromAxisAngle(
        new Vector3(Math.sin(i), 1, Math.cos(i)).normalize(),
        postSec * (rawY > 0.04 ? 8.5 : 0.2) + i,
      );
      const s = 0.65 + hash01(i * 89) * 0.95;
      scl.set(s, s, s);
      m4.compose(pos, quat, scl);
      mesh.setMatrixAt(i, m4);
      color.set(i % 3 === 0 ? '#5c2c1c' : '#2a3040');
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [frame, fps]);

  // Final Clash Expanding Shockwave Ring (f=265..286)
  const finalDt = frame - 265;
  const ringU = finalDt >= 0 && finalDt <= 21 ? clamp01(finalDt / 21) : -1;

  // Dash speed afterimage ghost frame (brief silhouette echo on peak sprints & pivot)
  const echoFrame =
    frame >= 39 && frame <= 44
      ? frame - 2
      : frame >= 141 && frame <= 147
        ? frame - 2
        : frame >= 207 && frame <= 212
          ? frame - 2
          : null;
  const echoPoseA = echoFrame !== null ? DUEL_FRAMES[echoFrame].fighterA : null;

  return (
    <group name="duel-combat-vfx">
      {/* 1. Fighter A Gold & Fighter B Crimson PixelFX Weapon Slash Arcs */}
      {slashCues.map((cue) => {
        if (frame < cue.startFrame || frame > cue.startFrame + 22) return null;
        return (
          <PixelFxSprite
            key={cue.id}
            effectId={cue.fighter === 'A' ? 'duel-gold-slash' : 'duel-crimson-slash'}
            frame={frame}
            fps={fps}
            startFrame={cue.startFrame}
            playbackSpeed={1.25}
            orientation="world"
            position={cue.pos}
            rotation={cue.rot}
            worldHeight={cue.worldHeight}
            flipX={cue.flipX}
            additive
            opacity={0.94}
            renderOrder={6}
          />
        );
      })}

      {/* 2. Phase 4 Traveling Curved Crimson Blood-Sickle Slash Projectiles (P1 deflected f=148, P2 ducked f=158) */}
      {DUEL_PROJECTILES.map((proj) => {
        if (frame < proj.launchFrame || frame > proj.endFrame) return null;
        const span = Math.max(1, (proj.deflectedAtFrame ?? proj.endFrame) - proj.launchFrame);
        const u = clamp01((frame - proj.launchFrame) / span);
        const pos: [number, number, number] = [
          proj.startPos[0] + (proj.endPos[0] - proj.startPos[0]) * u,
          proj.startPos[1] + (proj.endPos[1] - proj.startPos[1]) * u,
          proj.startPos[2] + (proj.endPos[2] - proj.startPos[2]) * u,
        ];
        const fade =
          proj.deflectedAtFrame !== null && frame > proj.deflectedAtFrame
            ? Math.max(0, 1 - (frame - proj.deflectedAtFrame) / 2.2)
            : u > 0.85
              ? (1 - u) / 0.15
              : 1;

        return (
          <PixelFxSprite
            key={proj.id}
            effectId="duel-crimson-reap"
            frame={frame}
            fps={fps}
            startFrame={proj.launchFrame - 4}
            playbackSpeed={1.6}
            orientation="billboard"
            position={[pos[0], pos[1] - 0.52, pos[2]]}
            rotation={[0, 0, proj.tiltZ]}
            worldHeight={1.85}
            flipX
            additive
            opacity={0.92 * fade}
            renderOrder={7}
          />
        );
      })}

      {/* 3. Exact Metal-Contact Parry Starbursts, Hit Sparks & Compact Explosive Bursts */}
      {DUEL_COMBAT_EVENTS.map((evt) => {
        if (evt.kind === 'duck_evade') return null;
        if (frame < evt.contactFrame || frame > evt.contactFrame + 34) return null;
        const pos = evt.measuredContactPos;
        const parryH = evt.vfx === 'final_burst' ? 2.45 : evt.vfx === 'parry_heavy' ? 1.95 : 1.55;
        const sparkH = evt.vfx === 'final_burst' ? 2.1 : 1.45;
        // Center starburst flare on exact measured blade contact (compensating for floor-based sprite pivot)
        const parryOffsetY = -0.446 * parryH;
        const sparkOffsetY = -0.35 * sparkH;

        return (
          <group key={`vfx-${evt.id}`} position={[pos[0], pos[1], pos[2]]}>
            {(evt.vfx === 'parry_heavy' || evt.vfx === 'parry_fast' || evt.vfx === 'final_burst') && (
              <PixelFxSprite
                effectId="duel-blade-parry"
                frame={frame}
                fps={fps}
                startFrame={evt.contactFrame}
                playbackSpeed={1.25}
                orientation="billboard"
                position={[0, parryOffsetY, 0]}
                worldHeight={parryH}
                additive
                opacity={0.98}
                renderOrder={8}
              />
            )}
            {(evt.vfx === 'spark_fast' || evt.vfx === 'parry_heavy' || evt.vfx === 'final_burst') && (
              <PixelFxSprite
                effectId="duel-hit-spark"
                frame={frame}
                fps={fps}
                startFrame={evt.contactFrame}
                playbackSpeed={1.2}
                orientation="billboard"
                position={[0, sparkOffsetY, 0]}
                worldHeight={sparkH}
                additive
                opacity={0.95}
                renderOrder={8}
              />
            )}
            {evt.burst && evt.id !== 'E11' && (
              <PixelFxSprite
                effectId="phainon-barrage-blast-v3"
                frame={frame}
                fps={fps}
                startFrame={evt.contactFrame}
                playbackSpeed={2.2}
                orientation="cylindrical-billboard"
                position={[0, -0.75, 0.15]}
                worldHeight={2.05}
                additive
                opacity={0.58}
                renderOrder={5}
              />
            )}
          </group>
        );
      })}

      {/* 4. Phase 6 Final Clash Compact Explosion & Ground Shockwave Crest */}
      {frame >= 265 && frame <= 299 && (
        <group position={[0.12, 0, -0.15]}>
          <PixelFxSprite
            effectId="phainon-ground-slam-v3"
            frame={frame}
            fps={fps}
            startFrame={265}
            playbackSpeed={1.5}
            orientation="cylindrical-billboard"
            position={[0, 0.04, 0]}
            worldHeight={4.6}
            opacity={0.88}
            renderOrder={5}
          />
          <PixelFxSprite
            effectId="phainon-barrage-blast-v3"
            frame={frame}
            fps={fps}
            startFrame={265}
            playbackSpeed={1.8}
            orientation="cylindrical-billboard"
            position={[0, 0.45, 0.05]}
            worldHeight={3.4}
            additive
            opacity={0.78}
            renderOrder={7}
          />
          {ringU >= 0 && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
              <ringGeometry args={[0.7 + ringU * 3.6, 1.05 + ringU * 4.2, 32]} />
              <meshBasicMaterial
                color="#ffbe5c"
                transparent
                opacity={0.62 * (1 - ringU)}
                blending={AdditiveBlending}
                side={DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      )}

      {/* 5. Grounded Footwork Dust Puffs on Explosive Sprints & Skid Stops */}
      {FOOT_DUST_CUES.map((cue) => {
        if (frame < cue.frameStart || frame > cue.frameStart + 32) return null;
        const fr = DUEL_FRAMES[cue.frameStart];
        const root = cue.fighter === 'A' ? fr.fighterA.root : fr.fighterB.root;
        return (
          <PixelFxSprite
            key={cue.id}
            effectId="duel-foot-dust"
            frame={frame}
            fps={fps}
            startFrame={cue.frameStart}
            playbackSpeed={1.35}
            orientation="cylindrical-billboard"
            position={[root[0], 0.02, root[2]]}
            worldHeight={1.25}
            opacity={0.76}
            renderOrder={4}
          />
        );
      })}

      {/* 6. Subtle Kinetic Speed Echo Ghost during Peak Sprints & Pivot */}
      {echoPoseA && (
        <group
          position={[echoPoseA.root[0], echoPoseA.root[1] + 0.92, echoPoseA.root[2]]}
          rotation={[echoPoseA.torso[0], echoPoseA.yaw + echoPoseA.torso[1], echoPoseA.torso[2]]}
        >
          <mesh>
            <boxGeometry args={[0.42, 0.72, 0.24]} />
            <meshBasicMaterial
              color="#7cb8ff"
              transparent
              opacity={0.22}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.56, 0]}>
            <boxGeometry args={[0.40, 0.40, 0.40]} />
            <meshBasicMaterial
              color="#ffd67a"
              transparent
              opacity={0.20}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* 7. 3D Tumbling Rooftop Debris Fragments on Final Clash */}
      <instancedMesh
        ref={debrisRef}
        args={[debrisGeo, undefined, DEBRIS_COUNT]}
        castShadow
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>
    </group>
  );
};
