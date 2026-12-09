// 5.04 — сетевая игра по коду комнаты (Supabase Realtime Broadcast). Заменяет patch-5.03.js (5.03 остаётся в репо, но не подключается).
// Хост — авторитет по миру: у него вся симуляция, раз в ~1 с (и через 0.4 с после чужих действий) он шлёт гостям состояние мира.
// Раздельные инвентари: у каждого игрока свой. Гость начинает со стартовым набором (или с тем, что накопил в этой комнате раньше),
// хост свой инвентарь никому не отдаёт. Чужие действия применяются на «временном» инвентаре отправителя, так что свой инвентарь они не трогают.
// Задержка: все действия (и хоста, и гостей) летят сразу ВСЕМ участникам и применяются у них сразу, не дожидаясь снимка мира.
// Новое в 5.04: API расширений window.__mfNet (act/on — свои действия, msg/onMsg — свои сообщения, onState, presence, setMeta),
// через него подключаются остальные сетевые патчи (перекладка руками: patch-5.04-hand.js).
// Пока гость в комнате, snapshot() кидает ошибку: так его личное сохранение (localStorage и облако) не перезапишется чужим миром.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const menu=$('menuPanel');
if(!menu||!window.supabase||typeof SUPABASE_URL==='undefined'||typeof SUPABASE_ANON_KEY==='undefined'){console.warn('5.04: нет меню или supabase-js, сетевой игры не будет');return;}
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:100}}});
const VER='5.04',CH=40000,BAD=['__proto__','constructor','prototype','partnerId','partIds','partner','parts'],NOTOOL=['deconstruct','copy','paste'];
const KIT={miner:3,furnace:3,belt:30,inserter:4,storage:1,assembler:1,lab:1,ironPlate:30,wood:10};
const myId=Math.random().toString(36).slice(2,10);
let role=null,code=null,ch=null,joined=false,players=1,note='',sid=0,lastApplied=0,lastLv='',tries=0,syncT=null,lastP=null,applying=false,trackMeta={};
const timers=[],bufs=new Map(),strokes=new Map(),outQ=[],extActs={},extMsgs={},stateCbs=[];
const toastMsg=t=>{try{if(typeof toast==='function')toast(t);}catch(e){}};

// ---------- инвентарь ----------
const mf=()=>window.__mf;
const getInv=()=>{const m=mf();return m&&typeof m.inv==='function'?m.inv():null;};
function invCopy(){const I=getInv(),o={};if(I)for(const k in I)if(I[k]>0)o[k]=I[k];return o;}
function fillInv(I,src){
  for(const k in I)delete I[k];
  if(src)for(const k in src){const v=Number(src[k]);if(typeof k==='string'&&!BAD.includes(k)&&Number.isFinite(v)&&v>0)I[k]=Math.floor(v);}
}
function withInv(scratch,fn){
  const I=getInv();
  if(!I){fn();return;}
  const save=Object.assign({},I);
  fillInv(I,scratch);
  try{fn();}finally{fillInv(I,save);}
}
const invKey=()=>'mf-net-inv-'+code;
function saveGuestInv(){try{if(role==='guest'&&joined&&code)localStorage.setItem(invKey(),JSON.stringify(invCopy()));}catch(e){}}

// ---------- перехват действий ----------
const _pa=placeAt,_rm=removeAt,_snap=snapshot;
const live=()=>role&&!applying&&!(role==='guest'&&!joined);
snapshot=function(){if(role==='guest')throw new Error('Сетевая игра: сохранение отключено');return _snap.apply(this,arguments);};
placeAt=function(x,y,fd){
  if(!live())return _pa.apply(this,arguments);
  const ex=(x>=0&&y>=0&&x<W&&y<H)?buildingAt(x,y):null;
  const opensUI=!fd&&ex&&(ex.type==='lab'||(typeof hasRecipeUI==='function'&&hasRecipeUI(ex)));
  const r=_pa.apply(this,arguments);
  if(!opensUI&&tool&&!NOTOOL.includes(tool)&&toolUnlocked(tool)){
    let px,py;
    if(fd&&lastP&&Math.abs(lastP.x-x)+Math.abs(lastP.y-y)===1){px=lastP.x;py=lastP.y;}
    lastP={x,y};
    outQ.push({k:'p',t:tool,r:rot,x,y,fd:fd?1:0,px,py});
  }
  return r;
};
removeAt=function(x,y){
  const r=_rm.apply(this,arguments);
  if(live())outQ.push({k:'r',x,y});
  return r;
};
if(typeof pasteAt==='function'){
  const _ps=pasteAt;
  pasteAt=function(){if(role==='guest'){toastMsg('В сетевой игре вставка пока не работает');return;}return _ps.apply(this,arguments);};
}
const _or=openRecipes;
openRecipes=function(b){
  _or.apply(this,arguments);
  if(role!=='guest')return;
  const keys=Object.keys(b.type==='assembler'?assemblerRecipes:furnaceRecipes),btns=$('recipeList').children;
  for(let i=0;i<btns.length&&i<keys.length;i++){
    if(btns[i].disabled)continue;
    const key=keys[i];
    btns[i].onclick=()=>{b.recipe=key;b.inputs={};b.timer=0;outQ.push({k:'rc',x:b.x,y:b.y,r:key});openRecipes(b);};
  }
};
const _br=buildResearch;
buildResearch=function(){
  _br.apply(this,arguments);
  if(role!=='guest')return;
  document.querySelectorAll('#rTree .tile').forEach(el=>{
    const k=el.dataset.k;
    el.onclick=()=>{showTip(k);if(techAvailable(k)){currentTech=k;refreshResearch();outQ.push({k:'rs',t:k});}};
  });
};

