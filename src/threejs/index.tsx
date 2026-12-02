import {Composition, registerRoot} from 'remotion';
import {VoxelThreeJsTest} from './VoxelThreeJsTest';
import {VoxelBusCinematic30s, VoxelRigMotionTest} from './VoxelBusCinematic30s';

const ThreeJsRoot = () => <>
  <Composition id="VoxelThreeJsTest" component={VoxelThreeJsTest} width={1920} height={1080} fps={30} durationInFrames={150}/>
  <Composition id="VoxelBusCinematic30s" component={VoxelBusCinematic30s} width={1920} height={1080} fps={30} durationInFrames={900}/>
  <Composition id="VoxelRigMotionTest" component={VoxelRigMotionTest} width={1920} height={1080} fps={30} durationInFrames={480}/>
</>;

registerRoot(ThreeJsRoot);
