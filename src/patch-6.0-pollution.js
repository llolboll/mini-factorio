// 6.0 — загрязнение.
// • Работающие здания выбрасывают загрязнение в 16×16-клеточный чанк, где стоят. Раз в секунду оно поглощается землёй и деревьями
//   и растекается в соседние чанки (если в чанке его >= 20). Если в чанке >= 100, деревья там начинают гибнуть.
// • Мир при создании ЧИСТЫЙ: карта загрязнения пустая, она накапливается только от построек игроков.
// • Хранение: поле pollution в сохранении (локально, в файле и в облаке — это тот же snapshot()). Новая карта и загрузка сохранения без поля обнуляют его.
// • Сетевая игра: считает только хост (и одиночная игра); хост раз в 2 с шлёт гостям карту загрязнения сообщением 'pol'. Гибель деревьев идёт через
//   уже существующую синхронизацию местности (5.05).
// • Задел под врагов: window.__mfPollution — at/atChunk/consume/add/onTick/stats/breakdown (см. конец файла). Враги смогут «есть» загрязнение через consume().
(function(){
'use strict';
if(typeof step!=='function'||typeof buildings==='undefined'||typeof grid==='undefined'||typeof TPS==='undefined'||typeof snapshot!=='function'||typeof restoreSave!=='function'){
  console.warn('6.0: нет step/grid/snapshot — загрязнение выключено');return;
}
const CH=16,MAXC=65536;
const KEY=(cx,cy)=>cy*MAXC+cx;
const P=new Map();
// выбросы в минуту у работающего здания
const EM={miner:24,eminer:20,furnace:8,efurnace:2,boiler:60,assembler:4,pumpjack:20,refinery:12};
const GROUND=0.0002,TREE=0.002;      // поглощение в секунду: клетка земли / клетка с деревом
const SPREAD_MIN=20,SPREAD=0.01;     // порог растекания и доля, уходящая в КАЖДЫЙ из 4 соседей в секунду
const KILL_MIN=100;                  // с этого уровня в чанке гибнут деревья
const LEVELS=[[0,'Чисто'],[10,'Слабое'],[40,'Заметное'],[100,'Сильное, деревья гибнут'],[250,'Очень сильное']];
const levelName=v=>{let n=LEVELS[0][1];for(const l of LEVELS)if(v>=l[0])n=l[1];return n;};

function rateMin(b){
  if(!b)return 0;
  if(b.type==='miner')return b.electric?EM.eminer:EM.miner;
  return EM[b.type]||0;
}
function active(b){
  switch(b.type){
    case 'miner':return !b.noPower&&!b.buffer;
    case 'furnace':return !!b.recipe&&!b.buffer&&b.fuel>0&&b.timer>0;
    case 'efurnace':case 'assembler':return !!b.recipe&&!b.buffer&&b.timer>0&&b.powered!==false;
    case 'boiler':return b.burn>0;
    case 'pumpjack':return (tick-(b.run||-1e9))<TPS+10;
    case 'refinery':return b.timer>0||(tick-(b.run||-1e9))<TPS+10;
  }
  return false;
}
const role=()=>{try{return window.__mfNet?window.__mfNet.role():null;}catch(e){return null;}};

const treeCache=new Map();
function treesIn(cx,cy){
  const k=KEY(cx,cy),c=treeCache.get(k);
  if(c&&tick-c.t<5*TPS&&tick>=c.t)return c.n;
  let n=0;
  for(let y=cy*CH;y<cy*CH+CH;y++){
    const row=grid[y];if(!row)continue;
    for(let x=cx*CH;x<cx*CH+CH;x++){const cell=row[x];if(cell&&cell.type==='tree')n++;}
  }
  treeCache.set(k,{n,t:tick});
  if(treeCache.size>4000)treeCache.clear();
  return n;
}

const ring={em:[],ab:[]};
const stat={em:0,ab:0,killed:0};
const hooks=[];
function pushRing(e,a){
  ring.em.push(e);ring.ab.push(a);
  if(ring.em.length>60){ring.em.shift();ring.ab.shift();}
  stat.em=ring.em.reduce((s,v)=>s+v,0);stat.ab=ring.ab.reduce((s,v)=>s+v,0);
}
function resetStats(){ring.em.length=0;ring.ab.length=0;stat.em=0;stat.ab=0;stat.killed=0;treeCache.clear();}

function add(cx,cy,v){
  if(!(v>0)||cx<0||cy<0)return;
  const k=KEY(cx,cy);P.set(k,(P.get(k)||0)+v);
}
function pollTick(){
  let em=0,ab=0;
  for(const b of buildings){
    const r=rateMin(b);
    if(!r||!active(b))continue;
    const cx=(b.x+((b.w||1)>>1))>>4,cy=(b.y+((b.h||1)>>1))>>4;
    add(cx,cy,r/60);em+=r/60;
  }
  const inflow=new Map(),maxCx=Math.floor((W||1e5)/CH),maxCy=Math.floor((H||1e5)/CH);
  const next=new Map();
  P.forEach((v0,k)=>{
    const cx=k%MAXC,cy=(k-cx)/MAXC;
    let v=v0;
    const a=Math.min(v,GROUND*CH*CH+treesIn(cx,cy)*TREE);
    v-=a;ab+=a;
    if(v>=SPREAD_MIN){
      const out=v*SPREAD;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(d=>{
        const nx=cx+d[0],ny=cy+d[1];
        if(nx<0||ny<0||nx>=maxCx||ny>=maxCy)return;
        v-=out;
        const nk=KEY(nx,ny);inflow.set(nk,(inflow.get(nk)||0)+out);
      });
    }
    if(v>0.05)next.set(k,v);
  });
  inflow.forEach((v,k)=>next.set(k,(next.get(k)||0)+v));
  P.clear();next.forEach((v,k)=>P.set(k,v));
  // гибель деревьев
  P.forEach((v,k)=>{
    if(v<KILL_MIN)return;
    const cx=k%MAXC,cy=(k-cx)/MAXC;
    const tries=Math.min(6,1+Math.floor((v-KILL_MIN)/80));
    for(let i=0;i<tries;i++){
      if(Math.random()<0.5)continue;
      const x=cx*CH+Math.floor(Math.random()*CH),y=cy*CH+Math.floor(Math.random()*CH);
      const row=grid[y],cell=row&&row[x];
      if(cell&&cell.type==='tree'){cell.type='ground';stat.killed++;treeCache.delete(k);}
    }
  });
  pushRing(em,ab);
  hooks.forEach(f=>{try{f({chunks:P,emitted:em,absorbed:ab});}catch(e){console.warn('6.0 onTick',e);}});
}
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  if(tick%TPS===0&&role()!=='guest'){try{pollTick();}catch(e){console.warn('6.0 pollTick',e);}}
  return r;
};

// ——— сохранение / загрузка / новая карта ———
function dump(){
  const o=[];
  P.forEach((v,k)=>{if(v>=0.5){const cx=k%MAXC;o.push([cx,(k-cx)/MAXC,Math.round(v*10)/10]);}});
  return o;
}
function load(a){
  P.clear();treeCache.clear();
  if(!Array.isArray(a))return;
  for(const t of a.slice(0,20000)){
    if(Array.isArray(t)&&Number.isInteger(t[0])&&Number.isInteger(t[1])&&Number.isFinite(t[2])&&t[0]>=0&&t[1]>=0&&t[2]>0)P.set(KEY(t[0],t[1]),Math.min(1e6,t[2]));
  }
}
const _snap=snapshot;
snapshot=function(){const s=_snap.apply(this,arguments);s.pollution=dump();return s;};
const _rs=restoreSave;
restoreSave=function(d){const r=_rs.apply(this,arguments);load(d&&d.pollution);resetStats();return r;};
if(typeof startGame==='function'){
  const _sg=startGame;
  startGame=function(){const r=_sg.apply(this,arguments);P.clear();resetStats();return r;};
}
// сохранение, которое игра подгрузила до этого патча (при открытии страницы)
try{
  const raw=localStorage.getItem(typeof SAVE_KEY==='string'?SAVE_KEY:'mini-factorio-save-v1');
  if(raw&&raw.indexOf('"pollution"')>=0){const d=JSON.parse(raw);load(d&&d.pollution);}
}catch(e){}

// ——— сеть: хост шлёт карту, гость показывает ———
const N=window.__mfNet;
let rem={em:0,ab:0};
if(N){
  const isHost=id=>{try{const p=N.presence()[id];return !!(p&&p.some&&p.some(m=>m.role==='host'));}catch(e){return false;}};
  setInterval(()=>{
    try{if(N.role()==='host'&&N.players()>1)N.msg('pol',{c:dump().slice(0,1500),e:Math.round(stat.em),a:Math.round(stat.ab)});}catch(e){}
  },2000);
  N.onMsg('pol',(from,m)=>{
    if(N.role()!=='guest'||!N.joined()||!m||!Array.isArray(m.c)||!isHost(from))return;
    load(m.c);rem={em:Number(m.e)||0,ab:Number(m.a)||0};
  });
}

// ——— отображение в игре: лёгкая дымка и режим «слой загрязнения» ———
let show=false;
try{show=localStorage.getItem('mf-pol-show')==='1';}catch(e){}
function ramp(v){
  const t=Math.min(1,v/250);
  return {r:255-Math.round(60*t),g:Math.round(215*(1-t)),b:Math.round(30*(1-t)),a:0.14+0.5*t};
}
function worldOverlay(){
  if(!P.size||typeof ctx==='undefined')return;
  const cs=CH*S,sz=cs*zoom;
  const x0=Math.floor(camX/cs),y0=Math.floor(camY/cs),x1=Math.floor((camX+canvas.width/zoom)/cs),y1=Math.floor((camY+canvas.height/zoom)/cs);
  ctx.save();
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
    const v=P.get(KEY(cx,cy));
    if(!v)continue;
    const px=(cx*cs-camX)*zoom,py=(cy*cs-camY)*zoom;
    if(show){
      if(v<1)continue;
      const c=ramp(v);
      ctx.fillStyle='rgba('+c.r+','+c.g+','+c.b+','+c.a.toFixed(3)+')';
      ctx.fillRect(px,py,sz,sz);
      ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=1;ctx.strokeRect(px+.5,py+.5,sz-1,sz-1);
      if(sz>=60){ctx.fillStyle='#fff';ctx.font='bold '+Math.max(11,Math.round(sz/6))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(Math.round(v)),px+sz/2,py+sz/2);}
    }else if(v>=60){
      ctx.fillStyle='rgba(95,72,48,'+Math.min(0.3,(v-60)/900).toFixed(3)+')';
      ctx.fillRect(px,py,sz,sz);
    }
  }
  ctx.restore();
}
if(typeof draw==='function'){
  const _draw=draw;
  draw=function(){const r=_draw.apply(this,arguments);try{worldOverlay();}catch(e){}return r;};
}
// строка «Загрязнение» в описании здания
if(typeof describe==='function'&&typeof row==='function'){
  const _desc=describe;
  describe=function(b){
    const d=_desc.apply(this,arguments);
    try{
      const r=rateMin(b);
      if(r&&d&&d.rows)d.rows.push(row('Загрязнение',r+'/мин'+(active(b)?'':' (сейчас не работает)')));
    }catch(e){}
    return d;
  };
}

