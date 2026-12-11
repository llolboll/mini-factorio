// 5.27 — выбор крафта в нефтезаводе.
//   • по клику на нефтезавод открывается панель с выбором: Сера, Пластик или Чередовать;
//   • выбор хранится в b.oilRecipe и попадает в сохранение, на расход нефти и скорость не влияет;
//   • при выборе конкретного продукта завод выдаёт только его, в режиме «Чередовать» — как раньше, по очереди.
(function(){
'use strict';
if(typeof updateFluid!=='function'||typeof buildings==='undefined'||typeof placeAt!=='function'){
  console.warn('5.27: нет updateFluid/placeAt — выбор крафта нефтезавода выключен');return;
}
const MODES=[['sulfur','Сера'],['plastic','Пластик'],[null,'Чередовать']];
const nameOf=m=>{try{return names[m]||m;}catch(e){return m;}};
const chosen=b=>b&&(b.oilRecipe==='sulfur'||b.oilRecipe==='plastic')?b.oilRecipe:null;

// производство: если выбран продукт — подменяем то, что выдал завод
const _update=updateFluid;
updateFluid=function(){
  const r=_update.apply(this,arguments);
  try{
    buildings.forEach(b=>{
      if(b.type!=='refinery')return;
      const want=chosen(b);
      if(want&&b.buffer&&b.buffer!==want)b.buffer=want;
    });
  }catch(e){}
  return r;
};

// описание в панели при наведении
if(typeof describe==='function'&&typeof row==='function'){
  const _describe=describe;
  describe=function(b){
    const d=_describe.apply(this,arguments);
    try{
      if(b.type==='refinery'){
        const c=chosen(b);
        d.rows.push(row('Производит',c?nameOf(c):'серу и пластик по очереди'));
      }
    }catch(e){}
    return d;
  };
}

let panel=null,cur=null,timer=null;
const MK=(tag,txt,css)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(css)e.style.cssText=css;return e;};
function oilOf(b){
  const nets=(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
  const net=nets.find(n=>networkFluid(n)==='crudeOil');
  return{nets,oil:net?networkAmount(net):0};
}
function statusOf(b){
  const o=oilOf(b);
  if(!o.nets.length)return{t:'Нет трубы рядом',c:'#ffb347'};
  if(b.type==='pumpjack')return (tick-b.run)<TPS+10?{t:'Качает нефть',c:'#7ee787'}:{t:'Простаивает',c:'#ffb347'};
  if(b.buffer)return{t:'Выход занят: '+nameOf(b.buffer),c:'#ffb347'};
  if(o.oil<2)return{t:'В трубе мало нефти',c:'#ffb347'};
  if(res.power<3*powerUse/TPS)return{t:'Не хватает энергии',c:'#ff8a7a'};
  return{t:'Перерабатывает',c:'#7ee787'};
}
function build(){
  panel=MK('div',undefined,'position:fixed;right:12px;top:70px;width:270px;z-index:60;background:rgba(10,20,30,.96);border:1px solid #33566e;border-radius:12px;padding:10px 12px;color:#9fb8c9;font-family:Arial,sans-serif;font-size:13px;display:none;box-shadow:0 6px 24px rgba(0,0,0,.5)');
  panel.id='mfOilPanel2';
  const h=MK('div',undefined,'display:flex;justify-content:space-between;align-items:center');
  const title=MK('b',undefined,'color:#7fd4ff;font-size:15px');title.id='mfOilTitle2';
  const x=MK('button','✕','border:none;background:none;color:#9fb8c9;font-size:16px;cursor:pointer');
  x.onclick=close;h.appendChild(title);h.appendChild(x);panel.appendChild(h);
  const desc=MK('div',undefined,'color:#8fa6b8;font-size:11px;line-height:1.4;margin:4px 0 8px');desc.id='mfOilDesc2';
  panel.appendChild(desc);
  const modes=MK('div',undefined,'margin:2px 0 8px');
  modes.id='mfOilModes';
  panel.appendChild(modes);
  const body=MK('div');body.id='mfOilBody2';panel.appendChild(body);
  document.body.appendChild(panel);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
}
function line(k,v,col){
  const r=MK('div',undefined,'display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-top:1px solid rgba(127,163,184,.18);font-size:12.5px');
  r.appendChild(MK('span',k,'color:#8fa8bd'));
  r.appendChild(MK('span',v,'text-align:right;color:'+(col||'#e8f1ff')));
  return r;
}
function renderModes(){
  const box=document.getElementById('mfOilModes');
  if(!box)return;
  box.textContent='';
  if(!cur||cur.type!=='refinery')return;
  box.appendChild(MK('div','Что производить','font-weight:bold;color:#e8f1ff;font-size:12.5px;margin-bottom:3px'));
  const bar=MK('div',undefined,'display:flex;gap:4px');
  MODES.forEach(([key,label])=>{
    const b=MK('button',label,'flex:1;padding:6px 3px;border-radius:7px;border:1px solid #33566e;cursor:pointer;font-size:12px;color:#e8f1ff');
    const on=(chosen(cur)||null)===key;
    b.style.background=on?'#1a7fb0':'#1b2c3a';
    b.style.borderColor=on?'#7fd4ff':'#33566e';
    b.onclick=()=>{
      if(key)cur.oilRecipe=key;else delete cur.oilRecipe;
      render();
    };
    bar.appendChild(b);
  });
  box.appendChild(bar);
}
function render(){
  if(!panel||!cur)return;
  const b=cur;
  document.getElementById('mfOilTitle2').textContent=b.type==='pumpjack'?'Нефтекачалка':'Нефтезавод';
  document.getElementById('mfOilDesc2').textContent=b.type==='pumpjack'?
    'Качает нефть из месторождения. Нужна труба вплотную к зданию и столб в зоне питания.':
    'Перерабатывает нефть в серу или пластик. Выбери продукт ниже. Нужна труба с нефтью вплотную к зданию и питание.';
  renderModes();
  const st=statusOf(b),o=oilOf(b),body=document.getElementById('mfOilBody2');
  body.textContent='';
  if(b.type==='pumpjack'){
    body.appendChild(line('Добыча','1 нефть / 0.2 с'));
    body.appendChild(line('Энергия','3 / сек'));
    body.appendChild(line('Труба',o.nets.length?'подключена':'нет','#'+(o.nets.length?'7ee787':'ffb347')));
    body.appendChild(line('Нефть в трубе',o.nets.length?o.oil+'':'—'));
  }else{
    body.appendChild(line('Переработка','2 нефти → 1 продукт'));
    body.appendChild(line('Цикл','4 с'));
    body.appendChild(line('Энергия','3 / сек'));
    body.appendChild(line('Труба',o.nets.length?'подключена':'нет','#'+(o.nets.length?'7ee787':'ffb347')));
    body.appendChild(line('Нефть в трубе',o.nets.length?o.oil+'':'—'));
    body.appendChild(line('Производит',chosen(b)?nameOf(chosen(b)):'серу и пластик по очереди'));
    body.appendChild(line('На выходе',b.buffer?nameOf(b.buffer):'пусто'));
  }
  body.appendChild(line('Статус',st.t,st.c));
}
function open(b){
  if(!panel)build();
  cur=b;panel.style.display='block';render();
  clearInterval(timer);timer=setInterval(()=>{if(!cur||buildings.indexOf(cur)<0){close();return;}render();},400);
}
function close(){if(panel)panel.style.display='none';cur=null;clearInterval(timer);}

const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(!fromDrag&&x>=0&&y>=0&&x<W&&y<H){
    const b=buildingAt(x,y);
    if(b&&(b.type==='pumpjack'||b.type==='refinery')){open(b);return;}
  }
  return _placeAt.apply(this,arguments);
};
window.__mfOilRecipes={open:open,get:b=>chosen(b),MODES};
})();
