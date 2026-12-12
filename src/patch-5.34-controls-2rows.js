// 5.34 — кнопки внизу справа в два ряда.
// Панель #controls (поворот, зум, центр, справка, полный экран и т.д.) раскладывается сеткой в 2 ряда,
// чтобы на небольших экранах не налезать на панель быстрого доступа. Новые кнопки из других патчей подхватываются сами.
(function(){
'use strict';
const css=document.createElement('style');
css.id='mfControls2Rows';
css.textContent=`
#controls{
  display:grid!important;
  grid-auto-flow:column;
  grid-template-rows:repeat(2,auto);
  grid-auto-columns:auto;
  gap:5px 6px;
  align-items:stretch;
  justify-items:stretch;
  justify-content:end;
  padding:6px;
}
#controls>*{margin:0;min-width:0}
#controls button{padding:6px 9px;white-space:nowrap}
#controls #rotInfo{display:flex;align-items:center;justify-content:center;padding:0 6px;white-space:nowrap}
`;
document.head.appendChild(css);
})();
