// 5.13 — отсыпка в настоящем верстаке. Верстак из 1.3.08 — это сборщик с флагом bench (type 'assembler', не 'workbench'),
// а список его рецептов строится один раз при загрузке 1.3.08 из ручного крафта, поэтому позже добавленной отсыпки там не было (5.11 искал неверный тип и не работал).
// Здесь: в окно рецептов верстака добавляется кнопка «Отсыпка» (10 камня → 1 отсыпка, 1 с). Верстак берёт камень от манипулятора, тратит 2 энергии/с, как с остальными рецептами,
// готовую отсыпку забирают манипулятором или рукой. Остальные рецепты верстака и сам верстак не меняются.
(function(){
'use strict';
const mf=window.__mf;
if(!mf||typeof openRecipes!=='function'||typeof recipeOf!=='function'||typeof step!=='function'||typeof craftTime!=='function'){
  console.warn('5.13: нет нужных функций — отсыпка в верстаке выключена');return;
}
const ID='landfill',COST=10;
const REC={name:'Отсыпка',input:{stone:COST},output:{landfill:1},time:Math.max(20,Math.round(1*TPS))};
try{if(!names[ID])names[ID]='Отсыпка';}catch(e){}
try{if(typeof itemColors!=='undefined'&&!itemColors[ID])itemColors[ID]='#9a7b4f';}catch(e){}
try{if(!names.stone)names.stone='Камень';}catch(e){}

// рецепт верстака для машинных функций (манипуляторы, инфо-панель)
const _recipeOf=recipeOf;
recipeOf=function(b){
  if(b&&b.bench&&b.brecipe===ID)return REC;
  return _recipeOf.apply(this,arguments);
};

// кнопка в окне рецептов верстака
const _openRecipes=openRecipes;
openRecipes=function(b){
  const r=_openRecipes.apply(this,arguments);
  if(!b||!b.bench)return r;
  const list=document.getElementById('recipeList');
  if(!list||list.querySelector('[data-mf-landfill]'))return r;
  const btn=document.createElement('button');
  btn.className='recipe'+(b.brecipe===ID?' selected':'');
  btn.dataset.mfLandfill='1';
  const t=document.createElement('b');t.textContent=REC.name;btn.appendChild(t);
  btn.appendChild(document.createElement('br'));
  btn.appendChild(document.createTextNode(COST+' '+(names.stone||'Камень')+' → 1 '+REC.name));
  btn.appendChild(document.createElement('br'));
  const sm=document.createElement('small');sm.textContent=(typeof fmt==='function'?fmt(craftTime(b,REC)/TPS):'1')+' с';btn.appendChild(sm);
  btn.onclick=()=>{b.brecipe=ID;b.inputs={};b.timer=0;b.buffer=null;b.bufCount=0;openRecipes(b);};
  list.appendChild(btn);
  return r;
};

// работа верстака с отсыпкой (исходный benchTick знает только свои рецепты)
function benchLandfillTick(){
  for(let i=0;i<buildings.length;i++){
    const b=buildings[i];
    if(!b.bench||b.type!=='assembler'||b.brecipe!==ID||b.buffer)continue;
    const has=((b.inputs&&b.inputs.stone)||0)>=COST;
    const drain=ASM_POWER*powerUse/TPS;
    if(has&&b.powered&&res.power>=drain){
      res.power-=drain;
      b.timer++;
      if(b.timer>=craftTime(b,REC)){
        b.timer=0;
        b.inputs.stone-=COST;
        b.buffer=ID;b.bufCount=1;
      }
    }
  }
}
const _step=step;
step=function(){_step.apply(this,arguments);benchLandfillTick();};
})();
