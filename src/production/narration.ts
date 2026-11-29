import {audioAssetPath,getAsset,type AudioCategory} from './assetRegistry';
import type {AudioCue} from './episodeTypes';
import {getVoxelAsset,type VoxelAssetLibrary} from './voxelAssets';

export const narrator={id:'vi-female-narrator',language:'vi',gender:'female'} as const;
/** Keep manuscript/subtitles original. This transform is only for an external TTS handoff. */
export const toTtsText=(displayText:string):string=>displayText.replaceAll('Asakura Yuu','Asakura Yu');

export const resolveAudio=(cue:AudioCue,assets:VoxelAssetLibrary):{path:string;category:AudioCategory;durationSeconds?:number}=>{
  if(typeof cue.asset==='string')return {path:audioAssetPath(cue.asset),category:getAsset(cue.asset).category as AudioCategory};
  const asset=getVoxelAsset(cue.asset.mediaId,assets);
  if(asset.kind!=='audio')throw Error(`Expected runtime audio: ${cue.id}`);
  return asset;
};

/** Caller supplies the stable existing cue ID and explicit start (gaps stay gaps).
 * Run npm run media:inspect on each WAV before registering its durationSeconds. */
export const narrationCue=({id,mediaId,from,displayText,trimBefore=0}:{
  id:string;mediaId:string;from:number;displayText:string;trimBefore?:number;
},assets:VoxelAssetLibrary,fps=30):AudioCue=>{
  const asset=getVoxelAsset(mediaId,assets);
  if(asset.kind!=='audio'||!['narration','dialogue'].includes(asset.category)||asset.voiceId!==narrator.id)
    throw Error(`Narration requires the registered Vietnamese female voice: ${id}`);
  const durationInFrames=Math.ceil(asset.durationSeconds*fps)-trimBefore;
  if(!Number.isSafeInteger(trimBefore)||trimBefore<0||durationInFrames<=0)throw Error(`Invalid narration trim: ${id}`);
  return {id,asset:{mediaId},from,durationInFrames,trimBefore,subtitle:displayText};
};
