import {cast, order, tests, scenes, draw, dateKey, sceneFor, shuffled, questionCount, passScore, questionIndex} from './data.js';
import {entries} from './archive.js';
import {temporaryNames} from './volume2.js';
import {episodePage,related,latest} from './episodes.js';
import {icon, shine} from './icons.js';
import {mountPack} from './pack.js';

import {still, clipPoster, stopClips, playClip} from './player.js';
const film=document.documentElement.classList.contains('film');
const editionTitle='國民派 Calendar'+(film?'｜寫實版':'');
function medal(id,locked=false) {
  const cls='badge'+(locked?' locked':'');
  if(!film && id>=3)return `<img class="${cls} special-badge" src="art/c${tests[id].badgeCard??(id===3?28:31)}.webp" alt="">`;
  if(!film)return `<img class="${cls}" alt="" src="art/b${id}.webp">`;
  return `<span class="${cls} film-badge badge-${id}" aria-hidden="true"><img src="stills/${tests[id].episode?'story'+(tests[id].episode-1):['hero2','skill5','skill8','story9','story15'][id]}.webp" alt=""></span>`;
}
function foil(cls='',file='actor0') {
  return film?`<span class="foil ${cls}"><img src="stills/${file}.webp" alt=""><span>國民派</span></span>`:`<img class="${cls}" alt="" src="art/pack.webp">`;
}
const $ = sel => document.querySelector(sel);
const main = $('#main'), dialog = $('#dialog'), seniorButton = $('#senior');
const pages = {today:'今日',cast:'群俠錄',pack:'抽卡',quiz:'考試',collection:'收藏'};
let currentEpisode=scenes.length;
const days = '日一二三四五六';
const storeKey = 'guomin-calendar:1';
const blank = () => ({large:false,sound:false,cards:{},scores:{},badges:{},lastPack:''});

function read() {
  try {
    const stored = JSON.parse(localStorage.getItem(storeKey));
    const data = blank();
    if (stored) {
      data.large = !!stored.large;
      data.sound = !!stored.sound;
      const valid = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
      if (valid(stored.lastPack)) data.lastPack=stored.lastPack;
      for(const {id} of cast) {
        const count=stored.cards?.[id];
        if (Number.isSafeInteger(count) && count>0) data.cards[id]=count;
      }
      tests.forEach((_,i)=>{
        const score=stored.scores?.[i];
        if (Number.isInteger(score) && score>=0 && score<=questionCount) data.scores[i]=score;
        if (valid(stored.badges?.[i])) data.badges[i]=stored.badges[i];
      });
    }
    return data;
  } catch { $('#notice').hidden=false; return blank(); }
}
let data=read();
function save() {
  try { localStorage.setItem(storeKey,JSON.stringify(data)); }
  catch { $('#notice').hidden=false; }
}
let dayKey=dateKey(new Date()), page='', month, test, hand, pack;
let rosterFilter='全部', collectionTab='cards', toastTimer, audio;
const collected=()=>Object.keys(data.cards).length;
const earned=()=>Object.keys(data.badges).length;
function announce(text) {
  const el=$('#toast');
  clearTimeout(toastTimer);
  el.textContent=text;
  el.classList.add('visible');
  toastTimer=setTimeout(()=>el.classList.remove('visible'),2450);
}
function applyMode() {
  document.documentElement.classList.toggle('large',data.large);
  seniorButton.setAttribute('aria-checked',String(data.large));
}
applyMode();
seniorButton.innerHTML=icon('spectacles')+'長輩版<span class="switch-track" aria-hidden="true"></span>';
seniorButton.addEventListener('click',()=>{
  data.large=!data.large;
  applyMode();
  save();
  announce(data.large?'長輩版已開啟，文字放大、動畫減少':'已切回一般版');
});
$('nav').innerHTML=Object.entries(pages).map(([id,label])=>`<a href="#${id}">${icon(id)}${label}</a>`).join('');

function play(notes=[523,659,784],duration=.14,delay=0) {
  if (!data.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state==='suspended') audio.resume();
    const start=audio.currentTime+delay;
    notes.forEach((tone,i)=>{
      const s=start+duration*i, oscillator=audio.createOscillator(), gain=audio.createGain();
      oscillator.type='sine';
      oscillator.frequency.value=tone;
      gain.gain.setValueAtTime(.0001,s);
      gain.gain.exponentialRampToValueAtTime(.085,s+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,s+.4);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(s);
      oscillator.stop(s+.42);
    });
    return audio;
  } catch { /* Audio is optional. */ }
}

