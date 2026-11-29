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
  const reveal = ease(frame, 46, 100);
  useLayoutEffect(() => {
    camera.position.set(1.24 + .30 * reveal, 1.32 + .025 * reveal, 2.42 + .16 * reveal);
    camera.lookAt(-.49 + .14 * reveal, .81, .08);
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, reveal]);
  return null;
};

export const VoxelThreeJsTest = () => {
  const {width, height} = useVideoConfig();
  return <AbsoluteFill style={{backgroundColor: '#c3cfc9'}}>
    <ThreeCanvas name="Morning bus / voxel feasibility test" width={width} height={height}
      dpr={1} frameloop="demand" shadows="percentage"
      camera={{fov: 36, near: .05, far: 75, position: [1.24, 1.32, 2.42]}}
      gl={{antialias: true, alpha: false, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.15}}>
      <color attach="background" args={['#c3cfc9']}/>
      <fog attach="fog" args={['#c3cfc9', 7, 35]}/>
      <hemisphereLight args={['#d6e4e8', '#687266', 2.0]}/>
      <directionalLight name="Morning sun through window" position={[-3.5, 4.5, 2.8]} intensity={2.7} color="#ffdfae"
        castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2.5} shadow-camera-right={2.5}
        shadow-camera-top={2.5} shadow-camera-bottom={-2.5} shadow-camera-near={.1} shadow-camera-far={12}
        shadow-bias={-.0002} shadow-normalBias={.006} shadow-radius={4}/>
      <directionalLight position={[3, 2, 3]} intensity={.55} color="#c2d8e4"/>
      <VoxelResources><BusInterior/><VoxelYuu/></VoxelResources>
      <Camera/>
    </ThreeCanvas>
  </AbsoluteFill>;
};
