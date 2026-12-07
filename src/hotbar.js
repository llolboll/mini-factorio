// Мини-Factorio — настраиваемая панель быстрого доступа (hotbar)
(function(){
  const ROWS=2,COLS=10,KEY='mini-factorio-hotbar-v1';
  const side=document.getElementById('sidebar');
  const all=[...side.querySelectorAll('.sbtn')];
  const decon=all.find(b=>b.dataset.tool==='deconstruct');
  const items=all.filter(b=>b!==decon);
  const meta={};
  items.forEach(b=>{
    meta[b.dataset.tool]={svg:b.querySelector('svg').outerHTML,name:b.querySelector('.tip').textContent};
  });
  const toolIds=Object.keys(meta);

  // Исправление зависания при завершении исследования: старая updateLocks (ui-base.js) падала на кнопках без подсказки .tip
  // (слоты панели, кнопки копирования/вставки), ошибка обрывала игровой цикл.
  updateLocks=function(){
    document.querySelectorAll('.sbtn').forEach(b=>{
      const t=b.dataset.tool;
      if(!t)return;
      const locked=!toolUnlocked(t);
      b.classList.toggle('locked',locked);
      const tip=b.querySelector('.tip');
      if(tip){
        if(!tip.dataset.n)tip.dataset.n=tip.textContent;
        tip.textContent=tip.dataset.n+(locked?' 🔒 нужно исследование':'');
      }
    });
  };
  // Защита: если в одном кадре возникла ошибка, игра не останавливается навсегда, а выводит ошибку в консоль.
  const _frame=frame;
  frame=function(now){
    try{_frame(now);}
    catch(e){console.error(e);requestAnimationFrame(frame);}
  };

  function defaults(){
    const l=[];
    for(let r=0;r<ROWS;r++){
      l.push([]);
      for(let c=0;c<COLS;c++)l[r].push(toolIds[r*COLS+c]||null);
    }
    return l;
  }
  function load(){
    try{
      const s=JSON.parse(localStorage.getItem(KEY));
      if(Array.isArray(s)&&s.length===ROWS){
        return s.map(row=>Array.from({length:COLS},(_,i)=>(row&&meta[row[i]])?row[i]:null));
      }
    }catch(e){}
    return defaults();
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(layout));}catch(e){}}
  let layout=load();

  const css=document.createElement('style');
  css.textContent=`
  #sidebar{display:none!important}
  #hotbar{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);display:flex;gap:8px;padding:6px;z-index:10;align-items:stretch}
  #hotbar .hb-rows{display:flex;flex-direction:column;gap:5px}
  #hotbar .hb-row{display:flex;gap:4px;align-items:center}
  #hotbar .hb-num{width:14px;text-align:center;font-size:12px;color:#ffd166}
  #hotbar .hslot{position:relative;width:44px;height:44px;flex:none}
  #hotbar .hslot.empty{background:rgba(255,255,255,.04);border:1px dashed rgba(127,163,184,.35)}
  #hotbar .hslot .hk{position:absolute;left:3px;top:1px;font-size:10px;color:#9fb8c9;pointer-events:none}
  #hotbar .hb-tools{display:grid;grid-template-columns:44px;gap:5px;align-content:center;border-left:1px solid rgba(127,163,184,.25);padding-left:8px}
  #hotbar .hb-tool{width:44px;height:44px;border-radius:8px;border:1px solid transparent;background:rgba(255,255,255,.08);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  #hotbar .hb-tool:hover{background:rgba(255,255,255,.17)}
  #hotbar .hb-tool svg{width:30px;height:30px}
  #hbCatalog{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;flex-direction:column;gap:8px;width:min(520px,94vw);max-height:80vh;overflow:auto;padding:14px;z-index:60;background:#12202b;border:2px solid #7fd4ff;border-radius:14px;box-shadow:0 0 0 100vmax rgba(3,10,16,.6)}
  #hbCatalog.open{display:flex}
  #hbCatalog h3{color:#7fd4ff;font-size:15px}
  #hbCatalog .hb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px}
  #hbCatalog .cbtn{display:flex;flex-direction:column;align-items:center;gap:3px;background:rgba(255,255,255,.08);border:1px solid transparent;border-radius:8px;color:#e8f1ff;font-size:11px;padding:6px 4px;cursor:pointer}
  #hbCatalog .cbtn:hover{background:rgba(255,255,255,.18);border-color:#7fd4ff}
  #hbCatalog .cbtn svg{width:30px;height:30px}
  #hbCatalog .cbtn.locked{opacity:.4}
  #hbCatalog .hb-actions{display:flex;gap:8px}
  @media(max-width:1000px){
    #hotbar{bottom:8px}
    #hotbar .hslot,#hotbar .hb-tool{width:34px;height:34px}
    #hotbar .hb-tools{grid-template-columns:34px}
    #hotbar .hslot svg,#hotbar .hb-tool svg{width:24px;height:24px}
    #controls{bottom:120px}
  }`;
  document.head.appendChild(css);

  const bar=document.createElement('div');
  bar.id='hotbar';bar.className='panel';
  const rowsBox=document.createElement('div');rowsBox.className='hb-rows';
  const slots=[];
  for(let r=0;r<ROWS;r++){
    const row=document.createElement('div');row.className='hb-row';
    const n=document.createElement('span');n.className='hb-num';n.textContent=r+1;
    row.appendChild(n);
    slots.push([]);
    for(let c=0;c<COLS;c++){
      const s=document.createElement('button');
      s.className='sbtn hslot';
      row.appendChild(s);
      slots[r].push(s);
      bindSlot(s,r,c);
    }
    rowsBox.appendChild(row);
  }
  bar.appendChild(rowsBox);

  const tools=document.createElement('div');tools.className='hb-tools';
  if(decon)tools.appendChild(decon);
  const cancel=document.createElement('button');
  cancel.className='hb-tool';cancel.title='Отмена (снять инструмент)';
  cancel.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="24" height="24" rx="5" fill="#8a6a10" stroke="#ffd166" stroke-width="2"/><path d="M10 16h12M10 16l4-4M10 16l4 4" stroke="#fff" stroke-width="3"/></svg>';
  cancel.onclick=()=>setTool(null);
  tools.appendChild(cancel);
  bar.appendChild(tools);
  document.body.appendChild(bar);

  // 1.3.20 — на мобильных хотбар скрыт напрямую (гарантированно, независимо от CSS).
  if(('ontouchstart' in window)||(navigator.maxTouchPoints>0)){
    bar.style.display='none';
  }

  const cat=document.createElement('div');
  cat.id='hbCatalog';cat.className='panel';
  cat.innerHTML='<h3>Выбери здание для слота</h3><div class="hb-grid"></div><div class="hb-actions"><button class="tbtn" id="hbClear">Очистить слот</button><button class="tbtn" id="hbClose">Закрыть</button></div>';
  document.body.appendChild(cat);
  const grid=cat.querySelector('.hb-grid');
  toolIds.forEach(t=>{
    const b=document.createElement('button');
    b.className='cbtn';b.dataset.tool=t;
    b.innerHTML=meta[t].svg+'<span>'+meta[t].name+'</span>';
    b.onclick=()=>{if(target){layout[target.r][target.c]=t;save();render();}closeCatalog();};
    grid.appendChild(b);
  });
  let target=null;
  function openCatalog(r,c){target={r,c};cat.classList.add('open');}
  function closeCatalog(){target=null;cat.classList.remove('open');}
  document.getElementById('hbClose').onclick=closeCatalog;
  document.getElementById('hbClear').onclick=()=>{
    if(target){layout[target.r][target.c]=null;save();render();}
    closeCatalog();
  };
  cat.addEventListener('mousedown',e=>e.stopPropagation());

  function bindSlot(s,r,c){
    let timer=null,long=false;
    s.addEventListener('pointerdown',()=>{
      long=false;clearTimeout(timer);
      timer=setTimeout(()=>{long=true;openCatalog(r,c);},550);
    });
    ['pointerup','pointerleave','pointercancel'].forEach(ev=>s.addEventListener(ev,()=>clearTimeout(timer)));
    s.addEventListener('contextmenu',e=>{e.preventDefault();openCatalog(r,c);});
    s.addEventListener('click',()=>{
      if(long){long=false;return;}
      const t=layout[r][c];
      if(t)setTool(t);else openCatalog(r,c);
    });
  }

  function render(){
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      const s=slots[r][c],t=layout[r][c];
      const key=(c+1)%10;
      if(t){
        s.dataset.tool=t;s.classList.remove('empty');
        s.title=meta[t].name;
        s.innerHTML=meta[t].svg+'<span class="hk">'+key+'</span>';
      }else{
        delete s.dataset.tool;s.classList.add('empty');
        s.title='Пустой слот — нажми, чтобы выбрать здание';
        s.innerHTML='<span class="hk">'+key+'</span>';
      }
    }
    if(typeof tool!=='undefined'&&tool)setTool(tool);
  }
  render();

  setInterval(()=>{
    slots.flat().forEach(s=>{
      const t=s.dataset.tool;
      if(t)s.classList.toggle('locked',!toolUnlocked(t));else s.classList.remove('locked');
    });
    grid.querySelectorAll('.cbtn').forEach(b=>b.classList.toggle('locked',!toolUnlocked(b.dataset.tool)));
  },500);

  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    const tg=e.target&&e.target.tagName;
    if(tg==='INPUT'||tg==='TEXTAREA')return;
    if(e.key==='Escape'&&cat.classList.contains('open')){closeCatalog();return;}
    const m=/^Digit(\d)$/.exec(e.code||'');
    if(!m)return;
    const d=+m[1];
    const c=d===0?9:d-1;
    const t=layout[e.shiftKey?1:0][c];
    if(t)setTool(t);
  });

  const cp=document.createElement('script');
  cp.src='src/copy-paste.js';
  document.body.appendChild(cp);
})();
