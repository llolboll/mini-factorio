// 6.17 — нормальное главное меню: слева кнопки разделов, справа содержимое. Разделы:
//  ▶ Главная (текущий мир, «Играть», недавние миры) · 🌍 Новый мир (настройка генерации с предпросмотром) · 📂 Миры (список, копии, файлы) · ☁ Облако (всё остальное со стартового экрана).
// Меню не создаёт свои данные: оно переносит уже существующие блоки стартового экрана по вкладкам, поэтому все их кнопки работают как раньше.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const start=$('startScreen');
if(!start||$('mfMenu'))return;
const el=(t,css,txt)=>{const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};

const h1=start.querySelector('h1'),desc=start.querySelector('p');
const worldBox=$('worldBox'),gen=$('mfGenInline'),playFs=$('playFs'),playWin=$('playWin');
const known=new Set([h1,desc,worldBox,gen,playFs,playWin].filter(Boolean));
const others=Array.from(start.children).filter(c=>{
  if(known.has(c)||c.tagName==='STYLE'||c.tagName==='SCRIPT')return false;
  const pos=getComputedStyle(c).position;
  return pos!=='fixed'&&pos!=='absolute';
});

const css=document.createElement('style');
css.id='mfMenuCss';
css.textContent=
'#startScreen{overflow-y:auto!important;justify-content:flex-start!important;align-items:center!important;padding:18px 10px 30px!important;gap:10px!important}'+
'#startScreen>h1{margin:6px 0 0!important;font-size:34px!important}'+
'#mfMenu{display:flex;gap:14px;width:min(1040px,96vw);flex:none;text-align:left;align-items:flex-start}'+
'#mfNav{display:flex;flex-direction:column;gap:8px;width:210px;flex:none;position:sticky;top:0}'+
'#mfNav button{border:1px solid #33566e;border-radius:12px;padding:13px 14px;font-size:15px;background:rgba(18,32,45,.88);color:#cfe3f2;cursor:pointer;text-align:left;transition:.12s}'+
'#mfNav button:hover{background:#22394d;border-color:#5aa7d6}'+
'#mfNav button.on{background:linear-gradient(180deg,#1b8bc4,#0b5a85);border-color:#7fd4ff;color:#fff;box-shadow:0 0 14px rgba(30,144,255,.4)}'+
'#mfNav button.play{background:linear-gradient(180deg,#38a640,#237a2a);border-color:#8fe69a;color:#fff;font-weight:bold;font-size:17px}'+
'#mfNav button.play:hover{filter:brightness(1.12)}'+
'#mfNav .sub{font-size:11px;color:#9fb8c9;margin:2px 4px 0;line-height:1.4}'+
'#mfViews{flex:1;min-width:0}'+
'.mfv{display:none}.mfv.on{display:block}'+
'.mfcard{background:rgba(10,20,30,.82);border:1px solid #33566e;border-radius:14px;padding:14px;margin-bottom:12px}'+
'.mfcard h3{margin:0 0 8px;color:#7fd4ff;font-size:16px}'+
'.mfhero{display:flex;gap:14px;align-items:center;flex-wrap:wrap}'+
'.mfhero .nm{font-size:22px;font-weight:bold;color:#fff}'+
'.mfhero .mt{font-size:12.5px;color:#9fb8c9;margin-top:3px}'+
'.mfbig{border:none;border-radius:12px;padding:14px 26px;font-size:18px;font-weight:bold;color:#fff;cursor:pointer;background:linear-gradient(180deg,#38a640,#237a2a);box-shadow:0 0 16px rgba(60,200,80,.35)}'+
'.mfbig:hover{filter:brightness(1.12)}'+
'.mfsec{border:none;border-radius:10px;padding:9px 14px;font-size:13px;color:#e8f1ff;cursor:pointer;background:rgba(255,255,255,.12)}'+
'.mfsec:hover{background:rgba(255,255,255,.22)}'+
'.mfgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}'+
'.mftile{border:1px solid #33566e;border-radius:12px;padding:14px 10px;background:#162634;color:#e8f1ff;cursor:pointer;text-align:center;font-size:14px}'+
'.mftile:hover{background:#21394d;border-color:#7fd4ff}'+
'.mftile b{display:block;font-size:26px;margin-bottom:4px}'+
'.mfrec{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:#1b2c3a;border:1px solid #33566e;cursor:pointer;margin-bottom:6px}'+
'.mfrec:hover{background:#25384a;border-color:#7fd4ff}'+
'.mfrec .a{flex:1;min-width:0}.mfrec .a div:first-child{font-weight:bold;color:#e8f1ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.mfrec .a div:last-child{font-size:11.5px;color:#9fb8c9;margin-top:2px}'+
'.mfrec .go{color:#7ee787;font-weight:bold;font-size:13px}'+
'#mfViews #worldBox{width:100%!important;box-sizing:border-box}'+
'#mfViews #wbList{max-height:56vh!important}'+
'#mfViews #mfGenInline{width:100%!important;max-width:none!important}'+
'#mfViews .mfcloud>*{max-width:100%!important;box-sizing:border-box}'+
'#mfGenInline canvas{position:static!important;left:auto!important;top:auto!important;width:100%!important;max-width:400px!important;height:auto!important;aspect-ratio:1/1;display:block!important;touch-action:auto!important}'+
'@media(max-width:760px){#mfMenu{flex-direction:column}#mfNav{width:100%;flex-direction:row;flex-wrap:wrap;position:static}#mfNav button{flex:1 1 45%;font-size:14px;padding:10px}#mfNav .sub{display:none}}';
document.head.appendChild(css);