const closeButton = `<button class="round close" data-act="close" aria-label="關閉">${icon('close')}</button>`;
function modal(classname,contents) {
  stopClips();
  dialog.className=classname;
  dialog.innerHTML=closeButton+contents;
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  const target=dialog.querySelector('[data-focus]') || dialog.querySelector('#dialog-title');
  if (target) {
    target.tabIndex=target.matches('button')?0:-1;
    target.focus({preventScroll:true});
  }
}
dialog.addEventListener('close',()=>{
  if(dialog.open) return;
  stopClips(dialog);
  dialog.replaceChildren();
});
dialog.addEventListener('click',e=>{
  if (e.target!==dialog) return;
  const b=dialog.getBoundingClientRect();
  if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dialog.close();
});

const theme = c => `tone-${c.tone}`;
function portrait(c) {
  return `<span class="portrait ${theme(c)}">${shine()}${shine()}<img src="${film?'stills/actor':'art/c'}${c.id}.webp" alt="" decoding="async"></span>`;
}
function person(c) {
  return `<article class="person">
    <button class="person-link" data-act="bio" data-n="${c.id}">${portrait(c)}
      <span class="person-info"><strong>${c.name}</strong></span></button>
    <button class="move" data-act="watch" data-n="${c.id}" aria-label="播放${c.name}的${c.move}">${icon('play')}${c.move}</button>
  </article>`;
}

function watch(group,index,title) {
  modal('screening',`<h2 id="dialog-title">${title}</h2>${clipPoster(group,index,title)}`);
  playClip(dialog.querySelector('.clip'));
}

function soundIcon() {
  return icon(data.sound?'sound':'mute');
}
function calendarHero() {
  const now=new Date();
  const m=now.getMonth()+1,d=now.getDate(),y=now.getFullYear(),w='星期'+days[now.getDay()];
  const sparkles=[[9,25,24],[17,67,18],[32,18,26],[33,65,18],[38,74,20],[40,15,13],[59,22,14],[63,73,28],[67,30,20],[81,19,25],[86,72,18],[92,45,17]];
  const number = n=>[...String(n)].map(v=>`<b>${v}</b>`).join('');
  return `<section class="hero" aria-label="今日動畫月曆">
    ${film?outlines():''}<div class="scenery"></div>
    <div class="theater">
      <div class="sparks" aria-hidden="true">${sparkles.map(([x,y,s],i)=>`<i style="left:${x}%;top:${y}%;--s:${s}px;--t:-${(i*.71).toFixed(2)}s">${shine()}</i>`).join('')}</div>
      <div class="trails" aria-hidden="true"><i></i><i></i></div>
      <button class="figure left" data-act="bio" data-n="0" aria-label="認識老六"><img src="${film?'stills/hero0':'art/liu'}.webp" fetchpriority="high" alt=""></button>
      <button class="figure right" data-act="bio" data-n="${film?1:2}" aria-label="認識${film?'韓長老':'大師姐'}"><img src="${film?'stills/hero1':'art/sister'}.webp" fetchpriority="high" alt=""></button>
      <h1 class="date-area">
        <button class="date" data-act="calendar" aria-label="今天是 ${y} 年 ${m} 月 ${d} 日，${w}。打開月曆">
          <span class="year">${y} 年${icon('down')}</span>
          <time datetime="${dateKey(now)}">${number(m)}<em>月</em>${number(d)}<em>日</em></time>
          <span class="weekday">${icon('star')}${w}${icon('star')}</span>
        </button>
      </h1>
    </div>
    <div class="hero-controls">
      <button type="button" class="round" data-act="replay" aria-label="重播日期動畫" title="重播日期動畫">${icon('replay')}</button>
      <button type="button" class="round" data-act="sound" aria-label="音效" title="切換音效" aria-pressed="${data.sound}">${soundIcon()}</button>
    </div>
  </section>`;
}

