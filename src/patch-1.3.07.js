// 1.3.07 — окно инвентаря фиксированного размера (не дёргается при появлении очереди, карточки рецепта и подписей) и запрет выделения текста.
(function(){
'use strict';
const st=document.createElement('style');
st.textContent=`
html,body,body *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
input,textarea{-webkit-user-select:text;user-select:text}
#invPanel,#chestPanel,#hotbar,#hbCatalog,#itTip,#heldLabel,#invToast,#mfAuto{touch-action:manipulation}
#invPanel.open{display:flex!important;flex-direction:column;height:min(700px,94vh);overflow:hidden}
#invPanel .ibody{flex:1 1 auto;min-height:0;overflow:auto;align-items:stretch}
#invPanel .icol{min-height:0;overflow-y:auto;scrollbar-gutter:stable}
#invPanel .icol.wide{overflow-y:auto}
#invPanel .rdet{min-height:96px}
`;
document.head.appendChild(st);

// выделение по двойному клику и перетаскивание текста отключены (кроме полей ввода)
function inField(e){
  const t=e.target&&e.target.nodeType===1?e.target:(e.target&&e.target.parentElement);
  return !!(t&&t.closest&&t.closest('input,textarea'));
}
document.addEventListener('selectstart',e=>{if(!inField(e))e.preventDefault();});
document.addEventListener('dragstart',e=>{if(!inField(e))e.preventDefault();});
})();
