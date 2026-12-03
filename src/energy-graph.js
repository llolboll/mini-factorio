// Мини-Factorio — минутный график энергии
// Раз в секунду записывает res.power, хранит 60 точек. Должен загружаться после main.js и до save.js.
(function(){
  const POINTS=60,CW=160,CH=64;
  const samples=[];
  let lastTick=-1;

  const cv=document.createElement('canvas');
  cv.id='energyGraph';
  cv.width=CW;cv.height=CH;
  cv.style.cssText='position:fixed;right:8px;top:72px;width:'+CW+'px;height:'+CH+'px;z-index:9;pointer-events:none;border-radius:10px;background:rgba(10,20,30,.72);box-shadow:0 2px 10px rgba(0,0,0,.35)';
  document.body.appendChild(cv);
  const g=cv.getContext('2d');

  function place(){
    const tb=document.getElementById('topbar');
    cv.style.top=((tb?tb.offsetHeight:48)+16)+'px';
  }
  window.addEventListener('resize',place);
  document.addEventListener('fullscreenchange',()=>setTimeout(place,150));

  function draw(){
    g.clearRect(0,0,CW,CH);
    const padL=6,padR=6,padT=16,padB=12;
    const w=CW-padL-padR,h=CH-padT-padB;
    let max=20;
    for(const v of samples)if(v>max)max=v;
    max*=1.1;

    g.strokeStyle='rgba(127,163,184,.25)';g.lineWidth=1;
    g.beginPath();g.moveTo(padL,padT+h+.5);g.lineTo(padL+w,padT+h+.5);
    g.moveTo(padL,padT+h/2+.5);g.lineTo(padL+w,padT+h/2+.5);g.stroke();

    const n=samples.length;
    if(n>1){
      const step=w/(POINTS-1),x0=padL+w-(n-1)*step;
      const pt=(i)=>[x0+i*step,padT+h-(samples[i]/max)*h];
      g.beginPath();
      let p=pt(0);g.moveTo(p[0],padT+h);g.lineTo(p[0],p[1]);
      for(let i=1;i<n;i++){p=pt(i);g.lineTo(p[0],p[1]);}
      g.lineTo(p[0],padT+h);g.closePath();
      g.fillStyle='rgba(255,209,102,.18)';g.fill();
      g.beginPath();p=pt(0);g.moveTo(p[0],p[1]);
      for(let i=1;i<n;i++){p=pt(i);g.lineTo(p[0],p[1]);}
      g.strokeStyle='#ffd166';g.lineWidth=1.6;g.lineJoin='round';g.stroke();
    }

    const cur=n?samples[n-1]:0;
    g.font='bold 11px Arial';g.textAlign='left';g.fillStyle='#ffd166';
    g.fillText('⚡ '+Math.floor(cur),padL,11);
    g.font='9px Arial';g.fillStyle='#8fa8bd';
    g.textAlign='right';g.fillText('макс '+Math.ceil(max/1.1),CW-padR,11);
    g.textAlign='left';g.fillText('-60 с',padL,CH-2);
    g.textAlign='right';g.fillText('сейчас',CW-padR,CH-2);
  }

  function sample(){
    if(tick<lastTick)samples.length=0;
    lastTick=tick;
    samples.push(res.power);
    if(samples.length>POINTS)samples.shift();
    place();
    draw();
  }

  const _step=step;
  step=function(){
    _step();
    if(tick%TPS===0)sample();
  };

  place();
  draw();
})();
