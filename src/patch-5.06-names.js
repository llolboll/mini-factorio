// 5.06 (имена игроков) — у каждого игрока в сетевой игре есть имя. Берётся из поля «Ник игрока» в меню (то же, что для облачных миров),
// если оно пустое — «Игрок XX». Имя передаётся через присутствие в комнате (window.__mfNet.setMeta) и меняется на лету при правке ника.
// Показывается у курсоров (через window.__mfNameOf), в тосте «зашёл / вышел» и строкой «Ты: …» в плашке сетевой игры.
// Работает поверх API window.__mfNet (patch-5.04.js).
(function(){
'use strict';
const N=window.__mfNet;
if(!N){console.warn('5.06: нет сетевого API, имён игроков не будет');return;}
const $=id=>document.getElementById(id);
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,16);
const auto=()=>'Игрок '+String(N.myId||'').slice(0,2).toUpperCase();
function typed(){
  let n='';
  try{n=clean(($('mfNick')||{}).value||($('wbNick')||{}).value||localStorage.getItem('mf-nick-nick')||'');}catch(e){}
  return n;
}
const myName=()=>typed()||auto();

window.__mfNameOf=function(id,role){
  if(id===N.myId)return myName();
  try{
    const p=N.presence()[id];
    const m=p&&p[0];
    if(m&&typeof m.name==='string'&&m.name)return clean(m.name)+(m.role==='host'?' ★':'');
  }catch(e){}
  return null;
};

// строка «Ты: …» в плашке сетевой игры
const box=$('mfNet'),row=$('mfNetRow');
let line=null;
if(box&&row){
  line=document.createElement('div');
  line.style.cssText='font-size:11px;color:#9fb8c9';
  box.insertBefore(line,row);
}
function showLine(){
  if(!line)return;
  line.textContent='🙂 Ты: '+myName()+(typed()?'':' · задай ник в поле «Ник игрока»');
}

let last='';
function publish(){
  const n=myName();
  showLine();
  if(n===last)return;
  last=n;
  N.setMeta({name:n});
}
publish();
['mfNick','wbNick'].forEach(id=>{
  const el=$(id);
  if(!el)return;
  ['input','change','blur'].forEach(ev=>el.addEventListener(ev,()=>setTimeout(publish,0)));
});

// тосты «зашёл / вышел»
const known=new Map();
function toastMsg(t){try{if(window.__mf&&typeof window.__mf.toast==='function')window.__mf.toast(t);}catch(e){}}
N.onState(s=>{
  if(!s.role){known.clear();return;}
  let pr={};
  try{pr=N.presence();}catch(e){}
  const now=new Set(Object.keys(pr));
  now.forEach(id=>{
    if(id===N.myId)return;
    const m=pr[id]&&pr[id][0],nm=(m&&m.name)?clean(m.name):null;
    if(!known.has(id)){
      known.set(id,nm);
      if(s.joined||s.role==='host')toastMsg((nm||'Игрок')+' зашёл в комнату');
    }else if(nm&&known.get(id)!==nm){
      if(known.get(id))toastMsg(known.get(id)+' теперь '+nm);
      known.set(id,nm);
    }
  });
  known.forEach((nm,id)=>{
    if(!now.has(id)){known.delete(id);toastMsg((nm||'Игрок')+' вышел');}
  });
});
})();
