import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {CleanCharacterMaterials} from './CleanVoxelCharacter';
import {
  MC_SEAT_TOP_Y,
  MinecraftSkinCharacter,
  type RedesignCharacterId,
} from './MinecraftSkinCharacter';
import {RiggedVoxelCharacter} from './RiggedVoxelCharacter';
import {neutralPose, type Foot} from './animation/pose';
import {VoxelResources} from './voxel';

const StudioStage = ({camZ = 5.45, camY = 1.12, lookY = 0.88, floorColor = '#343b47'}: {
  camZ?: number;
  camY?: number;
  lookY?: number;
  floorColor?: string;
}) => {
  const {camera} = useThree();
  camera.position.set(0, camY, camZ);
  camera.lookAt(0, lookY, 0);
  camera.updateProjectionMatrix();

  return (
    <>
      <color attach="background" args={['#2b313b']} />
      <hemisphereLight args={['#eef4fc', '#4a4e57', 1.1]} />
      <directionalLight
        position={[3.2, 5.2, 4.4]}
        intensity={1.35}
        castShadow
        shadow-bias={-0.0005}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3.2, 2.8, -2.2]} intensity={0.6} color="#bed4ed" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 12]} />
        <meshStandardMaterial color={floorColor} roughness={0.94} />
      </mesh>
    </>
  );
};

/**
 * Grounded bus-style chair calibrated to MC_SEAT_TOP_Y so pelvis & thighs sit directly
 * on the cushion, knees clear the front edge, backrest supports the torso, and legs hit y = 0.
 */
const GroundedChair = ({
  position = [0, 0, 0],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
}) => {
  const cushionH = 0.065;
  const cushionTop = MC_SEAT_TOP_Y;
  const cushionCenterY = cushionTop - cushionH / 2;
  const legH = cushionTop - cushionH;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Four slim chair legs grounded cleanly on y = 0 floor */}
      {[
        [-0.22, legH / 2, -0.14],
        [0.22, legH / 2, -0.14],
        [-0.22, legH / 2, 0.14],
        [0.22, legH / 2, 0.14],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.045, legH, 0.045]} />
          <meshStandardMaterial color="#677482" roughness={0.78} />
        </mesh>
      ))}
      {/* Crossbar support */}
      <mesh position={[0, legH * 0.42, 0]} receiveShadow>
        <boxGeometry args={[0.44, 0.03, 0.28]} />
        <meshStandardMaterial color="#54606d" roughness={0.82} />
      </mesh>
      {/* Seat cushion: top sits exactly at MC_SEAT_TOP_Y, front edge at z = +0.165 */}
      <mesh position={[0, cushionCenterY, 0.015]} castShadow receiveShadow>
        <boxGeometry args={[0.56, cushionH, 0.34]} />
        <meshStandardMaterial color="#34696d" roughness={0.9} />
      </mesh>
      {/* Backrest directly behind torso (front face at z = -0.115) */}
      <mesh position={[0, cushionTop + 0.35, -0.155]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.70, 0.08]} />
        <meshStandardMaterial color="#2d5b5e" roughness={0.9} />
      </mesh>
      {/* Headrest antimacassar cloth */}
      <mesh position={[0, cushionTop + 0.60, -0.112]} receiveShadow>
        <boxGeometry args={[0.38, 0.16, 0.014]} />
        <meshStandardMaterial color="#dce2e6" roughness={0.95} />
      </mesh>
    </group>
  );
};

const FourViewLineup = ({character}: {character: RedesignCharacterId}) => {
  const views: {label: string; x: number; rotY: number}[] = [
    {label: 'FRONT', x: -1.65, rotY: 0},
    {label: '3/4', x: -0.55, rotY: 0.58},
    {label: 'SIDE', x: 0.55, rotY: Math.PI / 2},
    {label: 'BACK', x: 1.65, rotY: Math.PI},
  ];
  return (
    <>
      {views.map((v) => (
        <MinecraftSkinCharacter
          key={v.label}
          character={character}
          position={[v.x, 0, 0]}
          rotationY={v.rotY}
        />
      ))}
    </>
  );
};

