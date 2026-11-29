// Read-only metadata inspection; no decoder/model install or whole-file buffering.
const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');
// Reuse the exact Mediabunny already bundled as a dependency of pinned @remotion/media.
const mediaRequire=createRequire(require.resolve('@remotion/media/package.json'));
const {Input,ALL_FORMATS,FilePathSource,EncodedPacketSink}=mediaRequire('mediabunny');
const publicRoot=path.resolve(__dirname,'../public');

// Permit millisecond container quantization, not accumulated drift or VFR.
// Decode order can differ from presentation order (B-frames). Keep at most 64
// pending presentation indices; never buffer payloads or a whole clip's samples.
const createFrameTimingValidator=()=>{
  const tolerance=0.0011, pending=new Set();
  let next=0, count=0;
  return {
    add({timestamp,duration}) {
      const index=Math.round(timestamp*30);
      if(!Number.isFinite(timestamp)||index<0||Math.abs(timestamp-index/30)>tolerance)
        throw Error('Presentation timestamp is off the zero-based 30 FPS grid');
      if(!Number.isFinite(duration)||Math.abs(duration-1/30)>tolerance)
        throw Error('Frame duration differs from 1/30 second');
      if(index<next||pending.has(index))throw Error('Duplicate presentation timestamp');
      pending.add(index);count++;
      while(pending.delete(next))next++;
      if(pending.size>64)throw Error('Missing frames or more than 64 reordered frames');
    },
    finish(durationSeconds) {
      if(!count||pending.size)throw Error('Empty track or missing presentation frames');
      if(Math.abs(durationSeconds-count/30)>tolerance)throw Error('Video track duration differs from its 30 FPS frame count');
      return {constant30Fps:true,frameCount:count,toleranceSeconds:tolerance};
    },
  };
};
const inspectVideoTiming=async(video,durationSeconds)=>{
  const validator=createFrameTimingValidator();
  try {
    for await(const packet of new EncodedPacketSink(video).packets(undefined,undefined,{metadataOnly:true}))validator.add(packet);
    return validator.finish(durationSeconds);
  } catch(error) {
    return {constant30Fps:false,reason:error.message};
  }
};
const inspectMedia=async(relativePath)=>{
  if(typeof relativePath!=='string'||!relativePath||/[\\:?#\x00]/.test(relativePath)||relativePath.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Supply a public-relative local media path');
  const target=fs.realpathSync(path.resolve(publicRoot,relativePath));
  const relative=path.relative(fs.realpathSync(publicRoot),target);
  if(relative.startsWith('..'+path.sep)||relative==='..'||path.isAbsolute(relative)||!fs.statSync(target).isFile())throw Error('Media resolves outside public/');
  const input=new Input({formats:ALL_FORMATS,source:new FilePathSource(target)});
  try{
    const video=await input.getPrimaryVideoTrack();
    const durationSeconds=await (video??input).computeDuration();
    const timing=video?await inspectVideoTiming(video,durationSeconds):undefined;
    return {path:relativePath,durationSeconds,durationInFrames:timing?.constant30Fps?timing.frameCount:Math.ceil(durationSeconds*30-1e-7),
      ...(video?{width:video.displayWidth,height:video.displayHeight,timing}:{} )};
  }finally{input.dispose();}
};
module.exports={inspectMedia,createFrameTimingValidator};
if(require.main===module)inspectMedia(process.argv[2]).then(value=>console.log(JSON.stringify(value,null,2))).catch(error=>{console.error(error.message);process.exitCode=1;});
