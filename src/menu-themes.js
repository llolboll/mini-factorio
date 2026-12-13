// 6.19 — 10 стилей главного меню + живой фон (бегущий игрок / дроны за игроком / производство).
// Выбор: панель «🎨 Стиль» вверху слева на стартовом экране (‹ › — листать стили, список — фон). Выбор запоминается в браузере.
// Фон рисуется только пока открыт стартовый экран, во время игры анимация не работает и не тратит процессор.
// 6.19.1: фон-производство крупнее (масштаб 1.4) и машин на линиях больше.
(function(){
'use strict';
const start=document.getElementById('startScreen');
if(!start||!document.getElementById('mfMenu'))return;
const LS=(function(){try{return window.localStorage;}catch(e){return null;}})();
const get=(k,d)=>{try{const v=LS&&LS.getItem(k);return v==null?d:v;}catch(e){return d;}};
const set=(k,v)=>{try{LS&&LS.setItem(k,v);}catch(e){}};

const STYLES=[
 'Классика','Верхние вкладки','Панель справа','Плитки','Узкая рейка','Стекло','Неон','Терминал','Чертёж','Завод'
];
const BGS=[['factory','🏭 Производство'],['runner','🏃 Игрок бежит'],['drones','🚁 Дроны за игроком'],['off','⛔ Без фона']];
let sId=Math.min(10,Math.max(1,parseInt(get('mf-menu-style','1'),10)||1));
let bg=get('mf-menu-bg','factory');
if(!BGS.some(b=>b[0]===bg))bg='factory';

// ——— CSS стилей ———
const P='#startScreen[data-mfs="';
function skin(n,o){
  const s=P+n+'"] ';
  return s+'.mfcard,'+s+'#worldBox,'+s+'#mfGenInline,'+s+'.mfcloud>*{background:'+o.card+'!important;border:'+o.bd+'!important;border-radius:'+o.r+'px!important;'+(o.cx||'')+'}'+
   s+'#mfNav button{background:'+o.btn+';border:'+o.bbd+';border-radius:'+o.br+'px;color:'+o.tx+';'+(o.bx||'')+'}'+
   s+'#mfNav button:hover{background:'+o.hov+';border-color:'+o.ac+'}'+
   s+'#mfNav button.on{background:'+o.on+';border-color:'+o.ac+';color:'+(o.ontx||'#fff')+';box-shadow:'+(o.glow||'none')+'}'+
   s+'#mfNav button.play{background:'+o.play+';border-color:'+o.ac+';color:'+(o.ptx||'#fff')+'}'+
   s+'.mfcard h3,'+s+'.wb-head,'+s+'.mfhero .nm{color:'+o.ac+'}'+
   s+'.mftile,'+s+'.mfrec,'+s+'.wb-card{background:'+o.tile+'!important;border:'+o.tbd+'!important;border-radius:'+Math.max(2,o.br)+'px!important;color:'+o.tx+'}'+
   s+'.mfbig{background:'+o.play+';color:'+(o.ptx||'#fff')+';border-radius:'+o.br+'px;'+(o.bigx||'')+'}'+
   s+'h1{color:'+o.ac+'!important;'+(o.h1||'')+'}'+
   (o.font?s+'*{font-family:'+o.font+'!important}':'')+
   (o.extra||'');
}
let css=
'#mfBg{position:fixed!important;inset:0;width:100%!important;height:100%!important;z-index:0;pointer-events:none;display:block}'+
'#startScreen>*{z-index:1}#startScreen>#mfBg{z-index:0}'+
'#mfStyleBar{position:fixed!important;top:8px;left:8px;z-index:150!important;display:flex;gap:5px;align-items:center;padding:5px 8px;border-radius:10px;background:rgba(6,14,22,.82);border:1px solid #33566e;font:12px Arial,sans-serif;color:#cfe3f2}'+
'#mfStyleBar button{border:none;border-radius:6px;padding:4px 9px;font-size:14px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer}'+
'#mfStyleBar button:hover{background:rgba(255,255,255,.28)}'+
'#mfStyleBar select{background:#0b141c;color:#fff;border:1px solid #33566e;border-radius:6px;padding:3px;font-size:12px}'+
'#mfStyleBar b{min-width:120px;text-align:center;color:#ffd166}'+
P+'2"] #mfMenu,'+P+'4"] #mfMenu{flex-direction:column}'+
P+'2"] #mfNav,'+P+'4"] #mfNav{width:100%;flex-direction:row;flex-wrap:wrap;position:static}'+
P+'2"] #mfViews,'+P+'4"] #mfViews{width:100%;flex:none}'+
P+'2"] #mfNav button{flex:1 1 130px;text-align:center}'+
P+'2"] #mfNav .sub,'+P+'4"] #mfNav .sub{display:none}'+
P+'3"] #mfMenu{flex-direction:row-reverse}'+
P+'4"] #mfNav{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}'+
P+'4"] #mfNav button{padding:24px 10px;font-size:17px;text-align:center}'+
P+'5"] #mfNav{width:58px}'+
P+'5"] #mfNav button{width:58px;padding:12px 6px;font-size:24px;overflow:hidden;white-space:nowrap;text-overflow:clip;text-align:center}'+
P+'5"] #mfNav .sub{display:none}'+
'@media(max-width:760px){'+P+'3"] #mfMenu{flex-direction:column}'+P+'5"] #mfNav{width:100%}'+P+'5"] #mfNav button{width:auto;flex:1}}';
css+=skin(1,{card:'rgba(10,20,30,.82)',bd:'1px solid #33566e',r:14,btn:'rgba(18,32,45,.88)',bbd:'1px solid #33566e',br:12,tx:'#cfe3f2',hov:'#22394d',ac:'#7fd4ff',on:'linear-gradient(180deg,#1b8bc4,#0b5a85)',play:'linear-gradient(180deg,#38a640,#237a2a)',tile:'#1b2c3a',tbd:'1px solid #33566e'});
css+=skin(2,{card:'rgba(10,20,30,.82)',bd:'1px solid #33566e',r:10,btn:'rgba(18,32,45,.88)',bbd:'1px solid #33566e',br:10,tx:'#cfe3f2',hov:'#22394d',ac:'#7fd4ff',on:'linear-gradient(180deg,#1b8bc4,#0b5a85)',play:'linear-gradient(180deg,#38a640,#237a2a)',tile:'#1b2c3a',tbd:'1px solid #33566e'});
css+=skin(3,{card:'rgba(14,22,34,.86)',bd:'1px solid #4a5f78',r:14,btn:'rgba(20,32,48,.9)',bbd:'1px solid #4a5f78',br:12,tx:'#d6e4f2',hov:'#2a3f58',ac:'#9ab8ff',on:'linear-gradient(180deg,#4466cc,#2a3f8a)',play:'linear-gradient(180deg,#38a640,#237a2a)',tile:'#1c2a3c',tbd:'1px solid #4a5f78'});
css+=skin(4,{card:'rgba(12,24,20,.84)',bd:'1px solid #3a6a55',r:18,btn:'rgba(18,40,32,.9)',bbd:'2px solid #3a6a55',br:18,tx:'#d4f0e2',hov:'#255040',ac:'#7ee7b0',on:'linear-gradient(180deg,#2aa378,#176a4e)',play:'linear-gradient(180deg,#38a640,#237a2a)',tile:'#173226',tbd:'1px solid #3a6a55'});
css+=skin(5,{card:'rgba(10,20,30,.82)',bd:'1px solid #33566e',r:12,btn:'rgba(18,32,45,.88)',bbd:'1px solid #33566e',br:14,tx:'#cfe3f2',hov:'#22394d',ac:'#7fd4ff',on:'linear-gradient(180deg,#1b8bc4,#0b5a85)',play:'linear-gradient(180deg,#38a640,#237a2a)',tile:'#1b2c3a',tbd:'1px solid #33566e'});
css+=skin(6,{card:'rgba(255,255,255,.08)',bd:'1px solid rgba(255,255,255,.28)',r:22,cx:'backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 8px 32px rgba(0,0,0,.35)',btn:'rgba(255,255,255,.1)',bbd:'1px solid rgba(255,255,255,.3)',br:16,tx:'#fff',hov:'rgba(255,255,255,.22)',ac:'#cfe9ff',bx:'backdrop-filter:blur(8px)',on:'rgba(120,190,255,.45)',play:'rgba(80,220,120,.55)',tile:'rgba(255,255,255,.1)',tbd:'1px solid rgba(255,255,255,.25)'});
css+=skin(7,{card:'rgba(5,6,20,.88)',bd:'1px solid #ff2fd0',r:6,cx:'box-shadow:0 0 14px rgba(255,47,208,.45),inset 0 0 12px rgba(0,229,255,.15)',btn:'rgba(5,6,20,.9)',bbd:'1px solid #00e5ff',br:4,tx:'#aef6ff',hov:'#12123a',ac:'#00e5ff',bx:'text-transform:uppercase;letter-spacing:1px;box-shadow:0 0 8px rgba(0,229,255,.35)',on:'linear-gradient(90deg,#ff2fd0,#7a2fff)',glow:'0 0 18px #ff2fd0',play:'linear-gradient(90deg,#00e5ff,#2f7aff)',ptx:'#001018',tile:'#0a0a28',tbd:'1px solid #ff2fd0',h1:'text-shadow:0 0 14px #00e5ff,0 0 28px #ff2fd0!important'});
css+=skin(8,{card:'rgba(0,10,0,.9)',bd:'1px solid #1fdd3a',r:0,btn:'rgba(0,12,0,.92)',bbd:'1px solid #1fdd3a',br:0,tx:'#40ff60',hov:'#042204',ac:'#40ff60',bx:'font-family:Consolas,monospace',on:'#0b3a12',ontx:'#9dffb0',play:'#0b5a1a',tile:'#031203',tbd:'1px solid #1fdd3a',font:'Consolas,"Courier New",monospace',extra:P+'8"] #mfNav button::before{content:"> "}'+P+'8"] h1::after{content:"_";animation:mfblink 1s steps(1) infinite}@keyframes mfblink{50%{opacity:0}}'});
css+=skin(9,{card:'rgba(13,59,102,.82)',bd:'2px dashed #d6ecff',r:2,cx:'background-image:linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)!important;background-size:20px 20px',btn:'rgba(13,59,102,.85)',bbd:'1px dashed #d6ecff',br:2,tx:'#eaf5ff',hov:'#17528a',ac:'#ffffff',on:'#2a7bc4',play:'#1d9a5a',tile:'rgba(13,59,102,.8)',tbd:'1px dashed #d6ecff'});
css+=skin(10,{card:'linear-gradient(180deg,#34302b,#24211d)',bd:'2px solid #d98324',r:4,cx:'box-shadow:inset 0 0 0 2px #111,0 3px 10px rgba(0,0,0,.5)',btn:'linear-gradient(180deg,#3b3631,#26231f)',bbd:'2px solid #6d5a44',br:4,tx:'#f0e2cf',hov:'#4a4238',ac:'#ffae3a',on:'linear-gradient(180deg,#e6902a,#a85f10)',ontx:'#1b1208',play:'linear-gradient(180deg,#6cbf3c,#3f8a1c)',ptx:'#0d1a06',tile:'#2d2a26',tbd:'2px solid #6d5a44',h1:'text-shadow:2px 2px 0 #000!important',extra:P+'10"] #mfMenu{padding-top:10px;background:repeating-linear-gradient(135deg,#d98324 0 14px,#111 14px 28px);background-size:100% 6px;background-repeat:no-repeat}'});
const st=document.createElement('style');st.id='mfThemeCss';st.textContent=css;document.head.appendChild(st);

// ——— панель выбора ———
const bar=document.createElement('div');bar.id='mfStyleBar';
const prev=document.createElement('button');prev.textContent='‹';
const nxt=document.createElement('button');nxt.textContent='›';
const lab=document.createElement('b');
const sel=document.createElement('select');
BGS.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;sel.appendChild(o);});
const ic=document.createElement('span');ic.textContent='🎨';
bar.append(ic,prev,lab,nxt,sel);
start.appendChild(bar);
['mousedown','touchstart','pointerdown'].forEach(ev=>bar.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
function applyStyle(n){
  sId=((n-1+STYLES.length)%STYLES.length)+1;
  start.setAttribute('data-mfs',String(sId));
  lab.textContent=sId+'/10 · '+STYLES[sId-1];
  set('mf-menu-style',String(sId));
}
prev.onclick=()=>applyStyle(sId-1);
nxt.onclick=()=>applyStyle(sId+1);
sel.value=bg;
sel.onchange=()=>{bg=sel.value;set('mf-menu-bg',bg);resetScene();};
applyStyle(sId);

// ——— фон ———
const cv=document.createElement('canvas');cv.id='mfBg';
start.insertBefore(cv,start.firstChild);
const g=cv.getContext('2d');
let W=0,H=0;
function rs(){W=cv.width=Math.max(320,Math.ceil(innerWidth*0.75));H=cv.height=Math.max(240,Math.ceil(innerHeight*0.75));}
rs();addEventListener('resize',rs);
function rnd(i,j,s){let h=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,2147483647))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296;}
const C=120;
const ORE=['#7d8a99','#c8733f','#2a2c2e','#9aa0a6'];
let t0=performance.now(),last=t0,drones=[],dust=[],smoke=[];
function resetScene(){drones=[];dust=[];smoke=[];t0=performance.now();last=t0;}

