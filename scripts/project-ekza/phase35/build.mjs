import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {threeRoot} from '../seamless/fixtures.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),dialogue=process.argv.includes('--dialogue');
const dir=dialogue?'out/dialogue/':'out/phase35/';
fs.mkdirSync(dir,{recursive:true});
const {build}=await import(pathToFileURL(path.resolve(threeRoot,'../esbuild/lib/main.js')));
const {outputFiles}=await build({entryPoints:[here+(dialogue?'dialogue/entry.mjs':'viewer.mjs')],bundle:true,format:'iife',minify:true,write:false,
  nodePaths:[path.resolve(threeRoot,'..')],alias:{three:threeRoot}});
const actors=process.argv.includes('--yuu')?['asakura-yuu']:['asakura-yuu','tachibana-kairyu'];
const models=Object.fromEntries(actors.map(id=>[id,fs.readFileSync('public/assets/ekza-seamless-v2/'+id+'.glb','base64')]));
const html=fs.readFileSync(here+'viewer.html','utf8').replace('/*BUNDLE*/',()=> 'window.models='+JSON.stringify(models)+';'+outputFiles[0].text.replaceAll('</script','<\\/script'));
fs.writeFileSync(dir+'index.html',html);
