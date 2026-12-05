// 1.3.08 — Верстак 3×3 (автоматическая сборка строений для молла) и лимит слотов сундука для манипуляторов.
// Верстак — это сборщик (type 'assembler') с флагом bench и своим полем brecipe, поэтому старые версии читают сохранения с верстаком как пустой сборщик.
// Нужен window.__mf из загрузчика (он же добавляет предмет «Верстак» и его рецепт в инвентарь).
(function(){
'use strict';
const M=window.__mf;
if(!M||!M.RB||!M.RB.workbench){console.warn('patch-1.3.08: верстак не подключён (нет доступа к рецептам)');return;}

const st=document.createElement('style');
st.textContent='#recipeBox{max-height:90vh;overflow:auto}#chestGrid .islot.mfx{outline:2px solid #c33;outline-offset:-3px}#mfLimit .cbtn2{margin:0;padding:3px 10px}';
document.head.appendChild(st);

// рецепты верстака — все строения из рецептов ручного крафта
const BENCH=[],BR={};
let ci=0;
M.R.forEach(r=>{
  if(r.out==='workbench'||(r.cat!=='log'&&r.cat!=='prod'))return;
  const nameRu=M.nm(r.out);
  const out={};out[r.out]=r.n;
  const rec={name:nameRu+(r.n>1?' ×'+r.n:''),input:Object.assign({},r.in),output:out,time:Math.max(20,Math.round(r.t*TPS)),src:r};
  BR[r.out]=rec;BENCH.push(rec);
  if(!names[r.out])names[r.out]=nameRu;
  if(!itemColors[r.out])itemColors[r.out]='hsl('+((ci++*47)%360)+',55%,62%)';
});
if(!names.workbench)names.workbench='Верстак';
if(!itemColors.workbench)itemColors.workbench='#b0793c';

// кнопка в панели инструментов (хотбар возьмёт её из неё)
const BSVG=`<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="12" width="26" height="6" rx="1.5" fill="#b0793c" stroke="#3e2810" stroke-width="1.6"/><path d="M6 18v9M26 18v9" stroke="#3e2810" stroke-width="3"/><path d="M6 23h20" stroke="#6e451f" stroke-width="2"/><path d="M10 12l8-7" stroke="#8a5a2b" stroke-width="2.6"/><path d="M16 2.5l7 4.5-2 3-7-4.5z" fill="#9aa3ab" stroke="#1b2229" stroke-width="1.2"/></svg>`;
const side=document.getElementById('sidebar');
if(side&&!side.querySelector('[data-tool="workbench"]')){
  const btn=document.createElement('button');
  btn.className='sbtn';btn.dataset.tool='workbench';
  btn.innerHTML=BSVG+'<span class="tip">Верстак 3×3 (собирает строения)</span>';
  btn.onclick=()=>setTool('workbench');
  side.appendChild(btn);
}

// верстак всегда доступен (без исследования)
try{
  const _tu=toolUnlocked;
  toolUnlocked=function(t){return t==='workbench'?true:_tu(t);};
}catch(e){}

// размер 3×3
const _sizeOf=sizeOf;
sizeOf=function(t,r){return t==='workbench'?{w:3,h:3}:_sizeOf(t,r);};

// рецепт верстака для машинных функций (манипуляторы, инфо-панель)
const _recipeOf=recipeOf;
recipeOf=function(b){return b.bench?(BR[b.brecipe]||null):_recipeOf(b);};

// выбор рецепта
const _openRecipes=openRecipes;
openRecipes=function(b){
  if(!b.bench)return _openRecipes(b);
  selected=b;
  document.getElementById('recipeTitle').textContent='Рецепты верстака';
  document.getElementById('recipeDesc').textContent='Собирает строения. Тратит 2 энергии в секунду, пока работает. Подавай детали манипулятором, готовые строения забирай манипулятором в сундук или на конвейер.';
  const list=document.getElementById('recipeList');
  list.innerHTML='';
  BENCH.forEach(r=>{
    const key=Object.keys(r.output)[0];
    const btn=document.createElement('button');
    const locked=!M.unlocked(r.src);
    btn.className='recipe'+(b.brecipe===key?' selected':'');
    const t=document.createElement('b');t.textContent=r.name;btn.appendChild(t);
    btn.appendChild(document.createElement('br'));
    const ins=Object.keys(r.input).map(k=>r.input[k]+' '+(names[k]||k)).join(' + ');
    btn.appendChild(document.createTextNode(ins+' → '+r.output[key]+' '+(names[key]||key)));
    btn.appendChild(document.createElement('br'));
    const sm=document.createElement('small');
    sm.textContent=locked?'🔒 нужно исследование':(fmt(craftTime(b,r)/TPS)+' с');
    btn.appendChild(sm);
    if(locked){btn.disabled=true;btn.style.opacity='.5';}
    else btn.onclick=()=>{b.brecipe=key;b.inputs={};b.timer=0;b.buffer=null;b.bufCount=0;openRecipes(b);};
    list.appendChild(btn);
  });
  document.getElementById('recipePanel').style.display='flex';
};

// работа верстака (так же, как у сборщика: 2 энергии/с)
function benchTick(){
  buildings.forEach(b=>{
    if(!b.bench||b.type!=='assembler'||!b.brecipe||b.buffer)return;
    const r=BR[b.brecipe];
    if(!r)return;
    const has=Object.keys(r.input).every(k=>(b.inputs[k]||0)>=r.input[k]);
    const drain=ASM_POWER*powerUse/TPS;
    if(has&&b.powered&&res.power>=drain){
      res.power-=drain;
      b.timer++;
      if(b.timer>=craftTime(b,r)){
        b.timer=0;
        for(const k in r.input)b.inputs[k]-=r.input[k];
        const out=Object.keys(r.output)[0];
        b.buffer=out;b.bufCount=r.output[out];
      }
    }
  });
}
const _step=step;
step=function(){_step();benchTick();};

// лимит слотов сундука для манипуляторов (как «красная полоса» в Factorio): вручную класть можно везде
const CH_SLOTS=32,STACK=100;
const slotsUsed=s=>{let n=0;for(const k in s){const c=s[k]||0;if(c>0)n+=Math.ceil(c/STACK);}return n;};
const _machineAccept=machineAccept;
machineAccept=function(b,item){
  if(b&&b.type==='storage'&&b.limit>0&&b.limit<CH_SLOTS){
    const s=b.stored||{},c=s[item]||0;
    if(slotsUsed(s)+(c%STACK===0?1:0)>b.limit)return false;
  }
  return _machineAccept(b,item);
};
const chestPanel=document.getElementById('chestPanel'),chestGrid=document.getElementById('chestGrid');
if(chestPanel&&chestGrid&&M.chest){
  const row=document.createElement('div');
  row.id='mfLimit';
  row.style.cssText='display:flex;align-items:center;gap:8px;margin:2px 0 10px;font-size:13px;color:#efe6d0;flex-wrap:wrap';
  const lab=document.createElement('span');lab.textContent='Лимит слотов для манипуляторов:';
  const minus=document.createElement('button');minus.className='cbtn2';minus.textContent='−';
  const limVal=document.createElement('b');limVal.style.minWidth='84px';limVal.style.textAlign='center';
  const plus=document.createElement('button');plus.className='cbtn2';plus.textContent='+';
  const hint=document.createElement('small');hint.style.color='#a99f86';
  hint.textContent='красная рамка — слоты, куда манипуляторы класть не будут; вручную класть можно везде (Shift — шаг 5)';
  row.append(lab,minus,limVal,plus,hint);
  chestGrid.parentNode.insertBefore(row,chestGrid.nextSibling);
  const cur=()=>{const c=M.chest();return c&&c.type==='storage'?c:null;};
  const get=c=>(c.limit>0&&c.limit<CH_SLOTS)?c.limit:CH_SLOTS;
  function refresh(){
    const c=cur();
    if(!c)return;
    const v=get(c);
    limVal.textContent=v>=CH_SLOTS?'без лимита':(v+' / '+CH_SLOTS);
    Array.from(chestGrid.children).forEach((s,i)=>s.classList.toggle('mfx',v<CH_SLOTS&&i>=v));
  }
  function change(c,d){
    const v=Math.max(1,Math.min(CH_SLOTS,get(c)+d));
    if(v>=CH_SLOTS)delete c.limit;else c.limit=v;
    refresh();
  }
  minus.onclick=e=>{const c=cur();if(c)change(c,e.shiftKey?-5:-1);};
  plus.onclick=e=>{const c=cur();if(c)change(c,e.shiftKey?5:1);};
  setInterval(()=>{if(getComputedStyle(chestPanel).display!=='none')refresh();},250);
}

// подсказка при наведении
const _describe=describe;
describe=function(b){
  const d=_describe(b);
  if(b&&b.bench){
    d.title='Верстак';
    d.desc='Собирает строения по выбранному рецепту. Детали подаются манипулятором, готовые строения забираются манипулятором в сундук.';
  }
  return d;
};

// копирование по Q и возврат в инвентарь через имя инструмента
const _tob=toolOfBuilding;
toolOfBuilding=function(b){return b&&b.bench?'workbench':_tob(b);};

// отрисовка
function drawBenchG(b,ghost){
  const working=!!b.brecipe&&b.timer>0;
  withBuilding(b,ghost,(w,h)=>{
    rr(3,3,w-6,h-6,8,vgrad(0,h,'#b8803f','#7a4f24'),'#3e2810',3);
    ctx.strokeStyle='rgba(60,35,12,.45)';ctx.lineWidth=1.5;
    for(let y=19;y<h-8;y+=16){ctx.beginPath();ctx.moveTo(6,y);ctx.lineTo(w-6,y);ctx.stroke();}
    rr(3,3,w-6,9,6,'rgba(255,255,255,.14)');
    rr(14,14,w-28,h-28,6,'#4a2f15','#24160a',2);
    ctx.save();
    ctx.translate(24,h-22);
    ctx.rotate(working?Math.sin(tick*.35)*.45-.6:-.6);
    ctx.fillStyle='#8a5a2b';ctx.fillRect(-2,-20,4,22);
    ctx.fillStyle='#aab4bd';ctx.strokeStyle='#1b2229';ctx.lineWidth=1.5;
    ctx.fillRect(-8,-26,16,8);ctx.strokeRect(-8,-26,16,8);
    ctx.restore();
    drawGear(w-24,h-24,10,working?tick*.1:0,'#d9b04a','#5a4510');
    rivets(w,h,'#d9b04a');drawIO(w,h);
    recipePlate(b,w/2,h/2-2,17);
    const lamp=!b.brecipe?'#e0463c':(working?'#52e07a':'#ffc247');
    ctx.beginPath();ctx.arc(w-16,16,4.5,0,Math.PI*2);ctx.fillStyle='#10171d';ctx.fill();
    ctx.beginPath();ctx.arc(w-16,16,3,0,Math.PI*2);ctx.fillStyle=lamp;ctx.fill();
  });
}
const _dAsm=drawAssemblerG;
drawAssemblerG=function(b,ghost){
  if(!b.bench)return _dAsm(b,ghost);
  if(!ghost&&zoom<=0.5){
    ctx.fillStyle='#9a6a35';
    ctx.fillRect((b.x*S-camX)*zoom,(b.y*S-camY)*zoom,b.w*S*zoom,b.h*S*zoom);
    return;
  }
  drawBenchG(b,ghost);
};
const _drawGhost=drawGhost;
drawGhost=function(){
  if(tool==='workbench'&&mouseX>=0&&mouseY>=0){
    const tl=topLeft('workbench',mouseX,mouseY);
    drawBenchG({x:tl.x,y:tl.y,w:3,h:3,type:'assembler',bench:true,brecipe:null,recipe:null,inputs:{},buffer:null,timer:0},true);
  }
  return _drawGhost();
};

// установка из инвентаря
let lastWarn=0;
const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(tool!=='workbench')return _placeAt(x,y,fromDrag);
  if(x<0||y<0||x>=W||y>=H)return;
  if(buildingAt(x,y))return _placeAt(x,y,fromDrag);
  if(!canPlace('workbench',x,y))return;
  const have=M.inv().workbench||0;
  if(have<1){
    if(Date.now()-lastWarn>800){M.toast('Нет верстака в инвентаре — скрафти его во вкладке «Производство»');lastWarn=Date.now();}
    return;
  }
  const tl=topLeft('workbench',x,y);
  addBuilding({type:'assembler',bench:true,x:tl.x,y:tl.y,w:3,h:3,recipe:null,brecipe:null,inputs:{},buffer:null,bufCount:0,timer:0});
  if((M.inv().workbench||0)===have)M.spend('workbench',1);
  M.render(true);
};

// снос: верстак возвращается в инвентарь (и не порождает лишний сборщик)
const _removeBuilding=removeBuilding;
removeBuilding=function(b){
  if(!b||!b.bench)return _removeBuilding(b);
  const w0=M.inv().workbench||0,a0=M.inv().assembler||0;
  _removeBuilding(b);
  if((M.inv().assembler||0)>a0)M.spend('assembler',1);
  if((M.inv().workbench||0)===w0)M.add('workbench',1);
  M.render(true);
};
})();
