// Мини-Factorio — buildings
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

const buildingAt=(x,y)=>(x<0||y<0||x>=W||y>=H)?undefined:occ.get(y*W+x);
const isBeltLike=b=>!!b&&(b.type==='belt'||b.type==='ubelt');
const beltAt=(x,y)=>{const b=buildingAt(x,y);return isBeltLike(b)?b:null;};
const undergroundAt=(x,y)=>underground.find(p=>p.x===x&&p.y===y);
function addBuilding(b){
  b.w=b.w||1;b.h=b.h||1;
  buildings.push(b);powerDirty=true;pipeDirty=true;
  for(let dy=0;dy<b.h;dy++)for(let dx=0;dx<b.w;dx++)occ.set((b.y+dy)*W+(b.x+dx),b);
}
function removeBuilding(b){
  let list=[b];
  if(b.type==='splitter'&&b.parts)list=b.parts;
  if(b.type==='ubelt'&&b.partner)list=[b,b.partner];
  list.forEach(p=>{
    const idx=buildings.indexOf(p);if(idx>=0)buildings.splice(idx,1);
    powerDirty=true;pipeDirty=true;if(p.type==='pole')res.wood+=1;
    for(let dy=0;dy<p.h;dy++)for(let dx=0;dx<p.w;dx++){occ.delete((p.y+dy)*W+(p.x+dx));items=items.filter(i=>!(i.x===p.x+dx&&i.y===p.y+dy));}
  });
}
function removeAt(x,y){
  if(x<0||y<0||x>=W||y>=H)return;
  const b=buildingAt(x,y);
  if(b){removeBuilding(b);return;}
  const u=undergroundAt(x,y);
  if(u){underground=underground.filter(p=>p!==u);pipeDirty=true;}
  else chopTree(x,y);
}
function perimeter(b){
  const c=[];
  for(let i=0;i<b.w;i++){c.push([b.x+i,b.y-1],[b.x+i,b.y+b.h]);}
  for(let j=0;j<b.h;j++){c.push([b.x-1,b.y+j],[b.x+b.w,b.y+j]);}
  return c;
}
function pipesAround(b){
  const out=[];
  perimeter(b).forEach(([x,y])=>{
    const p=buildingAt(x,y);if(p&&p.type==='pipe')out.push(p);
    const u=undergroundAt(x,y);if(u)out.push(u);
  });
  return out;
}
function sizeOf(t,r){
  if(t==='miner'||t==='assembler'||t==='turbine'||t==='electricFurnace'||t==='efurnace'||t==='lab'||t==='electricMiner')return{w:3,h:3};
  if(t==='furnace')return{w:2,h:2};
  if(t==='boiler')return(r%2===0)?{w:3,h:2}:{w:2,h:3};
  return{w:1,h:1};
}
function topLeft(t,x,y){
  const s=sizeOf(t,rot);
  return{x:x-Math.floor((s.w-1)/2),y:y-Math.floor((s.h-1)/2),w:s.w,h:s.h};
}
function splitterSecondCell(x,y,dir){const p=dirs[(dir+1)%4];return{x:x+p[0],y:y+p[1]};}
function findUPartner(x,y,dir){
  const d=dirs[dir];
  for(let k=1;k<=UB_RANGE;k++){
    const b=buildingAt(x-d[0]*k,y-d[1]*k);
    if(b&&b.type==='ubelt'){
      if(b.dir===dir&&b.role==='in'&&!b.partner)return b;
      return null;
    }
  }
  return null;
}
function footprintInfo(t,x,y){
  const tl=topLeft(t,x,y);
  let ore={ironOre:0,copperOre:0,coal:0},water=0,blocked=false,out=false;
  for(let dy=0;dy<tl.h;dy++)for(let dx=0;dx<tl.w;dx++){
    const cx=tl.x+dx,cy=tl.y+dy;
    if(cx<0||cy<0||cx>=W||cy>=H){out=true;continue;}
    if(buildingAt(cx,cy))blocked=true;
    const g=grid[cy][cx].type;
    if(g==='water')water++;
    if(g==='tree')blocked=true;
    if(oreTypes.includes(g))ore[g]++;
  }
  return{tl,ore,water,blocked,out};
}
function canPlace(t,x,y){
  if(x<0||y<0||x>=W||y>=H)return false;
  if(!toolUnlocked(t))return false;
  if(t==='axe')return grid[y][x].type==='tree';
  if(t==='pole'&&res.wood<1)return false;
  if(t==='splitter'){
    const c=splitterSecondCell(x,y,rot);
    if(buildingAt(x,y)||c.x<0||c.y<0||c.x>=W||c.y>=H||buildingAt(c.x,c.y))return false;
    return grid[y][x].type!=='water'&&grid[c.y][c.x].type!=='water'&&grid[y][x].type!=='tree'&&grid[c.y][c.x].type!=='tree';
  }
  if(t==='undergroundPipe')return !undergroundAt(x,y)&&grid[y][x].type!=='tree';
  const f=footprintInfo(t,x,y);
  if(f.out||f.blocked)return false;
  if(t==='pump')return grid[y][x].type==='water';
  if(f.water>0)return false;
  if(t==='miner'||t==='electricMiner'){const total=f.ore.ironOre+f.ore.copperOre+f.ore.coal;return total>=3;}
  return true;
}
