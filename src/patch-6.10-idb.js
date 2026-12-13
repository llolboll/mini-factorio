// 6.10 — сохранения миров переехали из localStorage (лимит ~5 МБ) в IndexedDB (сотни МБ).
// Игра по-прежнему обращается к localStorage синхронно, поэтому здесь стоит прослойка:
//  • большие ключи (активное сохранение mini-factorio-save-v1 и слоты миров mf-world-*) хранятся в памяти и пишутся в IndexedDB следом;
//  • загрузчик ДО старта игры читает IndexedDB и кладёт данные в window.__mfIDBData;
//  • активное сохранение дополнительно дублируется в localStorage, пока влезает (страховка при закрытии вкладки);
//  • старые миры из localStorage при старте переносятся в IndexedDB (побеждает более свежий savedAt);
//  • length/key(i) localStorage учитывают перенесённые ключи.
// Если IndexedDB недоступен (приватный режим), всё остаётся как раньше в localStorage.
(function(){
'use strict';
if(window.__mfIDBOK!==true){console.warn('6.10: IndexedDB недоступен — сохранения остаются в localStorage');return;}
const ls=window.localStorage,P=Storage.prototype;
const oGet=P.getItem,oSet=P.setItem,oRem=P.removeItem,oKey=P.key,oLen=Object.getOwnPropertyDescriptor(P,'length');
const MAIN='mini-factorio-save-v1';
const isBig=k=>k===MAIN||String(k).indexOf('mf-world-')===0;
const cache=new Map(Object.entries(window.__mfIDBData||{}));
const ts=s=>{const m=/"savedAt":"([^"]+)"/.exec(String(s).slice(0,600));return m?(Date.parse(m[1])||0):0;};

let db=null,busy=false;
const pend=new Map();
function open(){
  return new Promise((res,rej)=>{
    const r=indexedDB.open('mini-factorio',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('kv'))r.result.createObjectStore('kv');};
    r.onsuccess=()=>res(r.result);
    r.onerror=()=>rej(r.error);
  });
}
async function flush(){
  if(busy)return;
  busy=true;
  try{
    if(!db)db=await open();
    while(pend.size){
      const batch=Array.from(pend);pend.clear();
      await new Promise((res,rej)=>{
        const tx=db.transaction('kv','readwrite'),st=tx.objectStore('kv');
        batch.forEach(([k,v])=>{if(v===null)st.delete(k);else st.put(v,k);});
        tx.oncomplete=()=>res();
        tx.onerror=()=>rej(tx.error);
        tx.onabort=()=>rej(tx.error);
      });
    }
  }catch(e){console.warn('6.10: запись в IndexedDB не удалась',e);}
  finally{busy=false;if(pend.size)flush();}
}
const queue=(k,v)=>{pend.set(k,v);flush();};

P.getItem=function(k){
  if(this===ls&&isBig(k))return cache.has(k)?cache.get(k):null;
  return oGet.call(this,k);
};
P.setItem=function(k,v){
  if(this===ls&&isBig(k)){
    const s=String(v);
    cache.set(k,s);queue(k,s);
    if(k===MAIN){try{oSet.call(this,k,s);}catch(e){}}
    else{try{oRem.call(this,k);}catch(e){}}
    return;
  }
  return oSet.call(this,k,v);
};
P.removeItem=function(k){
  if(this===ls&&isBig(k)){cache.delete(k);queue(k,null);}
  return oRem.call(this,k);
};
function listKeys(){
  const out=[],n=oLen.get.call(ls);
  for(let i=0;i<n;i++){const k=oKey.call(ls,i);if(k&&!isBig(k))out.push(k);}
  cache.forEach((v,k)=>out.push(k));
  return out;
}
Object.defineProperty(P,'length',{configurable:true,enumerable:true,get(){return this===ls?listKeys().length:oLen.get.call(this);}});
P.key=function(i){
  if(this!==ls)return oKey.call(this,i);
  const l=listKeys();
  return i>=0&&i<l.length?l[i]:null;
};

try{
  const n=oLen.get.call(ls),real=[];
  for(let i=0;i<n;i++){const k=oKey.call(ls,i);if(k&&isBig(k))real.push(k);}
  real.forEach(k=>{
    const rv=oGet.call(ls,k);
    if(rv===null)return;
    const cv=cache.get(k);
    if(cv===undefined||ts(rv)>ts(cv)){cache.set(k,rv);queue(k,rv);}
    if(k!==MAIN){try{oRem.call(ls,k);}catch(e){}}
  });
}catch(e){console.warn('6.10: миграция',e);}

window.addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
window.__mfIDB={cache,flush,keys:()=>Array.from(cache.keys()),estimate:()=>navigator.storage&&navigator.storage.estimate?navigator.storage.estimate():Promise.resolve(null)};
})();