function feature(date) {
  const index=sceneFor(date),[chapter,place,id,story]=scenes[index],c=cast[id];
  return `<button class="episode" data-act="bio" data-n="${id}">
    <span class="scene" style="${film||index>=9?'background-image:url(stills/story'+index+'.webp);background-size:cover;background-position:center':'background-position:'+index%3*50+'% '+Math.floor(index/3)*50+'%'}" role="img" aria-label="${place}"></span>
    <span class="story">
      <span class="location">${icon('pin')}${place}</span>
      <strong>${chapter}</strong>
      <span>${story}</span>
      <span class="link">認識${c.name} ${icon('next')}</span>
    </span>
  </button>`;
}

function home() {
  const first=data.lastPack!==dayKey && collected()<cast.length;
  return calendarHero()+`<div class="wrapper home">
    <div class="actions">
      <a href="#pack" class="action action-blue">
        <span class="rays"></span>
        <span class="gift">${shine()}${foil('second-pack','actor2')}${foil()}${shine()}</span>
        <span class="action-copy"><strong>每日抽卡</strong><span>${first?'今日首包必得新卡！':'每包必得 SR 以上！'}</span></span>
        <span class="chev">${icon('next')}</span>
      </a>
      <a href="#quiz" class="action action-gold">
        <span class="rays"></span>
        <span class="gift">${shine()}${film?medal(1):'<img alt="" src="art/medal.webp">'}${shine()}</span>
        <span class="action-copy"><strong>門派考試</strong><span>答對 3 題拿徽章！</span></span>
        <span class="chev">${icon('next')}</span>
      </a>
    </div>
    ${latest()}
    <section class="roster">
      <div class="section-head"><h2>${icon('book')}群俠錄</h2>
        <a href="#cast" class="link">查看全部 ${icon('next')}</a>
      </div>
      <div class="rail">${order.slice(0,6).map(n=>person(cast[n])).join('')}</div>
    </section>
    <section class="daily">
      <div class="section-head"><h2>${icon('sun')}今日江湖</h2>
        <button data-act="calendar" class="link">${icon('today')}月曆</button>
      </div>
      ${feature(new Date())}
    </section>
  </div>`;
}
function replay() {
  const theater=$('.theater');
  if(!theater) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    announce($('.date').getAttribute('aria-label').split('。')[0]);
  } else {
    theater.classList.remove('enter');
    void theater.offsetWidth;
    theater.classList.add('enter');
  }
  play([392,523,659,784,1046],.11,.08);
}
function showCalendar(d=new Date()) {
  month=new Date(d.getFullYear(),d.getMonth(),1,12);
  const y=month.getFullYear(),m=month.getMonth(),start=month.getDay(),count=new Date(y,m+1,0).getDate();
  const cell=n=>`<button data-act="choose-day" data-n="${n}" aria-label="${m+1} 月 ${n} 日" ${dateKey(new Date(y,m,n))===dayKey?'aria-current="date"':''} ${d.getDate()===n?'aria-pressed="true" data-focus':'aria-pressed="false"'}>${n}</button>`;
  modal('calendar-modal',`<h2 id="dialog-title">江湖月曆</h2>
    <div class="month-tools"><button class="round" aria-label="上個月" data-act="month" data-n="-1">${icon('prev')}</button>
    <strong>${y} 年 ${m+1} 月</strong><button class="round" aria-label="下個月" data-act="month" data-n="1">${icon('next')}</button></div>
    <div class="calendar-grid">
      ${[...days].map(day=>`<span>${day}</span>`).join('')}${'<i></i>'.repeat(start)}
      ${Array.from({length:count},(_,i)=>cell(i+1)).join('')}
    </div>
    <div class="calendar-caption"><b>${m+1} 月 ${d.getDate()} 日　星期${days[d.getDay()]}</b>
       <button class="link" data-act="calendar">回到今天</button></div>
    ${feature(d)}`);
}

