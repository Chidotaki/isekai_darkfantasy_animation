import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const dir='out/phase34-4/m14-experiment/';
const ff=process.env.EKZA_FFMPEG??path.resolve('../threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const probe=path.join(path.dirname(ff),'ffprobe.exe');
function encode(folder,name,count){
  for(let i=0;i<count;i++)assert(fs.statSync(dir+folder+'/'+i+'.jpg').size>1000);
  const file='M14-'+name+'.mp4';
  execFileSync(ff,['-v','error','-y','-framerate','30','-i',folder+'/%d.jpg','-frames:v',String(count),
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',file],{cwd:dir});
  const {streams:[stream]}=JSON.parse(execFileSync(probe,['-v','error','-count_frames','-show_entries',
    'stream=nb_read_frames,width,height,r_frame_rate','-of','json',file],{cwd:dir}));
  assert(+stream.nb_read_frames===count&&stream.r_frame_rate==='30/1');
  console.log(file,stream.width,stream.height,count);
}

for(const view of ['Front','Three-quarter','axes']){
  // One authored frame per output frame at normal speed. The slower
  // presentation includes the original evaluated half frames.
  const full=view+'-normal';
  fs.mkdirSync(dir+full,{recursive:true});
  for(let i=0;i<44;i++)fs.copyFileSync(dir+view+'/'+2*i+'.jpg',dir+full+'/'+i+'.jpg');
  encode(full,view,44);
  encode(view,view+'-half',88);
}
encode('clean','clean',44);