if(desc)desc.style.display='none';
if(playFs)playFs.style.display='none';
if(playWin)playWin.style.display='none';

const root=el('div');root.id='mfMenu';
const nav=el('div');nav.id='mfNav';
const views=el('div');views.id='mfViews';
root.append(nav,views);
if(h1&&h1.nextSibling)start.insertBefore(root,h1.nextSibling);else start.appendChild(root);

const V={};
function mkView(id){const d=el('div');d.className='mfv';d.dataset.v=id;views.appendChild(d);V[id]=d;return d;}
const vHome=mkView('home'),vNew=mkView('new'),vWorlds=mkView('worlds');
if(gen)vNew.appendChild(gen);
else vNew.appendChild(el('div','color:#ff9a8a','Панель генерации недоступна (worldgen.js не загрузился).'));
if(worldBox)vWorlds.appendChild(worldBox);
let vCloud=null;
if(others.length){
  vCloud=mkView('cloud');
  const w=el('div');w.className='mfcloud';
  others.forEach(o=>w.appendChild(o));
  vCloud.appendChild(w);
}

// ——— навигация ———
const btns={};
function navBtn(id,txt,cls){const b=el('button',null,txt);if(cls)b.className=cls;b.onclick=()=>{if(id==='play')play();else showView(id);};nav.appendChild(b);btns[id]=b;return b;}
function play(){if(playFs)playFs.click();else if(playWin)playWin.click();}
navBtn('play','▶ Играть','play');
navBtn('home','🏠 Главная');
navBtn('new','🌍 Новый мир');
navBtn('worlds','📂 Миры');
if(vCloud)navBtn('cloud','☁ Облако и вход');
const sub=el('div',null,'Выбери мир или создай новый с настройкой генерации. «Играть» запускает выбранный мир.');sub.className='sub';nav.appendChild(sub);
if(playWin){const b=el('button',null,'🪟 Играть в окне');b.onclick=()=>playWin.click();b.style.fontSize='13px';nav.appendChild(b);}

