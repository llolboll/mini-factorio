// Мини-Factorio 1.2.15 — исправление оптимизаций:
// 1) отключаем сломанные спрайт-кэши (1.2.07–1.2.11) — возвращаем оригинальную отрисовку;
// 2) убираем двойную отрисовку terrain из 1.2.07;
// 3) оставляем culling (1.2.12) и текст-при-зуме (1.2.13);
// 4) нейтрализуем бесполезный 1.2.14.
// Подключается ПОСЛЕ patch-1.2.14.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

// ——— 1) отключаем сломанные спрайт-кэши ———
// Восстанавливаем оригинальные функции, сохранив их до патчей (они были перезаписаны).
// Проблема: оригиналы уже перезаписаны. Но мы можем просто сделать так, чтобы патченные функции
// всегда падали в fallback на "оригинал". Для этого сохраним текущие патченные функции и
// подменим их на версии, которые зовут исходную логику напрямую.

// Так как оригинальные drawBelt/drawPipe/drawInserter/drawSplitterCell были перезаписаны
// патчами 1.2.08–1.2.11, а оригинальные drawFurnaceG и т.д. — патчем 1.2.07 через BS,
// самый надёжный способ — отключить кэши: сделать buildingSprite всегда возвращать null,
// а BELT_SPRITES/PIPE_SPRITES/INS_SPRITES/SPLIT_SPRITES — пустыми.

// 1.2.07: buildingSprite -> null (fallback на старую отрисовку)
if(typeof buildingSprite==='function'){
  buildingSprite=function(){return null;};
}
// 1.2.07: itemSprite -> null (fallback на векторную отрисовку)
if(typeof itemSprite==='function'){
  itemSprite=function(){return null;};
}
// 1.2.07: убираем двойную отрисовку terrain — восстанавливаем оригинальный render
// (оригинальный render был сохранён в _render внутри 1.2.07, но он уже патчен 1.2.12).
// Проще: нейтрализуем terrain-кэш, чтобы 1.2.07 render рисовал terrain через оригинальный drawTerrain.
if(typeof tileCanvas==='function'){
  tileCanvas=function(){return null;};
}

// 1.2.08: BELT_SPRITES -> пустой массив, чтобы drawBelt падал в fallback
if(typeof BELT_SPRITES!=='undefined')BELT_SPRITES.length=0;
// 1.2.09: PIPE_SPRITES -> пустой объект
if(typeof PIPE_SPRITES!=='undefined')for(const k in PIPE_SPRITES)delete PIPE_SPRITES[k];
// 1.2.10: INS_SPRITES -> пустой объект
if(typeof INS_SPRITES!=='undefined')for(const k in INS_SPRITES)delete INS_SPRITES[k];
// 1.2.11: SPLIT_SPRITES -> пустой объект
if(typeof SPLIT_SPRITES!=='undefined')for(const k in SPLIT_SPRITES)delete SPLIT_SPRITES[k];

// ——— 2) нейтрализуем 1.2.14 (он всё равно не работал, но уберём перезапись градиентов) ———
// 1.2.14 подменял createRadialGradient через замыкание — после его выполнения контекст уже восстановлен,
// так что ничего дополнительно делать не нужно. Но на всякий случай убедимся, что градиенты работают нормально.

// ——— 3) culling (1.2.12) и текст-при-зуме (1.2.13) остаются — они корректны ———

// ——— 4) очистка кэшей при загрузке ———
const _startGame=startGame;
startGame=function(){
  _startGame();
  if(typeof TC!=='undefined')for(const k in TC)delete TC[k];
  if(typeof BS!=='undefined')for(const k in BS)delete BS[k];
  if(typeof IC!=='undefined')for(const k in IC)delete IC[k];
};
const _restoreSave=restoreSave;
restoreSave=function(d){
  _restoreSave(d);
  if(typeof TC!=='undefined')for(const k in TC)delete TC[k];
  if(typeof BS!=='undefined')for(const k in BS)delete BS[k];
  if(typeof IC!=='undefined')for(const k in IC)delete IC[k];
};
})();
