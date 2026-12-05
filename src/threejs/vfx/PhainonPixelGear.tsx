import {AdditiveBlending} from 'three';
import {MC_PX} from '../characterV1';
import {PixelFxSprite} from './PixelFxSprite';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type PhainonPixelWingsProps = {
  readonly frame: number;
  readonly fps?: number;
  readonly wingSpread: number;
  readonly handGlow: number;
  readonly diagnosticMode?: boolean;
};

/**
 * Minimal 3D skeletal wing-root spar that physically anchors each PixelFX wing plume
 * into Khaslana's upper back while keeping silhouette lightweight and shadow-casting.
 */
const WingRootSpar: React.FC<{
  readonly side: -1 | 1; // -1 = Right (-X, Solar Gold), +1 = Left (+X, Shadow Celestial)
  readonly handGlow: number;
}> = ({side, handGlow}) => {
  const isGold = side === -1;
  const baseColor = isGold ? '#c9881b' : '#1b2142';
  const accentColor = isGold ? '#ffe27a' : '#ffba38';
  const emissiveBase = isGold ? '#8a520a' : '#261a44';

  // Curved 3-segment bone extending outward & slightly backward (-Z) in local wing space
  const segments = [
    {pos: [side * 0.14, 0.08, -0.04] as const, rotZ: side * -1.04, len: 0.34, thick: 0.034},
    {pos: [side * 0.42, 0.27, -0.10] as const, rotZ: side * -1.12, len: 0.36, thick: 0.028},
    {pos: [side * 0.72, 0.42, -0.17] as const, rotZ: side * -1.26, len: 0.34, thick: 0.020},
  ];

  return (
    <group>
      {segments.map((seg, i) => (
        <group key={i} position={[seg.pos[0], seg.pos[1], seg.pos[2]]} rotation={[0, 0, seg.rotZ]}>
          <mesh castShadow>
            <boxGeometry args={[seg.thick, seg.len, seg.thick]} />
            <meshStandardMaterial
              color={baseColor}
              emissive={emissiveBase}
              emissiveIntensity={0.35 + handGlow * 0.25}
              metalness={0.55}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0, seg.thick * 0.55]}>
            <boxGeometry args={[seg.thick * 0.42, seg.len * 0.9, 0.012]} />
            <meshStandardMaterial
              color={accentColor}
              emissive="#ffaa1c"
              emissiveIntensity={0.85 + handGlow * 0.45}
              roughness={0.22}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Asymmetric hybrid 3D + PixelFX wings for Khaslana (`khaslana-test`).
 * Combines slender 3D anchor spars with multi-layered, 3D-fanned animated PixelFX plumes
 * (`phainon-wing-gold` on -X, `phainon-wing-void` on +X) plus Shot 3 feather-burst shedding.
 */
export const PhainonPixelWings: React.FC<PhainonPixelWingsProps> = ({
  frame,
  fps = 30,
  wingSpread,
  handGlow,
  diagnosticMode = false,
}) => {
  // Anticipation contraction just before Shot 3 flare (f=50..57) -> explosive open (f=57..68)
  const anticip = smoothstep(48, 56, frame) * (1 - smoothstep(56, 61, frame));
  const flareBoost = smoothstep(57, 65, frame);
  const breathe = Math.sin((frame / fps) * Math.PI * 1.4) * 0.035;

  const spread = clamp01(wingSpread - anticip * 0.14 + flareBoost * 0.12 + breathe);
  const wingScale = 0.84 + spread * 0.22 + flareBoost * 0.08;
  // Positive yawSweep pulls +X left wing back (-Z) and negative yawSweep pulls -X right wing back (-Z)!
  const yawSweepBack = 0.22 + (1 - spread) * 0.26 - flareBoost * 0.06;
  const rollLift = (1 - spread) * 0.20 - flareBoost * 0.06;
  const glow = diagnosticMode ? 0 : handGlow;

  return (
    <group name="khaslana-pixel-wings" position={[0, 9.4 * MC_PX, -3.8 * MC_PX]}>
      {/* === RIGHT WING (-X): Solar Gold Energy Plumes (swept BACKWARD with -rotY) === */}
      <group
        position={[-2.5 * MC_PX, 0.04, -0.04]}
        rotation={[-0.04, -yawSweepBack, rollLift]}
        scale={[wingScale, wingScale, wingScale]}
      >
        <WingRootSpar side={-1} handGlow={glow} />

        {/* Primary Wing Fan (angled cleanly behind torso in 3D V-sweep) */}
        <PixelFxSprite
          effectId="phainon-wing-gold"
          frame={frame}
          fps={fps}
          orientation="world"
          flipX
          worldHeight={2.08}
          position={[0, 0.02, -0.04]}
          rotation={[0.04, -0.18, 0.10]}
          opacity={0.98}
          renderOrder={4}
        />

        {/* Depth-Offset Secondary Plumage Layer (rear feather tier for oblique parallax) */}
        <PixelFxSprite
          effectId="phainon-wing-gold"
          frame={frame + 6}
          fps={fps}
          orientation="world"
          flipX
          worldHeight={1.76}
          position={[-0.08, -0.12, -0.18]}
          rotation={[0.16, -0.42, 0.24]}
          opacity={0.85}
          renderOrder={3}
        />

        {/* Cross-Angled Solar Veil (subtle warm rim sheen across grazing angles) */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-wing-gold"
            frame={frame + 12}
            fps={fps}
            orientation="world"
            flipX
            worldHeight={2.12}
            position={[-0.02, 0.03, -0.10]}
            rotation={[-0.22, -0.08, 0.06]}
            opacity={0.18 + flareBoost * 0.18}
            additive
            tint="#ffe38a"
            renderOrder={5}
          />
        )}

        {/* Shot 3 Sun-Halo Flare Feather Burst (shifted earlier so f=63 shows crisp scattered feathers) */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-feather-burst"
            frame={frame}
            fps={fps}
            startFrame={52}
            playbackSpeed={0.95}
            orientation="billboard"
            worldHeight={2.25}
            position={[-0.92, 0.34, -0.26]}
            opacity={0.92}
            renderOrder={6}
          />
        )}
      </group>

      {/* === LEFT WING (+X): Midnight-Indigo Celestial Plumes (swept BACKWARD with +rotY) === */}
      <group
        position={[2.5 * MC_PX, 0.08, -0.04]}
        rotation={[-0.04, yawSweepBack, -rollLift]}
        scale={[wingScale * 1.04, wingScale * 1.04, wingScale * 1.04]}
      >
        <WingRootSpar side={1} handGlow={glow} />

        {/* Primary Celestial Wing Fan */}
        <PixelFxSprite
          effectId="phainon-wing-void"
          frame={frame + 3}
          fps={fps}
          orientation="world"
          flipX={false}
          worldHeight={2.16}
          position={[0, 0.02, -0.04]}
          rotation={[0.04, 0.18, -0.14]}
          opacity={0.98}
          renderOrder={4}
        />

        {/* Depth-Offset Secondary Wing Tier */}
        <PixelFxSprite
          effectId="phainon-wing-void"
          frame={frame + 9}
          fps={fps}
          orientation="world"
          flipX={false}
          worldHeight={1.82}
          position={[0.08, -0.12, -0.18]}
          rotation={[0.16, 0.42, -0.26]}
          opacity={0.86}
          renderOrder={3}
        />

        {/* Cross-Angled Celestial Gold-Rim Veil */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-wing-void"
            frame={frame + 15}
            fps={fps}
            orientation="world"
            flipX={false}
            worldHeight={2.20}
            position={[0.02, 0.03, -0.10]}
            rotation={[-0.22, 0.08, -0.08]}
            opacity={0.18 + flareBoost * 0.16}
            additive
            tint="#a3b5ff"
            renderOrder={5}
          />
        )}

        {/* Shot 3 Asymmetric Feather Burst (celestial silver-blue tint so void wing contrast stays crisp) */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-feather-burst"
            frame={frame}
            fps={fps}
            startFrame={53}
            playbackSpeed={0.95}
            orientation="billboard"
            worldHeight={2.15}
            position={[0.92, 0.36, -0.26]}
            opacity={0.84}
            tint="#c9d6ff"
            renderOrder={6}
          />
        )}
      </group>
    </group>
  );
};

