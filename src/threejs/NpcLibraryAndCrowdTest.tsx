import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {BusInterior} from './BusInterior';
import {BusLighting} from './BusLighting';
import {CleanCharacterMaterials} from './CleanVoxelCharacter';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {VoxelResources} from './voxel';
import {
  CHARACTER_V1_LOCK,
  CHARACTER_V1_METRICS,
  NPC_STUDENT_IDS,
  type NpcStudentId,
  type Vec3,
} from './characterV1';
import {
  NEUTRAL_FACE_STATE,
  evaluateFaceState,
  type FacialCue,
} from './animation/facialExpressions';
import {beat} from './animation/pose';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const StudioCameraRig = ({
  pos,
  target,
  fov = 34,
}: {
  pos: Vec3;
  target: Vec3;
  fov?: number;
}) => {
  const {camera} = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(target[0], target[1], target[2]);
  if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

/** Clean studio seat whose cushion top sits exactly at CHARACTER_V1_METRICS.seatCushionTopY (0.3016m). */
const StudioSeat = ({position, yaw = 0}: {position: Vec3; yaw?: number}) => {
  const seatTopY = CHARACTER_V1_METRICS.seatCushionTopY;
  const cushionH = 0.06;
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, yaw, 0]}>
      {/* Cushion */}
      <mesh position={[0, seatTopY - cushionH / 2, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[0.46, cushionH, 0.44]} />
        <meshStandardMaterial color="#3c4c5c" roughness={0.88} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, seatTopY + 0.28, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.56, 0.07]} />
        <meshStandardMaterial color="#354352" roughness={0.88} />
      </mesh>
      {/* Pedestal */}
      <mesh position={[0, (seatTopY - cushionH) / 2, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.08, seatTopY - cushionH, 0.08]} />
        <meshStandardMaterial color="#252c35" roughness={0.65} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.015, -0.02]} receiveShadow>
        <boxGeometry args={[0.30, 0.03, 0.24]} />
        <meshStandardMaterial color="#252c35" roughness={0.65} metalness={0.3} />
      </mesh>
    </group>
  );
};

const NpcCardScene = ({npcId, index}: {npcId: NpcStudentId; index: number}) => {
  const seatedPos: [number, number, number] = [0.92, 0, 0.02];
  const threeQuarterFace =
    index % 2 === 0
      ? ({preset: 'subtle_smile', gaze: 'center', blink: 'open', mouth: 'closed'} as const)
      : ({preset: 'attentive', gaze: 'left', blink: 'open', mouth: 'closed'} as const);

  return (
    <>
      <color attach="background" args={['#222832']} />
      <ambientLight intensity={0.78} />
      <hemisphereLight args={['#e5edf8', '#2a303a', 0.48]} />
      <directionalLight position={[2.4, 3.8, 3.6]} intensity={1.15} />
      <directionalLight position={[-2.6, 2.2, 2.0]} intensity={0.44} color="#c7d7ee" />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <planeGeometry args={[5.5, 3.2]} />
        <meshStandardMaterial color="#2b323e" roughness={0.94} />
      </mesh>

      {/* Left: Front view */}
      <MinecraftSkinCharacter
        character={npcId}
        stance="standing"
        position={[-0.92, 0, 0]}
        rotationY={0}
        faceState={NEUTRAL_FACE_STATE}
      />

      {/* Center: 3/4 view */}
      <MinecraftSkinCharacter
        character={npcId}
        stance="standing"
        position={[0.0, 0, 0]}
        rotationY={0.58}
        pose={{
          head: [0.02, -0.12, 0],
          armR: [-0.08, 0, 0.05],
          armL: [0.06, 0, -0.05],
        }}
        faceState={threeQuarterFace}
      />

      {/* Right: Seated pose */}
      <StudioSeat position={seatedPos} yaw={-0.38} />
      <MinecraftSkinCharacter
        character={npcId}
        stance="seated"
        position={seatedPos}
        rotationY={-0.38}
        pose={{
          head: [0.04, 0.14, 0],
          torso: [-0.03, 0, 0],
          armR: [-0.20, -0.04, 0.07],
          armL: [-0.14, 0.04, -0.07],
        }}
        faceState={NEUTRAL_FACE_STATE}
      />

      <StudioCameraRig pos={[0, 0.96, 3.28]} target={[0, 0.80, 0]} fov={33} />
    </>
  );
};

/**
 * Part 6: NPC Library V1 Roster Contact Sheet (1920x1080).
 * Displays all 6 unique background student NPCs in Front, 3/4, and Seated views.
 */
