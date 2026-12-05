import {useEffect, useMemo, type ReactNode} from 'react';
import {
  BoxGeometry,
  DataTexture,
  DoubleSide,
  MeshStandardMaterial,
  NearestFilter,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';
import {
  CHARACTER_V1_LOCK,
  MC_PX,
  MC_SEAT_TOP_Y,
  seatedPoseV1,
  standingPoseV1,
  type CharacterV1Id,
  type CharacterV1Stance,
  type MinecraftCharacterPose,
} from './characterV1';
import {
  getCachedFaceTexture,
  isNeutralFaceState,
  type ResolvedFaceState,
} from './animation/facialExpressions';
import {VOXEL_SKIN_RGBA_B64} from './voxelSkinData';

export {MC_PX, MC_SEAT_TOP_Y};
export type RedesignCharacterId = CharacterV1Id;
export type CharacterStance = CharacterV1Stance;

type Rect = readonly [number, number, number, number];

/** Maps a standard 64x64 Minecraft skin box UV block onto a Three.js BoxGeometry. */
function makeMinecraftBoxGeometry(
  wPx: number,
  hPx: number,
  dPx: number,
  ox: number,
  oy: number,
  inflatePx = 0,
): BoxGeometry {
  const geom = new BoxGeometry(
    (wPx + inflatePx * 2) * MC_PX,
    (hPx + inflatePx * 2) * MC_PX,
    (dPx + inflatePx * 2) * MC_PX,
  );

  // BoxGeometry face order: +X (char left), -X (char right), +Y (top), -Y (bottom), +Z (front), -Z (back)
  const faces: readonly Rect[] = [
    [ox + dPx + wPx, oy + dPx, dPx, hPx],       // +X: left
    [ox, oy + dPx, dPx, hPx],                   // -X: right
    [ox + dPx, oy, wPx, dPx],                   // +Y: top
    [ox + dPx + wPx, oy, wPx, dPx],             // -Y: bottom
    [ox + dPx, oy + dPx, wPx, hPx],             // +Z: front
    [ox + dPx + wPx + dPx, oy + dPx, wPx, hPx], // -Z: back
  ];

  const uv = geom.attributes.uv;
  faces.forEach(([x, y, w, h], faceIdx) => {
    const u0 = x / 64;
    const u1 = (x + w) / 64;
    const vTop = 1 - y / 64;
    const vBot = 1 - (y + h) / 64;
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, vTop);
    uv.setXY(base + 1, u1, vTop);
    uv.setXY(base + 2, u0, vBot);
    uv.setXY(base + 3, u1, vBot);
  });
  uv.needsUpdate = true;
  return geom;
}

/**
 * Slices a vertical segment [yStartPx..yEndPx] (within the 12px leg height) from a leg's
 * 64x64 UV block so two-segment legs share the exact skin texture with zero seams.
 */
function makeLegSegmentGeometry(
  wPx: number,
  lenPx: number,
  dPx: number,
  ox: number,
  oy: number,
  yStartPx: number,
  yEndPx: number,
  bottomIsShoe = false,
): BoxGeometry {
  const geom = new BoxGeometry(wPx * MC_PX, lenPx * MC_PX, dPx * MC_PX);
  const segH = yEndPx - yStartPx;
  const sideY = oy + dPx + yStartPx;
  const bottomFace: Rect = bottomIsShoe
    ? [ox + dPx + wPx, oy, wPx, dPx] // shoe sole
    : [ox + dPx, oy, wPx, dPx];      // trouser fabric (clean concealed knee cap)

  const faces: readonly Rect[] = [
    [ox + dPx + wPx, sideY, dPx, segH],       // +X: left
    [ox, sideY, dPx, segH],                   // -X: right
    [ox + dPx, oy, wPx, dPx],                 // +Y: top (trouser fabric)
    bottomFace,                               // -Y: bottom
    [ox + dPx, sideY, wPx, segH],             // +Z: front
    [ox + dPx + wPx + dPx, sideY, wPx, segH], // -Z: back
  ];

  const uv = geom.attributes.uv;
  faces.forEach(([x, y, w, h], faceIdx) => {
    const u0 = x / 64;
    const u1 = (x + w) / 64;
    const vTop = 1 - y / 64;
    const vBot = 1 - (y + h) / 64;
    const base = faceIdx * 4;
    uv.setXY(base + 0, u0, vTop);
    uv.setXY(base + 1, u1, vTop);
    uv.setXY(base + 2, u0, vBot);
    uv.setXY(base + 3, u1, vBot);
  });
  uv.needsUpdate = true;
  return geom;
}

