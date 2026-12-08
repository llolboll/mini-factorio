// 1.4.06 — кнопка «Наука» (исследования) на мобильной панели сверху + правки полноэкранного окна исследований для телефона.
// • На мобильных (window.__isMobile) в верхнюю панель (#mfMobileTop) добавляется кнопка «🔬 Наука»: открывает исследования,
//   показывает прогресс текущего исследования в процентах. Меню и панель зданий при этом закрываются.
// • Пока окно исследований открыто, мобильная верхняя панель скрыта, чтобы не перекрывать кнопки окна.
// • Окно исследований учитывает адресную строку мобильного браузера (dvh) и не прячет кнопку «Закрыть» под кнопкой «Админка».
(function(){
'use strict';
const $=id=>document.getElementById(id);
const css=document.createElement('style');
css.textContent=
 '#researchBox{height:100dvh!important}'+
 '#researchBox #rHead{padding-right:110px}'+
 '#mfMobileTop{flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 16px)}'+
 '@media(max-width:820px){'+
 '#researchBox{grid-template-rows:auto 1fr 38dvh!important}'+
 '#researchBox #rHead{padding-right:90px;gap:6px}'+
 '.rh-btn,#closeResearch{padding:6px 9px;font-size:13px}'+
 '}';
document.head.appendChild(css);

if(!window.__isMobile)return;

let bar=$('mfMobileTop');
if(!bar){
  bar=document.createElement('div');
  bar.id='mfMobileTop';
  bar.style.cssText='position:fixed;top:8px;right:8px;z-index:80;display:flex;gap:8px;align-items:center';
  document.body.appendChild(bar);
}
if($('mfResearchBtn'))return;

const b=document.createElement('button');
b.id='mfResearchBtn';
b.style.cssText='display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:10px;border:2px solid #0e1114;background:linear-gradient(#3a4a58,#22303a);color:#e8f1ff;font-size:15px;font-weight:bold;box-shadow:0 2px 8px #0008;cursor:pointer';
b.innerHTML='🔬<span id="mfResearchTxt">Наука</span>';
b.addEventListener('mousedown',e=>e.stopPropagation());
b.onclick=()=>{
  const m=$('menuPanel');if(m&&m.classList&&m.classList.contains('open'))m.classList.remove('open');
  const bp=$('mfBuildPanel');if(bp)bp.classList.remove('open');
  if(typeof openResearch==='function')openResearch();
  else{const r=$('researchBtn');if(r)r.click();}
};
if(bar.children.length>=3)bar.insertBefore(b,bar.lastElementChild);else bar.appendChild(b);

const txt=$('mfResearchTxt');
function label(){
  let s='Наука';
  try{
    if(currentTech&&techs[currentTech]){
      const need=techCost(currentTech),pr=techProg[currentTech]||0;
      s+=' '+Math.min(100,Math.floor(pr/need*100))+'%';
    }
  }catch(e){}
  if(txt.textContent!==s)txt.textContent=s;
}
setInterval(label,500);label();

const panel=$('researchPanel');
if(panel){
  const sync=()=>{bar.style.visibility=(panel.style.display==='flex')?'hidden':'';};
  new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['style']});
  sync();
}
})();
