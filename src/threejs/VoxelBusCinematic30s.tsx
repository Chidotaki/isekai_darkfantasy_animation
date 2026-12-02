import {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ACESFilmicToneMapping, PerspectiveCamera} from 'three';
import {BusInterior} from './BusInterior';
import {BusLighting} from './BusLighting';
import {RiggedVoxelCharacter} from './RiggedVoxelCharacter';
import {CleanCharacterMaterials} from './CleanVoxelCharacter';
import {VoxelResources} from './voxel';
import {kairyuPerformance, yuuPerformance} from './animation/busPerformance';
import {beat, tuple, v, type Vec} from './animation/pose';

type Shot = {start: number; end: number; name: string; position: Vec; target: Vec; fov: number; push?: Vec};
export const busShots: Shot[] = [
  {start:0,end:7,name:'Establish / the empty seat',position:[.72,1.29,2.4],push:[.53,1.28,2.1],target:[-.20,1.0,-.45],fov:42},
  {start:7,end:15,name:'Approach / stop / notice',position:[1.25,1.20,3.25],target:[.02,.88,-.55],fov:44},
  {start:15,end:18.5,name:'The question / two shot',position:[.85,1.43,2.10],target:[-.22,1.26,.04],fov:44},
  {start:18.5,end:20.3,name:'Yuu replies / reaction',position:[.25,1.35,1.22],target:[-.67,1.18,.10],fov:35},
  {start:20.3,end:22,name:'The classmate looks back',position:[.85,1.43,2.10],target:[-.22,1.26,.04],fov:44},
  {start:22,end:26.8,name:'Turn and departure',position:[1.25,1.20,3.25],target:[.02,.88,-.55],fov:44},
  {start:26.8,end:30,name:'Empty-seat hold',position:[.49,1.30,2.85],push:[.49,1.30,2.69],target:[-.24,.96,-.04],fov:35},
];

const CinematicCamera = ({time, gate}: {time: number; gate: boolean}) => {
  const {camera,invalidate} = useThree();
  const shot = busShots.find(s => time >= s.start && time < s.end) ?? busShots[busShots.length-1];
  const showFeet = gate && (time < 15 || time >= 22);
  const reactionGate = gate && !showFeet;
  const position = showFeet ? [1.25,1.20,3.25] as Vec : reactionGate ? [.45,1.34,2.05] as Vec : tuple(v(shot.position).lerp(v(shot.push ?? shot.position),beat(time,shot.start,shot.end)));
  const target: Vec = showFeet ? [.02,.88,-.55] : reactionGate ? [-.55,1.0,.12] : shot.target;
  const fov = showFeet ? 44 : reactionGate ? 42 : shot.fov;
  useLayoutEffect(() => {
    camera.position.set(...position); camera.lookAt(...target);
    (camera as PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); invalidate();
  }, [camera,invalidate,...position,...target,fov]);
  return null;
};

const ContinuousBusScene = ({time}: {time: number}) => <>
  <BusInterior cinematic/>
  <RiggedVoxelCharacter character="yuu" performance={yuuPerformance(time)}/>
  <RiggedVoxelCharacter character="kairyu" performance={kairyuPerformance(time)}/>
</>;

const Cinematic = ({gate = false}: {gate?: boolean}) => {
  const frame = useCurrentFrame();
  const {width,height,fps} = useVideoConfig();
  const local = frame / fps;
  // Gate excerpts sample the SAME absolute performance; they do not restart clips at cuts.
  const time = gate ? local < 7.5 ? 7.1+local : local < 11 ? 17.7+local-7.5 : 22.1+local-11 : local;
  return <AbsoluteFill style={{backgroundColor:'#b3c8ca'}}>
    <ThreeCanvas name="The empty seat / continuous bus performance" width={width} height={height} dpr={1}
      frameloop="demand" shadows="percentage" camera={{fov:42,near:.05,far:90,position:[.72,1.29,2.4]}}
      gl={{antialias:true,alpha:false,toneMapping:ACESFilmicToneMapping,toneMappingExposure:1.15}}>
      <BusLighting/>
      <VoxelResources><CleanCharacterMaterials><ContinuousBusScene time={time}/></CleanCharacterMaterials></VoxelResources>
      <CinematicCamera time={time} gate={gate}/>
    </ThreeCanvas>
  </AbsoluteFill>;
};

export const VoxelBusCinematic30s = () => <Cinematic/>;
export const VoxelRigMotionTest = () => <Cinematic gate/>;
