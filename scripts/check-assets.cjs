// Read-only local asset preflight. No network requests or asset generation.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(
  fs.readFileSync(filename, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}},
).outputText, filename);
const {assetRegistry, isPublicAssetPath} = require('../src/production/assetRegistry.ts');
const publicRoot = path.resolve(__dirname, '../public');

const checkFileAssets = (registry) => {
  const errors = [], planned = [];
  for (const [id, asset] of Object.entries(registry)) {
    if (asset.source.kind === 'planned') {planned.push(id); continue;}
    if (asset.source.kind !== 'file') continue;
    const file = asset.source.path;
    if (!isPublicAssetPath(file)) {errors.push(`${id}: unsafe public-relative path`); continue;}
    const target = path.resolve(publicRoot, file);
    try {
      // Reject links escaping public/ as well as missing files and directory entries.
      const relative = path.relative(fs.realpathSync(publicRoot), fs.realpathSync(target));
      if (relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) {
        errors.push(`${id}: file resolves outside public/`);
      } else if (!fs.statSync(target).isFile()) errors.push(`${id}: not a file`);
    } catch {errors.push(`${id}: missing or unreadable public/${file}`);}
  }
  return {errors, planned};
};
module.exports = {checkFileAssets};
if (require.main === module) {
  (async()=>{
    const {voxelAssets,validateVoxelAssets}=require('../src/production/voxelAssets.ts');
    const {inspectMedia}=require('./inspect-media.cjs');
    const libraries=[voxelAssets];
    if(process.argv.length>2){
      if(process.argv[2]!=='--props'||process.argv.length!==4)throw Error('Usage: npm run check:assets -- --props project-relative-preview.json');
      const projectRoot=fs.realpathSync(path.resolve(__dirname,'..'));
      const target=fs.realpathSync(path.resolve(projectRoot,process.argv[3]));
      const relative=path.relative(projectRoot,target);
      if(relative.startsWith('..'+path.sep)||relative==='..'||path.isAbsolute(relative))throw Error('Preview props must be inside the project');
      const props=JSON.parse(fs.readFileSync(target,'utf8'));
      if(!props.manifest||props.manifest.kind!=='production')throw Error('Delivery props require a production manifest');
      const assets=props.assets??voxelAssets;
      const {buildTimeline,selectEpisodeWindow}=require('../src/production/timeline.ts');
      selectEpisodeWindow(buildTimeline(props.manifest,[],assets),{sceneId:props.sceneId,shotId:props.shotId||undefined});
      if(assets!==voxelAssets)libraries.push(assets);
    }
    const {errors, planned} = checkFileAssets(assetRegistry);
    for(const assets of libraries){
      validateVoxelAssets(assets);
      const runtime=Object.fromEntries(Object.entries(assets).filter(([,a])=>a.kind!=='editable').map(([id,a])=>[id,{source:{kind:'file',path:a.path}}]));
      errors.push(...checkFileAssets(runtime).errors);
      // Sequential metadata reads only; do not decode/render all clips or buffer an episode.
      if(!errors.length)for(const [id,asset] of Object.entries(assets)){
        if(asset.kind==='editable')continue;
        const measured=await inspectMedia(asset.path);
        if(asset.kind==='audio'&&Math.abs(asset.durationSeconds-measured.durationSeconds)>1/30)errors.push(`${id}: stale measured audio duration`);
        if(asset.kind==='video'){
          if(!measured.timing?.constant30Fps)errors.push(`${id}: incompatible 30 FPS timing: ${measured.timing?.reason??'no video track'}`);
          else if(measured.width!==1920||measured.height!==1080||measured.timing.frameCount!==asset.durationInFrames)errors.push(`${id}: video metadata differs from delivery`);
        }
      }
    }
    for (const error of errors) console.error(error);
    if (planned.length) console.log(`Planned, not render-ready: ${planned.join(', ')}`);
    if (errors.length) process.exitCode = 1;
    else console.log('Passed: registered runtime files exist inside public/; voxel media metadata matches delivered files.');
  })().catch(error=>{console.error(error.message);process.exitCode=1;});
}
