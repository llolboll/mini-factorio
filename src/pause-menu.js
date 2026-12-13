// 6.27 — варианты меню по Esc: панель, боковая, две колонки, во весь экран и четыре анимированных фона (аврора, сетка, звёзды, конвейер).
// Выбор — список «Вид меню» вверху меню; запоминается в localStorage (mf-pause-layout). Работает только на CSS поверх #menuPanel, содержимое меню не трогается.
(function(){
'use strict';
const KEY='mf-pause-layout';
const OPTS=[['1','Панель (как раньше)'],['2','Сбоку справа'],['3','Широкая, 2 колонки'],['4','Весь экран'],['5','Весь экран · Аврора'],['6','Весь экран · Сетка'],['7','Весь экран · Звёзды'],['8','Весь экран · Конвейер']];
const M='html[data-mfpm] #menuPanel';
const A=n=>'html[data-mfpm="'+n+'"] #menuPanel';
const FULL=[4,5,6,7,8].map(A).join(',');
const ANIM=[5,6,7,8].map(A).join(',');
let css='';
css+=
A(2)+'{position:fixed!important;left:auto!important;right:0!important;top:0!important;bottom:0!important;transform:none!important;width:min(430px,94vw)!important;height:auto!important;max-height:none!important;overflow:auto!important;border-radius:var(--r,14px) 0 0 var(--r,14px)!important;box-shadow:-12px 0 40px rgba(0,0,0,.6)!important;animation:mfpmSlide .22s ease-out}'+
'@keyframes mfpmSlide{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}'+
A(3)+'{width:min(980px,96vw)!important;max-height:92vh!important;overflow:auto!important;column-count:2;column-gap:16px}'+
M+' > *{break-inside:avoid}'+
FULL+'{position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;transform:none!important;width:auto!important;height:auto!important;max-height:none!important;overflow:auto!important;border:none!important;border-radius:0!important;box-shadow:none!important;padding:28px max(16px,calc((100vw - 1240px)/2))!important;column-count:3;column-gap:22px;background:#06101a!important;z-index:200!important;animation:mfpmFade .25s ease-out}'+
'@keyframes mfpmFade{from{opacity:0}to{opacity:1}}'+
'@media(max-width:1000px){'+FULL+'{column-count:2}'+A(3)+'{column-count:1}}'+
'@media(max-width:640px){'+FULL+'{column-count:1}}'+
[4,5,6,7,8].map(n=>A(n)+' > h3:first-child').join(',')+'{column-span:all;text-align:center;font-size:30px!important;margin-bottom:14px!important}'+
[4,5,6,7,8].map(n=>A(n)+' > #mfPmWrap').join(',')+'{column-span:all;max-width:420px;margin:0 auto 16px!important}'+
ANIM+'{background:transparent!important}'+
ANIM.split(',').map(s=>s+'::before,'+s+'::after').join(',')+'{content:"";position:fixed;left:0;top:0;right:0;bottom:0;z-index:-1;pointer-events:none}'+
'html[data-mfpm="5"] #menuPanel{background:#050a14!important}'+
'html[data-mfpm="5"] #menuPanel::before{background:radial-gradient(45% 55% at 20% 25%,rgba(0,229,255,.38),transparent 70%),radial-gradient(40% 50% at 80% 30%,rgba(255,47,208,.32),transparent 70%),radial-gradient(50% 60% at 50% 95%,rgba(80,255,160,.28),transparent 70%);filter:blur(28px);animation:mfpmAur 14s ease-in-out infinite alternate}'+
'html[data-mfpm="5"] #menuPanel::after{background:radial-gradient(35% 45% at 70% 75%,rgba(122,47,255,.30),transparent 70%);filter:blur(34px);animation:mfpmAur2 19s ease-in-out infinite alternate}'+
'@keyframes mfpmAur{0%{transform:translate3d(-5%,-4%,0) scale(1.1)}100%{transform:translate3d(5%,4%,0) scale(1.35) rotate(6deg)}}'+
'@keyframes mfpmAur2{0%{transform:translate3d(6%,3%,0) scale(1.2)}100%{transform:translate3d(-6%,-3%,0) scale(1.4)}}'+
'html[data-mfpm="6"] #menuPanel{background:#050914!important}'+
'html[data-mfpm="6"] #menuPanel::before{background-image:linear-gradient(rgba(0,229,255,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(0,229,255,.2) 1px,transparent 1px);background-size:52px 52px;-webkit-mask-image:radial-gradient(ellipse at center,#000 25%,transparent 85%);mask-image:radial-gradient(ellipse at center,#000 25%,transparent 85%);animation:mfpmGrid 7s linear infinite}'+
'html[data-mfpm="6"] #menuPanel::after{top:-160px;bottom:auto;height:160px;background:linear-gradient(transparent,rgba(0,229,255,.16),rgba(255,47,208,.12),transparent);animation:mfpmScan 5.5s linear infinite}'+
'@keyframes mfpmGrid{to{background-position:52px 52px}}'+
'@keyframes mfpmScan{to{transform:translateY(calc(100vh + 320px))}}'+
'html[data-mfpm="7"] #menuPanel{background:radial-gradient(ellipse at 50% 120%,#1a3562,#050a14 70%)!important}'+
'html[data-mfpm="7"] #menuPanel::before{background-image:radial-gradient(1.5px 1.5px at 20px 30px,#fff,transparent),radial-gradient(1px 1px at 90px 140px,#cfe9ff,transparent),radial-gradient(2px 2px at 160px 70px,#fff,transparent),radial-gradient(1px 1px at 230px 210px,#ffe9a8,transparent),radial-gradient(1.5px 1.5px at 60px 250px,#fff,transparent);background-size:280px 280px;animation:mfpmStar 38s linear infinite}'+
'html[data-mfpm="7"] #menuPanel::after{background-image:radial-gradient(1px 1px at 40px 60px,#fff,transparent),radial-gradient(1px 1px at 120px 20px,#9ad,transparent),radial-gradient(1.5px 1.5px at 100px 130px,#fff,transparent),radial-gradient(1px 1px at 20px 110px,#fdc,transparent);background-size:170px 170px;opacity:.65;animation:mfpmStar2 21s linear infinite}'+
'@keyframes mfpmStar{to{background-position:0 280px}}@keyframes mfpmStar2{to{background-position:0 170px}}'+
'html[data-mfpm="8"] #menuPanel{background:#0b0d10!important}'+
'html[data-mfpm="8"] #menuPanel::before{background-image:repeating-linear-gradient(135deg,rgba(255,209,102,.09) 0 26px,transparent 26px 52px);animation:mfpmBelt 3s linear infinite}'+
'html[data-mfpm="8"] #menuPanel::after{top:auto;height:46px;background:repeating-linear-gradient(90deg,#d6a62a 0 22px,#2b2f33 22px 44px);box-shadow:0 -4px 18px rgba(214,166,42,.35);animation:mfpmBelt2 1.4s linear infinite}'+
'@keyframes mfpmBelt{to{background-position:73.5px 0}}@keyframes mfpmBelt2{to{background-position:44px 0}}'+
'@media(prefers-reduced-motion:reduce){'+ANIM.split(',').map(s=>s+','+s+'::before,'+s+'::after').join(',')+'{animation:none!important}}'+
'#mfPmWrap{margin:8px 0;padding:6px 8px;border:var(--bbd,1px solid #4a5f78);border-radius:10px;background:rgba(0,0,0,.28);font-size:12px;color:var(--tx,#d6e4f2)}'+
'#mfPmWrap select{display:block;width:100%;margin-top:4px;padding:7px 8px;border-radius:8px;border:var(--bbd,1px solid #4a5f78);background:rgba(8,14,22,.92);color:var(--tx,#e8f1ff);font-size:14px;cursor:pointer}';
const st=document.createElement('style');st.id='mfPauseMenuCss';st.textContent=css;document.head.appendChild(st);

const root=document.documentElement;
let cur='1';
try{cur=localStorage.getItem(KEY)||'1';}catch(e){}
if(!OPTS.some(o=>o[0]===cur))cur='1';
function apply(v){
  cur=v;
  if(v==='1')root.removeAttribute('data-mfpm');else root.setAttribute('data-mfpm',v);
  try{localStorage.setItem(KEY,v);}catch(e){}
  const s=document.getElementById('mfPmSel');if(s)s.value=v;
}
function ensure(){
  const p=document.getElementById('menuPanel');
  if(!p||p.querySelector('#mfPmWrap'))return;
  const w=document.createElement('div');w.id='mfPmWrap';
  w.innerHTML='<span>🎛 Вид меню</span>';
  const s=document.createElement('select');s.id='mfPmSel';
  OPTS.forEach(o=>{const e=document.createElement('option');e.value=o[0];e.textContent=o[1];s.appendChild(e);});
  s.value=cur;
  s.onchange=()=>apply(s.value);
  ['keydown','keyup'].forEach(ev=>s.addEventListener(ev,e=>e.stopPropagation()));
  w.appendChild(s);
  p.insertBefore(w,p.children[1]||null);
}
apply(cur);
ensure();
setInterval(ensure,800);
const p0=document.getElementById('menuPanel');
if(p0)new MutationObserver(ensure).observe(p0,{childList:true});
window.__mfPauseMenu={set:apply,get:()=>cur};
})();
