// 6.36 — кнопка «🔄 Перезапустить мир» в меню по Esc. С подтверждением: начинает ТОТ ЖЕ мир (то же зерно и те же настройки генерации) заново, как на чистом мире:
// постройки, инвентарь, исследования, загрязнение, улья и дроны сбрасываются, местность возвращается к исходной. Название мира и его место в списке миров остаются.
// В сетевой комнате не работает (сначала выйди из неё).
(function(){
'use strict';
try{
const $=id=>document.getElementById(id);
const menu=$('menuPanel');
if(!menu||typeof startGame!=='function'||typeof initWorld!=='function'||typeof WORLD==='undefined'){
  console.warn('6.36: нет меню или startGame — перезапуск мира выключен');return;
}
const toast=m=>{try{window.__mf.toast(m);}catch(e){try{alert(m);}catch(_){}}};
function worldName(){
  try{const W=window.__mfWorlds;if(W&&W.index){const e=W.index.list.find(x=>x.id===W.index.active);if(e&&e.name)return e.name;}}catch(e){}
  return 'текущий мир';
}
async function restart(){
  try{const N=window.__mfNet;if(N&&N.role&&N.role()){toast('Сначала выйди из сетевой комнаты, потом перезапускай мир');return;}}catch(e){}
  const seed=WORLD.seed;
  let gen=null;
  try{gen=window.__mfWorldGen&&window.__mfWorldGen.current;}catch(e){}
  const v2=!!(gen&&gen.v===2);
  const ok=confirm('Перезапустить мир «'+worldName()+'»?\n\nБудет удалено ВСЁ: постройки, инвентарь, исследования, загрязнение, улья и дроны. Мир начнётся заново на том же зерне ('+seed+') и с теми же настройками генерации, как на чистом мире.\n\nОтменить это нельзя. Если нужна копия — сначала сделай экспорт в меню.');
  if(!ok)return;
  try{menu.classList.remove('open');}catch(e){}
  try{
    if(v2)window.__mfGenNext={seed:seed,settings:gen};
    startGame();
    window.__mfGenNext=null;
    if(!v2){
      // старый мир: прежний генератор на прежнем зерне
      initWorld(seed,[]);
      try{ensureView();}catch(e){}
    }
    try{tick=0;}catch(e){}
    try{if(window.__mfPollution&&window.__mfPollution.chunks)window.__mfPollution.chunks().clear();}catch(e){}
    try{window.__mf.render(true);}catch(e){}
    try{updateHUD();}catch(e){}
    try{saveLocal();}catch(e){}
    try{if(window.__mfIDB&&window.__mfIDB.flush)await window.__mfIDB.flush();}catch(e){}
    toast('Мир «'+worldName()+'» перезапущен, зерно '+seed);
  }catch(e){
    window.__mfGenNext=null;
    console.warn('6.36 перезапуск',e);
    alert('Не удалось перезапустить мир: '+(e&&e.message?e.message:e));
  }
}
const btn=document.createElement('button');
btn.className='tbtn';btn.id='mfRestartWorld';btn.textContent='🔄 Перезапустить мир';
btn.title='Начать этот же мир заново (то же зерно и настройки), с подтверждением';
btn.onclick=restart;
['mousedown','touchstart','pointerdown'].forEach(ev=>btn.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
const sg=$('saveGame');
if(sg&&sg.parentNode===menu)menu.insertBefore(btn,sg);else menu.appendChild(btn);
window.__mfRestartWorld=restart;
}catch(e){console.warn('6.36: перезапуск мира не запустился',e);}
})();
