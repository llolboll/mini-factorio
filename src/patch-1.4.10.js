// 1.4.10 — PNG-спрайты предметов на конвейерах (assets/items/<ключ>.png, 64×64, прозрачный фон).
// Подменяет drawItemIcon: если картинка предмета загружена, рисуется она, иначе — прежняя векторная иконка.
// Картинки уменьшаются ступенями (64→32→16→…) один раз на размер и дальше живут в кэше спрайтов патча 1.4.08,
// так что на кадре по-прежнему один drawImage на предмет. Пока картинки грузятся, быстрая отрисовка 1.4.08 ненадолго
// выключена (иначе в её кэш попали бы старые иконки); если файла нет (например, wall.png), этот предмет рисуется как раньше.
(function(){
'use strict';
if(typeof drawItemIcon!=='function'||typeof ctx==='undefined'){
  console.warn('1.4.10: не найдена drawItemIcon — PNG-спрайты выключены');return;
}
const BASE='assets/items/',VER='?v=1.4.10';
const KEYS=['ironOre','copperOre','coal','stone','ironPlate','copperPlate','steel','stoneBrick','gear','wire','circuit','advCircuit','plastic','sulfur','beltPart','inserterPart','redScience','greenScience','blueScience','milScience','firearmMag','piercingMag','grenade','wall'];
const imgs={},scaledCache=new Map();
const ready=k=>{const i=imgs[k];return !!i&&i.complete&&i.naturalWidth>0;};

function scaled(key,t){
  const ck=key+'|'+t;
  let c=scaledCache.get(ck);
  if(c)return c;
  if(scaledCache.size>600)scaledCache.clear();
  let src=imgs[key],w=src.naturalWidth;
  while(w>=t*2){
    const h=Math.ceil(w/2),cc=document.createElement('canvas');
    cc.width=cc.height=h;
    const g=cc.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(src,0,0,h,h);src=cc;w=h;
  }
  c=document.createElement('canvas');c.width=c.height=t;
  const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(src,0,0,t,t);
  scaledCache.set(ck,c);
  return c;
}

const _drawItemIcon=drawItemIcon;
drawItemIcon=function(item,x,y,r){
  if(!ready(item))return _drawItemIcon.apply(this,arguments);
  const t=Math.max(4,Math.round(2.6*r));
  ctx.drawImage(scaled(item,t),Math.round(x-t/2),Math.round(y-t/2));
};

// ——— загрузка картинок ———
const hadFast=window.__mfFastItems!==false;
let left=KEYS.length,finished=false;
if(hadFast)window.__mfFastItems=false;
function finish(){
  if(finished)return;finished=true;
  scaledCache.clear();
  if(hadFast)window.__mfFastItems=true;
}
function settle(){if(--left<=0)finish();}
KEYS.forEach(k=>{
  const im=new Image();
  im.onload=()=>{imgs[k]=im;settle();};
  im.onerror=()=>settle();
  im.src=BASE+k+'.png'+VER;
});
setTimeout(finish,6000);
window.__mfItemImages={ready:k=>ready(k),loaded:()=>KEYS.filter(ready)};
})();
