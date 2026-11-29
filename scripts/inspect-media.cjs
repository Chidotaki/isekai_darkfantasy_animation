// Read-only metadata inspection; no decoder/model install or whole-file buffering.
const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');
// Reuse the exact Mediabunny already bundled as a dependency of pinned @remotion/media.
const mediaRequire=createRequire(require.resolve('@remotion/media/package.json'));
const {Input,ALL_FORMATS,FilePathSource}=mediaRequire('mediabunny');
const publicRoot=path.resolve(__dirname,'../public');
const inspectMedia=async(relativePath)=>{
  if(typeof relativePath!=='string'||!relativePath||/[\\:?#\x00]/.test(relativePath)||relativePath.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Supply a public-relative local media path');
  const target=fs.realpathSync(path.resolve(publicRoot,relativePath));
  const relative=path.relative(fs.realpathSync(publicRoot),target);
  if(relative.startsWith('..'+path.sep)||relative==='..'||path.isAbsolute(relative)||!fs.statSync(target).isFile())throw Error('Media resolves outside public/');
  const input=new Input({formats:ALL_FORMATS,source:new FilePathSource(target)});
  try{
    const durationSeconds=await input.computeDuration();
    const video=await input.getPrimaryVideoTrack();
    return {path:relativePath,durationSeconds,durationInFrames:Math.ceil(durationSeconds*30-1e-7),
      ...(video?{width:video.displayWidth,height:video.displayHeight,averageFps:(await video.computePacketStats()).averagePacketRate}:{})};
  }finally{input.dispose();}
};
module.exports={inspectMedia};
if(require.main===module)inspectMedia(process.argv[2]).then(value=>console.log(JSON.stringify(value,null,2))).catch(error=>{console.error(error.message);process.exitCode=1;});
