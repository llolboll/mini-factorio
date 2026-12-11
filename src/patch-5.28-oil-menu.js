// 5.28 — нормальное меню выбора крафта нефтезавода, как у сборщика.
// Вместо панели справа сверху открывается общее окно рецептов игры (#recipePanel):
// Сера, Пластик или Чередовать, с описанием и подсветкой выбранного.
// Нефтекачалка больше не открывает панель по клику — её данные и так видны при наведении.
(function(){
'use strict';
if(typeof placeAt!=='function'||typeof buildingAt!=='function'){
  console.warn('5.28: нет placeAt — меню нефтезавода выключено');return;
}
const chosen=b=>b&&(b.oilRecipe==='sulfur'||b.oilRecipe==='plastic')?b.oilRecipe:null;

const MODES=[
  {key:'sulfur',name:'Сера',desc:'Только сера. 2 нефти → 1 сера за 4 с.'},
  {key:'plastic',name:'Пластик',desc:'Только пластик. 2 нефти → 1 пластик за 4 с.'},
  {key:null,name:'Чередовать',desc:'Сера и пластик по очереди, как раньше.'}
];

let cur=null;
function openOil(b){
  const panel=document.getElementById('recipePanel');
  const title=document.getElementById('recipeTitle');
  const desc=document.getElementById('recipeDesc');
  const list=document.getElementById('recipeList');
  if(!panel||!title||!desc||!list)return;
  cur=b;
  const paint=()=>{
    if(!cur)return;
    title.textContent='Рецепты нефтезавода';
    desc.textContent='2 нефти → 1 продукт за 4 с, 3 энергии в секунду. Нужна труба с нефтью вплотную к зданию.';
    list.innerHTML='';
    const now=chosen(cur);
    MODES.forEach(m=>{
      const btn=document.createElement('button');
      btn.className='recipe'+((now||null)===m.key?' selected':'');
      btn.innerHTML='<b>'+m.name+'</b><br><small>'+m.desc+'</small>';
      btn.onclick=()=>{
        if(m.key)cur.oilRecipe=m.key;else delete cur.oilRecipe;
        paint();
      };
      list.appendChild(btn);
    });
  };
  paint();
  panel.style.display='flex';
  try{document.getElementById('mfOilPanel2').style.display='none';}catch(e){}
}

const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(!fromDrag&&x>=0&&y>=0&&x<W&&y<H){
    const b=buildingAt(x,y);
    if(b&&b.type==='refinery'){openOil(b);return;}
    if(b&&b.type==='pumpjack')return; // описание качалки — в панели при наведении
  }
  return _placeAt.apply(this,arguments);
};
window.__mfOilMenu={open:openOil};
})();
