import {Video} from '@remotion/media';
import {AbsoluteFill,staticFile,useVideoConfig} from 'remotion';
import {videoAsset,type ClipReference,type VoxelAssetLibrary} from './voxelAssets';

/** Mounted by the owning Shot Sequence, so source trim is applied exactly once. */
export const ClipShot=({clip,durationInFrames,assets}:{clip:ClipReference;durationInFrames:number;assets:VoxelAssetLibrary})=>{
  const {fps,width,height}=useVideoConfig();
  if(fps!==30||width!==1920||height!==1080)throw Error('Clip workflow requires 1920x1080 / 30 FPS');
  if(clip.placeholder!==undefined)return <AbsoluteFill style={{background:'#1d2935',color:'#e3edf2',justifyContent:'center',alignItems:'center',fontFamily:'sans-serif',gap:20}}>
    <div style={{fontSize:25,color:'#e5b876'}}>DEVELOPMENT ONLY · EMPTY VIDEO SLOT</div>
    <div style={{fontSize:42}}>{clip.placeholder}</div>
    <div style={{fontSize:23}}>No Episode 001 footage supplied</div>
  </AbsoluteFill>;
  const asset=videoAsset(clip.assetId,assets);
  return <Video src={staticFile(asset.path)} trimBefore={clip.trimBefore??0} durationInFrames={durationInFrames}
    muted={clip.muted??true} objectFit="contain" style={{width:'100%',height:'100%',opacity:clip.opacity??1}}
    fallbackOffthreadVideoProps={{transparent:asset.alpha??false}}/>;
};
