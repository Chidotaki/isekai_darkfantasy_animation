import {AdditiveBlending} from 'three';
import {MC_PX} from '../characterV1';
import {PixelFxSprite} from './PixelFxSprite';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type PhainonPixelWingsV2Props = {
  readonly frame: number;
  readonly fps?: number;
  readonly wingSpread: number;
  readonly handGlow: number;
  readonly diagnosticMode?: boolean;
};

/**
 * Slender 3-segment skeletal wing-root spar anchoring each PixelFX plumage assembly
 * into Khaslana's upper back without creating heavy box-slab silhouettes.
 */
const WingRootSparV2: React.FC<{
  readonly side: -1 | 1; // -1 = Right (-X Gold), +1 = Left (+X Midnight Indigo)
  readonly handGlow: number;
}> = ({side, handGlow}) => {
  const isGold = side === -1;
  const baseColor = isGold ? '#a66d14' : '#151b38';
  const accentColor = isGold ? '#ffe27a' : '#ffba38';
  const emissiveBase = isGold ? '#6b3e06' : '#1b1436';

  const segments = [
    {pos: [side * 0.14, 0.08, -0.04] as const, rotZ: side * -1.04, len: 0.34, thick: 0.032},
    {pos: [side * 0.42, 0.27, -0.09] as const, rotZ: side * -1.12, len: 0.36, thick: 0.026},
    {pos: [side * 0.72, 0.42, -0.15] as const, rotZ: side * -1.26, len: 0.34, thick: 0.018},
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
              emissiveIntensity={0.28 + handGlow * 0.22}
              metalness={0.58}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0, seg.thick * 0.55]}>
            <boxGeometry args={[seg.thick * 0.38, seg.len * 0.88, 0.010]} />
            <meshStandardMaterial
              color={accentColor}
              emissive="#ffaa1c"
              emissiveIntensity={0.65 + handGlow * 0.4}
              roughness={0.22}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

function getWingArticulation(frame: number, fps: number, wingSpread: number) {
  // 1. Clear Shot 1 Unfold (f=0..34): tucked backward -> confident sweep open with gentle settle
  const unfold = smoothstep(2, 26, frame);
  const unfoldSettle =
    Math.sin(clamp01((frame - 22) / 14) * Math.PI) * 0.08 * (1 - smoothstep(26, 36, frame));

  // 2. Shot 2 Poised Pull-Back & Anticipation (f=48..57)
  const anticip = smoothstep(48, 56, frame) * (1 - smoothstep(56, 61, frame));

  // 3. Shot 3 Explosive Sun-Halo Flare & Damped Follow-Through (f=57..74)
  const flare = smoothstep(57, 63, frame);
  const flareBounce =
    Math.sin(clamp01((frame - 61) / 14) * Math.PI * 1.5) *
    Math.exp(-Math.max(0, frame - 61) * 0.16) *
    0.12;

  // 4. Subtle Barrage Pulse (Shot 5) & Colossal Impact Recoil Gust (Shot 6)
  const barrageMask = smoothstep(112, 118, frame) * (1 - smoothstep(142, 148, frame));
  const barragePulse = Math.sin((frame - 113) * 0.45) * 0.045 * barrageMask;
  const impactRecoil =
    frame >= 156 && frame < 176
      ? Math.sin(clamp01((frame - 156) / 12) * Math.PI) *
        Math.exp(-Math.max(0, frame - 156) * 0.18) *
        0.14
      : 0;

  const calmBreathe = Math.sin((frame / fps) * Math.PI * 1.2) * 0.025;

  const effectiveSpread = clamp01(
    wingSpread * (0.42 + 0.58 * unfold) +
      unfoldSettle -
      anticip * 0.16 +
      flare * 0.10 +
      flareBounce +
      barragePulse -
      impactRecoil * 0.6 +
      calmBreathe,
  );

  const wingScale = 0.64 + effectiveSpread * 0.42 + flare * 0.06 + impactRecoil * 0.05;
  // Positive yawSweepBack pulls +X left wing back (-Z) and -X right wing back (-Z)
  const yawSweepBack =
    lerp(0.92, 0.34, unfold) +
    anticip * 0.16 -
    flare * 0.16 +
    (1 - effectiveSpread) * 0.18 +
    impactRecoil * 0.22;
  const rollLift =
    lerp(0.46, 0.12, unfold) +
    anticip * 0.10 -
    flare * 0.16 -
    flareBounce * 0.18 +
    impactRecoil * 0.14;

  return {wingScale, yawSweepBack, rollLift, flare};
}