function showView(id){
  if(!V[id])id='home';
  Object.keys(V).forEach(k=>V[k].classList.toggle('on',k===id));
  Object.keys(btns).forEach(k=>{if(k!=='play')btns[k].classList.toggle('on',k===id);});
  if(id==='home')renderHome();
  try{start.scrollTo({top:0,behavior:'smooth'});}catch(e){}
}

// ——— главная ———
function fmtMeta(e){
  const tps=typeof TPS==='number'?TPS:30,t=Math.floor((e.tick||0)/tps),h=Math.floor(t/3600),m=Math.floor(t%3600/60);
  const d=new Date(e.savedAt||Date.now()).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  return 'Зданий: '+(e.b||0)+' · в игре: '+h+' ч '+m+' мин · сохранён '+d;
}
function renderHome(){
  vHome.textContent='';
  const W=window.__mfWorlds,idx=W&&W.index,list=idx?idx.list:[],act=idx?list.find(e=>e.id===idx.active):null;
  const hero=el('div');hero.className='mfcard';
  const hh=el('div');hh.className='mfhero';
  const info=el('div','flex:1;min-width:200px');
  info.appendChild(el('div','font-size:12px;color:#7ee787','Текущий мир'));
  const n=el('div');n.className='nm';n.textContent=act?act.name:'Мир не выбран';info.appendChild(n);
  const m=el('div');m.className='mt';m.textContent=act?fmtMeta(act):'Создай новый мир или загрузи файл';info.appendChild(m);
  const pb=el('button');pb.className='mfbig';pb.textContent='▶ Играть';pb.onclick=play;
  hh.append(info,pb);hero.appendChild(hh);vHome.appendChild(hero);

  const tiles=el('div');tiles.className='mfgrid';
  const tile=(ico,t,fn)=>{const b=el('button');b.className='mftile';const bb=el('b',null,ico);b.append(bb,document.createTextNode(t));b.onclick=fn;tiles.appendChild(b);};
  tile('🌍','Новый мир',()=>showView('new'));
  tile('📂','Все миры ('+list.length+')',()=>showView('worlds'));
  tile('📥','Мир из файла',()=>{showView('worlds');const bo=worldBox&&Array.from(worldBox.querySelectorAll('button')).find(b=>/Файл/.test(b.textContent));if(bo)bo.click();});
  if(vCloud)tile('☁','Облако и вход',()=>showView('cloud'));
  const c2=el('div');c2.className='mfcard';c2.appendChild(el('h3',null,'Что дальше'));c2.appendChild(tiles);vHome.appendChild(c2);

  if(list.length){
    const c3=el('div');c3.className='mfcard';c3.appendChild(el('h3',null,'Недавние миры'));
    list.slice().sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)).slice(0,4).forEach(e=>{
      const r=el('div');r.className='mfrec';
      const a=el('div');a.className='a';a.append(el('div',null,e.name+(idx&&e.id===idx.active?'  ● открыт':'')),el('div',null,fmtMeta(e)));
      const g=el('div');g.className='go';g.textContent='▶ играть';
      r.append(a,g);
      r.onclick=()=>{
        if(idx&&e.id!==idx.active){if(!W.switchTo(e.id))return;}
        play();
      };
      c3.appendChild(r);
    });
    vHome.appendChild(c3);
  }
}

// ——— кнопки «Новый мир» / «Миры» из других мест открывают нужную вкладку ———
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest?e.target.closest('button'):null;
  if(!b||b.closest('#mfNav'))return;
  const t=(b.textContent||'').trim();
  if(b.id==='startBtn'||(b.closest('#worldBox')&&/Новый мир/.test(t))){setTimeout(()=>showView('new'),0);return;}
  if(/^🌍 Миры/.test(t)){setTimeout(()=>showView('worlds'),0);}
},true);

// после выбора мира в списке — обновлять главную
if(worldBox)worldBox.addEventListener('click',()=>setTimeout(()=>{if(V.home.classList.contains('on'))renderHome();},50));

window.__mfMenu={showView,renderHome};
showView('home');
})();
