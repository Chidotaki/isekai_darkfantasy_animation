/**
 * Phase 16 (Combat Rework): "Pixel First" Hybrid Combat VFX V2
 *
 * Strictly obeys readability priority:
 *   1. Body mechanics -> 2. Pixel weapon silhouettes -> 3. Tight directional pixel slash arcs
 *   -> 4. Crisp impact sparks & flashes (no face-blinding whiteout spheres) -> 5. Pixel shockwave & debris.
 *
 * Supports:
 *   - `vfxStage = 'pass2'`: Pixel weapon trails, pixel crimson projectiles, crisp hit sparks, minimal foot dust.
 *   - `vfxStage = 'final'`: Pass 2 + jagged `pixel-shockwave-ring.png`, `pixel-debris-tile.png` shards, and skid dust.
 */
import {useMemo} from 'react';
import {AdditiveBlending, DoubleSide} from 'three';
import {
  DUEL_V2_EVENTS,
  DUEL_V2_FRAMES,
  DUEL_V2_PROJECTILES,
} from '../animation/tengenDuelV2Data';
import {PixelFxSprite} from './PixelFxSprite';
import {BillboardPixelPlane, usePixelWeaponTexture} from './DuelPixelWeapons';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = x ^ (x >>> 16);
  return (x >>> 0) / 4294967296;
}

const SLASH_CUES_V2: readonly {
  readonly id: string;
  readonly startFrame: number;
  readonly anchorFrame: number;
  readonly fighter: 'A' | 'B';
  readonly rot: readonly [number, number, number];
  readonly yBoost: number;
  readonly worldHeight: number;
  readonly flipX?: boolean;
}[] = [
  {id: 'v2-B1',  startFrame: 43,  anchorFrame: 46,  fighter: 'A', rot: [0.10, 0.12, -0.20], yBoost: 0.34, worldHeight: 1.85},
  {id: 'v2-B2a', startFrame: 73,  anchorFrame: 76,  fighter: 'A', rot: [0.24, -0.16, -0.10], yBoost: 0.44, worldHeight: 1.85},
  {id: 'v2-B2b', startFrame: 85,  anchorFrame: 88,  fighter: 'B', rot: [-0.14, 0.12, -0.10], yBoost: 0.24, worldHeight: 1.65, flipX: true},
  {id: 'v2-B3',  startFrame: 117, anchorFrame: 120, fighter: 'B', rot: [0.14, -0.16, 0.14], yBoost: 0.28, worldHeight: 1.70, flipX: true},
  {id: 'v2-P1',  startFrame: 147, anchorFrame: 150, fighter: 'B', rot: [0.10, 0.08, 0.14], yBoost: 0.28, worldHeight: 1.70, flipX: true},
  {id: 'v2-P2',  startFrame: 155, anchorFrame: 158, fighter: 'B', rot: [-0.12, -0.10, -0.12], yBoost: 0.32, worldHeight: 1.70, flipX: true},
  {id: 'v2-B4a', startFrame: 157, anchorFrame: 160, fighter: 'A', rot: [0.08, 0.10, -0.18], yBoost: 0.34, worldHeight: 1.80},
  {id: 'v2-B5a', startFrame: 193, anchorFrame: 196, fighter: 'A', rot: [0.14, -0.12, -0.18], yBoost: 0.30, worldHeight: 1.75},
  {id: 'v2-B5b', startFrame: 209, anchorFrame: 212, fighter: 'A', rot: [-0.20, 0.22, 0.08], yBoost: 0.34, worldHeight: 1.90},
  {id: 'v2-B5c', startFrame: 223, anchorFrame: 226, fighter: 'A', rot: [0.12, 0.14, -0.16], yBoost: 0.30, worldHeight: 1.75},
  {id: 'v2-B6',  startFrame: 259, anchorFrame: 262, fighter: 'A', rot: [0.10, 0.08, -0.20], yBoost: 0.34, worldHeight: 2.00},
];

const FOOT_DUST_V2 = [
  {id: 'v2-fdA1', frameStart: 34,  fighter: 'A' as const},
  {id: 'v2-fdB1', frameStart: 34,  fighter: 'B' as const},
  {id: 'v2-fdA2', frameStart: 254, fighter: 'A' as const},
  {id: 'v2-fdB2', frameStart: 254, fighter: 'B' as const},
  {id: 'v2-fdA3', frameStart: 274, fighter: 'A' as const},
  {id: 'v2-fdB3', frameStart: 274, fighter: 'B' as const},
] as const;

