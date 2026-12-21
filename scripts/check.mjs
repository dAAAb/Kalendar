import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { cast, order, tests, scenes, dateKey, sceneFor, draw, shuffled, questionCount } from '../dist/data.js';
import { cuts } from '../dist/stills.js';
import { clips, scenesById } from '../dist/clips.js';
import { entries } from '../dist/archive.js';
import { releases } from '../dist/releases.js';
import { sourceIds } from '../dist/volume2.js';
assert.equal(cast.length,32+releases.reduce((n,r)=>n+r.cards.length,0));
assert.equal(entries.filter(e=>e.ep>=10&&e.ep<=16).length,36);
assert.deepEqual(cuts.ids.slice(9),sourceIds);
for(const {key,ep,group,index,ids,techniques} of entries){
  assert.equal(scenesById[group][index],key);
  assert.ok(ep>0&&ep<=scenes.length&&ids.every(id=>cast[id]));
  for (const [id,clip,title] of techniques) assert.ok(ids.includes(id)&&key===clip&&title);
}
for(let ep=1;ep<=scenes.length;ep++) assert.ok(entries.some(e=>e.ep===ep));
for(const c of cast)assert.ok(entries.find(e=>e.key===scenesById.skill[c.id]).ids.includes(c.id));
assert.equal(new Set(order).size,cast.length);
for(const id of order){
  const c=cast[id];
  assert.ok(c.move && c.name && c.skill && c.bio);
  assert.ok(existsSync('dist/art/c'+id+'.webp'));
}
assert.equal(cuts.memory.length,tests.reduce((n,t)=>n+t.questions.length,0));
for(const t of tests){
  assert.ok(t.name&&t.badge);
  assert.ok(t.questions.length>=questionCount);
  for(const q of t.questions) {
    assert.equal(new Set(q.slice(1,4)).size,3);
    assert.ok(q[4]);
  }
}
for(const g of ['actor','skill','story','hero','memory','take']) cuts[g].forEach(([ep,time],i)=>{
  assert.ok(cuts.ids[ep-1] && time>0);
  assert.equal(readFileSync('dist/stills/'+g+i+'.webp').toString('ascii',8,12),'WEBP');
});
assert.equal(scenesById.skill.length,cast.length);
assert.equal(scenesById.memory.length,cuts.memory.length);
const referenced=new Set();
for(const [group,keys] of Object.entries(scenesById)){
  keys.forEach((key,i)=>{
    const [ep,from,to]=clips[key];
    const [stillEp,frame]=cuts[group][i];
    assert.equal(ep,stillEp,group+i+' should use an image from the same episode');
    assert.ok(frame>=from&&frame<to,group+i+' poster outside clip');
    referenced.add(key);
  });
}
assert.deepEqual([...referenced].sort(),Object.keys(clips).sort());
for(const name of referenced){
  const bytes=readFileSync('dist/clips/'+name+'.mp4');
  assert.equal(bytes.toString('ascii',4,8),'ftyp');
  assert.ok(bytes.indexOf('moov')>0 && bytes.indexOf('moov')<bytes.indexOf('mdat'));
  assert.ok(bytes.includes('avc1')&&bytes.includes('mp4a'));
}
assert.equal(dateKey(new Date(2028,1,29)),'2028-02-29');
assert.equal(sceneFor(new Date(2025,0,1)),(sceneFor(new Date(2024,11,31))+1)%scenes.length);
assert.equal(new Set(shuffled(order)).size,cast.length);
for(let t=0;t<350;t++) {
  const cards={};
  for(let n=0;n<cast.length;n++){
    const ids=draw(true,cards,true);
    assert.equal(new Set(ids).size,3);
    assert.ok(ids.some(i=>cast[i].rank!=='R'));
    assert.ok(Object.keys(cards).length===cast.length||ids.some(i=>!cards[i]));
    for(const i of ids) cards[i]=1;
    assert.equal(draw(false,cards,false).length,1);
  }
  assert.equal(Object.keys(cards).length,cast.length);
}
assert.equal(scenes.length,16+releases.length);
assert.equal(tests.length,5+releases.length);
assert.equal(cuts.ids.length,scenes.length);
assert.equal(cuts.story.length,scenes.length);
assert.equal(referenced.size,60+releases.reduce((n,r)=>n+r.clips.length,0));
assert.equal(cuts.actor.length,cast.length);
assert.equal(new Set(cuts.ids).size,scenes.length);
assert.equal(cast[19].sect,'民眾門');
assert.ok(['letter','errand','guide'].every(key=>referenced.has(key)));
let lastDate='2026-12-21';
for(const r of releases){
  assert.ok(/^\d{4}-\d\d-\d\d$/.test(r.homeDate)&&r.homeDate>=lastDate,'Invalid calendar release date');
  assert.equal(new Date(r.homeDate).toISOString().slice(0,10),r.homeDate);
  lastDate=r.homeDate;
  assert.equal(cuts.ids[r.ep-1],r.videoId);
  assert.ok(r.cards.length&&r.cards.every(c=>cast[c.id].name===c.name&&order.includes(c.id)));
  assert.ok(tests.some(t=>t.episode===r.ep&&cast[t.badgeCard]&&t.questions.length===r.exam.questions.length));
}
for(const page of ['index','film']){
  const entry=readFileSync('dist/'+page+'.html','utf8');
  assert.ok(entry.includes('src="app.js"')&&entry.includes('class="film"')===(page==='film'));
}
console.log(`Verified ${cast.length} cards, ${scenes.length} episodes, ${cuts.memory.length} questions, ${referenced.size} clips and ${350*cast.length} packs.`);
