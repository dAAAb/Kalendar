import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdirSync,writeFileSync,renameSync,readFileSync,existsSync} from 'node:fs';
import {cuts} from '../dist/stills.js';
import {cast,tests} from '../dist/data.js';
import assert from 'node:assert/strict';

export const playlist='PLfeuEOwCMLvY',channel='UCq4IqMdAKWGn1E4VXAl7--A';
export const sourceUrl='https://www.youtube.com/playlist?list='+playlist;
export const folder=(ep,id)=>'materials/sync/EP'+ep+'_'+id;
// Use the day Kalendar publishes an episode, even for a delayed playlist sync.
export const taipeiDay=(now=new Date())=>now.toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
export const read=path=>JSON.parse(readFileSync(path,'utf8'));
export function save(path,data){
  writeFileSync(path+'.tmp',JSON.stringify(data,null,2)+'\n');
  renameSync(path+'.tmp',path);
}
export function number(title){
  const text=String(title).normalize('NFKC').replace(/\s+/g,'').replaceAll('兩','二').replaceAll('〇','零');
  const token=text.match(/第([零一二三四五六七八九十百\d]+)[集話]/)?.[1]||text.match(/(?:EP\.?|#)(\d+)/i)?.[1];
  if(!token)return null;
  if(/^\d+$/.test(token))return Number(token);
  if(!/^[零一二三四五六七八九十百]+$/.test(token))return null;
  let result=0,value=0;
  for(const ch of token){
    const unit=ch==='百'?100:ch==='十'?10:0;
    if(unit){result+=(value||1)*unit;value=0}
    else value=10*value+'零一二三四五六七八九'.indexOf(ch);
  }
  return result+value;
}
export function compare(list,known=cuts.ids){
  assert(list?.id===playlist&&Array.isArray(list.entries)&&list.entries.length,'Playlist read failed or returned no videos');
  const seen=new Set(),byEpisode=new Map(),review=[],ignored=[];
  for(const e of list.entries){
    if(!e?.id||seen.has(e.id))continue;
    seen.add(e.id);
    if(known.includes(e.id))continue;
    const title=String(e.title||''),ep=number(title),record={ep,id:e.id,title,channel:e.channel_id,duration:e.duration};
    if(/預告|花絮|精華|合輯|合集|總集篇|搶先看|幕後|上集回顧|trailer|teaser|\d+\s*[-~～至]\s*\d+\s*集/i.test(title)){
      ignored.push(record);continue;
    }
    if(!/^[a-zA-Z0-9_-]{11}$/.test(e.id)||e.channel_id!==channel||!title.includes('國民派')||!Number.isSafeInteger(ep)||ep<=known.length||
       !Number.isFinite(e.duration)||e.duration<1||['private','premium_only','subscriber_only','needs_auth'].includes(e.availability)||
       (e.live_status&&e.live_status!=='not_live'&&e.live_status!=='was_live')){
      review.push(record);continue;
    }
    if(!byEpisode.has(ep))byEpisode.set(ep,[]);
    byEpisode.get(ep).push(record);
  }
  const missingKnown=known.filter(id=>!seen.has(id));
  const pending=[],waiting=[];
  for(const [n,group] of [...byEpisode].sort(([a],[b])=>a-b)){
    if(group.length>1||review.some(e=>e.ep===n))review.push(...group);
    else if(n===known.length+pending.length+1)pending.push(group[0]);
    else waiting.push(group[0]);
  }
  const next=pending[0];
  return {state:next?'ready':review.length||waiting.length||missingKnown.length?'review':'current',
    playlist,known:known.length,missingKnown,pending,waiting,review,ignored};
}
export function probe(){
  const buffer=execFileSync('yt-dlp',['--ignore-config','--no-cache-dir','--flat-playlist','--socket-timeout','18','--retries','2','--dump-single-json','--skip-download',sourceUrl],{encoding:'utf8',maxBuffer:32*1024*1024,timeout:120000});
  return compare(JSON.parse(buffer));
}
export function scan(){
  const result=probe();
  const next=result.pending[0];
  if(next){
    const dir=folder(next.ep,next.id);
    mkdirSync(dir,{recursive:true});
    const record={...next,playlist,base:cuts.ids,nextCard:cast.length,nextExam:tests.length};
    if(existsSync(dir+'/source.json'))assert.equal(read(dir+'/source.json').id,next.id);
    save(dir+'/source.json',record);
    result.staging=dir;
  }
  return result;
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(scan(),null,2));