function showBio(id) {
  const c=cast[id];
  const owned=data.cards[id];
  modal('profile '+theme(c),`${film?`<div class="bio-art">${portrait(c)}</div>`:`<div class="bio-art" style="--px:${(id%4)/3*100}%;--py:${Math.floor(id/4)/3*100}%;--thumb:url(art/c${id}.webp)">${portrait(c)}
      ${id<16?'<button class="pixel" data-act="pixel" aria-label="切換像素版立繪" aria-pressed="false"></button>':''}
    </div>`}
    <div class="bio-text">
      <div class="eyebrow">${c.sect} ・ ${c.role}${temporaryNames.includes(id)?"（暫稱）":""}</div>
      <h2 id="dialog-title">${c.name}</h2>
      ${c.quote?`<blockquote>「${c.quote}」${id===8?' <small>— 四川長老</small>':''}</blockquote>`:''}
      <p>${c.bio}</p>
      <div class="skill">
        <h3><button data-act="play-clip">${icon('swords')}${c.move} ${icon('play')}</button></h3>
        <p>${c.skill}</p>
        ${clipPoster('skill',id,c.name+'的'+c.move)}
      </div>
      ${related(id)}
      <div class="profile-foot"><a class="link" href="#episodes/${c.chapter}" data-act="close">第 ${c.chapter} 集回顧 ${icon('next')}</a>
      ${owned?`<span class="owned">${icon('check')}已收藏 × ${owned}</span>`:'<a href="#pack" class="link" data-act="close">去抽卡</a>'}</div>
    </div>`);
}
function heading(id,title,desc) {
  return `<div class="page-heading"><h1>${icon(id)}${title}</h1><p>${desc}</p></div>`;
}
const filters=[...new Set(['全部','新卡','國民派','民進宗','民眾門',...cast.map(c=>c.sect)])];
const factionHash=filter=>filter==='民眾門'?'cast/minzhong':'cast';
function alliance(){
  const clips=[['letter','師父交付密件'],['errand','老六迷路'],['guide','白衣人帶路']];
  return `<section class="alliance">
    <div class="ally-info">
      <span class="eyebrow">國民派的友盟</span><h2>民眾門</h2>
      <p>師父要老六把密件送到民眾門。兩人在林子裡繞了半天，正想靠卜卦找路，一位白衣人從天而降。</p>
    </div>
    <div class="ally-reels">${clips.map(([key,name])=>{
      const i=entries.findIndex(r=>r.key===key),scene=entries[i];
      return `<button data-act="footage" data-n="${i}">
        <span class="reel-shot"><img alt="" src="stills/${scene.group}${scene.index}.webp">${icon('play')}</span>
        <span><small>第 ${scene.ep} 集</small><strong>${name}</strong></span></button>`;
    }).join('')}</div>
  </section>`;
}
function rosterPage() {
  return `<div class="wrapper subpage">
    ${heading('book','群俠錄','點頭像看介紹，點招式看原劇片段。')}
    <div class="options" aria-label="選擇門派">${filters.map(v=>`<button data-act="sect" aria-pressed="${rosterFilter===v}">${v}</button>`).join('')}</div>
    <a class="reel-jump link" href="#episodes">${icon("play")}分集回顧 ・ 全 ${scenes.length} 集 ${icon("next")}</a>
    ${rosterFilter==='民眾門'?alliance():''}
    <div class="grid">${order.map(id=>cast[id]).filter(c=>rosterFilter==='全部'||(rosterFilter==='新卡'&&(scenes.length>16?c.chapter===scenes.length:c.id>=16))||c.sect===rosterFilter).map(person).join('')}</div>
    <p class="footnote">收錄原劇第 1–${scenes.length} 集。部分人物以職能暫稱，部分招式依畫面命名。</p>
  </div>`;
}

