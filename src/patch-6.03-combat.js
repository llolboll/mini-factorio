// 6.03 — обоймы. Патроны (1 шт) остаются, но в турель заряжаются ОБОЙМЫ по 5 патронов.
// • Обойма крафтится из 5 патронов (в инвентаре во вкладке «Детали» или в сборщике: рецепт «Обойма ×1»).
// • В турель влезает до 50 обойм = 250 выстрелов. Подаётся манипулятором (с конвейера/сундука) или вручную: обойма в руку → клик по турели.
// • В панели турели видны обоймы, патроны в стволе и общее число выстрелов.
(function(){
'use strict';
const mf=window.__mf,C=window.__mfCombat;
if(!mf||!C||!C.TUR){console.warn('6.03: нет __mfCombat — обоймы выключены');return;}
const TUR=C.TUR;
TUR.mag=5;TUR.maxAmmo=50;

names.magazine='Обойма';itemColors.magazine='#e0b84c';
names.ammo=names.ammo||'Патроны';
buildingNames.turret='Мини-турель';
stats.turret='Стреляет по врагам в радиусе 7 клеток. Заряжается обоймами по 5 патронов, влезает до 50 обойм (250 выстрелов). Обоймы подаются манипулятором или кладутся вручную.';

try{mf.SV.magazine='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="24" height="14" rx="2" fill="#e0b84c" stroke="#5a4510" stroke-width="1.5"/><path d="M7 10V5h4v5M13 10V5h4v5M19 10V5h4v5M25 10V5h2v5" stroke="#b5651d" stroke-width="2"/><path d="M4 16h24" stroke="#8a6a10" stroke-width="1.2" opacity=".6"/><text x="16" y="22" font-size="9" font-family="Arial" font-weight="bold" fill="#3a2a08" text-anchor="middle">5</text></svg>';}catch(e){}

// рецепты: обойма из 5 патронов — и вручную, и в сборщике
try{
  if(!mf.RB.magazine){const r={id:'magazine',out:'magazine',n:1,in:{ammo:5},t:1,cat:'part'};mf.R.push(r);mf.RB.magazine=r;}
}catch(e){}
if(typeof assemblerRecipes!=='undefined'&&!assemblerRecipes.magazine){
  assemblerRecipes.magazine={name:'Обойма ×1',input:{ammo:5},output:{magazine:1},time:45};
}

// манипулятор кладёт обоймы в турель
if(typeof machineAccept==='function'&&typeof machineInsert==='function'){
  const _ma=machineAccept,_mi=machineInsert;
  machineAccept=function(b,item){
    if(b&&b.type==='turret')return item==='magazine'&&(b.ammo||0)<TUR.maxAmmo;
    return _ma.apply(this,arguments);
  };
  machineInsert=function(b,item){
    if(b&&b.type==='turret'&&item==='magazine'){
      if((b.ammo||0)<TUR.maxAmmo){b.ammo=(b.ammo||0)+1;return true;}
      return false;
    }
    return _mi.apply(this,arguments);
  };
}

// рука: обойма → клик по турели
try{
  mf.hookHand(orig=>function(x,y){
    try{
      if(mf.held()==='magazine'&&x>=0&&y>=0&&x<W&&y<H){
        const b=buildingAt(x,y);
        if(b&&b.type==='turret'){
          const I=mf.inv(),room=TUR.maxAmmo-(b.ammo||0),n=Math.min(I.magazine||0,room,5);
          if(n>0){b.ammo=(b.ammo||0)+n;mf.spend('magazine',n);mf.render(true);}
          else mf.toast(room<=0?'В турели полный боезапас (50 обойм)':'Нет обойм');
          return;
        }
      }
    }catch(e){}
    return orig.apply(this,arguments);
  });
}catch(e){console.warn('6.03: ручная подача обойм недоступна',e);}

// панель информации: обоймы и выстрелы
if(typeof describe==='function'&&typeof row==='function'){
  const _desc=describe;
  describe=function(b){
    const d=_desc.apply(this,arguments);
    try{
      if(b&&b.type==='turret'&&b.ammo!==undefined){
        d.rows=d.rows.filter(r=>String(r).indexOf('Патроны')<0&&String(r).indexOf('Прочность')<0);
        d.rows.unshift(row('Обоймы',(b.ammo||0)+' / '+TUR.maxAmmo,(b.ammo||0)>0?'ok':'warn'));
        d.rows.splice(1,0,row('Выстрелов',String((b.ammo||0)*5+(b.mag||0)),((b.ammo||0)*5+(b.mag||0))>0?'ok':'bad'));
        if(b.hp!==undefined)d.rows.push(row('Прочность',Math.ceil(b.hp)+' / '+b.maxhp,b.hp<b.maxhp?'warn':'ok'));
      }
    }catch(e){}
    return d;
  };
}
})();
