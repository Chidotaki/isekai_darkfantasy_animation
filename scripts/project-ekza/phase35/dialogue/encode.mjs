import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const cwd='out/dialogue/',preview=process.argv.includes('--preview');
const ff=process.env.EKZA_FFMPEG??path.resolve('../threejs-voxel-poc/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const probe=path.join(path.dirname(ff),'ffprobe.exe');
const name=preview?'FACIAL_HEAD_PREVIEW.mp4':'YUU_KAIRYU_DIALOGUE.mp4';
const duration=preview?6:15;
execFileSync(ff,['-v','error','-y','-framerate','30','-i',(preview?'preview':'final')+'/%d.jpg',
  '-ss',preview?'2.5':'0','-i','mix.wav','-t',String(duration),
  '-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-c:a','aac','-b:a','128k','-movflags','+faststart',name],{cwd});
const {streams}=JSON.parse(execFileSync(probe,['-v','error','-count_frames','-show_entries',
  'stream=codec_type,nb_read_frames,width,height,duration,r_frame_rate,sample_rate','-of','json',name],{cwd}));
console.log(name,streams);
const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio');
assert(+video.nb_read_frames===duration*30&&video.r_frame_rate==='30/1');
assert(Math.abs(+audio.duration-duration)<.05&&audio.nb_read_frames>0);
