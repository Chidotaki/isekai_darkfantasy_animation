import {isPublicAssetPath,type AudioCategory} from './assetRegistry';

/** Editable files are project-relative provenance only; Remotion never opens them. */
export type VoxelSourceAsset = {
  kind:'editable'; role:'character-model'|'character-texture'|'animation-project'|'environment'|'prop';
  path:string; version:string; editor:'Blockbench'|'Mine-imator'|'Blender';
};
export type RuntimeVideoAsset = {
  kind:'video'; path:string; version:string; sourceIds?:readonly string[];
  width:1920; height:1080; fps:30; durationInFrames:number;
  /** VP9 WebM / ProRes 4444 only. Checked in the actual target renderer at handoff. */
  alpha?:boolean;
};
export type RuntimeAudioAsset = {
  kind:'audio'; path:string; version:string; category:AudioCategory;
  /** Measured from the delivered file, never estimated from text. */
  durationSeconds:number;
  voiceId?:'vi-female-narrator';
};
export type VoxelAsset = VoxelSourceAsset|RuntimeVideoAsset|RuntimeAudioAsset;
export type VoxelAssetLibrary = Readonly<Record<string,VoxelAsset>>;

/** Register reviewed delivery metadata here. No Episode 001 media exists yet. */
export const voxelAssets:VoxelAssetLibrary = {};

export const getVoxelAsset=(id:string,assets:VoxelAssetLibrary=voxelAssets):VoxelAsset=>{
  if(!Object.hasOwn(assets,id))throw Error(`Unknown voxel asset: ${id}`);
  return assets[id];
};
export const validateVoxelAssets=(assets:VoxelAssetLibrary):void=>{
  for(const [id,asset] of Object.entries(assets)){
    if(!id.trim()||!asset.version.trim()||!isPublicAssetPath(asset.path))throw Error(`Invalid voxel asset: ${id}`);
    if(asset.kind==='editable'){
      if(!asset.path.startsWith('production/source-assets/'))throw Error(`Editable asset must stay outside public/: ${id}`);
    }else if(asset.kind==='video'){
      if(asset.width!==1920||asset.height!==1080||asset.fps!==30||!Number.isSafeInteger(asset.durationInFrames)||asset.durationInFrames<=0)
        throw Error(`Video must be measured 1920x1080 / 30 FPS: ${id}`);
      if(!/\.(mp4|webm|mov)$/i.test(asset.path)||asset.alpha&&!/\.(webm|mov)$/i.test(asset.path))throw Error(`Unsupported clip container: ${id}`);
      for(const sourceId of asset.sourceIds??[])if(getVoxelAsset(sourceId,assets).kind!=='editable')throw Error(`Expected editable source: ${sourceId}`);
    }else{
      if(!Number.isFinite(asset.durationSeconds)||asset.durationSeconds<=0)throw Error(`Audio needs measured duration: ${id}`);
      if(['narration','dialogue'].includes(asset.category)&&asset.voiceId!=='vi-female-narrator')throw Error(`Use the single Vietnamese female narrator: ${id}`);
    }
  }
};

export type ClipReference = {
  assetId:string; trimBefore?:number; muted?:boolean; opacity?:number; placeholder?:never;
} | {
  /** Only accepted in development manifests. Never silently substitutes missing files. */
  placeholder:string; assetId?:never; trimBefore?:never; muted?:never; opacity?:never;
};
export const videoAsset=(id:string,assets:VoxelAssetLibrary):RuntimeVideoAsset=>{
  const asset=getVoxelAsset(id,assets);
  if(asset.kind!=='video')throw Error(`Expected runtime video, not editable source: ${id}`);
  return asset;
};
