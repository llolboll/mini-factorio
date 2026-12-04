// Мини-Factorio 1.2.14 — убираем лишние тени и градиенты из горячего цикла рендера.
// Подключается ПОСЛЕ patch-1.2.13.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

// 1) Убираем тень у лент (drawBelt): 'rgba(70,42,8,.28)' fillRect перед основным рисованием
const _drawBelt=drawBelt;
drawBelt=function(b,ghost){
  // временно подменяем ctx.fillStyle, чтобы тень не рисовалась
  const old=ctx.fillStyle;
  ctx.fillStyle='transparent';
  try{_drawBelt(b,ghost);}finally{ctx.fillStyle=old;}
};

// 2) Убираем тень у манипуляторов (drawInserter): 'rgba(70,42,8,.3)'
const _drawInserter=drawInserter;
drawInserter=function(ins,ghost){
  const old=ctx.fillStyle;
  ctx.fillStyle='transparent';
  try{_drawInserter(ins,ghost);}finally{ctx.fillStyle=old;}
};

// 3) Убираем тень у разделителей (drawSplitterCell): 'rgba(0,0,0,.28)'
const _drawSplitterCell=drawSplitterCell;
drawSplitterCell=function(part,ghost){
  const old=ctx.fillStyle;
  ctx.fillStyle='transparent';
  try{_drawSplitterCell(part,ghost);}finally{ctx.fillStyle=old;}
};

// 4) Убираем радиальный градиент у печи (drawFurnaceG) — заменяем на простой цвет
const _drawFurnaceG=drawFurnaceG;
drawFurnaceG=function(b,ghost){
  const oldCreateRadial=ctx.createRadialGradient;
  ctx.createRadialGradient=function(){
    const g=oldCreateRadial.apply(this,arguments);
    // упрощаем: возвращаем линейный градиент с теми же цветами
    const lg=ctx.createLinearGradient(0,0,0,40);
    lg.addColorStop(0,'rgba(255,235,130,.95)');
    lg.addColorStop(1,'rgba(150,30,0,0)');
    return lg;
  };
  try{_drawFurnaceG(b,ghost);}finally{ctx.createRadialGradient=oldCreateRadial;}
};

// 5) Убираем радиальный градиент у котла (drawBoilerG)
const _drawBoilerG=drawBoilerG;
drawBoilerG=function(b,ghost){
  const oldCreateRadial=ctx.createRadialGradient;
  ctx.createRadialGradient=function(){
    const g=oldCreateRadial.apply(this,arguments);
    const lg=ctx.createLinearGradient(0,0,0,36);
    lg.addColorStop(0,'rgba(255,230,120,.95)');
    lg.addColorStop(1,'rgba(160,30,0,0)');
    return lg;
  };
  try{_drawBoilerG(b,ghost);}finally{ctx.createRadialGradient=oldCreateRadial;}
};

// 6) Убираем радиальный градиент у electricMiner (drawMinerG)
const _drawMinerG=drawMinerG;
drawMinerG=function(b,ghost){
  const oldCreateRadial=ctx.createRadialGradient;
  ctx.createRadialGradient=function(){
    const g=oldCreateRadial.apply(this,arguments);
    const lg=ctx.createLinearGradient(0,0,0,60);
    lg.addColorStop(0,'#8a9099');
    lg.addColorStop(1,'#1c2024');
    return lg;
  };
  try{_drawMinerG(b,ghost);}finally{ctx.createRadialGradient=oldCreateRadial;}
};
})();
