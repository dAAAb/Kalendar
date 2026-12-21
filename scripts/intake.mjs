import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,renameSync,lstatSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {folder,read,channel,playlist,number} from './watch.mjs';
import {cuts} from '../dist/stills.js';
import {cast,tests} from '../dist/data.js';

export function loadSource(dir){
  assert(/^materials\/sync\/EP\d+_[a-zA-Z0-9_-]{11}$/.test(dir),'Use staging directory printed by watch');
  assert(lstatSync(dir).isDirectory());
  const source=read(dir+'/source.json');
  const {ep,id}=source;
  assert.equal(dir,folder(ep,id));
  assert.equal(source.channel,channel);
  assert.equal(source.playlist,playlist);
  assert.equal(number(source.title),ep);
  assert.equal(ep,cuts.ids.length+1);
  assert.deepEqual(source.base,cuts.ids,'Local catalog changed. Scan the playlist again.');
  assert(!cuts.ids.includes(id));
  assert.equal(source.nextCard,cast.length);
  assert.equal(source.nextExam,tests.length);
  return {source,mp4:resolve(dir,'EP'+ep+'_'+id+'.mp4')};
}
export function probeMedia(file){
  assert(lstatSync(file).isFile());
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_type,width,height,pix_fmt','-of','json',file],{encoding:'utf8'}));
  return {...info.streams.find(s=>s.codec_type==='video'),audio:info.streams.some(s=>s.codec_type==='audio'),duration:Number(info.format.duration)};
}
export function checkMovie(file,source){
  const info=probeMedia(file);
  assert(info.audio&&info.width===1280&&info.height===720,'Missing sound or incompatible input resolution');
  assert(info.duration>0&&Math.abs(info.duration-source.duration)<3,'Incomplete source or duration mismatch');
  return info.duration;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=process.argv[2],{source,mp4}=loadSource(dir);
  if(!existsSync(mp4)){
    const raw=resolve(dir,'original.mp4'),part=resolve(dir,'normalizing.mp4');
    if(!existsSync(raw))execFileSync('yt-dlp',['--ignore-config','--no-cache-dir','--no-playlist','--retries','2','--socket-timeout','25',
      '-f','bv*[ext=mp4][height<=1080]+ba[ext=m4a]/b[ext=mp4]/b','--merge-output-format','mp4','--no-overwrites','-o',raw,
      'https://www.youtube.com/watch?v='+source.id],{stdio:'inherit'});
    const {width,height}=probeMedia(raw);
    if(width===1280&&height===720){checkMovie(raw,source);renameSync(raw,mp4)}
    else {
      execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',raw,'-map','0:v:0','-map','0:a:0',
        '-vf','scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1','-c:v','libx264','-crf','18','-c:a','aac','-b:a','160k','-movflags','+faststart',part]);
      checkMovie(part,source);renameSync(part,mp4);
    }
  }
  console.log({mp4,seconds:checkMovie(mp4,source)});
}
