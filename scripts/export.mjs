import {writeFileSync,readFileSync,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {entries,timecode} from '../dist/archive.js';
import {scenes,cast,tests,questionIndex} from '../dist/data.js';
import {scenesById} from '../dist/clips.js';
import {cuts} from '../dist/stills.js';
import {temporaryNames} from '../dist/volume2.js';
import assert from 'node:assert/strict';

const folder='materials/索引';
mkdirSync(folder,{recursive:true});
const list='https://www.youtube.com/playlist?list=PLfeuEOwCMLvY';
const source=ep=>'https://www.youtube.com/watch?v='+cuts.ids[ep-1];
const web='https://guomin-calendar.vercel.app/film.html#episodes/';
const assets=new Set(),documents=[];
function asset(path){
  assert(existsSync('dist/'+path),path);
  assets.add(path);
  return path;
}
const still=(g,i)=>asset('stills/'+g+i+'.webp');
const names=ids=>ids.map(id=>cast[id].name).join('、');
const episodes=scenes.map(([name,location,featured,summary],i)=>({
  ep:i+1,title:name,location,featured,summary,videoId:cuts.ids[i],source:source(i+1),
  page:web+(i+1),poster:still('story',i),posterSecond:cuts.story[i][1],
  scenes:entries.filter(r=>r.ep===i+1).map(r=>r.key)
}));
const cards=cast.map(({quote,...c})=>({
  ...c,classification:c.sect==='特別'?'特別卡':'角色卡',
  naming:c.id===19?'民眾門相關人物，正式身分未明':temporaryNames.includes(c.id)?'依造型或分工暫稱':c.id<16?'原日曆卡名':'劇中稱呼或形象',
  art:asset('art/c'+c.id+'.webp'),portrait:still('actor',c.id),portraitSource:cuts.actor[c.id],
  skillPoster:still('skill',c.id),skillSource:cuts.skill[c.id],main:scenesById.skill[c.id],
  scenes:entries.filter(r=>r.ids.includes(c.id)).map(r=>r.key)
}));
const techniqueRows=entries.flatMap(r=>{
  const rows=r.ep<10?cast.filter(c=>scenesById.skill[c.id]===r.key).map(c=>[c.id,r.key,c.move,0]):r.techniques;
  return rows.map(([id,key,name,explicit])=>({
    id,key,name,caster:cast[id].name,label:r.ep<10?'原日曆設定':explicit?'劇中招式或稱呼':'依場景命名',
    ep:r.ep,start:r.start,end:r.end,file:'clips/'+key+'.mp4'
  }));
});
const shots=entries.map(r=>({
  key:r.key,ep:r.ep,start:r.start,end:r.end,duration:+(r.end-r.start).toFixed(2),title:r.title,
  location:r.place||episodes[r.ep-1].location,ids:r.ids,characters:names(r.ids),
  moves:[...new Set(techniqueRows.filter(m=>m.key===r.key).map(m=>m.name))],
  poster:still(r.group,r.index),posterSecond:cuts[r.group][r.index][1],file:asset('clips/'+r.key+'.mp4'),
  source:source(r.ep)+'&t='+Math.floor(r.start)+'s',page:web+r.ep
}));
const questions=tests.flatMap((exam,i)=>exam.questions.map(([prompt,answer,b,c,note],j)=>{
  const id=questionIndex(i,j),key=scenesById.memory[id],clip=shots.find(s=>s.key===key);
  return {id,exam:exam.name,badge:exam.badge,prompt,answer,distractors:[b,c],note,ep:clip.ep,key,
    poster:still('memory',id),posterSecond:cuts.memory[id][1],file:clip.file};
}));
assert(episodes.every(e=>e.scenes.length));
assert(cards.every(c=>c.scenes.includes(c.main)));
assert(techniqueRows.every(m=>shots.find(s=>s.key===m.key).ids.includes(m.id)));
const index={version:1,series:'我竟然重生在國民派！？',playlist:list,episodes,cards,moves:techniqueRows,scenes:shots,questions};
function write(name,data){
  writeFileSync(folder+'/'+name,data);
  documents.push(name);
}
function csv(name,header,rows){
  const wrap=v=>'"'+String(Array.isArray(v)?v.join('、'):v??'').replaceAll('"','""')+'"';
  write(name+'.csv','\ufeff'+[header,...rows].map(row=>row.map(wrap).join(',')).join('\r\n')+'\r\n');
}
write('國民派資料庫.json',JSON.stringify(index,null,2)+'\n');
csv('01 分集',['集數','日曆集名','地點','提要','焦點卡','片段數','片段代號','原劇網址','站內回顧','封面','封面秒數'],
  episodes.map(e=>[e.ep,e.title,e.location,e.summary,cast[e.featured].name,e.scenes.length,e.scenes,e.source,e.page,e.poster,e.posterSecond]));
csv('02 角色與特別卡',['卡號','名稱','類別','名稱依據','門派','定位','稀有度','收錄集數','人物簡介','主招或場景','招式說明','主要片段','相關片段','Q 版圖','寫實圖','取圖集數','取圖秒數','招式圖'],
  cards.map(c=>[c.id,c.name,c.classification,c.naming,c.sect,c.role,c.rank,c.chapter,c.bio,c.move,c.skill,c.main,c.scenes,c.art,c.portrait,...c.portraitSource,c.skillPoster]));
csv('03 招式',['集數','卡號','使用者','招式或動作','命名依據','片段代號','起始秒','結束秒','影片'],
  techniqueRows.map(m=>[m.ep,m.id,m.caster,m.name,m.label,m.key,m.start,m.end,m.file]));
csv('04 場景',['集數','代號','場景','地點','相關角色','相關招式','起始秒','結束秒','片長秒','劇照秒數','劇照','影片','原劇定位','站內回顧'],
  shots.map(s=>[s.ep,s.key,s.title,s.location,s.characters,s.moves,s.start,s.end,s.duration,s.posterSecond,s.poster,s.file,s.source,s.page]));
csv('05 題庫',['題號','科目','徽章','題幹','正解','干擾選項一','干擾選項二','解說','集數','片段代號','劇照','影片'],
  questions.map(q=>[q.id,q.exam,q.badge,q.prompt,q.answer,...q.distractors,q.note,q.ep,q.key,q.poster,q.file]));
write('讀我.txt',`國民派 Calendar 素材庫　｜　第 1–${episodes.length} 集

解壓縮後以瀏覽器開啟「場景索引.html」。可以依集數、人物、招式搜尋，再點劇照播放片段。
五份 UTF-8 CSV 可用試算表開啟。國民派資料庫.json 可供網站或剪輯工具匯入。
原劇播放清單　${list}

片段代號 key 可串接場景、招式、角色與題目。所有圖檔和影片路徑皆相對於解壓縮後的根目錄。
卡號與題號從 0 起算，集數從 1 起算。起訖時間與劇照位置皆為原影片的秒數。portraitSource、skillSource 依序為集數與秒數。
收錄集數是該卡的代表章節，不一定是角色首次登場。場景標題與日曆集名為編輯摘要。
角色未在畫面中明示姓名時，依外觀或隊伍分工暫稱。招式表列明劇中用語、場景命名與原日曆設定。合擊招式會按使用者列出多筆。
Q 版為配套插圖。寫實畫面與 ${shots.length} 段回顧取自《我竟然重生在國民派！？》。素材包僅含精選片段，未收錄完整原片。
`);
const tiles=shots.map(s=>`<article data-ep="${s.ep}" data-filter="${s.key} ${s.ids.map(id=>cast[id].sect).join(" ")} ${episodes[s.ep-1].summary} ${episodes[s.ep-1].title} ${s.location} ${s.characters} ${s.moves.join(' ')} ${s.title}">
<button data-video="${s.file}"><img loading="lazy" src="${s.poster}" alt=""><small>第 ${s.ep} 集　${timecode(s.start)} – ${timecode(s.end)}</small>
<strong>▶　${s.title}</strong></button>
<p>${s.characters}</p><p>${s.moves.join('、')||s.location}</p><a href="${s.poster}">劇照</a>　<a href="${s.file}">影片</a>　<a href="${s.source}">原劇</a></article>`).join('\n');
write('場景索引.html',`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>國民派｜場景索引</title><style>
*{box-sizing:border-box}body{max-width:1140px;margin:auto;padding:20px;background:#101e2b;color:#fff6df;font:16px/1.6 system-ui}
h1{font-size:1.7rem}a,small{color:#ffda97}p{color:#e0ebf1;font-size:.92rem;margin:.3rem 0}
header{display:flex;align-items:center;gap:10px;flex-wrap:wrap;position:sticky;top:0;background:#101e2bf5;padding:10px 0}
input,select,button{font:inherit;cursor:pointer;color:inherit;border:none}input,select,article{border-radius:12px;background:#203647;padding:.8rem}input{flex:1;min-width:145px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:17px;margin:12px 0}button{width:100%;text-align:left;padding:0;background:transparent}
img,video{width:100%;display:block;margin-bottom:10px;border-radius:8px}strong{display:block;font-size:1.18rem}dialog{background:#172d40;color:white;width:min(95%,880px);border:0;border-radius:14px}
dialog::backdrop{background:#000c}dialog button{text-align:right;padding:0 0 10px}article a{font-size:.9rem}
</style><h1>國民派　場景索引</h1><header><select aria-label="選擇集數"><option value="">全 ${episodes.length} 集</option>${episodes.map(e=>`<option value="${e.ep}">第 ${e.ep} 集　${e.title}</option>`).reverse().join('')}</select>
<input type="search" placeholder="搜尋角色、招式或地點" aria-label="搜尋"><span aria-live="polite">${shots.length} 段</span></header>
<main>${tiles}</main><dialog><button>關閉　✕</button><video controls playsinline></video></dialog>
<script>
const find=q=>document.querySelector(q),d=find('dialog'),v=find('video'),ep=find('select'),search=find('input');
function filter(){let n=0;for(const el of document.querySelectorAll('article')){el.hidden=!!(ep.value&&el.dataset.ep!==ep.value)||!el.dataset.filter.includes(search.value.trim());if(!el.hidden)n++}find('span').textContent=n+' 段';scrollTo(0,0)}
ep.onchange=search.oninput=filter;
for(const b of document.querySelectorAll('article button'))b.onclick=()=>{d.showModal();v.src=b.dataset.video;v.play().catch(()=>{})};
find('dialog button').onclick=()=>d.close();d.onclose=()=>{v.pause();v.removeAttribute('src');v.load()};
</script></html>`);
execFileSync('python3',['-c',`from zipfile import ZipFile
import json,sys
manifest=json.load(sys.stdin)
with ZipFile('國民派素材庫-01-${episodes.length}.zip','w') as bundle:
    for name in manifest['documents']:bundle.write('materials/索引/'+name,name)
    for name in manifest['assets']:bundle.write('dist/'+name,name)
with ZipFile('國民派素材庫-01-${episodes.length}.zip') as bundle:
    assert bundle.testzip() is None
    assert len([f for f in bundle.namelist() if f.endswith('.mp4')])==${shots.length}
`],{input:JSON.stringify({documents,assets:[...assets]})});
console.log('Verified ZIP',documents.length,'documents,',assets.size,'assets,',techniqueRows.length,'move links');

// The ZIP has its own relative assets. Also support opening the working copy directly.
const viewer=folder+'/場景索引.html';
writeFileSync(viewer,readFileSync(viewer,'utf8').replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="../../dist/">'));
