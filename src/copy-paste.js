// Мини-Factorio — копирование и вставка области
(function(){
  const RESET={timer:0,held:null,buffer:null,bufCount:0,coal:0,fuel:0,burn:0,fluid:null,amount:0,packs:0,working:false,run:-999};
  let clip=null;

  const css=document.createElement('style');
  css.textContent=`
  #selBox.copy{border-color:#4aa3ff;background:rgba(60,140,255,.16)}
  #pastePrev{position:fixed;display:none;border:2px dashed #7ee787;background:rgba(126,231,135,.14);pointer-events:none;z-index:19;font-size:12px;color:#fff;padding:2px 4px}
  #pastePrev.warn{border-color:#ffb347;background:rgba(255,179,71,.14)}
  #cpToast{position:fixed;left:50%;top:70px;transform:translateX(-50%);background:rgba(10,20,30,.92);border:1px solid #7fd4ff;color:#e8f1ff;padding:6px 12px;border-radius:8px;font-size:13px;z-index:70;opacity:0;transition:opacity .25s;pointer-events:none}
  #hotbar .hb-tools{grid-template-columns:repeat(2,44px)}
  @media(max-width:1000px){#hotbar .hb-tools{grid-template-columns:repeat(2,34px)}}`;
  document.head.appendChild(css);

  const prev=document.createElement('div');prev.id='pastePrev';document.body.appendChild(prev);
  const toastEl=document.createElement('div');toastEl.id='cpToast';document.body.appendChild(toastEl);
  let toastTimer=null;
  function toast(msg){
    toastEl.textContent=msg;toastEl.style.opacity='1';
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{toastEl.style.opacity='0';},2500);
  }

  const tools=document.querySelector('#hotbar .hb-tools');
  function mkBtn(t,title,svg,fn){
    const b=document.createElement('button');
    b.className='sbtn';b.dataset.tool=t;b.title=title;b.innerHTML=svg;b.onclick=fn;
    tools.insertBefore(b,tools.lastElementChild);
  }
  mkBtn('copy','Копировать область',
    '<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="24" height="24" rx="5" fill="#1d4f8c" stroke="#6fb3ff" stroke-width="2"/><rect x="9" y="9" width="10" height="10" rx="2" fill="#cfe6ff" stroke="#0d2233" stroke-width="1.2"/><rect x="13" y="13" width="10" height="10" rx="2" fill="#8cc4ff" stroke="#0d2233" stroke-width="1.2"/></svg>',
    ()=>setTool('copy'));
  mkBtn('paste','Вставить область',
    '<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="24" height="24" rx="5" fill="#1f6b2c" stroke="#7ee787" stroke-width="2"/><rect x="9" y="8" width="14" height="17" rx="2" fill="#d7ffdc" stroke="#0d2a12" stroke-width="1.2"/><rect x="12" y="6" width="8" height="4" rx="1.5" fill="#8a6a3a" stroke="#0d2a12" stroke-width="1"/><path d="M12 15h8M12 19h8" stroke="#1f6b2c" stroke-width="1.6"/></svg>',
    ()=>{if(!clip){toast('Сначала скопируй область');return;}setTool('paste');});

  function tpl(b){
    const t=Object.assign({},b);
    for(const k in RESET)if(k in t)t[k]=RESET[k];
    if(t.inputs)t.inputs={};
    if(t.stored)t.stored={};
    delete t.partner;delete t.parts;
    return t;
  }
  const mk=b=>({x:b.x,y:b.y,w:b.w,h:b.h,tpl:tpl(b)});

  window.copyArea=function(){
    const r=takeSelection();if(!r)return;
    const inR=b=>b.x>=r.x0&&b.y>=r.y0&&b.x+b.w-1<=r.x1&&b.y+b.h-1<=r.y1;
    const entries=[],seen=new Set();
    for(const b of buildings){
      if(seen.has(b))continue;
      if(b.type==='splitter'&&b.parts){
        b.parts.forEach(p=>seen.add(p));
        if(b.parts.every(inR))entries.push({parts:b.parts.map(p=>({x:p.x,y:p.y,w:1,h:1,tpl:{type:'splitter',dir:p.dir}}))});
        continue;
      }
      if(b.type==='ubelt'){
        seen.add(b);
        const p=b.partner;
        if(p&&inR(b)&&inR(p)){seen.add(p);entries.push({parts:[mk(b),mk(p)]});}
        else if(inR(b)&&b.role==='in'){const m=mk(b);m.tpl.partner=null;entries.push({parts:[m]});}
        continue;
      }
      if(inR(b))entries.push({parts:[mk(b)]});
    }
    for(const u of underground){
      if(u.x>=r.x0&&u.x<=r.x1&&u.y>=r.y0&&u.y<=r.y1)entries.push({parts:[{x:u.x,y:u.y,w:1,h:1,tpl:{type:'__up'}}]});
    }
    if(!entries.length){toast('В области нечего копировать');return;}
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    entries.forEach(e=>e.parts.forEach(p=>{
      x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);
      x1=Math.max(x1,p.x+p.w-1);y1=Math.max(y1,p.y+p.h-1);
    }));
    entries.forEach(e=>e.parts.forEach(p=>{p.dx=p.x-x0;p.dy=p.y-y0;}));
    clip={entries,w:x1-x0+1,h:y1-y0+1,count:entries.length};
    toast('Скопировано объектов: '+entries.length+'. Кликни, чтобы вставить');
    setTool('paste');
  };

  function partOk(p,nx,ny){
    const t=p.tpl.type;
    if(t==='__up'){
      if(nx<0||ny<0||nx>=W||ny>=H)return false;
      return !undergroundAt(nx,ny)&&grid[ny][nx].type!=='tree';
    }
    let ore=0;
    for(let dy=0;dy<p.h;dy++)for(let dx=0;dx<p.w;dx++){
      const cx=nx+dx,cy=ny+dy;
      if(cx<0||cy<0||cx>=W||cy>=H)return false;
      if(buildingAt(cx,cy))return false;
      const g=grid[cy][cx].type;
      if(g==='tree')return false;
      if(t==='pump'){if(g!=='water')return false;}
      else if(g==='water')return false;
      if(oreTypes.includes(g))ore++;
    }
    if(t==='miner'&&ore<3)return false;
    return true;
  }
  function unlocked(e){
    const t=e.parts[0].tpl;
    if(t.type==='__up')return toolUnlocked('undergroundPipe');
    const k=toolOfBuilding(t);
    return !!k&&toolUnlocked(k);
  }
  function evaluate(ox,oy){
    ensureArea(ox-1,oy-1,ox+clip.w+1,oy+clip.h+1);
    let wood=res.wood;
    const ok=[];
    for(const e of clip.entries){
      if(!unlocked(e))continue;
      if(!e.parts.every(p=>partOk(p,ox+p.dx,oy+p.dy)))continue;
      if(e.parts[0].tpl.type==='pole'){if(wood<1)continue;wood--;}
      ok.push(e);
    }
    return {ok};
  }
  function build(p,ox,oy){
    const nb=Object.assign({},p.tpl);
    nb.x=ox+p.dx;nb.y=oy+p.dy;
    if(nb.inputs)nb.inputs={};
    if(nb.stored)nb.stored={};
    if(nb.type==='miner'){
      const cnt={};let best=nb.resource;
      for(let dy=0;dy<nb.h;dy++)for(let dx=0;dx<nb.w;dx++){
        const g=grid[nb.y+dy][nb.x+dx].type;
        if(oreTypes.includes(g))cnt[g]=(cnt[g]||0)+1;
      }
      let m=-1;for(const k of oreTypes)if((cnt[k]||0)>m){m=cnt[k]||0;best=k;}
      nb.resource=best;
    }
    return nb;
  }
  function place(e,ox,oy){
    const P=e.parts,t0=P[0].tpl.type;
    if(t0==='__up'){underground.push({x:ox+P[0].dx,y:oy+P[0].dy,fluid:null,amount:0});pipeDirty=true;return;}
    if(t0==='splitter'){
      const a={type:'splitter',x:ox+P[0].dx,y:oy+P[0].dy,dir:P[0].tpl.dir,buffer:null,side:0,parts:[]};
      const b={type:'splitter',x:ox+P[1].dx,y:oy+P[1].dy,dir:P[1].tpl.dir,buffer:null,side:0,parts:[]};
      a.parts=[a,b];b.parts=a.parts;
      addBuilding(a);addBuilding(b);
      return;
    }
    if(t0==='ubelt'&&P.length===2){
      const a=build(P[0],ox,oy),b=build(P[1],ox,oy);
      a.partner=b;b.partner=a;
      addBuilding(a);addBuilding(b);
      return;
    }
    const nb=build(P[0],ox,oy);
    if(nb.type==='ubelt')nb.partner=null;
    addBuilding(nb);
    if(nb.type==='pole')res.wood-=1;
  }

  window.pasteAt=function(cx,cy){
    if(!clip){toast('Сначала скопируй область');return;}
    const ox=cx-Math.floor(clip.w/2),oy=cy-Math.floor(clip.h/2);
    const r=evaluate(ox,oy);
    r.ok.forEach(e=>place(e,ox,oy));
    updateHUD();
    toast('Вставлено: '+r.ok.length+' из '+clip.count);
  };

  let lastKey='',lastRes=null;
  function frame(){
    if(tool==='paste'&&clip&&mouseX>=0&&mouseY>=0){
      const ox=mouseX-Math.floor(clip.w/2),oy=mouseY-Math.floor(clip.h/2);
      const key=ox+','+oy+','+buildings.length+','+clip.count;
      if(key!==lastKey){lastKey=key;lastRes=evaluate(ox,oy);}
      const r=canvas.getBoundingClientRect(),k=r.width/canvas.width;
      prev.style.left=(r.left+(ox*S-camX)*zoom*k)+'px';
      prev.style.top=(r.top+(oy*S-camY)*zoom*k)+'px';
      prev.style.width=(clip.w*S*zoom*k)+'px';
      prev.style.height=(clip.h*S*zoom*k)+'px';
      prev.textContent=lastRes.ok.length+' из '+clip.count;
      prev.classList.toggle('warn',lastRes.ok.length<clip.count);
      prev.style.display='block';
    }else{
      prev.style.display='none';
    }
    requestAnimationFrame(frame);
  }
  frame();

  const mm=document.createElement('script');
  mm.src='src/minimap.js';
  document.body.appendChild(mm);
})();
