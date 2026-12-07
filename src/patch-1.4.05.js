// 1.4.05 — дерево исследований «как в Factorio»: порядок, предыдущие технологии, стоимость и то, что открывает каждая технология.
// Интерфейс окна исследований (1.4.04) не меняется. Все старые ключи технологий сохранены, поэтому старые сохранения грузятся:
// если у игрока уже изучена технология, её новые предыдущие технологии засчитываются автоматически.
//
// Колонки слева направо по глубине дерева. Пакеты науки как в Factorio: красная -> красная+зелёная -> +синяя (химическая); военная ветка идёт с чёрной.
//   0: Логистика, Электрические манипуляторы, Обработка стали, Каменные стены, Военное дело
//   1: Подземные трубы, Логистическая наука (зелёный пакет), Длинный манипулятор, Электробур, Электропечь
//   2: (зелёная наука) Логистика 2, Скорость исследований, Автоматизация 2, Манипуляторы, Продуктивность добычи, Плавка, Электрораспределение, Военное дело 2, Нефтепереработка
//   3: Аккумуляторы, Энергоэффективность, Военная наука, Продвинутая электроника
//   4: Военные улучшения (чёрная), Химическая наука
//   5: Синие улучшения
(function(){
'use strict';

// ——— иконки для новых технологий ———
ICONS.wallT='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="26" height="22" fill="#b3b3a8" stroke="#3a3a35" stroke-width="1.5"/><path d="M3 12.3h26M3 19.7h26M12 5v7.3M22 5v7.3M8 12.3v7.4M18 12.3v7.4M26 12.3v7.4M12 19.7v7.3M22 19.7v7.3" stroke="#3a3a35" stroke-width="1.3"/></svg>';
ICONS.gunT='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h20l3-3h3v7h-3l-2 2h-5l-1 6h-5l1-6H3z" fill="#5a636b" stroke="#14171a" stroke-width="1.5"/><path d="M6 16h14" stroke="#9aa6b0" stroke-width="1.5"/></svg>';

// ——— таблица технологий (существующие ключи переопределяются, новые добавляются) ———
const set=(k,o)=>{techs[k]=Object.assign(techs[k]||{},o);};

// колонка 0
set('logistics',{name:'Логистика',icon:'splitter',col:0,row:0,need:[],cost:()=>20,
  effect:()=>'открывает разделитель и подземный конвейер',desc:'Умные развязки для конвейеров.'});
set('electricInserter',{name:'Электрические манипуляторы',icon:'electricInserter',col:0,row:2,need:[],cost:()=>30,
  effect:()=>'открывает электрический манипулятор (2 предм./с)',desc:'Быстрые манипуляторы на электричестве.'});
set('steelProcessing',{name:'Обработка стали',icon:'furnace',col:0,row:4,need:[],cost:()=>50,
  effect:()=>'открывает сталь в печах (5 железных пластин → 1 сталь)',desc:'Сталь нужна для военной ветки, электрораспределения и нефтепереработки.'});
set('stoneWall',{name:'Каменные стены',icon:'wallT',col:0,row:6,need:[],cost:()=>10,
  effect:()=>'открывает каменный блок (печь) и стену (сборщик, 5 блоков)',desc:'Стены из каменных блоков. Камень добывается бурами на серых жилах.'});
set('military',{name:'Военное дело',icon:'gunT',col:0,row:7,need:[],cost:()=>10,
  effect:()=>'открывает магазин в сборщике (4 железа)',desc:'Основа военной ветки: обычные магазины.'});

// колонка 1
set('undergroundPipe',{name:'Подземные трубы',icon:'undergroundPipe',col:1,row:0,need:['logistics'],cost:()=>20,
  effect:()=>'открывает подземную трубу',desc:'Трубы можно прокладывать под зданиями.'});
set('logisticScience',{name:'Логистическая наука',icon:'greenFlask',col:1,row:1,need:['logistics'],cost:()=>75,
  effect:()=>'открывает зелёную науку: детали конвейера, детали манипулятора и сам пакет в сборщике',
  desc:'Зелёный пакет науки. Открывает вторую ступень дерева (красная + зелёная наука).'});
set('longInserter',{name:'Длинные манипуляторы',icon:'longInserter',col:1,row:2,need:['electricInserter'],cost:()=>25,
  effect:()=>'открывает длинный манипулятор: перенос через 1 клетку',desc:'Длинный манипулятор берёт и кладёт предметы через одну клетку.'});
set('electricMiner',{name:'Электрический бур',icon:'electricMiner',col:1,row:3,need:['electricInserter'],cost:()=>40,
  effect:()=>'открывает электрический бур: 2 ресурса/с, расход 3 энергии/с',desc:'Мощный бур с питанием от сети.'});
set('electricFurnace',{name:'Электропечь',icon:'electricFurnace',col:1,row:4,need:['steelProcessing'],cost:()=>75,
  effect:()=>'открывает электрическую печь 3×3 (1 пластина/с, без угля)',desc:'Плавка без топлива.'});

// колонка 2 (красная + зелёная наука)
set('beltSpeed',{name:'Логистика 2: скорость конвейеров',icon:'belt',col:2,row:0,green:true,need:['logisticScience'],cost:l=>80+40*l});
set('labSpeed',{name:'Скорость исследований',icon:'lab',col:2,row:1,green:true,need:['logisticScience'],cost:l=>60+40*l});
set('assemblerSpeed',{name:'Автоматизация 2: скорость сборки',icon:'assembler',col:2,row:2,green:true,need:['electricInserter','logisticScience'],cost:l=>40+30*l});
set('inserterSpeed',{name:'Скорость манипуляторов',icon:'electricInserter',col:2,row:3,green:true,need:['electricInserter','logisticScience'],cost:l=>30+20*l});
set('minerProd',{name:'Продуктивность добычи',icon:'miner',col:2,row:4,green:true,need:['electricMiner','logisticScience'],cost:l=>100+60*l});
set('furnaceSpeed',{name:'Скорость плавки',icon:'furnace',col:2,row:5,need:['electricFurnace'],cost:l=>20+10*l});
set('poleRange',{name:'Электрораспределение',icon:'pole',col:2,row:6,green:true,need:['steelProcessing','logisticScience'],cost:()=>120});
set('military2',{name:'Военное дело 2',icon:'gunT',col:2,row:7,green:true,need:['military','steelProcessing','logisticScience'],cost:()=>20,
  effect:()=>'открывает гранату и бронебойный магазин',desc:'Граната: 5 железа + 10 угля. Бронебойный магазин: 2 магазина + 2 меди + 1 сталь → 2 шт.'});
set('oilProcessing',{name:'Нефтепереработка',icon:'refinery',col:2,row:8,green:true,need:['logisticScience','steelProcessing'],cost:()=>100,
  effect:()=>'открывает нефтекачалку и нефтезавод (сера и пластик)',desc:'Нефть добывается качалкой на тёмных пятнах и перерабатывается на заводе в серу и пластик.'});

// колонка 3
set('powerBoost',{name:'Аккумуляторы: ёмкость сети',icon:'turbine',col:3,row:5,green:true,need:['poleRange'],cost:()=>100});
set('efficientPower',{name:'Энергоэффективность',icon:'turbine',col:3,row:6,green:true,need:['poleRange'],cost:()=>80});
set('militaryScience',{name:'Военная наука',icon:'milFlask',col:3,row:7,green:true,need:['military2','stoneWall'],cost:()=>30,
  effect:()=>'открывает чёрную науку в сборщике',
  desc:'Чёрная наука: 1 бронебойный магазин + 1 граната + 2 стены → 2 пакета за 10 с. Исследуется на красной + зелёной науке.'});
set('advancedElectronics',{name:'Продвинутая электроника',icon:'oil',col:3,row:8,green:true,chem:false,need:['oilProcessing'],cost:()=>150,
  effect:()=>'открывает продвинутую схему в сборщике',
  desc:'Продвинутая схема: 2 электронные схемы + 2 пластика + 4 провода. Нужна для химической науки.'});

// колонка 4
set('combatInserters',{col:4,row:5});
set('armoredDrill',{col:4,row:6});
set('hardenedFurnaces',{col:4,row:7});
set('chemicalScience',{name:'Химическая наука',icon:'oil',col:4,row:8,green:true,need:['advancedElectronics'],cost:()=>75,
  effect:()=>'открывает синюю науку в сборщике',
  desc:'Синий пакет науки: сера + пластик + схема. Открывает третью ступень дерева (красная + зелёная + синяя).'});

// колонка 5
set('fastAssembly',{icon:'assembler',col:5,row:7,need:['chemicalScience']});
set('oilEfficiency',{icon:'refinery',col:5,row:8,need:['chemicalScience']});
set('powerGrid2',{icon:'turbine',col:5,row:9,need:['chemicalScience','powerBoost']});

// ——— что открывается какой технологией ———
toolTech.pumpjack='oilProcessing';
toolTech.refinery='oilProcessing';
recipeLocked.firearmMag='military';
recipeLocked.wall='stoneWall';
recipeLocked.grenade='military2';
recipeLocked.piercingMag='military2';
recipeLocked.milScience='militaryScience';
// печи: рецепты блока и стали закрываются на уровне выбора рецепта (уже выбранные не ломаются)
const furnaceLock={stoneBrick:'stoneWall',steel:'steelProcessing'};
const _openRecipes=openRecipes;
openRecipes=function(b){
  _openRecipes(b);
  if(!b||(b.type!=='furnace'&&b.type!=='efurnace'))return;
  document.querySelectorAll('#recipeList .recipe').forEach(btn=>{
    Object.keys(furnaceLock).forEach(key=>{
      const r=furnaceRecipes[key],t=furnaceLock[key];
      if(!r||lvl(t)>=1||b.recipe===key)return;
      const head=btn.querySelector('b');
      if(head&&head.textContent===r.name){
        btn.disabled=true;btn.style.opacity='.5';btn.onclick=null;
        btn.innerHTML='<b>'+r.name+'</b><br>🔒 Нужна технология «'+techs[t].name+'»';
      }
    });
  });
};

// ——— старые сохранения: изученное засчитывает свои предыдущие технологии ———
function fixPrereqs(){
  let changed=true,guard=0;
  while(changed&&guard++<30){
    changed=false;
    Object.keys(lv).forEach(k=>{
      if(lv[k]>=1&&techs[k])(techs[k].need||[]).forEach(n=>{
        if(techs[n]&&!(lv[n]>=1)){lv[n]=1;if(techProg)techProg[n]=0;changed=true;}
      });
    });
  }
  if(currentTech&&techs[currentTech]&&!techAvailable(currentTech))currentTech=null;
}
const _applyTechs=applyTechs;
applyTechs=function(){fixPrereqs();_applyTechs();};
fixPrereqs();
applyTechs();

// ——— пакеты науки у плитки (кружки) и синяя строка в подсказке ———
const PK={r:'#ff4d4d',g:'#4cc45a',b:'#4a7dff',m:'#2b2b2b'};
const st=document.createElement('style');
st.textContent='.tile .pk{position:absolute;left:4px;bottom:12px;display:flex;gap:2px;pointer-events:none}.tile .pk i{display:block;width:9px;height:9px;border-radius:50%;border:1px solid rgba(0,0,0,.6)}.tile .pk i.m{border-color:#aaa}';
document.head.appendChild(st);
const _buildResearch=buildResearch;
buildResearch=function(){
  _buildResearch();
  document.querySelectorAll('#rTree .tile').forEach(el=>{
    const t=techs[el.dataset.k];if(!t||el.querySelector('.pk'))return;
    const w=document.createElement('span');w.className='pk';
    const dots=['r'];if(t.green)dots.push('g');if(t.chem)dots.push('b');if(t.mil)dots.push('m');
    w.innerHTML=dots.map(c=>'<i class="'+c+'" style="background:'+PK[c]+'"></i>').join('');
    el.appendChild(w);
  });
};
const _tipHtml=tipHtml;
tipHtml=function(k){
  let h=_tipHtml(k);
  const t=techs[k];
  if(t&&t.chem&&techState(k)!=='done'&&h.indexOf('dot b')<0){
    const line=' + <b>'+techCost(k)+'</b> × <span class="dot b"></span> синяя наука';
    const mi=h.indexOf(' + <b>'+techCost(k)+'</b> × <span class="dot m">');
    if(mi>=0)h=h.slice(0,mi)+line+h.slice(mi);
    else h=h.replace('</div><div class="trow">Прогресс',line+'</div><div class="trow">Прогресс');
  }
  return h;
};
})();
