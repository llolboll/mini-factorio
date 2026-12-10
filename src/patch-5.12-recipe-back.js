// 5.12 — рецепт отсыпки возвращён в ручной крафт (вкладка «Логистика») и остаётся на верстаке (5.11).
// Причина: после 5.11 рецепт был только в окне верстака, и в обычном крафте его не было видно.
// Теперь 10 камня → 1 отсыпка можно сделать и в инвентаре, и кликом по верстаку; камень списывается один раз.
(function(){
'use strict';
const mf=window.__mf;
if(!mf||!mf.R||!mf.RB||!mf.ITEMS)return;
const ID='landfill';
if(mf.ITEMS.indexOf(ID)<0)mf.ITEMS.push(ID);
try{names[ID]='Отсыпка';}catch(e){}
if(!mf.RB[ID]){
  const r={id:ID,out:ID,n:1,in:{stone:10},t:1,cat:'log'};
  mf.R.push(r);mf.RB[ID]=r;
}
})();