function ground(cx,cy){
  g.fillStyle='#0a1520';g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(120,170,210,.07)';g.lineWidth=1;
  const s=40,ox=-((cx%s)+s)%s,oy=-((cy%s)+s)%s;
  g.beginPath();
  for(let x=ox;x<W;x+=s){g.moveTo(x,0);g.lineTo(x,H);}
  for(let y=oy;y<H;y+=s){g.moveTo(0,y);g.lineTo(W,y);}
  g.stroke();
}
function belt(y,cx,t,speed,dirv,seed,col){
  g.fillStyle='#262e35';g.fillRect(0,y-9,W,18);
  g.fillStyle='#14191d';g.fillRect(0,y-9,W,2);g.fillRect(0,y+7,W,2);
  const sp=28,off=((t*speed*dirv)%sp+sp)%sp;
  g.fillStyle='rgba(255,179,71,.55)';
  for(let x=-sp+off-((cx%sp)+sp)%sp;x<W;x+=sp){g.fillRect(x,y-1,6,2);}
  const gap=64,off2=((t*speed*dirv+seed*17)%gap+gap)%gap;
  for(let x=-gap+off2;x<W;x+=gap){
    g.fillStyle=col;g.fillRect(x,y-5,10,10);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x,y-5,10,3);
  }
}
function gear(x,y,r,a,col){
  g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;
  for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.fillRect(-2,-r-3,4,6);}
  g.beginPath();g.arc(0,0,r,0,7);g.fill();g.fillStyle='#10202c';g.beginPath();g.arc(0,0,r*0.4,0,7);g.fill();g.restore();
}
function machine(kind,x,y,t,seed){
  if(kind===0){
    g.fillStyle='#55606a';g.fillRect(x-24,y-24,48,48);g.fillStyle='#2a3239';g.fillRect(x-18,y-18,36,14);
    g.fillStyle=(Math.sin(t*5+seed)>0)?'#f0b030':'#7a5a18';g.fillRect(x-12,y-14,6,6);g.fillRect(x+6,y-14,6,6);
    g.fillStyle='#f0a020';g.beginPath();g.moveTo(x-8,y);g.lineTo(x+8,y);g.lineTo(x,y+16+Math.sin(t*8+seed)*3);g.fill();
  }else if(kind===1){
    g.fillStyle='#8a7a66';g.fillRect(x-20,y-20,40,40);g.fillStyle='#1b110a';g.fillRect(x-12,y-2,24,18);
    const f=0.6+0.4*Math.sin(t*9+seed);g.fillStyle='rgba(255,138,31,'+f.toFixed(2)+')';g.beginPath();g.arc(x,y+8,7*f+2,0,7);g.fill();
    if(Math.random()<0.04)smoke.push({x:x+10,y:y-22,vx:6+Math.random()*6,vy:-18-Math.random()*8,a:0.5,r:5});
  }else if(kind===2){
    g.fillStyle='#4c6a7e';g.fillRect(x-28,y-28,56,56);gear(x-8,y-4,12,t*1.6+seed,'#a7c0cf');gear(x+12,y+10,8,-t*2.4+seed,'#c6d8e3');
    g.fillStyle=(Math.sin(t*3+seed)>-0.3)?'#52e07a':'#1d4a2c';g.fillRect(x+16,y-24,6,6);
  }else if(kind===3){
    g.fillStyle='#355248';g.fillRect(x-26,y-26,52,52);g.fillStyle='#17242e';g.beginPath();g.moveTo(x-6,y-18);g.lineTo(x+6,y-18);g.lineTo(x+6,y-6);g.lineTo(x+18,y+14);g.lineTo(x-18,y+14);g.lineTo(x-6,y-6);g.fill();
    g.fillStyle='#7ee787';g.fillRect(x-14,y+6,28,8);
    g.fillStyle='rgba(126,231,135,.8)';for(let i=0;i<3;i++){const p=(t*0.8+i/3+seed)%1;g.beginPath();g.arc(x-6+i*6,y+6-p*22,2.2*(1-p)+0.6,0,7);g.fill();}
  }else{
    g.fillStyle='#b88442';g.fillRect(x-16,y-16,32,32);g.strokeStyle='#3e2810';g.strokeRect(x-16,y-16,32,32);g.beginPath();g.moveTo(x-16,y);g.lineTo(x+16,y);g.stroke();
  }
}
function inserter(x,y,dir,t,seed){
  const a=Math.sin(t*3+seed)*0.6;
  g.strokeStyle='#cfd5da';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*14,y+dir*Math.cos(a)*14);g.stroke();
  g.fillStyle='#ffb347';g.beginPath();g.arc(x,y,3.5,0,7);g.fill();g.lineWidth=1;
}
function pole(x,y,t,seed){
  g.strokeStyle='#6b4a2b';g.lineWidth=4;g.beginPath();g.moveTo(x,y+10);g.lineTo(x,y-14);g.stroke();
  g.strokeStyle='#8a6038';g.lineWidth=3;g.beginPath();g.moveTo(x-9,y-12);g.lineTo(x+9,y-12);g.stroke();g.lineWidth=1;
  g.fillStyle=(Math.sin(t*4+seed)>0)?'#ffd166':'#6a5a2a';g.beginPath();g.arc(x,y-16,2.5,0,7);g.fill();
}
function drawSmoke(dt){
  for(let i=smoke.length-1;i>=0;i--){const s=smoke[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=7*dt;s.a-=0.35*dt;if(s.a<=0){smoke.splice(i,1);continue;}
    g.fillStyle='rgba(200,210,220,'+(s.a*0.5).toFixed(2)+')';g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();}
  if(smoke.length>120)smoke.splice(0,smoke.length-120);
}
function pipe(x0,y0,x1,y1,t){
  g.strokeStyle='#1b3a50';g.lineWidth=9;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.strokeStyle='#4aa3d8';g.lineWidth=5;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  g.strokeStyle='rgba(191,232,255,.7)';g.lineWidth=2;g.setLineDash([6,14]);g.lineDashOffset=-t*30;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.setLineDash([]);g.lineWidth=1;
}

// завод: пояс конвейеров с машинами, камера медленно плывёт вправо
function sceneFactoryRaw(t,dt){
  const camx=t*26,camy=Math.sin(t*0.05)*30;
  ground(camx,camy);
  const rowH=190;
  const j0=Math.floor(camy/rowH)-1,j1=j0+Math.ceil(H/rowH)+2;
  for(let j=j0;j<=j1;j++){
    const by=j*rowH+100-camy+60;
    const colr=ORE[Math.floor(rnd(j,0,5)*4)%4];
    belt(by,camx,t,52,(j%2===0)?1:-1,j,colr);
    const i0=Math.floor(camx/C)-1,i1=i0+Math.ceil(W/C)+2;
    for(let i=i0;i<=i1;i++){
      const r=rnd(i,j,11);
      if(r<0.5){
        const above=rnd(i,j,12)<0.5,kind=Math.floor(rnd(i,j,13)*5);
        const mx=i*C+C/2-camx,my=by+(above?-56:56);
        inserter(mx,by+(above?-14:14),above?-1:1,t,i+j);
        machine(kind,mx,my,t,i*3+j);
      }else if(r<0.62){
        pole(i*C+C/2-camx,by+(rnd(i,j,14)<0.5?-34:34),t,i+j);
      }
    }
  }
  const i0=Math.floor(camx/360)-1;
  for(let i=i0;i<i0+Math.ceil(W/360)+3;i++){
    if(rnd(i,0,21)<0.6){const x=i*360+170-camx;pipe(x,-10,x,H+10,t);}
  }
  drawSmoke(dt);
}
function sceneFactory(t,dt){
  const SC=1.4,W0=W,H0=H;
  W=Math.ceil(W0/SC);H=Math.ceil(H0/SC);
  g.save();g.scale(SC,SC);
  try{sceneFactoryRaw(t,dt);}finally{g.restore();W=W0;H=H0;}
}

// мир-прогулка: камера едет по диагонали, мелкие объекты проплывают
function sceneWorld(t,dt,withDrones){
  const sp=70,dx=0.94,dy=0.34,camx=t*sp*dx,camy=t*sp*dy;
  ground(camx,camy);
  const i0=Math.floor(camx/C)-1,i1=i0+Math.ceil(W/C)+2,j0=Math.floor(camy/C)-1,j1=j0+Math.ceil(H/C)+2;
  for(let j=j0;j<=j1;j++){
    if(rnd(0,j,7)<0.2){
      belt(j*C+60-camy,camx,t,40,(j%2===0)?1:-1,j,ORE[Math.floor(rnd(0,j,8)*4)%4]);
    }
  }
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const r=rnd(i,j,3),x=i*C+C/2-camx,y=j*C+C/2-camy;
    if(r<0.12){
      const col=ORE[Math.floor(rnd(i,j,4)*4)%4];
      for(let k=0;k<14;k++){g.fillStyle=col;const a=rnd(i,j,20+k)*6.28,d=rnd(i,j,40+k)*34;g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*0.8,3+rnd(i,j,60+k)*4,0,7);g.fill();}
    }else if(r<0.24){
      for(let k=0;k<5;k++){const a=rnd(i,j,70+k)*6.28,d=rnd(i,j,80+k)*30;const tx=x+Math.cos(a)*d,ty=y+Math.sin(a)*d*0.8;g.fillStyle='#16341c';g.beginPath();g.arc(tx+2,ty+3,10,0,7);g.fill();g.fillStyle='#2e6b34';g.beginPath();g.arc(tx,ty,9,0,7);g.fill();g.fillStyle='#3f8a46';g.beginPath();g.arc(tx-3,ty-3,4,0,7);g.fill();}
    }else if(r<0.29){ machine(Math.floor(rnd(i,j,5)*5),x,y,t,i+j); }
    else if(r<0.33){ pole(x,y,t,i+j); }
  }
  drawSmoke(dt);
  const px=W*0.42,py=H*0.56,ang=Math.atan2(dy,dx);
  if(Math.random()<dt*14)dust.push({x:px-Math.cos(ang)*8+(Math.random()-0.5)*6,y:py+10+(Math.random()-0.5)*4,a:0.45,r:2+Math.random()*2});
  for(let i=dust.length-1;i>=0;i--){const d=dust[i];d.x-=dx*sp*dt;d.y-=dy*sp*dt;d.a-=dt*1.1;d.r+=dt*6;if(d.a<=0){dust.splice(i,1);continue;}g.fillStyle='rgba(200,180,150,'+d.a.toFixed(2)+')';g.beginPath();g.arc(d.x,d.y,d.r,0,7);g.fill();}
  const step=t*11;
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(px,py+14,13,5,0,0,7);g.fill();
  g.strokeStyle='#2c3a47';g.lineWidth=4;g.lineCap='round';
  g.beginPath();g.moveTo(px-3,py+4);g.lineTo(px-3+Math.sin(step)*6,py+14);g.moveTo(px+3,py+4);g.lineTo(px+3-Math.sin(step)*6,py+14);g.stroke();
  g.fillStyle='#d6a62a';g.fillRect(px-9,py-12+Math.abs(Math.sin(step))*-1.5,18,18);
  g.fillStyle='#4a7bd0';g.fillRect(px-7,py-10+Math.abs(Math.sin(step))*-1.5,14,14);
  g.fillStyle='#f2d6b0';g.beginPath();g.arc(px,py-16+Math.abs(Math.sin(step))*-1.5,6.5,0,7);g.fill();
  g.fillStyle='#ffb347';g.beginPath();g.arc(px,py-19+Math.abs(Math.sin(step))*-1.5,6.5,Math.PI,0);g.fill();
  g.strokeStyle='#8a949d';g.lineWidth=3;g.beginPath();g.moveTo(px+8,py-4);g.lineTo(px+8+Math.cos(ang)*12,py-4+Math.sin(ang)*8+Math.sin(step)*2);g.stroke();g.lineWidth=1;
  if(withDrones){
    if(!drones.length)for(let k=0;k<4;k++)drones.push({x:px-60-k*30,y:py-40,vx:0,vy:0,ph:k*1.7});
    drones.forEach((d,k)=>{
      const a=t*0.9+k*Math.PI/2,tx=px-34+Math.cos(a)*(46+k*8),ty=py-34+Math.sin(a)*(30+k*5);
      d.vx+=(tx-d.x)*5*dt;d.vy+=(ty-d.y)*5*dt;d.vx*=Math.pow(0.02,dt);d.vy*=Math.pow(0.02,dt);
      d.x+=d.vx*dt;d.y+=d.vy*dt;
      const bob=Math.sin(t*4+d.ph)*2.5;
      g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(d.x,d.y+26,9,3.5,0,0,7);g.fill();
      g.fillStyle='rgba(127,212,255,.12)';g.beginPath();g.moveTo(d.x,d.y+bob);g.lineTo(d.x-10,d.y+26);g.lineTo(d.x+10,d.y+26);g.fill();
      g.strokeStyle='#5a6772';g.lineWidth=2;g.beginPath();g.moveTo(d.x-11,d.y+bob-8);g.lineTo(d.x+11,d.y+bob+8);g.moveTo(d.x+11,d.y+bob-8);g.lineTo(d.x-11,d.y+bob+8);g.stroke();
      const sp2=t*60+d.ph;
      [[-11,-8],[11,-8],[-11,8],[11,8]].forEach(([ox,oy],q)=>{g.save();g.translate(d.x+ox,d.y+bob+oy);g.rotate(sp2*(q%2?1:-1));g.strokeStyle='rgba(220,235,245,.8)';g.lineWidth=1.6;g.beginPath();g.moveTo(-6,0);g.lineTo(6,0);g.stroke();g.restore();});
      g.fillStyle='#3d86b3';g.beginPath();g.arc(d.x,d.y+bob,6,0,7);g.fill();g.fillStyle='#bfe8ff';g.beginPath();g.arc(d.x-1.5,d.y+bob-1.5,2.2,0,7);g.fill();
      g.fillStyle=(Math.sin(t*6+d.ph)>0)?'#ff5a5a':'#5a1a1a';g.beginPath();g.arc(d.x+4,d.y+bob+3,1.6,0,7);g.fill();
      if(k%2===0){g.fillStyle=ORE[k%4];g.fillRect(d.x-3,d.y+bob+7,6,6);}
    });
  }
}

function frame(now){
  requestAnimationFrame(frame);
  if(bg==='off'||document.hidden)return;
  if(getComputedStyle(start).display==='none')return;
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  const t=(now-t0)/1000;
  try{
    if(bg==='factory')sceneFactory(t,dt);
    else sceneWorld(t,dt,bg==='drones');
  }catch(e){console.warn('6.19 фон:',e);bg='off';}
}
sel.addEventListener('change',()=>{if(bg==='off'){g.clearRect(0,0,W,H);}});
requestAnimationFrame(frame);
window.__mfMenuTheme={applyStyle,setBg:v=>{bg=v;sel.value=v;set('mf-menu-bg',v);resetScene();},styles:STYLES};
})();
