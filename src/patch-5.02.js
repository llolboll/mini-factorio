// 5.02 — курсоры и позиции игроков в сетевой игре. Подключается ДО patch-5.04.js: перехватывает создание канала комнаты
// (supabase.createClient -> client.channel) и вешает на него отдельное событие 'c', не трогая логику сети.
// Рисуется: цветная рамка клетки под курсором + имя, метка центра экрана игрока (за кадром — стрелка на краю экрана).
// 5.06: курсоры подписываются в канал под тем же id, что и в списке присутствия (window.__mfNet.myId), имя берётся из window.__mfNameOf(id, роль).
(function(){
'use strict';
if(!window.supabase||typeof window.supabase.createClient!=='function'){console.warn('5.02: нет supabase-js, курсоров не будет');return;}
const peers=new Map();
let netCh=null,lastCur='',lastCurT=0;
const _cc=window.supabase.createClient;
window.supabase.createClient=function(){
  const c=_cc.apply(this,arguments);
  const _ch=c.channel;
  if(typeof _ch==='function'){
    c.channel=function(name){
      const ch=_ch.apply(this,arguments);
      if(String(name).indexOf('mf-room-')===0){
        netCh=ch;
        peers.clear();
        ch.on('broadcast',{event:'c'},({payload})=>{
          const p=payload;
          if(!p||typeof p.from!=='string'||![p.x,p.y,p.cx,p.cy].every(Number.isFinite))return;
          peers.set(p.from,{x:p.x,y:p.y,cx:p.cx,cy:p.cy,r:p.r==='host'?'host':'guest',t:performance.now()});
        });
      }
      return ch;
    };
  }
  return c;
};
const fallbackId=Math.random().toString(36).slice(2,10);
const net=()=>window.__mfNet;
function sendCur(){
  const n=net();
  if(!n||!n.role()||n.players()<2||!netCh||netCh.state!=='joined')return;
  const cx=Math.round((camX+canvas.width/zoom/2)/S*10)/10,cy=Math.round((camY+canvas.height/zoom/2)/S*10)/10;
  const k=mouseX+','+mouseY+','+cx+','+cy,now=performance.now();
  if(k===lastCur&&now-lastCurT<1500)return;
  lastCur=k;lastCurT=now;
  netCh.send({type:'broadcast',event:'c',payload:{from:n.myId||fallbackId,x:mouseX,y:mouseY,cx,cy,r:n.role()}});
}
setInterval(()=>{try{sendCur();}catch(e){}},120);
function hue(id){let h=0;for(let i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))%360;return h;}
function tag(txt,x,y,col){
  ctx.font='bold 12px Arial';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.75)';
  ctx.strokeText(txt,x,y);ctx.fillStyle=col;ctx.fillText(txt,x,y);
}
function nameOf(id,r){
  let n=null;
  try{if(typeof window.__mfNameOf==='function')n=window.__mfNameOf(id,r);}catch(e){}
  return n||(r==='host'?'Хост':'Гость '+id.slice(0,2));
}
function drawCursors(){
  const now=performance.now(),sz=S*zoom,cw=canvas.width,chh=canvas.height,m=18;
  ctx.save();
  ctx.setTransform(1,0,0,1,0,0);
  peers.forEach((p,id)=>{
    if(now-p.t>5000){peers.delete(id);return;}
    const col='hsl('+hue(id)+',85%,62%)',name=nameOf(id,p.r);
    if(p.x>=0&&p.y>=0){
      const px=(p.x*S-camX)*zoom,py=(p.y*S-camY)*zoom;
      if(px>-sz&&py>-sz&&px<cw&&py<chh){
        ctx.lineWidth=2;ctx.strokeStyle=col;ctx.strokeRect(px,py,sz,sz);
        ctx.fillStyle=col;ctx.globalAlpha=.18;ctx.fillRect(px,py,sz,sz);ctx.globalAlpha=1;
        tag(name,px+2,py-4,col);
      }
    }
    const vx=(p.cx*S-camX)*zoom,vy=(p.cy*S-camY)*zoom;
    if(vx>=m&&vy>=m&&vx<=cw-m&&vy<=chh-m){
      ctx.beginPath();ctx.arc(vx,vy,6,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='rgba(0,0,0,.75)';ctx.stroke();
      tag(name,vx+10,vy+4,col);
    }else{
      const ex=Math.max(m,Math.min(cw-m,vx)),ey=Math.max(m,Math.min(chh-m,vy));
      const a=Math.atan2(vy-chh/2,vx-cw/2);
      ctx.save();ctx.translate(ex,ey);ctx.rotate(a);
      ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-8);ctx.lineTo(-8,8);ctx.closePath();
      ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='rgba(0,0,0,.75)';ctx.stroke();
      ctx.restore();
      ctx.textAlign=ex>cw/2?'right':'left';
      tag(name,ex+(ex>cw/2?-14:14),ey+4,col);
      ctx.textAlign='left';
    }
  });
  ctx.restore();
}
const _draw=draw;
draw=function(){
  const r=_draw.apply(this,arguments);
  const n=net();
  if(!n||!n.role()){if(peers.size)peers.clear();return r;}
  if(peers.size){try{drawCursors();}catch(e){}}
  return r;
};
})();
