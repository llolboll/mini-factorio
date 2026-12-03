// Мини-Factorio — info
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

const infoEl=document.getElementById('infoPanel');
let lastInfoHtml='';
function row(k,v,cls){return `<div class="row"><span>${k}</span><span class="${cls||''}">${v}</span></div>`;}
function describe(b){
  const rows=[];
  let title=buildingNames[b.type]||b.type;
  if(b.type==='miner'&&b.electric)title='Электрический бур';
  if(b.type==='inserter')title=b.electric?'Электрический манипулятор':'Ручной манипулятор';
  if(b.type==='miner'){
    rows.push(row('Добывает',names[b.resource]));
    rows.push(row('Скорость',fmt(TPS/(b.electric?MINER_TIME/2:MINER_TIME))+' / сек'));
    if(b.electric)rows.push(row('Питание',b.noPower?'нет энергии':'3 энергии/с',b.noPower?'bad':'ok'));
    if(minerBonus>0)rows.push(row('Продуктивность','+'+Math.round(minerBonus*100)+'%','ok'));
    rows.push(row('Буфер',b.buffer?names[b.buffer]:'пусто'));
  }
  if(b.type==='belt'){rows.push(row('Пропускная способность','2 / сек на полосу, 4 / сек всего'));rows.push(row('Направление',arrows[b.dir]));}
  if(b.type==='ubelt'){
    rows.push(row('Роль',b.role==='in'?'Вход':'Выход'));
    rows.push(row('Связь',b.partner?'подключён':'нет выхода',b.partner?'ok':'warn'));
    rows.push(row('Направление',arrows[b.dir]));
  }
  if(b.type==='splitter'){rows.push(row('Направление',arrows[b.dir]));rows.push(row('Выходов','2 вперёд'));}
  if(b.type==='inserter'){
    rows.push(row('Скорость',b.electric?'2 / сек':'1 / сек'));
    rows.push(row('В руке',b.held?names[b.held]:'пусто'));
    if(b.electric){rows.push(row('Расход','1 энергия за перенос'));rows.push(row('Питание',res.power>=1?'есть':'нет энергии',res.power>=1?'ok':'bad'));}
    rows.push(row('Направление',arrows[b.dir]));
  }
  if(hasRecipeUI(b)){
    const rc=recipeOf(b);
    rows.push(row('Рецепт',rc?rc.name:'не выбран',rc?'':'bad'));
    const fuelRow=()=>row('Уголь',b.coal+' шт + '+b.fuel+' плав.');
    if(rc){
      const have=Object.entries(rc.input).every(([k,n])=>(b.inputs[k]||0)>=n);
      const ct=craftTime(b,rc);
      const needPower=b.type==='assembler'?ASM_POWER:(b.type==='efurnace'?EFURNACE_POWER:0);
      let status='Ждёт сырьё',cls='warn';
      if(b.buffer){status='Выход занят';cls='warn';}
      else if(needPower&&!b.powered){status='Нет подключения';cls='bad';}
      else if(needPower&&have&&res.power<needPower/TPS){status='Нет энергии';cls='bad';}
      else if(b.type==='furnace'&&have&&b.fuel<=0&&b.coal<=0){status='Нет угля';cls='bad';}
      else if(b.timer>0){status='Работает ('+Math.floor(b.timer/ct*100)+'%)';cls='ok';}
      else if(have){status='Готов';cls='ok';}
      rows.push(row('Статус',status,cls));
      rows.push(row('Цикл',fmt(ct/TPS)+' с → '+fmt(recipeRate(b,rc))+' шт/с'));
      Object.entries(rc.input).forEach(([k,n])=>rows.push(row(names[k],(b.inputs[k]||0)+' (нужно '+n+')')));
      Object.entries(rc.output).forEach(([k,n])=>rows.push(row('Результат',n+' × '+names[k])));
      if(needPower)rows.push(row('Энергия',needPower+' / сек'));
      if(b.type==='furnace')rows.push(fuelRow());
      rows.push(row('Выход',b.buffer?(b.bufCount||1)+' × '+names[b.buffer]:'пусто'));
    }else{
      if(b.type==='furnace')rows.push(fuelRow());
      if(b.type==='efurnace')rows.push(row('Энергия',EFURNACE_POWER+' / сек'));
      rows.push(row('Статус','Нажми, чтобы выбрать рецепт','warn'));
    }
  }
  if(b.type==='lab'){
    rows.push(row('Исследует',currentTech?techs[currentTech].name:'ничего не выбрано',currentTech?'':'bad'));
    rows.push(row('Красная наука',(b.packs||0)+' / 5'));
    rows.push(row('Зелёная наука',(b.gpacks||0)+' / 5'));
    rows.push(row('Статус',b.working?'Работает':(!currentTech?'Выбери технологию':(((b.packs||0)>0&&(!techs[currentTech].green||(b.gpacks||0)>0))?(b.powered?'Нет энергии':'Нет подключения'):'Ждёт науку')),b.working?'ok':'warn'));
    rows.push(row('Энергия',LAB_POWER+' / сек'));
  }
  if(b.type==='boiler'){
    rows.push(row('Расход','0.25 угля/с + 1 вода/с'));
    rows.push(row('Выдаёт','1 пар/с'));
    rows.push(row('Уголь',b.coal+' шт + '+b.fuel+' пара'));
    rows.push(row('Статус',b.burn>0?'Греет':'Простаивает',b.burn>0?'ok':'warn'));
  }
  if(b.type==='turbine'){
    const act=(tick-b.run)<TPS+10;
    rows.push(row('Статус',act?'Вырабатывает':'Нет пара',act?'ok':'warn'));
    rows.push(row('Мощность','1 пар/с → 20 энергии/с'));
  }
  if(b.type==='pump')rows.push(row('Подача','5 воды/с'));
  if(b.type==='pipe'){
    const net=pipeNetwork(b);const f=networkFluid(net);
    rows.push(row('Жидкость',f==='water'?'вода':(f==='steam'?'пар':'пусто')));
    rows.push(row('В сети',networkAmount(net)+' (труб: '+net.length+')'));
  }
  if(b.type==='storage'){
    const parts=Object.entries(b.stored);
    if(!parts.length)rows.push(row('Содержимое','пусто'));
    parts.forEach(([k,v])=>rows.push(row(names[k],v)));
  }
  if(needsPower(b))rows.push(row('Подключение',b.powered?'есть':'нет столба или генератора',b.powered?'ok':'bad'));
  if(b.type==='turbine')rows.push(row('Подключение',b.connected?'к столбу подключена':'нет столба рядом',b.connected?'ok':'warn'));
  if(b.type==='pole')rows.push(row('Зона',(COVER_R*2+1)+'×'+(COVER_R*2+1)+' клеток')),rows.push(row('Провод','до '+WIRE_RANGE+' клеток'));
  return {title,desc:stats[b.type]||'',rows};
}
function updateInfoPanel(){
  let html='';
  if(mouseX>=0&&mouseY>=0&&mouseX<W&&mouseY<H){
    const b=buildingAt(mouseX,mouseY);
    const u=undergroundAt(mouseX,mouseY);
    if(b){
      const d=describe(b);
      html=`<h4>${d.title}</h4><div class="desc">${d.desc}</div>${d.rows.join('')}`;
    }else if(u){
      const net=pipeNetwork(u);const f=networkFluid(net);
      html=`<h4>Подземная труба</h4><div class="desc">Соединяется с соседними трубами. Сверху можно строить.</div>`+row('Жидкость',f==='water'?'вода':(f==='steam'?'пар':'пусто'))+row('В сети',networkAmount(net));
    }else{
      const g=grid[mouseY][mouseX].type;
      const tn={ironOre:'Железная руда',copperOre:'Медная руда',coal:'Уголь',water:'Вода',tree:'Дерево'}[g];
      if(tn)html=`<h4>${tn}</h4><div class="desc">${g==='water'?'Здесь можно поставить насос.':(g==='tree'?'Выбери топор или нажми ПКМ, чтобы срубить (+5 дерева). Строить на деревьях нельзя.':'Поставь бур 3×3 на это месторождение.')}</div>`;
    }
  }
  if(html!==lastInfoHtml){
    lastInfoHtml=html;
    infoEl.innerHTML=html;
    infoEl.style.display=html?'block':'none';
  }
}
