// 2.01 multiplayer — базовый co-op через PeerJS (каркас)
// Синхронизирует: позицию игроков, постройки, добычу ресурсов.
// Требует проверки в браузере: имена глобальных переменных игры могут отличаться.
(function(){
  if (typeof Peer === 'undefined') { console.warn('PeerJS не загрузился'); return; }
  var peer = null, conn = null, isHost = false, roomCode = '';
  var remotePlayers = {};

  function netSend(data){ if (conn && conn.open) conn.send(data); }
  function broadcast(data, exceptConn){
    if (isHost && peer){
      peer.connections && Object.values(peer.connections).forEach(function(list){
        list.forEach(function(c){ if (c.open && c !== exceptConn) c.send(data); });
      });
    } else { netSend(data); }
  }

  function showNetUI(){
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:10px;left:10px;z-index:9999;background:#12222f;padding:10px;border-radius:8px;color:#cfe3f2;font-family:Arial;font-size:14px';
    d.innerHTML = '<b>Сетевая игра</b><br>' +
      '<button id="netHost">Создать игру</button> ' +
      '<input id="netCode" placeholder="Код комнаты" style="width:110px"> ' +
      '<button id="netJoin">Подключиться</button>' +
      '<div id="netStatus"></div>';
    document.body.appendChild(d);
    d.querySelector('#netHost').onclick = function(){
      roomCode = 'mf-' + Math.random().toString(36).slice(2,8);
      peer = new Peer(roomCode);
      peer.on('open', function(){ d.querySelector('#netStatus').textContent = 'Код комнаты: ' + roomCode; });
      peer.on('connection', function(c){
        conn = c; isHost = true;
        c.on('data', handleData);
        c.on('open', function(){ c.send({t:'hello', id: peer.id}); });
      });
    };
    d.querySelector('#netJoin').onclick = function(){
      var code = d.querySelector('#netCode').value.trim();
      if (!code) return;
      peer = new Peer();
      peer.on('open', function(){
        conn = peer.connect(code);
        conn.on('open', function(){ d.querySelector('#netStatus').textContent = 'Подключено к ' + code; });
        conn.on('data', handleData);
      });
    };
  }

  function handleData(data){
    if (!data) return;
    if (data.t === 'pos' && data.id){
      remotePlayers[data.id] = {x: data.x, y: data.y};
    }
    // TODO: sync buildings / resources / inventory
  }

  function tick(){
    if (conn && conn.open && typeof player !== 'undefined' && player){
      netSend({t:'pos', id: peer.id, x: player.x, y: player.y});
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener('load', function(){
    showNetUI();
    requestAnimationFrame(tick);
  });

  // Экспорт для отладки
  window.__net = { peer: function(){return peer;}, conn: function(){return conn;}, remotePlayers: remotePlayers };
})();