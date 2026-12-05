// 1.3.06 — крафт: показ «сколько можно скрафтить» (сразу и с промежуточными деталями) и автокрафт недостающих компонентов в очередь.
// Работает через объект window.__mf, который загрузчик 1.3.06 добавляет в конец patch-1.2.06.js (там живут инвентарь, очередь и рецепты).
(function(){
'use strict';
const M=window.__mf;
if(!M){console.warn('patch-1.3.06: window.__mf не найден, патч не активен');return;}
const MAX_C=500,MAX_STEPS=400;
const tabEl=document.getElementById('invTab');
const tipEl=document.getElementById('itTip');
if(!tabEl||!tipEl){console.warn('patch-1.3.06: панель инвентаря не найдена');return;}

const st=document.createElement('style');
st.textContent=`.mfmax{position:absolute;left:3px;bottom:1px;font-size:11px;font-weight:bold;text-shadow:0 0 3px #000,0 0 3px #000,1px 1px 0 #000;pointer-events:none}
.mfmax.d{color:#7ee787}.mfmax.t{color:#ffd166}
.mfinfo{margin-top:6px;font-size:12.5px;line-height:1.5}
.mfinfo .d{color:#7ee787}.mfinfo .t{color:#ffd166}.mfinfo .z{color:#a99f86}
#mfAuto{position:fixed;left:50%;bottom:130px;transform:translateX(-50%);display:none;align-items:center;gap:10px;padding:6px 12px;background:rgba(10,20,30,.92);border:1px solid #ffb347;border-radius:8px;color:#fff;font-size:13px;z-index:75}
#mfAuto button{background:#b33;border:none;color:#fff;border-radius:5px;padding:3px 10px;cursor:pointer}`;
document.head.appendChild(st);

// план: сколько и каких крафтов нужно, чтобы получить crafts предметов id, беря недостающее из промежуточных рецептов
function plan(id,crafts,avail,steps){
  const r=M.RB[id];
  if(!r||!M.unlocked(r))return false;
  for(const k in r.in){
    const need=r.in[k]*crafts,have=avail[k]||0;
    if(have>=need){avail[k]=have-need;continue;}
    avail[k]=0;
    const miss=need-have,sub=M.RB[k];
    if(!sub)return false;
    const c2=Math.ceil(miss/sub.n);
    if(!plan(k,c2,avail,steps))return false;
    avail[k]=(avail[k]||0)+c2*sub.n-miss;
  }
  steps.push({id,crafts});
  return true;
}
function direct(r,inv){
  let c=Infinity;
  for(const k in r.in)c=Math.min(c,Math.floor((inv[k]||0)/r.in[k]));
  return Number.isFinite(c)?c:0;
}
function total(r,inv){
  if(!M.unlocked(r))return 0;
  let lo=0,hi=MAX_C;
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2);
    if(plan(r.id,mid,Object.assign({},inv),[]))lo=mid;else hi=mid-1;
  }
  return lo;
}
const info=(r,inv)=>({d:M.unlocked(r)?direct(r,inv):0,t:total(r,inv)});
const fmt=(c,r)=>c>=MAX_C?(MAX_C*r.n)+'+':String(c*r.n);
function infoHtml(r,inv){
  if(!M.unlocked(r))return '';
  const i=info(r,inv);
  let h=i.d>0?`<div class='d'>Хватает сразу на: <b>${fmt(i.d,r)} шт</b></div>`:`<div class='z'>Сразу не хватает материалов</div>`;
  if(i.t>i.d)h+=`<div class='t'>С промежуточными деталями: <b>${fmt(i.t,r)} шт</b> (недостающее добавится в очередь)</div>`;
  else if(i.t===0)h+=`<div class='z'>Не хватает сырья даже для промежуточных деталей</div>`;
  return h;
}

