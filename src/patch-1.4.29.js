// 1.4.29 — игра идёт в фоне, панель музыки в меню, компактные карта, график и кнопки.
// • Фон: когда вкладка скрыта, браузер останавливает requestAnimationFrame, и игра замирала. Теперь шаги симуляции (конвейеры, машины, энергия, исследования) гоняет таймер из Web Worker (он не душится так, как обычные таймеры) — игра продолжает работать, пока страница жива. Рисовать в фоне не нужно, поэтому нагрузка небольшая.
//   Ограничение браузеров: iOS Safari и Chrome могут усыпить или заморозить совсем неактивную вкладку; музыка, пока играет, этому мешает.
// • Музыка: вкл/выкл и громкость — в меню игры (раздел «🎵 Музыка»); прежней кнопки справа внизу больше нет.
// • Компактность: мини-карта 150 px вместо 300, график энергии заменён маленьким (выработка и потребление за минуту), блок кнопок справа внизу уменьшен.
(function(){
'use strict';
const $=id=>document.getElementById(id);

// ——— игра в фоне ———
(function(){
  if(typeof step!=='function'||typeof TPS==='undefined'){console.warn('1.4.29: нет step/TPS — фоновый режим выключен');return;}
  let last=performance.now(),acc=0;
  function bg(){
    const now=performance.now();
    if(!document.hidden){last=now;acc=0;return;}
    const dt=1000/TPS;
    acc+=Math.min(2000,now-last);last=now;
    let n=0;
    while(acc>=dt&&n<60){try{step();}catch(e){console.warn('1.4.29 step',e);acc=0;break;}acc-=dt;n++;}
    if(n>=60)acc=0;
  }
  let w=null;
  try{
    const url=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},100)'],{type:'application/javascript'}));
    w=new Worker(url);w.onmessage=bg;
  }catch(e){w=null;}
  if(!w)setInterval(bg,250);
  window.__mfBackground={worker:!!w};
})();

