import {Composition,registerRoot} from 'remotion';
import {defineEpisodePreview} from '../production/EpisodeComposition';
import {createVoxelPreviewManifest,VoxelPipelineTest,voxelPreviewAnimations} from './VoxelPipelineTest';

// Dedicated entry point: no production episode registration or legacy Root changes.
const manifest=createVoxelPreviewManifest({videoAssetId:'',narrationAssetId:''});
const scene=defineEpisodePreview(manifest,voxelPreviewAnimations,{sceneId:'dev-scene-01'});
const shot=defineEpisodePreview(manifest,voxelPreviewAnimations,{sceneId:'dev-scene-01',shotId:'dev-shot-02'});
const VoxelPreviewRoot=()=> <>
  <Composition id="VoxelPipelineTest" component={VoxelPipelineTest} width={1920} height={1080} fps={30} durationInFrames={240}
    defaultProps={{videoAssetId:'',narrationAssetId:''}}/>
  <Composition id="VoxelScenePreview" component={scene.Component} width={1920} height={1080} fps={30} durationInFrames={scene.durationInFrames}/>
  <Composition id="VoxelShotPreview" component={shot.Component} width={1920} height={1080} fps={30} durationInFrames={shot.durationInFrames}/>
</>;
registerRoot(VoxelPreviewRoot);
