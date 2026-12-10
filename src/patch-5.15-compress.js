// 5.15 — сжатие миров в базе (Supabase).
// Мир в базе хранится как JSON (data jsonb) и легко занимает мегабайты. Теперь при «☁ Сохранить в базу» мир сжимается gzip
// (CompressionStream) и кладётся в data как {mfz:1,enc:'gzip+b64',size:<байт до сжатия>,d:'<base64>'}; при «⬇ Загрузить из базы» такой мир
// разжимается обратно, а старые несжатые миры читаются как раньше. Реализовано обёрткой над fetch для REST-запросов к таблице worlds,
// поэтому код 1.4.15 (сохранение/загрузка) не менялся. Если сжатие не сделало данные меньше или браузер не умеет gzip — пишется как раньше.
// Кнопка «🗜 Сжать все миры в базе» (меню и стартовый экран) один раз пересжимает уже лежащие в базе миры: каждый мир сначала разжимается обратно
// и сверяется с оригиналом, и только потом заменяется.
(function(){
'use strict';
if(typeof CompressionStream!=='function'||typeof DecompressionStream!=='function'){console.warn('5.15: браузер без CompressionStream — сжатие выключено');return;}
const HOST='https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds';
const _fetch=window.fetch.bind(window);
const say=m=>{const x=document.getElementById('wbMsg');if(x)x.textContent=m;try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};

function toB64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s);}
function fromB64(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
async function pipe(stream,bytes){
  const w=stream.writable.getWriter();w.write(bytes);w.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
const isZ=d=>!!d&&typeof d==='object'&&d.mfz===1&&typeof d.d==='string';
async function pack(data){
  const json=JSON.stringify(data),raw=new TextEncoder().encode(json);
  const z=await pipe(new CompressionStream('gzip'),raw);
  const out={mfz:1,enc:'gzip+b64',size:raw.length,d:toB64(z)};
  return JSON.stringify(out).length<json.length?out:data;
}
async function unpack(obj){
  const u8=await pipe(new DecompressionStream('gzip'),fromB64(obj.d));
  return JSON.parse(new TextDecoder().decode(u8));
}

window.fetch=async function(input,init){
  const url=typeof input==='string'?input:(input&&input.url)||'';
  if(url.indexOf(HOST)!==0)return _fetch(input,init);
  const method=String((init&&init.method)||(input&&input.method)||'GET').toUpperCase();
  if((method==='POST'||method==='PATCH'||method==='PUT')&&init&&typeof init.body==='string'){
    try{
      const b=JSON.parse(init.body);
      const rows=Array.isArray(b)?b:[b];
      for(const r of rows){if(r&&r.data&&typeof r.data==='object'&&!isZ(r.data))r.data=await pack(r.data);}
      init=Object.assign({},init,{body:JSON.stringify(Array.isArray(b)?rows:rows[0])});
    }catch(e){console.warn('5.15: не удалось сжать мир перед отправкой, пишу как есть',e);}
  }
  const res=await _fetch(input,init);
  if(method==='GET'&&res.ok&&/[?&]select=[^&]*\bdata\b/.test(url)){
    try{
      const rows=await res.clone().json();
      if(Array.isArray(rows)&&rows.some(r=>r&&isZ(r.data))){
        for(const r of rows){if(r&&isZ(r.data))r.data=await unpack(r.data);}
        return new Response(JSON.stringify(rows),{status:res.status,statusText:res.statusText,headers:res.headers});
      }
    }catch(e){console.warn('5.15: не удалось разжать мир из базы',e);}
  }
  return res;
};

// ——— разовое сжатие уже лежащих в базе миров ———
function key(){let k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;if(!k){try{k=localStorage.getItem('mf-supabase-key');}catch(e){}}return k?String(k).trim():'';}
const hdr=()=>({'apikey':key(),'Authorization':'Bearer '+key(),'Content-Type':'application/json'});
const kb=n=>Math.round(n/1024)+' КБ';
async function compressAll(){
  const nickEl=document.getElementById('wbNick');
  let nick=nickEl?String(nickEl.value||'').trim():'';
  if(!nick){try{nick=localStorage.getItem('mf-nick-nick')||'';}catch(e){}}
  if(!nick){say('Введи ник, чтобы сжать его миры в базе.');return;}
  if(!key()){say('Нет ключа Supabase.');return;}
  const q=HOST+'?nickname=eq.'+encodeURIComponent(nick);
  say('Читаю миры из базы…');
  const r=await _fetch(q+'&select=name,data',{headers:hdr()});
  if(!r.ok){say('Ошибка базы: HTTP '+r.status);return;}
  const rows=await r.json();
  let before=0,after=0,done=0,skip=0;
  for(const row of rows){
    if(isZ(row.data)){skip++;continue;}
    const orig=JSON.stringify(row.data);
    const packed=await pack(row.data);
    if(!isZ(packed)){skip++;continue;}
    const back=JSON.stringify(await unpack(packed));
    if(back!==orig){console.warn('5.15: проверка разжатия не сошлась, мир пропущен:',row.name);skip++;continue;}
    const p=await _fetch(q+'&name=eq.'+encodeURIComponent(row.name),{method:'PATCH',headers:hdr(),body:JSON.stringify({data:packed})});
    if(!p.ok){console.warn('5.15: не удалось обновить',row.name,p.status);skip++;continue;}
    before+=orig.length;after+=JSON.stringify(packed).length;done++;
    say('Сжато миров: '+done+' из '+rows.length+'…');
  }
  say(done?('Сжато миров: '+done+' ('+kb(before)+' → '+kb(after)+'), пропущено: '+skip):('Нечего сжимать: миров '+rows.length+', уже сжатых или не уменьшающихся '+skip));
  try{if(window.__mfCloud&&window.__mfCloud.refresh)window.__mfCloud.refresh();}catch(e){}
}
window.__mfCompressAll=compressAll;

function addButtons(){
  const menu=document.getElementById('menuPanel');
  if(menu&&!document.getElementById('mfZipAll')){
    const b=document.createElement('button');b.id='mfZipAll';b.className='tbtn';b.textContent='🗜 Сжать все миры в базе';
    b.onclick=()=>compressAll().catch(e=>say('Ошибка сжатия: '+e.message));
    menu.appendChild(b);
  }
  const row=document.querySelector('.wb-cloud-btns');
  if(row&&!document.getElementById('mfZipAll2')){
    const b=document.createElement('button');b.id='mfZipAll2';b.textContent='🗜 Сжать все';
    b.onclick=()=>compressAll().catch(e=>say('Ошибка сжатия: '+e.message));
    row.appendChild(b);
  }
}
addButtons();
})();