function decodeSkinTexture(character: CharacterV1Id): DataTexture {
  const b64 = VOXEL_SKIN_RGBA_B64[character];
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const tex = new DataTexture(bytes, 64, 64, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * APPROVED Character Design V1 Three.js Component.
 * - Uses locked 64x64 skins (asakura-yuu.png / tachibana-kairyu.png)
 * - No exposed neck peg (head sits flush on torso top)
 * - Seamless continuous leg articulation across standing, walking, turning,
 *   sitting down, seated idle, and standing up with zero snap or knee gaps.
 */
export const MinecraftSkinCharacter = ({
  character,
  position,
  rotationY,
  stance = 'standing',
  headYaw,
  headPitch,
  scale = 1,
  pose,
  heldProp,
  rightHandSlot,
  leftHandSlot,
  faceState,
}: {
  character: CharacterV1Id;
  position?: [number, number, number];
  rotationY?: number;
  stance?: CharacterV1Stance;
  headYaw?: number;
  headPitch?: number;
  scale?: number;
  /** Optional articulated V1 pose for locomotion / sitting / standing animation. */
  pose?: Partial<MinecraftCharacterPose>;
  /** Optional handheld prop parented cleanly to right hand. */
  heldProp?: 'phone';
  /** Optional custom weapon/prop rendered in the right wrist grip space. */
  rightHandSlot?: ReactNode;
  /** Optional custom weapon/prop rendered in the left wrist grip space. */
  leftHandSlot?: ReactNode;
  /** Optional deterministic facial expression state (swaps only headBase material map). */
  faceState?: ResolvedFaceState;
}) => {
  const texture = useMemo(() => decodeSkinTexture(character), [character]);
  useEffect(() => () => texture.dispose(), [texture]);

  // Synchronous shared cached texture for headBase when an expression is active (zero per-frame alloc)
  const headFaceTexture = isNeutralFaceState(faceState)
    ? texture
    : getCachedFaceTexture(character, faceState);

  const geos = useMemo(
    () => ({
      headBase: makeMinecraftBoxGeometry(8, 8, 8, 0, 0, 0),
      headOverlay: makeMinecraftBoxGeometry(8, 8, 8, 32, 0, 0.45),
      torsoBase: makeMinecraftBoxGeometry(8, 12, 4, 16, 16, 0),
      torsoOverlay: makeMinecraftBoxGeometry(8, 12, 4, 16, 32, 0.28),
      armRBase: makeMinecraftBoxGeometry(4, 12, 4, 40, 16, 0),
      armROverlay: makeMinecraftBoxGeometry(4, 12, 4, 40, 32, 0.28),
      armLBase: makeMinecraftBoxGeometry(4, 12, 4, 32, 48, 0),
      armLOverlay: makeMinecraftBoxGeometry(4, 12, 4, 48, 48, 0.28),
      // Standing/walking articulated two-segment legs (concealed knee overlap)
      standThighR: makeLegSegmentGeometry(3.96, 6.8, 3.96, 0, 16, 0, 6.8, false),
      standThighL: makeLegSegmentGeometry(3.96, 6.8, 3.96, 16, 48, 0, 6.8, false),
      standShinR: makeLegSegmentGeometry(4.0, 7.6, 4.0, 0, 16, 4.4, 12, true),
      standShinL: makeLegSegmentGeometry(4.0, 7.6, 4.0, 16, 48, 4.4, 12, true),
      // Seated & sit/stand transition legs (continuous 0..1 without snap)
      seatThighR: makeLegSegmentGeometry(3.76, 8.0, 3.76, 0, 16, 0, 6, false),
      seatThighL: makeLegSegmentGeometry(3.76, 8.0, 3.76, 16, 48, 0, 6, false),
      seatShinR: makeLegSegmentGeometry(3.8, 8.0, 3.8, 0, 16, 5, 12, true),
      seatShinL: makeLegSegmentGeometry(3.8, 8.0, 3.8, 16, 48, 5, 12, true),
    }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(geos).forEach((g) => g.dispose());
    },
    [geos],
  );

  const materials = useMemo(() => {
    const base = new MeshStandardMaterial({
      map: texture,
      roughness: 0.92,
      metalness: 0.0,
    });
    const headBaseMat = new MeshStandardMaterial({
      map: texture,
      roughness: 0.92,
      metalness: 0.0,
    });
    const overlay = new MeshStandardMaterial({
      map: texture,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      alphaTest: 0.5,
      side: DoubleSide,
    });
    return {base, headBaseMat, overlay};
  }, [texture]);

  // Synchronously bind the cached expression texture to headBaseMat only (body/limbs stay on shared base)
  if (materials.headBaseMat.map !== headFaceTexture) {
    materials.headBaseMat.map = headFaceTexture;
    materials.headBaseMat.needsUpdate = true;
  }

  useEffect(
    () => () => {
      materials.base.dispose();
      materials.headBaseMat.dispose();
      materials.overlay.dispose();
    },
    [materials],
  );

  const basePose =
    stance === 'seated' ? seatedPoseV1(character) : standingPoseV1(character);
  const p: MinecraftCharacterPose = {
    ...basePose,
    ...pose,
    root: pose?.root ?? position ?? basePose.root,
    yaw: pose?.yaw ?? rotationY ?? basePose.yaw,
    head: pose?.head ?? [
      headPitch ?? basePose.head[0],
      headYaw ?? basePose.head[1],
      basePose.head[2],
    ],
  };

  const sit = Math.max(0, Math.min(1, p.sitBlend));
  const isKairyu = character === 'tachibana-kairyu';
  const heightScale = CHARACTER_V1_LOCK.characters[character].scale * scale;

  const pelvisY = lerp(12.0 * MC_PX, 6.2 * MC_PX, sit) + p.pelvisOffsetY;
  const pelvisX = p.pelvisOffsetX ?? 0;
  const pelvisYaw = p.pelvisYaw ?? 0;

  // Continuous sit/stand leg kinematics (used whenever sit > 0.001):
  // Feet stay grounded on y = 0 while hips move backward/downward onto the seat cushion.
  const seatLegOffsetX = lerp(2.0 * MC_PX, isKairyu ? 2.3 * MC_PX : 2.1 * MC_PX, sit);
  const seatLegSplay = lerp(0, isKairyu ? 0.09 : 0.02, sit);
  const thighY = lerp(8.6 * MC_PX, 7.7 * MC_PX, sit) + p.pelvisOffsetY * 0.5;
  const thighZ = lerp(0.0, 2.08 * MC_PX, sit);
  const thighRotX = lerp(0, -Math.PI / 2, sit);
  const thighScaleY = lerp(6.8 / 8.0, 1.0, sit);
  const shinY = 4.0 * MC_PX; // bottom ALWAYS anchored flush at y = 0.000m during sit/stand!
  const shinZ = lerp(0.0, 4.22 * MC_PX, sit);
  const shinTiltX = Math.sin(sit * Math.PI) * -0.18; // natural forward shin angle during squat/rise

  return (
    <group
      name={`minecraft-skin-${character}`}
      position={[p.root[0], p.root[1], p.root[2]]}
      rotation={[0, p.yaw, 0]}
      scale={[heightScale, heightScale, heightScale]}
    >
      {sit > 0.001 ? (
        /* Seamless Seated & Sit/Stand Transition Legs (feet planted on y = 0 throughout) */
        <>
          <group position={[-seatLegOffsetX, 0, 0]} rotation={[0, -seatLegSplay, 0]}>
            <mesh
              geometry={geos.seatThighR}
              material={materials.base}
              position={[0, thighY, thighZ]}
              rotation={[thighRotX, 0, 0]}
              scale={[1, thighScaleY, 1]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={geos.seatShinR}
              material={materials.base}
              position={[0, shinY, shinZ]}
              rotation={[shinTiltX, 0, 0]}
              castShadow
              receiveShadow
            />
          </group>
          <group position={[seatLegOffsetX, 0, 0]} rotation={[0, seatLegSplay, 0]}>
            <mesh
              geometry={geos.seatThighL}
              material={materials.base}
              position={[0, thighY, thighZ]}
              rotation={[thighRotX, 0, 0]}
              scale={[1, thighScaleY, 1]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={geos.seatShinL}
              material={materials.base}
              position={[0, shinY, shinZ]}
              rotation={[shinTiltX, 0, 0]}
              castShadow
              receiveShadow
            />
          </group>
        </>
      ) : (
        /* Standing, Walking, Stopping & Turning Articulated Two-Segment Legs
         * Kept at local X = 0, yaw = 0 so upper-body weight shift never slides planted feet! */
        <group position={[0, pelvisY, 0]}>
          {/* Right Leg (-X) */}
          <group position={[-2.0 * MC_PX, 0, 0]} rotation={[p.thighR[0], p.thighR[1], p.thighR[2]]}>
            <mesh
              geometry={geos.standThighR}
              material={materials.base}
              position={[0, -3.4 * MC_PX, 0]}
              castShadow
              receiveShadow
            />
            <group position={[0, -6.0 * MC_PX, 0]} rotation={[p.kneeR, 0, 0]}>
              <mesh
                geometry={geos.standShinR}
                material={materials.base}
                position={[0, -2.2 * MC_PX, 0]}
                castShadow
                receiveShadow
              />
            </group>
          </group>

          {/* Left Leg (+X) */}
          <group position={[2.0 * MC_PX, 0, 0]} rotation={[p.thighL[0], p.thighL[1], p.thighL[2]]}>
            <mesh
              geometry={geos.standThighL}
              material={materials.base}
              position={[0, -3.4 * MC_PX, 0]}
              castShadow
              receiveShadow
            />
            <group position={[0, -6.0 * MC_PX, 0]} rotation={[p.kneeL, 0, 0]}>
              <mesh
                geometry={geos.standShinL}
                material={materials.base}
                position={[0, -2.2 * MC_PX, 0]}
                castShadow
                receiveShadow
              />
            </group>
          </group>
        </group>
      )}

      {/* Upper Body (Torso + Arms + Head flush on collar — ZERO exposed neck peg) */}
      <group position={[pelvisX, pelvisY, 0]} rotation={[p.torso[0], p.torso[1] + pelvisYaw * 0.35, p.torso[2]]}>
        <group position={[0, 6 * MC_PX, 0]}>
          <mesh geometry={geos.torsoBase} material={materials.base} castShadow receiveShadow />
          <mesh geometry={geos.torsoOverlay} material={materials.overlay} />
        </group>

        <group position={[-6 * MC_PX, 10 * MC_PX, 0]} rotation={[p.armR[0], p.armR[1], p.armR[2]]}>
          <mesh
            geometry={geos.armRBase}
            material={materials.base}
            position={[0, -4 * MC_PX, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geos.armROverlay}
            material={materials.overlay}
            position={[0, -4 * MC_PX, 0]}
          />
          {heldProp === 'phone' && (
            <group position={[0.4 * MC_PX, -9.2 * MC_PX, 2.0 * MC_PX]} rotation={[-0.78, 0.2, 0.08]}>
              <mesh castShadow>
                <boxGeometry args={[1.65 * MC_PX, 2.75 * MC_PX, 0.28 * MC_PX]} />
                <meshStandardMaterial color="#181c24" roughness={0.45} metalness={0.3} />
              </mesh>
              <mesh position={[0, 0, -0.15 * MC_PX]}>
                <planeGeometry args={[1.38 * MC_PX, 2.38 * MC_PX]} />
                <meshStandardMaterial
                  color="#c9dcf0"
                  emissive="#8fb6de"
                  emissiveIntensity={0.45}
                  roughness={0.25}
                />
              </mesh>
            </group>
          )}
          {rightHandSlot && (
            <group position={[0, -9.2 * MC_PX, 0]}>{rightHandSlot}</group>
          )}
        </group>

        <group position={[6 * MC_PX, 10 * MC_PX, 0]} rotation={[p.armL[0], p.armL[1], p.armL[2]]}>
          <mesh
            geometry={geos.armLBase}
            material={materials.base}
            position={[0, -4 * MC_PX, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geos.armLOverlay}
            material={materials.overlay}
            position={[0, -4 * MC_PX, 0]}
          />
          {leftHandSlot && (
            <group position={[0, -9.2 * MC_PX, 0]}>{leftHandSlot}</group>
          )}
        </group>

        <group position={[0, 12 * MC_PX - 0.004, 0]} rotation={[p.head[0], p.head[1], p.head[2]]}>
          <mesh
            geometry={geos.headBase}
            material={materials.headBaseMat}
            position={[0, 4 * MC_PX, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geos.headOverlay}
            material={materials.overlay}
            position={[0, 4 * MC_PX, 0]}
          />
        </group>
      </group>
    </group>
  );
};
