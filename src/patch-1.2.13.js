// Мини-Factorio 1.2.13 — текст на трубах и сундуках рисуется только при зуме выше порога.
// Подключается ПОСЛЕ patch-1.2.12.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const TEXT_ZOOM_MIN=0.8;

// патчим drawPipe: текст только при зуме >= порога
const _drawPipe=drawPipe;
drawPipe=function(b,ghost,under){
  if(zoom<TEXT_ZOOM_MIN){
    // рисуем без текста
    const old=b.amount;
    b.amount=0;
    try{_drawPipe(b,ghost,under);}finally{b.amount=old;}
    return;
  }
  return _drawPipe(b,ghost,under);
};

// патчим drawStorageG: текст только при зуме >= порога
const _drawStorageG=drawStorageG;
drawStorageG=function(b,ghost){
  if(zoom<TEXT_ZOOM_MIN){
    const old=b.stored;
    b.stored={};
    try{_drawStorageG(b,ghost);}finally{b.stored=old;}
    return;
  }
  return _drawStorageG(b,ghost);
};
})();
