import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {MinecraftSkinCharacter} from './MinecraftSkinCharacter';
import {evaluateRetargetSequence, type RetargetSequenceId} from './animation/quaterniusRetargetLibrary';
import type {Vec3} from './characterV1';

const Phase2Stage = ({camPos, lookAt}: {camPos: Vec3; lookAt: Vec3}) => {
  const {camera} = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateMatrixWorld();

  return (
    <>
      <color attach="background" args={['#2a303a']} />
      <ambientLight intensity={0.8} />
      <hemisphereLight args={['#dce6f5', '#363c46', 0.45]} />
      <directionalLight
        position={[3.8, 6.0, 4.6]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
      />
      <directionalLight position={[-3.2, 2.8, -2.5]} intensity={0.45} color="#b7c8df" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#3c4452" roughness={0.95} />
      </mesh>
      <gridHelper args={[14, 28, '#606d80', '#4d5768']} position={[0, 0.0005, 0]} />
    </>
  );
};

/** Clean studio seat prop sized to Yuu's retargeted seated pelvis height (cushion top = 0.225m). */
const StudioSeatProp = ({centerZ = -0.19, cushionTopY = 0.225}: {centerZ?: number; cushionTopY?: number}) => {
  const seatThick = 0.06;
  const seatY = cushionTopY - seatThick * 0.5;
  const legH = cushionTopY - seatThick;
  const seatW = 0.54;
  const seatD = 0.42;

  return (
    <group position={[0, 0, centerZ]}>
      {/* Cushion */}
      <mesh position={[0, seatY, 0]} castShadow receiveShadow>
        <boxGeometry args={[seatW, seatThick, seatD]} />
        <meshStandardMaterial color="#5c6b82" roughness={0.85} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, cushionTopY + 0.28, -seatD * 0.5 + 0.03]} castShadow receiveShadow>
        <boxGeometry args={[seatW, 0.56, 0.06]} />
        <meshStandardMaterial color="#4e5b70" roughness={0.85} />
      </mesh>
      {/* 4 Legs */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}:${sz}`}
            position={[sx * (seatW * 0.5 - 0.04), legH * 0.5, sz * (seatD * 0.5 - 0.04)]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.045, legH, 0.045]} />
            <meshStandardMaterial color="#2c333f" roughness={0.9} />
          </mesh>
        )),
      )}
    </group>
  );
};

/** 1. Refined 3.0s Kairyu Walk -> Stop (1920x1080, 30 FPS, 90 frames). */
export const KairyuWalkRefinedP2 = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const {pose} = evaluateRetargetSequence('kairyuWalkStop', frame);

  const camPos: Vec3 = [2.25, 1.52, 3.35];
  const lookAt: Vec3 = [0.0, 0.80, -0.25];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <Phase2Stage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 2. Test A — Asakura Yuu Sit -> Seated Idle -> Stand (1920x1080, 30 FPS, 120 frames = 4.0s). */
export const YuuSitStandRetargetP2 = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const {pose} = evaluateRetargetSequence('yuuSitStand', frame);

  const camPos: Vec3 = [2.55, 1.42, 3.05];
  const lookAt: Vec3 = [0.0, 0.86, -0.05];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 30, near: 0.1, far: 30}}
      >
        <Phase2Stage camPos={camPos} lookAt={lookAt} />
        <StudioSeatProp centerZ={-0.19} cushionTopY={0.225} />
        <MinecraftSkinCharacter character="asakura-yuu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** 3. Test B — Tachibana Kairyu Jog -> Stop (1920x1080, 30 FPS, 90 frames = 3.0s). */
export const KairyuJogStopRetargetP2 = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const {pose} = evaluateRetargetSequence('kairyuJogStop', frame);

  const camPos: Vec3 = [3.65, 1.85, 3.85];
  const lookAt: Vec3 = [0.0, 0.78, 0.12];

  return (
    <AbsoluteFill style={{backgroundColor: '#2a303a'}}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 32, near: 0.1, far: 30}}
      >
        <Phase2Stage camPos={camPos} lookAt={lookAt} />
        <MinecraftSkinCharacter character="tachibana-kairyu" pose={pose} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

type SheetCell = {
  title: string;
  subtitle: string;
  seq: RetargetSequenceId;
  character: 'asakura-yuu' | 'tachibana-kairyu';
  frame: number;
  withChair?: boolean;
};

const SHEET_CELLS: readonly SheetCell[] = [
  {title: 'KAIRYU WALK (REF)', subtitle: 'f=20 · Mid-Stride (Walk_Loop)', seq: 'kairyuWalkStop', character: 'tachibana-kairyu', frame: 20},
  {title: 'KAIRYU STOP (REF)', subtitle: 'f=82 · Planted Settle (Idle_Loop)', seq: 'kairyuWalkStop', character: 'tachibana-kairyu', frame: 82},
  {title: 'YUU SIT ENTER', subtitle: 'f=20 · Lowering (Sitting_Enter)', seq: 'yuuSitStand', character: 'asakura-yuu', frame: 20, withChair: true},
  {title: 'YUU SEATED IDLE', subtitle: 'f=60 · Chair Contact (Sitting_Idle_Loop)', seq: 'yuuSitStand', character: 'asakura-yuu', frame: 60, withChair: true},
  {title: 'YUU STAND EXIT', subtitle: 'f=112 · Standing Recovery (Sitting_Exit)', seq: 'yuuSitStand', character: 'asakura-yuu', frame: 112, withChair: true},
  {title: 'KAIRYU JOG DRIVE', subtitle: 'f=24 · Fast Locomotion (Jog_Fwd_Loop)', seq: 'kairyuJogStop', character: 'tachibana-kairyu', frame: 24},
];

/** 4. Representative Comparison Contact Sheet (1920x1080, 3x2 grid, 1 frame). */
export const RetargetPhase2Sheet = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#1f252e',
        padding: 20,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(2, 1fr)',
        gap: 14,
      }}
    >
      {SHEET_CELLS.map((cell) => {
        const {pose} = evaluateRetargetSequence(cell.seq, cell.frame);
        const rz = pose.root[2];
        const camPos: Vec3 = [1.85, 1.48, rz + 3.25];
        const lookAt: Vec3 = [0, 0.88, rz];
        return (
          <div
            key={cell.title}
            style={{
              position: 'relative',
              borderRadius: 8,
              overflow: 'hidden',
              border: '1px solid #3c4654',
              backgroundColor: '#2a303a',
            }}
          >
            <ThreeCanvas
              width={616}
              height={513}
              shadows
              camera={{position: [camPos[0], camPos[1], camPos[2]], fov: 32, near: 0.1, far: 30}}
            >
              <Phase2Stage camPos={camPos} lookAt={lookAt} />
              {cell.withChair && <StudioSeatProp centerZ={-0.19} cushionTopY={0.225} />}
              <MinecraftSkinCharacter character={cell.character} pose={pose} />
            </ThreeCanvas>
            <div
              style={{
                position: 'absolute',
                top: 10,
                left: 12,
                right: 12,
                fontFamily: 'Consolas, monospace',
                fontSize: 13,
                color: '#eef3f8',
                background: 'rgba(18,23,31,0.82)',
                padding: '6px 10px',
                borderRadius: 5,
              }}
            >
              <strong>{cell.title}</strong>
              <div style={{fontSize: 11, color: '#9eb2c7', marginTop: 2}}>{cell.subtitle}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
