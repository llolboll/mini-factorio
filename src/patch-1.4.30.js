// 1.4.30 — звуки: клик по кнопкам, постройка и снос. Всё синтезируется в браузере (Web Audio), без файлов.
// • Постройка (в том числе каменный пол) — короткий глухой «стук», снос — «шорох», клик по кнопке интерфейса — тихий тик.
// • В меню игры раздел «🔊 Звуки»: вкл/выкл и громкость (запоминаются). Музыка настраивается отдельно.
// • При перетаскивании (зажатая ЛКМ) звуки не чаще раза в ~60 мс, чтобы не было трещотки.
// 1.4.38: у window.__mfSfx добавлены setOn, getVol, setVol (для плашек в меню).
(function(){
'use strict';
const AC=window.AudioContext||window.webkitAudioContext;
if(!AC){console.warn('1.4.30: Web Audio недоступен — звуков не будет');return;}
if(typeof placeAt!=='function'||typeof removeAt!=='function'){console.warn('1.4.30: нет placeAt/removeAt — звуки постройки выключены');}
let on=true,vol=0.5;
try{
  const o=localStorage.getItem('mf-sfx-on'),v=parseFloat(localStorage.getItem('mf-sfx-vol'));
  if(o==='0')on=false;
  if(v>=0&&v<=1)vol=v;
}catch(e){}
const save=()=>{try{localStorage.setItem('mf-sfx-on',on?'1':'0');localStorage.setItem('mf-sfx-vol',String(vol));}catch(e){}};
let ctx=null,master=null,noise=null;
function ensure(){
  if(!ctx){
    try{
      ctx=new AC();
      master=ctx.createGain();master.gain.value=vol;master.connect(ctx.destination);
      const len=Math.floor(ctx.sampleRate*0.15);
      noise=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=noise.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    }catch(e){ctx=null;return false;}
  }
  if(ctx.state==='suspended')ctx.resume();
  return true;
}
function applyVol(){if(master)master.gain.setTargetAtTime(vol,ctx.currentTime,0.05);}
const lastAt={};
function gate(kind,gap){
  const now=performance.now();
  if(lastAt[kind]&&now-lastAt[kind]<gap)return false;
  lastAt[kind]=now;return true;
}
function tone(type,f0,f1,dur,peak,t0){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;
  o.frequency.setValueAtTime(f0,t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
  g.gain.setValueAtTime(0.0001,t0);
  g.gain.linearRampToValueAtTime(peak,t0+0.005);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  o.connect(g);g.connect(master);
  o.start(t0);o.stop(t0+dur+0.02);
}
function burst(freq,q,dur,peak,t0){
  const s=ctx.createBufferSource();s.buffer=noise;
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
  const g=ctx.createGain();
  g.gain.setValueAtTime(peak,t0);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  s.connect(f);f.connect(g);g.connect(master);
  s.start(t0);s.stop(t0+dur+0.02);
}
function sfx(kind){
  if(!on||vol<=0)return;
  if(!gate(kind,kind==='click'?30:60))return;
  if(!ensure())return;
  const t=ctx.currentTime;
  if(kind==='click'){
    tone('sine',1100,700,0.05,0.10,t);
  }else if(kind==='build'){
    tone('triangle',300,120,0.13,0.32,t);
    burst(900,1.2,0.07,0.22,t);
    tone('sine',1400,1000,0.04,0.06,t+0.01);
  }else if(kind==='remove'){
    tone('sawtooth',420,110,0.11,0.10,t);
    burst(1800,0.8,0.09,0.16,t);
  }
}
// клик по кнопкам интерфейса
document.addEventListener('pointerdown',e=>{
  const t=e.target;
  if(t&&t.closest&&t.closest('button,.sbtn,.tbtn,[role="button"]'))sfx('click');
},true);
// постройка и снос
const floorCount=()=>(window.__mfFloors&&typeof window.__mfFloors.count==='function')?window.__mfFloors.count():0;
if(typeof placeAt==='function'){
  const _pa=placeAt;
  placeAt=function(){
    const nb=buildings.length,nf=floorCount();
    const r=_pa.apply(this,arguments);
    try{if(buildings.length>nb||floorCount()>nf)sfx('build');}catch(e){}
    return r;
  };
}
if(typeof removeAt==='function'){
  const _rm=removeAt;
  removeAt=function(){
    const nb=buildings.length,nf=floorCount();
    const r=_rm.apply(this,arguments);
    try{if(buildings.length<nb||floorCount()<nf)sfx('remove');}catch(e){}
    return r;
  };
}
// панель в меню
(function(){
  const menu=document.getElementById('menuPanel');
  if(!menu)return;
  const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
  const box=mk('div','display:flex;align-items:center;gap:8px;margin:6px 0;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.06)');
  box.id='mfSfxMenu';
  const btn=mk('button','padding:6px 10px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:13px;cursor:pointer;white-space:nowrap');
  const sl=document.createElement('input');
  sl.type='range';sl.min='0';sl.max='100';sl.value=String(Math.round(vol*100));
  sl.style.cssText='flex:1;min-width:0';sl.title='Громкость звуков';
  const label=()=>{btn.textContent=on?'🔊 Звуки: вкл':'🔇 Звуки: выкл';};
  btn.onclick=()=>{on=!on;save();label();if(on){ensure();sfx('click');}};
  sl.oninput=()=>{vol=sl.value/100;save();if(ensure())applyVol();};
  sl.onchange=()=>{sfx('build');};
  label();
  ['mousedown','touchstart','pointerdown'].forEach(ev=>{box.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
  box.append(btn,sl);
  const mm=document.getElementById('mfMusicMenu'),sg=document.getElementById('saveGame');
  if(mm&&mm.parentNode===menu)menu.insertBefore(box,mm.nextSibling);
  else if(sg)menu.insertBefore(box,sg);
  else menu.appendChild(box);
})();
window.__mfSfx={
  play:sfx,
  isOn:()=>on,
  setOn:v=>{on=!!v;save();if(on)ensure();},
  getVol:()=>vol,
  setVol:v=>{vol=Math.max(0,Math.min(1,+v||0));save();if(ensure())applyVol();}
};
})();
