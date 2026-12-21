// Extract the exact frames from the reference episodes. No generated faces.
// Run from this project root. Pass the directory of EP1_*.mp4 … EP16_*.mp4 (or --new for EP10 onward).
import {writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

const dir=process.argv[2];
if (!dir) throw Error('Pass the directory with the 1280×720 episodes');
import {cuts} from '../dist/stills.js';
import {releases} from '../dist/releases.js';
const ids=cuts.ids.slice(0,9);
const frames={
  // Episode, seconds, crop (x, y, width, optional height).
  actor:[
    [1,16.55,358,0,568],[6,84.92,318,0,590],[2,73.75,448,0,582],[6,35.1,392,0,580],
    [5,27,470,0,650],[5,63,328,0,660],[4,31.26,430,10,408],[8,1.1,0,0,700],
    [9,25.2,0,0,706],[6,82.6,438,0,588],[2,41.2,166,0,590],[4,53,322,0,652],
    [6,51,174,0,570],[3,10.5,96,16,520],[8,103,416,0,608],[1,88.68,614,0,578]
  ],
  skill:[
    [3,43],[7,34.82],[4,103.4],[6,67.2],[5,9.2],[5,78.65],[9,83.3],[8,25.3],
    [8,117.5],[7,30.06],[2,9.1],[4,55],[5,85.2],[9,17],[8,109.3],[1,85]
  ],
  story:[[1,25.15],[2,5],[3,23.5],[4,1.25],[5,17],[5,87.1],[7,109.1],[8,43.1],[9,27.05]],
  hero:[[1,47.10,110,20,702,700],[6,84.92,258,0,700,598],[1,25.05,0,0,1280,720]],
  // Each row corresponds to one exam. Index stays fixed when order is randomized.
  memory:[
    [1,3.3],[1,28.4],[2,29.2],[3,18.7],[1,80.25],[5,79.1],
    [2,31.45],[2,4.6],[6,8.25],[5,6.15],[7,37.1],[9,4.9],
    [3,43.15],[7,97],[9,22.1],[6,47.2],[9,87.2],[3,72.78]
  ]
};
import {takes,sourceIds,primary,storyKeys,memoryKeys} from '../dist/volume2.js';
ids.push(...sourceIds);
const shot=k=>[takes[k][0],takes[k][3]];
frames.actor.push(
  [11,18.96,285,0,544],[15,102.64,350,0,567],[10,11.25,156,0,581],[10,27,384,0,528],
  [11,90.62,385,0,565],[11,96.2,351,0,567],[11,99.2,374,0,523],[16,34.96,136,0,577],
  [16,73.3,432,0,566],[16,3.5,490,0,551],[16,75.75,289,0,520],[16,76.4,643,0,538],
  [10,115.5,235,0,700],[12,35.4,272,0,576],[16,141.35,320,0,550],[16,144.2,238,0,575]
);
frames.skill.push(...primary.map(shot));
frames.skill[20]=[11,90.6];frames.skill[21]=[11,96.26];frames.skill[22]=[11,98.9];
frames.skill[23]=[16,35];frames.skill[24]=[16,38.18];frames.skill[27]=[16,131.2];
frames.story.push(...storyKeys.map(shot));
frames.memory.push(...memoryKeys.map(shot));
frames.memory[23]=[13,57.2]; // Avoid giving away the name printed over the transformation.
let q=30;
for (const episode of releases) {
  for (const card of episode.cards) {
    frames.actor.push([episode.ep,...card.portrait]);
    if(card.frame!==undefined)frames.skill[card.id]=[episode.ep,card.frame];
  }
  for (const question of episode.exam.questions) frames.memory[q++]=[episode.ep,question.frame];
}
frames.take=Object.keys(takes).map(shot);
const meta={ids};
mkdirSync('dist/stills',{recursive:true});
for (const [group,shots] of Object.entries(frames)) {
  meta[group]=shots.map(([episode,time])=>[episode,time]);
  shots.forEach(([ep,time,x=0,y=0,w=1280,h=w===1280?540:w],i)=>{
    const name=group+i;
    if(process.argv.includes('--early')&&ep>9)return;
    if(process.argv.length>3&&!process.argv.slice(3).includes(name)&&!(process.argv.includes('--new')&&ep>=10)&&!(process.argv.includes('--early')&&ep<10))return;
    const width=group==='actor'?456:group==='hero'?w:group==='story'?900:840;
    const bytes=execFileSync('ffmpeg',['-v','error','-ss',String(time),'-i',join(dir,`EP${ep}_${ids[ep-1]}.mp4`),'-an','-vf',`crop=${w}:${h}:${x}:${y},scale=${width}:-2:flags=lanczos`,'-frames:v','1','-f','image2pipe','-c:v','png','-'],{maxBuffer:1024*1024*8});
    execFileSync('cwebp',['-quiet','-q',group==='hero'?'93':'88','-o',`dist/stills/${name}.webp`,'--','-'],{input:bytes});
  });
}
writeFileSync('dist/stills.js','export const cuts = '+JSON.stringify(meta,null,0)+';\n');
