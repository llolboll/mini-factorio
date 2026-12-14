// 6.39 — патроны больше не пропадают при заправке турели. Раньше клик «Патронами» по турели клал их в старое поле ammo,
// которое турель после 6.04 не читает, — патроны списывались из инвентаря и исчезали.
// Теперь патроны сразу превращаются в обоймы: 5 обычных → 1 обойма обычных, 5 бронебойных → 1 обойма бронебойных
// (столько же, сколько в рецепте с магазином). Остаток меньше пяти остаётся в инвентаре. Манипуляторы тоже копят патроны в турели и сами собирают обоймы.
(function(){
'use strict';
try{
const mf=window.__mf,C=window.__mfCombat;
if(!mf||!C||!C.TURAP){console.warn('6.39: нет __mfCombat/обойм — правка патронов выключена');return;}
const PER=5,MAXMAGS=C.TURAP.MAXMAGS||50;
const inv=()=>mf.inv();
const toast=m=>{try{mf.toast(m);}catch(e){}};

// старые патроны, лежавшие в турели, переводим в обоймы, чтобы не пропали
for(const b of buildings){
  if(!b||b.type!=='turret')continue;
  if((b.ammo||0)>0){
    const n=Math.max(0,Math.min(Math.floor(b.ammo/PER),MAXMAGS-(b.nmags||0)));
    b.nmags=(b.nmags||0)+n;
  }
  b.ammo=0;delete b.ammo;delete b.mag;
}

// ——— рука: патроны → обоймы ———
try{
  mf.hookHand(orig=>function(x,y){
    try{
      const held=mf.held();
      if((held==='ammo'||held==='apAmmo')&&x>=0&&y>=0&&x<W&&y<H){
        const b=buildingAt(x,y);
        if(b&&b.type==='turret'){
          const ap=held==='apAmmo',key=ap?'amags':'nmags';
          const have=inv()[held]||0;
          if(have<=0){toast(ap?'Нет бронебойных патронов':'Нет патронов');return;}
          const room=Math.max(0,MAXMAGS-(b[key]||0));
          if(room<=0){toast('Этот боезапас в турели полон ('+MAXMAGS+' обойм)');return;}
          const mags=Math.min(room,Math.floor(Math.min(have,room*PER)/PER));
          if(mags<=0){toast('Нужно '+PER+' патронов на одну обойму — остаток останется в инвентаре');return;}
          const spent=mags*PER;
          b[key]=(b[key]||0)+mags;
          mf.spend(held,spent);
          toast(mags+' обойм'+(ap?' бронебойных':' обычных')+' ('+spent+' патронов) заряжено');
          try{mf.render(true);}catch(e){}
          return;
        }
      }
    }catch(e){}
    return orig.apply(this,arguments);
  });
}catch(e){console.warn('6.39: рука',e);}

// ——— манипуляторы: копят патроны в турели и собирают обоймы ———
const _ma=machineAccept;
machineAccept=function(b,item){
  if(b&&b.type==='turret'&&(item==='ammo'||item==='apAmmo')){
    const key=item==='apAmmo'?'amags':'nmags';
    return (b[key]||0)<MAXMAGS||(b.bufA||0)>0;
  }
  return _ma.apply(this,arguments);
};
const _mi=machineInsert;
machineInsert=function(b,item){
  if(b&&b.type==='turret'&&(item==='ammo'||item==='apAmmo')){
    const ap=item==='apAmmo',key=ap?'amags':'nmags',buf=ap?'bufA':'bufN';
    if((b[key]||0)>=MAXMAGS)return false;
    b[buf]=(b[buf]||0)+1;
    if(b[buf]>=PER){b[buf]-=PER;b[key]=(b[key]||0)+1;}
    return true;
  }
  return _mi.apply(this,arguments);
};

// ——— в описании турели показываем, сколько патронов копится на обойму ———
if(typeof describe==='function'&&typeof row==='function'){
  const _desc=describe;
  describe=function(b){
    const d=_desc.apply(this,arguments);
    try{
      if(b&&b.type==='turret'&&((b.bufN||0)>0||(b.bufA||0)>0)){
        const n=(b.bufN||0),a=(b.bufA||0);
        d.rows.push(row('Патроны на обойму',n+'/'+PER+(a?(' обычных, '+a+'/'+PER+' бронебойных'):''),'warn'));
      }
    }catch(e){}
    return d;
  };
}
window.__mfTurretAmmoFix=true;
}catch(e){console.warn('6.39: правка патронов не запустилась',e);}
})();
