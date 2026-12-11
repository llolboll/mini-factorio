// 5.25 — починка нефти: нефтекачалка качает, нефть идёт по трубам, нефтезавод перерабатывает.
// Причины были две:
//   1) у нефтекачалки и нефтезавода не заполнялся список соседних труб (adjNets) — они не видели ни одну трубу,
//      поэтому качалка ничего не качала, а завод ничего не забирал;
//   2) нефтекачалку можно было поставить только на 4 нефтяные клетки в пятне 3×3 — на краю месторождения
//      поставить было нельзя. Теперь достаточно одной нефтяной клетки под пятном.
(function(){
'use strict';
if(typeof rebuildPipes!=='function'||typeof pipesAround!=='function'||typeof buildings==='undefined'){
  console.warn('5.25: не найдены трубы — починка нефти выключена');return;
}

// ——— 1. трубы для нефтяных зданий ———
const _rebuild=rebuildPipes;
rebuildPipes=function(){
  const r=_rebuild.apply(this,arguments);
  buildings.forEach(b=>{
    if(b.type==='pumpjack'||b.type==='refinery'){
      const ids=[];
      pipesAround(b).forEach(p=>{if(p&&Number.isInteger(p.nid)&&ids.indexOf(p.nid)<0)ids.push(p.nid);});
      b.adjNets=ids;
    }
  });
  return r;
};
// если трубы уже были построены до этого патча — пересобрать сети один раз
try{pipeDirty=true;}catch(e){}

// ——— 2. постановка нефтекачалки на любую нефть ———
if(typeof canPlace==='function'){
  const _can=canPlace;
  canPlace=function(t,x,y){
    if(t!=='pumpjack')return _can.apply(this,arguments);
    if(x<0||y<0||x>=W||y>=H)return false;
    if(typeof toolUnlocked==='function'&&!toolUnlocked(t))return false;
    const tl=topLeft(t,x,y);
    let oil=0;
    for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++){
      const cx=tl.x+dx,cy=tl.y+dy;
      if(cx<0||cy<0||cx>=W||cy>=H)return false;
      if(buildingAt(cx,cy))return false;
      const g=grid[cy][cx].type;
      if(g==='tree')return false;
      if(g==='oil')oil++;
    }
    return oil>=1;
  };
}

setTimeout(()=>{try{pipeDirty=true;}catch(e){}},1000);
})();
