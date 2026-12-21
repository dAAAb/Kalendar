// Finalize only after the Vercel connector has checked the public alias and online tests passed.
import assert from 'node:assert/strict';
import {copyFileSync,existsSync,renameSync,mkdirSync,lstatSync} from 'node:fs';
import {dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {folder,read,save} from './watch.mjs';
import {manifest} from './files.mjs';

const [dir,verifiedId]=process.argv.slice(2);
assert(/^materials\/sync\/EP\d+_[a-zA-Z0-9_-]{11}$/.test(dir)&&/^dpl_[a-zA-Z0-9]+$/.test(verifiedId));
const stage=dir+'/stage',r=read(stage+'/release.json');
assert(dir===folder(r.ep,r.videoId));
assert.deepEqual(manifest(stage+'/dist'),r.files,'Stage changed');
assert.deepEqual(manifest(),r.baseline,'Local site changed since staging');
const backup=dir+'/previous-site';
assert(!existsSync(backup),'Review previous release attempt before reusing stage');
mkdirSync(backup);
renameSync('dist',backup+'/dist');
try {
  renameSync(stage+'/dist','dist');
  execFileSync(process.execPath,['scripts/check.mjs'],{stdio:'inherit'});
  const archive='國民派素材庫-01-'+r.ep+'.zip';
  const source='EP'+r.ep+'_'+r.videoId+'.mp4';
  assert(lstatSync(dir+'/'+source).isFile());
  mkdirSync('materials/episodes',{recursive:true});
  copyFileSync(dir+'/'+source,'materials/episodes/'+source);
  copyFileSync(stage+'/'+archive,archive);
  execFileSync(process.execPath,['scripts/export.mjs'],{stdio:'inherit'});
  save(dir+'/published.json',{ep:r.ep,videoId:r.videoId,deployment:verifiedId,verifiedAt:new Date().toISOString()});
  console.log('Local catalog synchronized to verified deployment',verifiedId);
} catch(e) {
  if(existsSync('dist'))renameSync('dist',stage+'/dist');
  renameSync(backup+'/dist','dist');
  throw e;
}
