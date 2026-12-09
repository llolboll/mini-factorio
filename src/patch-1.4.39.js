// 1.4.39 — компактное меню: меньше ширина, отступы и кнопки, плашки музыки и звука тоньше. Только CSS, логику не трогает.
(function(){
'use strict';
const css=document.createElement('style');
css.textContent=`
#menuPanel{gap:4px!important;padding:10px!important;width:min(300px,92vw)!important}
#menuPanel h3{font-size:14px!important;margin:0 0 2px!important}
#menuPanel button{padding:4px 8px!important;font-size:12px!important}
#menuPanel div{gap:4px!important}
#menuPanel #mfMusicMenu,#menuPanel #mfSfxMenu{margin:0!important;padding:3px 6px!important;gap:6px!important}
#menuPanel #mfMusicMenu button,#menuPanel #mfSfxMenu button{padding:3px 7px!important;font-size:12px!important}
#menuPanel input[type=password],#menuPanel input[type=text]{padding:3px 6px!important;font-size:12px!important}
#menuPanel span{font-size:10px!important}
`;
document.head.appendChild(css);
})();