// Cards are saved when drawn. Leaving during the reveal never loses a pull.
function card(c,count=false) {
  return `<span class="card rank-${c.rank} ${theme(c)}">
    <span class="card-glass">${portrait(c)}<span class="rarity">${c.rank}</span>
    <span class="card-name">${c.name}</span></span>
    ${count?`<span class="card-count">× ${data.cards[c.id]}</span>`:''}
  </span>`;
}
function cardBack() {
  return `<span class="back"><span>${icon('star')}</span></span>`;
}
function packPage() {
  if (hand) return revealPage();
  const first=data.lastPack!==dayKey && collected()<cast.length;
  return `<div class="wrapper subpage pack-page">
    ${heading('pack','每日抽卡',first?'今天第一包，保證抽到還沒收集的角色！':'每包有 3 張不同的卡，至少一張是 SR 或 SSR。')}
    <div class="pack-stage">
      <canvas class="atmosphere" aria-hidden="true"></canvas>
      <div class="flying-cards" aria-hidden="true">
        ${[-1,1,0].map(()=>`<span class="incoming">${cardBack()}${cardBack()}</span>`).join('')}
      </div>
      <canvas class="wrapper-art" aria-hidden="true"></canvas>
      <canvas class="sparks-fx" aria-hidden="true"></canvas>
      <div class="tear-zone" aria-hidden="true"></div>
    </div>
    <p class="gesture" aria-live="polite">${icon('prev')}<span>沿虛線往左或往右劃開</span>${icon('next')}</p>
    <div class="buttons">
      <button class="secondary" data-act="draw" data-n="1">抽一張</button>
      <button class="primary" data-act="unseal">${icon('pack')}一鍵拆包</button>
      <button type="button" class="round" data-act="sound" aria-label="音效" title="切換音效" aria-pressed="${data.sound}">${soundIcon()}</button>
    </div>
    <p class="footnote">免費不限次 ・ 每包 3 張，至少一張 SR 或 SSR</p>
    <a class="shelf-link" href="#collection">${icon('collection')}我的卡冊　${collected()} / ${cast.length} ${icon('next')}</a>
  </div>`;
}
function drawHand(size) {
  dayKey=dateKey(new Date());
  const ids=draw(size===3,data.cards,data.lastPack!==dayKey);
  hand=ids.map(id=>({c:cast[id],fresh:!data.cards[id],seen:false}));
  for (const id of ids) data.cards[id]=(data.cards[id]||0)+1;
  if (size===3) data.lastPack=dayKey;
  save();
  play([392,494,587,784],.1);
  render();
}
function revealPage() {
  const complete=hand.every(s=>s.seen);
  return `<div class="wrapper subpage reveal-page">
    ${heading('pack',complete?'已收進卡冊！':'翻開卡牌',complete?resultMsg():'點一下卡背，看看抽到了誰。')}
    <div class="hand ${hand.length===1?'solo':''}">
    ${hand.map(({c,fresh,seen},i)=>`<button class="flip ${seen?'flipped':''}" data-act="flip" data-n="${i}" style="--delay:${i*.09}s" aria-label="${seen?c.rank+' '+c.name:'翻開第 '+(i+1)+' 張'}">
      <span class="flip-box">${cardBack()}
        <span class="face">${card(c)}${fresh?'<span class="new">新卡</span>':''}</span></span>
    </button>`).join('')}
    </div>
    <div class="buttons" id="draw-buttons">${complete?postDraw():`<button class="primary" data-act="flip-all">${hand.length===1?'翻開卡牌':'全部翻開'}</button>`}</div>
    <a class="shelf-link" href="#collection">${icon('collection')}我的卡冊　${collected()} / ${cast.length} ${icon('next')}</a>
  </div>`;
}
function resultMsg() {
  const fresh=hand.filter(s=>s.fresh).length;
  return (fresh?`新增 ${fresh} 張卡！`:'重複卡已累計張數。')+'點選卡牌查看角色。';
}
function postDraw() {
  return hand.length===1?
    `<button class="secondary" data-act="back-pack">回抽卡頁</button><button class="primary" data-act="draw" data-n="1">再抽一張</button>`:
    `<button class="secondary" data-act="draw" data-n="1">抽一張</button><button class="primary" data-act="back-pack">${icon('pack')}再拆一包</button>`;
}
function flip(i) {
  if (!hand) return;
  if (hand[i]?.seen) { showBio(hand[i].c.id); return; }
  let step=0;
  hand.forEach((s,j)=>{
    if(s.seen || (i!==undefined && i!==j)) return;
    s.seen=true;
    const button=$('.flip[data-n="'+j+'"]');
    button.setAttribute('aria-label',s.c.rank+' '+s.c.name+(s.fresh?' 新卡':''));
    button.style.setProperty('--lag',step*.1+'s');
    button.classList.add('flipped');
    play(s.fresh?[659,988]:[523],.08,.12*step++);
  });
  if(hand.every(s=>s.seen)) {
    $('.page-heading h1').innerHTML=icon('pack')+'已收進卡冊！';
    $('.page-heading p').textContent=resultMsg();
    const focused=$('#draw-buttons').contains(document.activeElement);
    $('#draw-buttons').innerHTML=postDraw();
    if(focused) $('.flip').focus({preventScroll:true});
    announce(hand.map(s=>s.c.name+(s.fresh?'（新卡）':'')).join('、'));
  }
}

