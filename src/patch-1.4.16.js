// 1.4.16 — миры только в базе (Supabase), без Google-аутентификации и без списка локальных миров на главной.
// • На стартовом экране: поле «Ник», кнопка «Обновить», список миров из базы по нику. Локальный список миров убран.
// • В меню игры: «☁ Сохранить в базу» (активный мир), «⬇ Загрузить из базы», «🗑 Удалить из базы».
// • Google-аутентификация убрана: cloud.js больше не показывает кнопку входа и не делает автосинк.
// • «💾 Сохранить на ПК» в меню заменена на «☁ Сохранить в базу».
// • Локальные миры остаются в localStorage (на случай отката), но в интерфейсе их больше нет.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const start=$('startScreen'),menu=$('menuPanel');
if(!start||!menu){console.warn('1.4.16: нет стартового экрана или меню — патч выключен');return;}

// ——— убрать локальный список миров со стартового экрана ———
const wbList=$('wbList');
if(wbList)wbList.style.display='none';
const wbHead=document.querySelector('#worldBox .wb-head');
if(wbHead)wbHead.style.display='none';
// скрыть кнопки «Новый мир» и «Файл с ПК» на главной
const bNew=document.querySelector('#worldBox .wb-head button');
if(bNew)bNew.style.display='none';
// скрыть весь блок локальных миров, если он есть
const worldBox=$('worldBox');
if(worldBox){
  // оставить только поле ника и кнопки базы (их добавит 1.4.15)
  const kids=Array.from(worldBox.children);
  kids.forEach(k=>{
    if(k.id==='wbNick'||k.id==='wbCloud'||k.className==='wb-cloud-btns')return;
    if(k.tagName==='INPUT')return;
    k.style.display='none';
  });
}

// ——— убрать Google-аутентификацию из меню ———
const cg=$('cloudGoogle');
if(cg)cg.parentElement.style.display='none';

// ——— в меню: сохранить в базу вместо файла ———
const sg=$('saveGame');
if(sg){
  sg.textContent='☁ Сохранить в базу';
  sg.title='Сохранить активный мир в Supabase по нику';
}
const expBtn=$('exportGame');
if(expBtn)expBtn.style.display='none';
const impBtn=$('importGame');
if(impBtn)impBtn.style.display='none';
})();
