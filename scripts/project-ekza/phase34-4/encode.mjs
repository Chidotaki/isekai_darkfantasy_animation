import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const correction=process.argv.includes('--correct');
const dir=correction?'out/phase34-4/corrected':'out/phase34-4/review';
const ff=process.env.EKZA_FFMPEG??path.resolve('../threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const probe=path.join(path.dirname(ff),'ffprobe.exe');
const count=Math.round((correction?60:30)*JSON.parse(fs.readFileSync(dir+'/demo.json')).seconds);
assert(count>0&&count<=1800);
for(const [name,n] of Object.entries(correction?{WALK_BEFORE_AFTER:174,M14_BEFORE_AFTER:88,M14_CLOSEUP_SLOW:88,wide:count,side:count}:{M03:29,M04:20,M14:44,wide:count,side:count})){
 const fps=correction&&name!=='M14_CLOSEUP_SLOW'?60:30;
 if(process.argv.length>(correction?3:2)&&!process.argv.slice(2).includes(name))continue;
 for(let i=0;i<n;i++)assert(fs.statSync(dir+'/'+name+'/'+i+'.jpg').size>1000);
 const file=name+'.mp4';
 execFileSync(ff,['-v','error','-y','-framerate',String(fps),'-i',name+'/%d.jpg','-frames:v',String(n),'-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',file],{cwd:dir});
 const data=JSON.parse(execFileSync(probe,['-v','error','-count_frames','-show_entries','stream=nb_read_frames,width,height,r_frame_rate','-of','json',file],{cwd:dir}));
 const s=data.streams[0];assert(+s.nb_read_frames===n&&s.r_frame_rate===fps+'/1');
 console.log(name,s.width,s.height,n);
}
