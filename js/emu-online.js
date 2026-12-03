/* Arkade : jouer en ligne à l'émulateur (onglet 12).
   Principe : l'hôte fait tourner le jeu et diffuse l'image et le son aux autres joueurs
   (WebRTC, de navigateur à navigateur). Les invités renvoient leurs touches, que l'hôte
   applique comme les manettes 2, 3 et 4. Les invités n'ont besoin ni de la ROM ni d'une
   sauvegarde, et rien ne peut se désynchroniser.
   La mise en relation passe par Firebase (nœud `erooms`, voir database.rules.json).
   Chargé après le script principal de index.html (utilise window.arkiNet). */
(function(){
  'use strict';
  var sec=document.getElementById('emu'),info=document.getElementById('emuInfo');
  if(!sec||!info)return;

  var MAXG=3; /* invités : joueurs 2 à 4 */
  var ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}]};
  var A=0x7fff;
  var $=function(i){return document.getElementById(i)};
  function esc(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function code(){var a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(var i=0;i<5;i++)s+=a[Math.random()*a.length|0];return s}
  function N(){return window.arkiNet}
  function ts(){return window.firebase.database.ServerValue.TIMESTAMP}

  /* ---------- styles ---------- */
  var css=document.createElement('style');
  css.textContent=[
    '#enBox{margin:14px auto 0;max-width:720px;background:rgba(91,60,255,.12);border:1px solid var(--line);border-radius:16px;padding:12px 14px;text-align:left}',
    '#enBox h3{margin:0 0 6px;font-size:16px}',
    '#enBox p{margin:6px 0;color:var(--muted);font-size:14px;line-height:1.4}',
    '#enBox .row{justify-content:flex-start;margin:8px 0}',
    '#enCode{font:700 18px ui-monospace,monospace;letter-spacing:.2em;text-transform:uppercase;width:7.5em;padding:8px 10px;border-radius:10px;border:2px solid var(--line);background:#0d0c08;color:var(--text)}',
    '#enBig{font:700 32px ui-monospace,monospace;letter-spacing:.25em;color:#fff;background:#0d0c08;border:2px dashed var(--line);border-radius:12px;padding:6px 14px;display:inline-block}',
    '#enPl{list-style:none;padding:0;margin:8px 0}',
    '#enPl li{padding:4px 0;font-size:14px}',
    '#enPl .ok{color:#8bd450}#enPl .wait{color:#ffd93d}#enPl .ko{color:#ff6b6b}',
    '#enGuest{display:none;margin-top:12px;background:#000;border-radius:12px;overflow:hidden;user-select:none;-webkit-user-select:none}',
    '#enGuest.on{display:block}',
    '#enGuest video{display:block;width:100%;max-height:min(70vh,620px);background:#000;object-fit:contain}',
    '#enGuest:fullscreen,#enGuest:-webkit-full-screen{display:flex;flex-direction:column}',
    '#enGuest:fullscreen video,#enGuest:-webkit-full-screen video{flex:1;max-height:none;min-height:0}',
    '#enGBar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:8px;background:#0a0824}',
    '#enPad{display:none;touch-action:none;padding:10px 8px 14px;background:#0a0824}',
    '#enPad.on{display:block}',
    '#enPad .t{display:flex;justify-content:space-between;gap:8px;margin-bottom:10px}',
    '#enPad .m{display:flex;justify-content:space-between;align-items:center;gap:8px}',
    '#enPad .g3{display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(3,56px);gap:4px}',
    '#enPad .c{display:flex;flex-direction:column;gap:8px;align-items:center}',
    '#enPad button{font:700 16px system-ui;color:var(--text);background:var(--panel);border:2px solid var(--line);border-radius:12px;min-width:56px;min-height:44px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}',
    '#enPad button.r{border-radius:50%}',
    '#enPad button.cb{background:#7a6a10;border-color:#ffd93d;min-width:44px}',
    '#enPad button.on{background:var(--hot);border-color:#fff}',
    '#enStick{flex:none;position:relative;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.1);border:2px solid var(--line);touch-action:none}',
    '#enKnob{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px 0 0 -31px;border-radius:50%;background:rgba(255,255,255,.45);pointer-events:none}',
    '#enKeys{color:var(--muted);font-size:12px;text-align:center;padding:4px 8px 8px;background:#0a0824}',
    '#enPad .g3,#enPad .c{flex:none}',
    '@media (max-width:420px){#enPad .g3{grid-template-columns:repeat(3,48px);grid-template-rows:repeat(3,48px)}#enPad button{min-width:48px;font-size:14px}#enStick{width:124px;height:124px}#enPad .c button{min-width:0;padding:6px 8px}}',
    '@media (pointer:coarse){#enKeys{display:none}}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- interface ---------- */
  var box=document.createElement('div');box.id='enBox';
  box.innerHTML=
    '<h3>🌐 Jouer en ligne</h3>'+
    '<div id="enMenu">'+
      '<p><b>Hôte :</b> lance ton jeu, puis crée une salle. Tes amis voient ta partie et jouent avec les manettes 2, 3 et 4. Eux n\'ont besoin ni du jeu ni d\'une sauvegarde.</p>'+
      '<div class="row"><button class="btn primary" id="enCreate">Créer une salle</button></div>'+
      '<p><b>Invité :</b> écris le code de la salle (sans lancer de jeu de ton côté).</p>'+
      '<div class="row"><input id="enCode" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" id="enJoin">Rejoindre</button></div>'+
      '<p style="font-size:12px">Idéal pour les jeux à plusieurs manettes sur une seule console : Mario Party 1 à 3 (N64), Mario Kart 64, jeux SNES, NES, Mega Drive, PlayStation. Les jeux DS ne gèrent qu\'un seul joueur par console.</p>'+
    '</div>'+
    '<div id="enHost" hidden>'+
      '<p>Code de la salle, à donner à tes amis :</p><div id="enBig"></div>'+
      '<ul id="enPl"></ul>'+
      '<p style="font-size:12px">Garde cet onglet ouvert et visible : si tu changes d\'onglet, le jeu se met en pause pour tout le monde.</p>'+
      '<div class="row"><button class="btn" id="enClose">Fermer la salle</button></div>'+
    '</div>'+
    '<p id="enMsg" role="status"></p>';
  info.parentNode.insertBefore(box,info.nextSibling);

  var guest=document.createElement('div');guest.id='enGuest';
  guest.innerHTML=
    '<video id="enVid" autoplay playsinline></video>'+
    '<div id="enGBar"><button class="btn" id="enSnd" hidden>🔊 Activer le son</button><button class="btn" id="enPadBtn">Manette tactile</button><button class="btn" id="enFs">Plein écran</button><button class="btn" id="enLeave">Quitter</button></div>'+
    '<div id="enPad"></div><div id="enKeys"></div>';
  box.parentNode.insertBefore(guest,box);

  var msgEl=$('enMsg');
  function msg(t){msgEl.textContent=t||''}

  /* ---------- capture du son de l'émulateur (pour l'hôte) ---------- */
  var capOn=false,dests=new Map();
  try{
    var AN=window.AudioNode&&AudioNode.prototype,oc=AN&&AN.connect;
    if(oc){
      AN.connect=function(dst){
        var r=oc.apply(this,arguments);
        try{
          if(capOn&&window.AudioDestinationNode&&dst instanceof AudioDestinationNode){
            var c=this.context,d=dests.get(c);
            if(!d&&c.createMediaStreamDestination){d=c.createMediaStreamDestination();dests.set(c,d)}
            if(d)oc.call(this,d);
          }
        }catch(e){}
        return r;
      };
    }
  }catch(e){}
  var core=null;
  window.arkEmuNet={onLaunch:function(c){core=c;capOn=true}};

  function waitIce(pc){
    return new Promise(function(ok){
      if(pc.iceGatheringState==='complete')return ok();
      var t=setTimeout(ok,3500);
      pc.addEventListener('icegatheringstatechange',function(){if(pc.iceGatheringState==='complete'){clearTimeout(t);ok()}});
    });
  }
  function ready(){
    if(!window.RTCPeerConnection){msg('Ton navigateur ne gère pas le jeu en ligne (WebRTC). Essaie avec Chrome, Edge, Firefox ou Safari récent.');return Promise.reject()}
    var n=N();if(!n){msg('Service en ligne indisponible.');return Promise.reject()}
    return n.init().then(function(){
      var u=n.user();
      if(!u){msg('Connecte-toi d\'abord (bouton « Connexion / Inscription » en haut de la page).');n.login();throw 0}
      return u;
    },function(){msg('Impossible de joindre le service en ligne.');throw 0});
  }

  /* =================== HÔTE =================== */
  var H=null;
  function gameCanvas(){var E=window.EJS_emulator;return (E&&E.canvas)||document.querySelector('#game canvas')}
  function hostStream(){
    var cv=gameCanvas();if(!cv||!cv.captureStream)return null;
    var s=cv.captureStream(60);
    try{s.getVideoTracks()[0].contentHint='motion'}catch(e){}
    dests.forEach(function(d){d.stream.getAudioTracks().forEach(function(t){s.addTrack(t)})});
    return s;
  }
  function sim(p,i,v){try{window.EJS_emulator.gameManager.functions.simulateInput(p,i,v)}catch(e){try{window.EJS_emulator.gameManager.simulateInput(p,i,v)}catch(x){}}}
  function release(g){if(!g.held)return;Object.keys(g.held).forEach(function(i){if(g.held[i])sim(g.slot,+i,0)});g.held={}}

  $('enCreate').onclick=function(){
    if(H)return;
    if(!window.EJS_emulator||!gameCanvas()){msg('Lance d\'abord ton jeu avec « Choisir une ROM », puis crée la salle.');return}
    msg('Création de la salle…');
    ready().then(function(u){
      var db=N().db(),c=code(),ref=db.ref('erooms/'+c);
      return ref.once('value').then(function(s){
        if(s.exists())c=code(),ref=db.ref('erooms/'+c);
        return ref.set({h:u.uid,n:(u.displayName||'Hôte').slice(0,16),sys:core||'',t:ts()});
      }).then(function(){
        ref.onDisconnect().remove();
        H={code:c,ref:ref,peers:{}};
        $('enBig').textContent=c;$('enMenu').hidden=true;$('enHost').hidden=false;msg('');
        renderPl();
        ref.child('g').on('child_added',function(s){addGuest(s.key,s.val()||{})});
        ref.child('g').on('child_removed',function(s){dropGuest(s.key)});
        try{helper.event&&helper.event('emunet')}catch(e){}
      });
    }).catch(function(e){if(e!==0&&e!==undefined)msg('Impossible de créer la salle : vérifie que les règles Firebase ont été mises à jour ('+(e&&e.code||e)+').')});
  };
  function freeSlot(){for(var s=1;s<=MAXG;s++){var used=false;for(var k in H.peers)if(H.peers[k].slot===s)used=true;if(!used)return s}return 0}
  function addGuest(uid,v){
    if(!H||H.peers[uid])return;
    var gref=H.ref.child('g/'+uid),slot=freeSlot();
    if(!slot){gref.remove();return}
    var g={slot:slot,name:String(v.n||'Joueur').slice(0,16),state:'wait',held:{},ref:gref};
    H.peers[uid]=g;renderPl();
    var stream=hostStream();
    if(!stream){g.state='ko';renderPl();return}
    var pc=new RTCPeerConnection(ICE);g.pc=pc;
    stream.getTracks().forEach(function(t){pc.addTrack(t,stream)});
    var dc=pc.createDataChannel('in',{ordered:true});g.dc=dc;
    dc.onmessage=function(e){
      var d;try{d=JSON.parse(e.data)}catch(x){return}
      if(!Array.isArray(d))return;
      for(var i=0;i+1<d.length;i+=2){
        var b=d[i]|0,val=d[i+1]|0;
        if(b<0||b>23)continue;
        if(val>A)val=A;if(val<0)val=0;
        g.held[b]=val;sim(g.slot,b,val);
      }
    };
    dc.onclose=function(){release(g)};
    pc.onconnectionstatechange=function(){
      var s=pc.connectionState;
      if(s==='connected'){g.state='ok';tuneVideo(pc)}
      else if(s==='failed'){g.state='ko';release(g)}
      else if(s==='disconnected'){release(g)}
      renderPl();
    };
    pc.createOffer().then(function(o){return pc.setLocalDescription(o)}).then(function(){return waitIce(pc)}).then(function(){
      if(!H||H.peers[uid]!==g)return;
      return gref.update({o:pc.localDescription.sdp,p:slot+1});
    }).catch(function(){g.state='ko';renderPl()});
    g.onA=function(s){var a=s.val();if(a&&pc.signalingState==='have-local-offer')pc.setRemoteDescription({type:'answer',sdp:a}).catch(function(){g.state='ko';renderPl()})};
    gref.child('a').on('value',g.onA);
  }
  function tuneVideo(pc){
    try{pc.getSenders().forEach(function(s){
      if(!s.track||s.track.kind!=='video')return;
      var p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
      p.encodings[0].maxBitrate=3000000;p.degradationPreference='maintain-framerate';
      s.setParameters(p).catch(function(){});
    })}catch(e){}
  }
  function dropGuest(uid){
    if(!H)return;var g=H.peers[uid];if(!g)return;
    release(g);try{g.ref.child('a').off('value',g.onA)}catch(e){}
    try{g.pc&&g.pc.close()}catch(e){}
    delete H.peers[uid];renderPl();
  }
  function renderPl(){
    if(!H)return;
    var L={ok:'connecté',wait:'connexion…',ko:'connexion impossible (réseau trop fermé)'};
    var h='<li>🎮 Joueur 1 : toi (hôte)</li>',n=0;
    Object.keys(H.peers).map(function(k){return H.peers[k]}).sort(function(a,b){return a.slot-b.slot}).forEach(function(g){
      n++;h+='<li>🎮 Joueur '+(g.slot+1)+' : '+esc(g.name)+' · <span class="'+g.state+'">'+L[g.state]+'</span></li>';
    });
    if(!n)h+='<li style="color:var(--muted)">En attente de joueurs (3 au maximum)…</li>';
    $('enPl').innerHTML=h;
  }
  function closeHost(){
    if(!H)return;
    Object.keys(H.peers).forEach(dropGuest);
    try{H.ref.child('g').off();H.ref.onDisconnect().cancel();H.ref.remove()}catch(e){}
    H=null;$('enMenu').hidden=false;$('enHost').hidden=true;
  }
  $('enClose').onclick=function(){closeHost();msg('Salle fermée.')};
  addEventListener('pagehide',function(){closeHost();leaveGuest(true)});

  /* =================== INVITÉ =================== */
  var G=null;
  $('enCode').addEventListener('keydown',function(e){if(e.key==='Enter')$('enJoin').click()});
  $('enJoin').onclick=function(){
    if(G||H)return;
    var c=($('enCode').value||'').trim().toUpperCase();
    if(!/^[A-Z2-9]{5}$/.test(c)){msg('Écris le code à 5 caractères donné par l\'hôte.');return}
    if(window.EJS_emulator){msg('Un jeu tourne déjà sur cette page : recharge la page, puis rejoins la salle sans lancer de jeu.');return}
    msg('Connexion à la salle…');
    ready().then(function(u){
      var ref=N().db().ref('erooms/'+c);
      return ref.once('value').then(function(s){
        var v=s.val();
        if(!v||!v.h){msg('Salle introuvable. Vérifie le code.');return}
        if(v.h===u.uid){msg('C\'est ta propre salle : rejoins-la depuis un autre appareil ou un autre compte.');return}
        var gs=v.g||{},n=Object.keys(gs).filter(function(k){return k!==u.uid}).length;
        if(n>=MAXG){msg('Cette salle est complète (4 joueurs).');return}
        var me=ref.child('g/'+u.uid);
        return me.set({n:(u.displayName||'Joueur').slice(0,16),t:ts()}).then(function(){
          me.onDisconnect().remove();
          startGuest(ref,me,v,c);
        });
      });
    }).catch(function(e){if(e!==0&&e!==undefined)msg('Impossible de rejoindre la salle ('+(e&&e.code||e)+').')});
  };
  function startGuest(ref,me,v,c){
    G={ref:ref,me:me,sys:v.sys||'',host:v.n||'l\'hôte',slot:0,pc:null,dc:null,held:{},queue:[]};
    $('enMenu').hidden=true;guest.classList.add('on');
    msg('Salle '+c+' : connexion à '+G.host+'…');
    buildPad();keysHelp();
    if(matchMedia('(pointer:coarse)').matches)$('enPad').classList.add('on');
    try{guest.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}
    G.onRoom=function(s){if(G&&!s.exists()){leaveGuest();msg('L\'hôte a fermé la salle.')}};
    ref.child('h').on('value',G.onRoom);
    G.onMe=function(s){
      if(!G)return;var v=s.val();
      if(!v){leaveGuest();msg('Tu as quitté la salle.');return}
      if(v.p)G.slot=v.p;
      if(v.o&&!G.pc)answer(v.o);
    };
    me.on('value',G.onMe);
    G.poll=requestAnimationFrame(pollPads);
  }
  function answer(sdp){
    var pc=new RTCPeerConnection(ICE);G.pc=pc;
    var vid=$('enVid');
    pc.ontrack=function(e){
      if(vid.srcObject!==e.streams[0]){vid.srcObject=e.streams[0];playVid()}
    };
    pc.ondatachannel=function(e){G.dc=e.channel;G.dc.onopen=flush};
    pc.onconnectionstatechange=function(){
      if(!G)return;var s=pc.connectionState;
      if(s==='connected')msg('Connecté ! Tu es le joueur '+(G.slot||'?')+' dans la partie de '+G.host+'.');
      else if(s==='failed')msg('Connexion impossible : vos réseaux bloquent la liaison directe. Essayez en Wi-Fi plutôt qu\'en 4G/5G.');
      else if(s==='disconnected')msg('Connexion perdue… nouvelle tentative.');
    };
    pc.setRemoteDescription({type:'offer',sdp:sdp})
      .then(function(){return pc.createAnswer()})
      .then(function(a){return pc.setLocalDescription(a)})
      .then(function(){return waitIce(pc)})
      .then(function(){if(G&&G.pc===pc)return G.me.update({a:pc.localDescription.sdp})})
      .catch(function(){msg('La connexion à l\'hôte a échoué.')});
  }
  function playVid(){
    var vid=$('enVid');vid.muted=false;
    var p=vid.play();
    if(p&&p.catch)p.catch(function(){vid.muted=true;vid.play().catch(function(){});$('enSnd').hidden=false});
  }
  $('enSnd').onclick=function(){var vid=$('enVid');vid.muted=false;vid.play().catch(function(){});this.hidden=true};
  $('enFs').onclick=function(){var f=guest.requestFullscreen||guest.webkitRequestFullscreen;if(f)f.call(guest);else{var v=$('enVid');v.webkitEnterFullscreen&&v.webkitEnterFullscreen()}};
  $('enPadBtn').onclick=function(){$('enPad').classList.toggle('on')};
  $('enLeave').onclick=function(){leaveGuest();msg('Tu as quitté la salle.')};
  function leaveGuest(quiet){
    if(!G)return;var g=G;G=null;
    try{g.ref.child('h').off('value',g.onRoom);g.me.off('value',g.onMe);g.me.onDisconnect().cancel();g.me.remove()}catch(e){}
    try{g.pc&&g.pc.close()}catch(e){}
    cancelAnimationFrame(g.poll);
    var vid=$('enVid');vid.srcObject=null;
    guest.classList.remove('on');$('enMenu').hidden=false;$('enSnd').hidden=true;
    if(document.fullscreenElement===guest)try{document.exitFullscreen()}catch(e){}
  }

  /* ---------- envoi des touches ---------- */
  function send(b,v){
    if(!G)return;v=Math.round(v);
    if((G.held[b]||0)===v)return;G.held[b]=v;
    G.queue.push(b,v);
    if(!G.qt)G.qt=Promise.resolve().then(flush);
  }
  function flush(){
    if(!G)return;G.qt=null;
    if(!G.queue.length||!G.dc||G.dc.readyState!=='open')return;
    try{G.dc.send(JSON.stringify(G.queue))}catch(e){}
    G.queue=[];
  }
  function isN64(){return G&&G.sys==='n64'}
  /* axe analogique : x,y entre -1 et 1 ; base = 16 (stick gauche) ou 20 (stick droit) */
  function axis(base,x,y){
    send(base,x>0?x*A:0);send(base+1,x<0?-x*A:0);
    send(base+2,y>0?y*A:0);send(base+3,y<0?-y*A:0);
  }

  /* clavier : différents claviers (AZERTY/QWERTY) → on lit la touche, pas sa position */
  var KEYS_STD={arrowup:4,arrowdown:5,arrowleft:6,arrowright:7,k:8,j:0,i:9,u:1,a:10,e:11,enter:3,shift:2};
  var KEYS_N64={k:0,j:1,' ':12,a:10,e:11,enter:3,t:23,g:22,f:21,h:20};
  var arrows={arrowup:0,arrowdown:0,arrowleft:0,arrowright:0};
  function keysHelp(){
    $('enKeys').textContent=isN64()
      ?'Clavier : flèches = stick · K = A · J = B · Espace = Z · A / E = L / R · Entrée = Start · T F G H = boutons C. Une manette branchée marche aussi.'
      :'Clavier : flèches = croix · K = A · J = B · I = X · U = Y · A / E = L / R · Entrée = Start · Maj = Select. Une manette branchée marche aussi.';
  }
  function onKey(e,down){
    if(!G)return;
    var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
    var k=e.key.length>1?e.key.toLowerCase():e.key.toLowerCase();
    if(isN64()&&k in arrows){
      arrows[k]=down?1:0;e.preventDefault();
      axis(16,arrows.arrowright-arrows.arrowleft,arrows.arrowdown-arrows.arrowup);return;
    }
    var map=isN64()?KEYS_N64:KEYS_STD;
    if(k in map){e.preventDefault();var b=map[k];send(b,down?(b>=16?A:1):0)}
  }
  addEventListener('keydown',function(e){if(!e.repeat)onKey(e,true)});
  addEventListener('keyup',function(e){onKey(e,false)});

  /* manette physique (API Gamepad, disposition standard) */
  var GP_STD={0:0,1:8,2:1,3:9,4:10,5:11,6:12,7:13,8:2,9:3,10:14,11:15,12:4,13:5,14:6,15:7};
  var GP_N64={0:0,2:1,1:0,3:1,4:10,5:11,6:12,7:12,9:3,12:4,13:5,14:6,15:7};
  function dz(v){return Math.abs(v)<.18?0:v}
  function pollPads(){
    if(!G)return;
    G.poll=requestAnimationFrame(pollPads);
    var pads=navigator.getGamepads?navigator.getGamepads():[];
    var p=null;for(var i=0;i<pads.length;i++)if(pads[i]&&pads[i].connected){p=pads[i];break}
    if(!p)return;
    var map=isN64()?GP_N64:GP_STD,acc={};
    for(var b in map){var bt=p.buttons[b];if(bt&&bt.pressed)acc[map[b]]=1}
    if(!G.gpHeld)G.gpHeld={};
    var all={};Object.keys(map).forEach(function(k){all[map[k]]=1});
    Object.keys(all).forEach(function(r){var v=acc[r]?1:0;if(G.gpHeld[r]!==v){G.gpHeld[r]=v;send(+r,v)}});
    if(p.axes&&p.axes.length>=2){
      var x=dz(p.axes[0]),y=dz(p.axes[1]),k=x+','+y;
      if(k!==G.gpL){G.gpL=k;axis(16,x,y)}
    }
    if(p.axes&&p.axes.length>=4){
      var x2=dz(p.axes[2]),y2=dz(p.axes[3]),k2=x2+','+y2;
      if(k2!==G.gpR){G.gpR=k2;axis(20,x2,y2)}
    }
  }

  /* manette tactile */
  function buildPad(){
    var P=$('enPad'),n64=isN64();
    function bt(b,t,cls){return '<button data-b="'+b+'"'+(cls?' class="'+cls+'"':'')+'>'+t+'</button>'}
    if(n64){
      P.innerHTML=
        '<div class="t">'+bt(10,'L')+bt(12,'Z')+bt(3,'START')+bt(11,'R')+'</div>'+
        '<div class="m"><div id="enStick"><div id="enKnob"></div></div>'+
        '<div class="g3"><span></span>'+bt(23,'C▲','cb')+'<span></span>'+bt(21,'C◀','cb')+bt(1,'B','r')+bt(20,'C▶','cb')+bt(0,'A','r')+bt(22,'C▼','cb')+'<span></span></div></div>';
    }else{
      P.innerHTML=
        '<div class="t">'+bt(10,'L')+bt(11,'R')+'</div>'+
        '<div class="m"><div class="g3"><span></span>'+bt(4,'▲')+'<span></span>'+bt(6,'◀')+'<span></span>'+bt(7,'▶')+'<span></span>'+bt(5,'▼')+'<span></span></div>'+
        '<div class="c">'+bt(3,'START')+bt(2,'SELECT')+'</div>'+
        '<div class="g3"><span></span>'+bt(9,'X','r')+'<span></span>'+bt(1,'Y','r')+'<span></span>'+bt(8,'A','r')+'<span></span>'+bt(0,'B','r')+'<span></span></div></div>';
    }
    P.querySelectorAll('button[data-b]').forEach(function(el){
      var b=+el.dataset.b,on=b>=16?A:1;
      el.addEventListener('pointerdown',function(e){e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(x){}el.classList.add('on');send(b,on);if(navigator.vibrate)navigator.vibrate(8)});
      ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){el.addEventListener(t,function(){if(el.classList.contains('on')){el.classList.remove('on');send(b,0)}})});
      el.addEventListener('contextmenu',function(e){e.preventDefault()});
    });
    var st=$('enStick');
    if(st){
      var kn=$('enKnob'),id=null;
      var mv=function(e){
        var R=st.offsetWidth*.37||55,r=st.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),d=Math.hypot(dx,dy);
        if(d>R){dx*=R/d;dy*=R/d}
        kn.style.transform='translate('+dx+'px,'+dy+'px)';
        var x=dx/R,y=dy/R;if(Math.hypot(x,y)<.15)x=y=0;
        axis(16,x,y);
      };
      var stop=function(){id=null;kn.style.transform='';axis(16,0,0)};
      st.addEventListener('pointerdown',function(e){e.preventDefault();id=e.pointerId;try{st.setPointerCapture(id)}catch(x){}mv(e)});
      st.addEventListener('pointermove',function(e){if(e.pointerId===id)mv(e)});
      ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){st.addEventListener(t,stop)});
    }
    P.addEventListener('touchmove',function(e){e.preventDefault()},{passive:false});
  }
})();
