import fs from 'node:fs';
import {readTake,measureSpeech,encodeMono} from '../../../speech-pcm.mjs';

const json=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const mix=new Float32Array(15*24000),speech=[];
for(const {file,from,actor,text,vowels} of json(new URL('takes.json',import.meta.url))){
  const {samples,trim}=readTake(file),envelope=measureSpeech(samples);
  const to=from+envelope.length;
  if(!Number.isInteger(from)||from<0||to>450||speech.some(c=>from<c.to&&to>c.from))throw Error('Check cue bounds');
  const peak=samples.reduce((a,x)=>Math.max(a,Math.abs(x)),0);
  if(peak<.01)throw Error('Silent take');
  const gain=Math.min(3,.78/peak);
  for(let i=0;i<samples.length;i++)mix[from*800+i]=samples[i]*gain;
  const markers=fs.existsSync(file+'.json')?json(file+'.json'):[];
  if(markers.length&&(markers.length!==vowels?.length||/[^aeou]/.test(vowels)))throw Error('Check word cues against take');
  const words=markers.map(({at,word},i)=>({at:at-trim,vowel:vowels[i],closed:/^[mbp]/i.test(word)}));
  speech.push({actor,from,to,text,words,envelope});
  console.log(actor,from/30,to/30,words.length,'word markers');
}
fs.writeFileSync('out/dialogue/mix.wav',encodeMono(mix));
fs.writeFileSync('out/dialogue/timing.json',JSON.stringify(speech));
