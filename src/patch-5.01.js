// 5.01 — сетевая игра по коду комнаты (Supabase Realtime Broadcast).
// Хост — авторитет: у него вся симуляция, гости шлют действия (постройка, снос, рецепт, исследование)
// и каждые ~1.5 с получают состояние мира. Облачные сохранения (cloud.js) не трогаю.
// Пока гость в комнате, snapshot() кидает ошибку: так его личное сохранение (localStorage и облако) не перезапишется чужим миром.
// Не синхронизируется: ручная добыча и ручной крафт, вставка из буфера, изменения местности (деревья, пол) от других игроков.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const menu=$('menuPanel');
if(!menu||!window.supabase||typeof SUPABASE_URL==='undefined'||typeof SUPABASE_ANON_KEY==='undefined'){console.warn('5.01: нет меню или supabase-js, сетевой игры не будет');return;}
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:40}}});
const VER='5.01',CH=40000,BAD=['__proto__','constructor','prototype','partnerId','partIds','partner','parts'],NOTOOL=['deconstruct','copy','paste'];
const myId=Math.random().toString(36).slice(2,10);
let role=null,code=null,ch=null,joined=false,players=1,note='',sid=0,lastApplied=0,lastLv='',tries=0,syncT=null,lastP=null;
const timers=[],bufs=new Map(),strokes=new Map(),outQ=[];
const toastMsg=t=>{try{if(typeof toast==='function')toast(t);}catch(e){}};

const _pa=placeAt,_rm=removeAt,_snap=snapshot;
snapshot=function(){if(role==='guest')throw new Error('Сетевая игра: сохранение отключено');return _snap.apply(this,arguments);};
placeAt=function(x,y,fd){
  if(role!=='guest')return _pa.apply(this,arguments);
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
  if(role==='guest')outQ.push({k:'r',x,y});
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
function ui(){
  const st=$('mfNetSt'),row=$('mfNetRow'),lv=$('mfNetLeave');
  if(!role){st.textContent='🌐 Сетевая игра: не подключено'+(note?' · '+note:'');row.style.display='flex';lv.style.display='none';return;}
  row.style.display='none';lv.style.display='';
  st.textContent='🌐 Комната '+code+' · '+(role==='host'?'ты хост':(joined?'ты гость':'подключение…'))+' · игроков: '+players+(note?' · '+note:'');
}

// ---------- передача ----------
function send(p){if(ch)ch.send({type:'broadcast',event:'m',payload:p});}
function sendBig(kind,obj,to){
  const s=JSON.stringify(obj),id=++sid,n=Math.ceil(s.length/CH);
  for(let i=0;i<n;i++)setTimeout(()=>{if(ch)send({t:kind,to:to||null,from:myId,sid:id,i,n,d:s.slice(i*CH,(i+1)*CH)});},i*70);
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
    for(const k in res)if(Number.isFinite(d.res[k]))res[k]=d.res[k];
    lv=d.lv;techProg=d.techProg;currentTech=d.currentTech;tick=Math.max(0,Math.floor(d.tick));
    const l=JSON.stringify(lv);
    if(l!==lastLv){lastLv=l;if(typeof applyTechs==='function')applyTechs();}
  }catch(e){console.warn('5.01 applyLite',e);}
}
function applyFull(d,id){
  try{
    restoreSave(d);
    joined=true;lastApplied=id;lastLv=JSON.stringify(lv);note='';
    toastMsg('Ты в комнате '+code);
  }catch(e){note='ошибка загрузки мира';console.warn('5.01 applyFull',e);}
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
    try{_pa(a.x,a.y,!!a.fd);}catch(e){console.warn('5.01 place',e);}
    if(a.t==='belt'&&buildings.length>before){const nb=buildingAt(a.x,a.y);if(nb)s.add(nb);}
    tool=sT;rot=sR;
  }else if(a.k==='r'){
    if(ix){try{_rm(a.x,a.y);}catch(e){console.warn('5.01 remove',e);}}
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
  }
}
function scheduleSync(){
  if(syncT||role!=='host'||players<2)return;
  syncT=setTimeout(()=>{syncT=null;if(role==='host'&&players>1)sendBig('state',lite());},150);
}
function onMsg(p){
  if(!p||p.from===myId)return;
  if(p.t==='hello'&&role==='host'){
    if(p.ver!==VER){send({t:'ver',to:p.from,from:myId,ver:VER});return;}
    sendBig('snap',_snap(),p.from);
  }else if(p.t==='acts'&&role==='host'){
    if(Array.isArray(p.a)){p.a.slice(0,2000).forEach(a=>applyAct(p.from,a));updateHUD();scheduleSync();}
  }else if((p.t==='snap'||p.t==='state')&&role==='guest'){
    onBig(p);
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
      ch.track({role:r});
      if(r==='host'){
        note='';
        timers.push(setInterval(()=>{if(role==='host'&&players>1)sendBig('state',lite());},1500));
      }else{
        timers.push(setInterval(()=>{
          while(outQ.length&&role==='guest'&&joined)send({t:'acts',from:myId,a:outQ.splice(0,400)});
          if(!joined)outQ.length=0;
        },100));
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
  if(role==='host'&&c){try{send({t:'bye',from:myId});}catch(e){}}
  timers.splice(0).forEach(clearInterval);
  clearTimeout(syncT);syncT=null;
  role=null;ch=null;joined=false;players=1;outQ.length=0;bufs.clear();strokes.clear();
  if(c)setTimeout(()=>{try{c.unsubscribe();sb.removeChannel(c);}catch(e){}},300);
  ui();
  if(reload){alert('Комната закрыта. Страница перезагрузится, чтобы вернуть твою игру.');location.reload();}
}
$('mfNetCreate').onclick=()=>{
  const al='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c='';for(let i=0;i<5;i++)c+=al[Math.floor(Math.random()*al.length)];
  open(c,'host');
};
$('mfNetJoin').onclick=()=>{
  const c=$('mfNetCode').value.trim().toUpperCase();
  if(c.length<4){note='введи код';ui();return;}
  if(!confirm('Войти в комнату '+c+'? Твой мир заменится миром хоста. Твоё личное сохранение не тронется, пока ты в комнате.'))return;
  open(c,'guest');
};
$('mfNetLeave').onclick=()=>{
  const wasGuest=role==='guest'&&joined;
  note='';
  closeRoom(false);
  if(wasGuest)location.reload();
};
window.__mfNet={role:()=>role,code:()=>code,players:()=>players};
ui();
})();
