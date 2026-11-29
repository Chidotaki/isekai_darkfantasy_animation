import type {CalculateMetadataFunction} from 'remotion';
import {EpisodeComposition} from '../production/EpisodeComposition';
import type {EpisodeManifest} from '../production/episodeTypes';
import {buildTimeline,selectEpisodeWindow} from '../production/timeline';
import {voxelAssets,type VoxelAssetLibrary} from '../production/voxelAssets';
import {createVoxelPreviewManifest,voxelPreviewAnimations} from './VoxelPipelineTest';

/** Serializable CLI/Studio props. A delivery can bring its own reviewed registry. */
export type DeliveryPreviewProps = {
  manifest:EpisodeManifest|null;
  assets:VoxelAssetLibrary|null;
  sceneId:string;
  shotId:string;
};

export const resolveDeliveryPreview = (props:DeliveryPreviewProps, shotOnly:boolean) => {
  const delivery=props.manifest!==null;
  if(delivery&&props.manifest?.kind!=='production')throw Error('Delivery previews require a production manifest; use null for the technical placeholder demo');
  if(shotOnly&&!props.shotId)throw Error('Shot preview requires a shotId');
  const manifest=props.manifest??createVoxelPreviewManifest({videoAssetId:'',narrationAssetId:''});
  const assets=props.assets??voxelAssets;
  // Delivery JSON is a clip-only path. React renderers stay in their existing entry points.
  const animations=delivery?{}:voxelPreviewAnimations;
  const timeline=buildTimeline(manifest,Object.keys(animations),assets);
  const window=selectEpisodeWindow(timeline,{sceneId:props.sceneId,shotId:shotOnly?props.shotId:undefined});
  return {timeline,window,assets,animations};
};

export const deliveryMetadata = (shotOnly:boolean):CalculateMetadataFunction<DeliveryPreviewProps> => ({props}) => {
  const {timeline,window}=resolveDeliveryPreview(props,shotOnly);
  return {durationInFrames:window.durationInFrames,width:timeline.episode.width,height:timeline.episode.height,fps:timeline.episode.fps};
};
export const VoxelScenePreview=(props:DeliveryPreviewProps)=> <EpisodeComposition {...resolveDeliveryPreview(props,false)}/>;
export const VoxelShotPreview=(props:DeliveryPreviewProps)=> <EpisodeComposition {...resolveDeliveryPreview(props,true)}/>;