// ——— панель музыки в меню ———
(function(){
  const menu=$('menuPanel'),M=window.__mfMusic;
  if(!menu||!M||typeof M.setOn!=='function'){console.warn('1.4.29: нет меню или API музыки');return;}
  const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
  const box=mk('div','display:flex;align-items:center;gap:8px;margin:6px 0;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.06)');
  box.id='mfMusicMenu';
  const btn=mk('button','padding:6px 10px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:13px;cursor:pointer;white-space:nowrap');
  const sl=document.createElement('input');
  sl.type='range';sl.min='0';sl.max='100';sl.value=String(Math.round(M.getVol()*100));
  sl.style.cssText='flex:1;min-width:0';sl.title='Громкость музыки';
  const label=()=>{btn.textContent=M.isOn()?'🎵 Музыка: вкл':'🔇 Музыка: выкл';};
  btn.onclick=()=>{M.setOn(!M.isOn());label();};
  sl.oninput=()=>{M.setVol(sl.value/100);};
  label();
  ['mousedown','touchstart','pointerdown'].forEach(ev=>{box.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
  box.append(btn,sl);
  const sg=$('saveGame');
  if(sg)menu.insertBefore(box,sg);else menu.appendChild(box);
})();

// ——— компактный вид ———
(function(){
  const css=document.createElement('style');
  css.textContent='#minimap{width:min(150px,34vw)!important;padding:3px!important}#controls{transform:scale(.8);transform-origin:right bottom}';
  document.head.appendChild(css);
  const old=$('energyGraph');
  if(old)old.style.display='none';
  const PTS=60,CW=150,CH=58,DPR=Math.min(2,window.devicePixelRatio||1);
  const prod=[],cons=[];
  let ap=0,ac=0,inStep=false,lastTick=-1;
  const d=Object.getOwnPropertyDescriptor(res,'power');
  if(d&&d.get&&d.set){
    Object.defineProperty(res,'power',{enumerable:true,configurable:true,
      get(){return d.get.call(res);},
      set(v){
        const dv=v-d.get.call(res);
        if(inStep&&isFinite(dv)){if(dv>0)ap+=dv;else if(dv<0)ac-=dv;}
        d.set.call(res,v);
      }});
  }
  const cv=document.createElement('canvas');
  cv.id='energyGraphMini';
  cv.width=Math.round(CW*DPR);cv.height=Math.round(CH*DPR);
  cv.style.cssText='position:fixed;right:8px;top:150px;width:min(150px,34vw);height:auto;aspect-ratio:'+CW+'/'+CH+';z-index:9;pointer-events:none;border-radius:8px;background:rgba(10,20,30,.72);box-shadow:0 2px 8px rgba(0,0,0,.35)';
  document.body.appendChild(cv);
  const g=cv.getContext('2d');g.scale(DPR,DPR);
  function place(){
    const tb=$('topbar'),mm=$('minimap');
    let top=(tb?tb.offsetHeight:48)+16;
    if(mm&&mm.style.display!=='none')top=Math.round(mm.getBoundingClientRect().bottom)+6;
    cv.style.top=top+'px';
  }
  window.addEventListener('resize',place);
  window.addEventListener('mm-layout',place);
  document.addEventListener('fullscreenchange',()=>setTimeout(place,150));
  function line(arr,color,fill,x0,st,pt,h,max){
    const n=arr.length;if(n<2)return;
    const P=i=>[x0+i*st,pt+h-(arr[i]/max)*h];
    let p=P(0);
    g.beginPath();g.moveTo(p[0],pt+h);g.lineTo(p[0],p[1]);
    for(let i=1;i<n;i++){p=P(i);g.lineTo(p[0],p[1]);}
    g.lineTo(p[0],pt+h);g.closePath();g.fillStyle=fill;g.fill();
    g.beginPath();p=P(0);g.moveTo(p[0],p[1]);
    for(let i=1;i<n;i++){p=P(i);g.lineTo(p[0],p[1]);}
    g.strokeStyle=color;g.lineWidth=1.5;g.lineJoin='round';g.stroke();
  }
  function draw(){
    g.clearRect(0,0,CW,CH);
    const pl=4,pr=4,pt=17,pb=4,w=CW-pl-pr,h=CH-pt-pb;
    let top=20;
    for(const v of prod)if(v>top)top=v;
    for(const v of cons)if(v>top)top=v;
    const max=top*1.1,st=w/(PTS-1);
    g.strokeStyle='rgba(127,163,184,.25)';g.lineWidth=1;
    g.beginPath();const y=Math.round(pt+h)+.5;g.moveTo(pl,y);g.lineTo(pl+w,y);g.stroke();
    line(prod,'#7ee787','rgba(126,231,135,.15)',pl+w-(prod.length-1)*st,st,pt,h,max);
    line(cons,'#ff6b6b','rgba(255,107,107,.12)',pl+w-(cons.length-1)*st,st,pt,h,max);
    const cp=prod.length?prod[prod.length-1]:0,cc=cons.length?cons[cons.length-1]:0;
    g.font='bold 10px Arial';g.textBaseline='alphabetic';
    g.fillStyle='#7ee787';g.textAlign='left';g.fillText('⚡ '+Math.round(cp)+'/с',pl,12);
    g.fillStyle='#ff6b6b';g.textAlign='right';g.fillText('−'+Math.round(cc)+'/с',CW-pr,12);
  }
  function sample(){
    if(tick<lastTick){prod.length=0;cons.length=0;}
    lastTick=tick;
    prod.push(ap);cons.push(ac);ap=0;ac=0;
    if(prod.length>PTS)prod.shift();
    if(cons.length>PTS)cons.shift();
    place();draw();
  }
  if(typeof step==='function'){
    const _s=step;
    step=function(){
      inStep=true;
      try{_s();}finally{inStep=false;}
      if(tick%TPS===0)sample();
    };
  }
  setTimeout(place,300);
  place();draw();
})();
})();
