import {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping} from 'three';
import {BusInterior} from './BusInterior';
import {BusLighting} from './BusLighting';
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
      <BusLighting/>
      <VoxelResources><BusInterior/><VoxelYuu/></VoxelResources>
      <Camera/>
    </ThreeCanvas>
  </AbsoluteFill>;
};
