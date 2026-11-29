import {assertAssetPin, getAsset} from './assetRegistry';
import {characterAssetId} from './characterRegistry';
import {productionConfig} from './config';
import type {AudioCue, EpisodeManifest, EpisodeTimeline, ScheduledScene} from './episodeTypes';
import {resolveAudio} from './narration';
import {validateVoxelAssets,videoAsset,voxelAssets,type ClipReference,type VoxelAssetLibrary} from './voxelAssets';

const frameCount = (value: number, label: string, zeroAllowed = false): void => {
  if (!Number.isSafeInteger(value) || value < (zeroAllowed ? 0 : 1)) {
    throw new Error(`${label} must be ${zeroAllowed ? 'nonnegative' : 'positive'} integer frames.`);
  }
};
const uniqueId = (id: string, ids: Set<string>, label: string): void => {
  if (!id.trim() || ids.has(id)) throw new Error(`Empty or duplicate ${label}: ${id}`);
  ids.add(id);
};
const volume = (value: number | undefined): void => {
  if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1)) {
    throw new Error('Audio volume must be between 0 and 1.');
  }
};
const validateAudio = (cues: readonly AudioCue[] = [], duration: number, assets:VoxelAssetLibrary): void => {
  const ids = new Set<string>();
  for (const cue of cues) {
    uniqueId(cue.id, ids, 'audio cue');
    frameCount(cue.from, 'Audio start', true);
    frameCount(cue.durationInFrames, 'Audio duration');
    frameCount(cue.trimBefore ?? 0, 'Audio trim', true);
    if (cue.from + cue.durationInFrames > duration) throw new Error(`Audio exceeds its owner: ${cue.id}`);
    volume(cue.volume);
    const media=resolveAudio(cue,assets);
    if(media.durationSeconds!==undefined&&(cue.trimBefore??0)+cue.durationInFrames>Math.ceil(media.durationSeconds*30))throw Error(`Audio exceeds source: ${cue.id}`);
    if (cue.speaker) characterAssetId(cue.speaker);
  }
};