const StandingAndSeatedPreview = () => (
  <>
    <MinecraftSkinCharacter character="asakura-yuu" position={[-1.55, 0, 0]} rotationY={0.22} />
    <MinecraftSkinCharacter character="tachibana-kairyu" position={[-0.62, 0, 0]} rotationY={-0.22} />

    <GroundedChair position={[0.62, 0, 0]} rotationY={0.22} />
    <MinecraftSkinCharacter
      character="asakura-yuu"
      position={[0.62, 0, 0]}
      rotationY={0.22}
      stance="seated"
    />
    <GroundedChair position={[1.55, 0, 0]} rotationY={-0.22} />
    <MinecraftSkinCharacter
      character="tachibana-kairyu"
      position={[1.55, 0, 0]}
      rotationY={-0.22}
      stance="seated"
    />
  </>
);

const BeforeAfterComparison = () => {
  const dummyFeet: [Foot, Foot] = [
    {position: [0, 0.08, 0], yaw: 0, pitch: 0, planted: true},
    {position: [0, 0.08, 0], yaw: 0, pitch: 0, planted: true},
  ];
  const prevYuuPerf = {
    pose: {...neutralPose(), root: [-1.58, 0, 0] as [number, number, number], yaw: 0.25},
    feet: dummyFeet,
    blink: 0,
    mouth: 0,
    gaze: 0,
    thumb: 0,
  };
  const prevKairyuPerf = {
    pose: {...neutralPose(), root: [-0.66, 0, 0] as [number, number, number], yaw: -0.25},
    feet: dummyFeet,
    blink: 0,
    mouth: 0,
    gaze: 0,
    thumb: 0,
  };

  return (
    <VoxelResources>
      <CleanCharacterMaterials>
        <RiggedVoxelCharacter character="yuu" performance={prevYuuPerf} />
        <RiggedVoxelCharacter character="kairyu" performance={prevKairyuPerf} />
        <MinecraftSkinCharacter character="asakura-yuu" position={[0.66, 0, 0]} rotationY={0.25} />
        <MinecraftSkinCharacter character="tachibana-kairyu" position={[1.58, 0, 0]} rotationY={-0.25} />
      </CleanCharacterMaterials>
    </VoxelResources>
  );
};

const HEADER_LABELS: Record<number, {title: string; captions: string[]}> = {
  0: {
    title: 'ASAKURA YUU — REDESIGN (64x64 MINECRAFT SKIN)',
    captions: ['FRONT', '3/4 VIEW', 'SIDE VIEW', 'BACK VIEW'],
  },
  1: {
    title: 'TACHIBANA KAIRYU — REDESIGN (64x64 MINECRAFT SKIN)',
    captions: ['FRONT', '3/4 VIEW', 'SIDE VIEW', 'BACK VIEW'],
  },
  2: {
    title: 'STANDING DUO & SEATED PREVIEW — YUU & KAIRYU',
    captions: ['YUU (STANDING)', 'KAIRYU (STANDING)', 'YUU (SEATED)', 'KAIRYU (SEATED)'],
  },
  3: {
    title: 'BEFORE vs AFTER COMPARISON — PREVIOUS RIG vs BLOCKREEL-STYLE REDESIGN',
    captions: ['PREVIOUS YUU', 'PREVIOUS KAIRYU', 'REDESIGNED YUU', 'REDESIGNED KAIRYU'],
  },
};

