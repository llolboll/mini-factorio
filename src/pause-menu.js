// 6.28 — меню по Esc всегда выезжает сбоку справа. Цвета, рамка, свечение и скругление берутся из выбранного стиля главного меню (переменные --bg, --bd, --r, --glow из game-theme.js).
// Выбора вида больше нет: плашка «Вид меню» удалена, осталось только боковая панель.
(function(){
'use strict';
const P='html[data-mfpm] #menuPanel';
const css=
P+'{position:fixed!important;left:auto!important;right:0!important;top:0!important;bottom:0!important;transform:none!important;width:min(430px,94vw)!important;height:auto!important;max-height:none!important;overflow:auto!important;border-radius:var(--r,14px) 0 0 var(--r,14px)!important;border-right:none!important;box-shadow:-14px 0 44px rgba(0,0,0,.55),var(--glow,0 0 0 transparent)!important;-webkit-backdrop-filter:var(--bf,none);backdrop-filter:var(--bf,none);animation:mfpmSlide .22s ease-out}'+
'@keyframes mfpmSlide{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}'+
'@media(prefers-reduced-motion:reduce){'+P+'{animation:none}}'+
'#mfPmWrap{display:none!important}';
const st=document.createElement('style');st.id='mfPauseMenuCss';st.textContent=css;document.head.appendChild(st);
document.documentElement.setAttribute('data-mfpm','2');
try{localStorage.removeItem('mf-pause-layout');}catch(e){}
function clean(){const w=document.getElementById('mfPmWrap');if(w)w.remove();}
clean();
window.__mfPauseMenu={set:function(){},get:function(){return '2';}};
})();
