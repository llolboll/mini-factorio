// Мини-Factorio — минутный график выработки и потребления энергии
// res.power — накопленный запас. Внутри шага игры рост запаса = выработка, убыль = потребление.
// Изменения вне шага (новая игра, загрузка сохранения) не учитываются.
// График стоит НИЖЕ мини-карты (если она показана) и той же ширины; в верхней панели есть счётчик «Макс. выработка».
// Должен загружаться после main.js и до save.js.
(function(){
  const POINTS=60,CW=340,CH=150;
  const DPR=Math.min(2,window.devicePixelRatio||1);
  const prod=[],cons=[];
  let accProd=0,accCons=0,inStep=false,lastTick=-1;

  let stock=res.power;
  Object.defineProperty(res,'power',{
    enumerable:true,configurable:true,
    get(){return stock;},
    set(v){
      const d=v-stock;
      if(inStep&&isFinite(d)){
        if(d>0)accProd+=d;
        else if(d<0)accCons-=d;
      }
      stock=v;
    }
  });

  const cv=document.createElement('canvas');
  cv.id='energyGraph';
  cv.width=Math.round(CW*DPR);cv.height=Math.round(CH*DPR);
  cv.style.cssText='position:fixed;left:auto;right:8px;top:72px;bottom:auto;width:min(300px,46vw);height:auto;aspect-ratio:'+CW+'/'+CH+';z-index:9;pointer-events:none;border-radius:10px;background:rgba(10,20,30,.72);box-shadow:0 2px 10px rgba(0,0,0,.35)';
  document.body.appendChild(cv);
  const g=cv.getContext('2d');
  g.scale(DPR,DPR);

  function place(){
    const tb=document.getElementById('topbar');
    const mm=document.getElementById('minimap');
    let top=(tb?tb.offsetHeight:48)+16;
    if(mm&&mm.style.display!=='none')top=Math.round(mm.getBoundingClientRect().bottom)+8;
    cv.style.top=top+'px';
  }
  window.addEventListener('resize',place);
  window.addEventListener('mm-layout',place);
  document.addEventListener('fullscreenchange',()=>setTimeout(place,150));

  // Счётчик «Макс. выработка»: сколько энергии в секунду можно получить от подключённых к сети турбин (при полном паре).
  const hud=document.getElementById('hud');
  let maxEl=null;
  if(hud){
    const d=document.createElement('div');
    d.className='res';
    d.title='Максимальная выработка: турбины, подключённые к столбам, × 20 энергии/с';
    d.innerHTML='🏭 Макс. выработка <b id="maxPower">0</b><small>/с</small>';
    hud.appendChild(d);
    maxEl=d.querySelector('b');
  }
  function updateMax(){
    if(!maxEl)return;
    let n=0;
    for(const b of buildings)if(b.type==='turbine'&&b.connected)n++;
    maxEl.textContent=n*TURBINE_POWER;
  }

  const GREEN='#7ee787',RED='#ff6b6b';

  function line(arr,color,fill,x0,step,padT,h,max){
    const n=arr.length;
    if(n<2)return;
    const pt=i=>[x0+i*step,padT+h-(arr[i]/max)*h];
    let p=pt(0);
    g.beginPath();g.moveTo(p[0],padT+h);g.lineTo(p[0],p[1]);
    for(let i=1;i<n;i++){p=pt(i);g.lineTo(p[0],p[1]);}
    g.lineTo(p[0],padT+h);g.closePath();
    g.fillStyle=fill;g.fill();
    g.beginPath();p=pt(0);g.moveTo(p[0],p[1]);
    for(let i=1;i<n;i++){p=pt(i);g.lineTo(p[0],p[1]);}
    g.strokeStyle=color;g.lineWidth=2;g.lineJoin='round';g.stroke();
  }

  function marker(x,y,color){
    g.strokeStyle=color;g.lineWidth=3;g.lineCap='round';
    g.beginPath();g.moveTo(x,y);g.lineTo(x+16,y);g.stroke();
    g.lineCap='butt';
  }

  function draw(){
    g.clearRect(0,0,CW,CH);
    const padL=38,padR=12,padT=32,padB=22;
    const w=CW-padL-padR,h=CH-padT-padB;
    let top=20;
    for(const v of prod)if(v>top)top=v;
    for(const v of cons)if(v>top)top=v;
    const max=top*1.1;

    g.strokeStyle='rgba(127,163,184,.25)';g.lineWidth=1;
    g.beginPath();
    for(let k=0;k<=2;k++){const y=Math.round(padT+h*k/2)+.5;g.moveTo(padL,y);g.lineTo(padL+w,y);}
    g.stroke();
    g.font='11px Arial';g.fillStyle='#8fa8bd';g.textAlign='right';
    g.fillText(String(Math.round(max)),padL-4,padT+4);
    g.fillText(String(Math.round(max/2)),padL-4,padT+h/2+4);
    g.fillText('0',padL-4,padT+h+4);

    const step=w/(POINTS-1);
    line(prod,GREEN,'rgba(126,231,135,.15)',padL+w-(prod.length-1)*step,step,padT,h,max);
    line(cons,RED,'rgba(255,107,107,.12)',padL+w-(cons.length-1)*step,step,padT,h,max);

    const cp=prod.length?prod[prod.length-1]:0,cc=cons.length?cons[cons.length-1]:0;
    g.font='bold 12px Arial';g.fillStyle='#e8f1ff';
    marker(padL-30,14,GREEN);
    g.textAlign='left';
    g.fillText('Выработка '+Math.round(cp)+'/с',padL-10,18);
    marker(CW-padR-132,14,RED);
    g.fillText('Потребление '+Math.round(cc)+'/с',CW-padR-112,18);
    g.font='11px Arial';g.fillStyle='#8fa8bd';
    g.textAlign='left';g.fillText('-60 с',padL,CH-6);
    g.textAlign='right';g.fillText('сейчас',CW-padR,CH-6);
  }

  function sample(){
    if(tick<lastTick){prod.length=0;cons.length=0;}
    lastTick=tick;
    prod.push(accProd);cons.push(accCons);
    accProd=0;accCons=0;
    if(prod.length>POINTS)prod.shift();
    if(cons.length>POINTS)cons.shift();
    place();
    updateMax();
    draw();
  }

  const _step=step;
  step=function(){
    inStep=true;
    try{_step();}finally{inStep=false;}
    if(tick%TPS===0)sample();
  };

  place();
  updateMax();
  draw();
})();
