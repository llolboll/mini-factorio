// 5.11 (верстак) — отсыпка крафтится на верстаке, а не в ручном крафте.
// • Из инвентаря рецепт «Отсыпка» убирается: в списке крафта его больше нет.
// • Клик по зданию «Верстак» открывает окно «Верстак» с рецептом: 10 камня → 1 отсыпка (Shift — сразу 5, если хватает камня).
// • В окне видно, сколько камня есть и сколько не хватает; кнопка неактивна, если камня меньше 10.
// • Крафт локальный: камень списывается из твоего инвентаря, отсыпка кладётся туда же. В сетевой игре у каждого свой инвентарь (5.04).
(function(){
'use strict';
const mf=window.__mf;
const $=id=>document.getElementById(id);
if(!mf||!mf.inv||!mf.spend||!mf.add||!mf.RB||typeof buildingAt!=='function'||typeof screenToCell!=='function'||typeof canvas==='undefined'){
  console.warn('5.11: нет нужного API — верстак для отсыпки выключен');return;
}
const ID='landfill',COST=10;
const toast=m=>{try{if(mf.toast)mf.toast(m);}catch(e){}};

// ——— убрать рецепт из ручного крафта ———
try{
  for(let i=mf.R.length-1;i>=0;i--){if(mf.R[i]&&mf.R[i].id===ID)mf.R.splice(i,1);}
  delete mf.RB[ID];
}catch(e){}

// ——— окно верстака ———
const css=document.createElement('style');
css.textContent='#wbCraft{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;flex-direction:column;width:min(420px,94vw);background:linear-gradient(#34312c,#26241f);border:2px solid #0e0d0b;border-radius:10px;box-shadow:0 0 0 100vmax rgba(3,10,16,.6),0 8px 34px #000b;z-index:64;color:#efe6d0}'+
'#wbCraft.open{display:flex}'+
'#wbCraft .wh{display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:linear-gradient(#4a453c,#37332b);border-bottom:2px solid #0e0d0b;font-weight:bold;font-size:17px;color:#ffe6c0}'+
'#wbCraft .wh button{background:#b33;border:none;color:#fff;border-radius:5px;padding:4px 11px;cursor:pointer;font-size:15px}'+
'#wbCraft .wbody{padding:12px;display:flex;flex-direction:column;gap:10px}'+
'#wbCraft .wrow{display:flex;align-items:center;gap:10px;background:#1e1d1a;border:2px solid #0e0d0b;border-radius:7px;padding:10px}'+
'#wbCraft .wcol{flex:1;min-width:0}'+
'#wbCraft .wname{font-weight:bold;color:#ffe6c0;font-size:15px}'+
'#wbCraft .wneed{font-size:12.5px;margin-top:3px}'+
'#wbCraft .wneed .ok{color:#7ee787}#wbCraft .wneed .bad{color:#ff6b6b}'+
'#wbCraft .wbtn{background:#2f7a37;border:2px solid #0e0d0b;color:#fff;border-radius:7px;padding:9px 14px;font-size:14px;cursor:pointer}'+
'#wbCraft .wbtn:hover{background:#3a9444}'+
'#wbCraft .wbtn:disabled{opacity:.4;cursor:not-allowed}'+
'#wbCraft .whint{font-size:11.5px;color:#a99f86;line-height:1.4}';
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='wbCraft';
panel.innerHTML='<div class="wh"><span>🛠 Верстак</span><button id="wbClose">✕</button></div>'+
'<div class="wbody"><div class="wrow"><div class="wcol"><div class="wname">Отсыпка</div><div class="wneed" id="wbNeed"></div></div>'+
'<button class="wbtn" id="wbMake">Скрафтить</button></div>'+
'<div class="whint">Отсыпка ставится только на воду и превращает клетку в землю. Shift+клик — сразу 5 штук.</div></div>';
document.body.appendChild(panel);
const needEl=panel.querySelector('#wbNeed'),makeBtn=panel.querySelector('#wbMake');
panel.querySelector('#wbClose').onclick=()=>panel.classList.remove('open');
['mousedown','touchstart','pointerdown','wheel'].forEach(ev=>panel.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));

function upt(){
  const have=mf.inv().stone||0,ok=have>=COST;
  needEl.innerHTML='Нужно камня: <span class="'+(ok?'ok':'bad')+'">'+Math.min(have,COST)+' / '+COST+'</span>'+(ok?'':' · не хватает '+(COST-have));
  makeBtn.disabled=!ok;
}
function craft(n){
  let made=0;
  for(let i=0;i<n;i++){
    if((mf.inv().stone||0)<COST)break;
    mf.spend('stone',COST);
    if(mf.add(ID,1)<1){mf.add('stone',COST);break;}
    made++;
  }
  if(made)toast('Скрафчено отсыпок: '+made);
  else toast('Нужно '+COST+' камня');
  upt();
}
makeBtn.onclick=e=>craft(e.shiftKey?5:1);
function open(){upt();panel.classList.add('open');}

// ——— клик по верстаку открывает окно ———
window.addEventListener('mousedown',e=>{
  if(e.button!==0||e.target!==canvas)return;
  const c=screenToCell(e.clientX,e.clientY);
  if(c.x<0||c.y<0||c.x>=W||c.y>=H)return;
  const b=buildingAt(c.x,c.y);
  if(!b||b.type!=='workbench')return;
  e.stopImmediatePropagation();e.preventDefault();
  open();
},true);
window.addEventListener('touchstart',e=>{
  if(e.touches.length!==1)return;
  const t=e.touches[0];
  const c=screenToCell(t.clientX,t.clientY);
  if(c.x<0||c.y<0||c.x>=W||c.y>=H)return;
  const b=buildingAt(c.x,c.y);
  if(!b||b.type!=='workbench')return;
  e.stopImmediatePropagation();e.preventDefault();
  open();
},{capture:true,passive:false});
})();
