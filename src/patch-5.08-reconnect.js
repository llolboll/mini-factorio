// 5.08 (переподключение) — сетевая игра переживает обрыв связи. Подключается ДО patch-5.04.js (как 5.02): оборачивает канал комнаты.
// Раньше любая ошибка канала (потеря интернета, сон вкладки на телефоне) сразу закрывала комнату, а у гостей хост «выходил» после первой же секунды разрыва.
// Теперь: 1) после первого успешного входа ошибки канала не закрывают комнату; 2) раз в секунду смотрим состояние канала, при обрыве показываем строку
// «нет связи» и каждые 6 с пробуем переподключить сокет и канал; 3) после возврата связи заново объявляем себя в комнате (присутствие), мир догоняется
// обычным снимком хоста (раз в ~1 с); 4) гости не считают хоста вышедшим, пока его нет в комнате меньше 15 с; 5) если связи нет больше 2 минут — выходим из комнаты.
// Пока соединение не установлено в первый раз, ошибки работают как раньше (комната не создаётся, «ошибка связи»).
(function(){
'use strict';
if(!window.supabase||typeof window.supabase.createClient!=='function'){console.warn('5.08: нет supabase-js, переподключения не будет');return;}
const HOST_GRACE=15000,RETRY=6000,GIVE_UP=120000;
let cur=null,offSince=0,lastRetry=0;
const net=()=>window.__mfNet;
const $=id=>document.getElementById(id);
const toastMsg=t=>{try{if(window.__mf&&typeof window.__mf.toast==='function')window.__mf.toast(t);}catch(e){}};
function hostPresent(){
  try{return Object.values(net().presence()).some(a=>a&&a.some&&a.some(m=>m.role==='host'));}catch(e){return false;}
}
function connLine(text){
  let el=$('mfNetConn');
  if(!text){if(el&&el.parentNode)el.parentNode.removeChild(el);return;}
  if(!el){
    const st=$('mfNetSt');
    if(!st||!st.parentNode)return;
    el=document.createElement('div');
    el.id='mfNetConn';
    el.style.cssText='font-size:12px;color:#ffb347';
    st.parentNode.insertBefore(el,st.nextSibling);
  }
  el.textContent=text;
}
function instrument(ch,client){
  const s={ch,client,everJoined:false,lastTrack:null};
  cur=s;
  const _sub=ch.subscribe;
  ch.subscribe=function(cb,timeout){
    return _sub.call(this,function(st){
      if(st==='SUBSCRIBED'){
        if(!s.everJoined){s.everJoined=true;return cb&&cb.apply(this,arguments);}
        return;
      }
      if(s.everJoined&&(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED'))return;
      return cb&&cb.apply(this,arguments);
    },timeout);
  };
  const _tr=ch.track;
  ch.track=function(p){s.lastTrack=p;return _tr.apply(this,arguments);};
  const _on=ch.on;
  ch.on=function(type,filter,cb){
    if(type==='presence'&&filter&&filter.event==='leave'&&typeof cb==='function'){
      const orig=cb;
      cb=function(p){
        if(p&&Array.isArray(p.leftPresences)&&p.leftPresences.some(x=>x&&x.role==='host')){
          setTimeout(()=>{if(!hostPresent())orig(p);},HOST_GRACE);
        }else orig(p);
      };
    }
    return _on.call(this,type,filter,cb);
  };
}
const _cc=window.supabase.createClient;
window.supabase.createClient=function(){
  const c=_cc.apply(this,arguments);
  const _ch=c.channel;
  if(typeof _ch==='function'){
    c.channel=function(name){
      const ch=_ch.apply(this,arguments);
      if(String(name).indexOf('mf-room-')===0)instrument(ch,c);
      return ch;
    };
  }
  return c;
};

function recovered(){
  connLine('');
  const s=cur;
  try{if(s&&s.ch&&net())s.ch.track(s.lastTrack||{role:net().role()});}catch(e){}
  toastMsg('Связь восстановлена');
}
function tick(){
  try{
    const n=net(),s=cur;
    if(!n||!s||!s.everJoined||!n.role()){
      if(offSince){offSince=0;connLine('');}
      return;
    }
    const now=Date.now();
    if(s.ch.state==='joined'){
      if(offSince){offSince=0;recovered();}
      return;
    }
    if(!offSince){offSince=now;lastRetry=now;}
    const d=now-offSince;
    connLine('🔌 Нет связи, переподключаюсь… '+Math.round(d/1000)+' с');
    if(d>GIVE_UP){
      offSince=0;connLine('');
      toastMsg('Связь потеряна, выхожу из комнаты');
      const b=$('mfNetLeave');if(b)b.click();
      return;
    }
    if(now-lastRetry>=RETRY){
      lastRetry=now;
      const rt=s.client&&s.client.realtime;
      if(rt&&typeof rt.isConnected==='function'&&!rt.isConnected()){try{rt.connect();}catch(e){}}
      else if(typeof s.ch.rejoin==='function'){try{s.ch.rejoin();}catch(e){}}
    }
  }catch(e){console.warn('5.08 tick',e);}
}
setInterval(tick,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastRetry=0;tick();}});
window.addEventListener('online',()=>{lastRetry=0;tick();});
})();
