// 5.14 — чистим консоль: Multiple GoTrueClient instances.
// Игра не использует вход в аккаунт (только публичный ключ, REST и realtime-каналы), но каждый supabase.createClient
// заводит свой GoTrueClient с одним и тем же ключом хранилища sb-<проект>-auth-token, отсюда предупреждение.
// Каждому клиенту даём свой storageKey и отключаем сессию (persistSession/autoRefreshToken/detectSessionInUrl = false).
// Подключается ПОСЛЕ 5.08-reconnect, ДО 5.04.
(function(){
'use strict';
if(!window.supabase||typeof window.supabase.createClient!=='function'){console.warn('5.14: нет supabase-js — чистка предупреждений выключена');return;}
const _cc=window.supabase.createClient;
let n=0;
const rid=Math.random().toString(36).slice(2,8);
window.supabase.createClient=function(url,key,opts){
  const o=Object.assign({},opts||{});
  o.auth=Object.assign({storageKey:'mf-auth-'+rid+'-'+(++n),persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},o.auth||{});
  return _cc.call(this,url,key,o);
};
})();