function badgeList(inCollection) {
  return `<div class="exams">${tests.map((t,i)=>{
    const got=data.badges[i],score=data.scores[i];
    return `<article class="exam">
      ${medal(i,!got&&inCollection)}
      <div class="exam-info">
        <h2>${inCollection?t.badge:t.name}</h2>
        <p>${inCollection?(got?'獲得於 '+got:'通過「'+t.name+'」取得'):t.intro}</p>
        <span class="badge-status ${got?'won':''}">${got?icon('check')+'已獲得':icon('quiz')+(inCollection?'尚未獲得':t.badge)}${score!==undefined?` · 最高 ${score}/4`:''}</span>
      </div>
      <button class="${got?'secondary':'primary'}" data-act="start" data-n="${i}">${got?'再考一次':'開始考試'}</button>
    </article>`;
  }).join('')}</div>`;
}

function quizPage() {
  if(test) return questionPage();
  return `<div class="wrapper subpage">
    ${heading('quiz','門派考試','每科 4 題，答對 3 題就能獲得徽章。不限時間，隨時可以重考。')}
    ${badgeList(false)}
    <a class="shelf-link" href="#collection" data-act="badges">${icon('quiz')}我的徽章　${earned()} / ${tests.length} ${icon('next')}</a>
  </div>`;
}
function start(i) {
  test={id:i,round:shuffled(tests[i].questions).slice(0,questionCount).map(q=>({q,options:shuffled(q.slice(1,4)),scene:questionIndex(i,tests[i].questions.indexOf(q))})),step:0,score:0,answer:null};
  if(page!=='quiz') location.hash='quiz';
  else render();
}
function questionPage() {
  const {id,step,round,answer,score}=test;
  const t=tests[id];
  if(step>=round.length) {
    const passed=score>=passScore;
    return `<div class="wrapper subpage result">
      <div class="exam-sheet">
        ${medal(id,!passed)}
        <h1>${passed?'通過'+t.name+'！':'再試一次吧！'}</h1>
        <p>答對 ${score} / ${questionCount} 題</p>
        <strong>${passed?`已獲得「${t.badge}」徽章`:`再答對 ${passScore-score} 題就能通過「${t.name}」`}</strong>
        <div class="buttons"><button class="secondary" data-act="end-test">其他考試</button>
        ${passed?'<a href="#collection" class="primary" data-act="badges">查看徽章</a>':`<button class="primary" data-act="start" data-n="${id}">再考一次</button>`}</div>
      </div>
      <section class="review">
        <h2>${icon('replay')}本次場景回顧</h2>
        ${round.map(({q,scene,correct},i)=>`<button data-act="review" data-n="${i}">
          <span class="review-cover">${still('memory',scene,'')}${icon('play')}</span>
          <span>${q[0]}<strong>${correct?'答對':'答錯'} ・ ${q[1]}</strong></span>
        </button>`).join('')}
      </section>
    </div>`;
  }
  const {q,options,scene}=round[step];
  const graded=answer!==null,right=graded && options[answer]===q[1];
  return `<div class="wrapper subpage">
    <div class="exam-sheet">
      <div class="question-head"><span>${icon('quiz')}${t.name}</span><button class="link" data-act="leave">退出考試</button></div>
      <div class="meter"><span style="width:${100*(step+1)/round.length}%"></span></div>
      <div class="progress">第 ${step+1} / ${round.length} 題</div>
      <div class="memory">${graded?clipPoster('memory',scene,'第 '+(step+1)+' 題場景回顧'):still('memory',scene,'這一題的劇情場景回顧')+'<span>場景回顧</span>'}</div>
      <h1>${q[0]}</h1>
      <div class="answers">
        ${options.map((o,i)=>{
          const hit=graded&&o===q[1],miss=graded&&i===answer&&!right;
          return `<button class="answer ${hit?'hit':miss?'miss':''}" data-act="answer" data-n="${i}" ${graded?'disabled':''}>
            <span>${hit?icon('check'):miss?icon('close'):'ABC'[i]}</span>${o}</button>`;
        }).join('')}
      </div>
      ${graded?`<div role="status" class="explanation"><strong>${right?'答對了！':'答案是「'+q[1]+'」'}</strong><p>${q[4]}</p>
      <button class="clip-link" data-act="play-clip">${icon('play')}播放這段場景</button></div>
      <button class="primary" data-act="continue">${step===round.length-1?'看成績':'下一題'}</button>`:''}
    </div>
  </div>`;
}
function answer(n) {
  if(!test || test.answer!==null) return;
  const {q,options}=test.round[test.step];
  test.answer=n;
  test.round[test.step].correct=options[n]===q[1];
  if(test.round[test.step].correct) {test.score++; play([659,880]);}
  else play([392,330]);
  render(false);
  $('[data-act="continue"]').focus({preventScroll:true});
  $('.explanation').scrollIntoView({block:'nearest'});
  $('[data-act="continue"]').scrollIntoView({block:'nearest'});
}
function advance() {
  if(!test || test.answer===null) return;
  test.step++;
  test.answer=null;
  const {id,step,round,score}=test;
  if(step===round.length) {
    data.scores[id]=Math.max(score,data.scores[id]||0);
    if (score>=passScore) {
      data.badges[id]??=dateKey(new Date());
      play([523,659,784,1046],.12);
    }
    save();
  }
  render();
}

