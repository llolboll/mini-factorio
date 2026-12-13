// 6.09 — загрязнение отключено. Карта загрязнения очищается каждую секунду (и сразу при загрузке), поэтом ничего не накапливается.
// Система 6.0 (window.__mfPollution) остаётся как задел под врагов. Включить обратно: window.__mfPollution.setEnabled(true) в консоли.
(function(){
'use strict';
const A=window.__mfPollution;
if(!A||typeof step!=='function')return;
let on=false;
try{on=localStorage.getItem('mf-pol-on')==='1';}catch(e){}
const wipe=()=>{try{A.chunks().clear();}catch(e){}};
if(!on)wipe();
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  if(!on&&tick%TPS===0)wipe();
  return r;
};
A.enabled=()=>on;
A.setEnabled=v=>{on=!!v;try{localStorage.setItem('mf-pol-on',on?'1':'0');}catch(e){}if(!on)wipe();};
})();
