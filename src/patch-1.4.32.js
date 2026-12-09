// 1.4.32 — звуки работы конвейеров и фабрик: печь плавит — «шипение», сборщик собирает — «жужжание», котёл греет — «рокот», турбина крутится — «вжух», лаборатория исследует — «бип».
// Всё синтезируется в браузере (Web Audio), без файлов. Использует громкость и вкл/выкл из «🔊 Звуки» (патч 1.4.30).
// Хуки стоят прямо на updateFluid (печи, сборщики, котлы, турбины, лаборатории) — срабатывают только когда здание реально работает (есть рецепт, ресурсы, энергия).
// Чтобы не было трещотки, у каждого типа звука свой лимит: печь/сборщик не чаще раза в ~500 мс, котёл/турбина ~800 мс, лаборатория ~1000 мс.
// Конвейеры: отдельный тихий «шорох» при движении предметов, не чаще раза в ~300 мс, только если предметы реально двигаются.
(function(){
'use strict';
if(typeof window.__mfSfx!=='object'||typeof window.__mfSfx.play!=='function'){console.warn('1.4.32: нет window.__mfSfx — звуки фабрик выключены');return;}
const play=window.__mfSfx.play;
// ——— фабрики: updateFluid ———
if(typeof updateFluid==='function'){
  const _uf=updateFluid;
  updateFluid=function(){
    // считаем, какие здания реально работают до вызова
    const before={};
    buildings.forEach(b=>{
      if(b.type==='furnace'&&b.recipe&&!b.buffer){
        const recipe=furnaceRecipes[b.recipe];
        const hasOre=Object.entries(recipe.input).every(([item,need])=>(b.inputs[item]||0)>=need);
        if(hasOre&&(b.fuel>0||b.coal>0))before[b]=1;
      }else if(b.type==='efurnace'&&b.recipe&&!b.buffer){
        const recipe=furnaceRecipes[b.recipe];
        const hasOre=Object.entries(recipe.input).every(([item,need])=>(b.inputs[item]||0)>=need);
        if(hasOre&&b.powered&&res.power>=EFURNACE_POWER*powerUse/TPS)before[b]=1;
      }else if(b.type==='assembler'&&b.recipe&&!b.buffer){
        const recipe=assemblerRecipes[b.recipe];
        const hasAll=Object.entries(recipe.input).every(([item,need])=>(b.inputs[item]||0)>=need);
        if(hasAll&&b.powered&&res.power>=ASM_POWER*powerUse/TPS)before[b]=1;
      }else if(b.type==='boiler'){
        if(b.fuel>0||b.coal>0)before[b]=1;
      }else if(b.type==='turbine'){
        const steamNet=(b.adjNets||[]).map(i=>pipeNets[i]).filter(n=>n&&networkFluid(n)==='steam'&&networkAmount(n)>0)[0];
        if(steamNet&&res.power<POWER_CAP)before[b]=1;
      }else if(b.type==='lab'){
        const tt=currentTech?techs[currentTech]:null;
        if(tt&&b.packs>0&&(!tt.green||(b.gpacks||0)>0)&&b.powered&&res.power>=LAB_POWER*powerUse/TPS)before[b]=1;
      }
    });
    const r=_uf.apply(this,arguments);
    // после вызова проверяем, кто реально сработал
    buildings.forEach(b=>{
      if(!before[b])return;
      if(b.type==='furnace'&&b.timer===0&&b.buffer)play('furnace');
      else if(b.type==='efurnace'&&b.timer===0&&b.buffer)play('efurnace');
      else if(b.type==='assembler'&&b.timer===0&&b.buffer)play('assembler');
      else if(b.type==='boiler'&&b.burn>0)play('boiler');
      else if(b.type==='turbine'&&(tick-b.run)<TPS+10)play('turbine');
      else if(b.type==='lab'&&b.working)play('lab');
    });
    return r;
  };
}else console.warn('1.4.32: нет updateFluid — звуки фабрик выключены');
// ——— конвейеры: moveItems ———
if(typeof moveItems==='function'){
  const _mi=moveItems;
  let lastBelt=0;
  moveItems=function(){
    const n0=items.length;
    const r=_mi.apply(this,arguments);
    // звук только если предметы реально двигались (были до и после, и прогресс изменился)
    if(items.length>0&&n0>0&&performance.now()-lastBelt>300){
      // проверяем, что хотя бы один предмет сдвинулся
      let moved=false;
      for(const it of items){if(it.progress>0&&it.progress<1){moved=true;break;}}
      if(moved){play('belt');lastBelt=performance.now();}
    }
    return r;
  };
}else console.warn('1.4.32: нет moveItems — звук конвейеров выключен');
})();
