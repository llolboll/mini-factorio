// 1.4.21 — лог входов по нику: IP вписывает триггер в Supabase, клиент его не знает и не подделывает.
// Пишем при вводе ника, сохранении в базу и загрузке мира. Не чаще раза в 3 минуты на ник, чтобы не засорять таблицу.
(function(){
'use strict';
const URL='https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/logins';
const K=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;
if(!K)return;
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const last={};
function dev(){
  const w=window.innerWidth||0,h=window.innerHeight||0;
  const small=Math.min(w,h)<700;
  return small?'mobile':'desktop';
}
function info(ev,nick){
  return {
    nickname:clean(nick),
    user_agent:navigator.userAgent||'',
    platform:navigator.platform||'',
    language:navigator.language||'',
    timezone:(Intl.DateTimeFormat().resolvedOptions().timeZone)||'',
    screen:window.screen?window.screen.width+'x'+window.screen.height:'',
    device:dev(),
    event:ev
  };
}
function send(ev,nick){
  nick=clean(nick);
  if(!nick)return;
  const now=Date.now();
  if(last[nick]&&now-last[nick]<180000)return;
  last[nick]=now;
  const body=JSON.stringify(info(ev,nick));
  fetch(URL,{method:'POST',headers:{'Content-Type':'application/json','apikey':K,'Authorization':'Bearer '+K,'Prefer':'return=minimal'},body:body}).catch(function(){});
}
// хук на ввод ника: пишем при потере фокуса или Enter, если ник изменился
const nickIn=document.getElementById('wbNick');
if(nickIn){
  let prev='';
  const fire=()=>{const n=clean(nickIn.value);if(n&&n!==prev){prev=n;send('login',n);}};
  nickIn.addEventListener('change',fire);
  nickIn.addEventListener('blur',fire);
  nickIn.addEventListener('keydown',e=>{if(e.key==='Enter')fire();});
}
// хук на сохранение и загрузку: перехватываем fetch на worlds, чтобы не зависеть от внутренностей 1.4.15/1.4.19
if(window.fetch){
  const of=window.fetch;
  window.fetch=function(u,o){
    try{
      const url=String(u||'');
      if(url.indexOf('/rest/v1/worlds')>=0&&o&&o.method){
        const m=o.method.toUpperCase();
        if(m==='POST'||m==='PATCH'||m==='PUT')send('save',clean((document.getElementById('wbNick')||{}).value));
        if(m==='GET')send('load',clean((document.getElementById('wbNick')||{}).value));
      }
    }catch(e){}
    return of.apply(this,arguments);
  };
}
// предупреждение на главном экране
const box=document.getElementById('worldBox');
if(box&&!document.getElementById('wbLogNotice')){
  const n=document.createElement('div');
  n.id='wbLogNotice';
  n.style.cssText='margin-top:8px;color:#8fa6b8;font-size:12px;text-align:center';
  n.textContent='При входе по нику сохраняются IP и данные устройства.';
  box.appendChild(n);
}
})();
