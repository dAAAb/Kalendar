import {icon} from './icons.js';
import {cast,scenes} from './data.js';
import {entries,timecode} from './archive.js';
import {storyKeys} from './volume2.js';
import {scenesById} from './clips.js';

export function latest() {
  return `<a class="latest" href="#episodes" style="--cover:url(stills/story${scenes.length-1}.webp)">
    <span><small>第 ${scenes.length} 集更新</small><strong>分集回顧</strong></span>
    <span class="view-all">全 ${scenes.length} 集 ${icon('next')}</span>
  </a>`;
}
const action=scene=>`data-act="footage" data-n="${entries.indexOf(scene)}"`;
const duration=({start,end})=>Math.round(end-start)+' 秒';
function item(scene,person) {
  const {group,index,title,ep,techniques,place,start}=scene;
  const named=techniques.find(m=>m[0]===person);
  const labels=[...new Set(techniques.map(m=>m[2]))].join(' · ');
  const info=person!=null?'第 '+ep+' 集':(labels||place||'原劇片段');
  return `<button class="reel-row" ${action(scene)}>
    <span class="reel-shot"><img src="stills/${group}${index}.webp" loading="lazy" alt="">${icon('play')}</span>
    <span class="reel-label"><strong>${named?.[2]||title}</strong>
      <small>${info}</small></span>
    <span class="reel-time">${timecode(start)}<small>${duration(scene)}</small></span>
  </button>`;
}
export function related(id){
  const list=entries.filter(r=>r.ep>=10&&r.ids.includes(id)&&r.key!==scenesById.skill[id]);
  return list.length?`<section class="related"><h3>更多招式與場景</h3>${list.map(r=>item(r,id)).join('')}</section>`:'';
}
export function episodePage(ep){
  const [name,place,,synopsis]=scenes[ep-1];
  const list=entries.filter(r=>r.ep===ep);
  const featured=list.find(r=>r.key===storyKeys[ep-10])||list[0];
  const castIds=[...new Set(list.flatMap(r=>r.ids))];
  const film=document.documentElement.classList.contains('film');
  const skip=(delta,label,arrow)=>ep+delta>0&&ep+delta<=scenes.length?
    `<a class="round" href="#episodes/${ep+delta}" aria-label="${label}">${icon(arrow)}</a>`:
    `<button class="round" disabled aria-label="${label}">${icon(arrow)}</button>`;
  return `<div class="wrapper cinema">
    <div class="cinema-top"><a class="link" href="#today">${icon('prev')}今日</a><h1>分集回顧</h1><span>${scenes.length} 集</span></div>
    <div class="chapter-switch">
      ${skip(-1,'上一集','prev')}
      <label><select aria-label="選擇集數" id="choose-episode">${scenes.map(([title],i)=>`<option ${i+1===ep?'selected':''} value="${i+1}">第 ${i+1} 集　${title}</option>`).reverse().join('')}</select>${icon('down')}</label>
      ${skip(1,'下一集','next')}
    </div>
    <div class="cinema-grid">
      <div>
        <button class="screen-cover" ${action(featured)} aria-label="播放精選片段，${featured.title}">
          <img src="stills/story${ep-1}.webp" fetchpriority="high" alt="${place}">
          <span class="screen-title"><small>第 ${ep} 集　／　${place}</small><strong>${name}</strong></span>
          <span class="screen-start">${icon('play')}</span>
        </button>
        <p class="synopsis">${synopsis}</p>
        <div class="reel-cast" aria-label="本集登場">${castIds.map(id=>`<button data-act="bio" data-n="${id}"><img alt="" src="${film?'stills/actor':'art/c'}${id}.webp">${cast[id].name}</button>`).join('')}</div>
      </div>
      <section class="reel-list"><h2>${icon('play')}本集片段 <small>${list.length} 段</small></h2>
        ${list.map(r=>item(r)).join('')}
      </section>
    </div>
    <p class="footnote">片段依原劇時間排列，集名與場景標題由日曆編寫。</p>
  </div>`;
}
