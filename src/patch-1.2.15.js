// Мини-Factorio 1.2.15 — зум как DOM-элемент над FPS (не зависит от canvas render).
(function(){
'use strict';

function ensureZoomEl(){
  let el=document.getElementById('zoomDebug');
  if(!el){
    el=document.createElement('div');
    el.id='zoomDebug';
    el.style.cssText='position:fixed;left:8px;bottom:36px;padding:4px 8px;font-size:12px;color:#ffd166;background:rgba(0,0,0,.6);border-radius:6px;z-index:10;pointer-events:none';
    document.body.appendChild(el);
  }
  return el;
}

function updateZoom(){
  try{
    const el=ensureZoomEl();
    el.textContent='zoom: '+(typeof zoom==='number'?zoom.toFixed(2):String(zoom));
  }catch(e){}
  requestAnimationFrame(updateZoom);
}
updateZoom();
})();
