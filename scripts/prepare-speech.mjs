import {readTake,measureSpeech,encodeMono} from './speech-pcm.mjs';
// Local PCM WAV -> 30fps amplitude cues and one 30-second dialogue track.
// Usage: node scripts/prepare-speech.mjs manifest.json [output.wav]
// Manifest: [{actor:'ren',from:142,file:'public/audio/yuu.wav',text:'...'}]
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const local=(p)=>{const target=path.resolve(root,p);if(!target.startsWith(root+path.sep))throw Error('Only project-local paths are supported.');return target;};
if(!process.argv[2])throw Error('Provide a project-relative JSON dialogue manifest.');
const output=process.argv[3]??'public/audio/emotional-dialogue.wav';
if(!local(output).startsWith(path.join(root,'public')+path.sep)||path.extname(output).toLowerCase()!=='.wav')throw Error('Write the mixed WAV inside public/ so Remotion can load it.');
const manifest=JSON.parse(fs.readFileSync(local(process.argv[2]),'utf8').replace(/^\uFEFF/,''));
if(!Array.isArray(manifest)||manifest.length===0)throw Error('The manifest must contain at least one dialogue clip.');
const rate=24000,fps=30,total=rate*30,mix=new Float32Array(total),cues=[];
for(const line of manifest){
  if(!['ren','mira','elias'].includes(line.actor)||!Number.isInteger(line.from)||line.from<0||typeof line.file!=='string')throw Error('Invalid actor, file or start frame.');
  const {samples}=readTake(line.file),frames=Math.ceil(samples.length/(rate/fps)),to=line.from+frames;
  if(to>900)throw Error(`Line exceeds demo: ${line.text}`);
  if(cues.some(c=>line.from<c.to&&to>c.from))throw Error(`Dialogue overlap: ${line.text}`);
  const envelope=measureSpeech(samples);
  cues.push({actor:line.actor,from:line.from,to,text:line.text,envelope});
  for(let i=0;i<samples.length;i++)mix[line.from*800+i]+=samples[i]*.87;
  console.log(`${line.actor}: ${line.from}–${to} (${(samples.length/rate).toFixed(2)}s) ${line.text}`);
}
// Quiet deterministic coach hum; excluded from the mouth envelope.
for(let i=0;i<total;i++){const t=i/rate,fade=Math.min(1,t/1.5,(30-t)/.8);mix[i]+=(Math.sin(t*Math.PI*2*57)*.004+Math.sin(t*Math.PI*2*114)*.002)*fade;}
const wav=encodeMono(mix);
fs.mkdirSync(path.dirname(local(output)),{recursive:true});
fs.writeFileSync(local(output),wav);
fs.mkdirSync(local('out'),{recursive:true});
fs.writeFileSync(local('out/emotional-audio.props.json'),JSON.stringify({audioFile:output.replace(/^public[\\/]/,''),speechCues:cues,audioVolume:1,showDialogue:true},null,2));
