// 5.26 — описание нефтяных зданий и панель нефтепереработки.
//   • у нефтекачалки и нефтезавода появились описания и строки в панели при наведении;
//   • по клику на нефтекачалку или нефтезавод открывается мини-панель с живым статусом:
//     сколько нефти в трубе, что на выходе, хватает ли энергии и подключена ли труба.
// Производство не меняется: качалка даёт 1 нефть за 0.2 с, завод тратит 2 нефти
// и выдаёт серу или пластик по очереди (4 с на цикл).
(function(){
'use strict';
if(typeof buildings==='undefined'||typeof buildingAt!=='function'||typeof placeAt!=='function'){
  console.warn('5.26: нет зданий/placeAt — описание нефти выключено');return;
}

try{
  if(typeof stats==='object'&&stats){
    stats.pumpjack='Качает нефть из месторождения. Нужна труба вплотную к любой клетке здания и столб в зоне питания.';
    stats.refinery='Перерабатывает нефть в серу и пластик. Нужна труба с нефтью вплотную к зданию и питание. Сера и пластик выдаются по очереди.';
  }
}catch(e){}

if(typeof describe==='function'&&typeof row==='function'){
  const _describe=describe;
  describe=function(b){
    const d=_describe.apply(this,arguments);
    try{
      if(b.type==='pumpjack'){
        const nets=(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
        const oil=nets.reduce((s,n)=>s+networkAmount(n),0);
        const has=nets.length>0;
        d.rows.push(row('Добыча','1 нефть / 0.2 с'));
        d.rows.push(row('Энергия','3 / сек'));
        d.rows.push(row('Труба',has?'подключена':'нет трубы рядом',has?'ok':'warn'));
        d.rows.push(row('В трубе',has?oil+' нефти':'—'));
        d.rows.push(row('Статус',(tick-b.run)<TPS+10?'Качает':'Простаивает',(tick-b.run)<TPS+10?'ok':'warn'));
      }
      if(b.type==='refinery'){
        const nets=(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
        const oilNet=nets.find(n=>networkFluid(n)==='crudeOil');
        const oil=oilNet?networkAmount(oilNet):0;
        d.rows.push(row('Переработка','2 нефти → сера или пластик'));
        d.rows.push(row('Цикл','4 с'));
        d.rows.push(row('Энергия','3 / сек'));
        d.rows.push(row('Труба',nets.length?'подключена':'нет трубы рядом',nets.length?'ok':'warn'));
        d.rows.push(row('Нефть в трубе',nets.length?oil:'—'));
        d.rows.push(row('На выходе',b.buffer?names[b.buffer]:'пусто'));
        d.rows.push(row('Статус',b.buffer?'Ждёт, пока заберут':(oil>=2&&res.power>=3*powerUse/TPS?'Работает':'Ждёт нефть или энергию'),b.buffer?'warn':'ok'));
      }
    }catch(e){}
    return d;
  };
}

let panel=null,cur=null,timer=null;
const $=id=>document.getElementById(id);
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
  if(b.buffer)return{t:'Выход занят: '+names[b.buffer],c:'#ffb347'};
  if(o.oil<2)return{t:'В трубе мало нефти',c:'#ffb347'};
  if(res.power<3*powerUse/TPS)return{t:'Не хватает энергии',c:'#ff8a7a'};
  return{t:'Перерабатывает',c:'#7ee787'};
}
function build(){
  panel=MK('div',undefined,'position:fixed;right:12px;top:70px;width:270px;z-index:60;background:rgba(10,20,30,.96);border:1px solid #33566e;border-radius:12px;padding:10px 12px;color:#9fb8c9;font-family:Arial,sans-serif;font-size:13px;display:none;box-shadow:0 6px 24px rgba(0,0,0,.5)');
  panel.id='mfOilPanel';
  const h=MK('div',undefined,'display:flex;justify-content:space-between;align-items:center');
  const title=MK('b',undefined,'color:#7fd4ff;font-size:15px');title.id='mfOilTitle';
  const x=MK('button','✕','border:none;background:none;color:#9fb8c9;font-size:16px;cursor:pointer');
  x.onclick=close;h.appendChild(title);h.appendChild(x);panel.appendChild(h);
  const desc=MK('div',undefined,'color:#8fa6b8;font-size:11px;line-height:1.4;margin:4px 0 8px');desc.id='mfOilDesc';
  panel.appendChild(desc);
  const body=MK('div');body.id='mfOilBody';panel.appendChild(body);
  document.body.appendChild(panel);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
}
function line(k,v,col){
  const r=MK('div',undefined,'display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-top:1px solid rgba(127,163,184,.18);font-size:12.5px');
  r.appendChild(MK('span',k,'color:#8fa8bd'));
  r.appendChild(MK('span',v,'text-align:right;color:'+(col||'#e8f1ff')));
  return r;
}
function render(){
  if(!panel||!cur)return;
  const b=cur;
  $('mfOilTitle').textContent=b.type==='pumpjack'?'Нефтекачалка':'Нефтезавод';
  $('mfOilDesc').textContent=b.type==='pumpjack'?
    'Качает нефть из месторождения. Нужна труба вплотную к зданию и столб в зоне питания.':
    'Перерабатывает нефть в серу и пластик по очереди. Нужна труба с нефтью вплотную к зданию и питание.';
  const st=statusOf(b),o=oilOf(b),body=$('mfOilBody');
  body.textContent='';
  if(b.type==='pumpjack'){
    body.appendChild(line('Добыча','1 нефть / 0.2 с'));
    body.appendChild(line('Энергия','3 / сек'));
    body.appendChild(line('Труба',o.nets.length?'подключена':'нет','#'+(o.nets.length?'7ee787':'ffb347')));
    body.appendChild(line('Нефть в трубе',o.nets.length?o.oil+'':'—'));
  }else{
    body.appendChild(line('Переработка','2 нефти → сера/пластик'));
    body.appendChild(line('Цикл','4 с'));
    body.appendChild(line('Энергия','3 / сек'));
    body.appendChild(line('Труба',o.nets.length?'подключена':'нет','#'+(o.nets.length?'7ee787':'ffb347')));
    body.appendChild(line('Нефть в трубе',o.nets.length?o.oil+'':'—'));
    body.appendChild(line('На выходе',b.buffer?names[b.buffer]:'пусто'));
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
window.__mfOil={open:open,statusOf:statusOf};
})();
