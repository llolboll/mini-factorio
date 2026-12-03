// Мини-Factorio — отрисовка конвейеров: кэш спрайтов и плавные повороты.
// Переопределяет drawBelt из render.js. Должен загружаться после render.js.
// Поворот — только визуальный, логика движения предметов (moveItems) не меняется.
// Стрелки движутся очень медленно и только показывают направление; реальную скорость показывают предметы.
(function(){
  const P=4,K=2,PH=16,HALF=S/2,BS=(S+2*P)*K;
  const ARROW_TICKS=10;
  const cache=new Map();

  function feeds(f,dir){
    return !!f&&f.dir===dir&&(f.type==='belt'||f.type==='splitter'||(f.type==='ubelt'&&f.role==='out'));
  }

  // 0 — прямой, 1 — подаёт со стороны +y (dirs[(dir+1)%4]), -1 — со стороны -y
  function beltCurve(b){
    const d=dirs[b.dir];
    if(feeds(buildingAt(b.x-d[0],b.y-d[1]),b.dir))return 0;
    const pr=dirs[(b.dir+1)%4],pl=dirs[(b.dir+3)%4];
    const fr=feeds(buildingAt(b.x+pr[0],b.y+pr[1]),(b.dir+3)%4);
    const fl=feeds(buildingAt(b.x+pl[0],b.y+pl[1]),(b.dir+1)%4);
    if(fr&&!fl)return 1;
    if(fl&&!fr)return -1;
    return 0;
  }

  // Фон тайла не заливается: вне ленты спрайт прозрачен и видна земля под конвейером.
  function prepare(dir,s){
    const c=document.createElement('canvas');
    c.width=c.height=BS;
    const g=c.getContext('2d');
    g.scale(K,K);
    g.translate(P+HALF,P+HALF);
    g.fillStyle='rgba(70,42,8,.28)';
    g.fillRect(-13,-11,30,30);
    g.beginPath();g.rect(-HALF,-HALF,S,S);g.clip();
    g.rotate(dir*Math.PI/2);
    if(s<0)g.scale(1,-1);
    return [c,g];
  }

  function chevron(g){
    g.beginPath();g.moveTo(-4,-7);g.lineTo(3,0);g.lineTo(-4,7);g.stroke();
  }

  function straight(dir,ph){
    const pair=prepare(dir,0),c=pair[0],g=pair[1];
    const gr=g.createLinearGradient(0,-13,0,13);
    gr.addColorStop(0,'#2e3338');gr.addColorStop(.5,'#4a5157');gr.addColorStop(1,'#2e3338');
    g.fillStyle=gr;g.fillRect(-16,-13,32,26);
    for(let k=-2;k<=2;k++){
      const u=ph+k*16-8;
      g.fillStyle='rgba(0,0,0,.30)';g.fillRect(u-1.5,-13,3,26);
      g.fillStyle='rgba(255,255,255,.09)';g.fillRect(u+1.5,-13,2,26);
    }
    g.fillStyle='#6d747b';g.fillRect(-16,-16,32,3);g.fillRect(-16,13,32,3);
    g.fillStyle='#9aa3ab';g.fillRect(-16,-16,32,1);g.fillRect(-16,13,32,1);
    g.fillStyle='#14181b';g.fillRect(-16,-13,32,1.5);g.fillRect(-16,11.5,32,1.5);
    g.strokeStyle='#f2c01e';g.lineWidth=2.6;g.lineJoin='miter';g.lineCap='butt';g.globalAlpha=.95;
    for(let k=-1;k<=2;k++){g.save();g.translate(ph+k*16,0);chevron(g);g.restore();}
    return c;
  }

  function curve(dir,s,ph){
    const pair=prepare(dir,s),c=pair[0],g=pair[1];
    const A=Math.PI,B=1.5*Math.PI,cx=HALF,cy=HALF;
    const band=()=>{g.beginPath();g.arc(cx,cy,29,A,B);g.arc(cx,cy,3,B,A,true);g.closePath();};
    const gr=g.createRadialGradient(cx,cy,3,cx,cy,29);
    gr.addColorStop(0,'#2e3338');gr.addColorStop(.5,'#4a5157');gr.addColorStop(1,'#2e3338');
    band();g.fillStyle=gr;g.fill();
    const t0=A-1+ph/PH;
    g.save();band();g.clip();
    for(let k=0;k<=3;k++){
      const th=t0+k;
      if(th<A||th>B)continue;
      const co=Math.cos(th),si=Math.sin(th);
      g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=3;
      g.beginPath();g.moveTo(cx+3*co,cy+3*si);g.lineTo(cx+29*co,cy+29*si);g.stroke();
      const th2=th+.1,co2=Math.cos(th2),si2=Math.sin(th2);
      g.strokeStyle='rgba(255,255,255,.09)';g.lineWidth=2;
      g.beginPath();g.moveTo(cx+3*co2,cy+3*si2);g.lineTo(cx+29*co2,cy+29*si2);g.stroke();
    }
    g.restore();
    g.lineWidth=3;g.strokeStyle='#6d747b';
    g.beginPath();g.arc(cx,cy,30.5,A,B);g.stroke();
    g.beginPath();g.arc(cx,cy,1.5,A,B);g.stroke();
    g.lineWidth=1;g.strokeStyle='#9aa3ab';
    g.beginPath();g.arc(cx,cy,31.8,A,B);g.stroke();
    g.lineWidth=1.5;g.strokeStyle='#14181b';
    g.beginPath();g.arc(cx,cy,28.5,A,B);g.stroke();
    g.beginPath();g.arc(cx,cy,3.5,A,B);g.stroke();
    g.strokeStyle='#f2c01e';g.lineWidth=2.6;g.lineJoin='miter';g.lineCap='butt';g.globalAlpha=.95;
    for(let k=0;k<=3;k++){
      const th=t0+k;
      if(th<A-.05||th>B+.05)continue;
      g.save();
      g.translate(cx+16*Math.cos(th),cy+16*Math.sin(th));
      g.rotate(th+Math.PI/2);
      chevron(g);
      g.restore();
    }
    return c;
  }

  function sprite(cv,dir,ph){
    const key=(cv+1)*1000+dir*100+ph;
    let s=cache.get(key);
    if(!s){s=cv===0?straight(dir,ph):curve(dir,cv,ph);cache.set(key,s);}
    return s;
  }

  drawBelt=function(b,ghost=false){
    const sz=S*zoom,px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
    const ph=Math.floor(tick/ARROW_TICKS)%PH;
    const spr=sprite(beltCurve(b),b.dir,ph);
    const L=Math.round(px),T=Math.round(py),R=Math.round(px+sz),Bt=Math.round(py+sz),pp=Math.round(P*zoom);
    ctx.globalAlpha=ghost?.55:1;
    ctx.drawImage(spr,L-pp,T-pp,(R-L)+2*pp,(Bt-T)+2*pp);
    ctx.globalAlpha=1;
  };

  // Экранная позиция предмета на конвейере (на повороте — по дуге)
  window.beltItemPos=function(it,belt){
    const sz=S*zoom,cx=(it.x*S-camX)*zoom+sz/2,cy=(it.y*S-camY)*zoom+sz/2;
    const d=dirs[belt.dir],p=dirs[(belt.dir+1)%4];
    const off=it.lane?7:-7;
    const s=belt.type==='belt'?beltCurve(belt):0;
    let lx,ly;
    if(!s){lx=(it.progress-.5)*S;ly=off;}
    else{
      const th=Math.PI+it.progress*Math.PI/2,r=HALF-off*s;
      lx=HALF+r*Math.cos(th);
      ly=s*(HALF+r*Math.sin(th));
    }
    return [cx+(d[0]*lx+p[0]*ly)*zoom,cy+(d[1]*lx+p[1]*ly)*zoom];
  };
})();
