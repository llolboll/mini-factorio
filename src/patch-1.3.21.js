// 1.3.21 — админка с кодом доступа (SHA-256). Сам код в репу не кладём — только хеш.
// 1.3.23 — хеш обновлён под код 000999.
// 1.3.25 — кнопка «Тест-режим» добавляется в renderAdmin (не стирается после входа).
(function(){
'use strict';
const ADMIN_HASH='7a6a7bdfdc75d493c1893ae45b8e74a6f1ef5fad27e63e01e142fc75cc2bbcd5';
let open=false,authed=false;
const btn=document.createElement('button');btn.textContent='Админка';
btn.style.cssText='position:fixed;top:8px;right:8px;z-index:9999;padding:6px 10px;background:#12202b;color:#7fd4ff;border:1px solid #7fd4ff;border-radius:8px;cursor:pointer';
document.body.appendChild(btn);
const panel=document.createElement('div');
panel.style.cssText='position:fixed;top:44px;right:8px;z-index:9999;display:none;flex-direction:column;gap:6px;padding:12px;background:#12202b;border:2px solid #7fd4ff;border-radius:10px;color:#e8f1ff;min-width:240px;max-height:80vh;overflow:auto';
document.body.appendChild(panel);
function toast(m){try{if(window.__mf&&window.__mf.toast)window.__mf.toast(m);else console.log('[admin] '+m);}catch(e){}}
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
btn.onclick=()=>{open=!open;panel.style.display=open?'flex':'none';if(open){authed?renderAdmin():renderLogin();}};
function el(t,f){const b=document.createElement('button');b.textContent=t;b.style.cssText='padding:6px;background:#1d3a4d;color:#7fd4ff;border:1px solid #7fd4ff;border-radius:6px;cursor:pointer';b.onclick=f;panel.appendChild(b);}
function renderLogin(){panel.innerHTML='';const i=document.createElement('input');i.type='password';i.placeholder='Код админки';i.style.cssText='padding:6px;border-radius:6px;border:1px solid #7fd4ff;background:#0b1620;color:#e8f1ff';panel.appendChild(i);const b=document.createElement('button');b.textContent='Войти';b.style.cssText='padding:6px;background:#1d3a4d;color:#7fd4ff;border:1px solid #7fd4ff;border-radius:6px;cursor:pointer';b.onclick=async()=>{if(await sha(i.value)===ADMIN_HASH){authed=true;window.__mfAdmin=true;renderAdmin();}else toast('Неверный код');};panel.appendChild(b);}
function addRes(item,n){try{if(window.__mf&&window.__mf.add){window.__mf.add(item,n);toast('+'+n+' '+item);}else toast('Нет forceAdd');}catch(e){toast('Ошибка: '+e);}}
function unlockAll(){try{if(window.__mf&&window.__mf.unlocked){Object.keys(window.__mf.unlocked).forEach(k=>window.__mf.unlocked[k]=true);toast('Все исследования открыты');}else toast('Нет unlocked');}catch(e){toast('Ошибка: '+e);}}
function clearInv(){try{if(window.__mf&&window.__mf.inv){Object.keys(window.__mf.inv()).forEach(k=>window.__mf.inv()[k]=0);toast('Инвентарь очищен');}else toast('Нет inv');}catch(e){toast('Ошибка: '+e);}}
function killEnemies(){try{if(typeof enemies!=='undefined'&&Array.isArray(enemies)){enemies.length=0;toast('Враги убиты');}else toast('Врагов нет');}catch(e){toast('Ошибка: '+e);}}
function teleport(){try{if(typeof player!=='undefined'&&player){player.x=camX/S+canvas.width/(2*zoom)/S;player.y=camY/S+canvas.height/(2*zoom)/S;toast('Телепорт к центру экрана');}else toast('Нет player');}catch(e){toast('Ошибка: '+e);}}
function saveGame(){try{if(typeof save==='function'){save();toast('Сохранено');}else toast('Нет save');}catch(e){toast('Ошибка: '+e);}}
function loadGame(){try{if(typeof load==='function'){load();toast('Загружено');}else toast('Нет load');}catch(e){toast('Ошибка: '+e);}}
function renderAdmin(){panel.innerHTML='';
el('+100 железо',()=>addRes('ironPlate',100));
el('+100 медь',()=>addRes('copperPlate',100));
el('+100 уголь',()=>addRes('coal',100));
el('+100 камень',()=>addRes('stone',100));
el('+100 дерево',()=>addRes('wood',100));
el('+100 шестерни',()=>addRes('gear',100));
el('+100 платы',()=>addRes('circuit',100));
el('Открыть все исследования',unlockAll);
el('Телепорт к центру',teleport);
el('Очистить инвентарь',clearInv);
el('Убить врагов',killEnemies);
el('Сохранить',saveGame);
el('Загрузить',loadGame);
if(typeof window.__mfTestMode==='function')el('Тест-режим',window.__mfTestMode);
const fps=document.createElement('div');fps.id='admFps';fps.style.cssText='font-size:12px;color:#9fb8c9';panel.appendChild(fps);
let frames=0,last=performance.now();function loop(now){frames++;if(now-last>=1000){fps.textContent='FPS: '+frames;frames=0;last=now;}requestAnimationFrame(loop);}requestAnimationFrame(loop);
}
})();
