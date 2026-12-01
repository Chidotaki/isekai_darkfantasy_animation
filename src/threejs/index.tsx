import {Composition, registerRoot} from 'remotion';
import {VoxelThreeJsTest} from './VoxelThreeJsTest';
import {VoxelBusCinematic30s, VoxelRigMotionTest} from './VoxelBusCinematic30s';
import {VoxelCharacterRedesignPreview, VoxelSeatedPosePreview} from './VoxelCharacterRedesignPreview';
import {
  KairyuWalkTurnClip,
  KairyuWalkTurnDebugClip,
  VoxelCharacterMotionTest,
  YuuSitStandClip,
} from './VoxelCharacterMotionTest';

const ThreeJsRoot = () => <>
  <Composition id="VoxelThreeJsTest" component={VoxelThreeJsTest} width={1920} height={1080} fps={30} durationInFrames={150}/>
  <Composition id="VoxelBusCinematic30s" component={VoxelBusCinematic30s} width={1920} height={1080} fps={30} durationInFrames={900}/>
  <Composition id="VoxelRigMotionTest" component={VoxelRigMotionTest} width={1920} height={1080} fps={30} durationInFrames={480}/>
  <Composition id="VoxelCharacterRedesignPreview" component={VoxelCharacterRedesignPreview} width={1280} height={720} fps={30} durationInFrames={4}/>
  <Composition id="VoxelSeatedPosePreview" component={VoxelSeatedPosePreview} width={1280} height={720} fps={30} durationInFrames={3}/>
  <Composition id="VoxelCharacterMotionTest" component={VoxelCharacterMotionTest} width={1920} height={1080} fps={30} durationInFrames={300}/>
  <Composition id="KairyuWalkTurnClip" component={KairyuWalkTurnClip} width={1280} height={720} fps={30} durationInFrames={120}/>
  <Composition id="KairyuWalkTurnDebugClip" component={KairyuWalkTurnDebugClip} width={1280} height={720} fps={30} durationInFrames={120}/>
  <Composition id="YuuSitStandClip" component={YuuSitStandClip} width={1280} height={720} fps={30} durationInFrames={120}/>
</>;

registerRoot(ThreeJsRoot);