/**
 * Final Polished Hybrid PixelFX Wings (V2) for Khaslana:
 * - Solid-alpha layered golden & midnight-indigo feather sheets (zero internal Bayer speckles)
 * - Coherent 2-tier 3D plumage depth with subtle 2.5-frame follow-through lag
 * - Clear Shot 1 unfold, poised Shot 2 back-sweep, Shot 3 flare + puffless 9-feather shed, Shot 6 impact recoil
 */
export const PhainonPixelWingsV2: React.FC<PhainonPixelWingsV2Props> = ({
  frame,
  fps = 30,
  wingSpread,
  handGlow,
  diagnosticMode = false,
}) => {
  const glow = diagnosticMode ? 0 : handGlow;
  const primary = getWingArticulation(frame, fps, wingSpread);
  const lag = getWingArticulation(Math.max(0, frame - 2.5), fps, wingSpread);

  return (
    <group name="khaslana-pixel-wings-v2" position={[0, 9.4 * MC_PX, -3.8 * MC_PX]}>
      {/* === RIGHT WING (-X): Solar Gold Energy Plumes === */}
      <group
        position={[-2.5 * MC_PX, 0.04, -0.04]}
        rotation={[-0.03, -primary.yawSweepBack, primary.rollLift]}
        scale={[primary.wingScale, primary.wingScale, primary.wingScale]}
      >
        <WingRootSparV2 side={-1} handGlow={glow} />

        {/* Primary Bold Feather Fan */}
        <PixelFxSprite
          effectId="phainon-wing-gold-v2"
          frame={frame}
          fps={fps}
          orientation="world"
          flipX
          worldHeight={2.15}
          position={[0, 0.02, -0.03]}
          rotation={[0.03, -0.10, 0.08]}
          opacity={0.99}
          renderOrder={4}
        />

        {/* Coherent Secondary Rear Plumage Tier (gentle follow-through lag & tight 3D separation) */}
        <group
          rotation={[
            0.06,
            -(lag.yawSweepBack - primary.yawSweepBack) * 1.4 - 0.12,
            (lag.rollLift - primary.rollLift) * 1.4 + 0.14,
          ]}
        >
          <PixelFxSprite
            effectId="phainon-wing-gold-v2"
            frame={frame + 6}
            fps={fps}
            orientation="world"
            flipX
            worldHeight={1.84}
            position={[-0.06, -0.08, -0.11]}
            rotation={[0.08, -0.14, 0.12]}
            opacity={0.92}
            renderOrder={3}
          />
        </group>

        {/* Subtle Grazing Rim Sheen (no bloom blowout) */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-wing-gold-v2"
            frame={frame + 12}
            fps={fps}
            orientation="world"
            flipX
            worldHeight={2.15}
            position={[0, 0.02, -0.06]}
            rotation={[-0.14, -0.05, 0.04]}
            opacity={0.07 + primary.flare * 0.07}
            additive
            tint="#ffd973"
            renderOrder={5}
          />
        )}

        {/* Puffless Shot 3 Clean 9-Feather Shed */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-wing-shed-v2"
            frame={frame}
            fps={fps}
            startFrame={57}
            playbackSpeed={1.0}
            orientation="billboard"
            worldHeight={2.05}
            position={[-0.86, 0.30, -0.22]}
            opacity={0.95}
            renderOrder={6}
          />
        )}
      </group>

      {/* === LEFT WING (+X): Midnight-Indigo Celestial Plumes === */}
      <group
        position={[2.5 * MC_PX, 0.08, -0.04]}
        rotation={[-0.03, primary.yawSweepBack, -primary.rollLift]}
        scale={[primary.wingScale * 1.04, primary.wingScale * 1.04, primary.wingScale * 1.04]}
      >
        <WingRootSparV2 side={1} handGlow={glow} />

        {/* Primary Celestial Feather Fan */}
        <PixelFxSprite
          effectId="phainon-wing-void-v2"
          frame={frame + 3}
          fps={fps}
          orientation="world"
          flipX={false}
          worldHeight={2.22}
          position={[0, 0.02, -0.03]}
          rotation={[0.03, 0.10, -0.10]}
          opacity={0.99}
          renderOrder={4}
        />

        {/* Coherent Secondary Celestial Plumage Tier */}
        <group
          rotation={[
            0.06,
            (lag.yawSweepBack - primary.yawSweepBack) * 1.4 + 0.12,
            -(lag.rollLift - primary.rollLift) * 1.4 - 0.14,
          ]}
        >
          <PixelFxSprite
            effectId="phainon-wing-void-v2"
            frame={frame + 9}
            fps={fps}
            orientation="world"
            flipX={false}
            worldHeight={1.90}
            position={[0.06, -0.08, -0.11]}
            rotation={[0.08, 0.14, -0.14]}
            opacity={0.93}
            renderOrder={3}
          />
        </group>

        {/* Subtle Indigo Celestial Rim Sheen */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-wing-void-v2"
            frame={frame + 15}
            fps={fps}
            orientation="world"
            flipX={false}
            worldHeight={2.22}
            position={[0, 0.02, -0.06]}
            rotation={[-0.14, 0.05, -0.06]}
            opacity={0.07 + primary.flare * 0.07}
            additive
            tint="#8da5ff"
            renderOrder={5}
          />
        )}

        {/* Puffless Shot 3 Clean Celestial Feather Shed */}
        {!diagnosticMode && (
          <PixelFxSprite
            effectId="phainon-wing-shed-v2"
            frame={frame}
            fps={fps}
            startFrame={59}
            playbackSpeed={1.0}
            orientation="billboard"
            worldHeight={1.95}
            position={[0.88, 0.32, -0.22]}
            opacity={0.90}
            tint="#c8d6ff"
            renderOrder={6}
          />
        )}
      </group>
    </group>
  );
};

