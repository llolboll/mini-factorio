// Мини-Factorio — кэш земли и руды: каждая клетка рисуется один раз в чанк 16×16, дальше выводится готовой картинкой.
// Переопределяет drawTerrain из render.js. Должен загружаться после render.js.
// Вода анимирована, поэтому она не кэшируется и рисуется исходной функцией.
// Если тип клетки изменился (срубили дерево, новая карта, загрузка), клетка перерисовывается сама.
// Мир большой, поэтому число чанков ограничено (CAP): самые давно не используемые удаляются, и при возвращении рисуются заново.
(function(){
  const CT=16,CS=CT*S,CAP=180;
  const chunks=new Map();
  let seq=0;
  const baseDraw=drawTerrain;

  function chunkAt(cx,cy){
    const key=cy*8192+cx;
    let c=chunks.get(key);
    if(!c){
      if(chunks.size>=CAP){
        let ok=null,ou=Infinity;
        chunks.forEach((v,k)=>{if(v.u<ou){ou=v.u;ok=k;}});
        if(ok!==null)chunks.delete(ok);
      }
      const cv=document.createElement('canvas');
      cv.width=cv.height=CS;
      c={cv,g:cv.getContext('2d'),t:new Array(CT*CT),u:0};
      chunks.set(key,c);
    }
    c.u=++seq;
    return c;
  }

  function rockG(g,px,py,r,base,light,seed){
    g.beginPath();
    for(let i=0;i<6;i++){const a=i*Math.PI/3+seed,rad=r*(0.75+0.35*hsh(seed,i,3));g.lineTo(px+Math.cos(a)*rad,py+Math.sin(a)*rad);}
    g.closePath();g.fillStyle=base;g.fill();
    g.beginPath();g.arc(px-r*.25,py-r*.3,r*.35,0,Math.PI*2);g.fillStyle=light;g.fill();
  }

  function paintTile(g,x,y,px,py){
    const t=grid[y][x].type;
    const v=hsh(x,y,0),v2=hsh(x>>2,y>>2,1);
    const sr=Math.round(198+v*10+v2*14),sg=Math.round(158+v*10+v2*12),sb=Math.round(94+v*8+v2*8);
    g.clearRect(px,py,S,S);
    g.fillStyle='rgb('+sr+','+sg+','+sb+')';g.fillRect(px,py,S,S);
    if(t==='ground'||t==='tree'){
      if(t==='tree'){g.fillStyle='rgba(70,100,40,.28)';g.fillRect(px,py,S,S);}
      g.fillStyle='rgba(120,80,30,.22)';
      for(let i=0;i<2;i++){g.fillRect(px+hsh(x,y,5+i)*S*.9,py+hsh(x,y,8+i)*S*.9,2,2);}
      return;
    }
    g.fillStyle=t==='coal'?'rgba(40,30,20,.28)':'rgba(90,60,25,.20)';g.fillRect(px,py,S,S);
    const cfg={ironOre:['#7d8a99','#cdd6e0'],copperOre:['#c8733f','#f2b88a'],coal:['#222426','#60666b']}[t];
    if(!cfg)return;
    for(let i=0;i<4;i++){
      const rx=px+(0.15+0.7*hsh(x,y,10+i))*S,ry=py+(0.15+0.7*hsh(x,y,20+i))*S,rr_=3.2+hsh(x,y,30+i)*3.2;
      rockG(g,rx,ry,rr_,cfg[0],cfg[1],hsh(x,y,40+i)*6);
    }
  }

  drawTerrain=function(x,y){
    const type=grid[y][x].type;
    if(type==='water'){baseDraw(x,y);return;}
    const c=chunkAt(x>>4,y>>4),lx=x&15,ly=y&15,i=ly*CT+lx;
    if(c.t[i]!==type){paintTile(c.g,x,y,lx*S,ly*S);c.t[i]=type;}
    const sz=S*zoom,px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
    const L=Math.round(px),T=Math.round(py),R=Math.round(px+sz),B=Math.round(py+sz);
    ctx.drawImage(c.cv,lx*S,ly*S,S,S,L,T,R-L,B-T);
  };
})();
