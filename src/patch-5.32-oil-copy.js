// 5.32 — нефтезавод и нефтекачалку можно копировать инструментом области и клавишей Q.
// Причина: в списке «здание → инструмент» не было pumpjack и refinery, поэтому копирование области
// считало их недоступными и пропускало, а Q не подхватывал здание.
(function(){
'use strict';
if(typeof toolOfBuilding!=='function'){
  console.warn('5.32: нет toolOfBuilding — копирование нефтяных зданий выключено');return;
}
const _toolOfBuilding=toolOfBuilding;
toolOfBuilding=function(b){
  if(b){
    if(b.type==='pumpjack')return 'pumpjack';
    if(b.type==='refinery')return 'refinery';
  }
  return _toolOfBuilding.apply(this,arguments);
};
})();
