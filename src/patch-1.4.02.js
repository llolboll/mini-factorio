// 1.4.02 — иконки новых предметов (камень, каменный блок, сталь, граната, стена, магазин, бронебойный магазин, чёрная наука)
// в инвентаре, подсказках, сундуке и на конвейерах. Предметы также добавляются в список предметов инвентаря,
// чтобы их можно было забирать из машин и хранить. Нужен window.__mf.SV/ITEMS/CAT (их отдаёт загрузчик 1.4.02).
(function(){
'use strict';
const mf=window.__mf;
if(!mf||!mf.SV||!mf.ITEMS||!mf.CAT){console.warn('1.4.02: загрузчик не отдал SV/ITEMS/CAT — иконки не подключены');return;}

const H='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">';
const ore=(a,b,c)=>H+'<path d="M3 23l3-7 6-1 3 5-2 7H5z" fill="'+a+'" stroke="#1a1f25" stroke-width="1.5"/><path d="M15 26l2-9 6-3 6 5-1 7z" fill="'+b+'" stroke="#1a1f25" stroke-width="1.5"/><path d="M8 14l3-8 8-1 4 7-5 5H11z" fill="'+c+'" stroke="#1a1f25" stroke-width="1.5"/><path d="M12 9l3-1.5" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></svg>';
const slab=(y,t,f,s)=>'<path d="M4 '+y+'l5-4h19l-5 4z" fill="'+t+'" stroke="#1a1f25" stroke-width="1"/><path d="M4 '+y+'h19v3H4z" fill="'+f+'" stroke="#1a1f25" stroke-width="1"/><path d="M23 '+y+'l5-4v3l-5 4z" fill="'+s+'" stroke="#1a1f25" stroke-width="1"/>';
const mag=(body,edge,tip,line)=>H+'<rect x="8" y="5" width="16" height="22" rx="2" fill="'+body+'" stroke="'+edge+'" stroke-width="1.5"/><rect x="11" y="8" width="10" height="4" fill="'+tip+'"/><path d="M11 15h10M11 19h10M11 23h10" stroke="'+line+'" stroke-width="1.5"/></svg>';

const SVG={
  stone:ore('#8a8f94','#a0a5aa','#b9bec3'),
  stoneBrick:H+'<rect x="3" y="15" width="19" height="9" rx="1.5" fill="#c9a96e" stroke="#5a4528" stroke-width="1.5"/><rect x="11" y="6" width="18" height="9" rx="1.5" fill="#d8bb82" stroke="#5a4528" stroke-width="1.5"/><rect x="7" y="23" width="20" height="6" rx="1.5" fill="#b8975c" stroke="#5a4528" stroke-width="1.5"/><path d="M14 9h10M6 19h10" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/></svg>',
  steel:H+slab(25,'#d3dfeb','#7f93a8','#5f7285')+slab(19,'#d3dfeb','#7f93a8','#5f7285')+slab(13,'#d3dfeb','#7f93a8','#5f7285')+'</svg>',
  grenade:H+'<circle cx="16" cy="19" r="9" fill="#5f6f35" stroke="#222a10" stroke-width="1.5"/><path d="M9 17h14M9 21h14M16 10v18" stroke="#2c3618" stroke-width="1.2" opacity=".7"/><rect x="13" y="5" width="6" height="6" rx="1" fill="#8a949d" stroke="#1b2229" stroke-width="1.2"/><path d="M19 8h5l2 3" stroke="#d6a62a" stroke-width="2"/><circle cx="27" cy="12.5" r="2" stroke="#d6a62a" stroke-width="1.5"/></svg>',
  wall:H+'<rect x="3" y="5" width="26" height="22" fill="#b3b3a8" stroke="#3a3a35" stroke-width="1.5"/><path d="M3 12.3h26M3 19.7h26M12 5v7.3M22 5v7.3M8 12.3v7.4M18 12.3v7.4M26 12.3v7.4M12 19.7v7.3M22 19.7v7.3" stroke="#3a3a35" stroke-width="1.3"/></svg>',
  firearmMag:mag('#d9a441','#5a3d0a','#f0c860','#8a5f12'),
  piercingMag:mag('#4a4f55','#14171a','#e0463c','#c9503a'),
  milScience:H+'<path d="M12 4h8M13.5 4v8L6 25a2.5 2.5 0 0 0 2.2 3.5h15.6A2.5 2.5 0 0 0 26 25l-7.5-13V4" fill="#17242e" stroke="#e0e0e0" stroke-width="2"/><path d="M8.2 21.5h15.6l2.2 3.5a2.5 2.5 0 0 1-2.2 3.5H8.2A2.5 2.5 0 0 1 6 25z" fill="#2b2b2b" stroke="none"/><circle cx="14" cy="23.5" r="1.6" fill="#fff" fill-opacity=".6"/><circle cx="19.5" cy="25.5" r="1.1" fill="#fff" fill-opacity=".6"/></svg>'
};
const CATS={stone:'ore',stoneBrick:'plate',steel:'plate',grenade:'part',wall:'part',firearmMag:'part',piercingMag:'part',milScience:'sci'};

// ——— в инвентарь: список предметов, категории, SVG ———
Object.keys(CATS).forEach(k=>{
  if(mf.ITEMS.indexOf(k)<0)mf.ITEMS.push(k);
  mf.CAT[k]=CATS[k];
  mf.SV[k]=SVG[k];
});

// ——— вернуть из сохранения предметы, которые при старте не прошли в инвентарь (список ещё не знал о них) ———
try{
  const raw=localStorage.getItem(SAVE_KEY),s=raw&&JSON.parse(raw);
  if(s&&s.inv){
    const cur=mf.inv();
    Object.keys(CATS).forEach(k=>{
      const v=Math.floor(Number(s.inv[k]));
      if(v>0&&!(cur[k]>0))mf.add(k,v);
    });
  }
}catch(e){}

// ——— иконки на конвейерах (canvas) ———
function rect(g,x,y,w,h,f,s){g.fillStyle=f;g.fillRect(x,y,w,h);g.strokeStyle=s;g.lineWidth=1.4;g.strokeRect(x,y,w,h);}
const CV={
  stone:(g,cx,cy,r)=>{[[-.45,.3,.5],[.4,.35,.45],[0,-.35,.6]].forEach(([a,b,s])=>{g.beginPath();g.ellipse(cx+r*a,cy+r*b,r*s,r*s*.78,0,0,Math.PI*2);g.fillStyle='#9aa0a6';g.fill();g.strokeStyle='#4a4f54';g.lineWidth=1.4;g.stroke();});},
  stoneBrick:(g,cx,cy,r)=>{rect(g,cx-r*.9,cy-r*.1,r*1.3,r*.6,'#c9a96e','#5a4528');rect(g,cx-r*.35,cy-r*.75,r*1.25,r*.6,'#d8bb82','#5a4528');},
  steel:(g,cx,cy,r)=>{[.45,-.05,-.55].forEach(b=>rect(g,cx-r*.85,cy+r*b-r*.2,r*1.7,r*.4,'#b8c4cf','#4a5a6a'));},
  grenade:(g,cx,cy,r)=>{g.beginPath();g.arc(cx,cy+r*.2,r*.7,0,Math.PI*2);g.fillStyle='#5f6f35';g.fill();g.strokeStyle='#222a10';g.lineWidth=1.5;g.stroke();rect(g,cx-r*.2,cy-r*.8,r*.4,r*.35,'#8a949d','#1b2229');},
  wall:(g,cx,cy,r)=>{rect(g,cx-r*.85,cy-r*.7,r*1.7,r*1.4,'#b3b3a8','#3a3a35');g.beginPath();g.moveTo(cx-r*.85,cy-r*.1);g.lineTo(cx+r*.85,cy-r*.1);g.moveTo(cx-r*.85,cy+r*.4);g.lineTo(cx+r*.85,cy+r*.4);g.moveTo(cx,cy-r*.7);g.lineTo(cx,cy-r*.1);g.strokeStyle='#3a3a35';g.lineWidth=1.2;g.stroke();},
  firearmMag:(g,cx,cy,r)=>{rect(g,cx-r*.5,cy-r*.8,r,r*1.6,'#d9a441','#5a3d0a');rect(g,cx-r*.3,cy-r*.65,r*.6,r*.25,'#f0c860','#8a5f12');},
  piercingMag:(g,cx,cy,r)=>{rect(g,cx-r*.5,cy-r*.8,r,r*1.6,'#4a4f55','#14171a');rect(g,cx-r*.3,cy-r*.65,r*.6,r*.25,'#e0463c','#7a1a14');},
  milScience:(g,cx,cy,r)=>{
    g.lineJoin='round';
    g.beginPath();g.moveTo(cx-r*.28,cy-r);g.lineTo(cx+r*.28,cy-r);g.lineTo(cx+r*.28,cy-r*.3);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.lineTo(cx-r*.28,cy-r*.3);g.closePath();
    g.fillStyle='rgba(20,36,46,.9)';g.fill();
    g.beginPath();g.moveTo(cx-r*.62,cy+r*.2);g.lineTo(cx+r*.62,cy+r*.2);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.closePath();g.fillStyle='#2b2b2b';g.fill();
    g.strokeStyle='#e0e0e0';g.lineWidth=1.8;g.stroke();
  }
};
const _drawItemIcon=drawItemIcon;
drawItemIcon=function(item,cx,cy,r){
  const f=CV[item];
  if(!f)return _drawItemIcon(item,cx,cy,r);
  if(zoom<=0.5)return;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  f(ctx,cx,cy,r*1.5);
  ctx.restore();
};
})();
