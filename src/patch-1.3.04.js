// 1.3.04 — LOD при зуме <= 0.50, показ версии, режим админа (код в меню): креатив-набор, все технологии, энергия, стресс-тест. Вход в облако через Google — в src/cloud.js.
(function(){
'use strict';
const VERSION='1.3.04';
const LOW_ZOOM=0.5;
const low=()=>zoom<=LOW_ZOOM+1e-9;
const ADMIN_HASH='a5c8451bae8cf949d6b76e806e5f623b6e85c7d1f4fcd4f9c581167470a31f32';
const ADMIN_KEY='mf-admin';

const el=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};

/* ——— версия ——— */
function showVersion(){
  const l=el('div','position:fixed;right:8px;bottom:0;font:10px Arial,sans-serif;color:#9fb8c9;opacity:.55;z-index:5;pointer-events:none');
  const upd=()=>{l.textContent='v'+VERSION+(low()?' · LOD':'');};
  upd();setInterval(upd,250);
  document.body.appendChild(l);
  const h=document.querySelector('#startScreen h1');if(h)h.textContent+=' '+VERSION;
  const m=document.querySelector('#menuPanel h3');if(m)m.textContent+=' · v'+VERSION;
}
showVersion();

/* ——— упрощённая отрисовка при зуме <= 0.50 ——— */
const TERRAIN={ground:'#c8a05e',tree:'#68883a',water:'#2f7d8c',ironOre:'#7d8a99',copperOre:'#c8733f',coal:'#2a2c2e'};
const _drawTerrain=drawTerrain;
drawTerrain=function(x,y){
  if(!low())return _drawTerrain(x,y);
  const sz=S*zoom,px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
  const L=Math.floor(px),T=Math.floor(py);
  ctx.fillStyle=TERRAIN[grid[y][x].type]||TERRAIN.ground;
  ctx.fillRect(L,T,Math.ceil(px+sz)-L,Math.ceil(py+sz)-T);
};
function skipWhenLow(name){
  const orig=window[name];
  if(typeof orig!=='function')return;
  window[name]=function(){
    if(low())return;
    return orig.apply(this,arguments);
  };
}
skipWhenLow('drawTrees');
skipWhenLow('drawItemIcon');
skipWhenLow('drawPoles');
skipWhenLow('drawParts');
function flat(name,colorOf){
  const orig=window[name];
  if(typeof orig!=='function')return;
  window[name]=function(b,ghost){
    if(!low()||ghost)return orig.apply(this,arguments);
    const sz=S*zoom,px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
    ctx.fillStyle=colorOf(b);
    ctx.fillRect(px,py,(b.w||1)*sz,(b.h||1)*sz);
  };
}
flat('drawMinerG',b=>b.electric?'#2f5d7a':'#55606a');
flat('drawFurnaceG',()=>'#6a5446');
flat('drawEFurnaceG',()=>'#4b5a68');
flat('drawAssemblerG',()=>'#3a5068');
flat('drawBoilerG',()=>'#7b8590');
flat('drawTurbineG',()=>'#5a8798');
flat('drawPumpG',()=>'#3d86b3');
flat('drawStorageG',()=>'#b88442');
flat('drawLabG',()=>'#5f7f6c');
flat('drawBelt',()=>'#3a4147');
flat('drawUBelt',()=>'#343d44');
flat('drawPipe',()=>'#2a5f86');
flat('drawSplitterCell',()=>'#6b4a1f');
flat('drawInserter',()=>'#c8742a');

/* ——— режим админа ——— */
const BUILD=['belt','undergroundBelt','splitter','inserter','electricInserter','longInserter','pipe','undergroundPipe','storage','miner','electricMiner','furnace','electricFurnace','assembler','lab','pump','boiler','turbine','pumpjack','refinery'];
const RAW=['ironOre','copperOre','coal','wood','ironPlate','copperPlate','gear','wire','circuit','advCircuit','beltPart','inserterPart','sulfur','plastic','redScience','greenScience','blueScience'];

let panel=null,panelMsg=null,godPower=false,godBtn=null,stressBusy=false;
function note(t){if(panelMsg)panelMsg.textContent=t;}

function unlockAll(){
  if(typeof techs==='undefined'||typeof lv==='undefined')return;
  Object.keys(techs).forEach(k=>{if(!lv[k])lv[k]=1;});
  if(typeof applyTechs==='function')applyTechs();
  if(typeof refreshResearch==='function'){try{refreshResearch();}catch(e){}}
}
function creativeKit(){
  try{
    unlockAll();
    const s=snapshot();
    s.inv=Object.assign({},s.inv);
    BUILD.concat(RAW).forEach(k=>{s.inv[k]=Math.max(s.inv[k]||0,200);});
    restoreSave(s);
    note('Креатив: все технологии и по 200 каждого предмета в инвентаре');
  }catch(e){console.error(e);note('Не удалось выдать набор: '+e.message);}
}
setInterval(()=>{
  if(godPower&&typeof res!=='undefined')res.power=(typeof POWER_CAP==='number'?POWER_CAP:1000);
},200);

/* ——— стресс-тест ——— */
const ST_N=5000,ST_SEC=4,ST_WARM=1000,ST_ITEMS=0.33;
const ST_STAGES=[1,0.8,0.6,0.51,0.45,0.35,0.25];
let seed=12345;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function can(x,y,w,h){
  if(x<1||y<1||x+w>W-1||y+h>H-1)return false;
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    if(grid[y+dy][x+dx].type==='water'||buildingAt(x+dx,y+dy))return false;
  }
  return true;
}
function scatter(count,w,h,make){
  for(let i=0;i<count;i++){
    for(let t=0;t<80;t++){
      const x=1+Math.floor(rnd()*(W-2-w)),y=1+Math.floor(rnd()*(H-2-h));
      if(can(x,y,w,h)){addBuilding(make(x,y));break;}
    }
  }
}
function populate(){
  const N=ST_N;
  const A=Math.round(N*.03),M=Math.round(N*.04),F=Math.round(N*.06),I=Math.round(N*.10),P=Math.round(N*.06);
  const B=Math.max(0,N-(A+M+F+I+P));
  scatter(A,3,3,(x,y)=>({type:'assembler',x,y,w:3,h:3,recipe:null,inputs:{},buffer:null,bufCount:0,timer:0}));
  scatter(M,3,3,(x,y)=>({type:'miner',x,y,w:3,h:3,resource:'ironOre',timer:0,buffer:null,bufCount:0,electric:false,extra:0}));
  scatter(F,2,2,(x,y)=>({type:'furnace',x,y,w:2,h:2,recipe:null,inputs:{},buffer:null,bufCount:0,timer:0,coal:0,fuel:0}));
  let belts=0,guard=0;
  while(belts<B&&guard++<B*20){
    const horiz=rnd()<.5,len=8+Math.floor(rnd()*18);
    const dir=horiz?(rnd()<.5?0:2):(rnd()<.5?1:3);
    const x0=1+Math.floor(rnd()*(W-2)),y0=1+Math.floor(rnd()*(H-2));
    for(let i=0;i<len&&belts<B;i++){
      const x=horiz?(dir===0?x0+i:x0-i):x0,y=horiz?y0:(dir===1?y0+i:y0-i);
      if(!can(x,y,1,1))break;
      addBuilding({type:'belt',x,y,dir});belts++;
      if(rnd()<ST_ITEMS)items.push({x,y,item:rnd()<.5?'ironOre':'copperOre',lane:rnd()<.5?0:1,progress:rnd()*.9});
    }
  }
  scatter(I,1,1,(x,y)=>({type:'inserter',x,y,dir:Math.floor(rnd()*4),timer:0,held:null,electric:false}));
  scatter(P,1,1,(x,y)=>({type:'pipe',x,y,fluid:null,amount:0}));
}
function centerCam(){
  camX=W*S/2-canvas.width/zoom/2;
  camY=H*S/2-canvas.height/zoom/2;
}
function summ(z,t){
  if(!t.length)return{z,lod:z<=0.5,avg:0,min:0,p95:0};
  const mean=t.reduce((a,b)=>a+b,0)/t.length;
  const s=t.slice().sort((a,b)=>a-b);
  return{z,lod:z<=0.5,avg:1000/mean,min:1000/s[s.length-1],p95:s[Math.floor(s.length*0.95)]};
}
function stressUI(){
  const box=el('div','position:fixed;left:8px;top:8px;z-index:9999;max-width:min(600px,96vw);background:rgba(8,17,26,.94);color:#e8f1ff;border:1px solid #7fd4ff;border-radius:8px;padding:8px 10px;font:12px/1.45 monospace;white-space:pre-wrap');
  const pre=el('div');
  const row=el('div','display:none;gap:6px;margin-top:6px');
  const copy=el('button','padding:4px 10px;cursor:pointer','Копировать');
  const close=el('button','padding:4px 10px;cursor:pointer','Закрыть');
  row.appendChild(copy);row.appendChild(close);
  box.appendChild(pre);box.appendChild(row);document.body.appendChild(box);
  close.onclick=()=>box.remove();
  return{say:t=>{pre.textContent=t;},done:txt=>{row.style.display='flex';copy.onclick=()=>{try{navigator.clipboard.writeText(txt);copy.textContent='Скопировано';}catch(e){copy.textContent='Выделите текст вручную';}};}};
}
function runStress(){
  if(stressBusy)return;
  if(!confirm('Стресс-тест заменит текущую карту новой с 5000 зданий и займёт около 40 секунд. Сохранение и облако не будут затронуты, но после теста обновите страницу, чтобы вернуть свою карту. Запустить?'))return;
  stressBusy=true;
  try{Storage.prototype.setItem=function(){};Storage.prototype.removeItem=function(){};}catch(e){}
  const _fetch=window.fetch;
  if(_fetch)window.fetch=function(u,o){
    const m=String((o&&o.method)||'GET').toUpperCase();
    if(m!=='GET'&&m!=='HEAD')return Promise.reject(new Error('stress-test: запись заблокирована'));
    return _fetch.apply(this,arguments);
  };
  const ui=stressUI();
  ui.say('СТРЕСС-ТЕСТ: подготовка…');
  const menu=document.getElementById('menuPanel');if(menu)menu.classList.remove('open');
  try{startGame();}catch(e){console.error(e);}
  populate();
  const rows=[];let i=0,stageNo=0;
  function runStage(z,done){
    const times=[],t0=performance.now();
    let last=t0,lastUi=t0;
    stageNo++;
    function f(now){
      zoom=z;centerCam();
      const dt=now-last;last=now;
      if(now-t0>ST_WARM)times.push(dt);
      if(now-lastUi>400){
        lastUi=now;
        ui.say('СТРЕСС-ТЕСТ (не трогайте мышь)\nЗданий: '+buildings.length+', предметов: '+items.length+'\nШаг '+stageNo+'/'+ST_STAGES.length+': зум '+z+(z<=0.5?' (LOD)':'')+' — сейчас '+Math.round(1000/Math.max(dt,0.1))+' FPS');
      }
      if(now-t0<ST_WARM+ST_SEC*1000)requestAnimationFrame(f);else done(summ(z,times));
    }
    requestAnimationFrame(f);
  }
  const pad=(v,n)=>String(v).padEnd(n);
  function finish(){
    zoom=1;centerCam();
    let txt='СТРЕСС-ТЕСТ ГОТОВ (v'+VERSION+')\nЗданий: '+buildings.length+', предметов: '+items.length+'\nОкно: '+innerWidth+'x'+innerHeight+', DPR '+devicePixelRatio+'\n\n';
    txt+=pad('зум',6)+pad('режим',10)+pad('FPS ср.',10)+pad('FPS мин.',10)+'p95 кадра, мс\n';
    rows.forEach(r=>{txt+=pad(r.z,6)+pad(r.lod?'LOD':'обычный',10)+pad(r.avg.toFixed(1),10)+pad(r.min.toFixed(1),10)+r.p95.toFixed(1)+'\n';});
    txt+='\nСохранение не затронуто. Обновите страницу, чтобы вернуть свою карту.';
    ui.say(txt);ui.done(txt);console.table(rows);
    stressBusy=false;
  }
  function next(){
    if(i>=ST_STAGES.length)return finish();
    runStage(ST_STAGES[i++],r=>{rows.push(r);next();});
  }
  setTimeout(next,500);
}

