import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {out,read} from './common.mjs';
const {chromium}=await import(pathToFileURL(process.env.EKZA_PLAYWRIGHT??path.resolve('../ekza-studio-lab/node_modules/playwright/index.mjs')));
const browser=await chromium.launch({executablePath:process.env.EKZA_CHROME??'C:/Users/ASUS/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe'});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve(out,'index.html')).href);
 const clips=await page.locator('[data-clip]').all();
 assert.equal(clips.length,34);
 let frames=0;
 for(const clip of clips){
  const name=await clip.getAttribute('data-clip');
  await clip.click();
  await page.waitForFunction(()=>document.querySelector('video').readyState>=2,null,{timeout:5000});
  const n=+(await page.locator('#scrub').getAttribute('max'))+1;
  frames+=n;
  const duration=await page.locator('video').evaluate(v=>v.duration);
  assert(Math.abs(n/30-duration)<.005,name);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#scrub').inputValue(),'1');
 }
 assert.equal(frames,read('summary').frames);
 for(const url of await page.locator('details a').evaluateAll(els=>els.map(a=>a.getAttribute('href'))))assert(fs.existsSync(out+'/'+url));
 assert.deepEqual(errors,[]);
 console.log('Checked',clips.length,'offline clips,',frames,'frames');
}finally{await browser.close()}
