// Облачное сохранение через Supabase (дополнение к localStorage). Вход: Google (и Яндекс, когда включён). Письма с кодом не нужны.
const SUPABASE_URL='https://bzbncztuogvtyqutctvo.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_yVlbF_c_wNxYbLOfnmlb1g_nX_L_JpY';
const SITE_URL='https://llolboll.github.io/mini-factorio/';
const ENABLE_YANDEX=false;
(function(){
  if(!window.supabase)return;
  const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,
    {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
  const $=id=>document.getElementById(id);
  const box=document.createElement('div');
  box.style.cssText='display:flex;flex-direction:column;gap:6px;border-top:1px solid rgba(127,163,184,.3);padding-top:6px';
  box.innerHTML=
   '<span style="font-size:12px;color:#9fb8c9">☁ Облако</span>'+
   '<button class="tbtn" id="cloudGoogle">Войти через Google</button>'+
   (ENABLE_YANDEX?'<button class="tbtn" id="cloudYandex">Войти через Яндекс</button>':'')+
   '<button class="tbtn" id="cloudPush">Сохранить в облако</button>'+
   '<button class="tbtn" id="cloudPull">Загрузить из облака</button>'+
   '<button class="tbtn" id="cloudOut">Выйти</button>'+
   '<span id="cloudStatus" style="font-size:11px;color:#b9d8bd" role="status"></span>';
  $('menuPanel').appendChild(box);

  const say=t=>{$('cloudStatus').textContent=t;};
  let user=null,ready=false,reconciledFor=null;

  function ui(){
    const inn=!!user;
    ['cloudGoogle','cloudYandex'].forEach(i=>{const e=$(i);if(e)e.style.display=inn?'none':'';});
    ['cloudPush','cloudPull','cloudOut'].forEach(i=>{$(i).style.display=inn?'':'none';});
    if(inn)say('Вход: '+(user.email||user.user_metadata&&user.user_metadata.name||user.id));
  }

  async function fetchCloud(){
    const {data,error}=await sb.from('saves').select('data,updated_at').eq('user_id',user.id).maybeSingle();
    if(error)throw error;
    return data;
  }

  async function push(manual){
    if(!user||(!ready&&!manual))return false;
    try{
      if(manual&&!ready){
        const row=await fetchCloud();
        if(row&&!confirm('Заменить сохранение в облаке прогрессом с этого устройства?'))return false;
      }
      const {error}=await sb.from('saves').upsert(
        {user_id:user.id,data:snapshot(),updated_at:new Date().toISOString()},{onConflict:'user_id'});
      if(error)throw error;
      ready=true;
      say('В облаке сохранено '+new Date().toLocaleTimeString('ru-RU'));
      return true;
    }catch(e){say('Облако: ошибка сохранения — '+(e.message||e));return false;}
  }

  async function pull(){
    if(!user)return;
    try{
      const row=await fetchCloud();
      if(!row){say('В облаке пока нет сохранения');return;}
      if(!confirm('Загрузить сохранение из облака? Текущий прогресс на этом устройстве будет заменён.'))return;
      restoreSave(row.data);saveLocal();ready=true;
      say('Загружено из облака');
    }catch(e){say('Облако: не удалось загрузить — '+(e.message||e));}
  }

  async function reconcile(){
    try{
      const row=await fetchCloud();
      if(!row){ready=true;await push();return;}
      const cs=Date.parse(row.data&&row.data.savedAt)||0;
      let ls=0;
      try{const raw=localStorage.getItem(SAVE_KEY);ls=raw?Date.parse(JSON.parse(raw).savedAt)||0:0;}catch(e){}
      if(cs>ls){
        if(confirm('В облаке есть более новое сохранение. Загрузить его? Прогресс на этом устройстве будет заменён.')){
          restoreSave(row.data);saveLocal();ready=true;say('Загружено из облака');
        }else{
          ready=false;
          say('Автосохранение в облако выключено. Нажми «Сохранить в облако», чтобы заменить им облачную копию.');
        }
      }else{ready=true;await push();}
    }catch(e){say('Облако недоступно: '+(e.message||e));}
  }

  // Вход идёт через верхнее окно: страницы входа Google и Яндекса нельзя открывать во фрейме.
  async function oauth(provider){
    try{
      say('Переходим к странице входа…');
      try{if(typeof saveLocal==='function')saveLocal();}catch(e){}
      const {data,error}=await sb.auth.signInWithOAuth({provider,options:{redirectTo:SITE_URL,skipBrowserRedirect:true}});
      if(error)throw error;
      (window.top||window).location.href=data.url;
    }catch(e){say('Не удалось начать вход: '+(e.message||e));}
  }

  $('cloudGoogle').onclick=()=>oauth('google');
  if(ENABLE_YANDEX&&$('cloudYandex'))$('cloudYandex').onclick=()=>oauth('custom:yandex');
  $('cloudOut').onclick=async()=>{await sb.auth.signOut();ready=false;reconciledFor=null;say('Вы вышли из облака');};
  $('cloudPush').onclick=()=>push(true);
  $('cloudPull').onclick=pull;
  $('saveGame').addEventListener('click',()=>{push();});

  sb.auth.onAuthStateChange((ev,session)=>{
    user=session?session.user:null;
    ui();
    if(user&&window.top!==window){
      try{window.top.history.replaceState(null,'',window.top.location.pathname);}catch(e){}
    }
    if(user&&reconciledFor!==user.id){
      reconciledFor=user.id;
      setTimeout(reconcile,0);
    }
  });
  ui();
  setInterval(()=>{push();},60000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)push();});
})();
