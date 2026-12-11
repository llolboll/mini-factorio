// 5.29 — нефтезавод больше не съедает нефть каждый тик.
// Раньше завод забирал 2 нефти на каждом кадре, пока стоит без выхода, поэтому труба пустела на глазах.
// Теперь нефть забирается один раз в начале цикла (2 нефти, или 1 с исследованием «Эффективная переработка»),
// цикл длится 4 секунды и требует 3 энергии в секунду. Выход выдаётся только в конце цикла.
// Важно: после обновления список соседних труб пересчитывается заново, иначе он мог затираться старым значением
// и завод писал «нет трубы рядом».
(function(){
'use strict';
if(typeof updateFluid!=='function'||typeof buildings==='undefined'){
  console.warn('5.29: нет updateFluid — починка расхода нефти выключена');return;
}
const chosen=b=>b&&(b.oilRecipe==='sulfur'||b.oilRecipe==='plastic')?b.oilRecipe:null;
const CYCLE=240;
const _update=updateFluid;
function adj(b){
  const ids=[];
  try{
    pipesAround(b).forEach(p=>{if(p&&Number.isInteger(p.nid)&&ids.indexOf(p.nid)<0)ids.push(p.nid);});
  }catch(e){}
  return ids;
}
updateFluid=function(){
  const refs=[];
  for(let i=0;i<buildings.length;i++){
    const b=buildings[i];
    if(b.type==='refinery'){refs.push(b);b.adjNets=[];}
  }
  let r;
  try{r=_update.apply(this,arguments);}
  finally{
    refs.forEach(b=>{b.adjNets=adj(b);});
  }

  const oilNeed=(typeof lvl==='function'&&lvl('oilEfficiency')>=1)?1:2;
  refs.forEach(b=>{
    if(b.buffer)return;
    const nets=(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
    const net=nets.find(n=>networkFluid(n)==='crudeOil'&&networkAmount(n)>=oilNeed);
    const drain=3*powerUse/TPS;
    if(!(b.timer>0)){
      if(!net||res.power<drain)return;
      if(!takeFromNetwork(net,oilNeed))return;
      b.timer=1;
    }
    if(res.power<drain)return;
    res.power-=drain;
    b.timer++;
    if(b.timer>=CYCLE){
      b.timer=0;
      const pick=chosen(b);
      if(pick)b.buffer=pick;
      else{b.alt=1-(b.alt||0);b.buffer=b.alt?'plastic':'sulfur';}
      b.bufCount=1;
    }
  });
  return r;
};
})();