export type PhainonPixelSwordProps = {
  readonly frame: number;
  readonly fps?: number;
  readonly swordHoverY: number;
  readonly handGlow: number;
  readonly diagnosticMode?: boolean;
};

/**
 * Empowered hybrid 3D + PixelFX greatsword anchored beside Khaslana's right flank.
 * Features a sleek obsidian-and-gold 3D hilt/spine anchor, crossed animated PixelFX
 * solar energy blade planes (`phainon-solar-blade`), and Shot 2-3 charge + slash arc VFX.
 */
export const PhainonPixelSword: React.FC<PhainonPixelSwordProps> = ({
  frame,
  fps = 30,
  swordHoverY,
  handGlow,
  diagnosticMode = false,
}) => {
  const chargePhase = smoothstep(38, 56, frame);
  const slashPhase = smoothstep(56, 65, frame);
  const settlePhase = smoothstep(66, 78, frame);
  const glow = diagnosticMode ? 0 : handGlow;

  // Keep the sword behind Khaslana's right shoulder during Shot 1-2 so Shot 2 close-up shows
  // the blade diagonally framing the left edge without blocking his face or golden gauntlet,
  // then surge outward/vertical for the Shot 3 flourish & wide Shots 4-7.
  const swordX = lerp(-0.80, -0.84, chargePhase) - slashPhase * 0.14 + settlePhase * 0.06;
  const swordY = 0.06 + swordHoverY + chargePhase * 0.10 + slashPhase * 0.16;
  const swordZ = lerp(-0.24, -0.26, chargePhase) + slashPhase * 0.08;

  const rotX = lerp(0.18, 0.14, chargePhase) - slashPhase * 0.10;
  const rotY = lerp(0.30, 0.36, chargePhase) - slashPhase * 0.18;
  const rotZ = lerp(0.74, 0.66, chargePhase) - slashPhase * 0.42 + settlePhase * 0.14;

  // Crossguard sits at local y = -0.22; blade spans y = -0.22 up to y = +1.30 (1.52m)
  const crossguardY = -0.22;

  return (
    <group
      name="khaslana-pixel-greatsword"
      position={[swordX, swordY, swordZ]}
      rotation={[rotX, rotY, rotZ]}
    >
      {/* === MINIMAL 3D OBSIDIAN & GOLD HILT / CORE SPINE ANCHOR === */}
      {/* Slim dark obsidian central spine (never boxy, preserves 3D depth edge-on) */}
      <mesh position={[0, 0.46, 0]} castShadow>
        <boxGeometry args={[0.044, 1.32, 0.032]} />
        <meshStandardMaterial color="#18121f" metalness={0.72} roughness={0.28} />
      </mesh>
      {/* Tapered obsidian tip anchor */}
      <mesh position={[0, 1.18, 0]} castShadow>
        <boxGeometry args={[0.026, 0.18, 0.022]} />
        <meshStandardMaterial color="#1f1728" metalness={0.75} roughness={0.25} />
      </mesh>
      {/* Sleek beveled celestial crossguard */}
      <mesh position={[0, crossguardY, 0]} castShadow>
        <boxGeometry args={[0.40, 0.075, 0.078]} />
        <meshStandardMaterial
          color="#e3a628"
          emissive="#9c5b0b"
          emissiveIntensity={0.4 + glow * 0.35}
          metalness={0.74}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[-0.20, crossguardY + 0.035, 0]} rotation={[0, 0, 0.42]}>
        <boxGeometry args={[0.10, 0.048, 0.066]} />
        <meshStandardMaterial color="#ffd24d" emissive="#ff9f1a" emissiveIntensity={0.55} metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0.20, crossguardY + 0.035, 0]} rotation={[0, 0, -0.42]}>
        <boxGeometry args={[0.10, 0.048, 0.066]} />
        <meshStandardMaterial color="#ffd24d" emissive="#ff9f1a" emissiveIntensity={0.55} metalness={0.7} roughness={0.25} />
      </mesh>
      {/* Glowing solar core gem inside crossguard */}
      <mesh position={[0, crossguardY, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.115, 0.115, 0.10]} />
        <meshStandardMaterial
          color="#fff4b8"
          emissive="#ffbe2e"
          emissiveIntensity={diagnosticMode ? 0.25 : 1.35 + glow * 0.55}
          roughness={0.16}
        />
      </mesh>
      {/* Wrapped dark grip & gold pommel */}
      <mesh position={[0, -0.42, 0]} castShadow>
        <boxGeometry args={[0.056, 0.34, 0.056]} />
        <meshStandardMaterial color="#1f1726" roughness={0.62} />
      </mesh>
      <mesh position={[0, -0.62, 0]} castShadow>
        <boxGeometry args={[0.095, 0.09, 0.095]} />
        <meshStandardMaterial color="#e0a224" metalness={0.74} roughness={0.28} />
      </mesh>

      {/* === CROSSED-PLANE ANIMATED PIXELFX SOLAR BLADE === */}
      {/* Two counter-angled blade planes wrap the 3D obsidian spine with full 360-degree volume */}
      <PixelFxSprite
        effectId="phainon-solar-blade"
        frame={frame}
        fps={fps}
        orientation="world"
        worldHeight={1.86}
        position={[0, crossguardY + 0.02, 0]}
        rotation={[0, 0.34, 0]}
        opacity={0.97}
        renderOrder={4}
      />
      <PixelFxSprite
        effectId="phainon-solar-blade"
        frame={frame + 4}
        fps={fps}
        orientation="world"
        worldHeight={1.86}
        position={[0, crossguardY + 0.02, 0]}
        rotation={[0, -0.34, 0]}
        opacity={0.94}
        renderOrder={4}
      />

      {/* Additive solar charge aura sheath (intensifies smoothly across Shot 2 -> Shot 3) */}
      {!diagnosticMode && (
        <PixelFxSprite
          effectId="phainon-solar-blade"
          frame={frame + 8}
          fps={fps}
          orientation="cylindrical-billboard"
          worldHeight={1.96}
          position={[0, crossguardY, 0]}
          opacity={0.22 + glow * 0.36}
          additive
          tint="#ffd973"
          renderOrder={5}
        />
      )}

      {/* Slight point glow at solar core gem during charge */}
      {!diagnosticMode && glow > 0.15 && (
        <mesh position={[0, crossguardY + 0.06, 0.02]}>
          <octahedronGeometry args={[0.10 + chargePhase * 0.05, 0]} />
          <meshBasicMaterial
            color="#ffd966"
            transparent
            opacity={0.22 + chargePhase * 0.18}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* === SHOT 3 FLOURISH SLASH ARC & SOLAR BURST === */}
      {!diagnosticMode && (
        <>
          <PixelFxSprite
            effectId="phainon-sword-slash"
            frame={frame}
            fps={fps}
            startFrame={60}
            playbackSpeed={0.95}
            orientation="world"
            flipX
            worldHeight={2.45}
            position={[0.04, crossguardY + 0.16, 0.08]}
            rotation={[0.08, 0.10, 0.35]}
            opacity={0.98}
            renderOrder={6}
          />
          <PixelFxSprite
            effectId="phainon-sword-burst"
            frame={frame}
            fps={fps}
            startFrame={59}
            playbackSpeed={1.0}
            orientation="billboard"
            worldHeight={1.65}
            // Shift down by height=36/136 * worldHeight (~0.44) so crit-hit starburst centers on crossguard
            position={[0, crossguardY - 0.40, 0.04]}
            opacity={0.95}
            renderOrder={6}
          />
        </>
      )}
    </group>
  );
};