/** Pure, contiguous cuts. All intervals are [start, end); nested offsets are added once. */
export const buildTimeline = (episode: EpisodeManifest, animationIds?: readonly string[], mediaAssets:VoxelAssetLibrary=voxelAssets): EpisodeTimeline => {
  validateVoxelAssets(mediaAssets);
  const sounds:{from:number;end:number;voice:boolean;id:string}[]=[];
  const silences:{from:number;end:number;scope:'voice'|'all';id:string}[]=[];
  const bounded=(items:readonly {id:string;from:number;durationInFrames:number}[]|undefined,duration:number,label:string)=>{
    const ids=new Set<string>();
    for(const item of items??[]){
      uniqueId(item.id,ids,label);frameCount(item.from,`${label} start`,true);frameCount(item.durationInFrames,`${label} duration`);
      if(item.from+item.durationInFrames>duration)throw Error(`${label} exceeds its owner: ${item.id}`);
    }
  };
  const tracks=(owner:Pick<EpisodeManifest,'audio'|'subtitles'|'silentIntervals'>,duration:number,offset:number)=>{
    validateAudio(owner.audio,duration,mediaAssets);
    bounded(owner.subtitles,duration,'Subtitle');bounded(owner.silentIntervals,duration,'Silent interval');
    for(const cue of owner.audio??[])sounds.push({id:cue.id,from:offset+cue.from,end:offset+cue.from+cue.durationInFrames,
      voice:['narration','dialogue'].includes(resolveAudio(cue,mediaAssets).category)});
    for(const cue of owner.silentIntervals??[])silences.push({...cue,from:offset+cue.from,end:offset+cue.from+cue.durationInFrames});
  };
  const clip=(source:ClipReference,duration:number,offset:number,overlay=false)=>{
    if(episode.width!==1920||episode.height!==1080)throw Error('Video shots require 1920x1080');
    if(source.placeholder!==undefined){
      if(episode.kind!=='development'||!source.placeholder.trim())throw Error('Placeholder clips are development-only');
      return;
    }
    const asset=videoAsset(source.assetId,mediaAssets);
    frameCount(source.trimBefore??0,'Clip trim',true);volume(source.opacity);
    if((source.trimBefore??0)+duration>asset.durationInFrames)throw Error(`Clip exceeds source: ${source.assetId}`);
    if(overlay&&!asset.alpha)throw Error(`Video overlay requires an alpha asset: ${source.assetId}`);
    // Unmuted source audio is conservatively treated as voice: keep silent holds safe.
    if(source.muted===false)sounds.push({id:source.assetId,from:offset,end:offset+duration,voice:true});
  };
  if (!/^[a-zA-Z0-9-]+$/.test(episode.id)) throw new Error('Episode ID must be Remotion-compatible (letters, digits, hyphens).');
  if (!episode.title.trim() || !episode.version.trim() || !episode.sourceChapter.reference.trim() || !episode.sourceChapter.revision.trim()) {
    throw new Error('Episode title, version and source reference/revision are required.');
  }
  if (episode.fps !== productionConfig.fps) throw new Error('Phase 1 production uses 30 FPS.');
  frameCount(episode.width, 'Width');
  frameCount(episode.height, 'Height');
  if (!episode.scenes.length) throw new Error('An episode needs at least one scene.');
  episode.assetPins?.forEach(assertAssetPin);
  const sceneIds = new Set<string>();
  let episodeFrom = 0;
  const scenes: ScheduledScene[] = episode.scenes.map(scene => {
    uniqueId(scene.id, sceneIds, 'scene');
    if (scene.location !== undefined) {
      if (getAsset(scene.location).category !== 'background') throw new Error(`Invalid location: ${scene.location}`);
    } else if (scene.shots.some(shot => shot.animation !== undefined)) {
      throw new Error(`React scene requires a background location: ${scene.id}`);
    }
    scene.characters.forEach(characterAssetId);
    volume(scene.settings?.audioVolume);
    if (!scene.shots.length) throw new Error(`Scene has no shots: ${scene.id}`);
    const shotIds = new Set<string>();
    let sceneFrom = 0;
    const shots = scene.shots.map(shot => {
      uniqueId(shot.id, shotIds, 'shot');
      frameCount(shot.durationInFrames, 'Shot duration');
      if(shot.clip){
        if(shot.animation!==undefined)throw Error('Shot must choose clip OR React animation');
        clip(shot.clip,shot.durationInFrames,episodeFrom+sceneFrom);
      }else{
        if (!shot.animation?.trim()) throw new Error(`Shot has no animation reference: ${shot.id}`);
        if (animationIds && !animationIds.includes(shot.animation)) throw new Error(`Missing shot renderer: ${shot.animation}`);
      }
      bounded(shot.videoLayers,shot.durationInFrames,'Video layer');
      for(const layer of shot.videoLayers??[])clip(layer.clip,layer.durationInFrames,episodeFrom+sceneFrom+layer.from,true);
      const camera = shot.camera;
      if (!Object.values(camera).filter(v => typeof v === 'number').every(Number.isFinite) || ('zoom' in camera && camera.zoom <= 0)) {
        throw new Error(`Invalid camera: ${shot.id}`);
      }
      for (const placement of shot.characters) {
        characterAssetId(placement.character);
        if (!scene.characters.includes(placement.character)) throw new Error(`Shot character missing from scene: ${placement.character}`);
        if (![placement.x, placement.y, placement.scale ?? 1].every(Number.isFinite) || (placement.scale ?? 1) <= 0) {
          throw new Error(`Invalid placement: ${placement.character}`);
        }
        if (placement.motion && getAsset(placement.motion).category !== 'animation') throw new Error(`Invalid motion: ${placement.motion}`);
        if (placement.appearance) {
          assertAssetPin(placement.appearance);
          if(getAsset(placement.appearance.id).category!=='character-art') throw new Error('Appearance must reference character artwork.');
        }
      }
      shot.assets?.forEach(getAsset);
      tracks(shot,shot.durationInFrames,episodeFrom+sceneFrom);
      const scheduled = {shot, from: sceneFrom, episodeFrom: episodeFrom + sceneFrom, durationInFrames: shot.durationInFrames};
      sceneFrom += shot.durationInFrames;
      frameCount(sceneFrom, 'Scene duration');
      return scheduled;
    });
    tracks(scene,sceneFrom,episodeFrom);
    const fadeIn=scene.transition?.fadeInFrames??0,fadeOut=scene.transition?.fadeOutFrames??0;
    frameCount(fadeIn,'Fade in',true);frameCount(fadeOut,'Fade out',true);
    if(fadeIn+fadeOut>sceneFrom)throw Error(`Scene fades exceed scene duration: ${scene.id}`);
    const scheduled = {scene, from: episodeFrom, durationInFrames: sceneFrom, shots};
    episodeFrom += sceneFrom;
    frameCount(episodeFrom, 'Episode duration');
    return scheduled;
  });
  tracks(episode,episodeFrom,0);
  for(const hold of silences)for(const sound of sounds){
    if((hold.scope==='all'||sound.voice)&&sound.from<hold.end&&sound.end>hold.from)
      throw Error(`Audio ${sound.id} overlaps intentional silence ${hold.id}`);
  }
  return {episode, scenes, durationInFrames: episodeFrom};
};

/** Select without rewriting IDs, source trims or the clocks of enclosing audio cues. */
export const selectEpisodeWindow = (timeline:EpisodeTimeline, selection:{sceneId:string;shotId?:string}) => {
  const scene=timeline.scenes.find(s=>s.scene.id===selection.sceneId);
  if(!scene)throw Error(`Unknown preview scene: ${selection.sceneId}`);
  const shot=selection.shotId?scene.shots.find(s=>s.shot.id===selection.shotId):undefined;
  if(selection.shotId&&!shot)throw Error(`Unknown preview shot: ${selection.shotId}`);
  return {from:shot?.episodeFrom??scene.from,durationInFrames:shot?.durationInFrames??scene.durationInFrames};
};
