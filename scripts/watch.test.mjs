import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cuts} from '../dist/stills.js';
import {channel,playlist,number,compare,taipeiDay} from './watch.mjs';
import {validate} from './validate.mjs';
import {cast} from '../dist/data.js';
const known=cuts.ids.slice(0,16);
const trial=cuts.ids.length+1,clipKey='ep'+trial+'_validation_only';
const row=(ep,id='T'+String(ep).padStart(10,'0'))=>({id,title:'《我竟然重生在國民派！？》第'+ep+'集',channel_id:channel,duration:153});
const initial=known.map((id,i)=>row(i+1,id));
const check=(...arr)=>compare({id:playlist,entries:[...initial,...arr].reverse()},known);
test('the release date rolls over at Taipei midnight regardless of build machine timezone',()=>{
  assert.equal(taipeiDay(new Date('2026-12-31T15:59:59Z')),'2026-12-31');
  assert.equal(taipeiDay(new Date('2026-12-31T16:00:00Z')),'2027-01-01');
});
test('Chinese and Arabic episode numbers',()=>{
  for(const [title,id] of [['第十集',10],['第 十七 集',17],['第二十六集',26],['第１００集',100],['第一百零九集',109],['EP.17',17]])assert.equal(number(title),id);
});
test('No duplicate on reorder, repeats, or title edit',()=>{
  assert.equal(check({...initial[0],title:'名稱調整'}).state,'current');
  assert.deepEqual(check(row(18),row(17),row(17)).pending.map(e=>e.ep),[17,18]);
  assert.equal(compare({id:playlist,entries:[...initial,row(17)]},[...known,row(17).id]).state,'current');
});
test('Reject trailers, conflicting or untrusted sources, and numbering gaps',()=>{
  for(const entry of [{...row(17),title:row(17).title+'預告'}, {...row(17),channel_id:'other'},row(18),{...row(17),availability:'private'},row(1)]){
    assert.equal(check(entry).pending.length,0);
  }
  assert.equal(check(row(17),row(17,'T000000001X')).review.length,2);
  assert.equal(check(row(17),row(19)).waiting[0].ep,19);
  assert.throws(()=>compare(null,known));assert.throws(()=>compare({id:playlist,entries:[]},known));
  assert.equal(compare({id:playlist,entries:initial.slice(1)},known).missingKnown[0],known[0]);
});
test('Reject unsafe text, missing scenes, duplicate options and broken card IDs',()=>{
  const id='T0000000017',ep=trial;
  for(const change of [r=>r.title='<script>',r=>r.exam.questions[0].wrong[0]=r.exam.questions[0].answer,
    r=>r.cards[0].id=0,r=>r.cards[0].clip='ghost',r=>r.clips[0].end=999,r=>r.clips[0].key='../key',
    r=>r.exam.questions[0].frame=93,r=>r.clips[0].moves[0][0]=999]){
    const r=fixture();change(r);assert.throws(()=>validate(r,{id,ep},153));
  }
});
function fixture(){
  const card=cast.length;
  return {ep:trial,videoId:'T0000000017',cover:clipKey,featured:card,title:'測試',location:'山林',summary:'測試內容',
  cards:[{id:card,name:'測試卡',sect:'民眾門',role:'測試',move:'問路',bio:'測試',skill:'測試',rank:'R',tone:'teal',clip:clipKey,portrait:[27,384,0,528],temporary:true}],
  clips:[{key:clipKey,start:24,end:30,frame:27,title:'問路',place:'山林',cast:[0,card],moves:[[card,'問路',false]]}],
  exam:{name:'測試',badge:'測試',badgeCard:card,questions:Array.from({length:4},(_,i)=>({prompt:'測驗'+i,answer:'甲',wrong:['乙','丙'],note:'測試',clip:clipKey,frame:26+i*.5}))}};
}
test('Accept a complete isolated record',()=>assert.equal(validate(fixture(),{id:'T0000000017',ep:trial},153).ep,trial));
