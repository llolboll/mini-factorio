// Мини-Factorio — research
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

const TILE=72,GX=56,GY=26,PADX=24,PADY=18;
let tipKey=null;
const techPos=t=>({x:PADX+t.col*(TILE+GX),y:PADY+t.row*(TILE+GY)});
function techState(k){
  if(!techs[k].inf&&lvl(k)>=1)return 'done';
  if(currentTech===k)return 'cur';
  return techAvailable(k)?'avail':'locked';
}
function buildResearch(){
  const tree=document.getElementById('rTree');
  const all=Object.values(techs);
  const cols=Math.max(...all.map(t=>t.col))+1,rows=Math.max(...all.map(t=>t.row))+1;
  const Wt=PADX*2+cols*(TILE+GX)-GX,Ht=PADY*2+rows*(TILE+GY)-GY;
  tree.style.width=Wt+'px';tree.style.height=Ht+'px';
  let html=`<svg width="${Wt}" height="${Ht}" style="position:absolute;left:0;top:0">`;
  Object.entries(techs).forEach(([k,t])=>t.need.forEach(n=>{
    const a=techPos(techs[n]),b=techPos(t);
    const x1=a.x+TILE,y1=a.y+TILE/2,x2=b.x,y2=b.y+TILE/2,mx=x2-GX/2;
    html+=`<path data-n="${n}" d="M${x1} ${y1}H${mx}V${y2}H${x2}" fill="none" stroke="#4a5b69" stroke-width="3"/>`;
  }));
  html+='</svg>';
  Object.entries(techs).forEach(([k,t])=>{
    const p=techPos(t);
    html+=`<div class="tile" data-k="${k}" style="left:${p.x}px;top:${p.y}px">${ICONS[t.icon]}${t.inf?'<span class="lvl"></span>':''}<span class="bar"><i></i></span></div>`;
  });
  tree.innerHTML=html;
  tree.querySelectorAll('.tile').forEach(el=>{
    const k=el.dataset.k;
    el.onmouseenter=()=>showTip(k);
    el.onmouseleave=()=>hideTip();
    el.onclick=()=>{showTip(k);if(techAvailable(k)){currentTech=k;refreshResearch();}};
  });
  refreshResearch();
}
function tipHtml(k){
  const t=techs[k],st=techState(k),need=techCost(k),pr=techProg[k]||0;
  const stTxt={done:'Изучено',cur:'Исследуется',avail:'Нажми, чтобы начать исследование',
    locked:'Сначала изучи: '+t.need.filter(n=>lvl(n)<1).map(n=>techs[n].name).join(', ')}[st];
  return `<h4>${t.name}${t.inf?' <small>(уровень '+lvl(k)+' → '+(lvl(k)+1)+')</small>':''}</h4>`+
    (st==='done'?'':`<div class="trow">Стоимость: <b>${need}</b> × <span class="dot"></span> красная наука${t.green?' + <b>'+need+'</b> × <span class="dot g"></span> зелёная наука':''}</div><div class="trow">Прогресс: ${pr} / ${need}</div>`)+
    `<div class="trow">Эффект: ${t.effect(t.inf?lvl(k)+1:1)}</div><div class="desc">${t.desc}</div><div class="st ${st}">${stTxt}</div>`;
}
function showTip(k){tipKey=k;const el=document.getElementById('rTip');el.innerHTML=tipHtml(k);el.style.display='block';}
function hideTip(){tipKey=null;document.getElementById('rTip').style.display='none';}
function refreshResearch(){
  document.querySelectorAll('#rTree .tile').forEach(el=>{
    const k=el.dataset.k,st=techState(k),need=techCost(k),pr=techProg[k]||0;
    el.className='tile '+st;
    const bar=el.querySelector('.bar');
    bar.style.display=(pr>0&&st!=='done')?'block':'none';
    bar.firstChild.style.width=Math.min(100,pr/need*100)+'%';
    const l=el.querySelector('.lvl');if(l)l.textContent='∞ '+lvl(k);
  });
  document.querySelectorAll('#rTree path').forEach(p=>p.setAttribute('stroke',lvl(p.dataset.n)>=1?'#5fd16a':'#4a5b69'));
  const cur=document.getElementById('rCur');
  if(cur){
    const labs=buildings.filter(b=>b.type==='lab').length;
    cur.textContent=currentTech?`Исследуется: ${techs[currentTech].name} — ${techProg[currentTech]||0} / ${techCost(currentTech)}`:'Выбери технологию. Красную науку подавай манипулятором в исследовательский центр.';
    if(!labs)cur.textContent+=' (Исследовательских центров нет)';
  }
  if(tipKey)showTip(tipKey);
}
function openResearch(){buildResearch();document.getElementById('researchPanel').style.display='flex';}
document.getElementById('researchBtn').onclick=openResearch;
document.getElementById('closeResearch').onclick=()=>{document.getElementById('researchPanel').style.display='none';hideTip();};
