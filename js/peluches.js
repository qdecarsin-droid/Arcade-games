/* Arkade : Attrape-peluches (machine à pince façon gacha). Chargé après le script principal. */
(function(){
  'use strict';
  var root=document.getElementById('clRoot');if(!root)return;

  /* ---------- données ---------- */
  var RAR=[{n:'Commune',c:'#b9c2d6',pts:100,grip:1},{n:'Rare',c:'#4dabff',pts:300,grip:.86},{n:'Épique',c:'#c77dff',pts:800,grip:.72},{n:'Légendaire',c:'#ffc23d',pts:2000,grip:.58}];
  /* k : forme (bear, bunny, cat, chick, frog, blob, arki), c : couleur, b : ventre, x : détail */
  var PL=[
    {n:'Ours Caramel',r:0,k:'bear',c:'#c98a52',b:'#f1d2a9'},{n:'Lapin Guimauve',r:0,k:'bunny',c:'#ffd1e8',b:'#fff'},
    {n:'Chat Nuage',r:0,k:'cat',c:'#e9ecf5',b:'#fff'},{n:'Poussin Citron',r:0,k:'chick',c:'#ffe066',b:'#fff6c2'},
    {n:'Grenouille Menthe',r:0,k:'frog',c:'#8ee59b',b:'#d9ffd9'},{n:'Ours Cacao',r:0,k:'bear',c:'#7a4b2a',b:'#c49a6c'},
    {n:'Chat Réglisse',r:0,k:'cat',c:'#3a3a48',b:'#5a5a6e'},{n:'Lapin Myrtille',r:0,k:'bunny',c:'#9fb4ff',b:'#e3e9ff'},
    {n:'Blob Pêche',r:0,k:'blob',c:'#ffb38a',b:'#ffe1cf'},{n:'Poussin Abricot',r:0,k:'chick',c:'#ffb84d',b:'#ffe2b0'},
    {n:'Panda Bambou',r:1,k:'bear',c:'#ffffff',b:'#ffffff',x:'panda'},{n:'Renard Braise',r:1,k:'cat',c:'#ff7a3d',b:'#fff1e6'},
    {n:'Koala Brume',r:1,k:'bear',c:'#a9b3c1',b:'#e1e6ee',x:'koala'},{n:'Axolotl Rose',r:1,k:'frog',c:'#ff9ccf',b:'#ffe0f0',x:'gills'},
    {n:'Pingouin Glace',r:1,k:'blob',c:'#2b3550',b:'#ffffff',x:'beak'},{n:'Lapin Lavande',r:1,k:'bunny',c:'#c9a6ff',b:'#f1e8ff'},
    {n:'Chat Tigré',r:1,k:'cat',c:'#ffb347',b:'#fff1d6',x:'stripes'},
    {n:'Dragon Émeraude',r:2,k:'frog',c:'#2fd17a',b:'#c8ffd9',x:'horns'},{n:'Licorne Aurore',r:2,k:'bunny',c:'#fff5fb',b:'#ffffff',x:'horn'},
    {n:'Fantôme Mochi',r:2,k:'blob',c:'#f4f0ff',b:'#ffffff',x:'ghost'},{n:'Peluche Arki',r:2,k:'arki',c:'#f1eeff',b:'#ffffff'},
    {n:'Phénix Doré',r:3,k:'chick',c:'#ffcf3a',b:'#fff3b0',x:'crown'},{n:'Chat Galaxie',r:3,k:'cat',c:'#2a1b5e',b:'#4a3a8e',x:'stars'},
    {n:'Ours Arc-en-ciel',r:3,k:'bear',c:'#ff6b6b',b:'#fff',x:'rainbow'}
  ];
  var LVL=[0,500,1500,3000,5000,8000,12000,17000,23000,30000,40000];
  var LVN=['Débutant','Apprenti','Habile','Adroit','Pro','Expert','Maître','Champion','Virtuose','Légende','Roi de la pince'];
  var MAXC=15,REGEN=90000,PITY=7,LEGPITY=30;

  var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  var D=Object.assign({coins:MAXC,last:Date.now(),score:0,col:{},tries:0,wins:0,fails:0,sinceLeg:0,daily:'',combo:0,bestCombo:0},LS.get('arki_claw',{}));
  /* sauvegarde sur l'appareil, et dans le compte si on est connecté */
  var syncT=0;
  function save(){LS.set('arki_claw',D);clearTimeout(syncT);syncT=setTimeout(push,1500)}
  function net(){var N=window.arkiNet;return N&&N.user&&N.user()&&N.db&&N.db()?N:null}
  function push(){var N=net();if(!N)return;try{N.db().ref('users/'+N.user().uid+'/claw').set({score:D.score,col:D.col,wins:D.wins,tries:D.tries,bestCombo:D.bestCombo,sinceLeg:D.sinceLeg,t:Date.now()}).catch(function(){})}catch(e){}}
  function pull(){var N=net();if(!N)return;
    N.db().ref('users/'+N.user().uid+'/claw').once('value').then(function(sn){
      var r=sn.val()||{};
      D.score=Math.max(D.score,+r.score||0);D.wins=Math.max(D.wins,+r.wins||0);D.tries=Math.max(D.tries,+r.tries||0);D.bestCombo=Math.max(D.bestCombo,+r.bestCombo||0);
      Object.keys(r.col||{}).forEach(function(k){D.col[k]=Math.max(D.col[k]||0,+r.col[k]||0)});
      LS.set('arki_claw',D);push();if(typeof hud==='function')hud();var A=document.getElementById('clAlb');if(A&&!A.hidden)album();
    }).catch(function(){});
  }
  (window.arkiAuthCbs=window.arkiAuthCbs||[]).push(function(u){if(u)setTimeout(pull,500)});
  function level(){var l=0;while(l<LVL.length-1&&D.score>=LVL[l+1])l++;return l}

  /* ---------- styles ---------- */
  var css=document.createElement('style');
  css.textContent=[
    'body[data-g=claw] nav button[aria-selected=true]{background:#ff5fa2;border-color:#ff5fa2;color:#fff;box-shadow:0 10px 24px -10px rgba(255,95,162,.9)}',
    'section#claw.on{background:radial-gradient(120% 70% at 50% 0%,#ffd6ea 0%,#ff8cc3 35%,#7b2ff7 100%);border:3px solid #ff5fa2;border-radius:22px;padding:14px 10px 18px;font-family:"Inter Tight",system-ui,sans-serif;color:#2a0b3d}',
    '.clTop{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:8px}',
    '.clTop div{background:rgba(255,255,255,.75);border-radius:14px;padding:5px 12px;min-width:76px;font-size:11px;font-weight:700;color:#7a2a5a;text-transform:uppercase;letter-spacing:.04em}',
    '.clTop b{display:block;font:800 19px Fredoka,"Inter Tight",sans-serif;color:#2a0b3d;text-transform:none;letter-spacing:0}',
    '.clLv{max-width:420px;margin:0 auto 8px;background:rgba(255,255,255,.55);border-radius:999px;height:16px;position:relative;overflow:hidden}',
    '.clLv i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#ff5fa2,#ffc23d);border-radius:999px;transition:width .5s}',
    '.clLv span{position:absolute;inset:0;font:700 11px/16px "Inter Tight",sans-serif;color:#2a0b3d}',
    '#clCv{display:block;margin:0 auto;width:min(100%,400px);aspect-ratio:5/7;height:auto;border-radius:20px;touch-action:none;box-shadow:0 18px 40px -18px rgba(40,0,60,.7)}',
    '.clPad{display:flex;justify-content:center;align-items:center;gap:12px;margin:12px auto 4px;user-select:none;-webkit-user-select:none;touch-action:none}',
    '.clPad button{border:0;border-radius:18px;font:800 22px Fredoka,"Inter Tight",sans-serif;color:#fff;box-shadow:0 5px 0 rgba(60,0,60,.45);touch-action:none;-webkit-touch-callout:none}',
    '.clPad .mv{width:64px;height:64px;background:#7b2ff7}',
    '.clPad .go{height:72px;padding:0 26px;background:linear-gradient(180deg,#ff5fa2,#e0307f);font-size:20px;min-width:150px}',
    '.clPad button:active,.clPad button.on{transform:translateY(4px);box-shadow:none}',
    '.clPad button:disabled{opacity:.45}',
    '#claw .btn{border-radius:999px;background:rgba(255,255,255,.75);border-color:#fff;color:#5a1a6a}',
    '#claw .btn.primary{background:#2a0b3d;border-color:#2a0b3d;color:#fff}',
    '#claw .info{color:#3d0f4f}',
    '.clMsg{min-height:1.5em;font-weight:700;margin:6px 0}',
    '.clAlb{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;max-width:560px;margin:10px auto 0}',
    '.clAlb div{background:rgba(255,255,255,.8);border-radius:14px;padding:6px 4px;font-size:11px;font-weight:700;color:#3d0f4f;border:3px solid transparent;position:relative}',
    '.clAlb div.no{opacity:.55}',
    '.clAlb canvas{display:block;margin:0 auto;width:64px;height:64px}',
    '.clAlb small{position:absolute;top:4px;right:6px;background:#2a0b3d;color:#fff;border-radius:9px;padding:0 6px;font-size:10px}',
    '#clPop{position:fixed;inset:0;z-index:96;background:rgba(30,0,40,.72);display:flex;align-items:center;justify-content:center;padding:16px}',
    '#clPop[hidden]{display:none}',
    '#clPop .card{background:#fff;border-radius:26px;padding:18px 22px 20px;text-align:center;max-width:320px;width:100%;font-family:"Inter Tight",sans-serif;color:#2a0b3d;animation:clIn .45s cubic-bezier(.2,1.6,.4,1)}',
    '#clPop canvas{width:180px;height:180px;display:block;margin:0 auto;background:transparent;border:0;border-radius:0}',
    '.clAlb canvas{background:transparent;border:0;border-radius:0}',
    '#claw #clCv{border:0}',
    '#clPop h3{margin:4px 0 2px;font:800 22px Fredoka,"Inter Tight",sans-serif}',
    '#clPop .rar{display:inline-block;border-radius:999px;padding:3px 12px;color:#fff;font-weight:800;font-size:13px}',
    '#clPop p{margin:8px 0 12px}',
    '@keyframes clIn{from{transform:scale(.4) rotate(-8deg);opacity:0}to{transform:none;opacity:1}}',
    '@media (prefers-reduced-motion:reduce){#clPop .card{animation:none}}'
  ].join('\n');
  document.head.appendChild(css);

  root.innerHTML='<div class="clTop"><div>Jetons<b id="clC">0</b></div><div>Score<b id="clS">0</b></div><div>Niveau<b id="clL">1</b></div><div>Collection<b id="clK">0/24</b></div></div>'+
    '<div class="clLv"><i id="clBar"></i><span id="clLvT"></span></div>'+
    '<canvas id="clCv" width="400" height="560" aria-label="Machine à pince"></canvas>'+
    '<div class="clMsg" id="clMsg" role="status"></div>'+
    '<div class="clPad"><button class="mv" id="clL1" aria-label="Pince à gauche">◀</button><button class="go" id="clGo">Attraper ! 🪙1</button><button class="mv" id="clR1" aria-label="Pince à droite">▶</button></div>'+
    '<p class="info">Déplace la pince (◀ ▶, flèches, ou glisse sur la vitre), puis lâche-la (bouton, Espace ou toucher la machine). Vise bien le centre de la peluche !</p>'+
    '<div class="row"><button class="btn" id="clAlbB">📖 Mon album</button><button class="btn" id="clSnd">🔊 Son</button></div>'+
    '<div class="clAlb" id="clAlb" hidden></div>';
  var pop=document.createElement('div');pop.id='clPop';pop.hidden=true;pop.innerHTML='<div class="card" role="dialog" aria-modal="true" aria-label="Peluche gagnée"><canvas width="360" height="360"></canvas><div class="rar"></div><h3></h3><p></p><button class="btn primary" type="button">Super !</button></div>';
  document.body.appendChild(pop);

  var $=function(id){return document.getElementById(id)};
  var cv=$('clCv'),g=cv.getContext('2d'),W=400,H=560;
  function fit(){var r=Math.min(window.devicePixelRatio||1,2);if(cv.width!==W*r){cv.width=W*r;cv.height=H*r}g.setTransform(r,0,0,r,0,0)}
  fit();

  /* ---------- son ---------- */
  var AC=null,SND=LS.get('arki_claw_snd',true);
  function sfx(f,d,type,v,to){if(!SND)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),gn=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);gn.gain.setValueAtTime(v||.05,t);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
  function jingle(r){var n=[[523,659,784],[523,659,784,1047],[587,740,880,1175,1397],[523,659,784,1047,1319,1568]][r];n.forEach(function(f,i){setTimeout(function(){sfx(f,.22,'triangle',.07)},i*110)})}
  function sndUI(){$('clSnd').textContent=SND?'🔊 Son':'🔇 Muet'}
  $('clSnd').onclick=function(){SND=!SND;LS.set('arki_claw_snd',SND);sndUI()};sndUI();

  /* ---------- dessin d'une peluche ---------- */
  function ear(x,y,rx,ry,rot,c){g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=c;g.beginPath();g.ellipse(0,0,rx,ry,0,0,7);g.fill();g.restore()}
  function drawPlush(G,id,x,y,r,rot){
    var P=PL[id],c=P.c,b=P.b,k=P.k,old=g;g=G;
    g.save();g.translate(x,y);g.rotate(rot||0);g.scale(r/30,r/30);
    var dark='rgba(40,10,50,.85)';
    if(P.x==='rainbow'){var gr=g.createLinearGradient(-30,-30,30,30);['#ff6b6b','#ffb347','#ffe066','#7dff7a','#4dabff','#c77dff'].forEach(function(cc,i){gr.addColorStop(i/5,cc)});c=gr}
    if(P.x==='stars'){var gs=g.createRadialGradient(-8,-10,4,0,0,34);gs.addColorStop(0,'#5a3ad1');gs.addColorStop(1,'#1a0f40');c=gs}
    /* oreilles derrière la tête */
    if(k==='bear'){ear(-20,-22,10,10,0,c);ear(20,-22,10,10,0,c);ear(-20,-22,5,5,0,P.x==='panda'?'#222':b);ear(20,-22,5,5,0,P.x==='panda'?'#222':b);if(P.x==='koala'){ear(-24,-18,14,12,0,c);ear(24,-18,14,12,0,c);ear(-24,-18,8,7,0,'#f6f0f6');ear(24,-18,8,7,0,'#f6f0f6')}}
    if(k==='bunny'){ear(-11,-34,7,20,-.18,c);ear(11,-34,7,20,.18,c);ear(-11,-32,3.5,13,-.18,'#ffb3d1');ear(11,-32,3.5,13,.18,'#ffb3d1')}
    if(k==='cat'){g.fillStyle=c;g.beginPath();g.moveTo(-26,-8);g.lineTo(-20,-36);g.lineTo(-4,-22);g.fill();g.beginPath();g.moveTo(26,-8);g.lineTo(20,-36);g.lineTo(4,-22);g.fill();g.fillStyle=k==='cat'&&P.n==='Chat Réglisse'?'#ff9fc4':'#ffc0d6';g.beginPath();g.moveTo(-20,-14);g.lineTo(-18,-29);g.lineTo(-10,-21);g.fill();g.beginPath();g.moveTo(20,-14);g.lineTo(18,-29);g.lineTo(10,-21);g.fill()}
    if(k==='arki'){g.fillStyle='#6c63ff';ear(-27,0,7,12,0,'#6c63ff');ear(27,0,7,12,0,'#6c63ff');g.strokeStyle='#6c63ff';g.lineWidth=5;g.beginPath();g.arc(0,-2,29,Math.PI*1.1,Math.PI*1.9);g.stroke()}
    if(P.x==='horns'){g.fillStyle='#ffe9a8';g.beginPath();g.moveTo(-16,-22);g.lineTo(-22,-40);g.lineTo(-8,-26);g.fill();g.beginPath();g.moveTo(16,-22);g.lineTo(22,-40);g.lineTo(8,-26);g.fill()}
    if(P.x==='gills'){['-1','1'].forEach(function(s){s=+s;for(var i=0;i<3;i++){ear(s*(26+i*2),-12+i*9,8,3.5,s*(-.5+i*.5),'#ff5fa2')}})}
    if(k==='chick'){g.fillStyle=c;g.beginPath();g.ellipse(-3,-30,4,9,-.4,0,7);g.ellipse(4,-31,4,9,.3,0,7);g.fill()}
    /* corps */
    g.fillStyle=c;g.beginPath();
    if(P.x==='ghost'){g.moveTo(-28,4);g.arc(0,-2,28,Math.PI,0);g.lineTo(28,22);for(var i=0;i<4;i++){g.quadraticCurveTo(21-i*14,30,14-i*14,22)}g.closePath()}
    else g.ellipse(0,0,29,k==='blob'?27:28,0,0,7);
    g.fill();
    g.fillStyle=b;g.beginPath();g.ellipse(0,11,k==='blob'?18:16,13,0,0,7);g.fill();
    if(P.x==='panda'){g.fillStyle='#222';g.beginPath();g.ellipse(-11,-5,7,9,-.5,0,7);g.ellipse(11,-5,7,9,.5,0,7);g.fill()}
    if(P.x==='stripes'){g.strokeStyle='#d9661f';g.lineWidth=3;[-1,1].forEach(function(s){g.beginPath();g.moveTo(s*28,-6);g.lineTo(s*19,-3);g.moveTo(s*28,2);g.lineTo(s*19,3);g.stroke()});g.beginPath();g.moveTo(-5,-27);g.lineTo(-3,-19);g.moveTo(5,-27);g.lineTo(3,-19);g.stroke()}
    if(P.x==='stars'){g.fillStyle='#fff';[[-14,-14,1.6],[16,-10,1.2],[8,16,1.4],[-18,8,1],[2,-22,1]].forEach(function(s){g.beginPath();g.arc(s[0],s[1],s[2],0,7);g.fill()})}
    /* visage */
    var eyeY=-4,ex=10;
    if(k==='frog'){g.fillStyle=c;g.beginPath();g.arc(-13,-22,9,0,7);g.arc(13,-22,9,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-13,-22,6,0,7);g.arc(13,-22,6,0,7);g.fill();g.fillStyle=dark;g.beginPath();g.arc(-13,-21,3.4,0,7);g.arc(13,-21,3.4,0,7);g.fill()}
    else if(k==='arki'){g.fillStyle='#120a2e';g.beginPath();g.ellipse(0,-3,20,13,0,0,7);g.fill();g.fillStyle='#5ff2ff';g.beginPath();g.ellipse(-8,-3,4,6,0,0,7);g.ellipse(8,-3,4,6,0,0,7);g.fill()}
    else{g.fillStyle=P.x==='panda'?'#fff':dark;g.beginPath();g.arc(-ex,eyeY,3.6,0,7);g.arc(ex,eyeY,3.6,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-ex+1.2,eyeY-1.4,1.2,0,7);g.arc(ex+1.2,eyeY-1.4,1.2,0,7);g.fill()}
    if(k!=='arki'){
      g.fillStyle='rgba(255,110,150,.45)';g.beginPath();g.ellipse(-17,4,5,3,0,0,7);g.ellipse(17,4,5,3,0,0,7);g.fill();
      if(k==='chick'||P.x==='beak'){g.fillStyle='#ff9f1c';g.beginPath();g.moveTo(-5,2);g.lineTo(5,2);g.lineTo(0,9);g.fill()}
      else{g.strokeStyle=dark;g.lineWidth=2;g.lineCap='round';g.beginPath();g.arc(-3,4,3,.3,Math.PI-.3);g.stroke();g.beginPath();g.arc(3,4,3,.3,Math.PI-.3);g.stroke();if(k==='bear'||k==='cat'){g.fillStyle=dark;g.beginPath();g.ellipse(0,0,2.6,1.8,0,0,7);g.fill()}}
    }
    if(P.x==='horn'){var hg=g.createLinearGradient(0,-50,0,-24);hg.addColorStop(0,'#ffe066');hg.addColorStop(1,'#ff9ccf');g.fillStyle=hg;g.beginPath();g.moveTo(-5,-25);g.lineTo(0,-52);g.lineTo(5,-25);g.fill();g.fillStyle='#c9a6ff';g.beginPath();g.ellipse(-16,-28,6,3,-.6,0,7);g.fill()}
    if(P.x==='crown'){g.fillStyle='#ff9f1c';g.beginPath();g.moveTo(-12,-26);g.lineTo(-12,-38);g.lineTo(-6,-31);g.lineTo(0,-40);g.lineTo(6,-31);g.lineTo(12,-38);g.lineTo(12,-26);g.closePath();g.fill();g.fillStyle='#ff4d6d';g.beginPath();g.arc(0,-31,2.2,0,7);g.fill()}
    /* petites pattes */
    if(P.x!=='ghost'){g.fillStyle=typeof c==='string'?c:'#ff6b6b';g.beginPath();g.ellipse(-14,26,8,5,0,0,7);g.ellipse(14,26,8,5,0,0,7);g.fill();g.fillStyle='rgba(0,0,0,.08)';g.beginPath();g.ellipse(-14,27,6,3,0,0,7);g.ellipse(14,27,6,3,0,0,7);g.fill()}
    g.restore();g=old;
  }

  /* ---------- machine ---------- */
  var FLOOR=505,LEFT=24,RIGHT=376,CHUTE=118,TOPY=78;
  var toys=[],parts=[],claw,state='idle',tmr=0,msgT=0,timeLeft=0,frame=0,hold=null,dragX=null,lastDropAt=0;
  function pickType(){
    var L=level(),w=[100,26+L*3,6+L*1.6,1+L*.6];
    if(D.sinceLeg>=LEGPITY&&!toys.some(function(t){return PL[t.id].r===3}))return pickOf(3);
    var s=w.reduce(function(a,b){return a+b},0),x=Math.random()*s,r=0;for(;r<3;r++){if(x<w[r])break;x-=w[r]}
    return pickOf(r);
  }
  function pickOf(r){var ids=[];PL.forEach(function(p,i){if(p.r===r)ids.push(i)});return ids[Math.random()*ids.length|0]}
  function addToy(id,x,y){var r=PL[id].r;toys.push({id:id,x:x,y:y,vx:0,vy:0,r:r===3?27:r===2?26:24+Math.random()*3,rot:(Math.random()-.5)*.6,vr:0})}
  function fill(){toys=[];for(var i=0;i<11;i++)addToy(pickType(),CHUTE+40+Math.random()*(RIGHT-CHUTE-60),200+Math.random()*250);for(var k=0;k<400;k++)physics(true)}
  function physics(fast){
    for(var i=0;i<toys.length;i++){var a=toys[i];if(a===hold)continue;
      a.vy+=.35;a.vx*=.96;a.vy*=.99;a.x+=a.vx;a.y+=a.vy;a.rot+=a.vr;a.vr*=.9;
      /* peluche lâchée au-dessus de la trappe : elle tombe dans la sortie */
      if(a.falling){if(a.y>H+60){a.gone=1}continue}
      var minX=CHUTE+8;
      if(a.x-a.r<minX){a.x=minX+a.r;a.vx=Math.abs(a.vx)*.4}
      if(a.x+a.r>RIGHT){a.x=RIGHT-a.r;a.vx=-Math.abs(a.vx)*.4}
      if(a.y+a.r>FLOOR){a.y=FLOOR-a.r;a.vy*=-.2;a.vx*=.85;if(Math.abs(a.vy)<.5)a.vy=0}
      for(var j=i+1;j<toys.length;j++){var b=toys[j];if(b===hold||b.falling)continue;var dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy),m=a.r+b.r-4;
        if(d>0&&d<m){var o=(m-d)/2,nx=dx/d,ny=dy/d;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;var rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){a.vx+=nx*rv*.5;a.vy+=ny*rv*.5;b.vx-=nx*rv*.5;b.vy-=ny*rv*.5}a.vr+=nx*.003;b.vr-=nx*.003}}
    }
    toys=toys.filter(function(t){return !t.gone});
  }
  function resetClaw(){claw={x:280,y:TOPY,open:1,vx:0}}

  /* ---------- jetons ---------- */
  function regen(){
    var now=Date.now(),today=new Date().toISOString().slice(0,10);
    if(D.daily!==today){D.daily=today;if(D.tries>0||D.wins>0){D.coins+=10;msg('🎁 Bonus du jour : +10 jetons !',180)}}
    if(D.coins>=MAXC){D.last=now}
    else{var n=Math.floor((now-D.last)/REGEN);if(n>0){D.coins=Math.min(MAXC,D.coins+n);D.last+=n*REGEN;if(D.coins>=MAXC)D.last=now}}
    save();
  }
  function nextIn(){return Math.max(0,Math.ceil((REGEN-(Date.now()-D.last))/1000))}

  /* ---------- interface ---------- */
  function msg(t,d){$('clMsg').textContent=t;msgT=d||150}
  function hud(){
    var L=level();
    $('clC').textContent=D.coins;$('clS').textContent=D.score;$('clL').textContent=(L+1);
    $('clK').textContent=Object.keys(D.col).length+'/'+PL.length;
    var a=LVL[L],b=LVL[L+1];$('clBar').style.width=(b?Math.min(100,(D.score-a)/(b-a)*100):100)+'%';
    $('clLvT').textContent=LVN[L]+(b?' · encore '+(b-D.score)+' pts':' · niveau max !');
    var go=$('clGo');
    if(state==='idle'||state==='aim'){go.disabled=false;go.textContent=state==='aim'?'Lâcher ! ⬇':D.coins>0?'Jouer ! 🪙1':'Plus de jetons ('+fmt(nextIn())+')';if(state==='idle'&&D.coins<=0)go.disabled=true}
    else{go.disabled=true;go.textContent='…'}
  }
  function fmt(s){var m=Math.floor(s/60),r=s%60;return m+':'+(r<10?'0':'')+r}
  function album(){
    var A=$('clAlb');
    A.innerHTML=PL.map(function(p,i){var n=D.col[i]||0;return '<div class="'+(n?'':'no')+'" style="border-color:'+(n?RAR[p.r].c:'transparent')+'"><canvas width="128" height="128" data-i="'+i+'"></canvas>'+(n?p.n:'???')+'<br><span style="color:'+RAR[p.r].c+'">'+RAR[p.r].n+'</span>'+(n>1?'<small>×'+n+'</small>':'')+'</div>'}).join('');
    A.querySelectorAll('canvas').forEach(function(c){var x=c.getContext('2d'),i=+c.dataset.i;x.scale(2,2);if(D.col[i])drawPlush(x,i,32,34,22,0);else{drawPlush(x,i,32,34,22,0);x.globalCompositeOperation='source-atop';x.fillStyle='#3d0f4f';x.fillRect(0,0,64,64);x.globalCompositeOperation='source-over';x.fillStyle='#fff';x.font='800 18px sans-serif';x.textAlign='center';x.fillText('?',32,41)}});
  }
  $('clAlbB').onclick=function(){var A=$('clAlb');A.hidden=!A.hidden;if(!A.hidden)album();this.textContent=A.hidden?'📖 Mon album':'📖 Fermer l\'album'};

  function showPrize(id,isNew,pts,combo,lvUp){
    var P=PL[id],R=RAR[P.r],c=pop.querySelector('canvas'),x=c.getContext('2d');
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,360,360);
    var gr=x.createRadialGradient(180,180,20,180,180,170);gr.addColorStop(0,R.c);gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,360,360);
    if(P.r>=2){x.save();x.translate(180,180);for(var i=0;i<12;i++){x.rotate(Math.PI/6);x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(0,0);x.lineTo(-14,-170);x.lineTo(14,-170);x.fill()}x.restore()}
    drawPlush(x,id,180,190,100,0);
    var rr=pop.querySelector('.rar');rr.textContent=R.n;rr.style.background=R.c;
    pop.querySelector('h3').textContent=P.n;
    pop.querySelector('p').innerHTML=(isNew?'<b>Nouvelle peluche !</b> 🎉':'Doublon : <b>+1 jeton</b> 🪙')+'<br>+'+pts+' points'+(combo>1?' (série ×'+combo+')':'')+(lvUp?'<br><b>Niveau '+(level()+1)+' : '+LVN[level()]+' !</b> +5 jetons, pince plus forte':'');
    pop.hidden=false;pop.querySelector('button').focus();jingle(P.r);
  }
  pop.querySelector('button').onclick=function(){pop.hidden=true};
  pop.addEventListener('click',function(e){if(e.target===pop)pop.hidden=true});

  /* ---------- déroulé d'un essai ---------- */
  function play(){
    if(state==='aim'){drop();return}
    if(state!=='idle')return;regen();
    if(D.coins<=0){msg('Plus de jetons : un nouveau arrive dans '+fmt(nextIn())+'.');return}
    D.coins--;if(D.coins===MAXC-1)D.last=Date.now();D.tries++;save();
    state='aim';timeLeft=20*60;resetClaw();sfx(880,.12,'square',.04);sfx(1320,.15,'square',.03);
    msg(D.fails>=PITY?'✨ Pince dorée : cette fois, elle ne lâche rien !':'Place la pince au-dessus d\'une peluche…');hud();
    try{helper.playing&&helper.playing()}catch(e){}
  }
  function drop(){if(state!=='aim')return;state='down';sfx(300,.5,'sawtooth',.03,200);hud()}
  function grabTarget(){
    var best=null,bd=1e9;
    toys.forEach(function(t){if(t.falling)return;var dx=Math.abs(t.x-claw.x);if(dx<t.r+8&&t.y-t.r<claw.y+46&&t.y>claw.y){var s=dx+(t.y-claw.y)*.1;if(s<bd){bd=s;best=t}}});
    return best;
  }
  function step(){
    frame++;physics();
    for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.15;if(--p.l<=0)parts.splice(i,1)}
    if(msgT>0&&--msgT===0&&state==='idle')$('clMsg').textContent='';
    var spd=3.2,L=level();
    if(state==='aim'){
      var dir=(keys.l||btn.l?-1:0)+(keys.r||btn.r?1:0);
      if(dragX!=null)claw.x+=Math.max(-spd,Math.min(spd,dragX-claw.x));else claw.x+=dir*spd;
      claw.x=Math.max(LEFT+30,Math.min(RIGHT-26,claw.x));
      if(--timeLeft<=0)drop();
      if(timeLeft%60===0&&timeLeft<=5*60&&timeLeft>0)sfx(660,.06,'square',.03);
    }else if(state==='down'){
      claw.y+=2.6;
      var t=grabTarget(),stop=FLOOR-40;
      if(t)stop=Math.min(stop,t.y-t.r-14);
      if(claw.y>=stop){state='close';tmr=0;sfx(200,.15,'square',.04)}
    }else if(state==='close'){
      claw.open=Math.max(0,claw.open-.06);tmr++;
      if(tmr===18){
        var tg=grabTarget();
        if(tg){
          var dx=Math.abs(tg.x-claw.x)/tg.r,chance=Math.min(.95,(.6+L*.03)*Math.pow(Math.max(0,1-dx),.6)*RAR[PL[tg.id].r].grip);
          var pity=D.fails>=PITY;
          if(pity||Math.random()<chance){hold=tg;hold.slip=pity?2:Math.random()<(1-chance)*.6?(.3+Math.random()*.5):2;hold.vx=hold.vy=0;sfx(520,.1,'triangle',.05)}
          else{tg.vx+=(tg.x<claw.x?-1:1)*1.5;tg.vy-=2;sfx(160,.2,'sawtooth',.04)}
        }
      }
      if(tmr>=26){state='up'}
    }else if(state==='up'){
      claw.y-=2.2;
      if(hold){hold.x=claw.x;hold.y=claw.y+40;var prog=1-(claw.y-TOPY)/(FLOOR-TOPY);
        if(prog>hold.slip&&hold.slip<2){slip();}}
      if(claw.y<=TOPY){claw.y=TOPY;state=hold?'carry':'back';if(!hold)fail()}
    }else if(state==='carry'){
      claw.x-=2.4;hold.x=claw.x;hold.y=claw.y+40;hold.rot*=.95;
      if(claw.x<=LEFT+48){claw.x=LEFT+48;state='open';tmr=0}
    }else if(state==='open'){
      claw.open=Math.min(1,claw.open+.06);tmr++;
      if(tmr===8&&hold){hold.falling=1;hold.vy=1;var won=hold;hold=null;setTimeout(function(){win(won)},650);sfx(400,.4,'sine',.05,120)}
      if(tmr>=24)state='back';
    }else if(state==='back'){
      claw.open=Math.min(1,claw.open+.05);
      claw.x+=(280-claw.x)*.08;if(Math.abs(claw.x-280)<1){claw.x=280;if(state==='back'){state='idle';hud()}}
    }
  }
  function slip(){var t=hold;hold=null;t.vx=(Math.random()-.5)*2;t.vy=0;msg(['Oh non, elle a glissé !','Presque…','La pince a lâché !'][Math.random()*3|0]);sfx(300,.3,'sawtooth',.05,90);fail(true)}
  function fail(slipped){D.fails++;D.combo=0;save();if(!slipped)msg(D.fails>=PITY?'Raté… mais la prochaine sera la pince dorée ✨':['Raté ! Vise le centre de la peluche.','Pas cette fois…','Tout près ! Réessaie.'][Math.random()*3|0]);hud()}
  function win(t){
    var id=t.id,P=PL[id],isNew=!D.col[id],L0=level();
    D.col[id]=(D.col[id]||0)+1;D.wins++;D.fails=0;D.combo++;D.bestCombo=Math.max(D.bestCombo,D.combo);
    if(P.r===3)D.sinceLeg=0;else D.sinceLeg++;
    if(!isNew)D.coins++;
    var pts=RAR[P.r].pts*(isNew?2:1)+(D.combo>1?(D.combo-1)*50:0);D.score+=pts;
    var lvUp=level()>L0;if(lvUp)D.coins+=5;
    save();
    for(var i=0;i<30;i++){var a=Math.random()*6.28,v=1+Math.random()*4;parts.push({x:70,y:FLOOR-30,vx:Math.cos(a)*v,vy:Math.sin(a)*v-3,l:40+Math.random()*30,c:['#ff5fa2','#ffc23d','#7dff7a','#4dabff','#fff'][i%5]})}
    addToy(pickType(),CHUTE+40+Math.random()*(RIGHT-CHUTE-80),TOPY+20);
    hud();showPrize(id,isNew,pts,D.combo,lvUp);msg('Gagné : '+P.n+' ('+RAR[P.r].n+') !');
    try{helper.event('clawwin',{name:P.n,rar:P.r,rarName:RAR[P.r].n,isNew:isNew,score:D.score,level:level()+1,owned:Object.keys(D.col).length,total:PL.length})}catch(e){}
    if(!$('clAlb').hidden)album();
  }

  /* ---------- rendu ---------- */
  function rrect(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  function draw(){
    /* caisson */
    var bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#ff5fa2');bg.addColorStop(1,'#c02b78');g.fillStyle=bg;rrect(0,0,W,H,22);g.fill();
    g.fillStyle='#2a0b3d';rrect(10,10,W-20,52,14);g.fill();
    g.font='800 24px Fredoka,"Inter Tight",sans-serif';g.textAlign='center';
    for(var i=0;i<12;i++){g.fillStyle=(Math.floor(frame/12)+i)%2?'#ffc23d':'#ff9fd0';g.beginPath();g.arc(28+i*31.5,62,3.2,0,7);g.fill()}
    g.fillStyle='#fff';g.fillText('ATTRAPE-PELUCHES',W/2,45);
    /* vitre */
    var vg=g.createLinearGradient(0,70,0,FLOOR);vg.addColorStop(0,'#ffe9f5');vg.addColorStop(1,'#ffc6e3');g.fillStyle=vg;g.fillRect(LEFT,70,RIGHT-LEFT,FLOOR-70);
    g.fillStyle='rgba(255,255,255,.5)';for(i=0;i<8;i++){g.beginPath();g.arc(60+i*45,110+(i%3)*40,2,0,7);g.fill()}
    /* trappe */
    g.fillStyle='#2a0b3d';g.fillRect(LEFT,FLOOR-6,CHUTE-LEFT,8);
    g.fillStyle='#8a2a7a';g.fillRect(CHUTE,FLOOR-100,8,100);
    g.fillStyle='rgba(42,11,61,.85)';g.fillRect(LEFT+4,FLOOR-4,CHUTE-LEFT-8,6);
    g.fillStyle='#fff';g.font='700 11px "Inter Tight",sans-serif';g.fillText('SORTIE',(LEFT+CHUTE)/2,FLOOR-110);g.fillText('⬇',(LEFT+CHUTE)/2,FLOOR-96);
    /* peluches */
    toys.forEach(function(t){if(t!==hold)drawPlush(g,t.id,t.x,t.y,t.r,t.rot);if(PL[t.id].r>=2&&!t.falling&&frame%40<20){g.fillStyle='rgba(255,255,255,.9)';g.font='12px sans-serif';g.fillText('✦',t.x+t.r*.7,t.y-t.r*.7)}});
    /* rail et pince */
    g.fillStyle='#5a1a6a';g.fillRect(LEFT,70,RIGHT-LEFT,10);
    var cx=claw.x,cy=claw.y;
    g.fillStyle='#3d0f4f';rrect(cx-18,72,36,14,5);g.fill();
    g.strokeStyle='#b9b2c9';g.lineWidth=3;g.beginPath();g.moveTo(cx,86);g.lineTo(cx,cy);g.stroke();
    if(hold)drawPlush(g,hold.id,hold.x,hold.y,hold.r,hold.rot);
    var gold=state!=='idle'&&D.fails>=PITY,metal=gold?'#ffc23d':'#d6d3e3',sh=gold?'#c98a00':'#8f8aa6';
    g.fillStyle=metal;rrect(cx-14,cy-4,28,16,6);g.fill();g.fillStyle=sh;g.fillRect(cx-14,cy+8,28,4);
    var o=claw.open*.55;
    [-1,1,0].forEach(function(s){g.save();g.translate(cx+s*8,cy+10);g.rotate(s===0?0:s*(o-.05));g.strokeStyle=s===0?sh:metal;g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(s*10,22);g.lineTo(s*2,36);g.stroke();g.restore()});
    if(state==='aim'){g.setLineDash([4,6]);g.strokeStyle='rgba(42,11,61,.35)';g.lineWidth=2;g.beginPath();g.moveTo(cx,cy+40);g.lineTo(cx,FLOOR);g.stroke();g.setLineDash([]);
      g.fillStyle='#2a0b3d';g.font='800 16px Fredoka,"Inter Tight",sans-serif';g.fillText(Math.ceil(timeLeft/60)+' s',RIGHT-26,100)}
    /* reflets */
    g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(LEFT+20,80);g.lineTo(LEFT+60,80);g.lineTo(LEFT+10,300);g.lineTo(LEFT,300);g.closePath();g.fill();
    parts.forEach(function(p){g.globalAlpha=Math.min(1,p.l/30);g.fillStyle=p.c;g.fillRect(p.x-3,p.y-3,6,6)});g.globalAlpha=1;
    /* socle */
    g.fillStyle='#2a0b3d';rrect(10,FLOOR+8,W-20,H-FLOOR-18,14);g.fill();
    g.fillStyle='#ffc23d';g.font='800 15px Fredoka,"Inter Tight",sans-serif';g.fillText('🪙 '+D.coins+' jetons'+(D.coins<MAXC?' · +1 dans '+fmt(nextIn()):''),W/2,FLOOR+34);
    if(state==='idle'){g.fillStyle='rgba(255,255,255,.85)';g.font='600 12px "Inter Tight",sans-serif';g.fillText(D.coins>0?'Touche « Jouer » pour insérer un jeton':'Les jetons reviennent tout seuls',W/2,FLOOR+50)}
  }
  var raf=0,last=0,acc=0,keys={},btn={};
  function loop(ts){
    raf=requestAnimationFrame(loop);
    if(!$('claw').classList.contains('on'))return;
    var dt=last?Math.min(100,ts-last):16;last=ts;acc+=dt;
    while(acc>=16.67){step();acc-=16.67}
    draw();
    if(frame%60===0){regen();hud()}
  }

  /* ---------- contrôles ---------- */
  function hold2(el,k){
    var on=function(e){e.preventDefault();btn[k]=1;el.classList.add('on')},off=function(){btn[k]=0;el.classList.remove('on')};
    el.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(function(t){el.addEventListener(t,off)});el.addEventListener('contextmenu',function(e){e.preventDefault()});
  }
  hold2($('clL1'),'l');hold2($('clR1'),'r');
  $('clGo').onclick=play;
  var down=null;
  cv.addEventListener('pointerdown',function(e){var r=cv.getBoundingClientRect();down={x:e.clientX,moved:false};if(state==='aim')dragX=(e.clientX-r.left)/r.width*W});
  cv.addEventListener('pointermove',function(e){if(!down)return;var r=cv.getBoundingClientRect();if(Math.abs(e.clientX-down.x)>8)down.moved=true;if(state==='aim'&&down.moved)dragX=(e.clientX-r.left)/r.width*W});
  window.addEventListener('pointerup',function(){if(!down)return;var d=down;down=null;dragX=null;if(!d.moved){if(state==='idle')play();else if(state==='aim')drop()}});
  document.addEventListener('keydown',function(e){
    if(document.body.dataset.g!=='claw'||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')||!pop.hidden&&e.key!=='Enter'&&e.key!=='Escape')return;
    if(!pop.hidden){if(e.key==='Enter'||e.key==='Escape'){pop.hidden=true;e.preventDefault()}return}
    if(e.key==='ArrowLeft'||e.key==='q'||e.key==='a'){keys.l=1;e.preventDefault()}
    else if(e.key==='ArrowRight'||e.key==='d'){keys.r=1;e.preventDefault()}
    else if(e.key===' '||e.key==='ArrowDown'||e.key==='Enter'){e.preventDefault();play()}
  });
  document.addEventListener('keyup',function(e){if(e.key==='ArrowLeft'||e.key==='q'||e.key==='a')keys.l=0;if(e.key==='ArrowRight'||e.key==='d')keys.r=0});

  regen();resetClaw();fill();hud();draw();raf=requestAnimationFrame(loop);
  if(net())pull();
  window.arkiClaw={play:play,state:function(){return{state:state,coins:D.coins,score:D.score,level:level()+1,owned:Object.keys(D.col).length}},_D:D,_toys:function(){return toys},_claw:function(){return claw}};
})();
