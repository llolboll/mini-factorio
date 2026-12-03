// Мини-Factorio — счётчик FPS
// Элемент #fps есть в HTML; fpsFrame() вызывается из frame() в main.js каждый кадр.
(function(){
  const el=document.getElementById('fps');
  if(!el)return;
  let frames=0,last=performance.now();
  window.fpsFrame=function(now){
    frames++;
    const t=now||performance.now();
    if(t-last>=1000){
      el.textContent='FPS: '+Math.round(frames*1000/(t-last));
      frames=0;last=t;
    }
  };
})();
