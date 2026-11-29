import {AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ReactNode} from 'react';
import {Audio} from '@remotion/media';
import {buildTimeline} from './timeline';
import type {AnimationRegistry, AudioCue, EpisodeManifest, EpisodeTimeline} from './episodeTypes';
import {resolveAudio} from './narration';
import {ClipShot} from './ClipShot';
import {SubtitleOverlay} from './SubtitleOverlay';
import {voxelAssets,type VoxelAssetLibrary} from './voxelAssets';

const AudioCues = ({cues = [], gain,assets}: {cues?: readonly AudioCue[]; gain: number;assets:VoxelAssetLibrary}) => <>
  {cues.map(cue => <Audio key={cue.id} name={cue.id}
    src={staticFile(resolveAudio(cue,assets).path)} from={cue.from}
    durationInFrames={cue.durationInFrames} trimBefore={cue.trimBefore ?? 0}
    volume={(cue.volume ?? 1) * gain} />)}
  <SubtitleOverlay cues={cues.filter(cue=>cue.subtitle).map(cue=>({...cue,text:cue.subtitle!}))}/>
</>;

const SceneFade=({duration,fadeIn=0,fadeOut=0,children}:{duration:number;fadeIn?:number;fadeOut?:number;children:ReactNode})=>{
  const frame=useCurrentFrame();
  const opacity=Math.min(1,fadeIn?frame/fadeIn:1,fadeOut?(duration-1-frame)/fadeOut:1);
  return <AbsoluteFill style={{opacity:Math.max(0,opacity)}}>{children}</AbsoluteFill>;
};

/** Only leaf renderers subscribe to useCurrentFrame(); this shell has no animation clock. */
export const EpisodeComposition = ({timeline, animations,assets=voxelAssets,window}: {
  timeline: EpisodeTimeline; animations: AnimationRegistry;
  assets?:VoxelAssetLibrary;window?:{from:number;durationInFrames:number};
}) => {
  const config = useVideoConfig();
  const episode = timeline.episode;
  if (config.fps !== episode.fps || config.width !== episode.width || config.height !== episode.height || config.durationInFrames !== (window?.durationInFrames??timeline.durationInFrames)) {
    throw new Error(`Composition metadata does not match the timeline: ${episode.id}`);
  }
  return <AbsoluteFill style={{backgroundColor:'#000'}}><Sequence name="Episode clock" from={-(window?.from??0)} durationInFrames={timeline.durationInFrames}>
    {timeline.scenes.map(scheduled => <Sequence key={scheduled.scene.id}
      name={scheduled.scene.id} from={scheduled.from} durationInFrames={scheduled.durationInFrames}>
      <AbsoluteFill style={{backgroundColor: scheduled.scene.settings?.backgroundColor ?? '#101e28'}}>
        <SceneFade duration={scheduled.durationInFrames} fadeIn={scheduled.scene.transition?.fadeInFrames} fadeOut={scheduled.scene.transition?.fadeOutFrames}>
        {scheduled.shots.map(item => {
          const Renderer = item.shot.animation?animations[item.shot.animation]:undefined;
          if (!item.shot.clip&&!Renderer) throw new Error(`Missing shot renderer: ${item.shot.animation}`);
          return <Sequence key={item.shot.id} name={item.shot.id} from={item.from} durationInFrames={item.durationInFrames}>
            {item.shot.clip?<ClipShot clip={item.shot.clip} durationInFrames={item.durationInFrames} assets={assets}/>
              :Renderer&&<Renderer scene={scheduled.scene} shot={item.shot} sceneStart={scheduled.from}
                shotStart={item.from} episodeStart={item.episodeFrom}/>}
            {item.shot.videoLayers?.map(layer=><Sequence key={layer.id} name={layer.id} from={layer.from} durationInFrames={layer.durationInFrames}>
              <ClipShot clip={layer.clip} durationInFrames={layer.durationInFrames} assets={assets}/>
            </Sequence>)}
          </Sequence>;
        })}
        </SceneFade>
        {scheduled.shots.map(item=><Sequence key={item.shot.id} from={item.from} durationInFrames={item.durationInFrames} name={`${item.shot.id} cues`}>
          <AudioCues cues={item.shot.audio} assets={assets} gain={scheduled.scene.settings?.audioVolume??1}/>
          <SubtitleOverlay cues={item.shot.subtitles}/>
        </Sequence>)}
        <AudioCues cues={scheduled.scene.audio} assets={assets} gain={scheduled.scene.settings?.audioVolume ?? 1}/>
        <SubtitleOverlay cues={scheduled.scene.subtitles}/>
      </AbsoluteFill>
    </Sequence>)}
    <AudioCues cues={episode.audio} assets={assets} gain={1}/>
    <SubtitleOverlay cues={episode.subtitles}/>
  </Sequence></AbsoluteFill>;
};

/** Call once at module scope. Keep components out of serialized Remotion defaultProps. */
export const defineEpisode = (manifest: EpisodeManifest, animations: AnimationRegistry,assets:VoxelAssetLibrary=voxelAssets) => {
  const timeline = buildTimeline(manifest, Object.keys(animations),assets);
  const Component = () => <EpisodeComposition timeline={timeline} animations={animations} assets={assets}/>;
  return {manifest, timeline, Component};
};
export type EpisodeDefinition = ReturnType<typeof defineEpisode>;

/** Negative outer offset preserves source trims and narration crossing the selected cut. */
export const defineEpisodePreview=(manifest:EpisodeManifest,animations:AnimationRegistry,selection:{sceneId:string;shotId?:string},assets:VoxelAssetLibrary=voxelAssets)=>{
  const timeline=buildTimeline(manifest,Object.keys(animations),assets);
  const scene=timeline.scenes.find(s=>s.scene.id===selection.sceneId);
  if(!scene)throw Error(`Unknown preview scene: ${selection.sceneId}`);
  const shot=selection.shotId?scene.shots.find(s=>s.shot.id===selection.shotId):undefined;
  if(selection.shotId&&!shot)throw Error(`Unknown preview shot: ${selection.shotId}`);
  const window={from:shot?.episodeFrom??scene.from,durationInFrames:shot?.durationInFrames??scene.durationInFrames};
  const Component=()=> <EpisodeComposition timeline={timeline} animations={animations} assets={assets} window={window}/>;
  return {Component,durationInFrames:window.durationInFrames};
};