export type DuelCombatVfxV2Props = {
  readonly frame: number;
  readonly fps?: number;
  readonly vfxStage: 'pass2' | 'final';
};

export const DuelCombatVfxV2: React.FC<DuelCombatVfxV2Props> = ({
  frame,
  fps = 30,
  vfxStage,
}) => {
  const texCrimsonWave = usePixelWeaponTexture('assets/pixel-weapons/pixel-crimson-wave.png');
  const texShockwave = usePixelWeaponTexture(
    vfxStage === 'final' ? 'assets/pixel-weapons/pixel-shockwave-ring.png' : null,
  );
  const texDebris = usePixelWeaponTexture(
    vfxStage === 'final' ? 'assets/pixel-weapons/pixel-debris-tile.png' : null,
  );

  const slashCues = useMemo(
    () =>
      SLASH_CUES_V2.map((s) => {
        const fr = DUEL_V2_FRAMES[Math.min(DUEL_V2_FRAMES.length - 1, s.anchorFrame)];
        const root = s.fighter === 'A' ? fr.fighterA.root : fr.fighterB.root;
        return {
          ...s,
          pos: [root[0], root[1] + s.yBoost, root[2]] as const,
        };
      }),
    [],
  );

  const debrisShards = useMemo(() => {
    if (vfxStage !== 'final' || frame < 262) return [];
    const postSec = (frame - 262) / fps;
    const out: Array<{pos: [number, number, number]; scale: number; spin: number}> = [];
    for (let i = 0; i < 24; i++) {
      // Lateral + rear hemisphere [-0.15*PI .. +1.15*PI] so zero pixel tiles fly into camera
      const theta = -0.15 * Math.PI + hash01(i * 53 + 11) * 1.30 * Math.PI;
      const hSpd = 2.4 + hash01(i * 41 + 3) * 4.8;
      const vSpd = 4.0 + hash01(i * 67 + 5) * 5.8;
      const g = 16.5;
      const rawY = 0.55 + vSpd * postSec - 0.5 * g * postSec * postSec;
      const y = Math.max(0.08, rawY);
      const tFlight = rawY > 0.08 ? postSec : (vSpd + Math.sqrt(vSpd * vSpd + 0.94 * g)) / g;
      const dist = 0.45 + hSpd * tFlight;
      out.push({
        pos: [Math.cos(theta) * dist, y, 0.25 + Math.sin(theta) * dist],
        scale: 0.16 + hash01(i * 89) * 0.14,
        spin: rawY > 0.08 ? postSec * 9.0 + i : i * 0.8,
      });
    }
    return out;
  }, [vfxStage, frame, fps]);

  const shockDt = frame - 262;
  const shockU = shockDt >= 0 && shockDt <= 20 ? clamp01(shockDt / 20) : -1;

  return (
    <group name="duel-combat-vfx-v2">
      {/* 1. Directional Pixel Weapon Slash Arcs (tightened so silhouettes remain crisp) */}
      {slashCues.map((cue) => {
        if (frame < cue.startFrame || frame > cue.startFrame + 18) return null;
        return (
          <PixelFxSprite
            key={cue.id}
            effectId={cue.fighter === 'A' ? 'duel-gold-slash' : 'duel-crimson-slash'}
            frame={frame}
            fps={fps}
            startFrame={cue.startFrame}
            playbackSpeed={1.35}
            orientation="world"
            position={cue.pos}
            rotation={cue.rot}
            worldHeight={cue.worldHeight}
            flipX={cue.flipX}
            additive
            opacity={0.86}
            renderOrder={6}
          />
        );
      })}

      {/* 2. Pixel Crimson Wave Projectiles (P1 deflected f=160, P2 ducked f=172) */}
      {DUEL_V2_PROJECTILES.map((proj) => {
        if (frame < proj.launchFrame || frame > proj.endFrame) return null;
        const span = Math.max(1, (proj.deflectedAtFrame ?? proj.endFrame) - proj.launchFrame);
        const u = clamp01((frame - proj.launchFrame) / span);
        const px = proj.startPos[0] + (proj.endPos[0] - proj.startPos[0]) * u;
        const py = proj.startPos[1] + (proj.endPos[1] - proj.startPos[1]) * u;
        const pz = proj.startPos[2] + (proj.endPos[2] - proj.startPos[2]) * u;
        const fade =
          proj.deflectedAtFrame !== null && frame > proj.deflectedAtFrame
            ? Math.max(0, 1 - (frame - proj.deflectedAtFrame) / 2.2)
            : u > 0.85
              ? (1 - u) / 0.15
              : 1;

        return (
          <BillboardPixelPlane
            key={proj.id}
            position={[px, py, pz]}
            width={1.18}
            height={0.88}
            texture={texCrimsonWave.texture}
            spinZ={proj.tiltZ}
            flipX
            opacity={0.96 * fade}
            alphaTest={0.25}
            renderOrder={7}
          />
        );
      })}

      {/* 3. Controlled Pixel Impact Sparks & Clash Flashes (never blinding fighter faces) */}
      {DUEL_V2_EVENTS.map((evt) => {
        if (evt.kind === 'duck_evade') return null;
        if (frame < evt.contactFrame || frame > evt.contactFrame + 24) return null;
        const pos = evt.measuredContactPos;
        const isFinal = evt.vfx === 'final_burst';
        const isHeavy = evt.vfx === 'parry_heavy' || isFinal;
        const parryH = isFinal ? (vfxStage === 'final' ? 2.05 : 1.75) : 1.50;
        const sparkH = isFinal ? 1.70 : 1.28;

        return (
          <group key={`vfx2-${evt.id}`} position={[pos[0], pos[1], pos[2]]}>
            {isHeavy && (
              <PixelFxSprite
                effectId="duel-blade-parry"
                frame={frame}
                fps={fps}
                startFrame={evt.contactFrame}
                playbackSpeed={1.35}
                orientation="billboard"
                position={[0, -0.446 * parryH, 0]}
                worldHeight={parryH}
                additive
                opacity={vfxStage === 'final' ? 0.88 : 0.78}
                renderOrder={8}
              />
            )}
            <PixelFxSprite
              effectId="duel-hit-spark"
              frame={frame}
              fps={fps}
              startFrame={evt.contactFrame}
              playbackSpeed={1.30}
              orientation="billboard"
              position={[0, -0.35 * sparkH, 0]}
              worldHeight={sparkH}
              additive
              opacity={0.92}
              renderOrder={8}
            />
          </group>
        );
      })}

      {/* 4. Climax Pixel Shockwave Ring & Compact Burst (Final pass adds full pixel ground wave) */}
      {vfxStage === 'final' && frame >= 262 && frame <= 298 && (
        <group position={[0.08, 0.04, -0.25]}>
          {shockU >= 0 && texShockwave.texture && (
            <mesh
              rotation={[-Math.PI / 2, 0, shockU * 0.4]}
              scale={[0.9 + shockU * 4.8, 0.9 + shockU * 4.8, 1]}
              renderOrder={5}
            >
              <planeGeometry args={[1.0, 1.0]} />
              <meshBasicMaterial
                map={texShockwave.texture}
                transparent
                opacity={0.90 * (1 - shockU * 0.85)}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
          )}
          <PixelFxSprite
            effectId="phainon-ground-slam-v3"
            frame={frame}
            fps={fps}
            startFrame={262}
            playbackSpeed={1.55}
            orientation="cylindrical-billboard"
            position={[0, 0.0, 0]}
            worldHeight={3.45}
            opacity={0.72}
            renderOrder={5}
          />
        </group>
      )}

      {/* 5. Pixel-Art Tumbling Debris Shards on Climax (Final pass only) */}
      {vfxStage === 'final' &&
        debrisShards.map((d, idx) => (
          <BillboardPixelPlane
            key={idx}
            position={d.pos}
            width={d.scale}
            height={d.scale}
            texture={texDebris.texture}
            spinZ={d.spin}
            renderOrder={4}
          />
        ))}

      {/* 6. Grounded Footwork Pixel Dust Puffs */}
      {FOOT_DUST_V2.filter(
        (c) => vfxStage === 'final' || c.frameStart === 34 || c.frameStart === 254,
      ).map((cue) => {
        if (frame < cue.frameStart || frame > cue.frameStart + 28) return null;
        const fr = DUEL_V2_FRAMES[cue.frameStart];
        const root = cue.fighter === 'A' ? fr.fighterA.root : fr.fighterB.root;
        return (
          <PixelFxSprite
            key={cue.id}
            effectId="duel-foot-dust"
            frame={frame}
            fps={fps}
            startFrame={cue.frameStart}
            playbackSpeed={1.4}
            orientation="cylindrical-billboard"
            position={[root[0], 0.02, root[2]]}
            worldHeight={vfxStage === 'final' ? 1.15 : 0.90}
            opacity={0.72}
            renderOrder={4}
          />
        );
      })}
    </group>
  );
};