export const VoxelCharacterRedesignPreview = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const sheet = Math.min(3, Math.max(0, frame));
  const meta = HEADER_LABELS[sheet];

  return (
    <AbsoluteFill style={{backgroundColor: '#2b313b'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [0, 1.12, 5.45], fov: 30, near: 0.1, far: 30}}
      >
        <StudioStage />
        {sheet === 0 && <FourViewLineup character="asakura-yuu" />}
        {sheet === 1 && <FourViewLineup character="tachibana-kairyu" />}
        {sheet === 2 && <StandingAndSeatedPreview />}
        {sheet === 3 && <BeforeAfterComparison />}
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 40,
          right: 40,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          color: '#e8edf4',
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: 0.8,
          textShadow: '0 2px 6px rgba(0,0,0,0.65)',
        }}
      >
        <span>{meta.title}</span>
        <span style={{color: '#9db0c7', fontSize: 16}}>64x64 SKIN · CLASSIC 4PX · NO EXPOSED NECK PEG</span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 32,
          left: 110,
          right: 110,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          textAlign: 'center',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          color: '#d4dce6',
          fontSize: 18,
          fontWeight: 600,
          letterSpacing: 1.0,
          textShadow: '0 2px 6px rgba(0,0,0,0.75)',
        }}
      >
        {meta.captions.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const SEATED_SHEETS: Record<number, {title: string; captions: string[]}> = {
  0: {
    title: 'ASAKURA YUU — SEATED POSE REVIEW (CHAIR + FLOOR CONTACT)',
    captions: ['FRONT VIEW', '3/4 VIEW', 'SIDE VIEW'],
  },
  1: {
    title: 'TACHIBANA KAIRYU — SEATED POSE REVIEW (CHAIR + FLOOR CONTACT)',
    captions: ['FRONT VIEW', '3/4 VIEW', 'SIDE VIEW'],
  },
  2: {
    title: 'SEATED DUO COMPARISON — RESERVED YUU vs OPEN KAIRYU',
    captions: ['ASAKURA YUU (3/4)', 'TACHIBANA KAIRYU (3/4)'],
  },
};

const SeatedThreeView = ({character}: {character: RedesignCharacterId}) => {
  const views: {x: number; rotY: number}[] = [
    {x: -1.35, rotY: 0},
    {x: 0.0, rotY: 0.66},
    {x: 1.35, rotY: Math.PI / 2},
  ];
  return (
    <>
      {views.map((v, i) => (
        <group key={i}>
          <GroundedChair position={[v.x, 0, 0]} rotationY={v.rotY} />
          <MinecraftSkinCharacter
            character={character}
            position={[v.x, 0, 0]}
            rotationY={v.rotY}
            stance="seated"
          />
        </group>
      ))}
    </>
  );
};

export const VoxelSeatedPosePreview = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const sheet = Math.min(2, Math.max(0, frame));
  const meta = SEATED_SHEETS[sheet];

  return (
    <AbsoluteFill style={{backgroundColor: '#2b313b'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [0, 0.96, 4.45], fov: 29, near: 0.1, far: 30}}
      >
        <StudioStage camZ={4.45} camY={0.96} lookY={0.68} floorColor="#495363" />
        {sheet === 0 && <SeatedThreeView character="asakura-yuu" />}
        {sheet === 1 && <SeatedThreeView character="tachibana-kairyu" />}
        {sheet === 2 && (
          <>
            <GroundedChair position={[-0.72, 0, 0]} rotationY={0.48} />
            <MinecraftSkinCharacter
              character="asakura-yuu"
              position={[-0.72, 0, 0]}
              rotationY={0.48}
              stance="seated"
            />
            <GroundedChair position={[0.72, 0, 0]} rotationY={-0.48} />
            <MinecraftSkinCharacter
              character="tachibana-kairyu"
              position={[0.72, 0, 0]}
              rotationY={-0.48}
              stance="seated"
            />
          </>
        )}
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 40,
          right: 40,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          color: '#e8edf4',
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: 0.8,
          textShadow: '0 2px 6px rgba(0,0,0,0.65)',
        }}
      >
        <span>{meta.title}</span>
        <span style={{color: '#9db0c7', fontSize: 16}}>2-SEGMENT CONCEALED KNEE · FEET ON FLOOR</span>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 30,
          left: sheet === 2 ? 240 : 120,
          right: sheet === 2 ? 240 : 120,
          display: 'grid',
          gridTemplateColumns: `repeat(${meta.captions.length}, 1fr)`,
          textAlign: 'center',
          fontFamily: 'Segoe UI, Arial, sans-serif',
          color: '#e2e8f0',
          fontSize: 18,
          fontWeight: 600,
          letterSpacing: 1.0,
          textShadow: '0 2px 6px rgba(0,0,0,0.75)',
        }}
      >
        {meta.captions.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
