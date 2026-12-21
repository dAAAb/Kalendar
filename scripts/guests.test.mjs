import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {cast,dateKey} from '../dist/data.js';
import {releases} from '../dist/releases.js';
import {makeRotation} from '../dist/rotation.js';
import {guestsFor, guests, guestPreview} from '../dist/guests.js';

const roster=cast.filter(c=>c.sect!=='特別').map(c=>c.id);
const latestCast=releases.findLast(r=>r.clips.some(clip=>clip.cast.some(id=>roster.includes(id))));
const [year,month,day]=(latestCast?.homeDate??'2026-12-21').split('-').map(Number);
const date=(offset,hour=12)=>new Date(year,month-1,day+offset,hour);
const fixtureDate=offset=>new Date(2026,11,21+offset,12);
const round=Math.ceil(roster.length/2);
const pairs=Array.from({length:round},(_,i)=>guestsFor(date(i)));

function update(ep,offset,ids,returning=[],special=[]){
  const cast=[...returning,...special,...ids];
  return {ep,homeDate:dateKey(fixtureDate(offset)),featured:cast[0],clips:[{cast}],
    cards:[...ids.map(id=>({id,sect:'民眾門'})),...special.map(id=>({id,sect:'特別'}))]};
}

test('the current release highlights the featured cast in both editions',()=>{
  const latest=releases.at(-1);
  if(!latest){
    assert.deepEqual(pairs.slice(0,3),[[25,17],[23,24],[26,27]]);
    for(const film of [true,false]){
      assert.match(guests(date(0),film),/href="#episodes\/16"/);
      assert.doesNotMatch(guests(date(3),film),/guest-episode/);
    }
    return;
  }
  const fresh=latest.cards.filter(c=>c.sect!=='特別');
  if(fresh.length){
    assert.equal(pairs[0][0],fresh[0].id);
    for(const film of [true,false])assert(guests(date(0),film).includes('href="#episodes/'+latest.ep+'"'));
  }
});

test('new arrivals come before returning roles, past days stay put and specials are excluded',()=>{
  const before=makeRotation([]);
  const launch=makeRotation([update(17,10,[32,33,34],[0,1,28],[35])]);
  for(let i=-10;i<10;i++)assert.deepEqual(launch(fixtureDate(i)),before(fixtureDate(i)));
  assert.deepEqual(launch(fixtureDate(10)),{ids:[32,33],episode:17});
  assert.deepEqual(launch(fixtureDate(11)),{ids:[34,0],episode:17});
  assert.equal(launch(fixtureDate(12)).ids[0],1);
  for(let i=13;i<50;i++){
    assert.equal(launch(fixtureDate(i)).episode,undefined);
    assert(launch(fixtureDate(i)).ids.every(id=>id<28||[32,33,34].includes(id)));
  }
});

test('same-day batches favor the latest episode and carry pending debuts across the next update',()=>{
  const plan=makeRotation([update(17,2,[32,33,34]),update(18,2,[35,36]),update(19,3,[37,38])]);
  assert.deepEqual(plan(fixtureDate(2)),{ids:[35,36],episode:18});
  assert.deepEqual(plan(fixtureDate(3)),{ids:[37,32],episode:19});
  assert.deepEqual(plan(fixtureDate(4)),{ids:[33,34],episode:17});
  assert.equal(plan(fixtureDate(5)).ids[0],38);
  assert.equal(plan(fixtureDate(5)).episode,19);
});

test('returning cast gets priority without repeating yesterday or displacing the entire rotation',()=>{
  const before=makeRotation([]);
  const yesterday=before(fixtureDate(1)).ids;
  const plan=makeRotation([update(17,2,[],[...yesterday,3,4,5,6,8],[32])]);
  assert.deepEqual(plan(fixtureDate(2)).ids,[3,4]);
  assert.deepEqual(plan(fixtureDate(3)).ids,yesterday);
  assert.equal(plan(fixtureDate(5)).episode,undefined);
  const onlySpecial=makeRotation([update(17,2,[],[],[32])]);
  for(let i=2;i<50;i++)assert.deepEqual(onlySpecial(fixtureDate(i)),before(fixtureDate(i)));
});

test('all regulars remain in rotation on any update day, even with 100+ people',()=>{
  for(let offset=1;offset<=30;offset++){
    const added=Array.from({length:72+offset%2},(_,i)=>32+i);
    const plan=makeRotation([update(17,offset,added,[0,1])]);
    const expected=new Set([...Array.from({length:28},(_,i)=>i),...added]);
    const days=Math.ceil(expected.size/2);
    const pairs=Array.from({length:days*2},(_,i)=>plan(fixtureDate(offset+i)).ids);
    assert.deepEqual(pairs.flat().slice(0,added.length),added);
    assert.deepEqual(new Set(pairs.slice(0,days).flat()),expected);
    assert.deepEqual(new Set(pairs.slice(days).flat()),expected);
    let previous=plan(fixtureDate(offset-1)).ids;
    for(const pair of pairs){
      assert.equal(new Set([...previous,...pair]).size,4);
      previous=pair;
    }
  }
});

test('each regular character appears in a round and gets a new partner next round',()=>{
  assert.deepEqual(new Set(pairs.flat()),new Set(roster));
  const partners=new Map(pairs.map(([left,right])=>[left,right]));
  for(let i=0;i<round;i++){
    const [left,right]=guestsFor(date(round+i));
    assert.notEqual(right,partners.get(left));
  }
});

test('the pair is stable all day and both guests change at local midnight',()=>{
  let previous=[];
  for(let i=-400;i<800;i++){
    const ids=guestsFor(date(i,0));
    assert.deepEqual(guestsFor(new Date(year,month-1,day+i,23,59,59,999)),ids);
    assert.equal(new Set([...ids,...previous]).size,2+previous.length);
    previous=ids;
  }
});

test('both homepages and previews share the same guests and use existing images',()=>{
  for(const [i,pair] of pairs.entries()){
    for(const film of [true,false]){
      for(const render of [guests,guestPreview]){
        const html=render(date(i),film);
        assert.deepEqual(Array.from(html.matchAll(/data-n="(\d+)"/g),m=>+m[1]),pair);
        const paths=Array.from(html.matchAll(/src="([^"]+)"/g),m=>m[1]);
        assert.equal(paths.length,2);
        for(const path of paths){
          assert(path.startsWith(film?'stills/':'art/'));
          assert(existsSync(new URL('../dist/'+path,import.meta.url)),path);
        }
      }
    }
  }
});
