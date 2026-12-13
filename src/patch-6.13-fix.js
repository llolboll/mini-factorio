// 6.13 — правка вёрстки панели генерации на главном экране:
// в игре есть глобальное правило canvas{position:fixed;width:100vw;height:100vh}, из-за него предпросмотр растягивался на пол-экрана и перекрывал ползунки.
(function(){
'use strict';
const st=document.createElement('style');
st.id='mfGenFix';
st.textContent=
'#mfGenInline canvas{position:static!important;left:auto!important;top:auto!important;width:100%!important;max-width:400px!important;height:auto!important;aspect-ratio:1/1;display:block!important;touch-action:auto!important;cursor:default!important}'+
'#mfGenInline input[type=range]{height:18px;cursor:pointer}'+
'#mfGenInline input,#mfGenInline select,#mfGenInline button{font-size:14px}'+
'#startScreen{overflow-y:auto!important;justify-content:flex-start!important}'+
'#startScreen>*{flex-shrink:0}';
document.head.appendChild(st);
})();
