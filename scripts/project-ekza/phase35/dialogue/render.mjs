import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {studio} from '../../phase34-3/studio.mjs';
import assert from 'node:assert/strict';

const dir='out/dialogue/',final=process.argv.includes('--final'),preview=process.argv.includes('--preview');
const folder=dir+(final?'final/':preview?'preview/':'checks/');
fs.mkdirSync(folder,{recursive:true});
await studio(async({page})=>{
  await page.unrouteAll();
  await page.goto(pathToFileURL(dir+'index.html').href);
  const speech=JSON.parse(fs.readFileSync(dir+'timing.json'));
  await page.evaluate(async cues=>{window.shot=await window.dialogue(cues)},speech);
  const shot=t=>page.evaluate(([t,w,h])=>window.shot(t,w,h),[t,final?1280:640,final?720:360]);
  const before=await shot(4.4);await shot(13.2);
  assert(before===await shot(4.4),'Non-deterministic seek');
  const frames=final?450:preview?180:0;
  const list=frames?Array.from({length:frames},(_,i)=>i):[0,46,79,97,110,141,147,173,180,206,219,253,278,307,345,368,405,442];
  for(const i of list){
    const jpg=await shot((preview?75+i:i)/30);
    fs.writeFileSync(folder+i+'.jpg',Buffer.from(jpg,'base64'));
    if(i%60===59)console.log(i+1);
  }
});