export const MinecraftNpcLibraryPreview = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#171c24',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          padding: '4px 8px',
          borderBottom: '1px solid #303949',
        }}
      >
        <div style={{color: '#f1f5f9', fontSize: 22, fontWeight: 700, letterSpacing: 0.4}}>
          NPC LIBRARY V1 — SIX UNIQUE HIGH-SCHOOL STUDENT EXTRAS
        </div>
        <div style={{color: '#94a3b8', fontSize: 14, fontWeight: 500}}>
          Each card: Front (Neutral) · 3/4 View (Expression) · Seated (V1 Seat Height 0.302m)
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(2, 1fr)',
          gap: 14,
        }}
      >
        {NPC_STUDENT_IDS.map((npcId, idx) => {
          const meta = CHARACTER_V1_LOCK.characters[npcId];
          return (
            <div
              key={npcId}
              style={{
                backgroundColor: '#222832',
                border: '1px solid #333e4f',
                borderRadius: 8,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
              }}
            >
              <div
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#1b212b',
                  borderBottom: '1px solid #2d3646',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{color: '#f8fafc', fontSize: 15, fontWeight: 700}}>
                  {meta.displayName} · <span style={{color: '#7dd3fc'}}>{npcId}</span>
                </span>
                <span style={{color: '#94a3b8', fontSize: 12}}>scale {meta.scale.toFixed(2)}</span>
              </div>

              <div style={{flex: 1, position: 'relative'}}>
                <ThreeCanvas
                  width={616}
                  height={406}
                  shadows="percentage"
                  camera={{fov: 33, near: 0.05, far: 40}}
                  gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.0}}
                >
                  <NpcCardScene npcId={npcId} index={idx} />
                </ThreeCanvas>

                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 6,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    textAlign: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  <span style={{color: '#cbd5e1', fontSize: 12, fontWeight: 600}}>FRONT</span>
                  <span style={{color: '#cbd5e1', fontSize: 12, fontWeight: 600}}>3/4 VIEW</span>
                  <span style={{color: '#cbd5e1', fontSize: 12, fontWeight: 600}}>SEATED</span>
                </div>
              </div>

              <div
                style={{
                  padding: '6px 12px',
                  backgroundColor: '#1a2029',
                  borderTop: '1px solid #2b3444',
                  color: '#cbd5e1',
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {meta.notes}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const CrowdCameraRig = ({frame, fps}: {frame: number; fps: number}) => {
  const u = clamp01(frame / (6 * fps));
  // Gentle aisle push-in inside the canonical bus cabin (y=1.48..1.44 gives clear parallax over Row 2 to all Row 3 NPCs)
  const pos: Vec3 = [lerp(0.68, 0.58, u), lerp(1.48, 1.44, u), lerp(2.38, 2.06, u)];
  const target: Vec3 = [lerp(0.20, 0.22, u), lerp(0.90, 0.92, u), lerp(-1.45, -1.65, u)];
  const fov = 48;

  const {camera} = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(target[0], target[1], target[2]);
  if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  return null;
};

const NpcCrowdScene = ({frame, fps}: {frame: number; fps: number}) => {
  const t = frame / fps;
  // Asakura Yuu seated alone by left window, quietly looking at phone with one subtle glance up
  const lookUp = beat(t, 2.2, 2.9) * (1 - beat(t, 3.8, 4.6));
  const yuuCues: FacialCue[] = [
    {fromFrame: 66, toFrame: 126, preset: 'attentive', gaze: 'right'},
  ];
  const yuuFace = evaluateFaceState({
    character: 'asakura-yuu',
    frame,
    fps,
    cues: yuuCues,
  });

  return (
    <>
      <BusLighting />
      <VoxelResources>
        <CleanCharacterMaterials>
          <BusInterior cinematic v1Mode />
        </CleanCharacterMaterials>
      </VoxelResources>

      <MinecraftSkinCharacter
        character="asakura-yuu"
        stance="seated"
        position={[-0.67, 0, 0.02]}
        heldProp="phone"
        pose={{
          head: [lerp(0.24, 0.06, lookUp), lerp(-0.08, 0.22, lookUp), 0],
          torso: [-0.03, 0.02 * lookUp, 0],
          armR: [-0.52, -0.10, 0.14],
          armL: [-0.46, 0.14, -0.14],
        }}
        faceState={yuuFace}
      />

      <CrowdCameraRig frame={frame} fps={fps} />
    </>
  );
};

/**
 * Part 7: 6-second (180-frame, 30 FPS, silent) NPC Crowd Animation Test.
 * Shows Asakura Yuu by the window + all 6 unique background student NPCs inside the canonical bus.
 */
export const MinecraftNpcCrowdTest = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: '#b3c8ca'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{fov: 48, near: 0.05, far: 120}}
        gl={{antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.0}}
      >
        <NpcCrowdScene frame={frame} fps={fps} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
