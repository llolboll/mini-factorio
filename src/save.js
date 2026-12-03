// Мини-Factorio — save
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

const SAVE_KEY='mini-factorio-save-v1';
function saveNotice(text){document.getElementById('saveStatus').textContent=text;}
function snapshot(){
  const ids=new Map(buildings.map((b,i)=>[b,i]));
  const bs=buildings.map(b=>{
    const o={};
    Object.keys(b).forEach(k=>{if(k!=='partner'&&k!=='parts')o[k]=b[k];});
    if(b.partner)o.partnerId=ids.get(b.partner);
    if(b.parts)o.partIds=b.parts.map(p=>ids.get(p));
    return o;
  });
  return {format:'mini-factorio',version:1,savedAt:new Date().toISOString(),W,H,grid,buildings:bs,underground,items,res,lv,techProg,currentTech,tick,won,rot,tool,camX,camY,zoom};
}
function validateSave(d){
  const fail=()=>{throw new Error('Неверный или несовместимый файл сохранения');};
  if(!d||d.format!=='mini-factorio'||d.version!==1||d.W!==W||d.H!==H)fail();
  const terrain=['ground','water','ironOre','copperOre','coal','tree'];
  if(!Array.isArray(d.grid)||d.grid.length!==H||d.grid.some(r=>!Array.isArray(r)||r.length!==W||r.some(c=>!c||!terrain.includes(c.type))))fail();
  if(!Array.isArray(d.buildings)||d.buildings.length>W*H||!Array.isArray(d.items)||!Array.isArray(d.underground))fail();
  const used=new Set();
  d.buildings.forEach(b=>{
    if(!b||!Object.hasOwn(buildingNames,b.type)||![b.x,b.y,b.w,b.h].every(Number.isInteger)||b.w<1||b.h<1||b.w>3||b.h>3||b.x<0||b.y<0||b.x+b.w>W||b.y+b.h>H)fail();
    for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){const k=y*W+x;if(used.has(k))fail();used.add(k);}
    if(b.partnerId!==undefined&&(!Number.isInteger(b.partnerId)||!d.buildings[b.partnerId]||d.buildings[b.partnerId].type!=='ubelt'))fail();
    if(b.partIds&&(!Array.isArray(b.partIds)||b.partIds.length!==2||b.partIds.some(i=>!Number.isInteger(i)||!d.buildings[i]||d.buildings[i].type!=='splitter')))fail();
    if(b.recipe&&!Object.hasOwn(b.type==='assembler'?assemblerRecipes:furnaceRecipes,b.recipe))fail();
  });
  const cell=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<W&&p.y>=0&&p.y<H;
  if(d.items.some(i=>!cell(i)||!Object.hasOwn(itemColors,i.item)||![0,1].includes(i.lane)||!Number.isFinite(i.progress)))fail();
  if(d.underground.some(p=>!cell(p)||!Number.isFinite(p.amount)||p.amount<0||p.amount>10||![null,'water','steam'].includes(p.fluid)))fail();
  if(d.res)Object.keys(res).forEach(k=>{if(d.res[k]===undefined)d.res[k]=0;});
  if(!d.res||Object.keys(res).some(k=>!Number.isFinite(d.res[k])||d.res[k]<0))fail();
  if(!d.lv||!d.techProg||Object.keys(d.lv).some(k=>!Object.hasOwn(techs,k)||!Number.isInteger(d.lv[k])||d.lv[k]<0)||Object.keys(d.techProg).some(k=>!Object.hasOwn(techs,k)||!Number.isFinite(d.techProg[k])||d.techProg[k]<0))fail();
  if(d.currentTech!==null&&!Object.hasOwn(techs,d.currentTech))fail();
  if(![d.camX,d.camY,d.zoom,d.tick].every(Number.isFinite)||d.zoom<.25||d.zoom>2.5)fail();
  return d;
}
function restoreSave(data){
  const d=validateSave(data);
  const bs=d.buildings.map(o=>{
    const b={};Object.keys(o).forEach(k=>{if(!['__proto__','constructor','prototype','partnerId','partIds','partner','parts'].includes(k))b[k]=o[k];});return b;
  });
  d.buildings.forEach((o,i)=>{if(o.partnerId!==undefined)bs[i].partner=bs[o.partnerId];if(o.partIds)bs[i].parts=o.partIds.map(j=>bs[j]);});
  grid=d.grid;buildings=[];occ.clear();bs.forEach(addBuilding);
  underground=d.underground;items=d.items;pipeDirty=true;powerDirty=true;
  for(const k in res)res[k]=d.res[k];
  lv=d.lv;techProg=d.techProg;currentTech=d.currentTech;
  tick=Math.max(0,Math.floor(d.tick));won=false;
  camX=d.camX;camY=d.camY;zoom=d.zoom;rot=Number.isInteger(d.rot)?((d.rot%4)+4)%4:0;
  parts=[];hist=[];selected=null;mouseX=-1;mouseY=-1;dragging=false;
  applyTechs();setTool(typeof d.tool==='string'&&toolUnlocked(d.tool)&&Array.from(document.querySelectorAll('.sbtn')).some(el=>el.dataset.tool===d.tool)?d.tool:'miner');
  document.getElementById('recipePanel').style.display='none';
  document.getElementById('researchPanel').style.display='none';
  document.getElementById('goal').textContent='Цель: изучить все новые технологии';
  updateHUD();updateRotInfo();checkWin();lastT=performance.now();acc=0;
}
function saveLocal(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(snapshot()));saveNotice('Сохранено '+new Date().toLocaleTimeString('ru-RU'));return true;}
  catch(e){saveNotice('Не удалось сохранить в браузере — используй экспорт');return false;}
}
function loadLocal(){
  try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;restoreSave(JSON.parse(raw));saveNotice('Сохранение загружено');return true;}
  catch(e){saveNotice('Сохранение недоступно — можно загрузить JSON-файл');return false;}
}
document.getElementById('saveGame').onclick=saveLocal;
document.getElementById('exportGame').onclick=()=>{
  const blob=new Blob([JSON.stringify(snapshot())],{type:'application/json'}),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='factorio-save-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  saveNotice('Резервная копия выгружена');
};
document.getElementById('importGame').onclick=()=>document.getElementById('saveFile').click();
document.getElementById('saveFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    if(f.size>20*1024*1024)throw new Error('Слишком большой файл');
    const d=validateSave(JSON.parse(await f.text()));
    if(!confirm('Загрузить сохранение из файла? Текущий прогресс будет заменён.'))return;
    restoreSave(d);saveLocal();
  }catch(err){alert('Не удалось загрузить: '+err.message);}
  finally{e.target.value='';}
};
setInterval(saveLocal,15000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveLocal();});
window.addEventListener('pagehide',saveLocal);

resizeCanvas();
startGame();
loadLocal();
requestAnimationFrame(frame);
