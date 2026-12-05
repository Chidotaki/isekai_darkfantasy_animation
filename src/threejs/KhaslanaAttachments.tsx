import {useMemo} from 'react';
import {AdditiveBlending, DoubleSide} from 'three';
import {CHARACTER_V1_LOCK, MC_PX, type MinecraftCharacterPose} from './characterV1';
import {PhainonPixelSword, PhainonPixelWings} from './vfx/PhainonPixelGear';
import {PhainonPixelSwordV2, PhainonPixelWingsV2} from './vfx/PhainonPixelGearV2';

export type KhaslanaGearStyle = 'legacy-voxel' | 'pixel-hybrid' | 'pixel-hybrid-v2';

export type KhaslanaAttachmentsProps = {
  readonly pose: MinecraftCharacterPose;
  /** Current absolute frame for animated PixelFX attachments (required for 'pixel-hybrid'). */
  readonly frame?: number;
  /** Composition FPS (default 30). */
  readonly fps?: number;
  /** Render legacy rigid voxel wings/sword or upgraded PixelFX hybrid wings/sword. */
  readonly styleVariant?: KhaslanaGearStyle;
  /** 0..1 wing flare amount (Shot 1 = 0.68, Shot 3 sun-herald = 1.0, calm hover = 0.52). */
  readonly wingSpread?: number;
  /** 0..1 golden crack / palm glow intensity. */
  readonly handGlow?: number;
  /** 0..1 sun-halo radiance multiplier. */
  readonly haloIntensity?: number;
  /** Vertical float offset (meters) for the docked greatsword. */
  readonly swordHoverY?: number;
  /** Subtle deterministic spin angle (radians) for the sun-halo ring. */
  readonly haloSpin?: number;
  /** Keep silhouette clean without additive bloom glow in diagnostic motion-only mode. */
  readonly diagnosticMode?: boolean;
};

const RIGHT_FEATHER_SPECS = [
  {len: 1.08, width: 0.17, thick: 0.042, pitch: -0.10, yaw: 0.22, roll: 0.48, y: 0.06},
  {len: 1.32, width: 0.19, thick: 0.045, pitch: -0.16, yaw: 0.26, roll: 0.82, y: 0.0},
  {len: 1.46, width: 0.20, thick: 0.046, pitch: -0.22, yaw: 0.28, roll: 1.18, y: -0.08},
  {len: 1.24, width: 0.17, thick: 0.040, pitch: -0.26, yaw: 0.24, roll: 1.56, y: -0.18},
  {len: 0.96, width: 0.15, thick: 0.036, pitch: -0.28, yaw: 0.20, roll: 1.94, y: -0.28},
] as const;

const LEFT_FEATHER_SPECS = [
  {len: 1.48, width: 0.20, thick: 0.046, pitch: -0.14, yaw: -0.22, roll: -0.24, y: 0.16},
  {len: 1.62, width: 0.21, thick: 0.048, pitch: -0.18, yaw: -0.26, roll: -0.54, y: 0.08},
  {len: 1.42, width: 0.19, thick: 0.044, pitch: -0.22, yaw: -0.28, roll: -0.88, y: -0.02},
  {len: 1.18, width: 0.17, thick: 0.040, pitch: -0.25, yaw: -0.24, roll: -1.24, y: -0.14},
  {len: 0.92, width: 0.15, thick: 0.036, pitch: -0.28, yaw: -0.18, roll: -1.62, y: -0.24},
] as const;

/**
 * Isolated non-canonical Minecraft-voxel accessories for Khaslana (`khaslana-test`):
 *   - 8-spiked golden sun-halo behind head
 *   - Asymmetrical wings (-X golden wing sweeping outward, +X dark-indigo wing towering up)
 *   - Floating obsidian-and-gold dark-fantasy greatsword behind right flank
 *   - Left/right palm casting glow discs when channeling Stardeath Verdict
 *
 * Strictly follows `MinecraftCharacterPose` pelvis + torso + head FK so nothing clips or slides.
 */
