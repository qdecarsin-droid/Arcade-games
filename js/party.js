/* Arkade : Party (onglet 13), party game local de 2 à 4 joueurs sur le même écran.
   Chaque joueur n'a qu'UN bouton : une zone tactile dans un coin de l'écran, ou une touche
   du clavier (Q, P, Z/W, M). Les places sans joueur sont prises par des ordinateurs.
   Une soirée enchaîne des mini-jeux tirés au hasard (Sol fragile, Réflexe, Tanks, Sprint, Tourniquet),
   et se termine toujours par Infection, qui compte double.
   Chargé après le script principal (utilise `helper`) et après js/arene.js (personnages). */
(function(){
  'use strict';
  var root=document.getElementById('ptRoot');if(!root)return;

  /* ---------- personnages : ceux du Duel (js/arene.js) ---------- */
  var CH=(window.ArkiChars||[
    {n:'Nova',c:'#3be8ff',d:'#1b6fd1',acc:'visor'},{n:'Brute',c:'#ff8a3d',d:'#b34a00',acc:'horns'},
    {n:'Flash',c:'#ffd93d',d:'#b38a00',acc:'band'},{n:'Mochi',c:'#ff7eb3',d:'#b83c76',acc:'ears'},
    {n:'Spectre',c:'#b48cff',d:'#6a3fd1',acc:'hood'},{n:'Rocco',c:'#7dff7a',d:'#2f9e3a',acc:'cap'}
  ]).map(function(c){return {n:c.n,c:c.c,d:c.d,acc:c.acc}});

  /* coins de l'écran et touches du clavier, dans l'ordre des joueurs */
  var SEAT=[{k:'Q',keys:['q'],pos:'hg',lab:'en haut à gauche'},{k:'P',keys:['p'],pos:'hd',lab:'en haut à droite'},
            {k:'Z',keys:['z','w'],pos:'bg',lab:'en bas à gauche'},{k:'M',keys:['m'],pos:'bd',lab:'en bas à droite'}];
  var LVN=['Facile','Moyen','Difficile'];
  var GAMES={
    inf:{n:'Infection',ic:'🦠',rule:'Un joueur est infecté : il contamine ceux qu\'il touche. Survis 45 secondes ! (points ×2)'},
    sol:{n:'Sol fragile',ic:'🧊',rule:'Les dalles tombent derrière toi. Sois le dernier debout !'},
    ref:{n:'Réflexe',ic:'⚡',rule:'Appuie dès que l\'écran passe au VERT. Trop tôt = raté. 3 essais.'},
    tank:{n:'Tanks',ic:'💥',rule:'Maintiens pour avancer, relâche pour tirer. Les obus rebondissent. 3 vies. ⭐ = triple tir.'},
    run:{n:'Sprint',ic:'🏃',rule:'Martèle ton bouton pour courir le 100 mètres. Le premier à la ligne gagne !'},
    rope:{n:'Tourniquet',ic:'🌀',rule:'Une barre tourne au ras du sol : appuie pour sauter au bon moment. Elle accélère… et change parfois de sens !'}
  };
  /* mini-jeux où l'on se dirige avec la commande « tourner » */
  var TURNS={inf:1,sol:1};
  var TURN_HELP='Ton perso avance tout seul et tourne : appuie pour changer de sens.';

  var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  var $=function(i){return document.getElementById(i)};
  var PI=Math.PI,TAU=PI*2;
  function rnd(a,b){return a+Math.random()*(b-a)}
  function clamp(v,a,b){return v<a?a:v>b?b:v}
  function adiff(a,b){var d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d}
  function esc(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function rgba(h,a){var n=parseInt(h.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
  function ev(k,v){try{helper.event(k,v)}catch(e){}}

  /* ---------- styles (thème fête : magenta, orange, confettis) ---------- */
  var css=document.createElement('style');
  css.textContent=[
    'body[data-g=party] nav button[aria-selected=true]{background:linear-gradient(135deg,#ff3d8b,#ff9f1c);border-color:#ff7a59;color:#fff;box-shadow:0 10px 24px -10px rgba(255,61,139,.9)}',
    'section#party.on{background:radial-gradient(circle at 12% 18%,rgba(255,217,61,.35) 0 3px,transparent 4px),radial-gradient(circle at 78% 12%,rgba(59,232,255,.35) 0 3px,transparent 4px),radial-gradient(circle at 88% 64%,rgba(125,255,122,.3) 0 3px,transparent 4px),radial-gradient(circle at 30% 82%,rgba(180,140,255,.35) 0 3px,transparent 4px),linear-gradient(160deg,#5a0f4d 0%,#2a0a3f 55%,#14072b 100%);background-size:120px 120px,150px 150px,170px 170px,140px 140px,auto;border:3px solid #ff3d8b;border-radius:22px;padding:18px 12px 20px;box-shadow:0 0 34px rgba(255,61,139,.25);font-family:"Inter Tight",system-ui,sans-serif;color:#fff}',
    '#party .btn{border-radius:999px;background:rgba(255,61,139,.14);border-color:rgba(255,61,139,.6);color:#ffe3f0}',
    '#party .btn.primary{background:linear-gradient(135deg,#ff3d8b,#ff9f1c);border-color:#ff7a59;color:#fff;font-weight:800}',
    '#party .info{color:#f3c6e0}',
    '.ptH{font:800 30px/1 Fredoka,"Inter Tight",sans-serif;margin:2px 0 4px;letter-spacing:.02em;text-shadow:0 3px 0 #ff3d8b}',
    '.ptSub{color:#f3c6e0;font-size:14px;margin:0 0 12px}',
    '.ptSeats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:560px;margin:0 auto}',
    '.ptSeat{background:rgba(0,0,0,.28);border:2px solid var(--pc);border-radius:16px;padding:8px 6px 10px;position:relative}',
    '.ptSeat.cpu{border-style:dashed;opacity:.85}',
    '.ptKey{position:absolute;top:6px;left:8px;font:800 13px ui-monospace,monospace;background:var(--pc);color:#14072b;border-radius:7px;padding:2px 7px}',
    '.ptSeat canvas{display:block;margin:0 auto;width:84px;height:84px}',
    '.ptPick{display:flex;align-items:center;justify-content:center;gap:6px;margin:2px 0 6px}',
    '.ptPick b{min-width:70px;font-size:15px;color:var(--pc)}',
    '.ptPick button{width:34px;height:34px;border-radius:50%;border:2px solid var(--pc);background:transparent;color:#fff;font-size:15px;cursor:pointer}',
    '.ptDesc{display:block;font-size:11.5px;color:#f3c6e0;min-height:15px;margin:-2px 4px 6px;line-height:1.25}',
    '.ptWho{border:0;border-radius:999px;padding:6px 12px;font:700 13px "Inter Tight",sans-serif;cursor:pointer;background:var(--pc);color:#14072b}',
    '.ptSeat.cpu .ptWho{background:rgba(255,255,255,.12);color:#fff}',
    '.ptOpts{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0 6px}',
    '.ptSeg{display:flex;gap:3px;background:rgba(0,0,0,.3);padding:4px;border-radius:999px;align-items:center}',
    '.ptSeg span{font-size:12px;color:#f3c6e0;padding:0 6px 0 8px}',
    '.ptSeg button{border:0;background:transparent;color:#ffe3f0;font:600 13px "Inter Tight",sans-serif;padding:7px 11px;border-radius:999px;cursor:pointer}',
    '.ptSeg button[aria-pressed=true]{background:#ff3d8b;color:#fff}',
    '.ptList{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;max-width:620px;margin:12px auto 0;text-align:left}',
    '.ptList div{background:rgba(0,0,0,.25);border-radius:12px;padding:8px 10px;font-size:13px;color:#f3c6e0}',
    '.ptList b{color:#fff}',
    '.ptRec{font-size:13px;color:#f3c6e0;margin-top:10px}',
    /* scène de jeu : plein écran fixe, avec les 4 zones-boutons dans les coins */
    '#ptStage{position:fixed;inset:0;z-index:1000;background:#14072b;display:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none;font-family:"Inter Tight",system-ui,sans-serif}',
    '#ptStage.on{display:block}',
    'html.ptLock,html.ptLock body{overflow:hidden;overscroll-behavior:none}',
    '#ptCv{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.ptZone{position:absolute;width:50%;height:50%;touch-action:none;-webkit-touch-callout:none;--zc:#fff}',
    '.ptZone.hg{left:0;top:0}.ptZone.hd{right:0;top:0}.ptZone.bg{left:0;bottom:0}.ptZone.bd{right:0;bottom:0}',
    '.ptZone.on{filter:brightness(1.8)}',
    '.ptZone.cpu{pointer-events:none}',
    '.ptTag{position:absolute;display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:14px;background:rgba(10,4,25,.72);border:2px solid var(--zc);color:#fff;font:700 13px "Inter Tight",sans-serif;pointer-events:none;white-space:nowrap}',
    '.ptTag i{font-style:normal;font:800 15px ui-monospace,monospace;background:var(--zc);color:#14072b;border-radius:7px;padding:1px 7px}',
    '.ptTag em{font-style:normal;color:#ffd93d}',
    '.ptZone.on .ptTag{transform:scale(1.08)}',
    '.hg .ptTag{left:calc(10px + env(safe-area-inset-left,0px));top:calc(10px + env(safe-area-inset-top,0px))}',
    '.hd .ptTag{right:calc(10px + env(safe-area-inset-right,0px));top:calc(10px + env(safe-area-inset-top,0px))}',
    '.bg .ptTag{left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px))}',
    '.bd .ptTag{right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px))}',
    '#ptBar{position:absolute;left:50%;top:calc(8px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;gap:6px;z-index:3}',
    '#ptBar button,#ptPauseBox button,#ptEnd button{border:2px solid #ff3d8b;background:rgba(20,7,43,.85);color:#fff;border-radius:999px;font:700 14px "Inter Tight",sans-serif;padding:7px 12px;cursor:pointer}',
    '#ptPauseBox,#ptEnd{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:rgba(10,4,25,.78);color:#fff;text-align:center;padding:20px}',
    '#ptPauseBox.on{display:flex}',
    '#ptPauseBox h2{margin:0;font:800 30px Fredoka,"Inter Tight",sans-serif}',
    '#ptPauseBox p{margin:0;color:#f3c6e0;max-width:420px;font-size:14px}',
    '#ptEnd{background:none;justify-content:flex-end;padding-bottom:calc(4% + 10px + env(safe-area-inset-bottom,0px));pointer-events:none}',
    '#ptStage.pod #ptBar,#ptStage.pod .ptTag{display:none}',
    '#ptEnd.on{display:flex}',
    '#ptEnd div{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;pointer-events:auto}',
    '#ptEnd button{font-size:16px;padding:11px 18px}',
    '#ptEnd button.go{background:linear-gradient(135deg,#ff3d8b,#ff9f1c);border-color:#ff9f1c}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- réglages gardés ---------- */
  var CFG=LS.get('arki_party_cfg',null)||{seats:[{ch:0,h:1},{ch:2,h:1},{ch:3,h:0},{ch:5,h:0}],rounds:5,lvl:1};
  var SND=LS.get('arki_party_snd',true);
  function saveCfg(){LS.set('arki_party_cfg',CFG)}

  /* ---------- son (petits bips synthétisés, rien à télécharger) ---------- */
  var AC=null;
  function sfx(f,d,type,v,to){
    if(!SND)return;
    try{
      AC=AC||new (window.AudioContext||window.webkitAudioContext)();
      if(AC.state!=='running')AC.resume();
      var o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
      o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
      g.gain.setValueAtTime(v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);
    }catch(e){}
  }
  function fanfare(){[523,659,784,1047].forEach(function(f,k){setTimeout(function(){sfx(f,.22,'triangle',.06)},k*120)})}

  /* =====================================================================
     MENU : choix des joueurs, des persos, du nombre de manches
     ===================================================================== */
  function menu(){
    var rec=LS.get('arki_party',{});
    root.innerHTML=
      '<h2 class="ptH">🎉 Party</h2>'+
      '<p class="ptSub">2 à 4 joueurs sur le même écran, <b>un seul bouton chacun</b>. Les places libres sont jouées par l\'ordinateur.</p>'+
      '<div class="ptSeats">'+SEAT.map(function(s,i){return '<div class="ptSeat" data-s="'+i+'"><span class="ptKey">'+s.k+(s.keys[1]?'/'+s.keys[1].toUpperCase():'')+'</span><canvas width="168" height="168"></canvas><div class="ptPick"><button type="button" data-a="prev" aria-label="Perso précédent">◀</button><b></b><button type="button" data-a="next" aria-label="Perso suivant">▶</button></div><small class="ptDesc"></small><button type="button" class="ptWho" data-a="who"></button></div>'}).join('')+'</div>'+
      '<div class="ptOpts">'+
        '<div class="ptSeg" role="group" aria-label="Nombre de manches"><span>Manches</span><button type="button" data-r="5">5</button><button type="button" data-r="10">10</button></div>'+
        '<div class="ptSeg" role="group" aria-label="Niveau des ordinateurs"><span>Ordis</span>'+LVN.map(function(n,i){return '<button type="button" data-l="'+i+'">'+n+'</button>'}).join('')+'</div>'+
      '</div>'+
      '<div class="row"><button class="btn primary" id="ptGo">▶ Lancer la soirée</button><button class="btn" id="ptSndM"></button></div>'+
      '<p class="info" id="ptMsg">Tactile : chaque joueur touche son coin de l\'écran. Clavier : Q, P, Z (ou W) et M.</p>'+
      '<div class="ptList">'+['sol','ref','tank','run','rope','inf'].map(function(k){var g=GAMES[k];return '<div>'+g.ic+' <b>'+g.n+'</b>'+(k==='inf'?' (finale, ×2)':'')+' : '+g.rule+'</div>'}).join('')+'</div>'+
      '<p class="ptRec">'+(rec.played?'Soirées jouées : <b>'+rec.played+'</b> · Meilleur score : <b>'+(rec.best||0)+'</b> pts'+(rec.bestBy?' ('+esc(rec.bestBy)+')':'')+(rec.champ?' · Champion le plus titré : <b>'+esc(topChamp(rec.champ))+'</b>':''):'Pas encore de soirée jouée : lance la première !')+'</p>';
    paintMenu();
  }
  function topChamp(c){var b=null;for(var k in c)if(!b||c[k]>c[b])b=k;return b+' ('+c[b]+')'}
  function paintMenu(){
    root.querySelectorAll('.ptSeat').forEach(function(el){
      var i=+el.dataset.s,s=CFG.seats[i],c=CH[s.ch];
      el.style.setProperty('--pc',c.c);el.classList.toggle('cpu',!s.h);
      el.querySelector('b').textContent=c.n;el.querySelector('.ptDesc').textContent=per(c).d;
      el.querySelector('.ptWho').textContent=s.h?'👤 Joueur '+(i+1):'🤖 Ordinateur';
      var cv=el.querySelector('canvas'),x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,168,168);
      stick(x,84,140,96,{c:c.c,d:c.d,acc:c.acc},{t:performance.now()/1000,run:false,wave:!!s.h});
    });
    root.querySelectorAll('[data-r]').forEach(function(b){b.setAttribute('aria-pressed',String(+b.dataset.r===CFG.rounds))});
    root.querySelectorAll('[data-l]').forEach(function(b){b.setAttribute('aria-pressed',String(+b.dataset.l===CFG.lvl))});
    $('ptSndM').textContent=SND?'🔊 Son':'🔇 Muet';
  }
  root.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    var seat=b.closest('.ptSeat');
    if(seat){
      var i=+seat.dataset.s,s=CFG.seats[i];
      if(b.dataset.a==='who'){
        s.h=s.h?0:1;
        if(!CFG.seats.some(function(x){return x.h})){s.h=1;$('ptMsg').textContent='Il faut au moins un joueur humain !'}
      }else{
        /* perso suivant/précédent, sans prendre celui d'un autre joueur */
        var d=b.dataset.a==='next'?1:-1,n=s.ch;
        do{n=(n+d+CH.length)%CH.length}while(CFG.seats.some(function(x,j){return j!==i&&x.ch===n}));
        s.ch=n;sfx(660,.05,'square',.03);
      }
      saveCfg();paintMenu();return;
    }
    if(b.dataset.r){CFG.rounds=+b.dataset.r;saveCfg();paintMenu();return}
    if(b.dataset.l!=null){CFG.lvl=+b.dataset.l;saveCfg();paintMenu();return}
    if(b.id==='ptSndM'){SND=!SND;LS.set('arki_party_snd',SND);paintMenu();return}
    if(b.id==='ptGo')startNight();
  });

  /* =====================================================================
     SCÈNE (plein écran) : canvas + 4 zones-boutons + barre de pause
     ===================================================================== */
  var stage=document.createElement('div');stage.id='ptStage';
  stage.innerHTML='<canvas id="ptCv"></canvas>'+
    SEAT.map(function(s,i){return '<div class="ptZone '+s.pos+'" data-p="'+i+'"><div class="ptTag"></div></div>'}).join('')+
    '<div id="ptBar"><button type="button" id="ptPause">⏸ Pause</button><button type="button" id="ptSnd"></button></div>'+
    '<div id="ptPauseBox"><h2>Pause</h2><p>Échap pour reprendre. Touches : Q, P, Z (ou W) et M.</p><button type="button" id="ptResume">▶ Reprendre</button><button type="button" id="ptQuit">Quitter la soirée</button></div>'+
    '<div id="ptEnd"><div><button type="button" class="go" id="ptAgain">🔁 Rejouer</button><button type="button" id="ptChange">👥 Changer les joueurs</button></div></div>';
  document.body.appendChild(stage);
  var cv=$('ptCv'),ctx=cv.getContext('2d'),zones=[].slice.call(stage.querySelectorAll('.ptZone'));
  var W=0,H=0,DPR=1,AR={x:0,y:0,s:100,k:1}; /* AR : arène carrée, 100 unités de côté */
  function layout(){
    W=stage.clientWidth||innerWidth;H=stage.clientHeight||innerHeight;DPR=Math.min(window.devicePixelRatio||1,2.5);
    cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
    /* bande du haut : barre Pause (0-48 px) puis texte du mini-jeu ; l'arène est en dessous */
    var top=84,av=H-top-14,s=Math.min(W*.96,av);if(s<200){top=56;av=H-top-8;s=Math.min(W*.96,av)}
    AR={x:(W-s)/2,y:top+(av-s)/2,s:s,k:s/100};
  }
  addEventListener('resize',function(){if(N.on)layout()});

  /* ---------- entrées : un bouton par joueur ---------- */
  var IN=[0,1,2,3].map(function(){return {down:false,q:[],jp:false,jr:false}});
  function setBtn(i,d){var e=IN[i];if(e.down===d)return;e.down=d;e.q.push(d?'d':'u');zones[i].classList.toggle('on',d)}
  function tap(i){var e=IN[i];e.q.push('d','u')}  /* appui bref (ordinateurs) */
  function pollIn(){IN.forEach(function(e){e.jp=e.q.indexOf('d')>=0;e.jr=e.q.indexOf('u')>=0;e.q=[]})}
  function human(i){return N.pl&&N.pl[i]&&N.pl[i].human}
  zones.forEach(function(z,i){
    z.addEventListener('pointerdown',function(e){if(!human(i))return;e.preventDefault();try{z.setPointerCapture(e.pointerId)}catch(x){}z._p=(z._p||0)+1;setBtn(i,true);anyPress(i)});
    ['pointerup','pointercancel'].forEach(function(t){z.addEventListener(t,function(e){if(!human(i))return;z._p=Math.max(0,(z._p||1)-1);if(!z._p)setBtn(i,false)})});
    z.addEventListener('contextmenu',function(e){e.preventDefault()});
  });
  ['touchstart','touchmove','touchend','gesturestart','dblclick'].forEach(function(t){stage.addEventListener(t,function(e){if(!e.target.closest('button'))e.preventDefault()},{passive:false})});
  function keyIdx(k){k=k.toLowerCase();for(var i=0;i<4;i++)if(SEAT[i].keys.indexOf(k)>=0)return i;return -1}
  /* écoute en priorité (capture) : pendant une soirée, Q/Z/M ne doivent pas piloter les autres jeux de la page */
  addEventListener('keydown',function(e){
    if(!N.on)return;e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();togglePause();return}
    var i=keyIdx(e.key);if(i<0)return;e.preventDefault();
    if(e.repeat||!human(i))return;setBtn(i,true);anyPress(i);
  },true);
  addEventListener('keyup',function(e){if(!N.on)return;e.stopPropagation();var i=keyIdx(e.key);if(i<0||!human(i))return;e.preventDefault();setBtn(i,false)},true);

  /* ---------- soirée ---------- */
  var N={on:false};
  function startNight(){
    N={on:true,round:0,rounds:CFG.rounds,lvl:CFG.lvl,paused:false,phase:'intro',t:0,seq:buildSeq(CFG.rounds),
       pl:CFG.seats.map(function(s,i){var c=CH[s.ch];return {i:i,human:!!s.h,ch:s.ch,n:c.n,c:c.c,d:c.d,acc:c.acc,score:0,wins:0}})};
    stage.classList.add('on');document.documentElement.classList.add('ptLock');
    $('ptEnd').classList.remove('on');$('ptPauseBox').classList.remove('on');stage.classList.remove('pod');
    layout();tags();
    try{helper.playing&&helper.playing()}catch(e){}
    nextRound(true);
    if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}
  }
  /* mini-jeux tirés au hasard, jamais deux fois le même de suite ; Infection en finale */
  function buildSeq(n){var pool=['sol','ref','tank','run','rope'],s=[];for(var k=0;k<n-1;k++){var c;do{c=pool[Math.random()*pool.length|0]}while(c===s[s.length-1]);s.push(c)}s.push('inf');return s}
  function tags(){
    zones.forEach(function(z,i){
      var p=N.pl[i],lead=leader();
      z.style.setProperty('--zc',p.c);z.classList.toggle('cpu',!p.human);
      var at={hg:'0 0',hd:'100% 0',bg:'0 100%',bd:'100% 100%'}[SEAT[i].pos];
      z.style.background='radial-gradient(circle at '+at+','+rgba(p.c,p.human?.5:.22)+' 0,transparent 42%)';
      z.querySelector('.ptTag').innerHTML=(p.human?'<i>'+SEAT[i].k+'</i>':'🤖')+' '+(lead===i?'👑 ':'')+esc(p.n)+' <em>'+p.score+'</em>';
    });
  }
  function leader(){if(!N.round||N.pl.every(function(p){return !p.score}))return -1;var b=0;N.pl.forEach(function(p,i){if(p.score>N.pl[b].score)b=i});return N.pl.filter(function(p){return p.score===N.pl[b].score}).length>1?-1:b}
  function nextRound(first){
    if(!first)N.round++;else N.round=1;
    if(N.round>N.rounds){podium();return}
    N.gk=N.seq[N.round-1];N.game=MAKE[N.gk]();N.game.init();
    N.phase='intro';N.t=0;N.fx=[];N.pops=[];N.shake=0;
    IN.forEach(function(e,i){e.q=[];e.down=false;zones[i].classList.remove('on')});
  }
  function closeStage(){
    N.on=false;stage.classList.remove('on');document.documentElement.classList.remove('ptLock');
    cancelAnimationFrame(raf);raf=0;menu();
  }
  function togglePause(force){
    if(!N.on||N.phase==='podium')return;
    N.paused=force!=null?force:!N.paused;
    $('ptPauseBox').classList.toggle('on',N.paused);
    if(!N.paused){last=performance.now();IN.forEach(function(e,i){e.q=[];if(e.down)setBtn(i,false)})}
  }
  $('ptPause').onclick=function(){togglePause()};
  $('ptResume').onclick=function(){togglePause(false)};
  $('ptQuit').onclick=closeStage;
  $('ptAgain').onclick=function(){startNight()};
  $('ptChange').onclick=closeStage;
  function sndBtn(){$('ptSnd').textContent=SND?'🔊':'🔇'}
  $('ptSnd').onclick=function(){SND=!SND;LS.set('arki_party_snd',SND);sndBtn()};sndBtn();
  document.addEventListener('visibilitychange',function(){if(document.hidden&&N.on&&!N.paused)togglePause(true)});
  addEventListener('blur',function(){if(N.on&&!N.paused&&N.phase==='play')togglePause(true)});
  /* un appui pendant l'écran de résultats fait passer à la suite */
  function anyPress(){if(N.phase==='result'&&N.t>1.6){N.t=99}}

  /* ---------- boucle ---------- */
  var raf=0,last=0;
  function loop(now){
    raf=requestAnimationFrame(loop);
    var dt=Math.min(.05,(now-last)/1000);last=now;
    if(!N.on)return;
    if(!N.paused)step(dt);
    draw();
  }
  function step(dt){
    pollIn();N.t+=dt;
    if(N.phase==='intro'){if(N.t>4.3){N.phase='play';N.t=0;sfx(880,.25,'square',.06)}else{var c=Math.ceil(4.3-N.t);if(c<=3&&c!==N.lastC){N.lastC=c;sfx(440,.12,'square',.05)}}}
    else if(N.phase==='play'){
      N.game.update(dt);
      if(N.game.done){N.game.endT=(N.game.endT||0)+dt;if(N.game.endT>1.3)endRound()}
    }
    else if(N.phase==='result'){if(N.t>8)nextRound()}
    else if(N.phase==='podium')stepPodium(dt);
    N.pops=N.pops.filter(function(p){p.t-=dt;return p.t>0});N.shake=Math.max(0,(N.shake||0)-dt*30);
    N.fx=N.fx.filter(function(f){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.96;f.vy*=.96;return f.t>0});
  }

  /* points d'une manche selon le classement (groupes d'ex aequo) : 3, 2, 1, 0 */
  function placePts(groups){var pos=0,o={};groups.forEach(function(g){var v=[3,2,1,0][pos]||0;g.forEach(function(i){o[i]=v});pos+=g.length});return o}
  function endRound(){
    var r=N.game.result(); /* {pts:{i:n}, order:[[i..],..], note:{i:txt}} */
    var mul=N.gk==='inf'?2:1;
    N.res={pts:{},order:r.order,note:r.note||{}};
    N.pl.forEach(function(p){var v=(r.pts[p.i]||0)*mul;N.res.pts[p.i]=v;p.score+=v});
    (r.order[0]||[]).forEach(function(i){N.pl[i].wins++});
    var w=(r.order[0]||[]).map(function(i){return N.pl[i]});
    ev('partyround',{game:N.gk,name:GAMES[N.gk].n,winner:w.map(function(p){return p.n}).join(', ').replace(/, ([^,]*)$/,' et $1'),human:w.some(function(p){return p.human}),
      zeroWin:!!r.zeroWin,zeroHuman:!!r.zeroHuman,round:N.round,rounds:N.rounds});
    N.phase='result';N.t=0;tags();fanfare();
  }

  /* =====================================================================
     DESSIN : stickmen, arènes, écrans titre / résultats / podium
     ===================================================================== */
  /* personnalité de chaque perso (repérée par son accessoire) : description, phrase de victoire, carrure */
  var PERSO={
    visor:{d:'Pilote de l\'espace, jetpack au dos',q:'Mission accomplie !',sc:1},
    horns:{d:'Gros costaud au grand cœur',q:'TROP FORT !',sc:1.1},
    band:{d:'Rapide comme l\'éclair',q:'Trop lent !',sc:.96},
    ears:{d:'Petite boule d\'énergie',q:'Hihi, gagné ~',sc:.94},
    hood:{d:'Fantôme mystérieux qui flotte',q:'…bouh.',sc:1},
    cap:{d:'Farceur explosif',q:'Ça a fait BOUM !',sc:1.02}
  };
  function per(p){return PERSO[p.acc]||{d:'',q:'Gagné !',sc:1}}
  /* stickman debout, pieds en (x,y), hauteur ~ s
     options : t (temps), run, inf (infecté), look (-1..1), wave, cheer, dead, jump, alpha, noShadow, sad */
  function stick(g,x,y,s,p,o){
    o=o||{};var t=o.t||0,col=o.inf?'#62d65a':p.c,dk=o.inf?'#1f6b1a':p.d,P=per(p),a=p.acc;
    s*=P.sc;
    g.save();g.globalAlpha=o.alpha==null?1:o.alpha;
    var ghost=a==='hood',fl=ghost?s*(.08+Math.sin(t*3+x)*.03):0;
    if(!o.noShadow){g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x,y,s*.3*(ghost?.8:1),s*.09,0,0,TAU);g.fill()}
    var spd=a==='band'?18:14,sw=o.run?Math.sin(t*spd)*.55:0,bob=o.run?Math.abs(Math.sin(t*spd))*s*.045:0,jump=o.jump||0;
    var breath=o.run?0:Math.sin(t*2.2)*s*.008;
    y-=bob+jump+fl;
    var hip=y-s*.42,neck=y-s*.78+breath,hr=s*(a==='ears'?.2:.18),hy=y-s*.98+breath,lw=Math.max(2.4,s*.1),dir=o.look||0;
    /* traits de vitesse (Flash) */
    if(a==='band'&&o.run){g.strokeStyle=rgba('#ffffff',.5);g.lineWidth=Math.max(1,s*.025);for(var k=0;k<3;k++){var ly=hip-s*.12+k*s*.14,lx=x-(dir>=0?1:-1)*s*(.3+k*.06);g.beginPath();g.moveTo(lx,ly);g.lineTo(lx-(dir>=0?1:-1)*s*(.22+(t*7+k)%1*.12),ly);g.stroke()}}
    /* jetpack (Nova) */
    if(a==='visor'){var bx=x-(dir>=0?1:-1)*s*.11;g.fillStyle='#d8e6f2';g.strokeStyle=dk;g.lineWidth=Math.max(1,s*.025);
      g.beginPath();if(g.roundRect)g.roundRect(bx-s*.08,neck+s*.02,s*.16,s*.26,s*.05);else g.rect(bx-s*.08,neck+s*.02,s*.16,s*.26);g.fill();g.stroke();
      if(o.run||o.jump){var fh=s*(.1+Math.random()*.08);g.fillStyle='#ffb347';g.beginPath();g.moveTo(bx-s*.06,neck+s*.28);g.lineTo(bx,neck+s*.28+fh);g.lineTo(bx+s*.06,neck+s*.28);g.fill()}}
    /* membres : contour sombre puis couleur, pour qu'ils ressortent sur tous les fonds */
    function limbs(){
      g.beginPath();
      if(ghost){/* Spectre : une traîne ondulante à la place des jambes */
        g.moveTo(x,hip);for(var k=1;k<=6;k++){var yy=hip+(y-hip)*k/6;g.lineTo(x+Math.sin(t*6+k*1.2)*s*.06*k/6,yy)}
      }else{
        var kn=s*.05;
        var st=o.run?0:s*.1;
        g.moveTo(x,hip);g.quadraticCurveTo(x+Math.sin(sw)*s*.14+kn+st*.6,hip+s*.22,x+Math.sin(sw)*s*.25+st,y);
        g.moveTo(x,hip);g.quadraticCurveTo(x-Math.sin(sw)*s*.14+kn-st*.6,hip+s*.22,x-Math.sin(sw)*s*.25-st,y);
      }
      g.moveTo(x,hip);g.lineTo(x,neck);
      var sh=neck+s*.05,aw=a==='horns'?.3:.25;
      if(o.cheer){var wv=Math.sin(t*10)*.12;g.moveTo(x,sh);g.lineTo(x-s*aw,sh-s*(.26+wv));g.moveTo(x,sh);g.lineTo(x+s*aw,sh-s*(.26-wv))}
      else if(o.wave){var wv2=Math.sin(t*9)*.16;g.moveTo(x,sh);g.lineTo(x-s*aw*.9,hip+s*.02);g.moveTo(x,sh);g.quadraticCurveTo(x+s*.2,sh-s*.02,x+s*(aw+.02+wv2*.4),sh-s*(.22+wv2*.3))}
      else if(o.dead||o.sad){g.moveTo(x,sh);g.lineTo(x-s*.12,hip+s*.1);g.moveTo(x,sh);g.lineTo(x+s*.12,hip+s*.1)}
      else{var ao=o.run?.05:.15+Math.sin(t*2.2)*.01;g.moveTo(x,sh);g.quadraticCurveTo(x-Math.sin(sw)*s*.12-s*.1,sh+s*.1,x-Math.sin(sw)*s*.22-s*ao,hip+s*.03);g.moveTo(x,sh);g.quadraticCurveTo(x+Math.sin(sw)*s*.12+s*.1,sh+s*.1,x+Math.sin(sw)*s*.22+s*ao,hip+s*.03)}
      g.stroke();
    }
    g.lineCap='round';g.lineJoin='round';
    g.strokeStyle=dk;g.lineWidth=lw+Math.max(1.6,s*.04);limbs();
    g.strokeStyle=col;g.lineWidth=lw;limbs();
    /* tête : dégradé pour donner du volume */
    var gr=g.createRadialGradient(x-hr*.35,hy-hr*.4,hr*.1,x,hy,hr*1.05);
    gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,col);gr.addColorStop(1,dk);
    if(a==='hood'){/* capuche derrière la tête */g.fillStyle=dk;g.beginPath();g.arc(x,hy+hr*.05,hr*1.3,0,TAU);g.fill()}
    g.fillStyle=gr;g.strokeStyle=dk;g.lineWidth=Math.max(1.5,s*.035);
    g.beginPath();g.arc(x,hy,hr,0,TAU);g.fill();g.stroke();
    acc(g,x,hy,hr,a,dk,o.inf,t);
    face(g,x,hy,hr,s,o,a,t,col);
    g.restore();
  }
  /* visage : yeux qui clignent et regardent, bouche selon l'humeur */
  function face(g,x,hy,hr,s,o,a,t,col){
    var ex=(o.look||0)*hr*.22,ey=hy+(a==='visor'?hr*.05:0),blink=((t+x*.013)%3.7)<.12,es=hr*(a==='ears'?.2:.17);
    g.fillStyle='#14072b';g.strokeStyle='#14072b';g.lineWidth=Math.max(1,s*.022);
    if(o.dead){[-1,1].forEach(function(k){var cx=x+k*hr*.38;g.beginPath();g.moveTo(cx-hr*.15,ey-hr*.15);g.lineTo(cx+hr*.15,ey+hr*.15);g.moveTo(cx+hr*.15,ey-hr*.15);g.lineTo(cx-hr*.15,ey+hr*.15);g.stroke()})}
    else if(o.inf){/* zombie : un œil rond, un œil plissé */g.fillStyle='#fff6a8';g.beginPath();g.arc(x-hr*.36+ex,ey,es*1.25,0,TAU);g.fill();g.fillStyle='#14072b';g.beginPath();g.arc(x-hr*.36+ex,ey,es*.55,0,TAU);g.fill();g.beginPath();g.moveTo(x+hr*.2+ex,ey);g.lineTo(x+hr*.55+ex,ey-hr*.06);g.stroke()}
    else if(blink||o.cheer&&a!=='visor'){[-1,1].forEach(function(k){var cx=x+k*hr*.36+ex;g.beginPath();if(o.cheer)g.arc(cx,ey+es*.4,es,PI*1.15,PI*1.85);else{g.moveTo(cx-es,ey);g.lineTo(cx+es,ey)}g.stroke()})}
    else{[-1,1].forEach(function(k){var cx=x+k*hr*.36+ex;g.fillStyle='#fff';g.beginPath();g.arc(cx,ey,es*1.25,0,TAU);g.fill();g.fillStyle='#14072b';g.beginPath();g.arc(cx+ex*.35,ey+es*.1,es*.75,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(cx+ex*.35-es*.25,ey-es*.25,es*.25,0,TAU);g.fill()})}
    if(a==='visor'&&!o.dead){g.fillStyle=o.inf?'rgba(190,255,180,.45)':'rgba(190,250,255,.45)';g.beginPath();if(g.roundRect)g.roundRect(x-hr*.85,ey-hr*.3,hr*1.7,hr*.55,hr*.25);else g.rect(x-hr*.85,ey-hr*.3,hr*1.7,hr*.55);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.fillRect(x-hr*.6,ey-hr*.22,hr*.35,hr*.08)}
    /* joues roses (Mochi) */
    if(a==='ears'&&!o.inf){g.fillStyle='rgba(255,80,140,.45)';[-1,1].forEach(function(k){g.beginPath();g.ellipse(x+k*hr*.6,hy+hr*.32,hr*.17,hr*.1,0,0,TAU);g.fill()})}
    /* bouche */
    var my=hy+hr*.48,mx=x+ex*.6;g.strokeStyle='#14072b';g.lineWidth=Math.max(1,s*.02);
    g.beginPath();
    if(o.inf){g.fillStyle='#14072b';g.rect(mx-hr*.28,my-hr*.08,hr*.56,hr*.18);g.fill();g.fillStyle='#fff';g.fillRect(mx-hr*.18,my-hr*.08,hr*.1,hr*.09);g.fillRect(mx+hr*.06,my-hr*.08,hr*.1,hr*.09)}
    else if(o.cheer){g.fillStyle='#14072b';g.arc(mx,my-hr*.06,hr*.26,0,PI);g.closePath();g.fill();g.fillStyle='#ff6b8b';g.beginPath();g.arc(mx,my+hr*.1,hr*.11,0,PI);g.fill()}
    else if(o.dead||o.sad){g.arc(mx,my+hr*.14,hr*.2,PI*1.15,PI*1.85);g.stroke()}
    else if(a==='horns'){g.moveTo(mx-hr*.22,my);g.lineTo(mx+hr*.22,my);g.stroke();g.fillStyle='#fff';g.fillRect(mx-hr*.17,my-hr*.11,hr*.08,hr*.11);g.fillRect(mx+hr*.09,my-hr*.11,hr*.08,hr*.11)}
    else if(a==='hood'){g.fillStyle='#14072b';g.ellipse(mx,my,hr*.09,hr*.13,0,0,TAU);g.fill()}
    else{g.arc(mx,my-hr*.1,hr*.2,PI*.2,PI*.8);g.stroke()}
  }
  /* accessoire de chaque perso, posé sur la tête */
  function acc(g,x,y,r,a,dk,inf,t){
    t=t||0;g.save();g.fillStyle=dk;g.strokeStyle=dk;g.lineWidth=Math.max(1.2,r*.14);g.lineJoin='round';
    if(a==='visor'){/* antenne avec voyant */g.beginPath();g.moveTo(x+r*.3,y-r*.9);g.lineTo(x+r*.5,y-r*1.45);g.stroke();g.fillStyle=Math.sin(t*6)>0?'#ff3d6b':'#ffd93d';g.beginPath();g.arc(x+r*.5,y-r*1.5,r*.16,0,TAU);g.fill()}
    else if(a==='horns'){[-1,1].forEach(function(k){g.fillStyle='#fff3d6';g.strokeStyle='#8a6a3a';g.lineWidth=Math.max(1,r*.08);g.beginPath();g.moveTo(x+k*r*.35,y-r*.82);g.quadraticCurveTo(x+k*r*1.35,y-r*.95,x+k*r*1.15,y-r*1.75);g.quadraticCurveTo(x+k*r*.95,y-r*1.15,x+k*r*.82,y-r*.55);g.closePath();g.fill();g.stroke()})}
    else if(a==='band'){g.fillStyle='#e0245e';g.fillRect(x-r*.98,y-r*.62,r*1.96,r*.3);
      /* rubans qui flottent au vent */for(var k=0;k<2;k++){var w=Math.sin(t*12+k)*r*.25;g.beginPath();g.moveTo(x-r*.85,y-r*.5);g.quadraticCurveTo(x-r*1.4,y-r*(.5-k*.3)+w,x-r*(1.9+k*.15),y-r*(.25-k*.35)+w*1.5);g.lineTo(x-r*(1.85+k*.15),y-r*(.05-k*.35)+w*1.5);g.quadraticCurveTo(x-r*1.35,y-r*(.3-k*.3)+w,x-r*.85,y-r*.35);g.fill()}}
    else if(a==='ears'){[-1,1].forEach(function(k){var wig=Math.sin(t*4+k)*.08;g.fillStyle=dk;g.beginPath();g.ellipse(x+k*r*.55,y-r*1.05,r*.3,r*.55,k*(.3+wig),0,TAU);g.fill();g.fillStyle=inf?'#a6e3a0':'#ffc2da';g.beginPath();g.ellipse(x+k*r*.55,y-r*1.0,r*.15,r*.35,k*(.3+wig),0,TAU);g.fill()})}
    else if(a==='hood'){g.beginPath();g.arc(x,y,r*1.22,PI*1.0,PI*2.0);g.arc(x,y-r*.05,r*.98,PI*1.95,PI*1.05,true);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.arc(x-r*.5,y-r*.85,r*.2,0,TAU);g.fill()}
    else if(a==='cap'){g.beginPath();g.arc(x,y-r*.15,r*.98,PI,TAU);g.closePath();g.fill();g.beginPath();g.ellipse(x+r*.75,y-r*.2,r*.7,r*.16,0,0,TAU);g.fill();
      g.fillStyle='#ffd93d';g.font='900 '+Math.max(6,r*.7)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('★',x,y-r*.62)}
    g.restore();
  }
  function wx(v){return AR.x+v*AR.k}function wy(v){return AR.y+v*AR.k}
  function txt(t,x,y,size,col,align,weight){ctx.font=(weight||800)+' '+size+'px Fredoka,"Inter Tight",system-ui,sans-serif';ctx.textAlign=align||'center';ctx.textBaseline='middle';ctx.fillStyle=col||'#fff';ctx.fillText(t,x,y)}
  function txtS(t,x,y,size,col,align){ctx.save();ctx.lineWidth=Math.max(3,size*.16);ctx.strokeStyle='rgba(20,7,43,.9)';ctx.lineJoin='round';ctx.font='800 '+size+'px Fredoka,"Inter Tight",system-ui,sans-serif';ctx.textAlign=align||'center';ctx.textBaseline='middle';ctx.strokeText(t,x,y);ctx.restore();txt(t,x,y,size,col,align)}
  function wrap(t,x,y,maxW,size,col){
    ctx.font='600 '+size+'px "Inter Tight",system-ui,sans-serif';var words=t.split(' '),line='',lines=[];
    words.forEach(function(w){var tt=line?line+' '+w:w;if(ctx.measureText(tt).width>maxW&&line){lines.push(line);line=w}else line=tt});if(line)lines.push(line);
    lines.forEach(function(l,k){txt(l,x,y+(k-(lines.length-1)/2)*size*1.25,size,col,'center',600)});
  }
  function boom(x,y,col,n,sp){for(var k=0;k<(n||14);k++){var a=Math.random()*TAU,v=rnd(10,sp||40);N.fx.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:rnd(.35,.8),c:col,s:rnd(.6,1.4)})}}
  /* secousse de l'écran et petits textes qui s'envolent (coordonnées de l'arène) */
  function shake(v){N.shake=Math.max(N.shake||0,v)}
  function pop(x,y,t,c){N.pops.push({x:x,y:y,t:1.2,s:t,c:c||'#fff'})}
  function drawPops(){var m=Math.min(W,H);N.pops.forEach(function(p){var a=Math.min(1,p.t*2),u=1.2-p.t,sz=Math.max(13,m*.035)*(1+Math.max(0,.15-u)*2);
    ctx.font='800 '+sz+'px Fredoka,"Inter Tight",system-ui,sans-serif';var hw=ctx.measureText(p.s).width/2+8,x=clamp(wx(p.x),hw,W-hw);
    ctx.globalAlpha=a;txtS(p.s,x,wy(p.y)-u*m*.06,sz,p.c);ctx.globalAlpha=1})}
  function drawFx(){N.fx.forEach(function(f){ctx.globalAlpha=Math.min(1,f.t*2);ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(wx(f.x),wy(f.y),f.s*AR.k*(.5+f.t),0,TAU);ctx.fill()});ctx.globalAlpha=1}

  function draw(){
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.fillStyle='#14072b';ctx.fillRect(0,0,W,H);
    if(N.phase==='podium'){drawPodium();return}
    var sk=N.phase==='play'?N.shake||0:0;
    ctx.save();if(sk)ctx.translate(rnd(-sk,sk),rnd(-sk,sk));
    if(N.game)N.game.draw();
    drawFx();drawPops();
    ctx.restore();
    var m=Math.min(W,H);
    if(N.phase==='play'&&N.game.hud)N.game.hud();
    if(N.phase==='intro'){
      var g=GAMES[N.gk],a=Math.min(1,N.t*3);
      ctx.fillStyle='rgba(20,7,43,'+(.82*a)+')';ctx.fillRect(0,0,W,H);
      txtS('Manche '+N.round+' / '+N.rounds+(N.gk==='inf'?' · FINALE ×2':''),W/2,H/2-m*.27,m*.04,'#ffd93d');
      txtS(g.ic+' '+g.n,W/2,H/2-m*.17,m*.095,'#fff');
      wrap(g.rule,W/2,H/2-m*.05,Math.min(W*.8,560),Math.max(14,m*.036),'#f3c6e0');
      if(TURNS[N.gk])wrap(TURN_HELP,W/2,H/2+m*.04,Math.min(W*.8,560),Math.max(12,m*.028),'#bfe9ff');
      var c=Math.ceil(4.3-N.t);
      if(c<=3){var f=1-((4.3-N.t)%1);txtS(String(c),W/2,H/2+m*.18,m*(.16+f*.06),['#7dff7a','#ffd93d','#ff6b6b'][c-1]||'#fff')}
    }
    if(N.phase==='result')drawResult();
  }
  function drawResult(){
    var m=Math.min(W,H),a=Math.min(1,N.t*3);
    ctx.fillStyle='rgba(20,7,43,'+(.86*a)+')';ctx.fillRect(0,0,W,H);
    var g=GAMES[N.gk];
    txtS(g.ic+' '+g.n+(N.gk==='inf'?' (×2)':''),W/2,H/2-m*.3,m*.06,'#fff');
    var wn=N.res.order[0]&&N.res.order[0].length===1?N.pl[N.res.order[0][0]]:null;
    var rows=[];N.res.order.forEach(function(gr,k){gr.forEach(function(i){rows.push({i:i,pl:k})})});
    var lead=leader(),rh=Math.min(m*.11,70),y0=H/2-rows.length*rh/2+rh*.2,w=Math.min(W*.86,520),x0=W/2-w/2;
    rows.forEach(function(r,k){
      var p=N.pl[r.i],y=y0+k*rh,sl=Math.max(0,Math.min(1,(N.t-.25-k*.12)*4));
      ctx.save();ctx.globalAlpha=sl;ctx.translate((1-sl)*-40,0);
      ctx.fillStyle='rgba(255,255,255,.07)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x0,y-rh*.42,w,rh*.84,14);else ctx.rect(x0,y-rh*.42,w,rh*.84);ctx.fill();
      ctx.fillStyle=p.c;ctx.fillRect(x0,y-rh*.42,6,rh*.84);
      txt(['🥇','🥈','🥉','4e'][r.pl]||'',x0+rh*.45,y,rh*.36);
      stick(ctx,x0+rh*1.1,y+rh*.36,rh*.72,p,{t:N.t,cheer:r.pl===0,noShadow:true});
      txt((lead===r.i?'👑 ':'')+p.n+(p.human?'':' 🤖'),x0+rh*1.6,y-rh*.1,rh*.3,'#fff','left');
      if(N.res.note[r.i])txt(N.res.note[r.i],x0+rh*1.6,y+rh*.22,rh*.2,'#f3c6e0','left',600);
      txt('+'+N.res.pts[r.i],x0+w-rh*1.55,y,rh*.34,N.res.pts[r.i]?'#7dff7a':'#8a7aa8','right');
      txt(p.score+' pts',x0+w-rh*.25,y,rh*.3,'#ffd93d','right');
      ctx.restore();
    });
    var yb=y0+rows.length*rh-rh*.05;
    if(wn&&N.t>.8){var bs=Math.max(12,Math.min(m*.03,22));bubble(W/2,yb+bs*.4,'💬 « '+per(wn).q+' » — '+wn.n,bs,wn.c,true);yb+=bs*2.3}
    if(N.t>1.6)txt(N.round<N.rounds?'Appuyez sur un bouton pour continuer':'Appuyez sur un bouton pour voir le podium',W/2,yb+rh*.15,Math.max(13,m*.028),'#f3c6e0','center',600);
  }

  /* bulle de dialogue centrée en (x,y) */
  function bubble(x,y,t,size,col,noTail,left){
    ctx.font='700 '+size+'px Fredoka,"Inter Tight",sans-serif';var w=ctx.measureText(t).width+size*1.4,h=size*1.9;if(left)x+=w/2;
    ctx.fillStyle='#fff';ctx.strokeStyle=col||'#ff3d8b';ctx.lineWidth=3;ctx.beginPath();
    if(ctx.roundRect)ctx.roundRect(x-w/2,y-h/2,w,h,h/2);else ctx.rect(x-w/2,y-h/2,w,h);ctx.fill();ctx.stroke();
    if(!noTail){var tx=left?x-w/2+h*.5:x;ctx.beginPath();ctx.moveTo(tx-size*.4,y+h/2-1);ctx.lineTo(left?tx-size*.6:tx,y+h/2+size*.6);ctx.lineTo(tx+size*.4,y+h/2-1);ctx.closePath();ctx.fill()}
    txt(t,x,y,size,'#14072b','center',700);
  }
  /* ---------- podium ---------- */
  function podium(){
    var rank=N.pl.slice().sort(function(a,b){return b.score-a.score||b.wins-a.wins});
    N.rank=rank;N.phase='podium';N.t=0;N.conf=[];
    var w=rank[0];
    var rec=LS.get('arki_party',{});rec.played=(rec.played||0)+1;
    if(!rec.best||w.score>rec.best){rec.best=w.score;rec.bestBy=w.n}
    rec.champ=rec.champ||{};rec.champ[w.n]=(rec.champ[w.n]||0)+1;
    if(w.human)rec.humanWins=(rec.humanWins||0)+1;
    LS.set('arki_party',rec);
    $('ptEnd').classList.add('on');stage.classList.add('pod');fanfare();setTimeout(fanfare,700);
    ev('partyend',{winner:w.n,human:w.human,score:w.score,rounds:N.rounds,players:rank.map(function(p){return {n:p.n,score:p.score,human:p.human}})});
  }
  function stepPodium(dt){
    if(N.conf.length<160&&N.t<6)for(var k=0;k<4;k++)N.conf.push({x:Math.random()*W,y:-10,vx:rnd(-30,30),vy:rnd(60,160),r:Math.random()*TAU,vr:rnd(-6,6),c:['#ff3d8b','#ffd93d','#3be8ff','#7dff7a','#b48cff','#ff9f1c'][Math.random()*6|0]});
    N.conf=N.conf.filter(function(c){c.x+=c.vx*dt;c.y+=c.vy*dt;c.r+=c.vr*dt;return c.y<H+20});
  }
  function drawPodium(){
    var m=Math.min(W,H),bw=Math.min(W*.21,150),base=Math.min(H*.68,H-125),order=[1,0,2,3],hs=[.24,.17,.11,.06];
    var grow=Math.min(1,N.t/1.2),ease=1-Math.pow(1-grow,3);
    txtS('🏆 Fin de la soirée !',W/2,H*.09,Math.min(54,m*.07),'#ffd93d');
    var w=N.rank[0];txt('👑 '+w.n+' gagne avec '+w.score+' points',W/2,H*.09+Math.min(54,m*.07)*.95,Math.max(14,m*.035),'#fff','center',700);
    order.forEach(function(r,k){
      var p=N.rank[r];if(!p)return;
      var x=W/2+(k-1.5)*(bw+6),h=m*hs[r]*ease*(H<500?.7:1);
      ctx.fillStyle=p.c;ctx.globalAlpha=.9;ctx.fillRect(x-bw/2,base-h,bw,h);ctx.globalAlpha=1;
      ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x-bw/2,base-h,bw,Math.min(h,8));
      if(h>m*.05)txt(String(r+1),x,base-h/2,m*.06,'rgba(20,7,43,.8)');
      var j=r===0?Math.abs(Math.sin(N.t*5))*m*.03:0;
      stick(ctx,x,base-h,Math.min(bw*.85,m*.14),p,{t:N.t,cheer:r===0,wave:r>0&&r<3,jump:j,alpha:grow});
      if(r===0&&grow>=1){var sz=Math.min(bw*.85,m*.14)*per(p).sc;txt('👑',x,base-h-sz*1.3-j,Math.min(44,m*.06));
        if(N.t>1.6){var bs=Math.max(12,Math.min(m*.026,20));bubble(x+sz*.3,base-h-sz*1.05-j,per(p).q,bs,p.c,false,true)}}
      txt(p.n+' · '+p.score,x,base+m*.035,Math.max(12,m*.028),'#fff','center',700);
    });
    N.conf.forEach(function(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.r);ctx.fillStyle=c.c;ctx.fillRect(-4,-6,8,12);ctx.restore()});
  }

  /* =====================================================================
     OUTILS COMMUNS AUX MINI-JEUX
     ===================================================================== */
  /* commande « tourner » : le perso avance tout seul et tourne en continu ;
     un appui inverse le sens de rotation */
  var TURN=2.9;
  function turnStep(o,dt){if(IN[o.i].jp)o.dir=-o.dir;o.a+=o.dir*TURN*dt}
  /* réglages des ordinateurs selon le niveau : temps de réaction, précision, erreurs */
  function AIL(){return [{re:.42,tol:.55,err:.7,look:3},{re:.24,tol:.32,err:.35,look:5},{re:.11,tol:.17,err:.12,look:7}][N.lvl]}
  /* l'ordinateur veut aller vers l'angle `want` : il appuie quand il tourne du mauvais côté */
  function steer(o,want,dt){
    var L=AIL();o.ai=o.ai||{cd:0,err:0,et:0};
    o.ai.et-=dt;if(o.ai.et<=0){o.ai.err=rnd(-L.err,L.err)*.5;o.ai.et=rnd(.4,1)}
    o.ai.cd-=dt;
    var d=adiff(o.a,want+o.ai.err);
    if(o.ai.cd<=0&&Math.abs(d)>L.tol&&(d>0?1:-1)!==o.dir){tap(o.i);o.ai.cd=L.re*rnd(.7,1.3)}
  }
  function inBox(x,y,b){return x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h}

  /* =====================================================================
     MINI-JEU 1 : INFECTION (finale, points ×2) — vue de dessus
     ===================================================================== */
  function mkInfection(){
    var G={},R=3.3,DUR=45,OB=[{x:50,y:28,r:6},{x:50,y:72,r:6},{x:28,y:50,r:5},{x:72,y:50,r:5}];
    var SP=[[14,14],[86,14],[14,86],[86,86]];
    G.init=function(){
      G.t=0;G.done=false;G.shield=null;G.nextS=rnd(9,14);G.zero=Math.random()*4|0;G.order=[];
      G.p=N.pl.map(function(p,i){return {i:i,x:SP[i][0],y:SP[i][1],a:Math.atan2(50-SP[i][1],50-SP[i][0]),dir:i%2?1:-1,inf:i===G.zero,at:i===G.zero?0:-1,kills:0,frz:i===G.zero?2:0,sh:0,imm:0,vx:0,vy:0}});
      G.order=[G.zero];
    };
    G.bounds=function(){var m=G.t>DUR-10?18*Math.min(1,(G.t-(DUR-10))/10):0;return [m+R,100-m-R]};
    G.update=function(dt){
      if(G.done)return;G.t+=dt;
      var bd=G.bounds();
      if(!G.warned&&G.t>=DUR-10){G.warned=1;pop(50,44,'⚠ LA ZONE RÉTRÉCIT !','#ff6b6b');sfx(220,.4,'square',.05,110);shake(4)}
      /* bonus bouclier, rare */
      G.nextS-=dt;if(!G.shield&&G.nextS<=0){G.shield={x:rnd(25,75),y:rnd(25,75),t:8};G.nextS=rnd(12,18)}
      if(G.shield){G.shield.t-=dt;if(G.shield.t<=0)G.shield=null}
      G.p.forEach(function(o){
        if(!N.pl[o.i].human)aiInf(o,dt);
        if(o.frz>0){o.frz-=dt;IN[o.i].jp&&(o.dir=-o.dir);return}
        turnStep(o,dt);
        var v=o.inf?24:21;o.vx=Math.cos(o.a)*v;o.vy=Math.sin(o.a)*v;
        o.x+=o.vx*dt;o.y+=o.vy*dt;
        o.x=clamp(o.x,bd[0],bd[1]);o.y=clamp(o.y,bd[0],bd[1]);
        OB.forEach(function(b){var dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy)||1;if(d<b.r+R){o.x=b.x+dx/d*(b.r+R);o.y=b.y+dy/d*(b.r+R)}});
        o.imm-=dt;
        if(G.shield&&!o.inf&&!o.sh&&Math.hypot(o.x-G.shield.x,o.y-G.shield.y)<R+3){o.sh=1;G.shield=null;sfx(990,.2,'triangle',.06,1500);pop(o.x,o.y-9,'BOUCLIER !','#9fe8ff')}
      });
      /* contamination */
      G.p.forEach(function(a){if(!a.inf||a.frz>0)return;G.p.forEach(function(b){
        if(b.inf||b.imm>0)return;
        if(Math.hypot(a.x-b.x,a.y-b.y)<R*2){
          if(b.sh){b.sh=0;b.imm=1;sfx(300,.2,'square',.05);boom(b.x,b.y,'#9fe8ff',10);pop(b.x,b.y-9,'PROTÉGÉ !','#9fe8ff');return}
          b.inf=true;b.at=G.t;b.frz=.6;a.kills++;G.order.push(b.i);boom(b.x,b.y,'#62d65a',18);sfx(180,.3,'sawtooth',.07,90);
          pop(b.x,b.y-9,'INFECTÉ !','#7dff7a');shake(6);
          if(navigator.vibrate)try{navigator.vibrate(30)}catch(e){}
          ev('partyinfect',{by:N.pl[a.i].n,victim:N.pl[b.i].n});
        }
      })});
      if(G.p.every(function(o){return o.inf})||G.t>=DUR)G.done=true;
    };
    /* ordinateur : les survivants fuient, les infectés chassent (en anticipant au niveau difficile) */
    function aiInf(o,dt){
      var L=AIL(),fx=0,fy=0,bd=G.bounds();
      if(o.inf){
        var best=null,bd2=1e9;G.p.forEach(function(t){if(t.inf)return;var d=Math.hypot(t.x-o.x,t.y-o.y);if(d<bd2){bd2=d;best=t}});
        if(!best)return;var lead=[0,.25,.55][N.lvl]*bd2/24;
        fx=best.x+best.vx*lead-o.x;fy=best.y+best.vy*lead-o.y;var n=Math.hypot(fx,fy)||1;fx/=n;fy/=n;
      }else{
        G.p.forEach(function(t){if(!t.inf)return;var dx=o.x-t.x,dy=o.y-t.y,d=Math.hypot(dx,dy)||1;if(d>[28,40,60][N.lvl])return;var w=1/(d*d)*400;fx+=dx/d*w;fy+=dy/d*w});
        if(G.shield&&!o.sh&&N.lvl>0){var dx=G.shield.x-o.x,dy=G.shield.y-o.y,d=Math.hypot(dx,dy)||1;fx+=dx/d*1.2;fy+=dy/d*1.2}
        if(!fx&&!fy){fx=50-o.x;fy=50-o.y;var nn=Math.hypot(fx,fy)||1;fx/=nn*3;fy/=nn*3}
      }
      /* murs et obstacles */
      var wall=function(d){return d<16?(16-d)/16*2.2:0};
      fx+=wall(o.x-bd[0])-wall(bd[1]-o.x);fy+=wall(o.y-bd[0])-wall(bd[1]-o.y);
      OB.forEach(function(b){var dx=o.x-b.x,dy=o.y-b.y,d=Math.hypot(dx,dy)||1;if(d<b.r+12){var w=(b.r+12-d)/12*1.6;fx+=dx/d*w;fy+=dy/d*w}});
      steer(o,Math.atan2(fy,fx),dt);
    }
    G.result=function(){
      var surv=G.p.filter(function(o){return !o.inf}),pts={},note={};
      G.p.forEach(function(o){
        if(!o.inf){pts[o.i]=3;note[o.i]='a survécu'}
        else{pts[o.i]=o.kills;note[o.i]=(o.i===G.zero?'patient zéro · ':'')+o.kills+' contamination'+(o.kills>1?'s':'')}
      });
      var zeroWin=!surv.length;if(zeroWin){pts[G.zero]+=3;note[G.zero]+=' · tout le monde infecté !'}
      var ids=G.p.map(function(o){return o.i}).sort(function(a,b){return pts[b]-pts[a]}),order=[];
      ids.forEach(function(i){var l=order[order.length-1];if(l&&pts[l[0]]===pts[i])l.push(i);else order.push([i])});
      return {pts:pts,order:order,note:note,zeroWin:zeroWin,zeroHuman:zeroWin&&N.pl[G.zero].human};
    };
    G.draw=function(){
      var k=AR.k;
      /* sol de labo : dalles, flaques toxiques, bandes de danger au bord */
      for(var j=0;j<10;j++)for(var i=0;i<10;i++){ctx.fillStyle=(i+j)%2?'#10301f':'#0d2819';ctx.fillRect(wx(i*10),wy(j*10),10*k+.5,10*k+.5)}
      ctx.strokeStyle='rgba(98,214,90,.1)';ctx.lineWidth=1;
      for(var g=10;g<100;g+=10){ctx.beginPath();ctx.moveTo(wx(g),wy(0));ctx.lineTo(wx(g),wy(100));ctx.moveTo(wx(0),wy(g));ctx.lineTo(wx(100),wy(g));ctx.stroke()}
      [[18,30,5],[80,64,4],[36,84,3.5]].forEach(function(f,n){ctx.fillStyle='rgba(98,214,90,'+(.12+Math.sin(G.t*2+n)*.04)+')';ctx.beginPath();ctx.ellipse(wx(f[0]),wy(f[1]),f[2]*k*1.4,f[2]*k,0,0,TAU);ctx.fill()});
      var bd=G.bounds(),m=bd[0]-R;
      if(m>0){var pu=.22+Math.sin(G.t*8)*.08;ctx.fillStyle='rgba(255,60,60,'+pu+')';ctx.fillRect(wx(0),wy(0),AR.s,m*k);ctx.fillRect(wx(0),wy(100-m),AR.s,m*k);ctx.fillRect(wx(0),wy(m),m*k,(100-2*m)*k);ctx.fillRect(wx(100-m),wy(m),m*k,(100-2*m)*k)}
      ctx.save();ctx.lineWidth=4;ctx.setLineDash([10,8]);ctx.lineDashOffset=-G.t*30;ctx.strokeStyle=m>0?'#ff6b6b':'#ffd93d';ctx.strokeRect(wx(m),wy(m),(100-2*m)*k,(100-2*m)*k);ctx.restore();
      /* tonneaux radioactifs */
      OB.forEach(function(b){var x=wx(b.x),y=wy(b.y),r=b.r*k;
        ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(x+r*.15,y+r*.2,r,r*.95,0,0,TAU);ctx.fill();
        var gb=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);gb.addColorStop(0,'#ffe066');gb.addColorStop(1,'#b38a00');
        ctx.fillStyle=gb;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.strokeStyle='#5c4600';ctx.lineWidth=2.5;ctx.stroke();
        ctx.beginPath();ctx.arc(x,y,r*.72,0,TAU);ctx.stroke();
        txt('☢',x,y+r*.04,r*1.05,'#14072b')});
      if(G.shield){var pu=1+Math.sin(G.t*6)*.12;ctx.fillStyle='rgba(159,232,255,.25)';ctx.beginPath();ctx.arc(wx(G.shield.x),wy(G.shield.y),4*k*pu,0,TAU);ctx.fill();txt('🛡️',wx(G.shield.x),wy(G.shield.y),3.6*k)}
      G.p.slice().sort(function(a,b){return a.y-b.y}).forEach(function(o){
        var p=N.pl[o.i],x=wx(o.x),y=wy(o.y);
        /* flèche de direction au sol */
        ctx.strokeStyle=p.c;ctx.lineWidth=o.inf?3.5:2;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(x,y,R*k,0,TAU);ctx.stroke();
        ctx.beginPath();ctx.moveTo(x+Math.cos(o.a)*R*1.9*k,y+Math.sin(o.a)*R*1.9*k);ctx.lineTo(x+Math.cos(o.a+.5)*R*1.1*k,y+Math.sin(o.a+.5)*R*1.1*k);ctx.lineTo(x+Math.cos(o.a-.5)*R*1.1*k,y+Math.sin(o.a-.5)*R*1.1*k);ctx.closePath();ctx.fillStyle=ctx.strokeStyle;ctx.fill();ctx.globalAlpha=1;
        if(o.inf){/* petite fumée verte */for(var s=0;s<3;s++){var ph=(G.t*1.5+s/3)%1;ctx.fillStyle='rgba(98,214,90,'+(.35*(1-ph))+')';ctx.beginPath();ctx.arc(x+Math.sin(s*2+G.t)*k*1.5,y-k*(6+ph*7),k*(1+ph*1.5),0,TAU);ctx.fill()}}
        stick(ctx,x,y,7.5*k,p,{t:G.t,run:o.frz<=0&&N.phase==='play',inf:o.inf,look:Math.cos(o.a)});
        if(o.sh){ctx.strokeStyle='rgba(159,232,255,.9)';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y-k*3.6,k*5.2,0,TAU);ctx.stroke()}
        if(o.frz>0&&o.i===G.zero&&G.t<2.1)txtS(String(Math.ceil(o.frz)),x,y-k*10,k*4,'#62d65a');
      });
    };
    G.hud=function(){var left=Math.max(0,Math.ceil(DUR-G.t)),m=Math.min(W,H);txtS('🦠 '+left+' s',W/2,AR.y-17,Math.min(26,Math.max(16,m*.045)),left<=10?'#ff6b6b':'#fff')};
    return G;
  }

  /* =====================================================================
     MINI-JEU 2 : SOL FRAGILE — vue de dessus, 2 étages
     ===================================================================== */
  function mkSol(){
    var G={},NT=8,T=100/NT,R=3,CR=1.0,SP=[[1.5,1.5],[6.5,1.5],[1.5,6.5],[6.5,6.5]];
    G.init=function(){
      G.t=0;G.done=false;G.out=[];G.ring=-1;G.nextRing=30;
      /* tuiles : 0 intacte, 1 fissurée (tombe quand c atteint 0), 2 tombée ; ice = glace */
      G.f=[0,1].map(function(){var a=[];for(var j=0;j<NT;j++){a[j]=[];for(var i=0;i<NT;i++)a[j][i]={s:0,c:0,ice:Math.random()<.09}}return a});
      G.p=N.pl.map(function(p,i){return {i:i,x:SP[i][0]*T,y:SP[i][1]*T,a:Math.atan2(50-SP[i][1]*T,50-SP[i][0]*T),dir:i%2?1:-1,fl:0,fall:0,out:false,vx:0,vy:0,kx:0,ky:0,land:0}});
    };
    function tile(f,x,y){var i=Math.floor(x/T),j=Math.floor(y/T);if(i<0||j<0||i>=NT||j>=NT)return null;return G.f[f][j][i]}
    function crack(t,d){if(t&&t.s===0){t.s=1;t.c=d||CR;t.c0=t.c}}
    G.update=function(dt){
      if(G.done)return;G.t+=dt;
      /* après 30 s, les bords s'effondrent tout seuls, anneau par anneau */
      if(G.t>G.nextRing&&G.ring<NT/2-1){G.ring++;G.nextRing+=3.5;
        for(var f=0;f<2;f++)for(var j=0;j<NT;j++)for(var i=0;i<NT;i++)if(Math.min(i,j,NT-1-i,NT-1-j)===G.ring)crack(G.f[f][j][i],CR+Math.random()*.6)}
      G.f.forEach(function(fl){fl.forEach(function(r){r.forEach(function(t){if(t.s===1){t.c-=dt;if(t.c<=0){t.s=2;t.ft=.45;sfx(140,.12,'triangle',.03,70)}}else if(t.ft>0)t.ft-=dt})})});
      var alive=G.p.filter(function(o){return !o.out});
      alive.forEach(function(o){
        if(!N.pl[o.i].human)aiSol(o,dt);
        if(o.fall>0){o.fall-=dt;IN[o.i].jp&&(o.dir=-o.dir);
          if(o.fall<=0){
            if(o.fl===0){var t2=tile(1,o.x,o.y);if(t2&&t2.s<2){o.fl=1;o.land=.35;boom(o.x,o.y,'#9fb7ff',8,20);sfx(200,.15,'square',.05,120);pop(o.x,o.y-8,'Étage du bas !','#9fb7ff');shake(3);return}}
            o.out=true;G.out.push({i:o.i,t:G.t});sfx(400,.5,'sine',.06,60);pop(o.x,o.y-6,'CHUTE !','#ff6b6b');shake(5);
            ev('partyfall',{n:N.pl[o.i].n});
          }
          return;
        }
        turnStep(o,dt);
        var t=tile(o.fl,o.x,o.y),v=19,hx=Math.cos(o.a)*v,hy=Math.sin(o.a)*v;
        /* sur la glace on glisse : la vitesse suit la direction avec du retard */
        if(t&&t.ice){var f=Math.min(1,1.4*dt);o.vx+=(hx-o.vx)*f;o.vy+=(hy-o.vy)*f}else{o.vx=hx;o.vy=hy}
        o.x+=(o.vx+o.kx)*dt;o.y+=(o.vy+o.ky)*dt;
        var d=Math.exp(-4*dt);o.kx*=d;o.ky*=d;
        o.x=clamp(o.x,R,100-R);o.y=clamp(o.y,R,100-R);
        o.land-=dt;
        t=tile(o.fl,o.x,o.y);
        if(t){if(t.s===0)crack(t);else if(t.s===2&&o.land<=0){o.fall=.4}}
      });
      /* foncer dans un joueur le pousse */
      for(var a=0;a<alive.length;a++)for(var b=a+1;b<alive.length;b++){
        var A=alive[a],B=alive[b];if(A.fl!==B.fl||A.fall>0||B.fall>0)continue;
        var dx=B.x-A.x,dy=B.y-A.y,dd=Math.hypot(dx,dy)||1;
        if(dd<R*2){var nx=dx/dd,ny=dy/dd,ov=R*2-dd;A.x-=nx*ov/2;A.y-=ny*ov/2;B.x+=nx*ov/2;B.y+=ny*ov/2;
          var pa=Math.max(0,A.vx*nx+A.vy*ny),pb=Math.max(0,-(B.vx*nx+B.vy*ny));
          B.kx+=nx*pa*1.6;B.ky+=ny*pa*1.6;A.kx-=nx*pb*1.6;A.ky-=ny*pb*1.6;sfx(260,.06,'square',.03);
          if(pa+pb>12&&!(A.bt>0)){A.bt=.5;boom((A.x+B.x)/2,(A.y+B.y)/2,'#fff',6,25);shake(2)}}
        A.bt=(A.bt||0)-dt/alive.length;
      }
      var left=G.p.filter(function(o){return !o.out}).length;
      if(left<=1||G.t>100)G.done=true;
    };
    /* ordinateur : teste plusieurs directions et choisit celle où le sol tient le plus longtemps */
    function aiSol(o,dt){
      var L=AIL();o.ai=o.ai||{cd:0,err:0,et:0};o.ai.th=(o.ai.th||0)-dt;
      if(o.ai.th<=0||o.ai.want==null){
        o.ai.th=[.45,.25,.12][N.lvl];var best=-1e9,bw=o.a;
        for(var k=0;k<16;k++){
          var h=k/16*TAU,sc=0;
          for(var s=1;s<=L.look;s++){
            var px=o.x+Math.cos(h)*s*3.2,py=o.y+Math.sin(h)*s*3.2,w=1/s;
            if(px<R||py<R||px>100-R||py>100-R){sc-=6*w;break}
            var t=tile(o.fl,px,py);
            if(!t||t.s===2){sc-=(o.fl===0?40:120)*w;break}
            if(t.s===1)sc-=(t.c<.5?30:12)*w;else sc+=3*w;
            if(t.ice)sc-=1.5*w;
          }
          sc-=Math.abs(adiff(o.a,h))*.8;
          sc+=Math.random()*[6,2.5,.6][N.lvl];
          if(sc>best){best=sc;bw=h}
        }
        o.ai.want=bw;
      }
      steer(o,o.ai.want,dt);
    }
    G.result=function(){
      var order=[],al=G.p.filter(function(o){return !o.out});
      if(al.length){al.sort(function(a,b){return a.fl-b.fl});var g=[];al.forEach(function(o){if(g.length&&G.p[g[0]].fl!==o.fl){order.push(g);g=[]}g.push(o.i)});order.push(g)}
      for(var k=G.out.length-1;k>=0;k--){var l=order[order.length-1],e=G.out[k];if(l&&l.t===e.t&&l.fallen)l.push(e.i);else{var ng=[e.i];ng.t=e.t;ng.fallen=1;order.push(ng)}}
      var pts=placePts(order),note={};
      G.p.forEach(function(o){note[o.i]=o.out?'tombé à '+Math.round(G.out.filter(function(e){return e.i===o.i})[0].t)+' s':(o.fl?'debout (étage du bas)':'debout !')});
      return {pts:pts,order:order,note:note};
    };
    G.draw=function(){
      var k=AR.k,sh=Math.sin(G.t*40)*.35*k;
      ctx.fillStyle='#05030f';ctx.fillRect(wx(0)-6,wy(0)-6,AR.s+12,AR.s+12);
      /* étage du bas : plus petit et plus sombre (perspective) */
      ctx.save();ctx.translate(wx(50),wy(50));ctx.scale(.9,.9);ctx.translate(-wx(50),-wy(50));
      drawFloor(1,sh);
      drawPl(1);
      ctx.restore();
      drawFloor(0,sh);drawPl(0);
    };
    function drawFloor(f,sh){
      var k=AR.k;
      for(var j=0;j<NT;j++)for(var i=0;i<NT;i++){
        var t=G.f[f][j][i],x=wx(i*T)+1.5,y=wy(j*T)+1.5,s=T*k-3,o=t.s===1?sh*(1-t.c/(t.c0||CR)):0,dp=s*.14;
        if(t.s===2){/* la dalle tombe : elle rétrécit et s'assombrit */
          if(!(t.ft>0))continue;var q=t.ft/.45;ctx.save();ctx.globalAlpha=q;ctx.translate(x+s/2,y+s/2+(1-q)*s*.5);ctx.scale(.4+q*.6,.4+q*.6);ctx.rotate((1-q)*.6*((i+j)%2?1:-1));
          ctx.fillStyle=f?'#2b2147':'#7a3a8a';ctx.fillRect(-s/2,-s/2,s,s);ctx.restore();continue}
        ctx.globalAlpha=f===0?.95:1;
        /* tranche de la dalle (épaisseur) */
        ctx.fillStyle=t.ice?(f?'#3f5f80':'#6aa7c9'):(f?'#2b2147':'#7a3a8a');ctx.fillRect(x+o,y+s-dp*.2,s,dp);
        var top=t.ice?(f?'#6f93b8':'#bfe9ff'):(f?((i+j)%2?'#4b3a78':'#43346c'):((i+j)%2?'#c06bd6':'#b05cc6'));
        if(t.s===1)top=t.ice?'#a7c9e0':(f?'#5a3a52':(t.c<.35?'#ff6b8b':'#e0889a'));
        ctx.fillStyle=top;ctx.fillRect(x+o,y,s,s-dp*.2);
        ctx.fillStyle='rgba(255,255,255,'+(t.ice?.35:.12)+')';ctx.fillRect(x+o,y,s,Math.max(1.5,s*.07));
        if(t.ice){ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+s*.2,y+s*.55);ctx.lineTo(x+s*.45,y+s*.3);ctx.moveTo(x+s*.5,y+s*.7);ctx.lineTo(x+s*.75,y+s*.45);ctx.stroke()}
        if(t.s===1){/* fissures de plus en plus nombreuses */
          var pr=1-t.c/(t.c0||CR),X=x+o;ctx.strokeStyle='rgba(20,7,43,.75)';ctx.lineWidth=1.5;ctx.beginPath();
          ctx.moveTo(X+s*.2,y+s*.1);ctx.lineTo(X+s*.5,y+s*.5);ctx.lineTo(X+s*.35,y+s*.9);
          if(pr>.35){ctx.moveTo(X+s*.5,y+s*.5);ctx.lineTo(X+s*.9,y+s*.6)}
          if(pr>.6){ctx.moveTo(X+s*.5,y+s*.5);ctx.lineTo(X+s*.75,y+s*.12);ctx.moveTo(X+s*.42,y+s*.7);ctx.lineTo(X+s*.1,y+s*.75)}
          ctx.stroke()}
        ctx.globalAlpha=1;
      }
    }
    function drawPl(f){
      G.p.filter(function(o){return !o.out&&o.fl===f}).sort(function(a,b){return a.y-b.y}).forEach(function(o){
        var p=N.pl[o.i],x=wx(o.x),y=wy(o.y),sc=o.fall>0?Math.max(.15,o.fall/.4):1;
        ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);
        ctx.fillStyle=p.c;ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(Math.cos(o.a)*R*1.8*AR.k,Math.sin(o.a)*R*1.8*AR.k);ctx.lineTo(Math.cos(o.a+.5)*R*AR.k,Math.sin(o.a+.5)*R*AR.k);ctx.lineTo(Math.cos(o.a-.5)*R*AR.k,Math.sin(o.a-.5)*R*AR.k);ctx.fill();ctx.globalAlpha=1;
        stick(ctx,0,0,7*AR.k,p,{t:G.t,run:N.phase==='play'&&o.fall<=0,look:Math.cos(o.a),alpha:f?.85:1});
        ctx.restore();
      });
    }
    G.hud=function(){var m=Math.min(W,H),n=G.p.filter(function(o){return !o.out}).length;txtS('🧊 Encore debout : '+n+(G.t>27&&G.t<30?' · les bords vont tomber !':''),W/2,AR.y-17,Math.min(24,Math.max(15,m*.04)),'#fff')};
    return G;
  }

  /* =====================================================================
     MINI-JEU 3 : RÉFLEXE — rouge… puis VERT : le premier qui appuie
     ===================================================================== */
  function mkReflex(){
    var G={};
    G.init=function(){G.done=false;G.tries=0;G.tot=[0,0,0,0];G.t=0;newTry()};
    function newTry(){
      G.tries++;G.ph='wait';G.t=0;G.wait=rnd(1.6,4.3);G.r=[null,null,null,null];G.early=[0,0,0,0];G.ord=[];
      /* à partir du 2e essai : un piège ORANGE peut s'afficher avant le vert */
      G.fake=G.tries>1&&G.wait>1.6&&Math.random()<.65?rnd(.5,G.wait-.9):-9;
      /* chaque ordinateur prévoit son appui : faux départ possible, ou réaction après le vert */
      var L=[{rt:.39,sd:.09,fs:.07},{rt:.3,sd:.06,fs:.035},{rt:.235,sd:.04,fs:.012}][N.lvl];
      G.cpu=N.pl.map(function(p){if(p.human)return null;
        if(G.fake>0&&Math.random()<[.35,.15,.05][N.lvl])return G.fake+Math.max(.15,L.rt+rnd(-L.sd,L.sd)); /* tombe dans le piège */
        return Math.random()<L.fs?rnd(.5,G.wait-.1):G.wait+Math.max(.15,L.rt+rnd(-L.sd,L.sd))});
    }
    G.update=function(dt){
      if(G.done)return;G.t+=dt;
      if(G.ph==='show'){if(G.t>2.2){if(G.tries>=3)G.done=true;else newTry()}return}
      N.pl.forEach(function(p,i){
        var pr=IN[i].jp;if(!p.human&&G.cpu[i]!=null&&G.t>=G.cpu[i]){pr=true;G.cpu[i]=null}
        if(!pr||G.early[i]||G.r[i]!=null)return;
        if(G.ph==='wait'){G.early[i]=1;sfx(150,.25,'sawtooth',.05);shake(3)}
        else{G.r[i]=G.t-G.wait;G.ord.push(i);sfx(700+G.ord.length*120,.08,'square',.05)}
      });
      if(G.ph==='wait'&&G.t>=G.wait){G.ph='go';sfx(1046,.18,'square',.07)}
      var all=N.pl.every(function(p,i){return G.early[i]||G.r[i]!=null});
      if(G.ph==='go'&&(all||G.t>G.wait+1.6)||G.ph==='wait'&&N.pl.every(function(p,i){return G.early[i]})){
        G.ph='show';G.t=0;G.ord.forEach(function(i,k){G.tot[i]+=[3,2,1,0][k]});
      }
    };
    G.result=function(){
      var ids=[0,1,2,3].sort(function(a,b){return G.tot[b]-G.tot[a]}),order=[],note={};
      ids.forEach(function(i){var l=order[order.length-1];if(l&&G.tot[l[0]]===G.tot[i])l.push(i);else order.push([i]);note[i]=G.tot[i]+' pts en 3 essais'});
      return {pts:placePts(order),order:order,note:note};
    };
    G.draw=function(){
      var m=Math.min(W,H),fk=G.ph==='wait'&&G.t>=G.fake&&G.t<G.fake+.5;
      ctx.fillStyle=G.ph==='wait'?(fk?'#ff9f1c':'#b3122e'):G.ph==='go'?'#13a84a':'#2a0a3f';ctx.fillRect(0,0,W,H);
      /* rayons qui tournent derrière le texte */
      var fs=Math.min(m*.1,W/9.5);
      ctx.save();ctx.translate(W/2,H/2);ctx.rotate(N.t*.4);ctx.fillStyle='rgba(255,255,255,.06)';
      for(var r=0;r<12;r++){ctx.rotate(TAU/12);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.max(W,H),-m*.08);ctx.lineTo(Math.max(W,H),m*.08);ctx.closePath();ctx.fill()}ctx.restore();
      if(G.ph==='wait')txtS(fk?'PIÈGE !':'Attends…',W/2,H/2,fs,'#fff');
      if(G.ph==='go')txtS('MAINTENANT !',W/2,H/2,fs*(1+Math.max(0,.15-G.t+G.wait)*1.5),'#fff');
      txt('Essai '+G.tries+' / 3',W/2,H/2+fs*.85,Math.max(14,m*.035),'rgba(255,255,255,.85)','center',700);
      /* résultat de chaque joueur, près de son coin */
      N.pl.forEach(function(p,i){
        var cx=i%2?W*.75:W*.25,cy=i<2?H*.25:H*.72,l='',c='#fff';
        if(G.early[i]){l='Trop tôt !';c='#ffd93d'}else if(G.r[i]!=null){l=Math.round(G.r[i]*1000)+' ms';var r=G.ord.indexOf(i);if(r===0)l='🥇 '+l}
        stick(ctx,cx,cy+m*.07,m*.13,p,{t:N.t,cheer:G.ph==='show'&&G.ord[0]===i,dead:!!G.early[i],noShadow:true});
        if(l)txtS(l,cx,cy+m*.11,Math.max(14,m*.04),c);
        txt('Total : '+G.tot[i],cx,cy+m*.16,Math.max(11,m*.026),'rgba(255,255,255,.8)','center',600);
      });
      if(G.ph==='show'&&!G.ord.length)txtS('Personne !',W/2,H/2,fs*.8,'#fff');
    };
    return G;
  }

  /* =====================================================================
     MINI-JEU 4 : TANKS — maintenir = avancer, relâcher = tirer
     ===================================================================== */
  function mkTanks(){
    var G={},R=4,BL=[{x:20,y:20,w:11,h:11},{x:69,y:20,w:11,h:11},{x:20,y:69,w:11,h:11},{x:69,y:69,w:11,h:11},{x:44,y:44,w:12,h:12}];
    var SP=[[10,50,0],[90,50,PI],[50,10,PI/2],[50,90,-PI/2]],DUR=75;
    G.init=function(){
      G.t=0;G.done=false;G.b=[];G.dead=[];G.pu=null;G.nextPu=rnd(10,15);
      G.p=N.pl.map(function(p,i){return {i:i,x:SP[i][0],y:SP[i][1],a:SP[i][2],rd:i%2?-1:1,lives:3,inv:0,cd:.6,out:false,hits:0,mv:false,td:0,fl:0,tri:0}});
    };
    function blocked(x,y,r){if(x<r||y<r||x>100-r||y>100-r)return true;for(var k=0;k<BL.length;k++){var b=BL[k];if(x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r)return true}return false}
    function los(ax,ay,bx,by){var n=Math.ceil(Math.hypot(bx-ax,by-ay)/1.5);for(var s=1;s<n;s++){var x=ax+(bx-ax)*s/n,y=ay+(by-ay)*s/n;if(BL.some(function(b){return inBox(x,y,b)}))return false}return true}
    function fire(o){
      /* bonus ⭐ : trois obus en éventail */
      (o.tri>0?[-.24,0,.24]:[0]).forEach(function(da){var a=o.a+da;
        G.b.push({x:o.x+Math.cos(a)*R*1.4,y:o.y+Math.sin(a)*R*1.4,vx:Math.cos(a)*52,vy:Math.sin(a)*52,o:o.i,bn:1,t:0,tr:[]})});
      if(o.tri>0)o.tri--;
      o.cd=1;o.fl=.09;sfx(320,.1,'square',.05,140);
    }
    G.update=function(dt){
      if(G.done)return;G.t+=dt;
      /* caisse bonus ⭐ (triple tir), de temps en temps */
      G.nextPu-=dt;if(!G.pu&&G.nextPu<=0){var px,py,tries=0;do{px=rnd(10,90);py=rnd(10,90);tries++}while((blocked(px,py,5)||G.p.some(function(o){return !o.out&&Math.hypot(o.x-px,o.y-py)<15}))&&tries<30);G.pu={x:px,y:py,t:0};G.nextPu=rnd(14,20)}
      if(G.pu)G.pu.t+=dt;
      G.p.forEach(function(o){
        if(o.out)return;
        if(!N.pl[o.i].human)aiTank(o,dt);
        var e=IN[o.i];o.cd-=dt;o.inv-=dt;o.fl-=dt;
        o.mv=e.down;
        if(e.down){
          var v=17,nx=o.x+Math.cos(o.a)*v*dt,ny=o.y+Math.sin(o.a)*v*dt;
          if(!blocked(nx,o.y,R))o.x=nx;if(!blocked(o.x,ny,R))o.y=ny;o.td+=v*dt;
        }else{o.a+=o.rd*2.5*dt;o.td+=dt*4}
        if(e.jr&&o.cd<=0)fire(o);
        if(G.pu&&Math.hypot(o.x-G.pu.x,o.y-G.pu.y)<R+3){o.tri=3;G.pu=null;sfx(1200,.25,'triangle',.06,1800);pop(o.x,o.y-9,'TRIPLE TIR !','#ffd93d')}
        /* fumée quand il ne reste qu'une vie */
        if(o.lives===1&&Math.random()<dt*12)N.fx.push({x:o.x+rnd(-1,1),y:o.y-1,vx:rnd(-3,3),vy:rnd(-12,-6),t:rnd(.5,.9),c:'rgba(70,70,70,.55)',s:rnd(.8,1.5)});
      });
      /* obus : rebondissent une fois sur les murs et les blocs */
      G.b=G.b.filter(function(b){
        b.t+=dt;if(b.t>3)return false;b.tr.push(b.x,b.y);if(b.tr.length>12)b.tr.splice(0,2);
        var steps=3;for(var s=0;s<steps;s++){
          var px=b.x,py=b.y;b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;
          var hitX=b.x<0||b.x>100,hitY=b.y<0||b.y>100;
          BL.forEach(function(k){if(inBox(b.x,b.y,k)){if(px<k.x||px>k.x+k.w)hitX=true;else hitY=true}});
          if(hitX||hitY){if(!b.bn)return false;b.bn--;b.x=px;b.y=py;if(hitX)b.vx=-b.vx;if(hitY)b.vy=-b.vy;sfx(600,.04,'square',.02)}
          for(var k=0;k<G.p.length;k++){var o=G.p[k];
            if(o.out||o.inv>0||(o.i===b.o&&b.t<.3))continue;
            if(Math.hypot(o.x-b.x,o.y-b.y)<R){
              o.lives--;o.inv=1.4;if(b.o!==o.i)G.p[b.o].hits++;boom(o.x,o.y,'#ffb36b',14);sfx(120,.25,'sawtooth',.07,60);shake(4);
              if(o.lives>0)pop(o.x,o.y-9,'BOUM !','#ffb36b');
              if(o.lives<=0){o.out=true;G.dead.push({i:o.i,t:G.t});boom(o.x,o.y,N.pl[o.i].c,30,55);boom(o.x,o.y,'#ffd93d',16,35);sfx(80,.6,'sawtooth',.08,30);shake(9);pop(o.x,o.y-9,'DÉTRUIT !','#ff6b6b');
                ev('partytank',{by:N.pl[b.o].n,victim:N.pl[o.i].n,self:b.o===o.i})}
              return false;
            }
          }
        }
        return true;
      });
      var al=G.p.filter(function(o){return !o.out}).length;
      if(al<=1||G.t>=DUR)G.done=true;
    };
    /* ordinateur : vise l'ennemi le plus proche quand il le voit, sinon se rapproche */
    function aiTank(o,dt){
      var L=AIL();o.ai=o.ai||{th:0,hold:0};o.ai.th-=dt;
      if(o.ai.hold>0){o.ai.hold-=dt;if(o.ai.hold<=0)setBtn(o.i,false);return}
      if(IN[o.i].down)setBtn(o.i,false);
      if(o.ai.th>0)return;o.ai.th=L.re*.6;
      var tg=null,td=1e9;G.p.forEach(function(t){if(t.out||t.i===o.i)return;var d=Math.hypot(t.x-o.x,t.y-o.y);if(d<td){td=d;tg=t}});
      if(!tg)return;
      /* esquive (moyen et difficile) : un obus arrive droit sur moi */
      if(N.lvl>0)for(var k=0;k<G.b.length;k++){var b=G.b[k];if(b.o===o.i)continue;
        var rx=o.x-b.x,ry=o.y-b.y,sp=Math.hypot(b.vx,b.vy),tt=(rx*b.vx+ry*b.vy)/(sp*sp);
        if(tt>0&&tt<.7){var cx=b.x+b.vx*tt-o.x,cy=b.y+b.vy*tt-o.y;if(Math.hypot(cx,cy)<R*1.6&&Math.random()<[0,.5,.85][N.lvl]){
          var side=Math.abs(adiff(Math.atan2(b.vy,b.vx),o.a));if(side>.6&&side<2.5&&!blocked(o.x+Math.cos(o.a)*6,o.y+Math.sin(o.a)*6,R)){setBtn(o.i,true);o.ai.hold=.3;return}}}}
      var see=los(o.x,o.y,tg.x,tg.y),lead=[0,.15,.3][N.lvl]*td/52;
      var want=Math.atan2(tg.y+Math.sin(tg.a)*(tg.mv?17:0)*lead-o.y,tg.x+Math.cos(tg.a)*(tg.mv?17:0)*lead-o.x)+rnd(-L.err,L.err)*.25;
      var d=Math.abs(adiff(o.a,want));
      if(see&&o.cd<=0&&d<L.tol*.6){tap(o.i);return}
      /* se déplacer : vers l'ennemi s'il est loin, ou vers un point d'où on le voit */
      var goal=want;
      if(!see||td>55){
        var WP=[[50,12],[50,88],[12,50],[88,50],[12,12],[88,12],[12,88],[88,88],[37,37],[63,63],[37,63],[63,37]],bw=null,bs=1e9;
        WP.forEach(function(w){if(!los(o.x,o.y,w[0],w[1]))return;var s=Math.hypot(w[0]-o.x,w[1]-o.y)+Math.hypot(w[0]-tg.x,w[1]-tg.y)*(los(w[0],w[1],tg.x,tg.y)?.5:1.5);if(s<bs){bs=s;bw=w}});
        if(bw&&Math.hypot(bw[0]-o.x,bw[1]-o.y)>4)goal=Math.atan2(bw[1]-o.y,bw[0]-o.x);
        if(Math.abs(adiff(o.a,goal))<.3&&!blocked(o.x+Math.cos(o.a)*5,o.y+Math.sin(o.a)*5,R)){setBtn(o.i,true);o.ai.hold=rnd(.4,.9)}
      }
    }
    G.result=function(){
      var al=G.p.filter(function(o){return !o.out}).sort(function(a,b){return b.lives-a.lives||b.hits-a.hits}),order=[],note={};
      al.forEach(function(o){var l=order[order.length-1];if(l&&G.p[l[0]].lives===o.lives&&G.p[l[0]].hits===o.hits)l.push(o.i);else order.push([o.i])});
      for(var k=G.dead.length-1;k>=0;k--){var e=G.dead[k],l=order[order.length-1];if(l&&l.t===e.t)l.push(e.i);else{var g=[e.i];g.t=e.t;order.push(g)}}
      G.p.forEach(function(o){note[o.i]=(o.out?'détruit':o.lives+' vie'+(o.lives>1?'s':'')+' restante'+(o.lives>1?'s':''))+' · '+o.hits+' touche'+(o.hits>1?'s':'')});
      return {pts:placePts(order),order:order,note:note};
    };
    G.draw=function(){
      var k=AR.k;
      ctx.fillStyle='#c9a46a';ctx.fillRect(wx(0),wy(0),AR.s,AR.s);
      ctx.fillStyle='rgba(120,80,30,.15)';for(var s=0;s<30;s++){var sx=(s*37)%100,sy=(s*61)%100;ctx.beginPath();ctx.arc(wx(sx),wy(sy),k*1.2,0,TAU);ctx.fill()}
      ctx.strokeStyle='#6b4a1e';ctx.lineWidth=4;ctx.strokeRect(wx(0),wy(0),AR.s,AR.s);
      /* caisses en bois avec ombre */
      BL.forEach(function(b){var x=wx(b.x),y=wy(b.y),w=b.w*k,h=b.h*k;
        ctx.fillStyle='rgba(60,35,10,.35)';ctx.fillRect(x+k,y+k*1.4,w,h);
        ctx.fillStyle='#7a5a32';ctx.fillRect(x,y,w,h);ctx.fillStyle='#8f6b3e';ctx.fillRect(x,y,w,h*.22);
        ctx.strokeStyle='#4e3518';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+w-2,y+h-2);ctx.moveTo(x+w-2,y+2);ctx.lineTo(x+2,y+h-2);ctx.stroke()});
      if(G.pu){var pb=1+Math.sin(G.pu.t*6)*.12;ctx.fillStyle='rgba(255,217,61,.3)';ctx.beginPath();ctx.arc(wx(G.pu.x),wy(G.pu.y),4*k*pb,0,TAU);ctx.fill();txt('⭐',wx(G.pu.x),wy(G.pu.y),3.8*k*pb)}
      /* obus avec traînée */
      G.b.forEach(function(b){var c=N.pl[b.o].c;
        for(var q=0;q<b.tr.length;q+=2){ctx.fillStyle=rgba(c,.08+q/b.tr.length*.3);ctx.beginPath();ctx.arc(wx(b.tr[q]),wy(b.tr[q+1]),k*(.3+q/b.tr.length*.6),0,TAU);ctx.fill()}
        ctx.fillStyle='#14072b';ctx.beginPath();ctx.arc(wx(b.x),wy(b.y),k*1.1,0,TAU);ctx.fill();ctx.fillStyle=c;ctx.beginPath();ctx.arc(wx(b.x),wy(b.y),k*.6,0,TAU);ctx.fill()});
      G.p.forEach(function(o){
        if(o.out)return;var p=N.pl[o.i];
        if(o.inv>0&&Math.floor(o.inv*10)%2)return;
        ctx.save();ctx.translate(wx(o.x),wy(o.y));ctx.rotate(o.a);
        ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(-R*k+k*.6,-R*k+k*.8,R*2*k,R*2*k);
        /* chenilles qui défilent */
        ctx.fillStyle='#2a2a2a';ctx.fillRect(-R*k,-R*k,R*2*k,R*.55*k);ctx.fillRect(-R*k,R*.45*k,R*2*k,R*.55*k);
        ctx.fillStyle='#555';var off=(o.td*1.6)%1.6;for(var q=-R-1.6+off;q<R;q+=1.6){var qx=Math.max(-R,q);ctx.fillRect(qx*k,-R*k,k*.5,R*.55*k);ctx.fillRect(qx*k,R*.45*k,k*.5,R*.55*k)}
        ctx.fillStyle=p.c;ctx.strokeStyle=p.d;ctx.lineWidth=2;ctx.fillRect(-R*.85*k,-R*.5*k,R*1.7*k,R*k);ctx.strokeRect(-R*.85*k,-R*.5*k,R*1.7*k,R*k);
        ctx.fillStyle=p.d;ctx.fillRect(0,-R*.16*k,R*1.5*k,R*.32*k);
        if(o.tri>0){ctx.fillStyle='#ffd93d';[-.24,.24].forEach(function(da){ctx.save();ctx.rotate(da);ctx.fillRect(R*.3*k,-R*.1*k,R*1.1*k,R*.2*k);ctx.restore()})}
        if(o.fl>0){ctx.fillStyle='#fff3a0';ctx.beginPath();ctx.arc(R*1.7*k,0,R*.55*k,0,TAU);ctx.fill();ctx.fillStyle='#ff9f1c';ctx.beginPath();ctx.arc(R*1.7*k,0,R*.3*k,0,TAU);ctx.fill()}
        ctx.restore();
        /* tête du stickman qui dépasse de la tourelle */
        var hx=wx(o.x),hy=wy(o.y),hr=k*1.9;
        ctx.fillStyle=p.c;ctx.strokeStyle=p.d;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(hx,hy,hr,0,TAU);ctx.fill();ctx.stroke();acc(ctx,hx,hy,hr,p.acc,p.d,false,G.t);
        ctx.fillStyle='#14072b';[-1,1].forEach(function(q){ctx.beginPath();ctx.arc(hx+q*hr*.36+Math.cos(o.a)*hr*.2,hy+Math.sin(o.a)*hr*.2,hr*.14,0,TAU);ctx.fill()});
        for(var l=0;l<3;l++){ctx.fillStyle=l<o.lives?'#ff3d6b':'rgba(0,0,0,.3)';ctx.beginPath();ctx.arc(hx+(l-1)*k*2.2,hy-k*6.5,k*.85,0,TAU);ctx.fill()}
        if(o.cd<=0){ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(hx,hy,R*1.35*k,0,TAU);ctx.stroke()}
      });
    };
    G.hud=function(){var m=Math.min(W,H);txtS('💥 '+Math.max(0,Math.ceil(DUR-G.t))+' s',W/2,AR.y-17,Math.min(24,Math.max(15,m*.04)),'#fff')};
    return G;
  }

  /* =====================================================================
     MINI-JEU 5 : SPRINT — vue de côté, on martèle son bouton
     ===================================================================== */
  function mkSprint(){
    var G={},LEN=100,MAX=22;
    G.init=function(){
      G.t=0;G.done=false;G.fin=[];
      G.p=N.pl.map(function(p,i){return {i:i,d:0,v:0,fin:null,ph:0,taps:0,cpu:null,flash:0}});
      /* cadence des ordinateurs (appuis par seconde) */
      var R=[5.6,7,8.4][N.lvl];G.p.forEach(function(o){if(!N.pl[o.i].human)o.cpu={r:R*rnd(.92,1.08),nx:rnd(.05,.3)}});
    };
    G.update=function(dt){
      if(G.done)return;G.t+=dt;
      G.p.forEach(function(o){
        var press=IN[o.i].jp;
        if(o.cpu){o.cpu.nx-=dt;if(o.cpu.nx<=0){press=true;o.cpu.nx=1/o.cpu.r*rnd(.7,1.3)}}
        if(press&&o.fin==null){o.v=Math.min(14,o.v+2);o.taps++;o.flash=.1;if(N.pl[o.i].human)sfx(300+o.v*40,.03,'square',.015)}
        o.flash-=dt;
        o.v*=Math.exp(-1.4*dt);if(o.fin!=null)o.v*=Math.exp(-3*dt);
        o.d+=o.v*dt;o.ph+=o.v*dt*.75;
        if(o.fin==null&&o.d>=LEN){o.fin=G.t;G.fin.push(o.i);sfx(G.fin.length===1?1046:660,.2,'triangle',.06);if(G.fin.length===1)shake(4)}
      });
      if(G.p.every(function(o){return o.fin!=null})||G.t>=MAX)G.done=true;
    };
    G.result=function(){
      var order=[],note={};
      var f=G.p.filter(function(o){return o.fin!=null}).sort(function(a,b){return a.fin-b.fin});
      f.forEach(function(o){var l=order[order.length-1];if(l&&Math.abs(G.p[l[0]].fin-o.fin)<.001&&G.p[l[0]].fin!=null)l.push(o.i);else order.push([o.i])});
      G.p.filter(function(o){return o.fin==null}).sort(function(a,b){return b.d-a.d}).forEach(function(o){order.push([o.i])});
      G.p.forEach(function(o){note[o.i]=(o.fin!=null?o.fin.toFixed(2).replace('.',',')+' s':Math.round(o.d)+' m')+' · '+o.taps+' appuis'});
      return {pts:placePts(order),order:order,note:note};
    };
    G.draw=function(){
      var m=Math.min(W,H),x0=Math.max(20,W*.07),x1=W-Math.max(30,W*.08),top=AR.y,hgt=AR.s,lh=hgt/4.6,ty=top+hgt*.08;
      /* ciel, tribunes, piste */
      var sky=ctx.createLinearGradient(0,top,0,top+hgt);sky.addColorStop(0,'#2a0a3f');sky.addColorStop(1,'#5a0f4d');ctx.fillStyle=sky;ctx.fillRect(0,top-10,W,hgt+10);
      for(var c=0;c<60;c++){ctx.fillStyle=['#ff3d8b','#ffd93d','#3be8ff','#7dff7a','#b48cff'][c%5];ctx.globalAlpha=.35;ctx.beginPath();ctx.arc((c*53+Math.sin(G.t*6+c)*2)%W,top+hgt*.03+(c%3)*hgt*.02+Math.abs(Math.sin(G.t*5+c))*3,3,0,TAU);ctx.fill()}ctx.globalAlpha=1;
      ctx.fillStyle='#c4452f';ctx.fillRect(0,ty,W,lh*4);
      ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=2;for(var l=0;l<=4;l++){ctx.beginPath();ctx.moveTo(0,ty+l*lh);ctx.lineTo(W,ty+l*lh);ctx.stroke()}
      for(var mk=25;mk<100;mk+=25){var mx=x0+(x1-x0)*mk/100;ctx.strokeStyle='rgba(255,255,255,.3)';ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(mx,ty);ctx.lineTo(mx,ty+lh*4);ctx.stroke();ctx.setLineDash([]);txt(mk+' m',mx,ty+lh*4+Math.max(10,m*.025),Math.max(10,m*.022),'rgba(255,255,255,.6)','center',600)}
      /* ligne de départ et ligne d'arrivée en damier */
      ctx.fillStyle='#fff';ctx.fillRect(x0-2,ty,4,lh*4);
      var cs=Math.max(4,lh/6);for(var yy=0;yy*cs<lh*4;yy++)for(var xx=0;xx<2;xx++){ctx.fillStyle=(yy+xx)%2?'#14072b':'#fff';ctx.fillRect(x1+xx*cs,ty+yy*cs,cs,Math.min(cs,ty+lh*4-(ty+yy*cs)))}
      G.p.forEach(function(o,k){
        var p=N.pl[o.i],ly=ty+(k+1)*lh-lh*.12,x=x0+(x1-x0)*Math.min(o.d,LEN+6)/LEN;
        txt((p.human?SEAT[o.i].k:'🤖'),Math.max(10,x0*.45),ly-lh*.4,Math.max(11,lh*.26),p.c,'center',800);
        /* poussière quand on court vite */
        if(o.v>6)for(var s=0;s<3;s++){var ph=(G.t*3+s/3)%1;ctx.fillStyle='rgba(255,220,200,'+(.35*(1-ph))+')';ctx.beginPath();ctx.arc(x-lh*(.15+ph*.5),ly-lh*.04-ph*lh*.1,lh*.05*(1+ph),0,TAU);ctx.fill()}
        stick(ctx,x,ly,lh*.72,p,{t:o.ph,run:o.v>.4,look:1,cheer:o.fin!=null&&G.fin[0]===o.i});
        if(o.flash>0){ctx.strokeStyle=rgba(p.c,.7);ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,ly-lh*.7,lh*.14*(1.6-o.flash*6),0,TAU);ctx.stroke()}
        if(o.fin!=null){var r=G.fin.indexOf(o.i);txtS((['🥇 ','🥈 ','🥉 ',''][r]||'')+o.fin.toFixed(2).replace('.',',')+' s',Math.min(x1-lh*.2,x-lh*.9),ly-lh*.45,Math.max(12,lh*.24),'#fff','right')}
      });
    };
    G.hud=function(){var m=Math.min(W,H);txtS('🏃 Martèle ton bouton ! · '+Math.max(0,Math.ceil(MAX-G.t))+' s',W/2,AR.y-17,Math.min(24,Math.max(15,m*.04)),'#fff')};
    return G;
  }

  /* =====================================================================
     MINI-JEU 6 : TOURNIQUET — une barre balaie la plateforme : saute !
     ===================================================================== */
  function mkRope(){
    var G={},CX=50,CY=50,RP=30,LB=46,JD=.5,MAX=70;
    var ANG=[-PI*.75,-PI*.25,PI*.75,PI*.25]; /* coins : haut gauche, haut droite, bas gauche, bas droite */
    G.init=function(){
      G.t=0;G.done=false;G.a=0;G.w=1.5;G.sg=1;G.two=false;G.rv=rnd(9,13);G.out=[];
      G.p=N.pl.map(function(p,i){return {i:i,pa:ANG[i],x:CX+Math.cos(ANG[i])*RP,y:CY+Math.sin(ANG[i])*RP,j:-1,cool:0,out:false,ot:0,vx:0,vy:0,ai:{err:0,miss:false,pt:9}}});
    };
    function arms(){return G.two?[G.a,G.a+PI]:[G.a]}
    function tHit(o){/* temps avant que la barre atteigne ce joueur */
      var best=1e9;arms().forEach(function(b){var d=adiff(b,o.pa)*G.sg;if(d<0)d+=TAU;best=Math.min(best,d/G.w)});return best}
    G.update=function(dt){
      if(G.done)return;G.t+=dt;
      /* la barre accélère, puis change de sens de temps en temps (annoncé par un clignotement) */
      G.w=Math.min(4.2,1.5+G.t*.065);
      G.rv-=dt;if(G.rv<=0){G.sg=-G.sg;G.rv=rnd(5,9);sfx(520,.15,'sawtooth',.05,260);pop(CX,CY-14,'⟲ DEMI-TOUR !','#ffd93d')}
      if(!G.two&&G.t>=22){G.two=true;sfx(300,.3,'square',.06,600);pop(CX,CY-14,'DEUX BARRES !','#ff6b6b');shake(5)}
      var prev=arms();G.a+=G.w*G.sg*dt;var now=arms();
      G.p.forEach(function(o){
        if(o.out){o.ot+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;return}
        if(!N.pl[o.i].human)aiRope(o);
        o.cool-=dt;
        if(o.j>=0){o.j+=dt;if(o.j>=JD){o.j=-1;o.cool=.12}}
        else if(IN[o.i].jp&&o.cool<=0){o.j=0;sfx(620,.08,'triangle',.04,900)}
        /* la barre passe-t-elle sous ce joueur ? */
        for(var k=0;k<now.length;k++){
          var d0=adiff(prev[k],o.pa),d1=adiff(now[k],o.pa);
          if(Math.abs(d1)<1&&(d0>0)!==(d1>0)&&o.j<0){
            o.out=true;G.out.push({i:o.i,t:G.t});
            var tg=now[k]+G.sg*PI/2;o.vx=Math.cos(tg)*45+Math.cos(o.pa)*25;o.vy=Math.sin(tg)*45+Math.sin(o.pa)*25;
            boom(o.x,o.y,N.pl[o.i].c,22,45);pop(o.x,o.y-9,'FAUCHÉ !','#ff6b6b');shake(7);sfx(150,.35,'sawtooth',.07,60);
            if(navigator.vibrate)try{navigator.vibrate(40)}catch(e){}
            ev('partyfall',{n:N.pl[o.i].n,how:'s\'est fait faucher par la barre'});
            break;
          }
        }
      });
      var al=G.p.filter(function(o){return !o.out}).length;
      if(al<=1||G.t>=MAX)G.done=true;
    };
    /* ordinateur : saute quand la barre arrive, avec une petite erreur de timing selon le niveau */
    function aiRope(o){
      var tt=tHit(o),sd=[.27,.16,.08][N.lvl];
      if(tt>o.ai.pt+.25){o.ai.err=rnd(-sd,sd);o.ai.miss=Math.random()<[.05,.02,.006][N.lvl]}
      o.ai.pt=tt;
      if(o.j<0&&o.cool<=0&&!o.ai.miss&&tt<=JD*.5+o.ai.err)tap(o.i);
    }
    G.result=function(){
      var order=[],al=G.p.filter(function(o){return !o.out}).map(function(o){return o.i});
      if(al.length)order.push(al);
      for(var k=G.out.length-1;k>=0;k--){var e=G.out[k],l=order[order.length-1];if(l&&l.t===e.t)l.push(e.i);else{var g=[e.i];g.t=e.t;order.push(g)}}
      var note={};G.p.forEach(function(o){var e=G.out.filter(function(x){return x.i===o.i})[0];note[o.i]=e?'fauché à '+Math.round(e.t)+' s':'toujours debout !'});
      return {pts:placePts(order),order:order,note:note};
    };
    G.draw=function(){
      var k=AR.k,cx=wx(CX),cy=wy(CY);
      /* plateforme ronde, vue de dessus */
      var gr=ctx.createRadialGradient(cx,cy,0,cx,cy,48*k);gr.addColorStop(0,'#3a1d6e');gr.addColorStop(.85,'#2a1450');gr.addColorStop(1,'#14072b');
      ctx.fillStyle=gr;ctx.beginPath();ctx.arc(cx,cy,48*k,0,TAU);ctx.fill();
      ctx.strokeStyle='#ff3d8b';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,48*k,0,TAU);ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,.07)';ctx.lineWidth=2;[16,30,40].forEach(function(r){ctx.beginPath();ctx.arc(cx,cy,r*k,0,TAU);ctx.stroke()});
      /* emplacements des joueurs */
      G.p.forEach(function(o){var p=N.pl[o.i];ctx.fillStyle=rgba(p.c,.18);ctx.strokeStyle=rgba(p.c,.6);ctx.lineWidth=2;ctx.beginPath();ctx.arc(wx(CX+Math.cos(o.pa)*RP),wy(CY+Math.sin(o.pa)*RP),5*k,0,TAU);ctx.fill();ctx.stroke()});
      /* la barre (rayures de chantier), qui clignote avant un demi-tour */
      var warn=G.rv<.7&&Math.floor(G.t*12)%2;
      arms().forEach(function(b){
        ctx.save();ctx.translate(cx,cy);ctx.rotate(b);
        ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(2*k,-1.2*k+3*k,LB*k,2.6*k);
        ctx.fillStyle=warn?'#ffd93d':'#ff9f1c';ctx.fillRect(0,-1.3*k,LB*k,2.6*k);
        ctx.fillStyle='#14072b';for(var s=2;s<LB;s+=4){ctx.beginPath();ctx.moveTo(s*k,-1.3*k);ctx.lineTo((s+2)*k,-1.3*k);ctx.lineTo((s+.6)*k,1.3*k);ctx.lineTo((s-1.4)*k,1.3*k);ctx.closePath();ctx.fill()}
        /* traînée de vitesse */
        ctx.fillStyle='rgba(255,159,28,.12)';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,LB*k,0,-G.sg*Math.min(.6,G.w*.1),G.sg>0);ctx.closePath();ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle='#ff3d8b';ctx.beginPath();ctx.arc(cx,cy,4.5*k,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,1.8*k,0,TAU);ctx.fill();
      /* joueurs : l'ombre reste au sol, le perso monte quand il saute */
      G.p.slice().sort(function(a,b){return a.y-b.y}).forEach(function(o){
        var p=N.pl[o.i],x=wx(o.x),y=wy(o.y),h=o.j>=0?Math.sin(PI*o.j/JD):0;
        if(o.out){if(o.ot>1.2)return;ctx.save();ctx.globalAlpha=Math.max(0,1-o.ot/1.2);ctx.translate(x,y);ctx.rotate(o.ot*9);stick(ctx,0,0,8*k,p,{t:G.t,dead:true,noShadow:true});ctx.restore();return}
        ctx.fillStyle='rgba(0,0,0,'+(.35-h*.2)+')';ctx.beginPath();ctx.ellipse(x,y,k*(2.6-h),k*(.9-h*.3),0,0,TAU);ctx.fill();
        stick(ctx,x,y-h*7*k,8*k,p,{t:G.t,noShadow:true,cheer:h>.2,look:Math.cos(o.pa)>0?-.5:.5});
      });
    };
    G.hud=function(){var m=Math.min(W,H),n=G.p.filter(function(o){return !o.out}).length;txtS('🌀 Encore debout : '+n+' · vitesse '+Math.round(G.w/1.5*10)/10+'×',W/2,AR.y-17,Math.min(24,Math.max(15,m*.04)),'#fff')};
    return G;
  }

  var MAKE={inf:mkInfection,sol:mkSol,ref:mkReflex,tank:mkTanks,run:mkSprint,rope:mkRope};

  /* ---------- ouverture de l'onglet ---------- */
  menu();
  var anim=0;
  function menuAnim(){if(document.body.dataset.g==='party'&&!N.on&&root.offsetParent)paintMenu();anim=setTimeout(menuAnim,120)}
  menuAnim();
  window.arkiParty={open:function(){if(!N.on)menu()},start:startNight,_seq:function(q){N.seq=q;N.round=0;nextRound()},_N:function(){return N},_IN:IN};
})();
