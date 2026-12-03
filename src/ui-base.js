// Мини-Factorio — ui-base
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.


const BELT_STEP=1/30;
const MINER_TIME=60;
const PUMP_TIME=12;
const ASM_POWER=2;
const EFURNACE_POWER=4;
const EFURNACE_SPEED=2;
const TURBINE_POWER=20;
const SMELTS_PER_COAL=4, STEAM_PER_COAL=4;
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let camX=0,camY=0,zoom=1,dragging=false,dragMoved=false,lastX=0,lastY=0,pinchDist=0,selected=null;
let longPressTimer=null,longPressed=false,hist=[];

const ICONS={"pole":"<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\"><path d=\"M16 29V6\" stroke=\"#6b4a2b\" stroke-width=\"4\"/><path d=\"M16 29V6\" stroke=\"#b07f48\" stroke-width=\"1.2\" opacity=\".7\"/><path d=\"M7 9h18\" stroke=\"#8a6038\" stroke-width=\"3\"/><circle cx=\"7\" cy=\"8\" r=\"2\" fill=\"#e8e8de\" stroke=\"#555\" stroke-width=\".8\"/><circle cx=\"25\" cy=\"8\" r=\"2\" fill=\"#e8e8de\" stroke=\"#555\" stroke-width=\".8\"/><path d=\"M1 13q3 4 6-5M31 13q-3 4-6-5\" stroke=\"#7a4a22\" stroke-width=\"1.3\"/><path d=\"M11 29h10\" stroke=\"#3a2a14\" stroke-width=\"3\"/></svg>","greenFlask":"<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4h8M13.5 4v8L6 25a2.5 2.5 0 0 0 2.2 3.5h15.6A2.5 2.5 0 0 0 26 25l-7.5-13V4\" fill=\"#17242e\" stroke=\"#bfe9d0\" stroke-width=\"2\"/><path d=\"M8.2 21.5h15.6l2.2 3.5a2.5 2.5 0 0 1-2.2 3.5H8.2A2.5 2.5 0 0 1 6 25z\" fill=\"#4cc45a\"/><circle cx=\"14\" cy=\"23.5\" r=\"1.6\" fill=\"#d7ffdc\"/><circle cx=\"19.5\" cy=\"25.5\" r=\"1.1\" fill=\"#d7ffdc\"/></svg>","miner": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"5\" width=\"20\" height=\"11\" rx=\"3\" fill=\"#55606a\" stroke=\"#1b2229\" stroke-width=\"1.5\"/><rect x=\"9\" y=\"8\" width=\"14\" height=\"5\" rx=\"2\" fill=\"#2a3239\"/><circle cx=\"13\" cy=\"10.5\" r=\"1.4\" fill=\"#f0b030\"/><circle cx=\"19\" cy=\"10.5\" r=\"1.4\" fill=\"#f0b030\"/><path d=\"M16 16v4\" stroke=\"#8a949d\" stroke-width=\"3\"/><path d=\"M11 20h10l-5 8z\" fill=\"#f0a020\" stroke=\"#7a4a08\" stroke-width=\"1.5\"/><path d=\"M13.5 23h5\" stroke=\"#fff3\" stroke-width=\"1.5\"/></svg>", "electricMiner": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"6\" y=\"5\" width=\"20\" height=\"11\" rx=\"3\" fill=\"#2f5d7a\" stroke=\"#0d2233\" stroke-width=\"1.5\"/><rect x=\"9\" y=\"8\" width=\"14\" height=\"5\" rx=\"2\" fill=\"#16293a\"/><circle cx=\"13\" cy=\"10.5\" r=\"1.4\" fill=\"#7fd4ff\"/><circle cx=\"19\" cy=\"10.5\" r=\"1.4\" fill=\"#7fd4ff\"/><path d=\"M16 16v4\" stroke=\"#8a949d\" stroke-width=\"3\"/><path d=\"M11 20h10l-5 8z\" fill=\"#f0a020\" stroke=\"#7a4a08\" stroke-width=\"1.5\"/><path d=\"M27 1l-6 8h4l-2.5 7 8-9.5h-4.5z\" fill=\"#ffd166\" stroke=\"#7a5a08\" stroke-width=\"1\"/></svg>", "belt": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"10\" width=\"26\" height=\"12\" rx=\"4\" fill=\"#343d44\" stroke=\"#14181b\" stroke-width=\"1.5\"/><path d=\"M8 13l4 3-4 3M15 13l4 3-4 3M22 13l4 3-4 3\" stroke=\"#ffb347\" stroke-width=\"2\"/></svg>", "undergroundBelt": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 20h8\" stroke=\"#8a949d\" stroke-width=\"3\"/><path d=\"M5 12h6\" stroke=\"#ffb347\" stroke-width=\"2.5\"/><path d=\"M11 12l4 0\" stroke=\"#ffb347\" stroke-width=\"2.5\"/><path d=\"M14 8l5 4-5 4\" stroke=\"#ffb347\" stroke-width=\"2.5\"/><rect x=\"18\" y=\"16\" width=\"11\" height=\"9\" rx=\"3\" fill=\"#2a3239\" stroke=\"#8a949d\" stroke-width=\"1.5\"/><path d=\"M21 20.5h5\" stroke=\"#ffb347\" stroke-width=\"2\"/><path d=\"M4 26h24\" stroke=\"#6b5a3a\" stroke-width=\"2\" stroke-dasharray=\"3 3\"/></svg>", "splitter": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 16h9\" stroke=\"#ffb347\" stroke-width=\"3\"/><rect x=\"10\" y=\"10\" width=\"6\" height=\"12\" rx=\"2\" fill=\"#6b4a1f\" stroke=\"#ffb347\" stroke-width=\"1.5\"/><path d=\"M16 12h5l4-4M16 20h5l4 4\" stroke=\"#ffd166\" stroke-width=\"3\"/><path d=\"M22 6l4 2-2 4M22 26l4-2-2-4\" stroke=\"#ffd166\" stroke-width=\"2.5\"/></svg>", "inserter": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"22\" width=\"12\" height=\"6\" rx=\"2\" fill=\"#4a5258\" stroke=\"#1b2229\" stroke-width=\"1.5\"/><path d=\"M10 22V14l9-7\" stroke=\"#cfd5da\" stroke-width=\"3.5\"/><circle cx=\"10\" cy=\"14\" r=\"2.5\" fill=\"#ffb347\" stroke=\"#1b2229\" stroke-width=\"1\"/><path d=\"M19 7l5 2M19 7l2 5\" stroke=\"#e8c24a\" stroke-width=\"3\"/></svg>", "electricInserter": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"22\" width=\"12\" height=\"6\" rx=\"2\" fill=\"#264a63\" stroke=\"#0d2233\" stroke-width=\"1.5\"/><path d=\"M10 22V14l9-7\" stroke=\"#a8e6ff\" stroke-width=\"3.5\"/><circle cx=\"10\" cy=\"14\" r=\"2.5\" fill=\"#7fd4ff\" stroke=\"#0d2233\" stroke-width=\"1\"/><path d=\"M19 7l5 2M19 7l2 5\" stroke=\"#7fd4ff\" stroke-width=\"3\"/><path d=\"M26 18l-4 6h3l-2 5 6-7h-3z\" fill=\"#ffd166\" stroke=\"#7a5a08\" stroke-width=\"1\"/></svg>", "pump": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"19\" width=\"24\" height=\"9\" rx=\"3\" fill=\"#3d86b3\" stroke=\"#0e2a3d\" stroke-width=\"1.5\"/><path d=\"M16 3c4 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z\" fill=\"#7fd4ff\" stroke=\"#0e5f8a\" stroke-width=\"1.8\"/><path d=\"M12.5 15a3.5 3.5 0 0 0 3 3.5\" stroke=\"#fff\" stroke-width=\"1.5\" opacity=\".8\"/></svg>", "pipe": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 9h12a4 4 0 0 1 4 4v14\" stroke=\"#1b3a50\" stroke-width=\"10\"/><path d=\"M4 9h12a4 4 0 0 1 4 4v14\" stroke=\"#4aa3d8\" stroke-width=\"6\"/><path d=\"M4 7.5h12\" stroke=\"#bfe8ff\" stroke-width=\"1.2\" opacity=\".7\"/><rect x=\"2\" y=\"5\" width=\"4\" height=\"8\" rx=\"1.5\" fill=\"#79858e\"/><rect x=\"16\" y=\"25\" width=\"8\" height=\"4\" rx=\"1.5\" fill=\"#79858e\"/></svg>", "undergroundPipe": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10h9\" stroke=\"#1d3a50\" stroke-width=\"8\"/><path d=\"M3 10h9\" stroke=\"#9a6be0\" stroke-width=\"4.5\"/><path d=\"M13 10h6\" stroke=\"#9a6be0\" stroke-width=\"2\" stroke-dasharray=\"2 3\"/><path d=\"M20 22h9\" stroke=\"#1d3a50\" stroke-width=\"8\"/><path d=\"M20 22h9\" stroke=\"#9a6be0\" stroke-width=\"4.5\"/><path d=\"M13 22h6\" stroke=\"#9a6be0\" stroke-width=\"2\" stroke-dasharray=\"2 3\"/><path d=\"M3 27h26\" stroke=\"#6b5a3a\" stroke-width=\"2\" stroke-dasharray=\"3 3\"/></svg>", "boiler": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"14\" width=\"26\" height=\"12\" rx=\"6\" fill=\"#7b8590\" stroke=\"#161b20\" stroke-width=\"1.5\"/><rect x=\"3\" y=\"14\" width=\"9\" height=\"12\" rx=\"4.5\" fill=\"#5f2d18\" stroke=\"#1d0d06\" stroke-width=\"1.5\"/><path d=\"M15 17v6M19 17v6M23 17v6\" stroke=\"#0004\" stroke-width=\"1.5\"/><path d=\"M7.5 3c3 3 4 5 4 7.5a4 4 0 0 1-8 0c0-1.6.8-2.4 1.5-3.5.3 1 .8 1.5 1.5 1.5C6.5 6.5 6.8 5 7.5 3z\" fill=\"#ff8a1f\" stroke=\"#a33a00\" stroke-width=\"1.2\"/><path d=\"M7.5 8.5c1.2 1 1.8 1.8 1.8 2.8a1.8 1.8 0 0 1-3.6 0c0-.8.6-1.5 1.8-2.8z\" fill=\"#ffe27a\"/></svg>", "turbine": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"16\" cy=\"16\" r=\"13\" fill=\"#10181e\" stroke=\"#9bbccc\" stroke-width=\"2\"/><g fill=\"#d6e4ec\" stroke=\"#6f8e9e\" stroke-width=\"1\"><path d=\"M16 16C15 9 17 5 21 5c1 4-1 8-5 11z\"/><path d=\"M16 16c7-1 11 1 11 5-4 1-8-1-11-5z\"/><path d=\"M16 16c1 7-1 11-5 11-1-4 1-8 5-11z\"/><path d=\"M16 16C9 17 5 15 5 11c4-1 8 1 11 5z\"/></g><circle cx=\"16\" cy=\"16\" r=\"3\" fill=\"#e7c14b\" stroke=\"#6a5316\" stroke-width=\"1.2\"/></svg>", "furnace": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 28V12a11 11 0 0 1 22 0v16z\" fill=\"#a2927b\" stroke=\"#3b3228\" stroke-width=\"1.8\"/><path d=\"M5 17h22M5 23h22M13 12v5M20 12v5M9 17v6M16 17v6M23 17v6\" stroke=\"#3b3228\" stroke-width=\"1\" opacity=\".5\"/><rect x=\"10\" y=\"17\" width=\"12\" height=\"11\" rx=\"5\" fill=\"#1b110a\" stroke=\"#2c2118\" stroke-width=\"1.5\"/><path d=\"M16 27c-3 0-4-2-3-4 .5 1 1 1.2 1.5 1 0-1.5.5-3 1.5-4 1 1.5 2 2.5 2 4.5 0 1.5-.8 2.5-2 2.5z\" fill=\"#ff8a1f\"/><path d=\"M16 27c-1.2 0-1.8-1-1.2-2 .4.4.8.4 1.2 0 .6.6 1.2 1 1.2 1.2 0 .6-.5.8-1.2.8z\" fill=\"#ffe27a\"/><rect x=\"21\" y=\"2\" width=\"5\" height=\"6\" rx=\"1\" fill=\"#4a3f36\" stroke=\"#241d18\" stroke-width=\"1\"/></svg>", "electricFurnace": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"6\" width=\"24\" height=\"22\" rx=\"5\" fill=\"#7d8a96\" stroke=\"#12181d\" stroke-width=\"1.8\"/><rect x=\"8\" y=\"10\" width=\"16\" height=\"13\" rx=\"3\" fill=\"#120a06\" stroke=\"#a3adb6\" stroke-width=\"1.2\"/><path d=\"M10 14l2-2 2 2 2-2 2 2 2-2M10 19l2-2 2 2 2-2 2 2 2-2\" stroke=\"#ff7a20\" stroke-width=\"1.6\"/><path d=\"M17 3l-4 6h3l-1.5 5 5-7h-3z\" transform=\"translate(0 -1)\" fill=\"#ffd166\" stroke=\"#7a5a08\" stroke-width=\"1\"/><circle cx=\"23\" cy=\"25\" r=\"1.6\" fill=\"#52e07a\"/><circle cx=\"9\" cy=\"25\" r=\"1\" fill=\"#b5c0ca\"/></svg>", "assembler": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"26\" height=\"22\" rx=\"5\" fill=\"#4c6a7e\" stroke=\"#15212b\" stroke-width=\"1.8\"/><circle cx=\"13\" cy=\"15\" r=\"6\" fill=\"#a7c0cf\" stroke=\"#26323b\" stroke-width=\"1.5\" stroke-dasharray=\"3 1.7\"/><circle cx=\"13\" cy=\"15\" r=\"3.8\" fill=\"#a7c0cf\" stroke=\"#26323b\" stroke-width=\"1.2\"/><circle cx=\"13\" cy=\"15\" r=\"1.6\" fill=\"#1c2832\"/><circle cx=\"22\" cy=\"20\" r=\"4\" fill=\"#c6d8e3\" stroke=\"#26323b\" stroke-width=\"1.3\" stroke-dasharray=\"2.4 1.5\"/><circle cx=\"22\" cy=\"20\" r=\"2.2\" fill=\"#c6d8e3\" stroke=\"#26323b\" stroke-width=\"1\"/><circle cx=\"22\" cy=\"20\" r=\"1\" fill=\"#1c2832\"/><circle cx=\"25.5\" cy=\"9\" r=\"1.6\" fill=\"#52e07a\"/></svg>", "storage": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 11l12-6 12 6v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z\" fill=\"#b88442\" stroke=\"#3e2810\" stroke-width=\"1.8\"/><path d=\"M4 11l12 6 12-6\" stroke=\"#3e2810\" stroke-width=\"1.6\"/><path d=\"M16 17v11\" stroke=\"#3e2810\" stroke-width=\"1.6\"/><path d=\"M8 21h5\" stroke=\"#5a3a15\" stroke-width=\"1.6\"/><path d=\"M5.5 12.5l10.5 5v3\" stroke=\"#f0c98a\" stroke-width=\"1\" opacity=\".6\"/></svg>", "lab": "<svg viewBox=\"0 0 32 32\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4h8M13.5 4v8L6 25a2.5 2.5 0 0 0 2.2 3.5h15.6A2.5 2.5 0 0 0 26 25l-7.5-13V4\" fill=\"#17242e\" stroke=\"#bfe9d0\" stroke-width=\"2\"/><path d=\"M8.2 21.5h15.6l2.2 3.5a2.5 2.5 0 0 1-2.2 3.5H8.2A2.5 2.5 0 0 1 6 25z\" fill=\"#7ee787\" stroke=\"none\"/><circle cx=\"14\" cy=\"23.5\" r=\"1.6\" fill=\"#d7ffdc\"/><circle cx=\"19.5\" cy=\"25.5\" r=\"1.1\" fill=\"#d7ffdc\"/><circle cx=\"17\" cy=\"9\" r=\"1.2\" fill=\"#7ee787\"/><circle cx=\"19\" cy=\"6\" r=\"1\" fill=\"#7ee787\" opacity=\".7\"/></svg>"};
function updateLocks(){
  document.querySelectorAll('.sbtn').forEach(b=>{
    const t=b.dataset.tool,locked=!toolUnlocked(t),tip=b.querySelector('.tip');
    b.classList.toggle('locked',locked);
    if(!tip.dataset.n)tip.dataset.n=tip.textContent;
    tip.textContent=tip.dataset.n+(locked?' 🔒 нужно исследование':'');
  });
}
function applyTechs(){
  beltMult=1+0.1*lvl('beltSpeed');
  minerBonus=0.1*lvl('minerProd');
  ASM_MULT=1+0.1*lvl('assemblerSpeed');
  FURN_MULT=1+0.1*lvl('furnaceSpeed');
  POWER_CAP=lvl('powerBoost')>=1?2000:1000;
  inserterMult=1+0.1*lvl('inserterSpeed');
  powerUse=lvl('efficientPower')>=1?0.75:1;
  WIRE_RANGE=lvl('poleRange')>=1?16:12;COVER_R=lvl('poleRange')>=1?3:2;
  powerDirty=true;
  updateLocks();
}
function completeTech(k){
  lv[k]=lvl(k)+1;techProg[k]=0;
  if(!techs[k].inf&&currentTech===k)currentTech=null;
  applyTechs();checkWin();refreshResearch();
}
function addResearch(n){
  if(!currentTech)return;
  techProg[currentTech]=(techProg[currentTech]||0)+n;
  if(techProg[currentTech]>=techCost(currentTech))completeTech(currentTech);
}
const isFurnaceType=b=>b.type==='furnace'||b.type==='efurnace';
const hasRecipeUI=b=>b.type==='furnace'||b.type==='efurnace'||b.type==='assembler';
function recipeOf(b){if(!b.recipe)return null;return b.type==='assembler'?assemblerRecipes[b.recipe]:furnaceRecipes[b.recipe];}
function craftTime(b,r){
  if(b.type==='efurnace')return r.time/EFURNACE_SPEED/FURN_MULT;
  if(b.type==='furnace')return r.time/FURN_MULT;
  if(b.type==='assembler')return r.time/ASM_MULT;
  return r.time;
}
const fmt=n=>String(+n.toFixed(2));
function recipeRate(b,r){const out=Object.values(r.output)[0];return out/(craftTime(b,r)/TPS);}

function resizeCanvas(){
  canvas.width=window.innerWidth;canvas.height=window.innerHeight;
  document.getElementById('sidebar').style.top=(document.getElementById('topbar').offsetHeight+16)+'px';
}
window.addEventListener('resize',resizeCanvas);
document.addEventListener('fullscreenchange',()=>setTimeout(resizeCanvas,100));
function isFs(){return document.fullscreenElement||document.webkitFullscreenElement;}
function enterFullscreen(){
  const el=document.documentElement;
  try{const f=el.requestFullscreen||el.webkitRequestFullscreen;if(f){const p=f.call(el);if(p&&p.catch)p.catch(()=>{});}}catch(e){}
}
function toggleFullscreen(){
  if(!isFs())enterFullscreen();
  else{try{(document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch(e){}}
}
document.getElementById('fsBtn').onclick=toggleFullscreen;
document.getElementById('playFs').onclick=()=>{enterFullscreen();document.getElementById('startScreen').style.display='none';setTimeout(resizeCanvas,150);};
document.getElementById('playWin').onclick=()=>{document.getElementById('startScreen').style.display='none';};
document.getElementById('helpBtn').onclick=()=>{const h=document.getElementById('helpBox');h.style.display=h.style.display==='block'?'none':'block';};
