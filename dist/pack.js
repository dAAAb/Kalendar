import {printWrapper, renderer} from './foil.js';
import {background, foreground, clamp} from './pack-effects.js';

const smooth=x=>{const p=clamp(x);return p*p*(3-2*p)};
const limited=()=>document.documentElement.classList.contains('large') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const textures=new Map();

function fan(cards,{w,ph,film,e,cardW,gap,dir}){
  if(e<.04)return;
  for(const [i,card] of cards.entries()){
    const side=[-1,1,0][i];
    const offset=Math.max(0,e-.064*i);
    const out=clamp((offset-.1)/.85);
    const lift=1-(1-out)**3;
    const spread=smooth((offset-.29)/.79);
    const settle=smooth((e-1.33)/.59);
    const arc=Math.sin(Math.PI*out);
    const x=side*spread*(cardW+gap)*(.84+.16*settle);
    const y=ph*((1-lift)*.066-.196*arc+(side===0?-.056:.046)*spread*(1-settle));
    const roll=side*(17*spread+12*arc)*(1-settle)+dir*9*arc;
    const scale=(.78+.22*lift)*(1+arc*.073);
    card.style.display='block';
    let rotation='';
    if(film){
      const turn=(1-smooth((offset-.24)/.94))*(side||dir)*360;
      const depth=(side?66:137)*(1-settle)*lift;
      rotation=`translateZ(${depth}px) rotateX(${-29*arc}deg) rotateY(${turn}deg)`;
    }
    card.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) ${rotation} rotate(${roll}deg) scale(${scale})`;
  }
}

// A brief, filtered noise sweep follows the tear. The context is only
// available when the user has switched on sound.
function rip(audio,seconds,film){
  if(!audio || audio.state==='closed')return;
  const time=audio.currentTime;
  const duration=seconds+.24;
  const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const progress=i/samples.length;
    samples[i]=(Math.random()*2-1)*(.66+.34*Math.sin(182*progress));
  }
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
  src.buffer=buffer;
  filter.type='bandpass';
  filter.Q.value=.85;
  filter.frequency.setValueAtTime(film?330:830,time);
  filter.frequency.exponentialRampToValueAtTime(film?3200:5200,time+seconds);
  filter.frequency.exponentialRampToValueAtTime(530,time+duration);
  volume.gain.setValueAtTime(.001,time);
  volume.gain.exponentialRampToValueAtTime(.18,time+seconds);
  volume.gain.exponentialRampToValueAtTime(.001,time+duration);
  src.connect(filter).connect(volume).connect(audio.destination);
  src.start(time);
}

// Only a completed cut (or the one-tap alternative) schedules a draw. Every
// render tears down this instance, including interrupted gestures and timers.
export function mountPack(page,film,finish,play) {
  const stage=page.querySelector('.pack-stage'),zone=stage.querySelector('.tear-zone');
  const back=stage.querySelector('.atmosphere').getContext('2d');
  const front=stage.querySelector('.sparks-fx').getContext('2d');
  const cards=Array.from(page.querySelectorAll('.incoming'));
  const hint=page.querySelector('.gesture span');
  const original=hint.textContent;
  const abort=new AbortController(),opts={signal:abort.signal};
  const s={film,dir:1,e:-1,t:0,cut:0,bob:0,pull:0,yaw:0,pitch:0};
  let model,raf,bonusTimer,finishTimer,resetHint;
  let startCut=0,endCut=0,initialCut=0,motion=0,opening=false;
  let drag=null,angleX=0,angleY=0,clock=0,alive=true,prevFrame=-1000;
  let mode=limited();
  const atRest=()=>!drag&&!opening&&s.cut<.001;

  function size(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w || !h)return;
    const ph=Math.min(h*.79,w*.815);
    const gap=Math.max(5,Math.min(24,innerWidth*.02));
    const cardW=Math.min((page.clientWidth-2*gap)/3,228);
    const ratio=Math.min(2,devicePixelRatio||1);
    Object.assign(s,{w,h,ratio,ph,pw:ph*.64,gap,cardW});
    stage.style.setProperty('--zone',Math.round(s.pw+117)+'px');
    stage.style.setProperty('--card-w',cardW+'px');
    for(const canvas of stage.querySelectorAll('canvas')){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    for(const g of [back,front])g.setTransform(ratio,0,0,ratio,0,0);
    refresh();
  }

  function refresh(){
    if(alive && !raf)raf=requestAnimationFrame(paint);
  }
  function paint(now){
    raf=0;
    if(!alive)return;
    mode=limited();
    if(!model || !s.w || !s.h)return;
    // Throttle the ambient lighting. The cut and reveal run at display rate.
    if(atRest()&&!mode&&now-prevFrame<32){refresh();return}
    const dt=Math.min(65,now-prevFrame);prevFrame=now;
    clock+=dt/1000;
    s.t=mode?0:clock;
    if(opening) {
      const p=clamp((now-startCut)/Math.max(1,motion));
      s.cut=initialCut+(1-initialCut)*p;
      s.e=(now-endCut)/1000;
    } else if(!drag)s.cut=Math.max(0,s.cut-dt*.0034);
    const idle=(1-s.cut)*(drag||mode?0:1);
    s.bob=idle*Math.sin(s.t*1.94)*s.ph*.011;
    s.yaw+=((Math.sin(s.t*1.37)*.105+angleX*.24)*idle+.046*s.dir*s.cut-s.yaw)*.22;
    s.pitch+=((Math.cos(s.t*1.18)*.048-angleY*.18)*idle-s.pitch)*.22;
    if(mode){s.yaw=0;s.pitch=0;s.bob=0}
    background(back,s);
    fan(cards,s);
    model.draw(s);
    foreground(front,s);
    if(!mode||!atRest())refresh();
  }
  function open(auto=true){
    if(opening||!alive)return;
    opening=true;
    page.classList.add('opening');
    page.querySelectorAll('[data-act="draw"],[data-act="unseal"]').forEach(b=>b.disabled=true);
    hint.textContent='卡包已拆開';
    startCut=performance.now();
    initialCut=auto?0:s.cut;
    if(auto){s.dir=1;s.pull=.4}
    mode=limited();
    motion=mode?55:auto?405:Math.max(45,(1-s.cut)*270);
    endCut=startCut+motion;
    drag=null;
    const audio=play(film?[185,277]:[784,987],.058);
    if(!mode)rip(audio,motion/1000,film);
    if(!mode)bonusTimer=setTimeout(()=>{
      if(alive)play(film?[220,330,440,659,880]:[523,784,988,1319],.082);
    },motion+95);
    finishTimer=setTimeout(()=>{
      if(alive && page.isConnected)finish();
    },motion+(mode?95:1975));
    refresh();
  }
  function release(ev){
    if(!drag || ev.pointerId!==drag.id)return;
    if(ev.type==='pointerup')move(ev);
    if(opening)return;
    const previous=drag;
    drag=null;
    if(ev.type==='pointerup' && previous){
      if(s.cut>.48){open(false);return}
      hint.textContent=s.cut>.05?'再劃遠一點，就能拆開！':'按住卡包，往左或往右劃';
      resetHint=setTimeout(()=>hint.textContent=original,2100);
    }
    s.pull=0;
    refresh();
  }
  function move(ev){
    if(opening)return;
    if(!drag){
      if(!mode&&ev.pointerType==='mouse'){
        const rect=zone.getBoundingClientRect();
        angleX=2*(ev.clientX-rect.left)/rect.width-1;
        angleY=2*(ev.clientY-rect.top)/rect.height-1;
      }
      return;
    }
    if(ev.pointerId!==drag.id)return;
    const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
    if(!drag.dir){
      if(Math.abs(dx)<7 || Math.abs(dx)<Math.abs(dy)*.95)return;
      drag.dir=Math.sign(dx);s.dir=drag.dir;
    }
    // When the gesture starts near the middle, shorten the travel to the edge.
    const reach=Math.max(.45*s.pw,Math.min(s.pw*.94,s.pw*.5+(drag.center-drag.x)*s.dir));
    s.cut=clamp((s.dir*dx-4)/reach);
    s.pull=clamp(-dy/s.ph+.4);
    if(s.cut>.82)open(false);
    refresh();
  }
  zone.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary ||ev.button!==0||opening||drag)return;
    clearTimeout(resetHint);
    hint.textContent=original;
    const rect=stage.getBoundingClientRect();
    drag={x:ev.clientX,y:ev.clientY,id:ev.pointerId,dir:0,center:rect.left+rect.width/2};
    zone.setPointerCapture(ev.pointerId);
    s.cut=0;
    refresh();
  },opts);
  zone.addEventListener('pointermove',move,opts);
  zone.addEventListener('pointerleave',()=>{angleX=angleY=0},opts);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(type,release,opts);
  zone.addEventListener('contextmenu',ev=>ev.preventDefault(),opts);
  const resize=new ResizeObserver(size);
  resize.observe(stage);size();
  const modeWatch=new MutationObserver(refresh);
  modeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',refresh,opts);
  if(!textures.has(film))textures.set(film,printWrapper(film));
  textures.get(film).then(texture=>{
    if(!alive)return;
    model=renderer(stage.querySelector('.wrapper-art'),texture,film);
    size();
  });
  return {
    open,
    get opening(){return opening},
    destroy(){
      alive=false;
      abort.abort();resize.disconnect();modeWatch.disconnect();
      cancelAnimationFrame(raf);clearTimeout(finishTimer);
      clearTimeout(bonusTimer);clearTimeout(resetHint);model?.destroy();
    }
  };
}
