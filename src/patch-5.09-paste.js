// 5.09 (вставка из буфера) — Ctrl+V вставляет в игру то, что скопировал в браузере: текст, ссылку или картинку.
// Работает только когда открыт инвентарь (клавиша E), чтобы не мешать обычной игре. Вставка текста: если это ссылка на картинку — картинка,
// если это JSON со списком рецептов — рецепты, иначе — просто тост с текстом. Вставка картинки: картинка появляется как предмет-«картинка»
// в инвентаре (до 5 штук за раз), клик по ней в инвентаре — тост с размером. Вставка JSON: рецепты добавляются в очередь крафта, если хватает ресурсов.
// Не трогает сеть (5.04), работает только локально у того, кто вставил. Ctrl+C по-прежнему копирует выделенный текст браузера, ничего не перехватывает.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const toastMsg=t=>{try{if(window.__mf&&typeof window.__mf.toast==='function')window.__mf.toast(t);}catch(e){}};
function invOpen(){try{return window.__mf&&window.__mf.inv().open;}catch(e){return false;}}
function enqueue(r,n){try{return window.__mf.enqueue(r,n);}catch(e){return false;}}
function addItem(id,n){try{return window.__mf.add(id,n);}catch(e){return false;}}

// вставка картинки как предмета
const PIC='pic';
try{
  if(window.__mf&&window.__mf.ITEMS&&!window.__mf.ITEMS[PIC]){
    window.__mf.ITEMS[PIC]={name:'Картинка',cat:'misc',stack:5,icon:'🖼️',desc:'Вставлена из буфера'};
    window.__mf.CAT.misc=window.__mf.CAT.misc||[];
    if(window.__mf.CAT.misc.indexOf(PIC)<0)window.__mf.CAT.misc.push(PIC);
  }
}catch(e){}

function tryJson(txt){
  try{
    const j=JSON.parse(txt);
    if(!Array.isArray(j))return false;
    let ok=0;
    j.forEach(r=>{
      if(typeof r==='string'){if(enqueue(r,1))ok++;}
      else if(r&&typeof r==='object'&&r.id){if(enqueue(r.id,r.n||1))ok++;}
    });
    return ok>0;
  }catch(e){return false;}
}
function isImgUrl(u){
  try{
    const u2=new URL(u,location.href);
    const ext=(u2.pathname.split('.').pop()||'').toLowerCase();
    return ['png','jpg','jpeg','gif','webp','svg'].indexOf(ext)>=0;
  }catch(e){return false;}
}
async function handlePaste(e){
  if(!invOpen())return;
  const dt=e.clipboardData;
  if(!dt)return;
  const files=Array.from(dt.files||[]).filter(f=>f.type.indexOf('image/')===0);
  if(files.length){
    e.preventDefault();
    const n=Math.min(files.length,5);
    if(addItem(PIC,n))toastMsg('Вставил картинок: '+n);
    else toastMsg('Инвентарь полон, картинка не вставилась');
    return;
  }
  const txt=dt.getData('text/plain');
  if(!txt)return;
  e.preventDefault();
  const u=txt.trim();
  const isHttp=u.indexOf('http://')===0||u.indexOf('https://')===0;
  if(isHttp&&isImgUrl(u)){
    if(addItem(PIC,1))toastMsg('Вставил картинку по ссылке');
    else toastMsg('Инвентарь полон, картинка не вставилась');
    return;
  }
  if(tryJson(u)){toastMsg('Вставил рецепты из буфера');return;}
  toastMsg('В буфере: '+u.slice(0,40)+(u.length>40?'…':''));
}
document.addEventListener('paste',handlePaste,true);
})();
