/* Arkade : Démineur (onglet 10). Chargé après le script principal (utilise `helper`). */
(function(){
  'use strict';
  var root=document.getElementById('mnRoot');if(!root)return;

  var css=document.createElement('style');
  css.textContent=[
    'body[data-g=mine] nav button[aria-selected=true]{background:#8bd450;border-color:#8bd450;color:#10240a;box-shadow:0 10px 24px -10px rgba(139,212,80,.9)}',
    'section#mine.on{background:linear-gradient(180deg,#1d3b1a,#10220e);border:3px solid #8bd450;border-radius:22px;padding:16px 10px 18px;box-shadow:0 0 30px rgba(139,212,80,.2);font-family:"Inter Tight",system-ui,sans-serif}',
    '.mnBar{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;margin-bottom:10px}',
    '.mnBar .lv{display:flex;gap:4px;background:rgba(0,0,0,.25);padding:4px;border-radius:999px}',
    '.mnBar .lv button{border:0;background:transparent;color:#d8f5c4;font:600 13px "Inter Tight",sans-serif;padding:7px 12px;border-radius:999px;cursor:pointer}',
    '.mnBar .lv button[aria-pressed=true]{background:#8bd450;color:#10240a}',
    '.mnHud{display:flex;gap:8px;justify-content:center;margin:0 auto 10px}',
    '.mnHud div{background:rgba(0,0,0,.3);border-radius:12px;padding:6px 14px;color:#cdeeb6;font-size:12px;min-width:84px}',
    '.mnHud b{display:block;font:700 20px VT323,ui-monospace,monospace;color:#fff;font-size:24px;line-height:1}',
    '#mnFace{font-size:26px;background:#f4e9c8;border:0;border-radius:14px;width:52px;height:52px;cursor:pointer;box-shadow:0 4px 0 #a99a6c}',
    '#mnFace:active{transform:translateY(3px);box-shadow:none}',
    '.mnWrap{overflow-x:auto;padding:4px 0;-webkit-overflow-scrolling:touch}',
    '.mnG{display:grid;gap:2px;margin:0 auto;width:max-content;padding:6px;background:#0c1a0a;border-radius:12px;touch-action:manipulation;user-select:none;-webkit-user-select:none}',
    '.mnG button{width:var(--cs);height:var(--cs);border:0;border-radius:5px;padding:0;font:700 calc(var(--cs)*.58) "Inter Tight",sans-serif;cursor:pointer;background:linear-gradient(180deg,#a9e06f,#7cc046);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18);color:#1c3a10;-webkit-touch-callout:none;line-height:1}',
    '.mnG button:nth-child(odd){filter:brightness(1.05)}',
    '.mnG button.o{background:#e9dcb8;box-shadow:none;cursor:default}',
    '.mnG button.o:nth-child(odd){filter:brightness(.97)}',
    '.mnG button.boom{background:#ff4d4d}',
    '.mnG button.bad{background:#f0b4b4}',
    '.mnG button:focus-visible{outline:3px solid #fff;outline-offset:-2px}',
    '.mnG .n1{color:#1f6fd1}.mnG .n2{color:#2e8b32}.mnG .n3{color:#d6322f}.mnG .n4{color:#5b2aa8}.mnG .n5{color:#a1460f}.mnG .n6{color:#138b8b}.mnG .n7{color:#222}.mnG .n8{color:#666}',
    '#mnFlag[aria-pressed=true]{background:#ff6b4a;border-color:#ff6b4a;color:#fff}',
    '#mine .btn{border-radius:999px;background:rgba(139,212,80,.14);border-color:rgba(139,212,80,.6);color:#eaffdb}',
    '#mine .btn.primary{background:#8bd450;border-color:#8bd450;color:#10240a}',
    '#mine .info{color:#b9dca3}'
  ].join('\n');
  document.head.appendChild(css);

  var LV=[{n:'Débutant',w:9,h:9,m:10},{n:'Moyen',w:12,h:12,m:24},{n:'Expert',w:16,h:16,m:40}];
  var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

  root.innerHTML='<div class="mnBar"><div class="lv" role="group" aria-label="Niveau">'+LV.map(function(l,i){return '<button type="button" data-l="'+i+'">'+l.n+'</button>'}).join('')+'</div></div>'+
    '<div class="mnHud"><div>Mines<b id="mnM">0</b></div><button id="mnFace" type="button" aria-label="Nouvelle partie">🙂</button><div>Temps<b id="mnT">0</b></div></div>'+
    '<div class="mnWrap"><div class="mnG" id="mnG" role="grid" aria-label="Plateau du Démineur"></div></div>'+
    '<div class="row"><button class="btn" id="mnFlag" aria-pressed="false">🚩 Mode drapeau : non</button><button class="btn primary" id="mnNew">Nouvelle partie</button></div>'+
    '<p class="info" id="mnInfo"></p>';

  var $=function(id){return document.getElementById(id)};
  var G=$('mnG'),lvl=LS.get('arki_mine_lvl',0),S,timer=0,flagMode=false;

  function bestTxt(){var b=LS.get('arki_mine_best',{})[lvl];return b?'Meilleur temps en '+LV[lvl].n+' : '+b+' s.':'Pas encore de record en '+LV[lvl].n+'.'}
  function info(t){$('mnInfo').textContent=(t?t+' ':'')+bestTxt()}

  function cellSize(){var L=LV[lvl],avail=Math.min(root.clientWidth||340,560)-16;return Math.max(26,Math.min(40,Math.floor((avail-(L.w-1)*2)/L.w)))}
  function nb(i){var L=LV[lvl],x=i%L.w,y=(i/L.w)|0,o=[];for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;var nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<L.w&&ny<L.h)o.push(ny*L.w+nx)}return o}

  function newGame(){
    var L=LV[lvl];clearInterval(timer);timer=0;
    S={mine:[],open:[],flag:[],count:[],placed:false,over:false,won:false,t0:0,t:0,left:L.w*L.h-L.m};
    for(var i=0;i<L.w*L.h;i++){S.mine[i]=false;S.open[i]=false;S.flag[i]=false;S.count[i]=0}
    G.style.gridTemplateColumns='repeat('+L.w+',var(--cs))';G.style.setProperty('--cs',cellSize()+'px');
    var h='';for(var j=0;j<L.w*L.h;j++)h+='<button type="button" data-i="'+j+'" aria-label="Case '+(j%L.w+1)+', '+((j/L.w|0)+1)+'"></button>';
    G.innerHTML=h;
    root.querySelectorAll('.lv button').forEach(function(b){b.setAttribute('aria-pressed',String(+b.dataset.l===lvl))});
    $('mnFace').textContent='🙂';$('mnT').textContent='0';hud();info('');
  }
  function hud(){var f=S.flag.filter(Boolean).length;$('mnM').textContent=LV[lvl].m-f}
  function place(safe){
    var L=LV[lvl],ban={};ban[safe]=1;nb(safe).forEach(function(k){ban[k]=1});
    var pool=[];for(var i=0;i<L.w*L.h;i++)if(!ban[i])pool.push(i);
    for(var m=0;m<L.m;m++){var r=m+Math.floor(Math.random()*(pool.length-m)),t=pool[m];pool[m]=pool[r];pool[r]=t;S.mine[pool[m]]=true}
    for(var j=0;j<L.w*L.h;j++)S.count[j]=nb(j).filter(function(k){return S.mine[k]}).length;
    S.placed=true;S.t0=Date.now();
    timer=setInterval(function(){S.t=Math.floor((Date.now()-S.t0)/1000);$('mnT').textContent=Math.min(999,S.t)},250);
  }
  function btn(i){return G.children[i]}
  function paint(i){
    var b=btn(i);
    if(S.open[i]){b.className='o'+(S.count[i]?' n'+S.count[i]:'');b.textContent=S.mine[i]?'💣':(S.count[i]||'');b.setAttribute('aria-label',S.mine[i]?'Mine':S.count[i]?S.count[i]+' mines autour':'Vide')}
    else{b.className='';b.textContent=S.flag[i]?'🚩':'';}
  }
  function reveal(i){
    if(S.over||S.flag[i])return;
    if(!S.placed)place(i);
    if(S.open[i]){chord(i);return}
    if(S.mine[i]){lose(i);return}
    /* ouverture en cascade (sans récursion, pour les grands plateaux) */
    var stack=[i];
    while(stack.length){var c=stack.pop();if(S.open[c]||S.flag[c])continue;S.open[c]=true;S.left--;paint(c);
      if(!S.count[c])nb(c).forEach(function(k){if(!S.open[k]&&!S.mine[k])stack.push(k)})}
    if(S.left<=0)win();
  }
  function chord(i){
    var n=nb(i),f=n.filter(function(k){return S.flag[k]}).length;
    if(!S.count[i]||f!==S.count[i])return;
    for(var j=0;j<n.length;j++){var k=n[j];if(!S.open[k]&&!S.flag[k]){reveal(k);if(S.over)return}}
  }
  function flag(i){
    if(S.over||S.open[i])return;
    S.flag[i]=!S.flag[i];paint(i);hud();
    if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}
  }
  function stop(){clearInterval(timer);timer=0;S.over=true;if(S.t0)S.t=Math.floor((Date.now()-S.t0)/1000)}
  function lose(i){
    stop();$('mnFace').textContent='😵';
    for(var j=0;j<S.mine.length;j++){
      if(S.mine[j]&&!S.flag[j]){S.open[j]=true;paint(j)}
      else if(!S.mine[j]&&S.flag[j])btn(j).classList.add('bad');
    }
    btn(i).classList.add('boom');info('Boum ! 💥');
    try{helper.event('mnlose')}catch(e){}
  }
  function win(){
    stop();S.won=true;$('mnFace').textContent='😎';
    for(var j=0;j<S.mine.length;j++)if(S.mine[j]&&!S.flag[j]){S.flag[j]=true;paint(j)}
    hud();
    var all=LS.get('arki_mine_best',{}),rec=!all[lvl]||S.t<all[lvl];
    if(rec){all[lvl]=S.t;LS.set('arki_mine_best',all)}
    info('Gagné en '+S.t+' s ! 🎉'+(rec?' Nouveau record !':''));
    try{helper.event('mnwin',{lvl:lvl,time:S.t,record:rec})}catch(e){}
  }

  /* ---------- contrôles : toucher = révéler, appui long / clic droit = drapeau ---------- */
  var press=null;
  G.addEventListener('pointerdown',function(e){
    var b=e.target.closest('button');if(!b||e.button===2)return;
    var i=+b.dataset.i;
    press={i:i,x:e.clientX,y:e.clientY,long:false,t:setTimeout(function(){if(press&&press.i===i){press.long=true;flag(i)}},380)};
  });
  function cancel(){if(press){clearTimeout(press.t)}}
  G.addEventListener('pointermove',function(e){if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){cancel();press=null}});
  G.addEventListener('pointerup',function(e){
    if(!press)return;cancel();var p=press;press=null;if(p.long)return;
    var b=e.target.closest('button');if(!b||+b.dataset.i!==p.i)return;
    if(flagMode&&!S.open[p.i])flag(p.i);else reveal(p.i);
  });
  G.addEventListener('pointercancel',function(){cancel();press=null});
  G.addEventListener('contextmenu',function(e){e.preventDefault();var b=e.target.closest('button');if(b)flag(+b.dataset.i)});
  /* clavier : flèches pour se déplacer, Entrée/Espace pour révéler, F pour le drapeau */
  G.addEventListener('keydown',function(e){
    var b=e.target.closest('button');if(!b)return;var i=+b.dataset.i,L=LV[lvl],x=i%L.w,y=(i/L.w)|0,n=-1;
    if(e.key==='ArrowLeft'&&x>0)n=i-1;else if(e.key==='ArrowRight'&&x<L.w-1)n=i+1;else if(e.key==='ArrowUp'&&y>0)n=i-L.w;else if(e.key==='ArrowDown'&&y<L.h-1)n=i+L.w;
    else if(e.key==='f'||e.key==='F'){e.preventDefault();flag(i);return}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();reveal(i);return}
    if(n>=0){e.preventDefault();btn(n).focus()}
  });

  root.querySelector('.lv').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;lvl=+b.dataset.l;LS.set('arki_mine_lvl',lvl);newGame()});
  $('mnFace').onclick=newGame;$('mnNew').onclick=newGame;
  $('mnFlag').onclick=function(){flagMode=!flagMode;this.setAttribute('aria-pressed',String(flagMode));this.textContent='🚩 Mode drapeau : '+(flagMode?'oui':'non')};
  /* ajuste la taille des cases quand l'onglet s'ouvre (le plateau était masqué) */
  document.querySelectorAll('#tabs button').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.t==='mine')requestAnimationFrame(function(){G.style.setProperty('--cs',cellSize()+'px')})})});
  window.addEventListener('resize',function(){G.style.setProperty('--cs',cellSize()+'px')});

  newGame();
  window.arkiMine={newGame:newGame};
})();
