// Мини-Factorio — мини-карта
(function(){
  const css=document.createElement('style');
  css.textContent=`
  #minimap{position:fixed;right:8px;top:76px;padding:4px;z-index:9}
  #minimap canvas{display:block;width:160px;height:auto;image-rendering:pixelated;border-radius:4px;cursor:pointer;touch-action:none}
  @media(max-width:1000px){#minimap canvas{width:110px}}`;
  document.head.appendChild(css);

  const box=document.createElement('div');
  box.id='minimap';box.className='panel';
  const cv=document.createElement('canvas');
  box.appendChild(cv);
  document.body.appendChild(box);
  const ctx=cv.getContext('2d');

  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const TERRAIN={water:rgb('#2f6f9f'),tree:rgb('#1f5a22'),ironOre:rgb('#8d9aa6'),copperOre:rgb('#d9884a'),coal:rgb('#1a1a1a')};
  const GRASS=rgb('#4f8a3a');
  const BUILD={
    miner:'#f0b030',belt:'#ffd166',ubelt:'#ffd166',splitter:'#ffd166',inserter:'#d0d6da',
    pipe:'#4aa3d8',pump:'#4aa3d8',boiler:'#d9572a',turbine:'#b8d0dc',furnace:'#e08a4a',efurnace:'#e08a4a',
    assembler:'#8fb4c8',storage:'#b88442',pole:'#8a6038',lab:'#7ee787'
  };
  const BCOL={};for(const k in BUILD)BCOL[k]=rgb(BUILD[k]);
  const DEF=rgb('#cccccc'),UNDER=rgb('#9a6be0');

  let img=null,lastBuild=-1e9,visible=true;

  function ready(){
    return typeof grid!=='undefined'&&grid&&grid.length&&grid[0]&&typeof W==='number'&&typeof H==='number';
  }
  function put(x,y,c){
    if(x<0||y<0||x>=W||y>=H)return;
    const i=(y*W+x)*4,d=img.data;
    d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;
  }
  function rebuild(){
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;img=null;}
    if(!img)img=ctx.createImageData(W,H);
    for(let y=0;y<H;y++){
      const row=grid[y];
      for(let x=0;x<W;x++){
        const t=row[x]&&row[x].type;
        put(x,y,TERRAIN[t]||GRASS);
      }
    }
    for(const u of underground)put(u.x,u.y,UNDER);
    for(const b of buildings){
      const c=BCOL[b.type]||DEF;
      for(let dy=0;dy<(b.h||1);dy++)for(let dx=0;dx<(b.w||1);dx++)put(b.x+dx,b.y+dy,c);
    }
  }

  function frame(t){
    if(visible&&ready()){
      if(!img||t-lastBuild>500){rebuild();lastBuild=t;}
      ctx.putImageData(img,0,0);
      const vx=camX/S,vy=camY/S,vw=canvas.width/zoom/S,vh=canvas.height/zoom/S;
      ctx.strokeStyle='#ffffff';ctx.lineWidth=1;
      ctx.strokeRect(vx+.5,vy+.5,vw,vh);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  let drag=false;
  function go(e){
    const r=cv.getBoundingClientRect();
    const cx=(e.clientX-r.left)/r.width*W;
    const cy=(e.clientY-r.top)/r.height*H;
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
