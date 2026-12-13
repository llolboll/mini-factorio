// 6.04 — обоймы двух типов. Магазин (пустой) соединяется с патронами:
//   1 магазин + 5 обычных патронов   → обойма обычных патронов (5 выстрелов, урон 6)
//   1 магазин + 5 бронебойных патронов → обойма бронебойных (5 выстрелов, урон 12)
// • «Магазин» крафтится из 2 железных пластин (в инвентаре и в сборщике).
// • «Бронебойные патроны»: 2 обычных патрона + 1 железная пластина → 2 бронебойных.
// • Турель принимает обоймы обоих типов, до 50 каждого. Сначала расходует бронебойные.
// • Отдельного рецепта «бронебойный магазин» больше нет — только сборка из магазина и патронов.
(function(){
'use strict';
const mf=window.__mf,C=window.__mfCombat;
if(!mf||!C||!C.TUR||typeof step!=='function'||typeof draw!=='function'){console.warn('6.04: нет __mfCombat — обоймы выключены');return;}
const TUR=C.TUR;
const MAXMAGS=50,ROUNDS=5,DMG_N=6,DMG_A=12;

names.clip='Магазин';itemColors.clip='#9aa8b6';
names.ammo='Патроны';itemColors.ammo='#d1a63c';
names.apAmmo='Бронебойные патроны';itemColors.apAmmo='#7aa0d8';
names.magazine='Обойма патронов';itemColors.magazine='#e0b84c';
names.apMagazine='Обойма бронебойных';itemColors.apMagazine='#5a8ad8';
if(Array.isArray(mf.ITEMS))['clip','apAmmo','apMagazine'].forEach(k=>{if(mf.ITEMS.indexOf(k)<0)mf.ITEMS.push(k);});
if(mf.CAT)['clip','apAmmo','apMagazine'].forEach(k=>{if(!mf.CAT[k])mf.CAT[k]='part';});

const svgW=(fill,bullet)=>'<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="24" height="13" rx="2" fill="'+fill+'" stroke="#3a2a08" stroke-width="1.5"/><path d="M7 11V6h4v5M13 11V6h4v5M19 11V6h4v5M25 11V6h2v5" fill="'+bullet+'" stroke="#3a2a08" stroke-width="1.2"/></svg>';
try{
  mf.SV.clip='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="9" width="22" height="15" rx="2" fill="#9aa8b6" stroke="#3a4650" stroke-width="1.5"/><path d="M8 9V4h3v5M14 9V4h3v5M20 9V4h3v5" stroke="#6a7884" stroke-width="2"/><rect x="5" y="16" width="22" height="2" fill="#6a7884"/></svg>';
  mf.SV.apAmmo='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="14" width="5" height="14" rx="1.5" fill="#7aa0d8" stroke="#2a3d5a" stroke-width="1.4"/><path d="M6 14l2.5-6 2.5 6z" fill="#4a6a9a" stroke="#2a3d5a" stroke-width="1.2"/><rect x="13.5" y="12" width="5" height="16" rx="1.5" fill="#8fb0e0" stroke="#2a3d5a" stroke-width="1.4"/><path d="M13.5 12l2.5-7 2.5 7z" fill="#4a6a9a" stroke="#2a3d5a" stroke-width="1.2"/><rect x="21" y="14" width="5" height="14" rx="1.5" fill="#7aa0d8" stroke="#2a3d5a" stroke-width="1.4"/><path d="M21 14l2.5-6 2.5 6z" fill="#4a6a9a" stroke="#2a3d5a" stroke-width="1.2"/></svg>';
  mf.SV.magazine=svgW('#e0b84c','#d1a63c');
  mf.SV.apMagazine=svgW('#5a8ad8','#7aa0d8');
}catch(e){}

// ——— рецепты ———
try{
  const add=(id,n,inn,t)=>{if(mf.RB[id])return;const r={id,out:id,n,in:inn,t,cat:'part'};mf.R.push(r);mf.RB[id]=r;};
  add('clip',1,{ironPlate:2},1);
  if(mf.RB.magazine)mf.RB.magazine.in={clip:1,ammo:5};
  else add('magazine',1,{clip:1,ammo:5},1);
  add('apAmmo',2,{ammo:2,ironPlate:1},1);
  add('apMagazine',1,{clip:1,apAmmo:5},1);
}catch(e){}
if(typeof assemblerRecipes!=='undefined'){
  assemblerRecipes.ammo=assemblerRecipes.ammo||{name:'Патроны ×4',input:{ironPlate:2},output:{ammo:4},time:60};
  assemblerRecipes.clip={name:'Магазин ×1',input:{ironPlate:2},output:{clip:1},time:45};
  assemblerRecipes.magazine={name:'Обойма патронов',input:{clip:1,ammo:5},output:{magazine:1},time:45};
  assemblerRecipes.apAmmo={name:'Бронебойные ×2',input:{ammo:2,ironPlate:1},output:{apAmmo:2},time:60};
  assemblerRecipes.apMagazine={name:'Обойма бронебойных',input:{clip:1,apAmmo:5},output:{apMagazine:1},time:45};
}

// ——— турель: поля нового формата ———
buildings.forEach(b=>{
  if(b&&b.type==='turret'&&b.nmags===undefined){
    b.nmags=0;b.amags=0;b.rounds=0;b.rtype='n';
    if(b.ammo>0){b.nmags=Math.min(MAXMAGS,b.ammo);}
    delete b.ammo;delete b.mag;
  }
});

const _ma=machineAccept,_mi=machineInsert;
machineAccept=function(b,item){
  if(b&&b.type==='turret'){
    if(item==='magazine')return (b.nmags||0)<MAXMAGS;
    if(item==='apMagazine')return (b.amags||0)<MAXMAGS;
    return false;
  }
  return _ma.apply(this,arguments);
};
machineInsert=function(b,item){
  if(b&&b.type==='turret'){
    if(item==='magazine'){if((b.nmags||0)<MAXMAGS){b.nmags=(b.nmags||0)+1;return true;}return false;}
    if(item==='apMagazine'){if((b.amags||0)<MAXMAGS){b.amags=(b.amags||0)+1;return true;}return false;}
    return false;
  }
  return _mi.apply(this,arguments);
};

// ——— рука: обоймы обоих типов ———
try{
  mf.hookHand(orig=>function(x,y){
    try{
      if((mf.held()==='magazine'||mf.held()==='apMagazine')&&x>=0&&y>=0&&x<W&&y<H){
        const b=buildingAt(x,y);
        if(b&&b.type==='turret'){
          const ap=mf.held()==='apMagazine',key=ap?'amags':'nmags',I=mf.inv();
          const room=MAXMAGS-(b[key]||0),n=Math.min(I[mf.held()]||0,room,5);
          if(n>0){b[key]=(b[key]||0)+n;mf.spend(mf.held(),n);mf.render(true);}
          else mf.toast(room<=0?'Этот боезапас в турели полон (50 обойм)':'Нет обойм');
          return;
        }
      }
    }catch(e){}
    return orig.apply(this,arguments);
  });
}catch(e){}

// ——— стрельба ———
function turretTick(){
  for(const b of buildings){
    if(!b||b.type!=='turret')continue;
    if(b.cool>0){b.cool--;continue;}
    const cx=b.x+.5,cy=b.y+.5;
    let best=null,bd=TUR.range*TUR.range;
    for(const t of C.targets){
      if(t.hp<=0)continue;
      const d=(t.x-cx)*(t.x-cx)+(t.y-cy)*(t.y-cy);
      if(d<=bd){bd=d;best=t;}
    }
    if(!best)continue;
    if(!(b.rounds>0)){
      if((b.amags||0)>0){b.amags--;b.rounds=ROUNDS;b.rtype='a';}
      else if((b.nmags||0)>0){b.nmags--;b.rounds=ROUNDS;b.rtype='n';}
      else continue;
    }
    const dmg=b.rtype==='a'?DMG_A:DMG_N;
    best.hp-=dmg;b.rounds--;b.cool=TUR.cool;b.aim=Math.atan2(best.y-cy,best.x-cx);
    C.tracers.push({x0:cx,y0:cy,x1:best.x,y1:best.y,t:tick,c:b.rtype==='a'?'#8fb0ff':'#ffe27a'});
  }
}
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  try{if(!(window.__mfNet&&window.__mfNet.role&&window.__mfNet.role()==='guest'))turretTick();}catch(e){}
  return r;
};

// ——— подписи на турели ———
const _draw=draw;
draw=function(){
  const r=_draw.apply(this,arguments);
  try{
    const sz=S*zoom;
    for(const b of buildings){
      if(!b||b.type!=='turret')continue;
      const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
      if(px<-sz||py<-sz||px>canvas.width||py>canvas.height)continue;
      const total=(b.nmags||0)*ROUNDS+(b.amags||0)*ROUNDS+(b.rounds||0);
      ctx.save();ctx.font='bold '+Math.max(8,sz*.26)+'px Arial';ctx.textAlign='left';ctx.textBaseline='top';
      ctx.lineWidth=2.5;ctx.strokeStyle='rgba(0,0,0,.7)';ctx.fillStyle=total>0?'#e0e8f0':'#ff6b6b';
      const txt=String(total);ctx.strokeText(txt,px+sz*.62,py+sz*.06);ctx.fillText(txt,px+sz*.62,py+sz*.06);
      const ap=b.amags||0;
      if(ap>0){ctx.fillStyle='#5a8ad8';ctx.font='bold '+Math.max(7,sz*.2)+'px Arial';ctx.strokeText(String(ap),px+sz*.62,py+sz*.32);ctx.fillText(String(ap),px+sz*.62,py+sz*.32);}
      ctx.restore();
    }
  }catch(e){}
  return r;
};

// ——— панель ———
if(typeof describe==='function'&&typeof row==='function'){
  const _desc=describe;
  describe=function(b){
    const d=_desc.apply(this,arguments);
    try{
      if(b&&b.type==='turret'){
        d.rows=d.rows.filter(x=>!/Обойм|Выстрелов|Патроны/.test(String(x)));
        const nm=b.nmags||0,ap=b.amags||0,total=nm*ROUNDS+ap*ROUNDS+(b.rounds||0);
        d.rows.unshift(row('Обоймы обычные',nm+' / '+MAXMAGS,nm>0?'ok':'warn'));
        d.rows.splice(1,0,row('Обоймы бронебойные',ap+' / '+MAXMAGS,ap>0?'ok':'warn'));
        d.rows.splice(2,0,row('В стволе',(b.rounds||0)+' / '+ROUNDS+' ('+(b.rtype==='a'?'бронебойные':'обычные')+')'));
        d.rows.splice(3,0,row('Всего выстрелов',String(total),total>0?'ok':'bad'));
      }
    }catch(e){}
    return d;
  };
}

C.TURAP={MAXMAGS,ROUNDS,DMG_N,DMG_A,turretTick};
})();
