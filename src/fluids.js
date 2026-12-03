// Мини-Factorio — fluids
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function rebuildPipes(){
  const all=[...buildings.filter(b=>b.type==='pipe'),...underground];
  const seen=new Set();pipeNets=[];
  all.forEach(p=>{
    if(seen.has(p))return;
    const net=pipeNetwork(p);const id=pipeNets.length;
    net.forEach(n=>{seen.add(n);n.nid=id;});pipeNets.push(net);
  });
  buildings.forEach(b=>{
    if(b.type==='pump'||b.type==='boiler'||b.type==='turbine')b.adjNets=[...new Set(pipesAround(b).map(p=>p.nid))].filter(i=>i!==undefined);
  });
}
const adjacentNets=b=>(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
function updateFluid(){
  if(pipeDirty){rebuildPipes();pipeDirty=false;}
  pipeNets.forEach(net=>{
    const fluid=networkFluid(net);if(!fluid)return;
    const total=networkAmount(net),per=Math.floor(total/net.length);let extra=total-per*net.length;
    net.forEach(n=>{n.fluid=fluid;n.amount=per+(extra-->0?1:0);});
  });
  buildings.forEach(b=>{
    if(b.type==='miner'){
      const mt=b.electric?MINER_TIME/2:MINER_TIME;
      let run=true;
      if(b.electric&&b.timer<mt){const dr=MINER_POWER*powerUse/TPS;if(b.powered&&res.power>=dr)res.power-=dr;else run=false;}
      b.noPower=!run;
      if(run){
        b.timer++;
        if(b.timer>=mt){
          if(!b.buffer){b.buffer=b.resource;b.bufCount=1;}
          if(minerEject(b)){
            b.buffer=null;b.bufCount=0;b.timer=0;
            b.extra=(b.extra||0)+minerBonus;
            if(b.extra>=1){b.extra-=1;b.timer=mt-1;}
          }else b.timer=mt;
        }
      }
    }
    if(b.type==='pump'){
      b.timer++;
      if(b.timer>=PUMP_TIME){b.timer=0;
        const nets=adjacentNets(b);
        if(nets.length){const net=nets[0];const fluid=networkFluid(net);if(!fluid||fluid==='water')addToNetwork(net,'water',1);}
      }
    }
    if(b.type==='boiler'){
      if(b.burn>0)b.burn--;
      b.timer++;
      if(b.timer>=TPS){
        b.timer=0;
        if(b.fuel<=0&&b.coal>0){b.coal--;b.fuel=STEAM_PER_COAL;}
        if(b.fuel>0){
          let waterNet=null,steamNet=null;
          for(const net of adjacentNets(b)){const f=networkFluid(net);
            if(!waterNet&&f==='water'&&networkAmount(net)>0)waterNet=net;
            if(!steamNet&&(!f||f==='steam'))steamNet=net;}
          if(waterNet&&steamNet&&takeFromNetwork(waterNet,1)){
            if(addToNetwork(steamNet,'steam',1)){b.fuel--;b.burn=TPS;}
            else addToNetwork(waterNet,'water',1);
          }
        }
      }
    }
    if(b.type==='turbine'){
      let steamNet=null;
      for(const net of adjacentNets(b)){if(networkFluid(net)==='steam'&&networkAmount(net)>0){steamNet=net;break;}}
      if(steamNet&&res.power<POWER_CAP){b.timer++;b.run=tick;if(b.timer>=TPS){b.timer=0;if(b.connected&&takeFromNetwork(steamNet,1))res.power=Math.min(POWER_CAP,res.power+TURBINE_POWER);}}
    }
    if(b.type==='furnace'&&b.recipe&&!b.buffer){
      const recipe=furnaceRecipes[b.recipe];
      const hasOre=Object.entries(recipe.input).every(([item,need])=>(b.inputs[item]||0)>=need);
      if(hasOre){
        if(b.fuel<=0&&b.coal>0){b.coal--;b.fuel=SMELTS_PER_COAL;}
        if(b.fuel>0){
          b.timer++;
          if(b.timer>=craftTime(b,recipe)){
            b.timer=0;b.fuel--;
            Object.entries(recipe.input).forEach(([item,need])=>b.inputs[item]-=need);
            const out=Object.keys(recipe.output)[0];
            b.buffer=out;b.bufCount=recipe.output[out];
          }
        }
      }
    }
    if(b.type==='efurnace'&&b.recipe&&!b.buffer){
      const recipe=furnaceRecipes[b.recipe];
      const hasOre=Object.entries(recipe.input).every(([item,need])=>(b.inputs[item]||0)>=need);
      const drain=EFURNACE_POWER*powerUse/TPS;
      if(hasOre&&b.powered&&res.power>=drain){
        res.power-=drain;
        b.timer++;
        if(b.timer>=craftTime(b,recipe)){
          b.timer=0;
          Object.entries(recipe.input).forEach(([item,need])=>b.inputs[item]-=need);
          const out=Object.keys(recipe.output)[0];
          b.buffer=out;b.bufCount=recipe.output[out];
        }
      }
    }
    if(b.type==='assembler'&&b.recipe&&!b.buffer){
      const recipe=assemblerRecipes[b.recipe];
      const hasAll=Object.entries(recipe.input).every(([item,need])=>(b.inputs[item]||0)>=need);
      const drain=ASM_POWER*powerUse/TPS;
      if(hasAll&&b.powered&&res.power>=drain){
        res.power-=drain;
        b.timer++;
        if(b.timer>=craftTime(b,recipe)){
          b.timer=0;
          Object.entries(recipe.input).forEach(([item,need])=>b.inputs[item]-=need);
          const out=Object.keys(recipe.output)[0];
          b.buffer=out;b.bufCount=recipe.output[out];
        }
      }
    }
    if(b.type==='lab'){
      b.working=false;
      const tt=currentTech?techs[currentTech]:null;
      if(tt&&b.packs>0&&(!tt.green||(b.gpacks||0)>0)){
        const dr=LAB_POWER*powerUse/TPS;
        if(b.powered&&res.power>=dr){
          res.power-=dr;b.working=true;b.timer++;
          if(b.timer>=LAB_TIME/(1+0.1*lvl('labSpeed'))){b.timer=0;b.packs--;if(tt.green)b.gpacks--;addResearch(1);}
        }
      }
    }
  });
}
