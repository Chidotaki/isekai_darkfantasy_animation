import {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping} from 'three';
import {BusInterior} from './BusInterior';
import {ease, VoxelYuu} from './VoxelYuu';
import {VoxelResources} from './voxel';

const Camera = () => {
  const frame = useCurrentFrame();
  const {camera, invalidate} = useThree();
  const reveal = ease(frame, 18, 125);
  useLayoutEffect(() => {
    // A nearly axial push holds the empty seat in frame; no orbit around Yuu.
    camera.position.set(.49, 1.30, 2.85 - .16 * reveal);
    camera.lookAt(-.24, .96, -.04);
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, reveal]);
  return null;
};

export const VoxelThreeJsTest = () => {
  const {width, height} = useVideoConfig();
  return <AbsoluteFill style={{backgroundColor: '#b3c8ca'}}>
    <ThreeCanvas name="Morning bus / voxel feasibility test" width={width} height={height}
      dpr={1} frameloop="demand" shadows="percentage"
      camera={{fov: 35, near: .05, far: 75, position: [.49, 1.30, 2.85]}}
      gl={{antialias: true, alpha: false, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.15}}>
      <color attach="background" args={['#b3c8ca']}/>
      <fog attach="fog" args={['#b3c8ca', 8, 38]}/>
      <hemisphereLight args={['#c7dbe6', '#8b8a7b', 1.35]}/>
      <directionalLight name="Low morning sun through window" position={[-6, 4, 1.8]} intensity={3.7} color="#ffd6a0"
        castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4}
        shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-near={.1} shadow-camera-far={18}
        shadow-bias={-.00015} shadow-normalBias={.004} shadow-radius={5}/>
      <directionalLight name="Soft aisle bounce" position={[.7, 1.8, 4]} intensity={.85} color="#c4d7e5"/>
      <VoxelResources><BusInterior/><VoxelYuu/></VoxelResources>
      <Camera/>
    </ThreeCanvas>
  </AbsoluteFill>;
};
