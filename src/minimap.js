// Мини-Factorio — мини-карта (радар 128×128 клеток вокруг камеры: мир слишком большой, чтобы показывать его целиком)
(function(){
  const N=128;
  const css=document.createElement('style');
  css.textContent=`
  #minimap{position:fixed;right:8px;top:76px;padding:4px;z-index:9}
  #minimap canvas{display:block;width:160px;height:auto;image-rendering:pixelated;border-radius:4px;cursor:pointer;touch-action:none}
  @media(max-width:1000px){#minimap canvas{width:110px}}`;
  document.head.appendChild(css);

  const box=document.createElement('div');
  box.id='minimap';box.className='panel';
  const cv=document.createElement('canvas');
  cv.width=N;cv.height=N;
  box.appendChild(cv);
  document.body.appendChild(box);
  const ctx=cv.getContext('2d');

  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const TERRAIN={water:rgb('#2f6f9f'),tree:rgb('#1f5a22'),ironOre:rgb('#8d9aa6'),copperOre:rgb('#d9884a'),coal:rgb('#1a1a1a')};
  const GRASS=rgb('#4f8a3a'),VOID=rgb('#101820');
  const BUILD={
    miner:'#f0b030',belt:'#ffd166',ubelt:'#ffd166',splitter:'#ffd166',inserter:'#d0d6da',
    pipe:'#4aa3d8',pump:'#4aa3d8',boiler:'#d9572a',turbine:'#b8d0dc',furnace:'#e08a4a',efurnace:'#e08a4a',
    assembler:'#8fb4c8',storage:'#b88442',pole:'#8a6038',lab:'#7ee787'
  };
  const BCOL={};for(const k in BUILD)BCOL[k]=rgb(BUILD[k]);
  const DEF=rgb('#cccccc'),UNDER=rgb('#9a6be0');

  let img=ctx.createImageData(N,N),lastBuild=-1e9,visible=true,ox=0,oy=0;

  function put(x,y,c){
    if(x<0||y<0||x>=N||y>=N)return;
    const i=(y*N+x)*4,d=img.data;
    d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;
  }
  function rebuild(){
    ox=Math.floor((camX+canvas.width/zoom/2)/S)-N/2;
    oy=Math.floor((camY+canvas.height/zoom/2)/S)-N/2;
    for(let y=0;y<N;y++){
      const row=grid[oy+y];
      for(let x=0;x<N;x++){
        const c=row&&row[ox+x];
        put(x,y,c?(TERRAIN[c.type]||GRASS):VOID);
      }
    }
    for(const u of underground)put(u.x-ox,u.y-oy,UNDER);
    for(const b of buildings){
      if(b.x>ox+N||b.y>oy+N||b.x+(b.w||1)<ox||b.y+(b.h||1)<oy)continue;
      const c=BCOL[b.type]||DEF;
      for(let dy=0;dy<(b.h||1);dy++)for(let dx=0;dx<(b.w||1);dx++)put(b.x+dx-ox,b.y+dy-oy,c);
    }
  }

  function frame(t){
    if(visible){
      if(t-lastBuild>500){rebuild();lastBuild=t;}
      ctx.putImageData(img,0,0);
      const vx=camX/S-ox,vy=camY/S-oy,vw=canvas.width/zoom/S,vh=canvas.height/zoom/S;
      ctx.strokeStyle='#ffffff';ctx.lineWidth=1;
      ctx.strokeRect(vx+.5,vy+.5,vw,vh);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  let drag=false;
  function go(e){
    const r=cv.getBoundingClientRect();
    const cx=ox+(e.clientX-r.left)/r.width*N;
    const cy=oy+(e.clientY-r.top)/r.height*N;
    camX=cx*S-canvas.width/zoom/2;
    camY=cy*S-canvas.height/zoom/2;
  }
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);drag=true;go(e);});
  cv.addEventListener('pointermove',e=>{if(drag)go(e);});
  ['pointerup','pointercancel'].forEach(ev=>cv.addEventListener(ev,()=>{drag=false;}));
  cv.addEventListener('contextmenu',e=>e.preventDefault());

  function toggle(){
    visible=!visible;
    box.style.display=visible?'block':'none';
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    const tg=e.target&&e.target.tagName;
    if(tg==='INPUT'||tg==='TEXTAREA')return;
    if(e.code==='KeyM')toggle();
  });
  const controls=document.getElementById('controls');
  if(controls){
    const b=document.createElement('button');
    b.textContent='🗺';b.title='Мини-карта (M)';
    b.onclick=toggle;
    controls.appendChild(b);
  }
})();
