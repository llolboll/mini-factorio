// Мини-Factorio — изменяемое состояние игры
// Извлечено из mini-factorio-1.1.html без изменения значений.

let POWER_CAP=1000;
let beltMult=1,minerBonus=0,FURN_MULT=1,ASM_MULT=1;
let pipeDirty=true,powerDirty=true,pipeNets=[],powerLinks=[];
let inserterMult=1,powerUse=1,WIRE_RANGE=12,COVER_R=2;
const res={ironOre:0,copperOre:0,coal:0,ironPlate:0,copperPlate:0,gear:0,wire:0,circuit:0,redScience:0,greenScience:0,wood:0,power:0};
const names={ironOre:'Железная руда',copperOre:'Медная руда',coal:'Уголь',ironPlate:'Железная пластина',copperPlate:'Медная пластина',gear:'Шестерня',wire:'Медный провод',circuit:'Электронная схема',redScience:'Красная наука',greenScience:'Зелёная наука',beltPart:'Деталь конвейера',inserterPart:'Деталь манипулятора'};
const itemColors={ironOre:'#9fb3c8',copperOre:'#e8a15c',coal:'#222',ironPlate:'#dfe6ee',copperPlate:'#e8a15c',gear:'#ffd166',wire:'#d9894a',circuit:'#7ee787',redScience:'#ff4d4d',greenScience:'#4cc45a',beltPart:'#d6a62a',inserterPart:'#c8742a'};
let grid=[],buildings=[],underground=[],items=[],tool='miner',rot=0,won=false,mouseX=-1,mouseY=-1,tick=0;
const keys={};
const occ=new Map();
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
const arrows=['→','↓','←','↑'];
const oreTypes=['ironOre','copperOre','coal'];
let lv={},techProg={},currentTech=null;
const lvl=k=>lv[k]||0;
const toolUnlocked=t=>!toolTech[t]||lvl(toolTech[t])>=1;
const techCost=k=>techs[k].cost(lvl(k));
const techAvailable=k=>techs[k].need.every(n=>lvl(n)>=1)&&(techs[k].inf||lvl(k)<1);