// подписи на плитках и в карточке рецепта
let obs=null;
function decorate(){
  const grid=tabEl.querySelector('.rgrid');
  if(!grid)return;
  obs.disconnect();
  try{
    const inv=M.inv(),list=M.R.filter(r=>r.cat===M.cat());
    Array.from(grid.children).forEach((t,i)=>{
      const r=list[i];
      if(!r)return;
      const old=t.querySelector('.mfmax');
      if(old)old.remove();
      const inf=info(r,inv);
      if(!inf.t)return;
      const s=document.createElement('span');
      s.className='mfmax '+(inf.d>0?'d':'t');
      s.textContent=fmt(inf.t,r);
      t.appendChild(s);
    });
    const det=tabEl.querySelector('.rdet'),sel=M.sel();
    if(det&&sel&&M.RB[sel]){
      const o=det.querySelector('.mfinfo');
      if(o)o.remove();
      const d=document.createElement('div');
      d.className='mfinfo';
      d.innerHTML=infoHtml(M.RB[sel],inv);
      det.appendChild(d);
    }
  }finally{obs.observe(tabEl,{childList:true,subtree:true});}
}
obs=new MutationObserver(decorate);
obs.observe(tabEl,{childList:true,subtree:true});

let tobs=null;
tobs=new MutationObserver(()=>{
  if(tipEl.querySelector('.mfinfo')||tipEl.textContent.indexOf('Клик — скрафтить')<0)return;
  const b=tipEl.querySelector('.th b');
  if(!b)return;
  const r=M.R.find(x=>M.nm(x.out)===b.textContent);
  if(!r)return;
  tobs.disconnect();
  try{
    const d=document.createElement('div');
    d.className='mfinfo';
    d.innerHTML=infoHtml(r,M.inv());
    tipEl.insertBefore(d,tipEl.querySelector('.hint'));
  }finally{tobs.observe(tipEl,{childList:true,subtree:true});}
});
tobs.observe(tipEl,{childList:true,subtree:true});

// автокрафт: очередь отложенных шагов, каждый ставится в игровую очередь, когда для него уже есть материалы
const pending=[];
const bar=document.createElement('div');
bar.id='mfAuto';
bar.innerHTML=`<span></span><button>Отмена</button>`;
document.body.appendChild(bar);
const barTxt=bar.querySelector('span');
bar.querySelector('button').onclick=()=>{pending.length=0;showBar();M.toast('Автокрафт отменён');};
function showBar(){
  if(!pending.length){bar.style.display='none';return;}
  barTxt.textContent='⚙ Автокрафт: осталось шагов — '+pending.length;
  bar.style.display='flex';
}
let stuck=0;
function tick(){
  if(!pending.length){stuck=0;showBar();return;}
  let progressed=false,g=0;
  while(pending.length&&g++<40&&M.qlen()<28){
    const r=M.RB[pending[0]];
    if(r&&M.canCraft(r)){M.enqueue(r,1);pending.shift();progressed=true;}else break;
  }
  if(progressed||M.qlen()>0)stuck=0;
  else if(!stuck)stuck=Date.now();
  else if(Date.now()-stuck>1500){
    pending.length=0;stuck=0;
    M.toast('Автокрафт остановлен: не хватает материалов');
  }
  showBar();
}
setInterval(tick,150);

// перехват клика по рецепту: если готовых деталей не хватает, но хватает сырья — ставим в очередь всё нужное
tabEl.addEventListener('click',e=>{
  const t=e.target.closest?e.target.closest('.rgrid .rtile'):null;
  if(!t||t.classList.contains('lock'))return;
  const r=M.R.filter(x=>x.cat===M.cat())[Array.from(t.parentNode.children).indexOf(t)];
  if(!r)return;
  const inv=M.inv(),want=e.shiftKey?5:1,d=direct(r,inv);
  if(d>=want)return;
  for(let n=want;n>d;n--){
    const steps=[];
    if(!plan(r.id,n,Object.assign({},inv),steps))continue;
    let cnt=0;
    steps.forEach(s=>{cnt+=s.crafts;});
    e.stopImmediatePropagation();e.preventDefault();
    if(cnt+pending.length>MAX_STEPS){M.toast('Слишком большой автокрафт');return;}
    steps.forEach(s=>{for(let i=0;i<s.crafts;i++)pending.push(s.id);});
    M.setSel(r.id);
    M.toast('Автокрафт: '+M.nm(r.out)+' ×'+n*r.n+', шагов в очереди — '+cnt);
    M.render(true);
    tick();
    return;
  }
},true);
})();