export type PhainonPixelSwordV2Props = {
  readonly frame: number;
  readonly fps?: number;
  readonly swordHoverY: number;
  readonly handGlow: number;
  readonly diagnosticMode?: boolean;
};

type SwordPose = {
  readonly pos: readonly [number, number, number];
  readonly rot: readonly [number, number, number];
};

function getSwordPose(frame: number, swordHoverY: number): SwordPose {
  const shot2 = smoothstep(37, 45, frame);
  const drawUp = smoothstep(52, 57, frame);
  const sweep = smoothstep(57, 63, frame);
  const settle = smoothstep(63, 74, frame);

  // Shot 1 sentinel dock -> Shot 2 clean full-weapon forward showcase (generous tip headroom + broad face toward camera) -> Shot 3 sweep -> settle
  const baseX = lerp(-0.94, -0.90, shot2) + drawUp * 0.06 - sweep * 0.16 + settle * 0.06;
  const baseY = 0.08 + swordHoverY - shot2 * 0.12 + drawUp * 0.24 - sweep * 0.06 + settle * 0.06;
  const baseZ = lerp(0.08, 0.24, shot2) - sweep * 0.06;

  const rotX = lerp(0.10, 0.05, shot2) - sweep * 0.05;
  // In Shot 2, Khaslana torso yaw is +0.56 rad while camera is at -0.56 rad, so rotY = -0.52 turns the broad blade face cleanly toward camera
  const rotY = lerp(0.24, -0.52, shot2) + sweep * 0.62 + settle * 0.06;
  const rotZ =
    lerp(0.52, 0.26, shot2) -
    drawUp * 0.58 +
    sweep * 1.66 -
    settle * 0.98;

  return {
    pos: [baseX, baseY, baseZ],
    rot: [rotX, rotY, rotZ],
  };
}

/**
 * Sculpted 3D obsidian-gold hilt + tapered blade core + laminated PixelFX blade planes.
 * Shared across the main greatsword and trajectory-matched sweep afterimages.
 */
