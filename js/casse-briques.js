/* Arkade : Casse-briques (onglet 09). Chargé après le script principal (utilise `helper`). */
(function(){
  'use strict';
  var root=document.getElementById('brkRoot');if(!root)return;

  /* ---------- styles ---------- */
  var css=document.createElement('style');
  css.textContent=[
    'body[data-g=brk] nav button[aria-selected=true]{background:#00e5ff;border-color:#00e5ff;color:#03202a;box-shadow:0 10px 24px -10px rgba(0,229,255,.9)}',
    'section#brk.on{background:radial-gradient(120% 80% at 50% 0%,#123a6b 0%,#0a1630 55%,#060b1c 100%);border:3px solid #00e5ff;border-radius:22px;padding:16px 12px 18px;box-shadow:0 0 34px rgba(0,229,255,.22);font-family:"Inter Tight",system-ui,sans-serif}',
    '.brHud{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:0 auto 10px;max-width:480px}',
    '.brHud div{flex:1;min-width:70px;background:rgba(0,229,255,.08);border:1.5px solid rgba(0,229,255,.45);border-radius:12px;padding:5px 8px;color:#bff6ff;font-size:11px;text-transform:uppercase;letter-spacing:.06em}',
    '.brHud b{display:block;font:800 18px Orbitron,"Inter Tight",sans-serif;color:#fff;letter-spacing:0;text-transform:none}',
    '#brCv{display:block;margin:0 auto;width:min(100%,480px);aspect-ratio:3/4;height:auto;background:#050a18;border:2px solid rgba(0,229,255,.55);border-radius:14px;touch-action:none;cursor:none}',
    '#brk .row{margin-top:12px}',
    '#brk .btn{background:rgba(0,229,255,.12);border-color:rgba(0,229,255,.6);color:#e6fdff;border-radius:999px}',
    '#brk .btn.primary{background:#00e5ff;border-color:#00e5ff;color:#03202a}',
    '#brk .info{color:#9fd9e6}'
  ].join('\n');
  document.head.appendChild(css);

  root.innerHTML='<div class="brHud"><div>Score<b id="brS">0</b></div><div>Niveau<b id="brL">1</b></div><div>Vies<b id="brV">3</b></div><div>Record<b id="brB">0</b></div></div>'+
    '<canvas id="brCv" width="480" height="640" aria-label="Plateau du Casse-briques"></canvas>'+
    '<div class="row"><button class="btn primary" id="brNew">Nouvelle partie</button><button class="btn" id="brPause">Pause</button><button class="btn" id="brSnd" aria-pressed="true">Son : oui</button></div>'+
    '<p class="info">Glisse le doigt ou bouge la souris pour déplacer la raquette (ou ◀ ▶ / Q D). Touche le plateau ou Espace pour lancer la balle, P pour la pause.</p>';

  var $=function(id){return document.getElementById(id)};
  var cv=$('brCv'),cx=cv.getContext('2d');
  var W=480,H=640;
  var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

  /* netteté sur écrans haute densité */
  function fit(){var r=Math.min(window.devicePixelRatio||1,2);if(cv.width!==W*r){cv.width=W*r;cv.height=H*r}cx.setTransform(r,0,0,r,0,0)}
  fit();window.addEventListener('resize',function(){fit();draw()});

  /* ---------- son ---------- */
  var AC=null,SND=LS.get('arki_brk_snd',true);
  function sfx(f,d,type,v){if(!SND)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'square';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d)}catch(e){}}
  function sndUI(){$('brSnd').textContent='Son : '+(SND?'oui':'non');$('brSnd').setAttribute('aria-pressed',String(SND))}
  $('brSnd').onclick=function(){SND=!SND;LS.set('arki_brk_snd',SND);sndUI()};sndUI();

  /* ---------- niveaux ---------- */
  /* chaque chiffre = résistance de la brique (0 = vide, 9 = incassable) */
  var LEVELS=[
    ['00000000','11111111','11111111','22222222','11111111','11111111'],
    ['10000001','21000012','32100123','23211232','12322321','01233210','00122100'],
    ['11111111','12222221','12333321','12399321','12333321','12222221','11111111'],
    ['30303030','03030303','30303030','03030303','90000009','22222222','11111111'],
    ['00111100','01222210','12333321','23399332','12333321','01222210','00111100','00011000'],
    ['92222229','21111112','21333312','21399312','21333312','21111112','92222229'],
    ['11811811','22222222','18111181','33333333','11811811','22222222'],
    ['00088000','00811800','08122180','81233218','08122180','00811800','00088000'],
    ['39393939','11111111','28282828','11111111','33333333','82222228'],
    ['99000099','91818119','91232319','93333339','91818119','99000099']
  ];
  /* 8 = brique explosive : elle détruit ses voisines */
  var COLS=8,BW=52,BH=20,GAP=4,TOP=70,LEFT=(W-(COLS*BW+(COLS-1)*GAP))/2;
  var HUES=[0,190,280,330,40,140];
  function brickColor(b){
    if(b.hp>=9)return '#7d8aa6';
    var h=(HUES[(S.level-1)%HUES.length]+b.row*14)%360,l=b.hp>=3?42:b.hp===2?52:62;
    return 'hsl('+h+',95%,'+l+'%)';
  }

  /* ---------- état ---------- */
  var S,raf=0,last=0,best=LS.get('arki_brk_best',0),keys={},pointerX=null;
  function reset(){
    S={score:0,level:1,lives:3,run:false,over:false,paused:false,stuck:true,
       pad:{x:W/2,w:84,h:12,y:H-46,wide:0},balls:[],bricks:[],drops:[],parts:[],slow:0,shake:0,msg:null,msgT:0,combo:0,laser:0,shots:[],pops:[],t:0};
    loadLevel();
  }
  function loadLevel(){
    var L=LEVELS[(S.level-1)%LEVELS.length],boost=Math.floor((S.level-1)/LEVELS.length);
    S.bricks=[];
    L.forEach(function(row,r){for(var c=0;c<COLS;c++){var v=+row[c];if(!v)continue;var ex=v===8;if(ex)v=1;else if(v<9)v=Math.min(3,v+boost);
      S.bricks.push({x:LEFT+c*(BW+GAP),y:TOP+r*(BH+GAP),w:BW,h:BH,hp:v,max:v,row:r,col:c,hit:0,ex:ex})}});
    /* fond étoilé propre à chaque niveau */
    S.stars=[];for(var k=0;k<60;k++)S.stars.push([Math.random()*W,Math.random()*H,Math.random()*1.6+.3,Math.random()*6.28]);
    S.drops=[];S.pad.wide=0;S.slow=0;S.combo=0;S.laser=0;S.shots=[];
    newBall();S.msg='NIVEAU '+S.level;S.msgT=90;hud();
  }
  function speed(){return Math.min(7.6,4.6+(S.level-1)*.4)*(S.slow>0?.65:1)}
  function newBall(){S.stuck=true;S.balls=[{x:S.pad.x,y:S.pad.y-9,r:7,vx:0,vy:0,tr:[]}]}
  function launch(){
    if(!S.stuck)return;S.stuck=false;
    var b=S.balls[0],a=(-90+(Math.random()*40-20))*Math.PI/180,v=speed();b.vx=Math.cos(a)*v;b.vy=Math.sin(a)*v;
    sfx(520,.08,'square',.04);
  }
  function hud(){$('brS').textContent=S.score;$('brL').textContent=S.level;$('brV').textContent=S.lives;$('brB').textContent=Math.max(best,S.score)}

  /* ---------- logique ---------- */
  function padW(){return S.pad.wide>0?130:84}
  function burst(x,y,n,col){for(var i=0;i<n;i++){var a=Math.random()*6.283,v=1+Math.random()*3.5;S.parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:30+Math.random()*20,c:col})}}
  var DROPS={W:{c:'#00e5ff',t:'↔'},M:{c:'#ff4fd8',t:'×3'},S:{c:'#ffd93d',t:'🐢'},L:{c:'#1fd65f',t:'♥'},F:{c:'#ff5d5d',t:'⚡'}};
  function maybeDrop(b){
    if(Math.random()>.16)return;
    var k=['W','W','M','M','S','L','F','F'][Math.random()*8|0];if(k==='L'&&Math.random()<.5)k='W';
    S.drops.push({x:b.x+b.w/2,y:b.y+b.h/2,k:k,vy:2.2});
  }
  function catchDrop(k){
    sfx(880,.12,'triangle',.06);S.score+=50;
    if(k==='W'){S.pad.wide=900;S.msg='RAQUETTE LARGE'}
    else if(k==='S'){S.slow=600;S.balls.forEach(function(b){var v=Math.hypot(b.vx,b.vy)||1,n=speed();b.vx*=n/v;b.vy*=n/v});S.msg='BALLE LENTE'}
    else if(k==='L'){S.lives=Math.min(6,S.lives+1);S.msg='VIE EN PLUS'}
    else if(k==='F'){S.laser=540;S.msg='LASERS !'}
    else if(k==='M'){var src=S.balls.filter(function(b){return !S.stuck})[0]||S.balls[0];if(S.stuck)launch();
      var add=[];for(var i=0;i<2&&S.balls.length+add.length<9;i++){var a=Math.atan2(src.vy,src.vx)+(i?.5:-.5),v=Math.hypot(src.vx,src.vy)||speed();add.push({x:src.x,y:src.y,r:7,vx:Math.cos(a)*v,vy:Math.sin(a)*v,tr:[]})}
      S.balls=S.balls.concat(add);S.msg='MULTI-BALLE'}
    S.msgT=60;hud();
  }
  function hitBrick(br,ball){
    br.hit=8;
    if(br.hp>=9){sfx(200,.05,'square',.03);return}
    br.hp--;S.combo++;
    if(br.hp<=0){
      var pts=10*br.max*Math.min(S.combo,8);S.score+=pts;S.pops.push({x:br.x+br.w/2,y:br.y,s:'+'+pts,l:40});
      burst(br.x+br.w/2,br.y+br.h/2,18,brickColor({hp:1,row:br.row}));maybeDrop(br);
      if(br.ex&&!br.boomed){br.boomed=1;S.shake=Math.max(S.shake,8);sfx(90,.3,'sawtooth',.08);burst(br.x+br.w/2,br.y+br.h/2,30,'#ffb347');
        setTimeout(function(){S.bricks.slice().forEach(function(o){if(o!==br&&o.hp<9&&Math.abs(o.col-br.col)<=1&&Math.abs(o.row-br.row)<=1&&o.hp>0){o.hp=1;hitBrick(o,null);if(o.hp<=0){var ix=S.bricks.indexOf(o);if(ix>=0)S.bricks.splice(ix,1)}}})},60)}
      sfx(300+Math.min(S.combo,12)*60,.07,'square',.05);
    }else{S.score+=5;sfx(240,.05,'square',.04)}
    hud();
  }
  function step(){
    var p=S.pad,pw=padW();
    /* raquette */
    var tgt=p.x;
    if(pointerX!=null)tgt=pointerX;
    if(keys.l)tgt=p.x-9;if(keys.r)tgt=p.x+9;
    p.x+=Math.max(-24,Math.min(24,tgt-p.x));p.x=Math.max(pw/2,Math.min(W-pw/2,p.x));
    if(p.wide>0)p.wide--;if(S.slow>0)S.slow--;S.t++;
    if(S.laser>0){S.laser--;if(S.laser%16===0&&!S.stuck){S.shots.push({x:p.x-pw/2+8,y:p.y-4},{x:p.x+pw/2-8,y:p.y-4});sfx(900,.05,'square',.025)}}
    for(var si=S.shots.length-1;si>=0;si--){var sh=S.shots[si];sh.y-=10;var hb=null;
      for(var bj=0;bj<S.bricks.length;bj++){var rb=S.bricks[bj];if(sh.x>rb.x&&sh.x<rb.x+rb.w&&sh.y>rb.y&&sh.y<rb.y+rb.h){hb=rb;break}}
      if(hb){hitBrick(hb,null);if(hb.hp<=0){var ib=S.bricks.indexOf(hb);if(ib>=0)S.bricks.splice(ib,1)}S.shots.splice(si,1)}else if(sh.y<0)S.shots.splice(si,1)}
    for(var pi2=S.pops.length-1;pi2>=0;pi2--){S.pops[pi2].y-=.6;if(--S.pops[pi2].l<=0)S.pops.splice(pi2,1)}
    if(S.stuck){S.balls[0].x=p.x;S.balls[0].y=p.y-9}
    /* balles, en sous-pas pour ne jamais traverser une brique */
    for(var bi=S.balls.length-1;bi>=0;bi--){
      var b=S.balls[bi];if(S.stuck)break;
      (b.tr=b.tr||[]).push([b.x,b.y]);if(b.tr.length>8)b.tr.shift();
      var v=Math.hypot(b.vx,b.vy),n=Math.ceil(v/3);
      for(var k=0;k<n;k++){
        b.x+=b.vx/n;b.y+=b.vy/n;
        if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx);sfx(420,.03,'sine',.03)}
        if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx);sfx(420,.03,'sine',.03)}
        if(b.y<b.r){b.y=b.r;b.vy=Math.abs(b.vy);sfx(420,.03,'sine',.03)}
        /* raquette */
        if(b.vy>0&&b.y+b.r>=p.y&&b.y+b.r<=p.y+p.h+8&&b.x>p.x-pw/2-b.r&&b.x<p.x+pw/2+b.r){
          var off=Math.max(-1,Math.min(1,(b.x-p.x)/(pw/2))),ang=(-90+off*62)*Math.PI/180,sp=Math.max(speed(),v);
          b.vx=Math.cos(ang)*sp;b.vy=Math.sin(ang)*sp;b.y=p.y-b.r;S.combo=0;sfx(330,.06,'square',.05);break;
        }
        /* briques */
        var hit=null;
        for(var i=0;i<S.bricks.length;i++){var r=S.bricks[i];
          var cxp=Math.max(r.x,Math.min(b.x,r.x+r.w)),cyp=Math.max(r.y,Math.min(b.y,r.y+r.h)),dx=b.x-cxp,dy=b.y-cyp;
          if(dx*dx+dy*dy<b.r*b.r){hit=r;
            var ox=Math.min(b.x+b.r-r.x,r.x+r.w-(b.x-b.r)),oy=Math.min(b.y+b.r-r.y,r.y+r.h-(b.y-b.r));
            if(ox<oy){b.vx=b.x<r.x+r.w/2?-Math.abs(b.vx):Math.abs(b.vx)}else{b.vy=b.y<r.y+r.h/2?-Math.abs(b.vy):Math.abs(b.vy)}
            break}}
        if(hit){hitBrick(hit,b);if(hit.hp<=0)S.bricks.splice(S.bricks.indexOf(hit),1);break}
      }
      /* éviter les trajectoires presque horizontales */
      if(Math.abs(b.vy)<1.2){b.vy=b.vy<0?-1.2:1.2}
      if(b.y>H+20)S.balls.splice(bi,1);
    }
    if(!S.balls.length){
      S.lives--;S.shake=14;sfx(140,.4,'sawtooth',.08);hud();
      if(S.lives<=0){end();return}
      S.pad.wide=0;S.slow=0;newBall();S.msg='ATTENTION !';S.msgT=60;
    }
    /* bonus qui tombent */
    for(var d=S.drops.length-1;d>=0;d--){var o=S.drops[d];o.y+=o.vy;
      if(o.y>p.y-8&&o.y<p.y+p.h+8&&Math.abs(o.x-p.x)<pw/2+12){catchDrop(o.k);S.drops.splice(d,1)}
      else if(o.y>H+20)S.drops.splice(d,1)}
    for(var q=S.parts.length-1;q>=0;q--){var t=S.parts[q];t.x+=t.vx;t.y+=t.vy;t.vy+=.12;if(--t.l<=0)S.parts.splice(q,1)}
    S.bricks.forEach(function(r){if(r.hit>0)r.hit--});
    if(S.shake>0)S.shake--;if(S.msgT>0)S.msgT--;
    /* niveau terminé (les incassables ne comptent pas) */
    if(!S.bricks.some(function(r){return r.hp<9})){
      S.score+=500*S.level;S.level++;sfx(660,.15,'triangle',.06);setTimeout(function(){sfx(990,.2,'triangle',.06)},140);loadLevel();
    }
  }
  function end(){
    S.run=false;S.over=true;
    var rec=S.score>best;if(rec){best=S.score;LS.set('arki_brk_best',best)}
    hud();draw();
    try{helper.event('brkend',{score:S.score,level:S.level,record:rec,best:best})}catch(e){}
  }

  /* ---------- rendu ---------- */
  function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
  function draw(){
    cx.save();
    if(S.shake)cx.translate((Math.random()-.5)*S.shake,(Math.random()-.5)*S.shake);
    var hue=HUES[(S.level-1)%HUES.length];
    var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'hsl('+((hue+220)%360)+',60%,13%)');g.addColorStop(1,'#04070f');cx.fillStyle=g;cx.fillRect(-20,-20,W+40,H+40);
    var neb=cx.createRadialGradient(W*.7,H*.25,10,W*.7,H*.25,260);neb.addColorStop(0,'hsla('+hue+',90%,55%,.22)');neb.addColorStop(1,'hsla('+hue+',90%,55%,0)');cx.fillStyle=neb;cx.fillRect(0,0,W,H);
    var neb2=cx.createRadialGradient(W*.2,H*.7,10,W*.2,H*.7,220);neb2.addColorStop(0,'hsla('+((hue+120)%360)+',90%,55%,.14)');neb2.addColorStop(1,'hsla('+((hue+120)%360)+',90%,55%,0)');cx.fillStyle=neb2;cx.fillRect(0,0,W,H);
    (S.stars||[]).forEach(function(st){cx.globalAlpha=.4+.4*Math.sin(S.t/40+st[3]);cx.fillStyle='#fff';cx.fillRect(st[0],st[1],st[2],st[2])});cx.globalAlpha=1;
    cx.strokeStyle='rgba(255,255,255,.035)';cx.lineWidth=1;
    for(var y=0;y<=H;y+=32){cx.beginPath();cx.moveTo(0,y);cx.lineTo(W,y);cx.stroke()}
    S.bricks.forEach(function(r){
      var c=brickColor(r);cx.fillStyle=r.hit?'#fff':c;cx.shadowColor=c;cx.shadowBlur=r.hp>=9?0:10;
      rr(r.x,r.y,r.w,r.h,5);cx.fill();cx.shadowBlur=0;
      cx.fillStyle='rgba(255,255,255,.28)';rr(r.x+3,r.y+3,r.w-6,5,2.5);cx.fill();
      if(r.ex){cx.fillStyle=r.hit?'#fff':'#ff7a1a';rr(r.x,r.y,r.w,r.h,5);cx.fill();cx.fillStyle='#2a0a00';cx.font='700 13px sans-serif';cx.textAlign='center';cx.fillText('💥',r.x+r.w/2,r.y+r.h-5);return}
      if(r.hp>=9){cx.strokeStyle='rgba(255,255,255,.35)';cx.lineWidth=1.5;rr(r.x+1,r.y+1,r.w-2,r.h-2,4);cx.stroke()}
      else if(r.max>1){cx.fillStyle='rgba(0,0,0,.35)';cx.font='700 11px "Inter Tight",sans-serif';cx.textAlign='center';cx.fillText(String(r.hp),r.x+r.w/2,r.y+r.h-5)}
    });
    S.drops.forEach(function(o){var d=DROPS[o.k];cx.fillStyle=d.c;cx.shadowColor=d.c;cx.shadowBlur=14;rr(o.x-16,o.y-10,32,20,10);cx.fill();cx.shadowBlur=0;
      cx.fillStyle='#04121a';cx.font='700 12px "Inter Tight",sans-serif';cx.textAlign='center';cx.fillText(d.t,o.x,o.y+4)});
    S.parts.forEach(function(t){cx.globalAlpha=Math.max(0,t.l/50);cx.fillStyle=t.c;cx.fillRect(t.x-2,t.y-2,4,4)});cx.globalAlpha=1;
    var p=S.pad,pw=padW(),pg=cx.createLinearGradient(0,p.y,0,p.y+p.h);pg.addColorStop(0,'#bffaff');pg.addColorStop(1,'#00b8d4');
    cx.fillStyle=pg;cx.shadowColor='#00e5ff';cx.shadowBlur=18;rr(p.x-pw/2,p.y,pw,p.h,6);cx.fill();cx.shadowBlur=0;
    S.shots.forEach(function(sh){cx.fillStyle='#ff5d5d';cx.shadowColor='#ff5d5d';cx.shadowBlur=10;cx.fillRect(sh.x-1.5,sh.y-8,3,12);cx.shadowBlur=0});
    if(S.laser>0){cx.fillStyle='#ff5d5d';rr(p.x-pw/2+4,p.y-6,8,6,2);cx.fill();rr(p.x+pw/2-12,p.y-6,8,6,2);cx.fill()}
    S.balls.forEach(function(b){(b.tr||[]).forEach(function(q,i,a){cx.globalAlpha=i/a.length*.35;cx.fillStyle=S.slow>0?'#ffd93d':'#00e5ff';cx.beginPath();cx.arc(q[0],q[1],b.r*(.4+i/a.length*.6),0,6.283);cx.fill()});cx.globalAlpha=1});
    S.pops.forEach(function(q){cx.globalAlpha=Math.min(1,q.l/20);cx.fillStyle='#fff';cx.font='700 12px "Inter Tight",sans-serif';cx.textAlign='center';cx.fillText(q.s,q.x,q.y);cx.globalAlpha=1});
    S.balls.forEach(function(b){cx.fillStyle='#fff';cx.shadowColor=S.slow>0?'#ffd93d':'#00e5ff';cx.shadowBlur=16;cx.beginPath();cx.arc(b.x,b.y,b.r,0,6.283);cx.fill();cx.shadowBlur=0});
    for(var i=0;i<S.lives-1&&i<5;i++){cx.fillStyle='rgba(0,229,255,.7)';rr(12+i*26,H-16,20,6,3);cx.fill()}
    cx.textAlign='center';
    if(S.msgT>0&&S.msg&&S.run){cx.globalAlpha=Math.min(1,S.msgT/20);cx.fillStyle='#fff';cx.font='800 26px Orbitron,"Inter Tight",sans-serif';cx.fillText(S.msg,W/2,H/2+40);cx.globalAlpha=1}
    var m=S.over?['PARTIE TERMINÉE','Score '+S.score+' · touche pour rejouer']:!S.run?['CASSE-BRIQUES','Touche le plateau pour jouer']:S.paused?['PAUSE','Touche pour reprendre']:(S.stuck&&S.msgT<=0)?[null,'Touche pour lancer la balle']:null;
    if(m){
      if(m[0]){cx.fillStyle='rgba(4,8,20,.82)';cx.fillRect(0,H/2-70,W,120);cx.fillStyle='#fff';cx.font='800 30px Orbitron,"Inter Tight",sans-serif';cx.fillText(m[0],W/2,H/2-20,W-30)}
      cx.fillStyle='#9fefff';cx.font='600 17px "Inter Tight",sans-serif';cx.fillText(m[1],W/2,m[0]?H/2+18:H/2+80,W-30);
    }
    cx.restore();
  }
  function loop(t){
    raf=0;if(!S.run||S.paused)return;
    if(!last)last=t;var acc=Math.min(100,t-last);last=t;
    /* simulation à 60 pas par seconde, quelle que soit la fréquence de l'écran */
    S.acc=(S.acc||0)+acc;while(S.acc>=16.67&&S.run){step();S.acc-=16.67}
    draw();if(S.run&&!S.paused)raf=requestAnimationFrame(loop);
  }
  function go(){if(!raf){last=0;raf=requestAnimationFrame(loop)}}
  function start(){reset();S.run=true;S.msgT=90;go();try{helper.playing&&helper.playing()}catch(e){}}
  function pause(v){if(!S.run)return;S.paused=v==null?!S.paused:v;$('brPause').textContent=S.paused?'Reprendre':'Pause';if(!S.paused)go();else draw()}

  /* ---------- contrôles ---------- */
  function toX(e){var r=cv.getBoundingClientRect();return (e.clientX-r.left)/r.width*W}
  function tap(){
    if(!S.run){start();return}
    if(S.paused){pause(false);return}
    launch();
  }
  cv.addEventListener('pointerdown',function(e){e.preventDefault();pointerX=toX(e);tap()});
  cv.addEventListener('pointermove',function(e){pointerX=toX(e)});
  cv.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')pointerX=null});
  document.addEventListener('keydown',function(e){
    if(document.body.dataset.g!=='brk'||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;
    var k=e.key;
    if(k==='ArrowLeft'||k==='q'||k==='Q'||k==='a'||k==='A'){keys.l=1;pointerX=null;e.preventDefault()}
    else if(k==='ArrowRight'||k==='d'||k==='D'){keys.r=1;pointerX=null;e.preventDefault()}
    else if(k===' '||k==='ArrowUp'){e.preventDefault();tap()}
    else if(k==='p'||k==='P'||k==='Escape')pause();
  });
  document.addEventListener('keyup',function(e){var k=e.key;if(k==='ArrowLeft'||/^[qQaA]$/.test(k))keys.l=0;if(k==='ArrowRight'||/^[dD]$/.test(k))keys.r=0});
  $('brNew').onclick=start;
  $('brPause').onclick=function(){pause()};
  /* pause automatique si on quitte l'onglet ou l'application */
  document.querySelectorAll('#tabs button').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.t!=='brk')pause(true)})});
  document.addEventListener('visibilitychange',function(){if(document.hidden)pause(true)});

  reset();hud();draw();
  window.arkiBrk={start:start,pause:pause,_S:function(){return S},_load:function(n){S.level=n;loadLevel()}};
})();
