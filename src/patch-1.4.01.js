// 1.4.01 — камень как руда (бур выдаёт «камень» сразу) и чёрная (военная) наука.
// Всё через патч: base/другие файлы не меняются. Грузится ПОСЛЕ patch-03 и patch-1.3.22, ПЕРЕД hotbar.js.
// Камень: код клетки 7 (0..6 заняты, 6 = нефть из patch-03). Жилы добавляются в WKINDS/START_DEPS (региональные с ord:-1 перекрываются рудой, стартовая с ord:5 всегда на месте).
// Чёрная наука (рецепты как в Factorio): 1 бронебойный магазин + 1 граната + 2 стены -> 2 пакета за 10 с.
// Цепочка: камень -> каменный блок (печь) -> стена (5 блоков); железо -> сталь (печь, 5 пластин) и магазин (4 железа) -> бронебойный магазин (2 магазина + 2 меди + 1 сталь -> 2 шт); граната (5 железа + 10 угля).
(function(){
'use strict';

// ——— предметы ———
names.stone='Камень';
names.stoneBrick='Каменный блок';
names.steel='Сталь';
names.grenade='Граната';
names.wall='Стена';
names.firearmMag='Магазин';
names.piercingMag='Бронебойный магазин';
names.milScience='Чёрная наука';
itemColors.stone='#9aa0a6';
itemColors.stoneBrick='#c2a878';
itemColors.steel='#b8c4cf';
itemColors.grenade='#6b7a3a';
itemColors.wall='#b3b3a8';
itemColors.firearmMag='#d9a441';
itemColors.piercingMag='#c9503a';
itemColors.milScience='#8a8a8a';
if(res.milScience===undefined)res.milScience=0;

// ——— HUD: счётчик чёрной науки ———
(function(){
  const hud=document.getElementById('hud');
  if(!hud||document.getElementById('milScience'))return;
  const d=document.createElement('div');
  d.className='res';
  d.innerHTML='⚫ Чёрная наука <b id="milScience">0</b><small id="milScienceR"></small>';
  hud.appendChild(d);
  const st=document.createElement('style');
  st.textContent='#rTip .dot.m{background:#2b2b2b;border-color:#aaa}';
  document.head.appendChild(st);
})();

// ——— тип клетки «камень» ———
if(TYPE_NAMES.indexOf('stone')<0){TYPE_NAMES.push('stone');}
TYPE_CODE.stone=TYPE_NAMES.indexOf('stone');
if(oreTypes.indexOf('stone')<0)oreTypes.push('stone');

// ——— генерация жил: общие регионы (ord:-1, перекрываются рудой) + стартовая жила (ord:5, всегда видна) рядом со стартом ———
if(!WKINDS.some(k=>k.t==='stone'))WKINDS.push({t:'stone',p:.45,r0:5,r1:8,d0:.85,d1:1,ord:-1,salt:38});
if(!START_DEPS.some(d=>d.t==='stone'))START_DEPS.push({t:'stone',ord:5,salt:38,forest:false,r:6,d:1,cx:Math.floor(W/2)-1,cy:Math.floor(H/2)-18});

// ——— бур на камне: footprintInfo считает камень, canPlace разрешает ———
const _footprintInfo=footprintInfo;
footprintInfo=function(t,x,y){
  const f=_footprintInfo(t,x,y);
  let n=0;
  for(let dy=0;dy<f.tl.h;dy++)for(let dx=0;dx<f.tl.w;dx++){
    const cx=f.tl.x+dx,cy=f.tl.y+dy;
    if(cx<0||cy<0||cx>=W||cy>=H)continue;
    const row=grid[cy],c=row&&row[cx];
    if(c&&c.type==='stone')n++;
  }
  f.ore.stone=n;
  return f;
};
const _canPlace=canPlace;
canPlace=function(t,x,y){
  if(_canPlace(t,x,y))return true;
  if(t!=='miner'&&t!=='electricMiner')return false;
  if(x<0||y<0||x>=W||y>=H||!toolUnlocked(t))return false;
  const f=footprintInfo(t,x,y);
  if(f.out||f.blocked||f.water>0||!(f.ore.stone>0))return false;
  return f.ore.ironOre+f.ore.copperOre+f.ore.coal+f.ore.stone>=3;
};

// ——— сохранения: код камня в deltas ———
const _validateSave=validateSave;
validateSave=function(d){
  if(d&&d.version===2&&Array.isArray(d.deltas)){
    const copy=Object.assign({},d,{deltas:d.deltas.map((v,i)=>(i%3===2&&v>6)?6:v)});
    _validateSave(copy);
    return d;
  }
  return _validateSave(d);
};

// ——— отрисовка камня ———
const _drawTerrain=drawTerrain;
drawTerrain=function(x,y){
  const row=grid[y],cell=row&&row[x];
  if(!cell||cell.type!=='stone')return _drawTerrain(x,y);
  const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom,sz=S*zoom;
  if(zoom<=0.5){
    const L=Math.floor(px),T=Math.floor(py);
    ctx.fillStyle='#8b8f94';
    ctx.fillRect(L,T,Math.ceil(px+sz)-L,Math.ceil(py+sz)-T);
    return;
  }
  cell.type='ground';
  try{_drawTerrain(x,y);}finally{cell.type='stone';}
  for(let i=0;i<3;i++){
    const rx=px+(0.22+0.56*hsh(x,y,40+i))*sz,ry=py+(0.22+0.56*hsh(x,y,50+i))*sz;
    const r=(4+hsh(x,y,60+i)*4)*zoom;
    ctx.beginPath();ctx.ellipse(rx,ry,r,r*0.78,hsh(x,y,70+i)*3,0,Math.PI*2);
    ctx.fillStyle=i%2?'#9aa0a6':'#b4b9be';ctx.fill();
    ctx.strokeStyle='#5d6267';ctx.lineWidth=Math.max(1,1.2*zoom);ctx.stroke();
  }
  ctx.lineWidth=1;
};

// ——— рецепты (как в Factorio; в печи время как у остальных плавок, в сборщике — время Factorio) ———
furnaceRecipes.stoneBrick={name:'Каменный блок',input:{stone:1},output:{stoneBrick:1},time:120};
furnaceRecipes.steel={name:'Сталь',input:{ironPlate:5},output:{steel:1},time:600};
assemblerRecipes.firearmMag={name:'Магазин',input:{ironPlate:4},output:{firearmMag:1},time:60};
assemblerRecipes.wall={name:'Стена',input:{stoneBrick:5},output:{wall:1},time:30};
assemblerRecipes.grenade={name:'Граната',input:{ironPlate:5,coal:10},output:{grenade:1},time:480};
assemblerRecipes.piercingMag={name:'Бронебойный магазин ×2',input:{firearmMag:2,copperPlate:2,steel:1},output:{piercingMag:2},time:360};
assemblerRecipes.milScience={name:'Чёрная наука ×2',input:{piercingMag:1,grenade:1,wall:2},output:{milScience:2},time:600};
['firearmMag','wall','grenade','piercingMag','milScience'].forEach(k=>{recipeLocked[k]='militaryScience';});

// ——— технологии ———
ICONS.milFlask='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4h8M13.5 4v8L6 25a2.5 2.5 0 0 0 2.2 3.5h15.6A2.5 2.5 0 0 0 26 25l-7.5-13V4" fill="#17242e" stroke="#c9c9c9" stroke-width="2"/><path d="M8.2 21.5h15.6l2.2 3.5a2.5 2.5 0 0 1-2.2 3.5H8.2A2.5 2.5 0 0 1 6 25z" fill="#2b2b2b"/><circle cx="14" cy="23.5" r="1.6" fill="#8a8a8a"/><circle cx="19.5" cy="25.5" r="1.1" fill="#8a8a8a"/></svg>';
techs.militaryScience={name:'Военная наука',icon:'milFlask',col:4,row:2,green:true,need:['logisticScience'],cost:()=>50,
  effect:()=>'открывает магазин, гранату, стену, бронебойный магазин и чёрную науку в сборщике',
  desc:'Рецепты как в Factorio. Каменный блок: 1 камень в печи. Стена: 5 каменных блоков. Сталь: 5 железных пластин в печи. Магазин: 4 железа. Бронебойный магазин: 2 магазина + 2 меди + 1 сталь → 2 шт. Граната: 5 железа + 10 угля. Чёрная наука: 1 бронебойный магазин + 1 граната + 2 стены → 2 пакета за 10 с. Исследуется на красной + зелёной науке.'};
techs.armoredDrill={name:'Усиленные буры',icon:'miner',col:5,row:0,green:true,mil:true,need:['militaryScience'],cost:()=>80,
  effect:()=>'+25% дополнительной руды от буров',
  desc:'Буры выдают больше ресурса (складывается с продуктивностью добычи). Нужна чёрная наука.'};
techs.hardenedFurnaces={name:'Закалённые печи',icon:'furnace',col:5,row:1,inf:true,green:true,mil:true,need:['militaryScience'],cost:l=>60+30*l,
  effect:l=>'печи быстрее ещё ×'+(1+0.15*l).toFixed(2),
  desc:'Все печи плавят быстрее. Бесконечное улучшение на чёрной науке.'};
techs.combatInserters={name:'Боевые манипуляторы',icon:'inserter',col:5,row:2,inf:true,green:true,mil:true,need:['militaryScience'],cost:l=>60+30*l,
  effect:l=>'манипуляторы быстрее ещё ×'+(1+0.15*l).toFixed(2),
  desc:'Все манипуляторы работают быстрее. Бесконечное улучшение на чёрной науке.'};

const _applyTechs=applyTechs;
applyTechs=function(){
  _applyTechs();
  FURN_MULT*=1+0.15*lvl('hardenedFurnaces');
  inserterMult*=1+0.15*lvl('combatInserters');
  if(lvl('armoredDrill')>=1)minerBonus+=0.25;
};

// ——— подсказка древа: строка про чёрную науку ———
const _tipHtml=tipHtml;
tipHtml=function(k){
  let h=_tipHtml(k);
  const t=techs[k];
  if(t&&t.mil&&techState(k)!=='done'){
    const need=techCost(k);
    h=h.replace('</div><div class="trow">Прогресс',' + <b>'+need+'</b> × <span class="dot m"></span> чёрная наука</div><div class="trow">Прогресс');
  }
  return h;
};

// ——— лаборатория принимает чёрную науку ———
const _machineAccept=machineAccept;
machineAccept=function(b,item){
  if(b.type==='lab'&&item==='milScience')return (b.mpacks||0)<5;
  return _machineAccept(b,item);
};
const _machineInsert=machineInsert;
machineInsert=function(b,item){
  if(b.type==='lab'&&item==='milScience'){b.mpacks=(b.mpacks||0)+1;return true;}
  return _machineInsert(b,item);
};

// ——— лаборатория тратит чёрную науку вместе с красной и зелёной (технологии с mil:true) ———
const _updateFluid=updateFluid;
updateFluid=function(){
  const tt=currentTech?techs[currentTech]:null;
  const tracked=[];
  if(tt&&tt.mil){
    buildings.forEach(b=>{
      if(b.type!=='lab')return;
      const p=b.packs||0;
      if((b.mpacks||0)<1&&p>0){tracked.push([b,p,true]);b.packs=0;}
      else tracked.push([b,p,false]);
    });
  }
  try{_updateFluid();}
  finally{
    tracked.forEach(([b,p,gated])=>{
      if(gated)b.packs=p;
      else if((b.packs||0)<p&&(b.mpacks||0)>0)b.mpacks--;
    });
  }
};

// ——— перегенерация уже загруженной карты с камнем ———
initWorld(WORLD.seed,worldDeltas());
ensureView();
applyTechs();
})();
