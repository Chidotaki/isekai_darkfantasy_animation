import {Composition,registerRoot} from 'remotion';
import {VoxelPipelineTest} from './VoxelPipelineTest';
import {deliveryMetadata,VoxelScenePreview,VoxelShotPreview} from './DeliveryPreview';

// Dedicated entry point: no production episode registration or legacy Root changes.
const VoxelPreviewRoot=()=> <>
  <Composition id="VoxelPipelineTest" component={VoxelPipelineTest} width={1920} height={1080} fps={30} durationInFrames={240}
    defaultProps={{videoAssetId:'',narrationAssetId:''}}/>
  <Composition id="VoxelScenePreview" component={VoxelScenePreview} width={1920} height={1080} fps={30} durationInFrames={120}
    calculateMetadata={deliveryMetadata(false)} defaultProps={{manifest:null,assets:null,sceneId:'dev-scene-01',shotId:''}}/>
  <Composition id="VoxelShotPreview" component={VoxelShotPreview} width={1920} height={1080} fps={30} durationInFrames={60}
    calculateMetadata={deliveryMetadata(true)} defaultProps={{manifest:null,assets:null,sceneId:'dev-scene-01',shotId:'dev-shot-02'}}/>
</>;
registerRoot(VoxelPreviewRoot);
