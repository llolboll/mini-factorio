// 5.04 (перекладка руками) — синхронизация ручных действий в сетевой игре: положить предмет из руки в машину, забрать продукцию из машины
// или с ленты, забрать/положить в сундук, добыча руды и рубка деревьев. Работает поверх API window.__mfNet (patch-5.04.js)
// и хуков window.__mf.hookHand / hookChest (их добавляет загрузчик в patch-1.2.06.js).
// Действие летит всем участникам и применяется у них на временной копии инвентаря отправителя с предметом «в руке» отправителя.
(function(){
'use strict';
const N=window.__mfNet,M=window.__mf;
if(!N||!M||typeof M.hookHand!=='function'||typeof M.hookChest!=='function'){console.warn('5.04 hand: нет сетевого API или хуков инвентаря, перекладка руками не синхронизируется');return;}
const okCell=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<W&&y<H;

M.hookHand(orig=>function(x,y){
  if(!N.live())return orig.apply(this,arguments);
  const b=okCell(x,y)?buildingAt(x,y):null,hd=M.held();
  const r=orig.apply(this,arguments);
  if(r&&okCell(x,y)&&!(hd&&!b)&&!(b&&b.type==='storage'&&!hd))N.act('hand',{x,y,hd:hd||null});
  return r;
});

M.hookChest(
  orig=>function(k){
    const b=M.chest(),before=b&&b.stored?(b.stored[k]||0):0;
    const r=orig.apply(this,arguments);
    if(b&&b.stored&&N.live()){const a=before-(b.stored[k]||0);if(a>0)N.act('ct',{x:b.x,y:b.y,k,a});}
    return r;
  },
  orig=>function(k){
    const b=M.chest(),before=b&&b.stored?(b.stored[k]||0):0;
    const r=orig.apply(this,arguments);
    if(b&&b.stored&&N.live()){const a=(b.stored[k]||0)-before;if(a>0)N.act('cp',{x:b.x,y:b.y,k,a});}
    return r;
  }
);

N.on('hand',(from,d)=>{
  if(!d||!okCell(d.x,d.y))return;
  const hd=(typeof d.hd==='string'&&M.ITEMS.includes(d.hd))?d.hd:null;
  const b=buildingAt(d.x,d.y);
  if(!hd&&b&&b.type==='storage')return;
  const savedHeld=M.held(),savedTool=tool;
  tool=null;M.setHeldRaw(hd);
  try{M.handRaw(d.x,d.y);}finally{M.setHeldRaw(savedHeld);tool=savedTool;}
});

function chestAt(d){
  if(!d||!okCell(d.x,d.y)||typeof d.k!=='string'||!M.ITEMS.includes(d.k)||!Number.isInteger(d.a)||d.a<1||d.a>100)return null;
  const b=buildingAt(d.x,d.y);
  return b&&b.type==='storage'?b:null;
}
N.on('ct',(from,d)=>{
  const b=chestAt(d);if(!b)return;
  const st=b.stored||(b.stored={}),a=Math.min(d.a,st[d.k]||0);
  if(a<=0)return;
  st[d.k]-=a;if(st[d.k]<=0)delete st[d.k];
  if(res[d.k]!==undefined&&d.k!=='wood')res[d.k]=Math.max(0,res[d.k]-a);
});
N.on('cp',(from,d)=>{
  const b=chestAt(d);if(!b)return;
  const st=b.stored||(b.stored={});
  st[d.k]=(st[d.k]||0)+d.a;
  if(res[d.k]!==undefined&&d.k!=='wood')res[d.k]+=d.a;
});
})();
