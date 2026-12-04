// Мини-Factorio 1.2.12 — culling для лент, труб, манипуляторов и разделителей: не рисовать за экраном.
// Подключается ПОСЛЕ patch-1.2.11.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

// onScreen уже определён в patch-1.2.07.js, используем его.
// Ленты, трубы, манипуляторы и разделители уже проверяют onScreen внутри своих функций (1.2.08–1.2.11).
// Здесь добавляем дополнительную проверку на уровне общего рендера, чтобы не вызывать функции вовсе.

const _render=render;
render=function(){
  // фильтруем постройки до отрисовки
  const vis=[];
  buildings.forEach(b=>{
    if(onScreen(b.x,b.y,b.w||1,b.h||1))vis.push(b);
  });
  // временно подменяем buildings на видимые
  const old=buildings;
  buildings=vis;
  try{
    _render();
  }finally{
    buildings=old;
  }
};
})();