// ---------- меню ----------
const box=document.createElement('div');
box.id='mfNet';
box.style.cssText='display:flex;flex-direction:column;gap:4px;margin:0;padding:4px 6px;border-radius:8px;background:rgba(255,255,255,.06)';
box.innerHTML='<div id="mfNetSt" style="font-size:12px"></div>'+
  '<div id="mfNetRow" style="display:flex;gap:4px;align-items:center"><button class="tbtn" id="mfNetCreate">Создать</button>'+
  '<input id="mfNetCode" maxlength="5" placeholder="КОД" style="flex:1;min-width:0;width:50px;text-transform:uppercase">'+
  '<button class="tbtn" id="mfNetJoin">Войти</button></div>'+
  '<button class="tbtn" id="mfNetLeave" style="display:none">Выйти из комнаты</button>';
['mousedown','touchstart','pointerdown'].forEach(ev=>{box.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
const sg=$('saveGame');
if(sg)menu.insertBefore(box,sg);else menu.appendChild(box);
function uiDraw(){
  const st=$('mfNetSt'),row=$('mfNetRow'),lv=$('mfNetLeave');
  if(!role){st.textContent='🌐 Сетевая игра: не подключено'+(note?' · '+note:'');row.style.display='flex';lv.style.display='none';return;}
  row.style.display='none';lv.style.display='';
  st.textContent='🌐 Комната '+code+' · '+(role==='host'?'ты хост':(joined?'ты гость':'подключение…'))+' · игроков: '+players+(note?' · '+note:'');
}
function ui(){
  uiDraw();
  stateCbs.forEach(f=>{try{f({role,joined,players,code});}catch(e){console.warn('5.04 onState',e);}});
}

// ---------- передача ----------
function send(p){if(ch)ch.send({type:'broadcast',event:'m',payload:p});}
function sendBig(kind,obj,to){
  const s=JSON.stringify(obj),id=++sid,n=Math.ceil(s.length/CH);
  for(let i=0;i<n;i++)setTimeout(()=>{if(ch)send({t:kind,to:to||null,from:myId,sid:id,i,n,d:s.slice(i*CH,(i+1)*CH)});},i*25);
}
function lite(){
  const ids=new Map(buildings.map((b,i)=>[b,i]));
  const bs=buildings.map(b=>{
    const o={};
    Object.keys(b).forEach(k=>{if(k!=='partner'&&k!=='parts')o[k]=b[k];});
    if(b.partner)o.partnerId=ids.get(b.partner);
    if(b.parts)o.partIds=b.parts.map(p=>ids.get(p));
    return o;
  });
  return {buildings:bs,underground,items,res,lv,techProg,currentTech,tick};
}
function applyLite(d){
  try{
    const bs=d.buildings.map(o=>{const b={};Object.keys(o).forEach(k=>{if(!BAD.includes(k))b[k]=o[k];});return b;});
    d.buildings.forEach((o,i)=>{
      if(o.partnerId!==undefined)bs[i].partner=bs[o.partnerId];
      if(o.partIds)bs[i].parts=o.partIds.map(j=>bs[j]);
    });
    buildings=[];occ.clear();bs.forEach(addBuilding);
    underground=d.underground;items=d.items;pipeDirty=true;powerDirty=true;
    for(const k in res)if(k!=='wood'&&Number.isFinite(d.res[k]))res[k]=d.res[k];
    lv=d.lv;techProg=d.techProg;currentTech=d.currentTech;tick=Math.max(0,Math.floor(d.tick));
    const l=JSON.stringify(lv);
    if(l!==lastLv){lastLv=l;if(typeof applyTechs==='function')applyTechs();}
  }catch(e){console.warn('5.04 applyLite',e);}
}
function applyFull(d,id){
  try{
    let start=null;
    try{start=JSON.parse(localStorage.getItem(invKey())||'null');}catch(e){}
    if(!start||typeof start!=='object')start=Object.assign({},KIT);
    restoreSave(d);
    const I=getInv();
    if(I)fillInv(I,start);
    if(mf()&&typeof mf().render==='function')mf().render(true);
    joined=true;lastApplied=id;lastLv=JSON.stringify(lv);note='';
    timers.push(setInterval(saveGuestInv,5000));
    toastMsg('Ты в комнате '+code);
  }catch(e){note='ошибка загрузки мира';console.warn('5.04 applyFull',e);}
  ui();
}
function onBig(p){
  if(p.to&&p.to!==myId)return;
  const key=p.from+':'+p.sid;
  let b=bufs.get(key);
  if(!b){b={n:p.n,parts:[],got:0};bufs.set(key,b);if(bufs.size>6)bufs.delete(bufs.keys().next().value);}
  if(b.parts[p.i]===undefined){b.parts[p.i]=p.d;b.got++;}
  if(b.got!==b.n)return;
  bufs.delete(key);
  let d;try{d=JSON.parse(b.parts.join(''));}catch(e){return;}
  if(p.t==='snap')applyFull(d,p.sid);
  else if(joined&&p.sid>lastApplied){lastApplied=p.sid;applyLite(d);}
}
function applyAct(from,a){
  if(!a||typeof a!=='object')return;
  const ix=Number.isInteger(a.x)&&Number.isInteger(a.y)&&a.x>=0&&a.y>=0&&a.x<W&&a.y<H;
  if(a.k==='p'){
    if(!ix||typeof a.t!=='string'||NOTOOL.includes(a.t)||!toolUnlocked(a.t)||!Number.isInteger(a.r))return;
    const ex=buildingAt(a.x,a.y);
    if(!a.fd&&ex&&(ex.type==='lab'||(typeof hasRecipeUI==='function'&&hasRecipeUI(ex))))return;
    const sT=tool,sR=rot;
    tool=a.t;rot=((a.r%4)+4)%4;
    let s=strokes.get(from);
    if(!s||!a.fd){s=new Set();strokes.set(from,s);}
    if(a.fd&&a.t==='belt'&&Number.isInteger(a.px)&&Number.isInteger(a.py)){
      const pb=buildingAt(a.px,a.py);
      if(pb&&s.has(pb))pb.dir=rot;
    }
    const before=buildings.length;
    try{_pa(a.x,a.y,!!a.fd);}catch(e){console.warn('5.04 place',e);}
    if(a.t==='belt'&&buildings.length>before){const nb=buildingAt(a.x,a.y);if(nb)s.add(nb);}
    tool=sT;rot=sR;
  }else if(a.k==='r'){
    if(ix){try{_rm(a.x,a.y);}catch(e){console.warn('5.04 remove',e);}}
  }else if(a.k==='rc'){
    if(!ix)return;
    const b=buildingAt(a.x,a.y);
    if(!b||!['assembler','furnace','efurnace'].includes(b.type))return;
    const rs=b.type==='assembler'?assemblerRecipes:furnaceRecipes;
    if(typeof a.r!=='string'||!Object.hasOwn(rs,a.r))return;
    const lt=b.type==='assembler'&&recipeLocked[a.r];
    if(lt&&lvl(lt)<1)return;
    b.recipe=a.r;b.inputs={};b.timer=0;
  }else if(a.k==='rs'){
    if(typeof a.t==='string'&&Object.hasOwn(techs,a.t)&&techAvailable(a.t))currentTech=a.t;
  }else if(a.k==='x'){
    const f=(typeof a.n==='string'&&Object.hasOwn(extActs,a.n))?extActs[a.n]:null;
    if(f){try{f(from,a.d);}catch(e){console.warn('5.04 ext act',a.n,e);}}
  }
}
function scheduleSync(){
  if(syncT||role!=='host'||players<2)return;
  syncT=setTimeout(()=>{syncT=null;if(role==='host'&&players>1)sendBig('state',lite());},400);
}
function onMsg(p){
  if(!p||p.from===myId)return;
  if(p.t==='hello'&&role==='host'){
    if(p.ver!==VER){send({t:'ver',to:p.from,from:myId,ver:VER});return;}
    const s=_snap();delete s.inv;delete s.invVer;
    sendBig('snap',s,p.from);
  }else if(p.t==='acts'&&role&&(role==='host'||joined)){
    if(Array.isArray(p.a)){
      applying=true;
      try{withInv(p.i,()=>{p.a.slice(0,2000).forEach(a=>applyAct(p.from,a));});}finally{applying=false;}
      updateHUD();
      if(role==='host')scheduleSync();
    }
  }else if((p.t==='snap'||p.t==='state')&&role==='guest'){
    onBig(p);
  }else if(p.t==='u'&&role&&(role==='host'||joined)){
    if(p.to&&p.to!==myId)return;
    const f=(typeof p.n==='string'&&Object.hasOwn(extMsgs,p.n))?extMsgs[p.n]:null;
    if(f){try{f(p.from,p.d);}catch(e){console.warn('5.04 ext msg',p.n,e);}}
  }else if(p.t==='ver'&&role==='guest'&&p.to===myId){
    note='у хоста версия '+p.ver;closeRoom(false);
  }else if(p.t==='bye'&&role==='guest'){
    hostGone();
  }
}
function onPresence(){
  if(!ch)return;
  players=Object.keys(ch.presenceState()).length||1;
  ui();
}
function hostGone(){
  const was=joined;
  note='хост вышел';
  closeRoom(was);
}
function flushActs(){
  if(!role||!outQ.length)return;
  if((role==='guest'&&!joined)||(role==='host'&&players<2)){outQ.length=0;return;}
  while(outQ.length)send({t:'acts',from:myId,i:invCopy(),a:outQ.splice(0,400)});
}

// ---------- комната ----------
function open(c,r){
  if(role)return;
  code=c;role=r;joined=false;tries=0;note='';players=1;lastApplied=0;lastP=null;
  ch=sb.channel('mf-room-'+c,{config:{broadcast:{self:false,ack:false},presence:{key:myId}}});
  ch.on('broadcast',{event:'m'},({payload})=>onMsg(payload));
  ch.on('presence',{event:'sync'},onPresence);
  ch.on('presence',{event:'leave'},({leftPresences})=>{
    if(role==='guest'&&joined&&leftPresences&&leftPresences.some(x=>x.role==='host'))hostGone();
  });
  ch.subscribe(st=>{
    if(st==='SUBSCRIBED'){
      ch.track(Object.assign({role:r},trackMeta));
      timers.push(setInterval(flushActs,30));
      if(r==='host'){
        note='';
        timers.push(setInterval(()=>{if(role==='host'&&players>1)sendBig('state',lite());},1000));
      }else{
        hello();
      }
    }else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){
      note='ошибка связи';closeRoom(false);
    }
    ui();
  });
  ui();
}
function hello(){
  if(role!=='guest'||joined)return;
  if(++tries>4){note='комната не найдена';closeRoom(false);return;}
  send({t:'hello',from:myId,ver:VER});
  setTimeout(hello,2500);
}
function closeRoom(reload){
  const c=ch;
  saveGuestInv();
  if(role==='host'&&c){try{send({t:'bye',from:myId});}catch(e){}}
  timers.splice(0).forEach(clearInterval);
  clearTimeout(syncT);syncT=null;
  role=null;ch=null;joined=false;players=1;outQ.length=0;bufs.clear();strokes.clear();
  if(c)setTimeout(()=>{try{c.unsubscribe();sb.removeChannel(c);}catch(e){}},300);
  ui();
  if(reload){alert('Комната закрыта. Страница перезагрузится, чтобы вернуть твою игру.');location.reload();}
}
window.addEventListener('pagehide',saveGuestInv);
$('mfNetCreate').onclick=()=>{
  const al='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c='';for(let i=0;i<5;i++)c+=al[Math.floor(Math.random()*al.length)];
  open(c,'host');
};
$('mfNetJoin').onclick=()=>{
  const c=$('mfNetCode').value.trim().toUpperCase();
  if(c.length<4){note='введи код';ui();return;}
  if(!confirm('Войти в комнату '+c+'? Твой мир заменится миром хоста, инвентарь будет отдельный. Твоё личное сохранение не тронется, пока ты в комнате.'))return;
  open(c,'guest');
};
$('mfNetLeave').onclick=()=>{
  const wasGuest=role==='guest'&&joined;
  note='';
  closeRoom(false);
  if(wasGuest)location.reload();
};
window.__mfNet={
  role:()=>role,code:()=>code,players:()=>players,joined:()=>joined,myId,
  live:()=>!!live(),
  act:(n,d)=>{if(live())outQ.push({k:'x',n,d});},
  on:(n,f)=>{extActs[n]=f;},
  msg:(n,d,to)=>{if(role&&(role==='host'||joined))send({t:'u',from:myId,n,d,to:to||null});},
  onMsg:(n,f)=>{extMsgs[n]=f;},
  onState:f=>{stateCbs.push(f);},
  presence:()=>ch?ch.presenceState():{},
  setMeta:m=>{trackMeta=Object.assign({},m);if(ch&&role)ch.track(Object.assign({role},trackMeta));},
  invCopy,withInv
};
ui();
})();
