import assert from 'node:assert/strict';
import {cast,tests,questionCount} from '../dist/data.js';
import {clips} from '../dist/clips.js';

function shape(o,required,extra=''){
  assert(o&&typeof o==='object'&&!Array.isArray(o));
  const needed=required.split(' '),allowed=new Set([...needed,...extra.split(' ').filter(Boolean)]);
  for(const key of needed)assert(Object.hasOwn(o,key),'Missing field '+key);
  for(const key of Object.keys(o))assert(allowed.has(key),'Unexpected field '+key);
}
function copy(...values){
  for(const value of values)assert(typeof value==='string'&&value.length&&value===value.trim()&&
    !/[<>&"\u0000-\u001F]/u.test(value)&&!/^[-+=@]/.test(value),'Use plain text without HTML or formula prefixes');
}
function inside(clip,frame){assert(Number.isFinite(frame)&&frame>=clip.start&&frame<clip.end,'Frame outside '+clip.key)}
function fresh(set,key){assert(!set.has(key),'Duplicate '+key);set.add(key)}
export function validate(data,source,duration){
  shape(data,'ep videoId cover featured title location summary cards clips exam');
  assert.equal(data.ep,source.ep);assert.equal(data.videoId,source.id);
  copy(data.title,data.location,data.summary);
  assert(Array.isArray(data.cards)&&data.cards.length>0,'Provide a character or special scene card');
  assert(Array.isArray(data.clips)&&data.clips.length>0,'Missing scenes');
  const ids=new Set(cast.map(c=>c.id)),names=new Set(cast.map(c=>c.name)),keys=new Set(Object.keys(clips)),map=new Map();
  for(const [i,c] of data.cards.entries()){
    shape(c,'id name sect role move bio skill rank tone clip portrait temporary','frame');
    copy(c.name,c.sect,c.role,c.move,c.bio,c.skill,c.clip);fresh(names,c.name);
    assert.equal(c.id,cast.length+i,'Card IDs must append in order');
    fresh(ids,c.id);
    assert.equal(typeof c.temporary,'boolean');
    assert(['R','SR','SSR'].includes(c.rank)&&['gold','jade','red','rose','sky','teal','violet'].includes(c.tone));
    assert(Array.isArray(c.portrait)&&c.portrait.length===4);
    const [frame,x,y,w]=c.portrait;
    assert(Number.isFinite(frame)&&frame>=0&&frame<duration&&[x,y,w].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&x+w<=1280&&y+w<=720,'Invalid portrait crop');
  }
  for(const c of data.clips){
    shape(c,'key start end frame place title cast moves');
    copy(c.key,c.place,c.title);
    assert(new RegExp('^ep'+data.ep+'_[a-z][a-z0-9_]*$').test(c.key),'Use a unique epN_key');
    fresh(keys,c.key);
    assert([c.start,c.end].every(Number.isFinite)&&c.start>=0&&c.end>c.start&&c.end<=duration,'Invalid clip range');
    inside(c,c.frame);
    assert(Array.isArray(c.cast)&&c.cast.length>0&&new Set(c.cast).size===c.cast.length&&c.cast.every(id=>ids.has(id)));
    assert(Array.isArray(c.moves));
    for(const m of c.moves){
      assert(Array.isArray(m)&&m.length===3&&c.cast.includes(m[0])&&typeof m[2]==='boolean','Invalid move');
      copy(m[1]);
    }
    map.set(c.key,c);
  }
  assert(map.get(data.cover)?.cast.includes(data.featured),'Feature a card from the selected cover scene');
  for(const card of data.cards){
    const clip=map.get(card.clip);
    assert(clip?.cast.includes(card.id),'Missing card scene for '+card.name);
    assert(clip.moves.some(m=>m[0]===card.id&&m[1]===card.move),'List the main move or descriptive action on its scene');
    if(card.frame!==undefined)inside(clip,card.frame);
  }
  const {exam}=data;
  shape(exam,'name badge badgeCard questions');
  copy(exam.name,exam.badge);
  assert(ids.has(exam.badgeCard)&&!tests.some(t=>t.name===exam.name||t.badge===exam.badge));
  assert(Array.isArray(exam.questions)&&exam.questions.length>=questionCount);
  const prompts=new Set(tests.flatMap(t=>t.questions.map(q=>q[0])));
  for(const q of exam.questions){
    shape(q,'prompt answer wrong note clip frame');
    assert(Array.isArray(q.wrong)&&q.wrong.length===2&&new Set([q.answer,...q.wrong]).size===3,'Answers must differ');
    copy(q.prompt,q.answer,...q.wrong,q.note,q.clip);
    fresh(prompts,q.prompt);
    assert(map.has(q.clip),'Missing quiz clip');
    inside(map.get(q.clip),q.frame);
  }
  return data;
}
