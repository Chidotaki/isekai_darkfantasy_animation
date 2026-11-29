import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {EpisodeComposition} from '../production/EpisodeComposition';
import {buildTimeline} from '../production/timeline';
import {narrationCue,toTtsText} from '../production/narration';
import type {AnimationRegistry,EpisodeManifest} from '../production/episodeTypes';
import {voxelAssets} from '../production/voxelAssets';

export type VoxelPreviewProps={videoAssetId:string;narrationAssetId:string};
const displayText='Kiểm tra phụ đề: Asakura Yuu — nội dung thử nghiệm, không thuộc tập phim.';
const SilentProbe=()=>{
  const frame=useCurrentFrame();
  return <AbsoluteFill style={{background:'#23332f',color:'#e6eeda',fontFamily:'Arial',justifyContent:'center',alignItems:'center',gap:22}}>
    <div style={{fontSize:40}}>React shot retained · silent action hold</div>
    <div style={{fontSize:24}}>Development-only clock: {frame} / 119</div>
  </AbsoluteFill>;
};
export const voxelPreviewAnimations:AnimationRegistry={'silent-probe':SilentProbe};
export const createVoxelPreviewManifest=({videoAssetId,narrationAssetId}:VoxelPreviewProps):EpisodeManifest=>({
  id:'VoxelPipelineTest',title:'DEVELOPMENT ONLY — voxel clip pipeline',kind:'development',version:'0.1.0',
  sourceChapter:{reference:'none-technical-fixture',revision:'none'},width:1920,height:1080,fps:30,
  audio:narrationAssetId?[narrationCue({id:'dev-voice-01',mediaId:narrationAssetId,from:15,displayText},voxelAssets)]:[],
  subtitles:narrationAssetId?[]:[{id:'dev-subtitle-01',from:15,durationInFrames:90,text:displayText}],
  silentIntervals:[{id:'dev-silent-action-01',from:120,durationInFrames:60,scope:'all'}],
  scenes:[
    {id:'dev-scene-01',location:'background.bus',characters:[],shots:[
      {id:'dev-shot-01',durationInFrames:60,camera:{x:960,y:540,zoom:1},characters:[],
        clip:videoAssetId?{assetId:videoAssetId,trimBefore:0,muted:true}:{placeholder:'Shot A · frames 0–59'}},
      {id:'dev-shot-02',durationInFrames:60,camera:{x:960,y:540,zoom:1},characters:[],
        clip:videoAssetId?{assetId:videoAssetId,trimBefore:60,muted:true}:{placeholder:'Shot B · source trim 60 frames when supplied'}},
    ]},
    {id:'dev-scene-02',location:'background.hall',characters:[],transition:{fadeInFrames:8,fadeOutFrames:8},shots:[
      {id:'dev-shot-03',durationInFrames:120,camera:{x:960,y:540,zoom:1},characters:[],animation:'silent-probe'},
    ]},
  ],
});

const SlotStatus=({narrationAssetId}:{narrationAssetId:string})=>{
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  return <div style={{position:'absolute',left:60,top:50,right:60,color:'#e4edf2',fontFamily:'Arial',fontSize:25,lineHeight:1.7}}>
    <div style={{fontSize:33}}>VOXEL PIPELINE · TECHNICAL PREVIEW ONLY</div>
    <div>Narration slot: {narrationAssetId||'EMPTY — no WAV supplied; no synthesized or fake voice'}</div>
    <div>{frame>=4*fps&&frame<6*fps?'INTENTIONAL SILENCE · no audio, no subtitles':'Narration/subtitle clock spans visual cuts'}</div>
    <div style={{fontSize:19,color:'#aabcc8'}}>TTS input only: {toTtsText('Asakura Yuu')} · subtitles retain Asakura Yuu</div>
  </div>;
};
export const VoxelPipelineTest=(props:VoxelPreviewProps)=>{
  const timeline=buildTimeline(createVoxelPreviewManifest(props),Object.keys(voxelPreviewAnimations));
  return <><EpisodeComposition timeline={timeline} animations={voxelPreviewAnimations}/><SlotStatus narrationAssetId={props.narrationAssetId}/></>;
};
