import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const cwd='out/phase35/';
const ff=process.env.EKZA_FFMPEG??path.resolve('../threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const probe=path.join(path.dirname(ff),'ffprobe.exe');
const clips=process.argv.includes('--neutral')?{NEUTRAL_TRANSITIONS:330}:{FACE_ACTING_DEMO:360,BODY_FACE_COMPOSITION:145};
for(const [name,n] of Object.entries(clips)){
  for(let i=0;i<n;i++)assert(fs.statSync(cwd+name+'/'+i+'.jpg').size>1000);
  const file=name+'.mp4';
  execFileSync(ff,['-v','error','-y','-framerate','30','-i',name+'/%d.jpg','-frames:v',String(n),
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',file],{cwd});
  const {streams:[stream]}=JSON.parse(execFileSync(probe,['-v','error','-count_frames','-show_entries',
    'stream=nb_read_frames,width,height,r_frame_rate','-of','json',file],{cwd}));
  assert(+stream.nb_read_frames===n&&stream.r_frame_rate==='30/1');
  console.log(file,stream.width,stream.height,n);
}