function collectionPage() {
  const cards=collectionTab==='cards';
  return `<div class="wrapper subpage">
    ${heading('collection','我的收藏','卡牌與徽章保存在這台裝置的瀏覽器。')}
    <div class="options">
      <button data-act="tab" data-n="0" aria-pressed="${cards}">卡冊 ${collected()}/${cast.length}</button>
      <button data-act="tab" data-n="1" aria-pressed="${!cards}">徽章 ${earned()}/${tests.length}</button>
    </div>
    ${cards?`<div class="collection-tools"><strong>${collected()===cast.length?'群俠到齊！':collected()?'集齊所有群俠':'還沒有卡牌'}</strong>
      <a class="primary" href="#pack">${icon('pack')}去抽卡</a></div>
      <div class="card-grid">${order.map(id=>data.cards[id]?
        `<button data-act="bio" data-n="${id}">${card(cast[id],true)}</button>`:
        `<span class="empty-card">${icon('lock')}<span>${cast[id].name}</span></span>`).join('')}</div>`:badgeList(true)}
  </div>`;
}
document.addEventListener('change',e=>{
  if(e.target.id==='choose-episode') location.hash='episodes/'+e.target.value;
});
const views={episodes:()=>episodePage(currentEpisode),today:home,cast:rosterPage,pack:packPage,quiz:quizPage,collection:collectionPage};
function render(toTop=true) {
  pack?.destroy();
  pack=null;
  stopClips(main);
  main.className=page;
  // Keep the same shelf when comparing editions. Don't carry a hand or exam over.
  $('.edition').hash=page==='episodes'?'episodes/'+currentEpisode:page==='cast'?factionHash(rosterFilter):(page==='pack'&&!hand)?page:'';
  main.innerHTML=views[page]();
  if(page==='pack' && !hand) {
    pack=mountPack($('.pack-page'),film,()=>drawHand(3),play);
  }
  if(page==='today' && !data.large) $('.theater').classList.add('enter');
  if(toTop) {
    window.scrollTo({top:0,behavior:'instant'});
    main.focus({preventScroll:true});
  }
}
function route() {
  if(dialog.open) dialog.close();
  const [key,num]=location.hash.slice(1).split('/');
  if(key==='episodes') currentEpisode=Number.isInteger(+num)&&+num>0&&+num<=scenes.length?+num:scenes.length;
  page=Object.hasOwn(views,key)?key:'today';
  if(page!=='quiz') test=null;
  if(page!=='pack') hand=null;
  rosterFilter=page==='cast'&&num==='minzhong'?'民眾門':'全部';
  document.title=(page==='today'?'':(page==='episodes'?'第 '+currentEpisode+' 集・'+scenes[currentEpisode-1][0]:pages[page])+'｜')+editionTitle;
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+page) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  render();
}
function rerenderAt(sel) {
  render(false);
  $(sel)?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act], a[href^="#"]');
  if(!el) return;
  if(el.matches('a[href^="#"]')) {
    if(el.hash==='#collection') collectionTab=el.dataset.act==='badges'?'badges':'cards';
    if(el.hash==='#'+page) {
      e.preventDefault();
      if(page==='quiz'&&test && test.step<questionCount) {
        leaveTest();
        return;
      }
      hand=null;
      test=null;
      route();
    }
  }
  const n=Number(el.dataset.n);
  switch(el.dataset.act) {
    case 'sound':
      data.sound=!data.sound;
      save();
      el.innerHTML=soundIcon();
      el.setAttribute('aria-pressed',String(data.sound));
      play();
      announce(data.sound?'音效已開啟':'音效已關閉');
      break;
    case 'replay': replay(); break;
    case 'calendar': showCalendar(); break;
    case 'month':
      showCalendar(new Date(month.getFullYear(),month.getMonth()+n,1,12));
      break;
    case 'choose-day': showCalendar(new Date(month.getFullYear(),month.getMonth(),n,12));break;
    case 'bio': showBio(n); break;
    case 'footage': {
      const scene=entries[n];
      watch(scene.group,scene.index,'第 '+scene.ep+' 集 ・ '+scene.title);
      break;
    }
    case 'watch':watch('skill',n,cast[n].name+' ・ '+cast[n].move);break;
    case 'review':watch('memory',test.round[n].scene,'第 '+(n+1)+' 題 ・ '+test.round[n].q[1]);break;
    case 'play-clip':playClip(el.closest('.clip')||el.closest('.skill,.exam-sheet')?.querySelector('.clip'));break;
    case 'pixel': {
      const image=$('.bio-art');
      el.setAttribute('aria-pressed',image.classList.toggle('pixellated'));
      break;
    }
    case 'close':dialog.close();break;
    case 'sect':
      rosterFilter=el.textContent;
      history.replaceState(null,'','#'+factionHash(rosterFilter));
      rerenderAt('.options [aria-pressed="true"]');break;
    case 'draw': if(!pack?.opening) drawHand(1);break;
    case 'unseal':pack?.open();break;
    case 'back-pack':hand=null;render();break;
    case 'flip':flip(n);break;
    case 'flip-all':flip();break;
    case 'start':start(n);break;
    case 'answer':answer(n);break;
    case 'continue':advance();break;
    case 'leave':leaveTest();break;
    case 'end-test':dialog.close();test=null;render();break;
    case 'tab':collectionTab=n?'badges':'cards';rerenderAt('.options [aria-pressed="true"]');break;
  }
});
window.addEventListener('pagehide',()=>stopClips());
function leaveTest() {
  modal('leave-box',`<h2 id="dialog-title">要退出考試嗎？</h2>
    <p>這次的作答進度會清除，已獲得的徽章會保留。</p>
    <div class="buttons"><button class="secondary" data-act="end-test">退出</button><button class="primary" data-focus data-act="close">繼續作答</button></div>`);
}
function updateDay() {
  const today=dateKey(new Date());
  if(dayKey===today) return;
  dayKey=today;
  if(page==='today'||(page==='pack'&&!hand)) render(false);
  if(dialog.open && dialog.matches('.calendar-modal')) showCalendar();
}
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',updateDay);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) updateDay(); });
window.addEventListener('storage',e=>{
  if(e.key!==storeKey) return;
  data=read();
  applyMode();
  if (!test && !hand && !dialog.open) render(false);
});
setInterval(updateDay,15000);
route();

