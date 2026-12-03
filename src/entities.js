// Мини-Factorio — entities
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

const buildingNames={miner:'Бур',belt:'Конвейер',ubelt:'Подземный конвейер',splitter:'Разделитель',inserter:'Манипулятор',pump:'Насос',pipe:'Труба',boiler:'Котёл',turbine:'Турбина',furnace:'Печь',efurnace:'Электрическая печь',assembler:'Сборщик',storage:'Склад',lab:'Исследовательский центр',pole:'Деревянный столб'};
const stats={
  miner:'Добывает ресурс под собой и выдаёт на соседний конвейер.',
  belt:'Перевозит предметы, две полосы.',
  ubelt:'Вход и выход на одной линии, между ними до 4 клеток.',
  splitter:'Делит поток поровну на два выхода вперёд.',
  inserter:'Переносит предметы между зданиями и конвейерами.',
  pump:'Качает воду в подключённую трубу.',
  pipe:'Соединяется с соседними трубами в одну сеть.',
  boiler:'Вода + уголь → пар.',
  turbine:'Пар → электричество.',
  furnace:'Плавит руду. Нужны руда и уголь (топливо).',
  efurnace:'Плавит руду вдвое быстрее. Работает от электричества, уголь не нужен.',
  assembler:'Собирает изделия по выбранному рецепту.',
  storage:'Хранит предметы.',
  lab:'Тратит красную науку на выбранную технологию. Нужна энергия.',
  pole:'Раздаёт энергию зданиям в зоне 5×5. Провод до 12 клеток к другим столбам. Стоит 1 дерево.'
};
function laneFree(belt,lane){return !items.some(i=>i.x===belt.x&&i.y===belt.y&&i.lane===lane);}
function putOnBelt(belt,item,lane){if(!laneFree(belt,lane))return false;items.push({x:belt.x,y:belt.y,item,lane,progress:0});return true;}
function takeFromBelt(belt){const idx=items.findIndex(i=>i.x===belt.x&&i.y===belt.y&&i.progress>0.75);if(idx<0)return null;return items.splice(idx,1)[0].item;}
function machineOutput(b){
  if(b.type==='miner')return b.buffer;
  if(hasRecipeUI(b)&&b.buffer)return b.buffer;
  return null;
}
function machineAccept(b,item){
  if(b.type==='storage')return true;
  if(b.type==='boiler')return item==='coal'&&b.coal<5;
  if(b.type==='furnace'&&item==='coal')return b.coal<5;
  if(b.type==='lab')return (item==='redScience'&&(b.packs||0)<5)||(item==='greenScience'&&(b.gpacks||0)<5);
  if(!hasRecipeUI(b))return false;
  const recipe=recipeOf(b);
  if(!recipe)return false;
  const need=recipe.input[item]||0;
  return need>0&&(b.inputs[item]||0)<need*3;
}
function machineInsert(b,item){
  if(b.type==='storage'){b.stored[item]=(b.stored[item]||0)+1;if(res[item]!==undefined)res[item]++;checkWin();return true;}
  if(b.type==='boiler'){b.coal++;return true;}
  if(b.type==='furnace'&&item==='coal'){b.coal++;return true;}
  if(b.type==='lab'){if(item==='greenScience')b.gpacks=(b.gpacks||0)+1;else b.packs=(b.packs||0)+1;return true;}
  const recipe=recipeOf(b);
  if(!recipe)return false;
  if(!(item in recipe.input))return false;
  b.inputs[item]=(b.inputs[item]||0)+1;
  return true;
}
function checkWin(){
  const all=Object.keys(techs).filter(k=>!techs[k].inf).every(k=>lvl(k)>=1);
  if(!won&&all){won=true;document.getElementById('goal').textContent='🎉 Победа! Все новые технологии изучены!';}
}
function machineTake(b){
  const item=b.buffer;if(!item)return null;
  if(b.bufCount>1)b.bufCount--;else{b.buffer=null;b.bufCount=0;}
  return item;
}
function minerEject(miner){
  for(const [x,y] of perimeter(miner)){
    const b=buildingAt(x,y);
    if(isBeltLike(b)){
      if(b.type==='ubelt'&&b.role==='out')continue;
      const d=dirs[b.dir];
      if(buildingAt(b.x+d[0],b.y+d[1])===miner)continue;
      for(const lane of [0,1])if(putOnBelt(b,miner.resource,lane))return true;
    }
  }
  return false;
}
function pipeNetwork(start){
  const seen=new Set([start]),queue=[start],pipes=[start];
  while(queue.length){const p=queue.shift();for(const [dx,dy] of dirs){
    const n=buildingAt(p.x+dx,p.y+dy);
    const u=undergroundAt(p.x+dx,p.y+dy);
    const next=n&&n.type==='pipe'?n:(u||null);
    if(next&&!seen.has(next)){seen.add(next);queue.push(next);pipes.push(next);}
  }}
  return pipes;
}
function networkFluid(pipes){const p=pipes.find(p=>p.fluid);return p?p.fluid:null;}
function networkAmount(pipes){return pipes.reduce((s,p)=>s+p.amount,0);}
function takeFromNetwork(pipes,amount){let left=amount;for(const p of pipes){if(left<=0)break;const take=Math.min(p.amount,left);p.amount-=take;left-=take;if(p.amount<=0)p.fluid=null;}return amount-left;}
function addToNetwork(pipes,fluid,amount){let left=amount;for(const p of pipes){if(left<=0)break;const space=10-p.amount;const add=Math.min(space,left);if(add>0){p.fluid=fluid;p.amount+=add;left-=add;}}return amount-left;}
