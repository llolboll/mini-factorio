// 5.07 (список игроков) — в плашке сетевой игры показывается список всех, кто в комнате: цветная точка (тот же цвет, что у курсора),
// имя (из 5.06), ★ у хоста, «ты» у тебя. У хоста рядом с каждым гостем кнопка ✕ — убрать из комнаты.
// Убранный гость получает сообщение от хоста, показывает предупреждение и выходит (страница перезагружается и возвращает его личную игру).
// Бана нет: убранный может зайти снова, у него будет новый id. Работает поверх API window.__mfNet (patch-5.04.js).
(function(){
'use strict';
const N=window.__mfNet;
if(!N){console.warn('5.07: нет сетевого API, списка игроков не будет');return;}
const $=id=>document.getElementById(id);
const box=$('mfNet'),row=$('mfNetRow');
if(!box||!row){console.warn('5.07: нет плашки сетевой игры, списка игроков не будет');return;}
const list=document.createElement('div');
list.style.cssText='display:none;flex-direction:column;gap:2px;max-height:130px;overflow:auto;font-size:12px';
box.insertBefore(list,row);

function hue(id){let h=0;for(let i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))%360;return h;}
function nameOf(id,role){
  let n=null;
  try{if(typeof window.__mfNameOf==='function')n=window.__mfNameOf(id,role);}catch(e){}
  return n||(role==='host'?'Хост ★':'Гость '+id.slice(0,2));
}
function isHost(id){
  try{const p=N.presence()[id];return !!(p&&p.some&&p.some(m=>m.role==='host'));}catch(e){return false;}
}
function render(){
  if(!N.role()){list.style.display='none';list.textContent='';return;}
  let pr={};
  try{pr=N.presence();}catch(e){}
  const ids=Object.keys(pr);
  if(!ids.length){list.style.display='none';return;}
  ids.sort((a,b)=>{
    const ra=isHost(a)?0:1,rb=isHost(b)?0:1;
    if(ra!==rb)return ra-rb;
    if(a===N.myId)return -1;
    if(b===N.myId)return 1;
    return a<b?-1:1;
  });
  list.textContent='';
  list.style.display='flex';
  const iAmHost=N.role()==='host';
  ids.forEach(id=>{
    const m=pr[id]&&pr[id][0],role=m&&m.role==='host'?'host':'guest',me=id===N.myId;
    const r=document.createElement('div');
    r.style.cssText='display:flex;align-items:center;gap:6px';
    const dot=document.createElement('span');
    dot.style.cssText='width:9px;height:9px;border-radius:50%;flex:none;background:hsl('+hue(id)+',85%,62%)';
    const nm=document.createElement('span');
    nm.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#e8f1ff';
    nm.textContent=nameOf(id,role)+(me?' (ты)':'');
    r.append(dot,nm);
    if(iAmHost&&!me){
      const k=document.createElement('button');
      k.className='tbtn';k.textContent='✕';k.title='Убрать из комнаты';
      k.style.cssText='padding:1px 6px';
      k.onclick=()=>{
        if(!confirm('Убрать «'+nameOf(id,role)+'» из комнаты?'))return;
        N.msg('kick',{},id);
      };
      r.appendChild(k);
    }
    list.appendChild(r);
  });
}
N.onState(render);
setInterval(render,2000);

N.onMsg('kick',(from)=>{
  if(N.role()!=='guest'||!isHost(from))return;
  try{alert('Хост убрал тебя из комнаты.');}catch(e){}
  const b=$('mfNetLeave');
  if(b)b.click();
});
render();
})();