const GreatswordAssembly: React.FC<{
  readonly frame: number;
  readonly fps: number;
  readonly glow: number;
  readonly diagnosticMode: boolean;
  readonly isAfterimage?: boolean;
  readonly afterimageOpacity?: number;
  readonly afterimageTint?: string;
}> = ({
  frame,
  fps,
  glow,
  diagnosticMode,
  isAfterimage = false,
  afterimageOpacity = 0.5,
  afterimageTint = '#ffe28a',
}) => {
  const crossguardY = -0.22;

  return (
    <>
      {!isAfterimage && (
        <>
          {/* Thin beveled crimson-obsidian 3D blade core (no thick black bisecting bar) */}
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.095, 1.24, 0.018]} />
            <meshStandardMaterial color="#2a121b" metalness={0.68} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.16, 0]} castShadow>
            <boxGeometry args={[0.055, 0.22, 0.014]} />
            <meshStandardMaterial color="#381822" metalness={0.72} roughness={0.25} />
          </mesh>

          {/* Sculpted Celestial Crossguard */}
          <mesh position={[0, crossguardY, 0]} castShadow>
            <boxGeometry args={[0.42, 0.075, 0.078]} />
            <meshStandardMaterial
              color="#e3a628"
              emissive="#9c5b0b"
              emissiveIntensity={0.35 + glow * 0.3}
              metalness={0.75}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[-0.21, crossguardY + 0.036, 0]} rotation={[0, 0, 0.42]}>
            <boxGeometry args={[0.10, 0.048, 0.066]} />
            <meshStandardMaterial color="#ffd24d" emissive="#ff9f1a" emissiveIntensity={0.48} metalness={0.7} roughness={0.24} />
          </mesh>
          <mesh position={[0.21, crossguardY + 0.036, 0]} rotation={[0, 0, -0.42]}>
            <boxGeometry args={[0.10, 0.048, 0.066]} />
            <meshStandardMaterial color="#ffd24d" emissive="#ff9f1a" emissiveIntensity={0.48} metalness={0.7} roughness={0.24} />
          </mesh>
          {/* Crossguard Solar Diamond Gem */}
          <mesh position={[0, crossguardY, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.115, 0.115, 0.098]} />
            <meshStandardMaterial
              color="#fff4b8"
              emissive="#ffbe2e"
              emissiveIntensity={diagnosticMode ? 0.25 : 1.15 + glow * 0.45}
              roughness={0.18}
            />
          </mesh>
          {/* Wrapped Grip & Pommel */}
          <mesh position={[0, -0.42, 0]} castShadow>
            <boxGeometry args={[0.056, 0.34, 0.056]} />
            <meshStandardMaterial color="#1f1726" roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.62, 0]} castShadow>
            <boxGeometry args={[0.095, 0.09, 0.095]} />
            <meshStandardMaterial color="#e0a224" metalness={0.75} roughness={0.28} />
          </mesh>
        </>
      )}

      {/* Laminated Front & Back Co-Planar PixelFX Solar Blade Faces */}
      <PixelFxSprite
        effectId="phainon-solar-blade-v2"
        frame={frame}
        fps={fps}
        orientation="world"
        worldHeight={1.90}
        position={[0, crossguardY + 0.01, isAfterimage ? 0 : 0.014]}
        rotation={[0, 0, 0]}
        opacity={isAfterimage ? afterimageOpacity : 0.99}
        additive={isAfterimage}
        tint={isAfterimage ? afterimageTint : '#ffffff'}
        renderOrder={isAfterimage ? 5 : 4}
      />
      {!isAfterimage && (
        <>
          <PixelFxSprite
            effectId="phainon-solar-blade-v2"
            frame={frame + 3}
            fps={fps}
            orientation="world"
            worldHeight={1.90}
            position={[0, crossguardY + 0.01, -0.014]}
            rotation={[0, 0, 0]}
            opacity={0.99}
            renderOrder={4}
          />
          {/* Subtle thin perpendicular edge fin so grazing side angles preserve blade body */}
          <PixelFxSprite
            effectId="phainon-solar-blade-v2"
            frame={frame + 6}
            fps={fps}
            orientation="world"
            worldHeight={1.90}
            position={[0, crossguardY + 0.01, 0]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[0.34, 1, 1]}
            opacity={0.55}
            renderOrder={4}
          />
        </>
      )}

      {!isAfterimage && !diagnosticMode && glow > 0.15 && (
        <mesh position={[0, crossguardY + 0.05, 0.02]}>
          <octahedronGeometry args={[0.085, 0]} />
          <meshBasicMaterial
            color="#ffd966"
            transparent
            opacity={0.18 + glow * 0.12}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  );
};

