// Облачное сохранение через Supabase (дополнение к localStorage). В меню — только вход через Google; остальная синхронизация идёт в фоне.
const SUPABASE_URL='https://bzbncztuogvtyqutctvo.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_yVlbF_c_wNxYbLOfnmlb1g_nX_L_JpY';
const SITE_URL='https://llolboll.github.io/mini-factorio/';
(function(){
  if(!window.supabase)return;
  const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,
    {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
  const $=id=>document.getElementById(id);
  const box=document.createElement('div');
  box.style.cssText='display:flex;flex-direction:column;gap:6px;border-top:1px solid rgba(127,163,184,.3);padding-top:6px';
  box.innerHTML='<button class="tbtn" id="cloudGoogle">Войти в аккаунт Google</button>';
  $('menuPanel').appendChild(box);

  let user=null,ready=false,reconciledFor=null;

  function ui(){
    const b=$('cloudGoogle');
    if(b)b.textContent=user?'Выйти из Google':'Войти в аккаунт Google';
  }

  async function fetchCloud(){
    const {data,error}=await sb.from('saves').select('data,updated_at').eq('user_id',user.id).maybeSingle();
    if(error)throw error;
    return data;
  }

  async function push(){
    if(!user||!ready)return false;
    try{
      const {error}=await sb.from('saves').upsert(
        {user_id:user.id,data:snapshot(),updated_at:new Date().toISOString()},{onConflict:'user_id'});
      if(error)throw error;
      return true;
    }catch(e){console.warn('cloud push',e);return false;}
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
          restoreSave(row.data);saveLocal();ready=true;
        }else{
          ready=false;
        }
      }else{ready=true;await push();}
    }catch(e){console.warn('cloud reconcile',e);}
  }

  // Вход идёт через верхнее окно: страницу Google нельзя открыть во фрейме.
  async function oauth(){
    try{
      try{if(typeof saveLocal==='function')saveLocal();}catch(e){}
      const {data,error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:SITE_URL,skipBrowserRedirect:true}});
      if(error)throw error;
      (window.top||window).location.href=data.url;
    }catch(e){alert('Не удалось начать вход: '+(e.message||e));}
  }

  $('cloudGoogle').onclick=async()=>{
    if(user){await sb.auth.signOut();ready=false;reconciledFor=null;}
    else oauth();
  };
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
