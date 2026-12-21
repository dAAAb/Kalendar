import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {cast} from '../dist/data.js';
import {guestsFor, guests, guestPreview} from '../dist/guests.js';

const date=(day,hour=12)=>new Date(2026,11,21+day,hour);
const roster=cast.filter(c=>c.sect!=='特別').map(c=>c.id);
const round=Math.ceil(roster.length/2);
const pairs=Array.from({length:round},(_,i)=>guestsFor(date(i)));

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
    assert.deepEqual(guestsFor(new Date(2026,11,21+i,23,59,59,999)),ids);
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
