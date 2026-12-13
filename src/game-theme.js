// 6.26 — тема главного меню действует и в игре: панели, кнопки, меню по Esc, подсказки, рецепты и древо исследований красятся в выбранный стиль.
// Стиль выбирается на стартовом экране (панель 🎨); сюда он попадает через атрибут data-mfs у #startScreen и ключ mf-menu-style.
// «Классика» (1) оставляет игру как есть. Стили 2 и 5 отличаются от классики только раскладкой меню, в игре выглядят как классика.
(function(){
'use strict';
const root=document.documentElement;
const V=(o)=>Object.keys(o).map(k=>'--'+k+':'+o[k]).join(';');
const PAL={
  3:{bg:'rgba(14,22,34,.9)',bd:'1px solid #4a5f78',r:'12px',tx:'#d6e4f2',ac:'#9ab8ff',ac2:'#b8c8ff',btn:'rgba(20,32,48,.92)',bbd:'1px solid #4a5f78',on:'linear-gradient(180deg,#4466cc,#2a3f8a)',tile:'rgba(40,56,84,.7)',sh:'0 2px 10px rgba(0,0,0,.4)',glow:'0 0 10px rgba(100,130,255,.5)',bf:'blur(3px)',ontx:'#fff'},
  4:{bg:'rgba(12,24,20,.9)',bd:'1px solid #3a6a55',r:'16px',tx:'#d4f0e2',ac:'#7ee7b0',ac2:'#9ff0c8',btn:'rgba(18,40,32,.92)',bbd:'2px solid #3a6a55',on:'linear-gradient(180deg,#2aa378,#176a4e)',tile:'rgba(30,70,52,.7)',sh:'0 2px 10px rgba(0,0,0,.4)',glow:'0 0 10px rgba(80,220,160,.45)',bf:'blur(3px)',ontx:'#fff'},
  6:{bg:'rgba(255,255,255,.1)',bd:'1px solid rgba(255,255,255,.3)',r:'18px',tx:'#fff',ac:'#cfe9ff',ac2:'#e2f2ff',btn:'rgba(255,255,255,.12)',bbd:'1px solid rgba(255,255,255,.3)',on:'rgba(120,190,255,.5)',tile:'rgba(255,255,255,.12)',sh:'0 8px 30px rgba(0,0,0,.35)',glow:'0 0 10px rgba(160,210,255,.5)',bf:'blur(12px)',ontx:'#fff'},
  7:{bg:'rgba(5,6,20,.9)',bd:'1px solid #ff2fd0',r:'6px',tx:'#aef6ff',ac:'#00e5ff',ac2:'#ff7ae6',btn:'rgba(5,6,20,.92)',bbd:'1px solid #00e5ff',on:'linear-gradient(90deg,#ff2fd0,#7a2fff)',tile:'rgba(20,10,50,.8)',sh:'0 0 14px rgba(255,47,208,.5),inset 0 0 10px rgba(0,229,255,.15)',glow:'0 0 14px #ff2fd0',bf:'blur(3px)',ontx:'#fff'},
  8:{bg:'rgba(0,10,0,.92)',bd:'1px solid #1fdd3a',r:'0px',tx:'#40ff60',ac:'#40ff60',ac2:'#9dffb0',btn:'rgba(0,12,0,.94)',bbd:'1px solid #1fdd3a',on:'#0b3a12',tile:'rgba(4,34,4,.8)',sh:'0 0 0 0 transparent',glow:'0 0 8px rgba(64,255,96,.5)',bf:'blur(3px)',ontx:'#9dffb0'},
  9:{bg:'rgba(13,59,102,.88)',bd:'2px dashed #d6ecff',r:'2px',tx:'#eaf5ff',ac:'#ffffff',ac2:'#d6ecff',btn:'rgba(13,59,102,.9)',bbd:'1px dashed #d6ecff',on:'#2a7bc4',tile:'rgba(23,82,138,.7)',sh:'0 0 0 0 transparent',glow:'0 0 8px rgba(214,236,255,.5)',bf:'blur(3px)',ontx:'#fff'},
  10:{bg:'linear-gradient(180deg,#34302b,#24211d)',bd:'2px solid #d98324',r:'4px',tx:'#f0e2cf',ac:'#ffae3a',ac2:'#ffc873',btn:'linear-gradient(180deg,#3b3631,#26231f)',bbd:'2px solid #6d5a44',on:'linear-gradient(180deg,#e6902a,#a85f10)',tile:'rgba(70,60,50,.75)',sh:'inset 0 0 0 2px #111,0 3px 10px rgba(0,0,0,.5)',glow:'0 0 10px rgba(255,174,58,.5)',bf:'blur(3px)',ontx:'#1b1208'}
};
PAL[2]=PAL[1]=null;PAL[5]=null;
let css='#topbar{padding-right:130px!important}#minimap{max-width:100%!important;height:auto!important}#minimap>canvas:first-of-type{position:static!important;display:block!important;width:100%!important;height:auto!important;max-width:none!important;max-height:none!important;aspect-ratio:160/90!important}';
Object.keys(PAL).forEach(n=>{if(PAL[n])css+='html[data-mfgt="'+n+'"]{'+V(PAL[n])+'}';});
const H='html[data-mfgt] ';
css+=
H+'.panel,'+H+'#recipeBox,'+H+'#researchBox{background:var(--bg)!important;border:var(--bd)!important;border-radius:var(--r)!important;color:var(--tx);box-shadow:var(--sh)!important;-webkit-backdrop-filter:var(--bf);backdrop-filter:var(--bf)}'+
H+'#menuPanel,'+H+'#helpBox{background:var(--bg)!important;border:var(--bd)!important;border-radius:var(--r)!important;color:var(--tx);box-shadow:0 0 0 100vmax rgba(3,10,16,.7),var(--sh)!important}'+
H+'.tbtn,'+H+'#controls button,'+H+'#researchBtn,'+H+'#closeRecipe,'+H+'#closeResearch{background:var(--btn)!important;border:var(--bbd)!important;color:var(--tx)!important;border-radius:calc(var(--r)*0.7)!important}'+
H+'.tbtn:hover,'+H+'#controls button:hover,'+H+'#researchBtn:hover{border-color:var(--ac)!important;filter:brightness(1.2)}'+
H+'#researchBtn{color:var(--ac2)!important;font-weight:bold}'+
H+'.sbtn{background:var(--btn)!important;border:var(--bbd)!important;border-radius:calc(var(--r)*0.7)!important}'+
H+'.sbtn:hover{border-color:var(--ac)!important}'+
H+'.sbtn.active{background:var(--on)!important;border-color:var(--ac)!important;box-shadow:var(--glow)!important}'+
H+'.res{background:var(--tile)!important;color:var(--tx)}'+H+'.res b{color:var(--ac)}'+
H+'#goal{color:var(--ac2)!important}#rotInfo{color:var(--ac2)!important}'+
H+'#infoPanel h4,'+H+'#recipeBox h3,'+H+'#menuPanel h3,'+H+'#rHead h3,'+H+'#rTip h4,'+H+'#helpBox b{color:var(--ac)!important}'+
H+'#infoPanel .row span:first-child{color:var(--tx);opacity:.7}'+
H+'.recipe{background:var(--tile)!important;border:var(--bbd)!important;color:var(--tx)!important;border-radius:calc(var(--r)*0.7)!important}'+
H+'.recipe:hover{border-color:var(--ac)!important}'+H+'.recipe.selected{background:var(--on)!important;color:var(--ontx)!important}'+
H+'#recipePanel,'+H+'#researchPanel{background:rgba(3,10,16,.8)}'+
H+'#rScroll{background:var(--tile)!important;border:var(--bbd)!important}'+
H+'#rTip{background:var(--bg)!important;border:var(--bd)!important;color:var(--tx)!important}'+
H+'#fps{color:var(--ac)!important}'+
H+'#invPanel,'+H+'#chestPanel,'+H+'#hbCatalog{background:var(--bg)!important;border:var(--bd)!important;border-radius:var(--r)!important;color:var(--tx)!important;box-shadow:0 0 0 100vmax rgba(3,10,16,.6),var(--sh)!important;-webkit-backdrop-filter:var(--bf);backdrop-filter:var(--bf)}'+
H+'.ihead{background:var(--btn)!important;border-bottom:var(--bd)!important;color:var(--ac)!important}'+
H+'.icol{background:var(--tile)!important;border:var(--bbd)!important;border-radius:calc(var(--r)*0.6)!important;box-shadow:none!important}'+
H+'.icol h4{color:var(--ac)!important}'+H+'.icol h4 small{color:var(--tx)!important;opacity:.7}'+
H+'.islot{background:var(--btn)!important;border:var(--bbd)!important;border-radius:calc(var(--r)*0.4)!important}'+
H+'.islot.full{background:var(--tile)!important}'+H+'.islot.full:hover{border-color:var(--ac)!important;filter:brightness(1.35)}'+
H+'.islot.sel{outline-color:var(--ac)!important}'+
H+'#invTabs button{background:var(--btn)!important;border:var(--bbd)!important;color:var(--tx)!important}'+
H+'#invTabs button.act{background:var(--on)!important;color:var(--ontx)!important;border-color:var(--ac)!important}'+
H+'.cat{background:var(--btn)!important;border:var(--bbd)!important;color:var(--tx)!important}'+H+'.cat small{color:var(--tx)!important;opacity:.8}'+
H+'.cat.act{background:var(--on)!important;outline-color:var(--ac)!important;color:var(--ontx)!important}'+
H+'.rtile:not(.ok){background:var(--tile)!important;border-color:var(--ac)!important}'+H+'.rtile.ok{background:var(--tile)!important}'+
H+'.rdet{background:var(--tile)!important;border:var(--bbd)!important;color:var(--tx)!important}'+H+'.rdet b{color:var(--ac)!important}'+
H+'#invTab p,'+H+'#invTab small{color:var(--tx)!important}'+
H+'.cbtn2{background:var(--btn)!important;border:var(--bbd)!important;color:var(--tx)!important}'+
H+'#itTip,'+H+'#heldLabel,'+H+'#invToast{background:var(--bg)!important;border:var(--bd)!important;color:var(--tx)!important}'+
H+'#itTip .th b{color:var(--ac)!important}'+
H+'#hbCatalog h3{color:var(--ac)!important}'+
H+'#hbCatalog .cbtn{background:var(--btn)!important;border:var(--bbd)!important;color:var(--tx)!important}'+H+'#hbCatalog .cbtn:hover{border-color:var(--ac)!important}'+
H+'#hotbar .hb-num{color:var(--ac2)!important}'+H+'#hotbar .hb-tool{background:var(--btn)!important;border:var(--bbd)!important}'+
'html[data-mfgt="6"] #itTip,html[data-mfgt="6"] #heldLabel,html[data-mfgt="6"] #invToast{background:rgba(20,30,50,.94)!important}'+
'html[data-mfgt="6"] #invPanel,html[data-mfgt="6"] #chestPanel,html[data-mfgt="6"] #hbCatalog{background:rgba(30,45,70,.78)!important}'+
'html[data-mfgt="8"] body,html[data-mfgt="8"] button,html[data-mfgt="8"] input,html[data-mfgt="8"] .panel,html[data-mfgt="8"] #menuPanel,html[data-mfgt="8"] #recipeBox,html[data-mfgt="8"] #researchBox{font-family:Consolas,"Courier New",monospace!important}'+
'html[data-mfgt="7"] .tbtn,html[data-mfgt="7"] #controls button{text-transform:uppercase;letter-spacing:.5px}'+
'html[data-mfgt="7"] #menuPanel h3{text-shadow:0 0 10px #00e5ff}'+
'html[data-mfgt="10"] #topbar{border-top:5px solid #d98324!important}';
const st=document.createElement('style');st.id='mfGameThemeCss';st.textContent=css;document.head.appendChild(st);

function setTheme(n){
  n=parseInt(n,10)||1;
  if(PAL[n])root.setAttribute('data-mfgt',String(n));else root.removeAttribute('data-mfgt');
}
let saved='1';
try{saved=window.localStorage.getItem('mf-menu-style')||'1';}catch(e){}
setTheme(saved);
const start=document.getElementById('startScreen');
if(start){
  setTheme(start.getAttribute('data-mfs')||saved);
  new MutationObserver(()=>setTheme(start.getAttribute('data-mfs')||'1')).observe(start,{attributes:true,attributeFilter:['data-mfs']});
}

// вход в игру: если масштаб ≤ 0.6 («карта» без текстур), вернуть 1.0 и оставить центр кадра тем же
function ensureZoom(){
  try{
    if(typeof zoom==='number'&&zoom<=0.6&&typeof camX==='number'&&typeof canvas!=='undefined'){
      const cx=camX+canvas.width/zoom/2,cy=camY+canvas.height/zoom/2;
      zoom=1;camX=cx-canvas.width/2;camY=cy-canvas.height/2;
    }
  }catch(e){}
}
if(start){
  new MutationObserver(()=>{if(getComputedStyle(start).display==='none')setTimeout(ensureZoom,60);}).observe(start,{attributes:true,attributeFilter:['style']});
}
window.__mfGameTheme={set:setTheme,ensureZoom};
})();