/**
 * Final Polished Hybrid Greatsword (V2):
 * - Eliminates the detached vertical cylindrical-billboard ghost blade
 * - Strong laminated silhouette separating cleanly forward/outward from the golden wing
 * - Trajectory-locked blade afterimages + un-rotated sweep crescent across Shot 3 flourish
 */
export const PhainonPixelSwordV2: React.FC<PhainonPixelSwordV2Props> = ({
  frame,
  fps = 30,
  swordHoverY,
  handGlow,
  diagnosticMode = false,
}) => {
  const glow = diagnosticMode ? 0 : handGlow;
  const currPose = getSwordPose(frame, swordHoverY);
  const showSweepTrails = !diagnosticMode && frame >= 58 && frame <= 66;
  const lag1Pose = showSweepTrails ? getSwordPose(frame - 1, swordHoverY) : null;
  const lag2Pose = showSweepTrails ? getSwordPose(frame - 2, swordHoverY) : null;

  return (
    <group name="khaslana-pixel-greatsword-v2">
      {/* Main Greatsword */}
      <group
        position={[currPose.pos[0], currPose.pos[1], currPose.pos[2]]}
        rotation={[currPose.rot[0], currPose.rot[1], currPose.rot[2]]}
      >
        <GreatswordAssembly
          frame={frame}
          fps={fps}
          glow={glow}
          diagnosticMode={diagnosticMode}
        />
      </group>

      {/* Trajectory-Locked Pixel Blade Afterimages during the f=58..66 fast swing */}
      {lag1Pose && (
        <group
          position={[lag1Pose.pos[0], lag1Pose.pos[1], lag1Pose.pos[2]]}
          rotation={[lag1Pose.rot[0], lag1Pose.rot[1], lag1Pose.rot[2]]}
        >
          <GreatswordAssembly
            frame={frame - 1}
            fps={fps}
            glow={glow}
            diagnosticMode={diagnosticMode}
            isAfterimage
            afterimageOpacity={0.50}
            afterimageTint="#ffe28a"
          />
        </group>
      )}
      {lag2Pose && (
        <group
          position={[lag2Pose.pos[0], lag2Pose.pos[1], lag2Pose.pos[2]]}
          rotation={[lag2Pose.rot[0], lag2Pose.rot[1], lag2Pose.rot[2]]}
        >
          <GreatswordAssembly
            frame={frame - 2}
            fps={fps}
            glow={glow}
            diagnosticMode={diagnosticMode}
            isAfterimage
            afterimageOpacity={0.25}
            afterimageTint="#ff9e38"
          />
        </group>
      )}

      {/* Un-rotated sweep crescent aligned with the blade's actual -0.34 -> +1.34 rad arc */}
      {!diagnosticMode && (
        <group position={[-0.96, 0.20, 0.18]}>
          <PixelFxSprite
            effectId="phainon-sword-slash"
            frame={frame}
            fps={fps}
            startFrame={58}
            playbackSpeed={0.95}
            orientation="world"
            flipX
            worldHeight={2.30}
            position={[0.10, -0.04, 0.02]}
            rotation={[0.06, 0.14, 0.20]}
            opacity={0.96}
            renderOrder={6}
          />
          <PixelFxSprite
            effectId="phainon-sword-burst"
            frame={frame}
            fps={fps}
            startFrame={59}
            playbackSpeed={1.0}
            orientation="billboard"
            worldHeight={1.25}
            position={[0, -0.52, 0.04]}
            opacity={0.85}
            renderOrder={6}
          />
        </group>
      )}
    </group>
  );
};
