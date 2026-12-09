// 1.4.31 — звуки добычи ресурсов: руда с бура — «тук», дерево — «щелк-тук», вода — «бульк», нефть — «пшик».
// Всё синтезируется в браузере (Web Audio), без файлов. Использует громкость и вкл/выкл из «🔊 Звуки» (патч 1.4.30).
// Хуки стоят прямо на minerEject (руда), chopTree (дерево), addToNetwork (вода/нефть) — срабатывают только на реальную добычу.
// Лимиты: руда не чаще раза в ~250 мс, дерево ~180 мс, вода/нефть ~400 мс, чтобы не было трещотки.
(function(){
'use strict';
if(typeof window.__mfSfx!=='object'||typeof window.__mfSfx.play!=='function'){console.warn('1.4.31: нет window.__mfSfx — звуки добычи выключены');return;}
const play=window.__mfSfx.play;
// ——— руда: minerEject ———
if(typeof minerEject==='function'){
  const _me=minerEject;
  minerEject=function(miner){
    const r=_me.apply(this,arguments);
    if(r)play('mine');
    return r;
  };
}else console.warn('1.4.31: нет minerEject — звук руды выключен');
// ——— дерево: chopTree ———
if(typeof chopTree==='function'){
  const _ct=chopTree;
  chopTree=function(){
    const r=_ct.apply(this,arguments);
    play('chop');
    return r;
  };
}else console.warn('1.4.31: нет chopTree — звук дерева выключен');
// ——— вода и нефть: addToNetwork ———
if(typeof addToNetwork==='function'){
  const _an=addToNetwork;
  addToNetwork=function(pipes,fluid,amount){
    const r=_an.apply(this,arguments);
    if(r>0){
      if(fluid==='water')play('water');
      else if(fluid==='crudeOil')play('oil');
    }
    return r;
  };
}else console.warn('1.4.31: нет addToNetwork — звук воды/нефти выключен');
})();
