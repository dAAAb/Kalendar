import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fontSheets,pages,stamp,readAsset} from './assets.mjs';

for(const file of [...fontSheets,...pages]){
  const current=readAsset(file);
  assert.equal(current,stamp(current),file+' has stale font or stylesheet URLs. Run node scripts/edition.mjs');
}
const text=readdirSync('dist').filter(name=>/\.(?:js|css|html)$/.test(name)).map(readAsset).join('\n');
const required=new Set(text.match(/[\p{Script=Han}\u3000-\u303f\uff01-\uff60、。…・！？0-9]/gu));
for(const [name,weight] of Object.entries({hei:900,bold:700,song:500})){
  const xml=execFileSync('ttx',['-q','-o','-','-t','cmap','-t','OS/2','dist/fonts/'+name+'.woff2'],{encoding:'utf8',maxBuffer:8*1024*1024});
  assert(xml.includes('<usWeightClass value="'+weight+'"/>'),name+': incorrect font weight');
  const glyphs=new Set(Array.from(xml.matchAll(/<map code="(0x[0-9a-f]+)"/gi),m=>String.fromCodePoint(Number(m[1]))));
  const missing=[...required].filter(ch=>!glyphs.has(ch));
  assert(!missing.length,name+' missing '+missing.join('')+'. Rebuild the font subset before publishing.');
  for(const page of pages){
    if(name==='song'&&page==='index.html')continue;
    const url=stamp('href="fonts/'+name+'.woff2"').slice(6,-1);
    assert(readAsset(page).includes('href="'+url+'"')&&fontSheets.some(file=>readAsset(file).includes('url('+url+')')),page+' preload mismatch for '+name);
  }
}
console.log('Verified '+required.size+' Han characters, digits and punctuation in all three font weights.');