// ——— API (для карты и будущих врагов) ———
const api={
  CH,KEY,LEVELS,levelName,
  get show(){return show;},
  set show(v){show=!!v;try{localStorage.setItem('mf-pol-show',show?'1':'0');}catch(e){}},
  atChunk:(cx,cy)=>P.get(KEY(cx,cy))||0,
  at:(x,y)=>P.get(KEY(Math.floor(x/CH),Math.floor(y/CH)))||0,
  chunks:()=>P,
  total:()=>{let s=0;P.forEach(v=>{s+=v;});return s;},
  count:()=>{let n=0;P.forEach(v=>{if(v>=1)n++;});return n;},
  add:(x,y,amt)=>add(Math.floor(x/CH),Math.floor(y/CH),amt),
  consume:(cx,cy,amt)=>{const k=KEY(cx,cy),v=P.get(k)||0,t=Math.max(0,Math.min(v,amt));if(t>0){if(v-t>0.05)P.set(k,v-t);else P.delete(k);}return t;},
  rateMin,active,
  onTick:f=>{if(typeof f==='function')hooks.push(f);},
  stats:()=>{
    const g=role()==='guest';
    return {total:api.total(),chunks:api.count(),emitPerMin:g?rem.em:stat.em,absorbPerMin:g?rem.ab:stat.ab,treesKilled:stat.killed};
  },
  breakdown:()=>{
    const o={};
    for(const b of buildings){const r=rateMin(b);if(r&&active(b))o[b.type==='miner'&&b.electric?'eminer':b.type]=(o[b.type==='miner'&&b.electric?'eminer':b.type]||0)+r;}
    return o;
  },
  dump,load
};
window.__mfPollution=api;
})();
