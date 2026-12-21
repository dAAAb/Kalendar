import {icon} from './icons.js';
import {clips,scenesById} from './clips.js';

export function still(group,index,alt) {
  return `<img class="still" src="stills/${group}${index}.webp" alt="${alt}" width="840" height="354">`;
}
export function clipPoster(group,index,title) {
  const name=scenesById[group][index];
  const [ep,start,end]=clips[name];
  const info=`第 ${ep} 集 ・ ${Math.round(end-start)} 秒`;
  return `<div class="clip" data-clip="${name}">
    <button class="clip-cover" data-act="play-clip" aria-label="播放${title}，${info}">
      ${still(group,index,'')}
      <span class="play-disc">${icon('play')}</span>
      <span class="clip-meta"><b>${group==='skill'?'原劇招式':'場景回顧'}</b><span>${info}</span></span>
    </button>
    <span role="status" class="clip-state"></span>
  </div>`;
}

// Only attach a video on a user gesture. A hidden dialog can otherwise keep
// playing, and iOS needs play() in the same turn as the originating tap.
export function stopClips(root=document) {
  for(const video of root.querySelectorAll('.clip video')) {
    const box=video.parentElement;
    video.onerror=null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    box.querySelector('button').hidden=false;
    box.querySelector('.clip-state').textContent='';
  }
}
export function playClip(box) {
  if(!box) return;
  const cover=box.querySelector('button'),status=box.querySelector('.clip-state');
  let v=box.querySelector('video');
  if(!v) {
    stopClips();
    v=document.createElement('video');
    v.controls=true;
    v.playsInline=true;
    v.setAttribute('aria-label',cover.getAttribute('aria-label'));
    const current=v;
    v.onerror=()=>{
      if(!current.isConnected) return;
      stopClips(box);
      status.textContent='載入失敗，點圖重試';
      cover.focus({preventScroll:true});
    };
    v.addEventListener('playing',()=>status.textContent='');
    cover.hidden=true;
    status.textContent='載入中…';
    box.append(v);
    v.src=`clips/${box.dataset.clip}.mp4`;
  } else if(v.ended) v.currentTime=0;
  v.play().catch(error=>{
    if(v.isConnected && error.name!=='AbortError') status.textContent='請按播放鍵';
  });
  v.focus({preventScroll:true});
  const dialog=box.closest('dialog');
  if(dialog) dialog.scrollTop+=box.getBoundingClientRect().bottom-dialog.getBoundingClientRect().bottom+28;
  else box.scrollIntoView({block:'center',behavior:'instant'});
}