export const KhaslanaAttachments: React.FC<KhaslanaAttachmentsProps> = ({
  pose,
  frame = 0,
  fps = 30,
  styleVariant = 'legacy-voxel',
  wingSpread = 0.65,
  handGlow = 0.5,
  haloIntensity = 0.85,
  swordHoverY = 0,
  haloSpin = 0,
  diagnosticMode = false,
}) => {
  const heightScale = CHARACTER_V1_LOCK.characters['khaslana-test'].scale;
  const sit = Math.max(0, Math.min(1, pose.sitBlend));
  const pelvisY = (12.0 + sit * (6.2 - 12.0)) * MC_PX + pose.pelvisOffsetY;
  const pelvisX = pose.pelvisOffsetX ?? 0;
  const pelvisYaw = pose.pelvisYaw ?? 0;

  const haloAngles = useMemo(() => Array.from({length: 8}, (_, i) => (i * Math.PI) / 4), []);

  const glowAlpha = diagnosticMode ? 0 : Math.max(0, Math.min(1, handGlow));
  const spreadMult = 0.72 + wingSpread * 0.48;
  const usePixelHybrid = styleVariant === 'pixel-hybrid' && !diagnosticMode;
  const usePixelHybridV2 = styleVariant === 'pixel-hybrid-v2' && !diagnosticMode;

  return (
    <group
      name="khaslana-attachments-root"
      position={[pose.root[0], pose.root[1], pose.root[2]]}
      rotation={[0, pose.yaw, 0]}
      scale={[heightScale, heightScale, heightScale]}
    >
      {/* Matches MinecraftSkinCharacter upper-body pivot cleanly */}
      <group
        position={[pelvisX, pelvisY, 0]}
        rotation={[pose.torso[0], pose.torso[1] + pelvisYaw * 0.35, pose.torso[2]]}
      >
        {/* === 1. ASYMMETRICAL WINGS (Upper Back Socket) === */}
        {usePixelHybridV2 ? (
          <PhainonPixelWingsV2
            frame={frame}
            fps={fps}
            wingSpread={wingSpread}
            handGlow={handGlow}
            diagnosticMode={diagnosticMode}
          />
        ) : usePixelHybrid ? (
          <PhainonPixelWings
            frame={frame}
            fps={fps}
            wingSpread={wingSpread}
            handGlow={handGlow}
            diagnosticMode={diagnosticMode}
          />
        ) : (
        <group position={[0, 9.4 * MC_PX, -3.5 * MC_PX]}>
          {/* Right Wing (-X): Metallic Gold Feather Blades sweeping outward/downward */}
          <group position={[-2.6 * MC_PX, 0.02, 0]} rotation={[0.08, -0.18 * spreadMult, -0.16 * (1 - wingSpread)]}>
            {RIGHT_FEATHER_SPECS.map((f, idx) => (
              <group
                key={`wing-r-${idx}`}
                position={[0, f.y, -idx * 0.015]}
                rotation={[f.pitch, f.yaw, f.roll * spreadMult]}
              >
                <mesh position={[0, f.len * 0.5, 0]} castShadow>
                  <boxGeometry args={[f.width, f.len, f.thick]} />
                  <meshStandardMaterial
                    color={idx % 2 === 0 ? '#e3a628' : '#c9881b'}
                    emissive="#8a520a"
                    emissiveIntensity={diagnosticMode ? 0.15 : 0.35 + handGlow * 0.3}
                    metalness={0.55}
                    roughness={0.32}
                  />
                </mesh>
                {/* Crisp molten-gold spine accent along each feather */}
                <mesh position={[f.width * 0.22, f.len * 0.48, f.thick * 0.55]}>
                  <boxGeometry args={[f.width * 0.28, f.len * 0.86, 0.012]} />
                  <meshStandardMaterial
                    color="#ffe27a"
                    emissive="#ffbe33"
                    emissiveIntensity={diagnosticMode ? 0.2 : 0.7 + handGlow * 0.45}
                    roughness={0.25}
                  />
                </mesh>
              </group>
            ))}
          </group>

          {/* Left Wing (+X): Dark Midnight-Indigo Blades towering upward with gold vein trim */}
          <group position={[2.4 * MC_PX, 0.06, 0]} rotation={[0, 0.14 * spreadMult, 0.12 * (1 - wingSpread)]}>
            {LEFT_FEATHER_SPECS.map((f, idx) => (
              <group
                key={`wing-l-${idx}`}
                position={[0, f.y, -idx * 0.015]}
                rotation={[f.pitch, f.yaw, f.roll * spreadMult]}
              >
                <mesh position={[0, f.len * 0.5, 0]} castShadow>
                  <boxGeometry args={[f.width, f.len, f.thick]} />
                  <meshStandardMaterial
                    color={idx % 2 === 0 ? '#18162b' : '#242140'}
                    emissive="#2d1942"
                    emissiveIntensity={diagnosticMode ? 0.08 : 0.22}
                    metalness={0.35}
                    roughness={0.48}
                  />
                </mesh>
                <mesh position={[-f.width * 0.24, f.len * 0.45, f.thick * 0.55]}>
                  <boxGeometry args={[f.width * 0.16, f.len * 0.78, 0.012]} />
                  <meshStandardMaterial
                    color="#f2b83a"
                    emissive="#ff9c1a"
                    emissiveIntensity={diagnosticMode ? 0.18 : 0.55 + handGlow * 0.5}
                    roughness={0.3}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </group>
        )}

        {/* === 2. LARGE DARK-FANTASY GREATSWORD (Floating beside right flank) === */}
        {usePixelHybridV2 ? (
          <PhainonPixelSwordV2
            frame={frame}
            fps={fps}
            swordHoverY={swordHoverY}
            handGlow={handGlow}
            diagnosticMode={diagnosticMode}
          />
        ) : usePixelHybrid ? (
          <PhainonPixelSword
            frame={frame}
            fps={fps}
            swordHoverY={swordHoverY}
            handGlow={handGlow}
            diagnosticMode={diagnosticMode}
          />
        ) : (
        <group
          name="khaslana-greatsword"
          position={[-0.78, 0.06 + swordHoverY, -0.22]}
          rotation={[0.20, 0.34, 0.74]}
        >
          {/* Blade core — obsidian dark metal */}
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[0.16, 1.18, 0.044]} />
            <meshStandardMaterial color="#1a1826" metalness={0.65} roughness={0.32} />
          </mesh>
          {/* Stepped voxel broadsword bevel */}
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.21, 0.96, 0.024]} />
            <meshStandardMaterial color="#2a273d" metalness={0.55} roughness={0.38} />
          </mesh>
          {/* Voxel blade tip */}
          <mesh position={[0, 1.04, 0]} castShadow>
            <boxGeometry args={[0.10, 0.16, 0.036]} />
            <meshStandardMaterial color="#201d30" metalness={0.65} roughness={0.3} />
          </mesh>
          {/* Molten-gold solar fuller rune running down blade center */}
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[0.048, 1.02, 0.056]} />
            <meshStandardMaterial
              color="#ffe47a"
              emissive="#ffaa1c"
              emissiveIntensity={diagnosticMode ? 0.3 : 1.1 + handGlow * 0.6}
              roughness={0.2}
            />
          </mesh>
          {/* Sun-crossguard */}
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.42, 0.09, 0.09]} />
            <meshStandardMaterial color="#e0a224" emissive="#8c5408" emissiveIntensity={0.35} metalness={0.7} roughness={0.28} />
          </mesh>
          {/* Crossguard diamond gem */}
          <mesh position={[0, -0.22, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.12, 0.12, 0.11]} />
            <meshStandardMaterial
              color="#fff099"
              emissive="#ffc436"
              emissiveIntensity={diagnosticMode ? 0.25 : 1.2}
              roughness={0.18}
            />
          </mesh>
          {/* Grip & pommel */}
          <mesh position={[0, -0.44, 0]} castShadow>
            <boxGeometry args={[0.065, 0.36, 0.065]} />
            <meshStandardMaterial color="#231c29" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.65, 0]} castShadow>
            <boxGeometry args={[0.11, 0.10, 0.11]} />
            <meshStandardMaterial color="#e0a224" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
        )}

        {/* === 3. HEAD-TRACKED 8-SPIKED GOLDEN SUN-HALO === */}
        <group
          position={[0, 12 * MC_PX - 0.004, 0]}
          rotation={[pose.head[0], pose.head[1], pose.head[2]]}
        >
          <group position={[0, 8.2 * MC_PX, -0.28]} rotation={[0, 0, haloSpin]}>
            {haloAngles.map((ang, i) => {
              const rRing = 0.35;
              const rSpike = 0.50;
              return (
                <group key={`halo-seg-${i}`} rotation={[0, 0, ang]}>
                  {/* Voxel ring block */}
                  <mesh position={[0, rRing, 0]}>
                    <boxGeometry args={[0.19, 0.06, 0.038]} />
                    <meshStandardMaterial
                      color="#ffd44d"
                      emissive="#ffae1a"
                      emissiveIntensity={diagnosticMode ? 0.3 : 1.15 * haloIntensity}
                      metalness={0.45}
                      roughness={0.25}
                    />
                  </mesh>
                  {/* Sun spike point */}
                  <mesh position={[0, rSpike, 0]}>
                    <boxGeometry args={[0.048, 0.14, 0.032]} />
                    <meshStandardMaterial
                      color="#fff1a8"
                      emissive="#ffd040"
                      emissiveIntensity={diagnosticMode ? 0.3 : 1.4 * haloIntensity}
                      roughness={0.2}
                    />
                  </mesh>
                </group>
              );
            })}

            {!diagnosticMode && (
              <mesh position={[0, 0, -0.02]}>
                <ringGeometry args={[0.19, 0.46, 24]} />
                <meshBasicMaterial
                  color="#ffbe3b"
                  transparent
                  opacity={0.22 * haloIntensity}
                  blending={AdditiveBlending}
                  side={DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        </group>

        {/* === 4. PALM CASTING GLOW DISCS (Left Hand & Right Gauntlet Channels) === */}
        {glowAlpha > 0.04 && (
          <>
            <group position={[6 * MC_PX, 10 * MC_PX, 0]} rotation={[pose.armL[0], pose.armL[1], pose.armL[2]]}>
              <mesh position={[0, -9.8 * MC_PX, 0.02]}>
                <octahedronGeometry args={[0.12 + glowAlpha * 0.06, 0]} />
                <meshBasicMaterial
                  color="#ffd966"
                  transparent
                  opacity={0.36 * glowAlpha}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
            <group position={[-6 * MC_PX, 10 * MC_PX, 0]} rotation={[pose.armR[0], pose.armR[1], pose.armR[2]]}>
              <mesh position={[0, -9.8 * MC_PX, 0.02]}>
                <octahedronGeometry args={[0.10 + glowAlpha * 0.05, 0]} />
                <meshBasicMaterial
                  color="#ffb833"
                  transparent
                  opacity={0.30 * glowAlpha}
                  blending={AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          </>
        )}
      </group>
    </group>
  );
};
