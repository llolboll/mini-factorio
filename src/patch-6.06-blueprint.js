// 6.06 — шаблоны застройки: «нефтянка + синяя наука» и «турельная линия».
// Кнопки в меню ставят готовый блок зданий рядом с курсором (или в центре экрана) на свободные клетки.
// Шаблон нефтянки: труба входа, нефтезавод, лента отвода серы/пластика, сборщик синей науки, сундук под схемы,
//   обвязка манипуляторами. Остаётся подключить нефть слева и закинуть схемы в сундук.
(function(){
'use strict';
if(typeof addBuilding!=='function'||typeof buildingAt!=='function'||typeof canPlace!=='function'){
  console.warn('6.06: нет addBuilding/canPlace — шаблоны выключены');return;
}

function free(x,y,w,h){
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    const cx=x+dx,cy=y+dy;
    if(cx<0||cy<0||cx>=W||cy>=H)return false;
    if(buildingAt(cx,cy))return false;
    const g=grid[cy][cx].type;
    if(g==='water'||g==='tree')return false;
  }
  return true;
}
function anchor(){
  if(typeof mouseX==='number'&&mouseX>=0&&mouseY>=0&&mouseX<W&&mouseY<H)return{x:mouseX,y:mouseY};
  return {x:Math.floor((camX+canvas.width/zoom/2)/S),y:Math.floor((camY+canvas.height/zoom/2)/S)};
}
function put(b){
  if(!free(b.x,b.y,b.w||1,b.h||1))return false;
  addBuilding(b);return true;
}

function oilBlueprint(){
  const a=anchor();
  const x0=a.x-2,y0=a.y-2;
  let n=0;
  const pipe=(x,y)=>{if(put({type:'pipe',x,y,fluid:null,amount:0}))n++;};
  const belt=(x,y,dir)=>{if(put({type:'belt',x,y,dir}))n++;};
  const ins=(x,y,dir,electric)=>{if(put({type:'inserter',x,y,dir,timer:0,held:null,electric:!!electric}))n++;};
  const pole=(x,y)=>{if(put({type:'pole',x,y,w:1,h:1}))n++;};
  const chest=(x,y)=>{if(put({type:'storage',x,y,stored:{}}))n++;};
  const asm=(x,y,recipe)=>{if(put({type:'assembler',x,y,w:3,h:3,recipe:recipe||null,inputs:{},buffer:null,bufCount:0,timer:0}))n++;};

  pipe(x0,y0+1);
  pipe(x0,y0+2);
  if(put({type:'refinery',x:x0+1,y:y0,w:3,h:3,timer:0,buffer:null,bufCount:0,alt:0,run:-999}))n++;
  ins(x0+5,y0+1,0);
  for(let i=0;i<7;i++)belt(x0+6,y0+1+i,1);
  ins(x0+7,y0+5,0);
  asm(x0+8,y0+4,'blueScience');
  chest(x0+8,y0+8);
  ins(x0+9,y0+7,3);
  chest(x0+12,y0+5);
  ins(x0+11,y0+5,0);
  pole(x0+3,y0+4);
  pole(x0+9,y0+2);
  return n;
}

function turretBlueprint(){
  const a=anchor();
  let n=0;
  const t=(x,y)=>{if(put({type:'turret',x,y,w:1,h:1,mags:5,rounds:0,cool:0,aim:0}))n++;};
  const belt=(x,y,dir)=>{if(put({type:'belt',x,y,dir}))n++;};
  const ins=(x,y,dir)=>{if(put({type:'inserter',x,y,dir,timer:0,held:null,electric:true}))n++;};
  const chest=(x,y)=>{if(put({type:'storage',x,y,stored:{magazine:50}}))n++;};
  const pole=(x,y)=>{if(put({type:'pole',x,y,w:1,h:1}))n++;};
  for(let i=0;i<5;i++)t(a.x+i*2,a.y);
  for(let i=0;i<4;i++)belt(a.x+i,a.y+2,0);
  for(let i=0;i<5;i++)ins(a.x+i*2,a.y+1,3);
  chest(a.x,a.y+3);
  pole(a.x+4,a.y+1);
  return n;
}

(function(){
  const menu=document.getElementById('menuPanel');
  if(!menu)return;
  const mk=(id,label,fn)=>{
    let b=document.getElementById(id);
    if(!b){b=document.createElement('button');b.id=id;b.className='tbtn';b.textContent=label;menu.appendChild(b);}
    b.onclick=fn;
    ['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
    return b;
  };
  mk('mfBpOil','🏭 Шаблон: нефть + синяя наука',()=>{
    if(!confirm('Поставить блок «нефтянка + синяя наука» рядом с курсором или центром экрана?\nНужно свободное место примерно 13×9 клеток.'))return;
    const n=oilBlueprint();
    try{window.__mf&&window.__mf.toast&&window.__mf.toast(n?('Поставлено зданий: '+n+'. Подключи нефть к трубе слева и положи схемы в сундук.'):'Нет места — освободи площадку и попробуй снова');}catch(e){}
  });
  mk('mfBpTurret','🛡 Шаблон: турельная линия',()=>{
    if(!confirm('Поставить линию из 5 турелей с подачей обойм?'))return;
    const n=turretBlueprint();
    try{window.__mf&&window.__mf.toast&&window.__mf.toast(n?('Поставлено зданий: '+n):'Нет места для линии');}catch(e){}
  });
})();
window.__mfBlueprint={oilBlueprint,turretBlueprint};
})();