// Paths trace the silhouettes in the two native video crops. The unmodified
// frames remain separate from the animated date, light and cloud layers.
function outlines() {
  return `<svg width="0" height="0" aria-hidden="true" class="masks"><defs>
    <clipPath id="liu-mask" clipPathUnits="objectBoundingBox">
      <path transform="scale(${1/702} ${1/700})" d="M12 700L31 601Q35 563 54 542L57 512 82 491Q84 477 128 470L212 439Q224 432 229 405L245 391L248 379 223 331 219 314Q206 322 198 315Q178 307 169 279Q148 228 186 239L180 190 185 165 170 167 192 148 186 147 199 136 191 134 207 111Q222 74 265 69L250 62Q307 43 340 63L351 73 350 64 356 77Q382 69 399 90L383 91Q407 105 414 150L405 140Q421 171 415 204L425 206 423 215Q436 216 423 253L428 278 419 299C420 335 395 346 390 360Q411 366 421 385L466 428Q505 437 579 466Q597 469 598 482L621 497 626 523 688 700Z"/>
    </clipPath>
    <clipPath id="han-mask" clipPathUnits="objectBoundingBox">
      <path transform="scale(${1/700} ${1/598})" d="M57 598L93 483 84 456Q90 437 155 403L243 362 272 324Q274 315 286 307L275 261Q251 255 243 217Q237 182 255 186Q249 135 276 107C317 54 362 58 393 81C428 104 444 121 441 184Q453 175 451 227Q447 250 438 281L424 311 465 362Q555 398 611 439Q625 443 608 481Q633 535 638 598Z"/>
    </clipPath>
  </defs></svg>`;
}
