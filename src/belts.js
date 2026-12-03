// Мини-Factorio — belts
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function moveItems(){
  items.forEach(i=>i.progress+=BELT_STEP*beltMult);
  const next=[];
  for(const it of items){
    if(it.progress<1){next.push(it);continue;}
    const belt=beltAt(it.x,it.y);
    if(!belt){it.progress=1;next.push(it);continue;}
    if(belt.type==='ubelt'&&belt.role==='in'){
      if(belt.partner&&putOnBelt(belt.partner,it.item,it.lane))continue;
      it.progress=1;next.push(it);continue;
    }
    const d=dirs[belt.dir],nx=belt.x+d[0],ny=belt.y+d[1];
    if(nx<0||ny<0||nx>=W||ny>=H){it.progress=1;next.push(it);continue;}
    const target=buildingAt(nx,ny);
    if(!target){it.progress=1;next.push(it);continue;}
    if(isBeltLike(target)){
      if(target.type==='ubelt'&&target.role==='out'){it.progress=1;next.push(it);continue;}
      if(target.dir===(belt.dir+2)%4){it.progress=1;next.push(it);continue;}
      if(putOnBelt(target,it.item,it.lane))continue;
      it.progress=1;next.push(it);
    }
    else if(target.type==='splitter'){
      if(belt.dir===target.dir&&!target.buffer){target.buffer={item:it.item,lane:it.lane};}
      else{it.progress=1;next.push(it);}
    }
    else{it.progress=1;next.push(it);}
  }
  items=next;
}
function updateSplitters(){
  buildings.filter(b=>b.type==='splitter'&&b.parts&&b.parts[0]===b).forEach(sp=>{
    const d=dirs[sp.dir];
    const order=sp.side===0?[0,1]:[1,0];
    sp.parts.forEach(part=>{
      if(!part.buffer)return;
      for(const idx of order){
        const outPart=sp.parts[idx];
        const out=buildingAt(outPart.x+d[0],outPart.y+d[1]);
        if(isBeltLike(out)&&out.dir!==(sp.dir+2)%4&&!(out.type==='ubelt'&&out.role==='out')){
          const lane=part.buffer.lane;
          if(putOnBelt(out,part.buffer.item,lane)||putOnBelt(out,part.buffer.item,1-lane)){
            part.buffer=null;sp.side=1-idx;return;
          }
        }
      }
    });
  });
}
function updateInserters(){
  buildings.filter(b=>b.type==='inserter').forEach(ins=>{
    if(keys['q']||keys['й']){ins.held=null;ins.timer=0;return;}
    const long=!!ins.long;
    const speed=(ins.electric?15:30)/inserterMult;
    ins.timer++;
    if(ins.timer<speed)return;
    if(ins.electric&&!ins.held&&(!ins.powered||res.power<1))return;
    const back=(ins.dir+2)%4;
    const [sx,sy]=dirs[back],source=buildingAt(ins.x+sx*(long?2:1),ins.y+sy*(long?2:1));
    const [tx,ty]=dirs[ins.dir],target=buildingAt(ins.x+tx*(long?2:1),ins.y+ty*(long?2:1));
    if(!ins.held){
      if(isBeltLike(source)){const item=takeFromBelt(source);if(item){ins.held=item;ins.timer=0;if(ins.electric)res.power-=powerUse;}}
      else if(source&&machineOutput(source)){ins.held=machineTake(source);ins.timer=0;if(ins.electric)res.power-=powerUse;}
    }else{
      let done=false;
      if(isBeltLike(target)){for(const lane of [0,1])if(putOnBelt(target,ins.held,lane)){done=true;break;}}
      else if(target&&machineAccept(target,ins.held))done=machineInsert(target,ins.held);
      if(done){ins.held=null;ins.timer=0;}
    }
  });
}
