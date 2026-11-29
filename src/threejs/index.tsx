import {Composition, registerRoot} from 'remotion';
import {VoxelThreeJsTest} from './VoxelThreeJsTest';

const ThreeJsRoot = () => <Composition id="VoxelThreeJsTest" component={VoxelThreeJsTest}
  width={1920} height={1080} fps={30} durationInFrames={150}/>;

registerRoot(ThreeJsRoot);
