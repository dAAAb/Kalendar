import {execFileSync} from 'node:child_process';
import {mkdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {clips} from '../dist/clips.js';
import {cuts} from '../dist/stills.js';
import {sourceIds} from '../dist/volume2.js';

const [dir,...selection]=process.argv.slice(2);
if (!dir) throw Error('Provide the source directory for the selected episodes');
mkdirSync('dist/clips',{recursive:true});
for (const [name,[episode,start,end]] of Object.entries(clips)) {
  if (selection.length && !selection.includes(name) && !(selection.includes('--new') && episode>=10) && !(selection.includes('--early') && episode<10)) continue;
  const src=join(dir,`EP${episode}_${episode>9?sourceIds[episode-10]:cuts.ids[episode-1]}.mp4`);
  const out=`dist/clips/${name}.mp4`;
  const seconds=+(end-start).toFixed(3);
  execFileSync('ffmpeg',['-nostdin','-v','error','-y','-ss',String(start),'-i',src,'-t',String(seconds),
    '-map','0:v:0','-map','0:a:0','-map_metadata','-1','-map_chapters','-1',
    '-vf','scale=864:486:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','fast','-crf','24',
    '-maxrate','1100k','-bufsize','950k','-g','48','-threads','4',
    '-c:a','aac','-ar','44100','-ac','2','-b:a','80k',
    '-af',`afade=t=in:d=0.065,afade=t=out:st=${seconds-.17}:d=0.17`,
    '-movflags','+faststart',out]);
  console.log(name, seconds+'s',Math.round(statSync(out).size/1024)+' KiB');
}
