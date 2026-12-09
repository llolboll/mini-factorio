// 1.4.28 — фоновая музыка: спокойный генеративный эмбиент прямо в браузере (Web Audio), без файлов и авторских прав.
// Пэды на аккордах Am–F–C–G (по 8 секунд), тихий бас и редкие нотки с эхом — каждый раз играет немного по-разному.
// Кнопка «🎵 Музыка» (вкл/выкл) и ползунок громкости рядом с кнопками справа внизу; настройки запоминаются.
// Браузеры запрещают звук до первого нажатия, поэтому музыка стартует при первом клике/касании. При сворачивании вкладки пауза.
(function(){
'use strict';
const AC=window.AudioContext||window.webkitAudioContext;
if(!AC){console.warn('1.4.28: Web Audio недоступен — музыки не будет');return;}
let on=true,vol=0.25;
try{
  const o=localStorage.getItem('mf-music-on'),v=parseFloat(localStorage.getItem('mf-music-vol'));
  if(o==='0')on=false;
  if(v>=0&&v<=1)vol=v;
}catch(e){}
const save=()=>{try{localStorage.setItem('mf-music-on',on?'1':'0');localStorage.setItem('mf-music-vol',String(vol));}catch(e){}};
let ctx=null,master=null,noteBus=null,padBus=null;
let nextChord=0,nextNote=0,chordIdx=0,curTones=[57,60,64];
const CHORDS=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];
const SCALE=[69,72,74,76,79,81,84];
const CHORD_LEN=8;
const hz=m=>440*Math.pow(2,(m-69)/12);

function init(){
  if(ctx)return;
  ctx=new AC();
  master=ctx.createGain();
  master.gain.value=on?vol:0;
  master.connect(ctx.destination);
  const delay=ctx.createDelay(1.5);delay.delayTime.value=0.46;
  const fb=ctx.createGain();fb.gain.value=0.38;
  const wet=ctx.createGain();wet.gain.value=0.5;
  delay.connect(fb);fb.connect(delay);delay.connect(wet);wet.connect(master);
  noteBus=ctx.createGain();noteBus.connect(master);noteBus.connect(delay);
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1100;lp.Q.value=0.4;
  padBus=ctx.createGain();padBus.connect(lp);lp.connect(master);
  setInterval(sched,120);
}
function env(g,t,a,peak,hold,r){
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(peak,t+a);
  g.gain.setValueAtTime(peak,t+a+hold);
  g.gain.linearRampToValueAtTime(0.0001,t+a+hold+r);
}
function playChord(t,idx){
  const tones=CHORDS[idx%CHORDS.length];
  curTones=tones;
  tones.forEach(m=>{
    [-6,6].forEach(det=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type='triangle';o.frequency.value=hz(m);o.detune.value=det;
      env(g,t,2.6,0.045,CHORD_LEN-5.2,2.8);
      o.connect(g);g.connect(padBus);
      o.start(t);o.stop(t+CHORD_LEN+0.3);
    });
  });
  const b=ctx.createOscillator(),bg=ctx.createGain();
  b.type='sine';b.frequency.value=hz(tones[0]-12);
  env(bg,t,1.8,0.09,CHORD_LEN-3.6,1.9);
  b.connect(bg);bg.connect(padBus);
  b.start(t);b.stop(t+CHORD_LEN+0.3);
}
function playNote(t){
  const pool=Math.random()<0.6?curTones.map(m=>m+12*(1+Math.floor(Math.random()*2))):SCALE;
  const m=pool[Math.floor(Math.random()*pool.length)];
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type='triangle';o.frequency.value=hz(m);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(0.06,t+0.02);
  g.gain.exponentialRampToValueAtTime(0.0001,t+1.9);
  o.connect(g);g.connect(noteBus);
  o.start(t);o.stop(t+2);
}
function sched(){
  if(!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(nextChord<t-1)nextChord=t;
  if(nextNote<t-1)nextNote=t;
  while(nextChord<t+0.6){playChord(Math.max(nextChord,t),chordIdx++);nextChord+=CHORD_LEN;}
  while(nextNote<t+0.6){
    if(Math.random()<0.8)playNote(Math.max(nextNote,t));
    nextNote+=0.9+Math.random()*1.7;
  }
}
function applyVol(){
  if(master)master.gain.setTargetAtTime(on?vol:0,ctx.currentTime,0.3);
}
function start(){
  try{init();if(ctx.state==='suspended')ctx.resume();}catch(e){console.warn('1.4.28',e);}
}
['pointerdown','keydown','touchstart'].forEach(ev=>{
  const h=()=>{start();};
  window.addEventListener(ev,h,{once:true,passive:true});
});
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden)ctx.suspend();else if(on||true)ctx.resume();
});

// ——— интерфейс ———
const box=document.getElementById('controls');
const btn=document.createElement('button');
const slider=document.createElement('input');
slider.type='range';slider.min='0';slider.max='100';slider.value=String(Math.round(vol*100));
slider.title='Громкость музыки';
slider.style.cssText='width:70px;vertical-align:middle;margin-left:6px';
function label(){btn.textContent=on?'🎵 Музыка':'🔇 Музыка';btn.title=on?'Выключить музыку':'Включить музыку';}
btn.onclick=()=>{on=!on;save();start();applyVol();label();};
slider.oninput=()=>{vol=slider.value/100;save();start();applyVol();};
['mousedown','touchstart','wheel'].forEach(ev=>{btn.addEventListener(ev,e=>e.stopPropagation(),{passive:true});slider.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
label();
if(box){box.appendChild(btn);box.appendChild(slider);}
else{
  const wrap=document.createElement('div');
  wrap.style.cssText='position:fixed;right:8px;bottom:8px;z-index:50;display:flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:rgba(10,20,30,.8)';
  wrap.appendChild(btn);wrap.appendChild(slider);document.body.appendChild(wrap);
}
window.__mfMusic={start,toggle:()=>btn.onclick()};
})();
