// Only test a fresh, isolated browser context. No changes to a visitor's browser.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {cast,tests,scenes,dateKey} from '../dist/data.js';
import {guestsFor} from '../dist/guests.js';
import {entries} from '../dist/archive.js';
import {scenesById} from '../dist/clips.js';
import {releases} from '../dist/releases.js';

let root='https://guomin-calendar.vercel.app/',server,browser;
const latest=scenes.length;
const errors=[];
async function checkDayChange(html){
  const tab=await browser.newPage({viewport:{width:320,height:720},isMobile:true,hasTouch:true,timezoneId:'Asia/Taipei',reducedMotion:'reduce'});
  tab.on('pageerror',e=>errors.push(e.message));
  const ids=selector=>tab.locator(selector).evaluateAll(els=>els.map(el=>+el.dataset.n));
  try{
    const date=releases.at(-1)?.homeDate??'2026-12-21';
    const today=new Date(date+'T12:00:00'),tomorrow=new Date(today);
    tomorrow.setDate(today.getDate()+1);
    const current=guestsFor(today),next=guestsFor(tomorrow);
    await tab.clock.install({time:new Date(date+'T23:59:00+08:00')});
    await tab.clock.pauseAt(new Date(date+'T23:59:59+08:00'));
    await tab.goto(root+html);
    await tab.locator('.figure img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
    assert.deepEqual(await ids('.figure'),current);
    const shortcut=tab.locator('.guest-episode');
    if(!releases.length||releases.at(-1).cards.some(c=>c.sect!=='特別')){
      assert.equal(await shortcut.getAttribute('href'),'#episodes/'+latest);
      await shortcut.click();
      assert.equal(await tab.locator('#choose-episode').inputValue(),String(latest));
      await tab.locator('nav [href="#today"]').click();
    }
    await tab.locator('.date').click();
    assert.deepEqual(await ids('.guest-preview button'),current);
    if(tomorrow.getDate()===1)await tab.locator('[data-act="month"][data-n="1"]').click();
    await tab.locator('[data-act="choose-day"][data-n="'+tomorrow.getDate()+'"]').click();
    assert.deepEqual(await ids('.guest-preview button'),next);
    await tab.locator('dialog .close').click();
    assert.deepEqual(await ids('.figure'),current);
    await tab.clock.fastForward(1001);
    assert.equal(await tab.locator('.hero time').getAttribute('datetime'),dateKey(tomorrow));
    assert.deepEqual(await ids('.figure'),next);
    await tab.locator('.figure.left').click();
    assert.equal(await tab.locator('.profile h2').first().innerText(),cast[next[0]].name);
  }finally{
    await tab.close();
  }
}
async function checkTypography(tab,film){
  const choices=await tab.evaluate(async()=>{
    const select=document.getElementById('choose-episode');
    const text=select.textContent;
    await document.fonts.load('700 16px Hei',text);
    await document.fonts.ready;
    const fonts=[select,...select.options].map(el=>{
      const css=getComputedStyle(el);
      return [css.fontFamily.split(',')[0],css.fontWeight];
    });
    return fonts;
  });
  assert(choices.every(([family,w])=>family==='Hei'&&w==='700'),'Episode menu styles differ');
  const client=await tab.context().newCDPSession(tab);
  await client.send('DOM.enable');await client.send('CSS.enable');
  const {root}=await client.send('DOM.getDocument');
  for(const [selector,name] of [['.screen-title strong',film?'NotoSerifTC-Medium':'NotoSansTC-Black'],['.synopsis','NotoSansTC-Bold']]){
    const {nodeId}=await client.send('DOM.querySelector',{nodeId:root.nodeId,selector});
    const {fonts}=await client.send('CSS.getPlatformFontsForNode',{nodeId});
    const relevant=fonts.filter(f=>f.postScriptName!=='Nunito-Black');
    assert(relevant.length&&relevant.every(f=>f.isCustomFont&&f.postScriptName===name),selector+' '+JSON.stringify(fonts));
  }
  await client.detach();
}
try{
  if(!process.argv.includes('--live')){
    server=spawn('python3',['-u','-m','http.server','0','--bind','127.0.0.1','--directory','dist'],{stdio:['ignore','pipe','ignore']});
    const [info]=await once(server.stdout,'data');
    root='http://127.0.0.1:'+String(info).match(/port (\d+)/)[1]+'/';
  }
  // Keep the playback clock running on unattended Macs without an active audio device.
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-audio-output']});
  await Promise.all(['','film.html'].map(async html=>{
    const tab=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const click=s=>tab.locator(s).first().click();
    const shot=async name=>{if(process.env.SHOTS){await tab.evaluate(()=>document.fonts.ready);await tab.screenshot({path:join(process.env.SHOTS,(html?'film':'cute')+'-'+name+'.png')})}};
    tab.setDefaultTimeout(12000);
    tab.on('pageerror',e=>errors.push(e.message));
    tab.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
    tab.on('popup',()=>errors.push('unexpected popup'));
    await tab.addInitScript(()=>{if(!localStorage.getItem('guomin-calendar:1'))localStorage.setItem('guomin-calendar:1',JSON.stringify({cards:{0:2,19:1},badges:{0:'2026-01-01'},scores:{0:3}}))});
    const fits=async()=>assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab.url());
    const video=async key=>{
      await tab.waitForFunction(()=>{const v=document.querySelector('video');return v&&v.videoWidth&&v.playsInline&&!v.paused&&v.currentTime>.06});
      const v=tab.locator('video');assert.equal(await v.count(),1);
      if(key)assert((await v.evaluate(v=>v.currentSrc)).endsWith('/'+key+'.mp4'));
    };
    const close=async()=>{await click('dialog .close');await tab.waitForSelector('dialog[open]',{state:'detached'})};
    await tab.goto(root+html+'#cast');
    await tab.waitForSelector('.grid .person');
    assert.equal(await tab.locator('.grid .person').count(),cast.length);
    await tab.locator('.options button').filter({hasText:'民眾門'}).click();
    assert.ok(tab.url().endsWith('#cast/minzhong'));await fits();await shot('ally');
    assert((await tab.locator('.edition').getAttribute('href')).endsWith('#cast/minzhong'));
    assert.equal(await tab.locator('.grid .person-link[data-n="19"]').count(),1);
    for(const [i,k] of ['letter','errand','guide'].entries()){
      await tab.locator('.ally-reels button').nth(i).click();await video(k);await close();
    }
    await click('#senior');await tab.setViewportSize({width:320,height:720});await fits();await shot('senior');await click('#senior');
    await tab.setViewportSize({width:390,height:844});await click('nav [href="#today"]');
    await tab.waitForSelector('.latest');assert((await tab.locator('.latest').innerText()).includes('第 '+latest+' 集'));
    await click('.latest');await tab.waitForSelector('.screen-cover');
    assert.equal(await tab.locator('#choose-episode option').count(),latest);
    assert.equal(await tab.locator('#choose-episode').inputValue(),String(latest));await fits();
    const show=entries.filter(r=>r.ep===latest);
    assert.equal(await tab.locator('.reel-list button').count(),show.length);
    await checkTypography(tab,!!html);
    await shot('episode');
    for(const r of show){
      await click('.reel-list [data-n="'+entries.indexOf(r)+'"]');await video(r.key);await close();
    }
    await click('nav [href="#cast"]');
    for(const {id} of releases.at(-1)?.cards||[cast[19]]){
      const image=tab.locator('.grid .person-link[data-n="'+id+'"] img');
      assert((await image.getAttribute('src')).endsWith((html?'stills/actor':'art/c')+id+'.webp'));
      assert(await image.evaluate(async im=>{await im.decode();return im.naturalWidth>0}));
      await click('.grid .move[data-n="'+id+'"]');await video(scenesById.skill[id]);await close();
    }
    await click('nav [href="#quiz"]');await tab.waitForSelector('.exam');
    assert.equal(await tab.locator('.exam').count(),tests.length);
    const exam=tests.at(-1);
    await click('[data-act="start"][data-n="'+(tests.length-1)+'"]');
    for(let i=0;i<4;i++){
      const title=await tab.locator('.exam-sheet h1').innerText();
      const q=exam.questions.find(q=>q[0]===title);
      await tab.locator('.memory img').evaluate(im=>im.decode());
      const answer=tab.locator('.answer');
      const a=await answer.allTextContents();
      const idx=a.findIndex(t=>t.trim().slice(1).trim()===q[1]);
      assert.ok(idx>=0,JSON.stringify([q,a]));await answer.nth(idx).click();await tab.waitForSelector('.hit');
      await click('.clip-link');await video(scenesById.memory[tests.slice(0,-1).reduce((n,t)=>n+t.questions.length,0)+exam.questions.indexOf(q)]);
      await click('[data-act="continue"]');
    }
    await tab.waitForSelector('.result');assert.match(await tab.locator('.result h1').innerText(),/通過/);
    await click('nav [href="#pack"]');await click('[data-act="unseal"]');await click('[data-act="flip-all"]');
    assert.equal(await tab.locator('.flipped').count(),3);
    const saved=await tab.evaluate(()=>JSON.parse(localStorage.getItem('guomin-calendar:1')));
    assert(saved.cards[0]>=2&&saved.cards[19]>=1&&saved.badges[0]==='2026-01-01'&&saved.badges[tests.length-1]);
    await fits();
    await checkDayChange(html);
    console.log(html||'Q',latest,'OK');
  }));
  assert.deepEqual(errors,[]);console.log(root,'Mobile UI, local midnight, playback, collection and badges OK');
}finally{
  if(errors.length)console.error(errors.slice(0,4));
  if(browser)await browser.close();
  if(server)server.kill();
}
