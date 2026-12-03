// Мини-Factorio — save
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.
// Версия 2: вместо всей карты хранится seed мира и список отличий [x,y,код,...]. Старые сохранения 100×120 (версия 1) загружаются и переносятся в центр нового мира.

const SAVE_KEY='mini-factorio-save-v1';
const LEGACY_W=100,LEGACY_H=120;
function saveNotice(text){document.getElementById('saveStatus').textContent=text;}
function worldDeltas(){
  const out=[];
  WORLD.orig.forEach((codes,key)=>{
    const cx=key%WCK,cy=(key-cx)/WCK,x0=cx*WCH,y0=cy*WCH;
    for(let ly=0;ly<WCH;ly++){
      const row=grid[y0+ly];
      if(!row)continue;
      for(let lx=0;lx<WCH;lx++){
        const cell=row[x0+lx];
        if(!cell)continue;
        const c=TYPE_CODE[cell.type];
        if(c!==undefined&&c!==codes[ly*WCH+lx])out.push(x0+lx,y0+ly,c);
      }
    }
  });
  WORLD.pending.forEach((arr,key)=>{
    const cx=key%WCK,cy=(key-cx)/WCK,x0=cx*WCH,y0=cy*WCH;
    for(let i=0;i<arr.length;i+=3)out.push(x0+arr[i],y0+arr[i+1],arr[i+2]);
  });
  return out;
}
function snapshot(){
  const ids=new Map(buildings.map((b,i)=>[b,i]));
  const bs=buildings.map(b=>{
    const o={};
    Object.keys(b).forEach(k=>{if(k!=='partner'&&k!=='parts')o[k]=b[k];});
    if(b.partner)o.partnerId=ids.get(b.partner);
    if(b.parts)o.partIds=b.parts.map(p=>ids.get(p));
    return o;
  });
  return {format:'mini-factorio',version:2,savedAt:new Date().toISOString(),W,H,seed:WORLD.seed,deltas:worldDeltas(),buildings:bs,underground,items,res,lv,techProg,currentTech,tick,won,rot,tool,camX,camY,zoom};
}
function legacyToV2(d){
  const ox=Math.floor(W/2)-Math.floor(LEGACY_W/2),oy=Math.floor(H/2)-Math.floor(LEGACY_H/2);
  const deltas=[];
  d.grid.forEach((row,y)=>row.forEach((c,x)=>deltas.push(x+ox,y+oy,TYPE_CODE[c.type])));
  const sh=o=>Object.assign({},o,{x:o.x+ox,y:o.y+oy});
  return Object.assign({},d,{version:2,W,H,seed:(Math.random()*2147483647)|0,deltas,grid:undefined,
    buildings:d.buildings.map(sh),items:d.items.map(sh),underground:d.underground.map(sh),
    camX:d.camX+ox*S,camY:d.camY+oy*S});
}
function validateSave(d){
  const fail=()=>{throw new Error('Неверный или несовместимый файл сохранения');};
  if(!d||d.format!=='mini-factorio')fail();
  let w,h;
  if(d.version===2){
    w=W;h=H;
    if(d.W!==W||d.H!==H||!Number.isInteger(d.seed)||!Array.isArray(d.deltas)||d.deltas.length%3!==0||d.deltas.length>9e6)fail();
    for(let i=0;i<d.deltas.length;i+=3){
      const x=d.deltas[i],y=d.deltas[i+1],c=d.deltas[i+2];
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=W||y>=H||!Number.isInteger(c)||c<0||c>5)fail();
    }
  }else if(d.version===1){
    w=LEGACY_W;h=LEGACY_H;
    const terrain=['ground','water','ironOre','copperOre','coal','tree'];
    if(d.W!==w||d.H!==h)fail();
    if(!Array.isArray(d.grid)||d.grid.length!==h||d.grid.some(r=>!Array.isArray(r)||r.length!==w||r.some(c=>!c||!terrain.includes(c.type))))fail();
  }else fail();
  if(!Array.isArray(d.buildings)||d.buildings.length>w*h||!Array.isArray(d.items)||!Array.isArray(d.underground))fail();
  const used=new Set();
  d.buildings.forEach(b=>{
    if(!b||!Object.hasOwn(buildingNames,b.type)||![b.x,b.y,b.w,b.h].every(Number.isInteger)||b.w<1||b.h<1||b.w>3||b.h>3||b.x<0||b.y<0||b.x+b.w>w||b.y+b.h>h)fail();
    for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){const k=y*w+x;if(used.has(k))fail();used.add(k);}
    if(b.partnerId!==undefined&&(!Number.isInteger(b.partnerId)||!d.buildings[b.partnerId]||d.buildings[b.partnerId].type!=='ubelt'))fail();
    if(b.partIds&&(!Array.isArray(b.partIds)||b.partIds.length!==2||b.partIds.some(i=>!Number.isInteger(i)||!d.buildings[i]||d.buildings[i].type!=='splitter')))fail();
    if(b.recipe&&!Object.hasOwn(b.type==='assembler'?assemblerRecipes:furnaceRecipes,b.recipe))fail();
  });
  const cell=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h;
  if(d.items.some(i=>!cell(i)||!Object.hasOwn(itemColors,i.item)||![0,1].includes(i.lane)||!Number.isFinite(i.progress)))fail();
  if(d.underground.some(p=>!cell(p)||!Number.isFinite(p.amount)||p.amount<0||p.amount>10||![null,'water','steam'].includes(p.fluid)))fail();
  if(d.res)Object.keys(res).forEach(k=>{if(d.res[k]===undefined)d.res[k]=0;});
  if(!d.res||Object.keys(res).some(k=>!Number.isFinite(d.res[k])||d.res[k]<0))fail();
  if(!d.lv||!d.techProg||Object.keys(d.lv).some(k=>!Object.hasOwn(techs,k)||!Number.isInteger(d.lv[k])||d.lv[k]<0)||Object.keys(d.techProg).some(k=>!Object.hasOwn(techs,k)||!Number.isFinite(d.techProg[k])||d.techProg[k]<0))fail();
  if(d.currentTech!==null&&!Object.hasOwn(techs,d.currentTech))fail();
  if(![d.camX,d.camY,d.zoom,d.tick].every(Number.isFinite)||d.zoom<.25||d.zoom>2.5)fail();
  return d.version===1?legacyToV2(d):d;
}
function restoreSave(data){
  const d=validateSave(data);
  const bs=d.buildings.map(o=>{
    const b={};Object.keys(o).forEach(k=>{if(!['__proto__','constructor','prototype','partnerId','partIds','partner','parts'].includes(k))b[k]=o[k];});return b;
  });
  d.buildings.forEach((o,i)=>{if(o.partnerId!==undefined)bs[i].partner=bs[o.partnerId];if(o.partIds)bs[i].parts=o.partIds.map(j=>bs[j]);});
  initWorld(d.seed,d.deltas);
  buildings=[];occ.clear();bs.forEach(addBuilding);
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
