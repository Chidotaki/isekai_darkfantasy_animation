import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {studio} from '../phase34-3/studio.mjs';
import {setupSheets} from './sheet.mjs';
import {library,profiles} from '../../../src/threejs/animation/ekzaFace/performance.mjs';

const dir='out/phase35/';
const yuu='asakura-yuu',kairyu='tachibana-kairyu';
const study=[
  {at:0,expression:'neutral'},
  {at:.64,gaze:{x:.31,y:.03},transition:.18},
  {at:1,expression:'serious',transition:.62},
  {at:2.24,gaze:'center',transition:.21},
  {at:2.41,expression:'neutral',transition:.61},
  {at:3.21,blink:{duration:.19}},
  {at:3.74,gaze:{x:-.34,y:.1},transition:.21},
  {at:4,expression:'soft_smile',transition:.7},
  {at:5.33,gaze:'center',transition:.23},
  {at:5.54,expression:'neutral',transition:.68},
  {at:6.46,blink:{duration:.2}},
  {at:6.99,gaze:{x:.22,y:-.38},transition:.24},
  {at:7.27,expression:'worried',transition:.68},
  {at:8.59,gaze:{x:.1,y:-.12},transition:.21},
  {at:9.03,expression:'neutral',transition:.77},
  {at:9.86,blink:{duration:.21}},
  {at:9.89,gaze:'center',transition:.17}
];

await studio(async({page})=>{
  await page.unrouteAll();
  await page.goto(pathToFileURL(dir+'index.html').href);
  await page.evaluate(()=>window.ready);
  const save=await setupSheets(page,dir);
  // Before the correction E01 rendered identically to V1 at both angles (F01).
  // Use the original material for these historical cells only.
  await save('NEUTRAL_CANDIDATES',{cols:4,w:314,h:300,cells:[
    {name:'Character Design V1',original:true},
    {name:'Phase 35   /   Previous E01',original:true},
    {name:'E04   /   Serious',cues:{expression:'serious'}},
    {name:'E15   /   Determined',cues:{expression:'determined'}},
    {name:'A   /   Relaxed',cues:{controls:{eyeL:1,eyeR:1,browL:.045,browR:.045,angleL:0,angleR:0,
      width:1.86,arch:.03,tension:0,iris:1}}},
    {name:'B   /   Calm and slightly serious',cues:{expression:'neutral'}},
    {name:'C   /   Anime-inspired',cues:{controls:{eyeL:1.13,eyeR:1.13,browL:.065,browR:.065,angleL:-.035,angleR:-.035,
      width:1.48,arch:.08,tension:.035,iris:1.05}}}
  ]});
  const pairs=[];
  for(const [actor,label] of [[yuu,'Yuu'],[kairyu,'Kairyu']]){
    for(const angle of [0,.56])for(const original of [true,false])
      pairs.push({name:label+'   /   '+(original?'Previous E01':'Revised E01'),original,angle,actor});
    await save('UPDATED_'+label.toUpperCase()+'_EXPRESSIONS',{cols:6,id:actor,
      cells:library.map(({id,name})=>({name:id.slice(0,3)+'   /   '+name.replaceAll('_',' '),cues:{expression:name}}))});
  }
  await save('NEUTRAL_BEFORE_AFTER',{cols:4,w:310,h:296,cells:pairs});
  for(const actor of Object.keys(profiles)){
    await page.selectOption('#actor',actor);
    await page.selectOption('#expression','worried');
    await page.locator('#intensity').fill('0');
    await page.selectOption('#gaze','right');
    await page.selectOption('#gaze','forward');
    const screen=()=>page.evaluate(()=>document.querySelector('main canvas').toDataURL());
    const zero=await screen();
    await page.locator('#eyeL').fill('20');
    await page.click('#reset');
    assert((await screen())===zero,'Reset changed the zero-intensity face');
    const count=await page.evaluate(id=>{
      const {draw,expressions}=window.review;
      const frame=cue=>draw(id,cue,0,0,216,210).toDataURL();
      const base=frame({});
      if(base===draw(id,{},0,0,216,210,true).toDataURL())throw Error('Static face at rest');
      let n=0;
      for(const expression in expressions)for(const intensity of [0,.1,.25,.5,.75,1]){
        const same=base===frame({expression,intensity});
        if((intensity===0||expression==='neutral')&&!same)throw Error(expression+' lost E01');
        if(expression!=='neutral'&&intensity===1&&same)throw Error(expression+' missing');
        n++;
      }
      return n;
    },actor);
    console.log(actor,count,'rendered poses');
  }
  if(!process.argv.includes('--film'))return;
  const folder=dir+'NEUTRAL_TRANSITIONS/';
  fs.mkdirSync(folder,{recursive:true});
  for(let i=0;i<330;i++){
    const jpg=await page.evaluate(([id,cues,t])=>window.review.draw(id,cues,t,0,960,600)
      .toDataURL('image/jpeg',.98).split(',')[1],[yuu,study,i/30]);
    fs.writeFileSync(folder+i+'.jpg',Buffer.from(jpg,'base64'));
  }
});
