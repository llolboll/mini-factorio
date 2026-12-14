// 6.47 — проверка загрузки голограмм. Через 2 секунды после старта показывает в углу экрана, загрузились ли они.
// Если написано «НЕ загружены» — файл голограмм не загрузился (тогда причина в загрузчике, а не в управлении).
(function(){
'use strict';
setTimeout(function(){
  var G=window.__mfGhosts;
  var ok=!!G;
  var box=document.createElement('div');
  box.style.cssText='position:fixed;right:10px;bottom:10px;z-index:9999;padding:8px 11px;border-radius:9px;font:12px Arial;color:#fff;background:'+(ok?'rgba(30,120,60,.92)':'rgba(160,40,40,.92)')+';box-shadow:0 3px 10px #0007;cursor:pointer';
  box.textContent=ok?'👻 Голограммы загружены':'👻 Голограммы НЕ загружены — смотри консоль';
  box.title='Нажми, чтобы убрать';
  box.onclick=function(){box.remove();};
  document.body.appendChild(box);
  setTimeout(function(){try{box.remove();}catch(e){}},9000);
  console.info('6.47 статус голограмм:',ok?'загружены':'НЕ загружены');
},2000);
})();
