// 6.38 — загрязнение больше не рисуется поверх игры (раньше при уровне 60+ экран затягивало коричневой дымкой).
// Теперь оно видно только на большой карте, отдельным слоем «☁ Загрязнение» (клавиша карты — как обычно, M или кнопка «Карта»).
// Значения в чанках и влияние на волны не изменились; у улья по-прежнему показывается ☁ с уровнем.
(function(){
'use strict';
try{
const A=window.__mfPollution;
if(!A){console.warn('6.38: нет __mfPollution');return;}
// жёстко гасим слой в игровом виде
try{A.show=false;}catch(e){}
const M=window.__mfMap;
if(!M||typeof M.addLayer!=='function'){console.warn('6.38: нет большой карты — слой загрязнения не добавлен');return;}
const CH=A.CH||16;
function col(v){
  const t=Math.min(1,v/250);
  return 'rgba(255,'+Math.round(190-120*t)+',40,'+(0.18+0.5*t).toFixed(3)+')';
}
M.addLayer({
  id:'pollution',label:'☁ Загрязнение',on:true,
  draw(g,v){
    let chunks=null;
    try{chunks=A.chunks();}catch(e){}
    if(!chunks||!chunks.size)return;
    const step=CH*v.s;
    chunks.forEach((val,k)=>{
      if(!(val>=1))return;
      const cx=k%65536,cy=(k-cx)/65536,x=cx*CH,y=cy*CH;
      const p=v.px(x,y);
      if(p[0]<-step||p[1]<-step||p[0]>g.canvas.width+step||p[1]>g.canvas.height+step)return;
      g.fillStyle=col(val);
      g.fillRect(p[0],p[1],step,step);
    });
  }
});

// Глушим именно коричневую дымку 6.0: она рисуется fillRect с цветом rgba(95,72,48,…) поверх игрового вида.
// Другие прямоугольники (здания, земля) не трогаем.
try{
if(!window.__mfHazeOff){
  window.__mfHazeOff=true;
  const proto=CanvasRenderingContext2D.prototype,orig=proto.fillRect;
  proto.fillRect=function(x,y,w,h){
    const f=this.fillStyle;
    if(typeof f==='string'&&f.indexOf('rgba(95,72,48')===0)return;
    return orig.apply(this,arguments);
  };
}
}catch(e){console.warn('6.38: не удалось отключить дымку',e);}
window.__mfPollutionMap=true;
}catch(e){console.warn('6.38: слой загрязнения не запустился',e);}
})();