/* ——— панель админа и ввод кода ——— */
function buildPanel(){
  panel=el('div','position:fixed;left:8px;top:120px;z-index:20;display:none;flex-direction:column;gap:5px;width:210px;padding:8px;background:rgba(10,20,30,.88);border:1px solid #ffb347;border-radius:10px;color:#e8f1ff;font:12px Arial,sans-serif');
  panel.appendChild(el('div','color:#ffd166;font-weight:bold','🛠 Режим админа'));
  const mk=(t,fn)=>{const b=el('button',null,t);b.className='tbtn';b.style.textAlign='left';b.onclick=fn;panel.appendChild(b);return b;};
  mk('🎁 Креатив-набор',creativeKit);
  mk('🔬 Все технологии',()=>{unlockAll();note('Все технологии открыты');});
  godBtn=mk('⚡ Бесконечная энергия: выкл',()=>{godPower=!godPower;godBtn.textContent='⚡ Бесконечная энергия: '+(godPower?'вкл':'выкл');});
  mk('🧪 Стресс-тест (5000 зданий)',runStress);
  mk('🚪 Выйти из админа',()=>setAdmin(false));
  panelMsg=el('div','font-size:11px;color:#b9d8bd;min-height:14px');
  panel.appendChild(panelMsg);
  document.body.appendChild(panel);
}
function setAdmin(on){
  try{if(on)localStorage.setItem(ADMIN_KEY,'1');else localStorage.removeItem(ADMIN_KEY);}catch(e){}
  if(!panel)buildPanel();
  panel.style.display=on?'flex':'none';
  if(!on){godPower=false;if(godBtn)godBtn.textContent='⚡ Бесконечная энергия: выкл';}
}
async function sha(s){
  if(!(window.crypto&&crypto.subtle))throw new Error('crypto');
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
}
function addCodeRow(){
  const menu=document.getElementById('menuPanel');
  if(!menu)return;
  const row=el('div','display:flex;gap:6px;margin-top:6px');
  const inp=el('input','flex:1;min-width:0;padding:6px 8px;border-radius:8px;border:1px solid #33566e;background:#0b141c;color:#e8f1ff;font-size:13px');
  inp.type='password';inp.placeholder='Код';inp.maxLength=16;inp.autocomplete='off';
  const ok=el('button',null,'OK');ok.className='tbtn';
  const msg=el('div','font-size:11px;color:#b9d8bd;min-height:14px');
  async function submit(){
    const v=inp.value.trim();inp.value='';
    if(!v)return;
    try{
      const h=await sha('mini-factorio:'+v);
      if(h===ADMIN_HASH){setAdmin(true);msg.textContent='Режим админа включён';}
      else msg.textContent='Неверный код';
    }catch(e){msg.textContent='Ввод кода недоступен в этом браузере';}
  }
  ok.onclick=submit;
  ['keydown','keyup','keypress'].forEach(t=>inp.addEventListener(t,e=>{e.stopPropagation();if(t==='keydown'&&e.key==='Enter')submit();}));
  row.appendChild(inp);row.appendChild(ok);
  menu.appendChild(row);menu.appendChild(msg);
}
addCodeRow();
try{if(localStorage.getItem(ADMIN_KEY)==='1')setAdmin(true);}catch(e){}
})();
