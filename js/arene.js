/* Arkade : Arène du Duel, jeu de combat de plateforme.
   Chargé AVANT le script du Duel, qui l'utilise via window.ArkiArena(env).
   Coordonnées du monde : x = centre du personnage, y = ses pieds (y grandit vers le bas). */
(function(){
'use strict';

/* ---------- Personnages ---------- */
/* spd vitesse, jmp saut, wt poids (résiste aux éjections), fall vitesse de chute, aj sauts en l'air, pow puissance */
var CH=[
  {n:'Nova',c:'#3be8ff',d:'#1b6fd1',acc:'visor',info:'Équilibré · tir laser, ruée, réacteur, contre',
   spd:1,jmp:1,wt:1,fall:1,aj:1,pow:1,
   nB:{k:'proj',vx:10,vy:0,g:0,r:7,life:55,dmg:5,kb:2.5,kg:.04,ang:10,cd:26,col:'#8ff3ff'},
   sB:{k:'dash',spd:11,dmg:9,kb:4.5,kg:.12,ang:35},uB:{k:'rise',p:15,dmg:6,kb:5,kg:.08,ang:80},dB:{k:'counter'}},
  {n:'Brute',c:'#ff8a3d',d:'#b34a00',acc:'horns',info:'Lourd et puissant · onde au sol, charge, uppercut, piqué',
   spd:.84,jmp:.92,wt:1.35,fall:1.2,aj:1,pow:1.25,
   nB:{k:'proj',vx:6.5,vy:0,g:0,r:11,life:40,dmg:10,kb:5,kg:.1,ang:40,cd:50,col:'#ffb36b',ground:1},
   sB:{k:'dash',spd:8.5,dmg:13,kb:6,kg:.15,ang:30,armor:1},uB:{k:'rise',p:12.5,dmg:11,kb:6,kg:.12,ang:85},dB:{k:'pound',dmg:14,kb:6,kg:.14}},
  {n:'Flash',c:'#ffd93d',d:'#b38a00',acc:'band',info:'Très rapide et léger · étoiles, éclair, bond, toupie',
   spd:1.3,jmp:1.1,wt:.8,fall:1.25,aj:1,pow:.88,
   nB:{k:'proj',vx:13,vy:0,g:0,r:5,life:34,dmg:3,kb:1.5,kg:.03,ang:0,cd:12,col:'#fff3a0',n:3},
   sB:{k:'dash',spd:16,dmg:7,kb:4,kg:.1,ang:25},uB:{k:'rise',p:16,dmg:5,kb:4,kg:.07,ang:75},dB:{k:'spin',dmg:2,kb:5,kg:.11}},
  {n:'Mochi',c:'#ff7eb3',d:'#b83c76',acc:'ears',info:'Flotte et vole (4 sauts) · bulle, roulade, envol, pierre',
   spd:.95,jmp:.95,wt:.85,fall:.7,aj:4,pow:1,
   nB:{k:'proj',vx:4.2,vy:-.4,g:0,r:15,life:90,dmg:8,kb:4.5,kg:.1,ang:45,cd:44,col:'#ffc4dd'},
   sB:{k:'dash',spd:9.5,dmg:8,kb:4.5,kg:.11,ang:40},uB:{k:'rise',p:12,dmg:6,kb:4.5,kg:.08,ang:80},dB:{k:'pound',dmg:16,kb:6.5,kg:.15}},
  {n:'Spectre',c:'#b48cff',d:'#6a3fd1',acc:'hood',info:'Insaisissable (2 sauts) · orbe flottant, traversée, téléportation, contre',
   spd:1.05,jmp:1,wt:.9,fall:.85,aj:2,pow:.95,
   nB:{k:'proj',vx:6,vy:0,g:0,r:10,life:80,dmg:7,kb:3.5,kg:.09,ang:30,cd:36,col:'#d9c4ff',wave:1},
   sB:{k:'dash',spd:13,dmg:6,kb:4,kg:.09,ang:30,ghost:1},uB:{k:'tele',p:150,dmg:0},dB:{k:'counter'}},
  {n:'Rocco',c:'#7dff7a',d:'#2f9e3a',acc:'cap',info:'Artificier · bombe, boulet, fusée, piqué',
   spd:.95,jmp:1,wt:1.1,fall:1.05,aj:1,pow:1.1,
   nB:{k:'proj',vx:6,vy:-7,g:.38,r:9,life:70,dmg:12,kb:6,kg:.13,ang:50,cd:48,col:'#3b3b3b',bomb:1},
   sB:{k:'dash',spd:10,dmg:11,kb:5.5,kg:.13,ang:35},uB:{k:'rise',p:15.5,dmg:8,kb:5,kg:.09,ang:85},dB:{k:'pound',dmg:13,kb:6,kg:.14}}
];

/* noms, couleurs et accessoires partagés avec la Party (js/party.js) */
window.ArkiChars=CH;

/* ---------- Coups normaux ----------
   h : [début, fin, x0, x1, y0, y1, dégâts, éjection de base, croissance, angle, options]
   x vers l'avant (inversé si on regarde à gauche), y par rapport aux pieds (négatif = en haut).
   options : 1 = éjecte loin du centre de l'attaquant */
var MV={
  jab:  {d:16,h:[[3,6,10,58,-52,-24,3,2.2,.03,30]]},
  ftilt:{d:24,h:[[6,10,12,72,-50,-22,8,4.2,.1,35]]},
  utilt:{d:22,h:[[5,10,-34,34,-104,-52,7,4.5,.1,88]]},
  dtilt:{d:18,h:[[4,8,10,66,-18,0,6,3.8,.08,22]]},
  fsmash:{d:38,h:[[12,16,14,84,-56,-18,15,5.5,.19,38]],smash:1},
  usmash:{d:38,h:[[10,15,-38,38,-118,-50,14,5.5,.18,88]],smash:1},
  dsmash:{d:34,h:[[9,13,-76,76,-22,0,12,5,.17,25,1]],smash:1},
  nair: {d:26,air:1,h:[[4,14,-40,40,-66,0,8,3.6,.1,45,1]]},
  fair: {d:26,air:1,h:[[6,11,8,66,-60,-16,10,4.5,.13,40]]},
  bair: {d:24,air:1,h:[[5,9,-70,-8,-54,-18,12,5.2,.15,140]]},
  uair: {d:22,air:1,h:[[4,9,-32,32,-108,-52,8,4.4,.12,85]]},
  dair: {d:30,air:1,h:[[9,14,-24,24,-12,26,12,4,.13,-80]]},
  ledgeatk:{d:24,h:[[6,12,0,70,-50,0,7,4.5,.08,30]]},
  getup:{d:18,h:[]}
};

/* ---------- Arènes ---------- */
/* s : plateforme pleine (avec rebords), sinon plateforme traversable. m : mouvement horizontal */
var STG=[
  {n:'Île nocturne',sky:['#10042a','#5a2a86','#ff8a5c'],mt:'#2b0f4d',top:'#53d66e',earth:'#6b3f2a',dark:'#4f2d1d',
   pl:[{x:300,y:420,w:500,h:34,s:1},{x:370,y:318,w:130},{x:600,y:318,w:130},{x:485,y:222,w:130}],spawn:[400,700]},
  {n:'Volcan',sky:['#1a0505','#7a1a0a','#ff6a00'],mt:'#3a0d08',top:'#ff8a2a',earth:'#4a2a2a',dark:'#2a1414',lava:1,
   pl:[{x:250,y:425,w:270,h:34,s:1},{x:580,y:425,w:270,h:34,s:1},{x:470,y:320,w:160,m:0}],spawn:[380,720]},
  {n:"Ciel d'or",sky:['#2a6bd1','#7fc1ff','#fff1c9'],mt:'#9ad0ff',top:'#ffffff',earth:'#d9c7a0',dark:'#b3a07a',day:1,
   pl:[{x:330,y:410,w:440,h:30,s:1},{x:230,y:300,w:120},{x:750,y:300,w:120},{x:490,y:215,w:120,m:110}],spawn:[420,680]}
];
var BL={l:-170,r:1270,t:-170,b:780};

var HW=17,HH=60;           /* demi-largeur et hauteur des personnages */
var GRAV=.62,AIRF=.97;

window.ArkiArena=function(E){
  var W=E.W,H=E.H,F=[],P=[],FX=[],stage=STG[0],PL=stage.pl,cam={x:550,y:300,z:.9},t=0,pid=0,slow=0;

  /* ---------- outils ---------- */
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill()}
  function ov(a,b){return a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0}
  function hurt(f){return{x0:f.x-HW,x1:f.x+HW,y0:f.y-HH,y1:f.y}}
  function box(f,h){var x0=h[2],x1=h[3];return f.f>0?{x0:f.x+x0,x1:f.x+x1,y0:f.y+h[4],y1:f.y+h[5]}:{x0:f.x-x1,x1:f.x-x0,y0:f.y+h[4],y1:f.y+h[5]}}
  function spark(x,y,n,c,sp,big){for(var i=0;i<n;i++){var a=Math.random()*6.283,v=(sp||4)*(.3+Math.random());FX.push({t:'p',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:20+Math.random()*18,m:38,c:c,r:big?3+Math.random()*4:2+Math.random()*2.5})}}
  function ring(x,y,c,r){FX.push({t:'r',x:x,y:y,c:c,l:16,m:16,r:r||30})}
  function txt(x,y,s,c){FX.push({t:'x',x:x,y:y,s:s,c:c||'#fff',l:40,m:40})}

  var SIDE=0;
  function fnew(i,ch){
    var sx=stage.spawn[SIDE?1-i:i]||550;
    return{i:i,ch:ch,x:sx,y:PL[0].y-40,vx:0,vy:0,f:sx>550?-1:1,on:null,j:0,d:0,st:E.stocks||3,inv:90,dead:0,resp:0,
      act:null,af:0,aid:0,hitv:{},cd:0,hs:0,tumble:0,sh:60,shOn:0,shBreak:0,ledge:null,ledgeT:0,ledgeCd:0,ledgeInv:1,
      hp:0,chg:0,charging:null,dropT:0,ff:0,p:{},dirT:{l:99,r:99,u:99,d:99},projCd:0,kos:0,falls:0,dealt:0,ai:{},last:-1,launch:0,flash:0,blink:0,face:0,hold:0,armor:0}
  }
  function init(ch0,ch1,st,stocks,side){
    SIDE=side?1:0;
    stage=STG[st||0];PL=stage.pl.map(function(p){return Object.assign({x0:p.x,dx:0},p)});E.stocks=stocks||3;
    F=[fnew(0,ch0),fnew(1,ch1)];P=[];FX=[];t=0;slow=0;cam={x:550,y:300,z:.9};
    return F;
  }

  /* ---------- entrées ---------- */
  function kin(p){
    var K=E.keys,I=E.inp()[p]||{};
    var k=p?{l:K.ArrowLeft,r:K.ArrowRight,u:K.ArrowUp,d:K.ArrowDown,j:K.ArrowUp,a:K.k||K.Enter,s:K.l||K.Shift,x:K.o,h:K.j||K.i}
           :{l:K.a||K.q,r:K.d,u:K.w||K.z,d:K.s,j:K.w||K.z,a:K.f||K[' '],s:K.g||K.e,x:K.r,h:K.h||K.c};
    return{l:k.l||I.l,r:k.r||I.r,u:k.u||I.u,d:k.d||I.d,j:k.j||I.j,a:k.a||I.a,s:k.s||I.s,x:k.x||I.x,h:k.h||I.h};
  }

  /* ---------- actions ---------- */
  function start(f,id){f.act=id;f.af=0;f.aid++;f.hitv={};f.armor=0}
  function special(f,c,C){
    var dir=c.l?-1:c.r?1:0;
    if(c.u){var u=C.uB;if(f.hp)return;
      if(u.k==='tele'){start(f,'uB');f.inv=Math.max(f.inv,22);f.tele={dx:(dir||0)*u.p*.7,dy:-u.p*(dir?.7:1)};return}
      start(f,'uB');f.vy=-u.p*(dir?.88:1);f.vx=dir*u.p*.42;f.on=null;f.ff=0;E.sfx(520,.2,'square',.06,1200);return}
    if(dir){if(dir)f.f=dir;var s=C.sB;start(f,'sB');if(s.armor)f.armor=1;if(s.ghost)f.inv=Math.max(f.inv,18);E.sfx(300,.18,'sawtooth',.07,900);return}
    if(c.d){var d=C.dB;start(f,'dB');
      if(d.k==='pound'&&!f.on){f.vy=Math.max(f.vy,3);f.vx*=.3}
      E.sfx(d.k==='counter'?660:200,.15,'triangle',.06,d.k==='counter'?990:80);return}
    var n=C.nB;if(f.projCd>0)return;start(f,'nB');f.projCd=n.cd;
  }
  function fire(f,C){
    var n=C.nB,cnt=n.n||1;
    for(var i=0;i<cnt;i++)P.push({id:++pid,o:f.i,x:f.x+f.f*30,y:n.ground?f.y-12:f.y-38-(cnt>1?(i-1)*12:0),vx:f.f*n.vx,vy:n.vy+(cnt>1?(i-1)*.7:0),g:n.g,r:n.r,life:n.life,dmg:n.dmg*C.pow,kb:n.kb,kg:n.kg,ang:n.ang,col:n.col,ground:n.ground,wave:n.wave,bomb:n.bomb,t0:t,ch:f.ch});
    E.sfx(n.bomb?180:n.ground?120:760,.12,n.ground?'sawtooth':'square',.05,n.bomb?120:300);
  }
  /* zones de frappe des spéciales (calculées comme les coups normaux) */
  function sbox(f){
    var C=CH[f.ch],a=f.act,af=f.af;
    if(a==='sB'){var s=C.sB;return af>=4&&af<=16?[[4,16,-10,40,-56,-6,s.dmg,s.kb,s.kg,s.ang]]:[]}
    if(a==='uB'){var u=C.uB;if(u.k==='tele')return[];return af>=2&&af<=14?[[2,14,-34,34,-80,10,u.dmg,u.kb,u.kg,u.ang,1]]:[]}
    if(a==='dB'){var d=C.dB;
      if(d.k==='pound')return f.on?(af>=1&&af<=6?[[1,6,-80,80,-22,4,d.dmg*.7,d.kb,d.kg*.8,30,1]]:[]):[[0,99,-26,26,-20,22,d.dmg,d.kb*.8,d.kg,-75]];
      if(d.k==='spin')return af>=4&&af<=28&&af%5===4?[[af,af,-46,46,-64,0,d.dmg+(af>=24?4:0),af>=24?d.kb:1.2,af>=24?d.kg:0,af>=24?50:70,1]]:[];
      if(d.k==='counter'&&f.ctr)return f.ctr>0?[[0,99,-10,80,-62,-6,f.ctrDmg,6,.16,35]]:[];
    }
    return[];
  }
  function dur(f){
    if(MV[f.act])return MV[f.act].d;
    var C=CH[f.ch];
    if(f.act==='nB')return 22;if(f.act==='sB')return 30;
    if(f.act==='uB')return CH[f.ch].uB.k==='tele'?24:30;
    if(f.act==='dB'){var k=C.dB.k;return k==='counter'?(f.ctr?22:34):k==='spin'?34:k==='pound'?(f.on?24:999):30}
    if(f.act==='roll')return 24;if(f.act==='dodge')return 30;if(f.act==='land')return 6;
    return 20;
  }
  function hits(f){
    if(!f.act)return[];
    var m=MV[f.act],list=m?m.h:sbox(f),out=[];
    for(var i=0;i<list.length;i++){var h=list[i];if(f.af>=h[0]&&f.af<=h[1])out.push(h)}
    return out;
  }

  /* ---------- physique ---------- */
  function edges(f,c){
    var e={};['l','r','u','d','j','a','s','x','h'].forEach(function(k){e[k]=c[k]&&!f.p[k];if(c[k]&&!f.p[k]&&f.dirT[k]!=null)f.dirT[k]=0});
    ['l','r','u','d'].forEach(function(k){if(f.dirT[k]<99)f.dirT[k]++});
    f.p={};for(var k in c)f.p[k]=c[k];return e;
  }
  function land(f,p){
    var hard=f.vy;f.y=p.y;f.vy=0;f.on=p;f.j=0;f.hp=0;f.ff=0;f.ledgeInv=1;
    if(f.act&&(MV[f.act]&&MV[f.act].air)){f.act='land';f.af=0}
    if(f.act==='uB'||(f.act==='sB'&&f.af>20))f.act=null;
    if(f.act==='dB'&&CH[f.ch].dB.k==='pound'){f.af=0;E.S.shake=Math.max(E.S.shake,8);spark(f.x,f.y,16,'#fff',4);ring(f.x,f.y,CH[f.ch].c,60);E.sfx(90,.3,'sawtooth',.1,40)}
    if(hard>6&&!f.hs)spark(f.x,f.y,5,'rgba(255,255,255,.8)',2);
  }
  function collide(f,py){
    var hw=HW,landed=false;
    for(var i=0;i<PL.length;i++){var p=PL[i],x0=p.x,x1=p.x+p.w;
      if(p.s){
        var top=f.y-HH;
        if(f.vy>=0&&py<=p.y+1&&f.y>=p.y&&f.x+hw>x0&&f.x-hw<x1){
          if(f.hs>0&&f.vy>9){f.y=p.y;f.vy=-f.vy*.45;f.vx*=.8;spark(f.x,f.y,8,'#fff',3);E.S.shake=Math.max(E.S.shake,5);continue}
          land(f,p);landed=true;continue}
        if(f.y>p.y+2&&top<p.y+p.h&&f.x+hw>x0&&f.x-hw<x1){
          if(py-HH>=p.y+p.h-1&&f.vy<0){f.y=p.y+p.h+HH;f.vy=0;continue}
          if(f.x<x0+p.w/2){f.x=x0-hw}else{f.x=x1+hw}f.vx=0;
        }
      }else if(f.vy>=0&&f.dropT<=0&&py<=p.y+1&&f.y>=p.y&&f.x>x0-4&&f.x<x1+4){
        if(f.hs>0&&f.vy>9){f.y=p.y;f.vy=-f.vy*.45;continue}
        land(f,p);landed=true;
      }
    }
    if(!landed)f.on=null;
  }
  function ledges(){var L=[];PL.forEach(function(p){if(p.s){L.push({x:p.x,y:p.y,s:-1,p:p});L.push({x:p.x+p.w,y:p.y,s:1,p:p})}});return L}
  function tryLedge(f){
    if(f.on||f.ledge||f.ledgeCd>0||f.hs>0||f.vy<-1||f.dead)return;
    var L=ledges();
    for(var i=0;i<L.length;i++){var l=L[i];
      if(F.some(function(o){return o!==f&&o.ledge===l.p&&o.ledgeSide===l.s}))continue;
      var hx=l.x+l.s*HW;
      if(Math.abs(f.x-hx)<24&&f.y>l.y+10&&f.y<l.y+80){
        f.ledge=l.p;f.ledgeSide=l.s;f.x=hx;f.y=l.y+HH-6;f.vx=f.vy=0;f.f=-l.s;f.ledgeT=0;f.j=0;f.hp=0;f.act=null;f.ff=0;
        if(f.ledgeInv){f.inv=Math.max(f.inv,40);f.ledgeInv=0}
        E.sfx(500,.06,'square',.04);return}
    }
  }

  function step1(f,c,o){
    var C=CH[f.ch],e=edges(f,c);
    if(f.dead){return}
    if(f.resp>0){ /* réapparition sur le halo */
      f.resp--;f.vx=0;f.vy=0;f.inv=Math.max(f.inv,2);
      if(f.resp<=0||e.l||e.r||e.j||e.d||e.a||e.s){f.resp=0;f.inv=110;f.vy=1}
      return}
    if(f.inv>0)f.inv--;if(f.cd>0)f.cd--;if(f.projCd>0)f.projCd--;if(f.ledgeCd>0)f.ledgeCd--;if(f.dropT>0)f.dropT--;if(f.flash>0)f.flash--;
    if(f.ctr>0)f.ctr--;
    if(!f.shOn&&f.sh<60)f.sh=Math.min(60,f.sh+.14);
    var py=f.y;

    /* choc du bouclier cassé */
    if(f.shBreak>0){f.shBreak--;f.vx*=.8;f.vy=Math.min(f.vy+GRAV,10);f.x+=f.vx;f.y+=f.vy;collide(f,py);if(!f.shBreak)f.sh=30;return}

    /* étourdi par un coup */
    if(f.hs>0){
      f.hs--;f.vx*=.985;f.vy=Math.min(f.vy+GRAV*.78,14);
      f.x+=f.vx;f.y+=f.vy;collide(f,py);
      if(f.launch>9&&t%2===0)FX.push({t:'p',x:f.x,y:f.y-30,vx:0,vy:0,l:22,m:22,c:'rgba(255,255,255,.55)',r:6});
      if(f.on&&f.hs>0&&Math.abs(f.vy)<1)f.hs=Math.min(f.hs,6);
      if(!f.hs){f.tumble=f.launch>8&&!f.on;f.launch=0}
      return}

    /* accroché au rebord */
    if(f.ledge){
      f.ledgeT++;var lp=f.ledge,sd=f.ledgeSide,lx=sd>0?lp.x+lp.w:lp.x,away=sd>0?c.r:c.l,toward=sd>0?c.l:c.r;
      var climb=function(act){f.ledge=null;f.x=lx-sd*28;f.y=lp.y;f.f=-sd;f.on=null;f.vy=0;f.vx=0;f.ledgeCd=20;if(act)start(f,act)};
      if(e.j){climb(null);f.vy=-11.5*C.jmp;f.y-=2;return}
      if(e.u||(toward&&(e.l||e.r))){climb('getup');return}
      if(e.a){climb('ledgeatk');return}
      if(e.d||(away&&(e.l||e.r))||f.ledgeT>360){f.ledge=null;f.vy=2;f.ledgeCd=30;f.x+=sd*6}
      return}

    var ax=(c.r?1:0)-(c.l?1:0),busy=!!f.act&&f.act!=='land',onG=!!f.on;
    if(f.act==='land'){f.af++;if(f.af>=6)f.act=null}

    /* bouclier, roulade, esquive */
    f.shOn=0;
    if(onG&&c.h&&!busy){
      if((e.l||e.r)&&f.sh>8){start(f,'roll');f.rollDir=e.l?-1:1;f.inv=0}
      else{f.shOn=1;f.sh-=.28;f.vx*=.7;if(f.sh<=0){f.shBreak=150;f.shOn=0;f.vy=-10;f.on=null;txt(f.x,f.y-90,'Bouclier brisé !','#ffd93d');E.sfx(140,.5,'square',.1,60);spark(f.x,f.y-30,20,'#ffd93d',5)}}
    }
    if(!onG&&e.h&&!busy&&!f.hp){start(f,'dodge');f.vx=ax*5.5;f.vy=(c.u?-5:c.d?5:0)}

    /* sauts */
    if(e.j&&!f.shOn&&(!busy||f.act==='land')&&!f.hp){
      if(onG){f.vy=-12.6*C.jmp;f.on=null;f.act=null;spark(f.x,f.y,6,'rgba(255,255,255,.8)',2);E.sfx(420,.08,'square',.04,760)}
      else if(f.j<C.aj){f.j++;f.vy=-11.4*C.jmp*(C.aj>2?.82:1);f.ff=0;if(ax)f.vx=ax*4.5*C.spd;ring(f.x,f.y,'rgba(255,255,255,.6)',18);E.sfx(520,.08,'square',.04,900)}
    }
    /* descendre d'une plateforme traversable */
    if(onG&&e.d&&!f.on.s&&!busy&&!f.shOn){f.dropT=12;f.on=null;f.y+=2;f.vy=2}
    /* chute rapide */
    if(!onG&&e.d&&f.vy>0&&!f.hs)f.ff=1;

    /* attaques */
    if(!busy&&!f.shOn&&!f.hs){
      var smashDir=null;
      if(e.x)smashDir=c.u?'u':c.d?'d':'f';
      else if(e.a&&onG){var q=['l','r','u','d'].filter(function(k){return c[k]&&f.dirT[k]<=5})[0];if(q)smashDir=q==='u'?'u':q==='d'?'d':'f'}
      if(e.s)special(f,c,C);
      else if(smashDir&&onG){if(c.l)f.f=-1;if(c.r)f.f=1;f.charging=smashDir;f.chg=0;start(f,'charge')}
      else if(e.a){
        if(onG){if(ax)f.f=ax;start(f,c.u?'utilt':c.d?'dtilt':ax?'ftilt':'jab')}
        else{var fw=ax===f.f,bk=ax&&ax!==f.f;start(f,c.u?'uair':c.d?'dair':fw?'fair':bk?'bair':'nair')}
        E.sfx(240,.06,'sawtooth',.04,120);
      }
    }
    if(f.act==='charge'){
      f.chg++;f.vx*=.6;if(f.chg%6===0)spark(f.x+(Math.random()-.5)*30,f.y-30-Math.random()*30,1,'#fff',1);
      if(!(c.a||c.x)||f.chg>=55){var s={f:'fsmash',u:'usmash',d:'dsmash'}[f.charging];var k=f.chg;start(f,s);f.chgM=1+Math.min(k,55)/55*.5;f.charging=null;E.sfx(180,.18,'sawtooth',.08,90)}
    }

    /* mouvement */
    var mx=6.2*C.spd;
    if(onG){
      if(!busy&&!f.shOn){f.vx+=ax*.95*C.spd;if(ax)f.f=ax}
      f.vx*=busy||!ax||f.shOn?.78:.86;
      if(f.vx>mx)f.vx=mx;if(f.vx<-mx)f.vx=-mx;
      if(f.on&&f.on.dx)f.x+=f.on.dx;
    }else{
      var amx=5*C.spd;f.vx+=ax*.42*C.spd*(f.hp?.6:1);
      if(f.vx>amx)f.vx=Math.max(amx,f.vx*.95);if(f.vx<-amx)f.vx=Math.min(-amx,f.vx*.95);
      if(!ax)f.vx*=AIRF;
      var maxF=(f.ff?15:10.5)*C.fall;
      f.vy=Math.min(f.vy+GRAV*(C.fall>1?1.05:C.fall<.8?.82:1),maxF);if(f.ff&&f.vy<maxF)f.vy=Math.max(f.vy,maxF*.9);
    }

    /* déroulé des actions */
    if(f.act&&f.act!=='land'&&f.act!=='charge'){
      f.af++;var a=f.act;
      if(a==='nB'&&f.af===8)fire(f,C);
      if(a==='sB'){var s2=C.sB;if(f.af>=4&&f.af<=18){f.vx=f.f*s2.spd;if(!onG)f.vy=Math.min(f.vy,1);if(t%2===0)FX.push({t:'g',x:f.x,y:f.y,f:f.f,ch:f.ch,l:10,m:10})}else f.vx*=.85}
      if(a==='uB'&&C.uB.k==='tele'){if(f.af===10){spark(f.x,f.y-30,14,C.c,4);f.x+=f.tele.dx;f.y+=f.tele.dy;f.vy=-2;f.vx=0;f.on=null;spark(f.x,f.y-30,14,C.c,4);E.sfx(880,.15,'sine',.06,300)}if(f.af<10){f.vx=0;f.vy=0}}
      if(a==='uB'&&f.af>=dur(f)-1&&!onG){f.hp=1}
      if(a==='dB'){var dk=C.dB.k;if(dk==='pound'&&!f.on&&f.af>6){f.vy=17;f.vx=0}if(dk==='counter'&&!f.ctr){f.vx*=.7}}
      if(a==='roll'){if(f.af>=3&&f.af<=17){f.vx=f.rollDir*7.5;f.inv=Math.max(f.inv,1)}else f.vx*=.6;if(f.af===dur(f)-1)f.f=-f.rollDir}
      if(a==='dodge'){if(f.af>=3&&f.af<=18)f.inv=Math.max(f.inv,1);f.vx*=.9;f.vy*=.9}
      if(MV[a]&&MV[a].air&&onG){f.act=null}
      if(f.act&&f.af>=dur(f)){f.act=null;f.ctr=0}
    }

    f.x+=f.vx;f.y+=f.vy;
    collide(f,py);
    if(!f.on)tryLedge(f);
    if(f.on){f.tumble=0}
  }

  /* ---------- coups qui touchent ---------- */
  function apply(att,def,h,isProj,px){
    var C=CH[att.ch],D=CH[def.ch];
    var dmg=Math.round(h.dmg*(isProj?1:C.pow)*(att.chgM&&MV[att.act]&&MV[att.act].smash?att.chgM:1));
    /* contre */
    if(def.act==='dB'&&D.dB.k==='counter'&&def.af>=3&&def.af<=20&&!def.ctr){
      def.ctr=18;def.ctrDmg=Math.max(8,Math.round(dmg*1.3));def.af=0;def.f=(px!=null?px:att.x)>def.x?1:-1;def.hitv={};def.aid++;
      txt(def.x,def.y-90,'CONTRE !',D.c);ring(def.x,def.y-30,D.c,50);E.sfx(990,.25,'triangle',.08,1500);E.S.stop=8;
      return 'counter'}
    if(def.shOn){
      def.sh-=dmg*1.15;def.vx=(def.x>(px!=null?px:att.x)?1:-1)*(2+dmg*.2);ring(def.x,def.y-30,'rgba(140,220,255,.9)',40);E.sfx(700,.06,'square',.05,500);E.S.stop=3;
      if(def.sh<=0){def.shBreak=150;def.shOn=0;def.vy=-10;def.on=null;txt(def.x,def.y-90,'Bouclier brisé !','#ffd93d');E.sfx(140,.5,'square',.1,60)}
      return 'shield'}
    def.d=Math.min(999,def.d+dmg);
    if(def.armor&&dmg<14){def.flash=6;spark(def.x,def.y-30,6,'#fff',3);return 'armor'}
    var away=h.away?(def.x>=(px!=null?px:att.x)?1:-1):(isProj?(h.vx>=0?1:-1):att.f);
    var ang=h.ang*Math.PI/180,pct=def.d;
    var L=(h.kb*.62+pct*h.kg*.43*(1+dmg/25))/((D.wt-1)*.75+1);
    var vx=Math.cos(ang)*L*away,vy=-Math.sin(ang)*L*(h.ang>0?1.25:1);
    var wasOn=!!def.on;def.vx=vx;def.vy=vy;def.on=null;def.hs=Math.round(6+L*2.6);def.launch=L;def.act=null;def.charging=null;def.ledge=null;def.hp=0;def.ff=0;def.flash=10;def.inv=0;
    if(wasOn&&vy>-1)def.vy=Math.min(-2,-Math.abs(vy)*.6);
    att.dealt+=dmg;def.lastBy=att.i;
    var hx=(def.x+(px!=null?px:att.x))/2,hy=def.y-32;
    spark(hx,hy,8+Math.min(22,L*1.6),'#fff',3+L*.3,L>10);spark(hx,hy,6,C.c,4);ring(hx,hy,L>11?'#ffd93d':'#fff',18+L*2);
    E.S.stop=Math.min(14,3+Math.round(dmg/3)+(L>12?4:0));E.S.shake=Math.max(E.S.shake,Math.min(16,2+L*.8));
    E.sfx(L>11?90:160+Math.random()*40,.14,'square',.11,50);
    if(L>13)txt(hx,hy-40,'💥','#fff');
    return 'hit';
  }
  function resolve(a,b){
    if(b.dead||b.resp>0||b.inv>0)return;
    var hs=hits(a);if(!hs.length)return;
    if(b.hitv[a.i+':'+a.aid])return;
    var hb=hurt(b);
    for(var i=0;i<hs.length;i++){var h=hs[i],bx=box(a,h);
      if(ov(bx,hb)){var key=a.i+':'+a.aid;b.hitv[key]=1;
        if(a.act==='dB'&&CH[a.ch].dB.k==='spin')b.hitv={};
        var r=apply(a,b,{dmg:h[6],kb:h[7],kg:h[8],ang:h[9],away:h[10]===1});
        if(r==='counter'){a.hs=0}
        return}}
  }
  function projStep(remote){
    for(var i=P.length-1;i>=0;i--){var p=P[i];
      p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.life--;
      if(p.wave)p.y+=Math.sin((t-p.t0)/6)*1.6;
      if(p.ground){var gp=PL.filter(function(q){return p.x>q.x&&p.x<q.x+q.w&&Math.abs(q.y-(p.y+12))<30})[0];if(gp)p.y=gp.y-12;else{p.vy+=.5}}
      if(p.bomb&&PL.some(function(q){return q.s&&p.x>q.x&&p.x<q.x+q.w&&p.y+p.r>=q.y&&p.y-p.r<q.y+q.h}))p.life=0;
      if(p.life<=0||p.x<BL.l||p.x>BL.r||p.y>BL.b){if(p.bomb)explode(p);P.splice(i,1);continue}
      for(var k=0;k<F.length;k++){var f=F[k];if(f.i===p.o||f.dead||f.resp>0||f.inv>0)continue;
        if(ov({x0:p.x-p.r,x1:p.x+p.r,y0:p.y-p.r,y1:p.y+p.r},hurt(f))){
          var D=CH[f.ch];
          if(f.act==='dB'&&D.dB.k==='counter'&&f.af>=3&&f.af<=20){p.o=f.i;p.vx*=-1.3;p.life=60;txt(f.x,f.y-90,'RENVOI !',D.c);E.sfx(990,.2,'triangle',.07,1500);break}
          if(remote&&f.i===1){if(p.bomb)FXboom(p);P.splice(i,1);break}
          if(p.bomb){explode(p);P.splice(i,1);break}
          apply(F[p.o]||{i:p.o,ch:p.ch,f:p.vx>0?1:-1,x:p.x,dealt:0},f,{dmg:p.dmg,kb:p.kb,kg:p.kg,ang:p.ang,vx:p.vx},true,p.x);
          P.splice(i,1);break}}
    }
  }
  function FXboom(p){spark(p.x,p.y,30,'#ffb347',6,true);ring(p.x,p.y,'#ff7a1a',70);E.sfx(80,.4,'sawtooth',.12,30)}
  var REMOTE=false;
  function explode(p){
    spark(p.x,p.y,30,'#ffb347',6,true);spark(p.x,p.y,14,'#fff',4);ring(p.x,p.y,'#ff7a1a',70);E.S.shake=Math.max(E.S.shake,10);E.sfx(80,.4,'sawtooth',.12,30);
    F.forEach(function(f){if(REMOTE&&f.i===1)return;if(f.dead||f.resp>0||f.inv>0)return;
      var dx=f.x-p.x,dy=(f.y-30)-p.y;if(dx*dx+dy*dy<70*70){apply(F[p.o]||{i:p.o,ch:p.ch,f:1,x:p.x,dealt:0},f,{dmg:f.i===p.o?p.dmg*.5:p.dmg,kb:p.kb,kg:p.kg,ang:60,away:true},true,p.x)}});
  }

  /* ---------- éjections hors de l'écran ---------- */
  function checkKO(f){
    if(f.dead||f.resp>0)return false;
    if(f.x<BL.l||f.x>BL.r||f.y>BL.b||(f.y<BL.t&&f.hs>0)){
      var C=CH[f.ch],ex=Math.max(BL.l+10,Math.min(BL.r-10,f.x)),ey=Math.max(BL.t+10,Math.min(BL.b-10,f.y-30));
      FX.push({t:'ko',x:ex,y:ey,c:C.c,l:50,m:50,a:Math.atan2(300-ey,550-ex)});
      spark(ex,ey,40,C.c,9,true);spark(ex,ey,20,'#fff',7,true);
      E.S.shake=18;E.sfx(70,.7,'sawtooth',.14,30);E.sfx(1200,.4,'sine',.05,200);
      f.st--;f.falls++;if(F[f.lastBy]&&f.lastBy!==f.i)F[f.lastBy].kos++;
      f.d=0;f.hs=0;f.act=null;f.vx=f.vy=0;f.ledge=null;f.hp=0;f.charging=null;f.sh=60;f.shBreak=0;f.lastBy=-1;
      if(f.st<=0){f.dead=1;slow=45}
      else{f.x=550;f.y=170;f.resp=170;f.inv=0}
      return true}
    return false;
  }

  /* ---------- ordinateur ---------- */
  function mainPlat(){return PL.filter(function(p){return p.s})}
  function onStage(x){return mainPlat().some(function(p){return x>p.x-5&&x<p.x+p.w+5})}
  function ai(f,o){
    var L=E.SEL.lvl,c={},A=f.ai,C=CH[f.ch];if(f.dead||f.resp>0){return Math.random()<.02?{r:1}:{}}
    A.t=(A.t||0)+1;
    /* temps de réaction selon le niveau */
    var react=[18,9,3][L];
    if(A.hold>0){A.hold--;return A.keys}
    var dx=o.x-f.x,dy=o.y-f.y,adx=Math.abs(dx),M=mainPlat(),ground=M.reduce(function(a,p){return Math.min(a,p.y)},9e9);
    /* accroché : remonter après un petit temps */
    if(f.ledge){if(f.ledgeT>react+10)return Math.random()<.3?{a:1}:Math.random()<.5?{j:1}:{u:1};return{}}
    /* revenir sur le terrain */
    var off=!onStage(f.x)||f.y>ground+20;
    if(off&&!f.hs&&!f.dead){
      var near=null,bd=9e9;M.forEach(function(p){[p.x,p.x+p.w].forEach(function(lx){var d=Math.abs(lx-f.x);if(d<bd){bd=d;near={x:lx,y:p.y,s:lx===p.x?-1:1}}})});
      var tx=near.x-near.s*10;c.l=tx<f.x;c.r=tx>f.x;
      if(f.vy>0&&f.y>near.y-40&&f.j<C.aj&&!f.p.j)c.j=1;
      else if(f.j>=C.aj&&f.y>near.y+20&&f.vy>0&&!f.hp&&f.act==null){c.s=1;c.u=1}
      return c}
    if(f.hs>0)return{};
    /* bouclier ou esquive quand l'adversaire frappe tout près */
    if(o.act&&hits(o).length===0&&MV[o.act]&&adx<90&&Math.abs(dy)<70&&f.on&&Math.random()<[.08,.25,.55][L]){
      if(Math.random()<.6){A.hold=10+(Math.random()*8|0);A.keys={h:1};return A.keys}
      A.hold=2;A.keys={h:1,l:dx>0,r:dx<0};return{h:1,l:dx>0,r:dx<0}}
    if(f.act||f.shBreak)return{};
    if(A.wait>0){A.wait--;return{}}
    if(Math.random()<[.08,.03,.0][L]){A.wait=react;return{}}
    /* adversaire hors du terrain : le garder dehors */
    if(!onStage(o.x)&&L>0&&o.st>0&&!o.resp){
      var edge=o.x<550?M[0].x+30:M[M.length-1].x+M[M.length-1].w-30;
      if(Math.abs(f.x-edge)>20){c.l=edge<f.x;c.r=edge>f.x}
      else if(C.nB&&f.projCd<=0&&Math.random()<.06){c.s=1;f.f=dx>0?1:-1;c.l=0;c.r=0}
      return c}
    /* distance : tirs et approche */
    var range=Math.abs(dy)<60?75:0;
    if(adx>220&&f.projCd<=0&&Math.abs(dy)<80&&Math.random()<[.01,.03,.05][L]){f.f=dx>0?1:-1;return{s:1}}
    if(adx>range-15){c.l=dx<0;c.r=dx>0;if(dy<-90&&f.on&&Math.random()<.05)c.j=1;if(Math.random()<.004)c.j=1}
    else{
      var r=Math.random();
      if(r<[.06,.12,.2][L]){
        var face=dx>0?1:-1;f.f=face;
        if(dy<-60){if(f.on){A.hold=3;A.keys={j:1};return A.keys}return{a:1,u:1}}
        if(o.d>[140,110,90][L]&&f.on&&Math.random()<.5){A.hold=6+(Math.random()*20|0);A.keys={x:1,u:Math.random()<.25};return{x:1,l:face<0,r:face>0}}
        if(!f.on)return{a:1,l:face<0&&f.f>0,r:face>0&&f.f<0};
        var pick=Math.random();
        if(pick<.35)return{a:1};if(pick<.7)return{a:1,l:face<0,r:face>0};if(pick<.85)return{a:1,d:1};
        return{s:1,l:face<0,r:face>0};
      }
      if(Math.random()<.02&&f.on){A.hold=4;A.keys={j:1};return A.keys}
    }
    return c;
  }

  /* ---------- boucle ---------- */
  function step(mode){
    t++;REMOTE=mode==='online';
    var S=E.S;
    if(slow>0){slow--;stepFx();if(slow===0)end(mode);if(slow%3)return;}
    if(S.stop>0){S.stop--;return stepFx()}
    if(mode==='online'){
      var m=F[0],q=F[1],o=E.opp();
      step1(m,E.ai0?ai(m,q):kin(0));
      if(o)syncOpp(q,o);
      if(q.act){q.af++;if(q.af>dur(q)+2)q.act=null}
      resolve(q,m);
      projStep(true);
      checkKO(m);
      E.send(packMe(m));
      if((m.dead||q.dead)&&!slow)slow=40;
    }else{
      step1(F[0],E.ai0?ai(F[0],F[1]):kin(0),F[1]);step1(F[1],mode==='bot'?ai(F[1],F[0]):kin(1),F[0]);
      resolve(F[0],F[1]);resolve(F[1],F[0]);
      projStep(false);
      F.forEach(checkKO);
    }
    PL.forEach(function(p){if(p.m){var nx=p.x0+Math.sin(t/120)*p.m;p.dx=nx-p.x;p.x=nx}});
    stepFx();
  }
  function end(mode){
    var a=F[0].dead,b=F[1].dead;
    if(a&&b)E.finish(3);else if(a)E.finish(2);else if(b)E.finish(1);
  }
  function stepFx(){
    for(var i=FX.length-1;i>=0;i--){var x=FX[i];x.l--;if(x.t==='p'){x.x+=x.vx;x.y+=x.vy;x.vy+=.12;x.vx*=.97}else if(x.t==='x')x.y-=.6;if(x.l<=0)FX.splice(i,1)}
    if(E.S.shake>.5)E.S.shake*=.86;
  }

  /* ---------- en ligne ---------- */
  function packMe(m){
    return{x:Math.round(m.x),y:Math.round(m.y),vx:+m.vx.toFixed(1),vy:+m.vy.toFixed(1),f:m.f,act:m.act,af:m.af,aid:m.aid,ch:m.ch,d:m.d,st:m.st,inv:m.inv,dead:m.dead,resp:m.resp,
      sh:Math.round(m.sh),shOn:m.shOn,hs:m.hs,ledge:m.ledge?1:0,ctr:m.ctr||0,ctrDmg:m.ctrDmg||0,chgM:m.chgM||1,
      P:P.filter(function(p){return p.o===0}).slice(0,6).map(function(p){return[p.id,Math.round(p.x),Math.round(p.y),+p.vx.toFixed(1),+p.vy.toFixed(1),p.r,p.dmg,p.kb,p.kg,p.ang,p.g,p.bomb?1:0,p.ground?1:0,p.col,p.life]})};
  }
  var seenP={},gotP={};
  function syncOpp(q,o){
    var hurtFx=o.d>q.d&&!o.dead;
    if(hurtFx){spark(q.x,q.y-30,12,'#fff',4);E.S.shake=Math.max(E.S.shake,5);E.sfx(160,.1,'square',.1,70);q.flash=8}
    if(o.aid!==q.aid){q.act=o.act;q.af=o.af;q.aid=o.aid;q.hitv={}}
    if(Math.abs(o.x-q.x)>160||Math.abs(o.y-q.y)>160){q.x=o.x;q.y=o.y}
    q.x+=(o.x-q.x)*.45;q.y+=(o.y-q.y)*.45;q.vx=o.vx;q.vy=o.vy;q.f=o.f;q.ch=o.ch;q.d=o.d;q.st=o.st;q.inv=o.inv;q.dead=o.dead;q.resp=o.resp;q.sh=o.sh;q.shOn=o.shOn;q.hs=o.hs;q.ctr=o.ctr;q.ctrDmg=o.ctrDmg;q.chgM=o.chgM;
    q.on=o.vy===0&&!o.ledge?PL[0]:null;
    /* projectiles de l'adversaire : ajoutés une fois, puis simulés ici */
    (o.P||[]).forEach(function(a){var id='o'+a[0];if(seenP[id])return;seenP[id]=1;
      P.push({id:id,o:1,x:a[1],y:a[2],vx:a[3],vy:a[4],r:a[5],dmg:a[6],kb:a[7],kg:a[8],ang:a[9],g:a[10],bomb:a[11],ground:a[12],col:a[13],life:a[14],t0:t,ch:q.ch})});
  }

  /* ---------- dessin ---------- */
  function camera(){
    var xs=[],ys=[];
    F.forEach(function(f){if(f.dead)return;if(f.x>BL.l+40&&f.x<BL.r-40&&f.y<BL.b-40){xs.push(f.x);ys.push(f.y-30)}});
    if(!xs.length){xs=[550];ys=[300]}
    var x0=Math.min.apply(0,xs)-170,x1=Math.max.apply(0,xs)+170,y0=Math.min.apply(0,ys)-130,y1=Math.max.apply(0,ys)+110;
    x0=Math.min(x0,320);x1=Math.max(x1,780);y1=Math.max(y1,470);
    var z=Math.max(.42,Math.min(1.08,Math.min(W/(x1-x0),H/(y1-y0))));
    var tx=(x0+x1)/2,ty=(y0+y1)/2;ty=Math.min(ty,560-H/2/z);
    cam.x+=(tx-cam.x)*.09;cam.y+=(ty-cam.y)*.09;cam.z+=(z-cam.z)*.07;
  }
  function bg(g){
    var SG=stage,gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,SG.sky[0]);gr.addColorStop(.55,SG.sky[1]);gr.addColorStop(1,SG.sky[2]);g.fillStyle=gr;g.fillRect(-30,-30,W+60,H+60);
    var px=(cam.x-550)*.08,py=(cam.y-300)*.05;
    if(!SG.day){g.fillStyle='#fff';for(var i=0;i<46;i++){g.globalAlpha=.35+.45*Math.sin(t/30+i);g.fillRect(((i*97-px*2)%W+W)%W,(i*53)%190,2,2)}g.globalAlpha=1}
    g.fillStyle=SG.day?'#fffbe8':'#fff3d6';g.beginPath();g.arc(520-px,70-py,SG.day?36:28,0,7);g.fill();
    if(SG.day){g.fillStyle='rgba(255,255,255,.75)';for(i=0;i<5;i++){var cx=((t*.15+i*170-px*3)%(W+260))-130;g.beginPath();g.ellipse(cx,80+i*38,60,16,0,0,7);g.ellipse(cx+40,72+i*38,40,14,0,0,7);g.fill()}}
    g.fillStyle=SG.mt;g.beginPath();g.moveTo(-30,H+30);var hs=[260,200,250,190,260,205,255,215,240];for(i=0;i<hs.length;i++)g.lineTo(-30+i*((W+60)/(hs.length-1))-px*1.5,hs[i]-py*2+20);g.lineTo(W+30,H+30);g.fill();
    if(!SG.day){g.fillStyle='rgba(255,255,255,.1)';for(i=0;i<4;i++){g.beginPath();g.ellipse(((t*.2+i*190-px)%(W+200))-100,60+i*30,50,12,0,0,7);g.fill()}}
  }
  function world(g){
    var SG=stage;
    if(SG.lava){var lg=g.createLinearGradient(0,470,0,820);lg.addColorStop(0,'rgba(255,90,0,0)');lg.addColorStop(.4,'rgba(255,110,20,.85)');lg.addColorStop(1,'#ffcf4a');g.fillStyle=lg;g.fillRect(BL.l-200,560,BL.r-BL.l+400,400);
      g.fillStyle='rgba(255,220,120,.7)';for(var i=0;i<8;i++){var bx=200+i*110+Math.sin(t/20+i)*20,by=600+Math.sin(t/13+i*2)*10;g.beginPath();g.arc(bx,by,4+Math.sin(t/9+i)*2,0,7);g.fill()}}
    PL.forEach(function(p){
      if(p.s){g.fillStyle=SG.earth;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+p.w,p.y);g.lineTo(p.x+p.w-34,p.y+p.h+40);g.lineTo(p.x+p.w/2,p.y+p.h+110);g.lineTo(p.x+34,p.y+p.h+40);g.closePath();g.fill();
        g.fillStyle=SG.dark;g.beginPath();g.moveTo(p.x+60,p.y+20);g.lineTo(p.x+p.w/2,p.y+p.h+110);g.lineTo(p.x+p.w-60,p.y+20);g.closePath();g.fill();
        g.fillStyle=SG.top;rr(g,p.x-4,p.y-5,p.w+8,12,5);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(p.x,p.y-4,p.w,3);
        g.fillStyle='rgba(255,255,255,.55)';g.fillRect(p.x-4,p.y-5,4,12);g.fillRect(p.x+p.w,p.y-5,4,12)}
      else{g.fillStyle='rgba(20,10,60,.55)';rr(g,p.x,p.y,p.w,10,5);g.fillStyle=SG.day?'#ffffff':'#a99dff';rr(g,p.x,p.y-3,p.w,6,3);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(p.x+6,p.y-2,p.w-12,2)}
    });
    /* halo de réapparition */
    F.forEach(function(f){if(f.resp>0){g.fillStyle='rgba(255,255,255,.85)';rr(g,f.x-34,f.y,68,8,4);g.fillStyle=CH[f.ch].c;g.globalAlpha=.4;g.beginPath();g.ellipse(f.x,f.y+4,46,10,0,0,7);g.fill();g.globalAlpha=1}});
    /* traînées */
    FX.forEach(function(x){if(x.t==='g'){g.globalAlpha=x.l/x.m*.35;g.fillStyle=CH[x.ch].c;rr(g,x.x-HW,x.y-HH,HW*2,HH,10);g.globalAlpha=1}});
    P.forEach(function(p){
      if(p.bomb){g.fillStyle='#2b2b2b';g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();g.fillStyle='#ff7a1a';g.beginPath();g.arc(p.x+p.r*.6,p.y-p.r*.8,3+Math.random()*2,0,7);g.fill();return}
      g.shadowColor=p.col;g.shadowBlur=14;g.fillStyle=p.col;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(p.x-p.r*.3,p.y-p.r*.3,p.r*.4,0,7);g.fill()});
    F.forEach(function(f){if(!f.dead)drawF(g,f)});
    FX.forEach(function(x){var a=Math.max(0,x.l/x.m);
      if(x.t==='p'){g.globalAlpha=a;g.fillStyle=x.c;g.beginPath();g.arc(x.x,x.y,x.r,0,7);g.fill()}
      else if(x.t==='r'){g.globalAlpha=a;g.strokeStyle=x.c;g.lineWidth=4*a+1;g.beginPath();g.arc(x.x,x.y,x.r*(1.6-a),0,7);g.stroke()}
      else if(x.t==='x'){g.globalAlpha=Math.min(1,a*2);g.fillStyle=x.c;g.font='800 22px "Inter Tight",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText(x.s,x.x,x.y);g.fillText(x.s,x.x,x.y)}
      else if(x.t==='ko'){g.globalAlpha=a;g.save();g.translate(x.x,x.y);g.rotate(x.a);var gr=g.createLinearGradient(0,0,700,0);gr.addColorStop(0,'#fff');gr.addColorStop(.3,x.c);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-8-40*a);g.lineTo(700,-160*a);g.lineTo(700,160*a);g.lineTo(0,8+40*a);g.fill();g.restore()}
      g.globalAlpha=1});
  }
  function limb(g,x,y,len,ang,w,col){g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=col;rr(g,-w/2,0,w,len,w/2);g.restore()}
  function pose(f){
    /* angles : bras arrière, bras avant, jambe arrière, jambe avant (0 = vers le bas), étirement du bras avant */
    var a=f.act,af=f.af,run=f.on?Math.sin(t*.3*Math.min(1,Math.abs(f.vx)/3))*Math.min(1,Math.abs(f.vx)/2):0,P={ba:-run*.8,fa:run*.8,bl:run,fl:-run,ext:16,tilt:0,kick:0,spin:0};
    if(!f.on&&!f.ledge){P.ba=-.9;P.fa=-.6;P.bl=.5;P.fl=-.3}
    if(f.hs>0){P.ba=-2.4;P.fa=-2.2;P.bl=.8;P.fl=-.8;P.tilt=f.launch>8?(t*.5)%6.28:-.3}
    if(f.ledge){P.ba=P.fa=-2.9;P.bl=.3;P.fl=-.2}
    if(f.shOn){P.ba=-1.2;P.fa=-1.4}
    if(a==='charge'){P.tilt=-.25;P.fa=1.2;P.ba=1}
    var hit=af>=3&&af<16;
    if(a==='jab'&&hit){P.fa=-1.55;P.ext=26}
    if(a==='ftilt'&&af>=5&&af<12){P.fl=-1.4;P.kick=1;P.tilt=.2}
    if(a==='utilt'&&af>=4&&af<12){P.fa=-3;P.ext=24}
    if(a==='dtilt'&&af>=3&&af<10){P.fl=-1.5;P.kick=1;P.tilt=.45}
    if(a==='fsmash'&&af>=10&&af<20){P.fa=-1.57;P.ba=-1.57;P.ext=30;P.tilt=.35}
    if(a==='usmash'&&af>=8&&af<18){P.fa=-3.1;P.ba=-3.1;P.ext=26}
    if(a==='dsmash'&&af>=8&&af<16){P.fl=-1.5;P.bl=1.5;P.kick=1}
    if(a==='nair'||(a==='dB'&&CH[f.ch].dB.k==='spin')){P.spin=af*.5;P.fa=-1.4;P.ba=1.4;P.fl=-.9;P.bl=.9}
    if(a==='fair'&&af>=5&&af<13){P.fa=-1.3;P.ext=26;P.fl=-1.1;P.kick=1}
    if(a==='bair'&&af>=4&&af<11){P.bl=1.6;P.kick=1;P.tilt=-.3}
    if(a==='uair'&&af>=3&&af<11){P.fl=-2.8;P.kick=1}
    if(a==='dair'&&af>=8&&af<16){P.fl=-.1;P.bl=.1;P.kick=1;P.tilt=.1}
    if(a==='sB'){P.fa=-1.57;P.ba=-1.2;P.ext=28;P.tilt=.5}
    if(a==='uB'){P.fa=-3;P.ba=-2.6;P.ext=24}
    if(a==='nB'&&af>=5&&af<14){P.fa=-1.57;P.ext=26}
    if(a==='dB'&&CH[f.ch].dB.k==='counter'){P.fa=-2;P.ba=-1;if(f.ctr){P.fa=-1.57;P.ext=30}}
    if(a==='roll'||a==='dodge'){P.spin=af*.4}
    return P;
  }
  function drawF(g,f){
    var C=CH[f.ch],P=pose(f),x=f.x,y=f.y,s=1.2,sp=P.spin;
    var inv=f.inv>0&&!(f.ledge)&&((t>>2)&1);if(f.act==='roll'||f.act==='dodge')inv=1;
    if(f.resp>0)inv=0;
    if(f.act==='sB'&&C.sB.ghost&&f.af>3&&f.af<18)g.globalAlpha=.35;
    else if(inv)g.globalAlpha=.55;
    g.fillStyle='rgba(0,0,0,.25)';if(f.on){g.beginPath();g.ellipse(x,f.on.y+1,16,4,0,0,7);g.fill()}
    g.save();g.translate(x,y);g.scale(f.f*s,s);
    if(P.tilt||sp){g.translate(0,-26);g.rotate(P.tilt+sp);g.translate(0,26)}
    if(f.act==='charge'){g.translate((Math.random()-.5)*2,0)}
    var dk=C.d,lc=C.c;
    limb(g,-4,-22,18,P.bl,8,dk);
    limb(g,-8,-38,15,P.ba,7,dk);
    limb(g,4,-22,P.kick?22:18,P.fl,8,P.kick?lc:dk);
    if(P.kick){g.save();g.translate(4,-22);g.rotate(P.fl);g.fillStyle='#fff';g.beginPath();g.arc(0,24,6,0,7);g.fill();g.restore()}
    /* corps */
    g.fillStyle=lc;rr(g,-11,-43,22,26,9);g.fillStyle='rgba(255,255,255,.22)';rr(g,-8,-40,8,18,4);g.fillStyle=dk;g.fillRect(-11,-25,22,4);
    /* tête */
    if(C.acc==='horns'){g.fillStyle='#fff';g.beginPath();g.moveTo(-8,-59);g.lineTo(-14,-75);g.lineTo(-2,-62);g.fill();g.beginPath();g.moveTo(8,-59);g.lineTo(14,-75);g.lineTo(2,-62);g.fill()}
    if(C.acc==='ears'){g.fillStyle=lc;g.beginPath();g.moveTo(-9,-58);g.lineTo(-11,-74);g.lineTo(-1,-61);g.fill();g.beginPath();g.moveTo(9,-58);g.lineTo(11,-74);g.lineTo(1,-61);g.fill()}
    if(C.acc==='hood'){g.fillStyle=dk;g.beginPath();g.moveTo(-14,-46);g.quadraticCurveTo(-4,-82,16,-50);g.fill()}
    g.fillStyle=lc;g.beginPath();g.arc(1,-52,12,0,7);g.fill();g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.arc(-2,-56,5,0,7);g.fill();
    if(C.acc==='cap'){g.fillStyle=dk;g.beginPath();g.arc(1,-55,12.5,Math.PI,0);g.fill();g.fillRect(4,-57,14,4)}
    if(C.acc==='visor'){g.fillStyle='#0d0820';rr(g,0,-57,14,8,4);g.fillStyle='#8ff3ff';g.fillRect(6,-55,5,3)}
    else{var hurtE=f.hs>0||f.flash>0;g.fillStyle='#fff';g.beginPath();g.ellipse(7,-53,3.6,4.6,0,0,7);g.fill();g.fillStyle=hurtE?'#e63946':'#0d0820';
      if(hurtE){g.fillRect(5,-54,5,2)}else{g.beginPath();g.arc(8.2,-53,2,0,7);g.fill()}}
    if(C.acc==='band'){g.fillStyle='#e63946';g.fillRect(-11,-60,23,4);g.beginPath();g.moveTo(-11,-58);g.lineTo(-24-Math.sin(t/4)*3,-53);g.lineTo(-21,-62);g.fill()}
    /* bras avant */
    limb(g,7,-38,P.ext,P.fa,7,lc);
    if(P.ext>20){g.save();g.translate(7,-38);g.rotate(P.fa);g.fillStyle='#fff';g.beginPath();g.arc(0,P.ext+2,6.5,0,7);g.fill();g.restore()}
    g.restore();g.globalAlpha=1;
    /* effets autour */
    if(f.shOn){var r=18+f.sh/60*22;g.fillStyle='rgba(120,210,255,'+(.18+.25*(1-f.sh/60))+')';g.strokeStyle='rgba(180,235,255,.9)';g.lineWidth=2;g.beginPath();g.arc(x,y-32,r,0,7);g.fill();g.stroke()}
    if(f.act==='charge'){g.strokeStyle='rgba(255,255,255,'+(.3+.5*Math.sin(t*.6)*.5+.2)+')';g.lineWidth=2;g.beginPath();g.arc(x,y-32,30+f.chg*.3,0,7);g.stroke()}
    if(f.act==='dB'&&C.dB.k==='counter'&&f.af>=3&&f.af<=20&&!f.ctr){g.strokeStyle=C.c;g.lineWidth=3;g.beginPath();g.arc(x,y-32,34,0,7);g.stroke()}
    if(f.armor&&f.act==='sB'){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.arc(x,y-32,32,0,7);g.stroke()}
    if(f.flash>0&&f.hs>0){g.fillStyle='rgba(255,80,80,.25)';g.beginPath();g.arc(x,y-30,30,0,7);g.fill()}
    if(f.shBreak>0){for(var k=0;k<3;k++){var aa=t*.15+k*2.1;g.fillStyle='#ffd93d';g.font='14px sans-serif';g.textAlign='center';g.fillText('★',x+Math.cos(aa)*20,y-78+Math.sin(aa)*5)}}
    if(f.hp&&!f.on&&!f.ledge){g.globalAlpha=.4;g.fillStyle='#000';g.beginPath();g.arc(x,y-30,24,0,7);g.fill();g.globalAlpha=1}
    /* repère du joueur */
    var tag=E.tag?E.tag(f.i):(f.i?'J2':'J1');g.fillStyle=f.i?'#ff6b6b':'#4dabff';g.font='800 12px "Inter Tight",sans-serif';g.textAlign='center';g.fillText(tag,x,y-86);
    g.beginPath();g.moveTo(x-5,y-82);g.lineTo(x+5,y-82);g.lineTo(x,y-77);g.fill();
  }
  function offscreen(g){
    F.forEach(function(f){if(f.dead||f.resp>0)return;
      var sx=(f.x-cam.x)*cam.z+W/2,sy=(f.y-30-cam.y)*cam.z+H/2;if(sx>-10&&sx<W+10&&sy>-10&&sy<H+10)return;
      var cx=Math.max(22,Math.min(W-22,sx)),cy=Math.max(22,Math.min(H-74,sy)),C=CH[f.ch];
      g.fillStyle='rgba(10,6,32,.8)';g.beginPath();g.arc(cx,cy,18,0,7);g.fill();g.strokeStyle=C.c;g.lineWidth=3;g.stroke();
      g.fillStyle=C.c;g.beginPath();g.arc(cx,cy,9,0,7);g.fill();g.fillStyle='#fff';g.font='700 9px "Inter Tight",sans-serif';g.textAlign='center';g.fillText(f.d+'%',cx,cy+28);
    });
  }
  function hud(g){
    F.forEach(function(f,i){
      var C=CH[f.ch],x=i?W-222:10,y=H-60,nm=(E.tag?E.tagName(i):'')||C.n;
      g.fillStyle='rgba(10,6,32,.72)';rr(g,x,y,212,52,14);
      g.fillStyle=C.c;g.beginPath();g.arc(x+26,y+26,18,0,7);g.fill();g.fillStyle='#0d0820';g.fillRect(x+20,y+21,4,6);g.fillRect(x+30,y+21,4,6);
      g.fillStyle='#fff';g.font='600 11px "Inter Tight",sans-serif';g.textAlign='left';g.fillText(nm,x+52,y+16);
      var d=f.d,col=d<50?'#fff':d<100?'#ffd93d':d<150?'#ff8a3d':'#ff3b3b',sh=f.flash>0?(Math.random()-.5)*4:0;
      g.fillStyle=col;g.font='800 26px "Inter Tight",sans-serif';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.5)';
      var ds=f.dead?'—':d+'%';g.strokeText(ds,x+52+sh,y+44+sh);g.fillText(ds,x+52+sh,y+44+sh);
      for(var k=0;k<Math.max(f.st,0)&&k<5;k++){g.fillStyle=C.c;g.beginPath();g.arc(x+196-k*13,y+16,5,0,7);g.fill()}
      g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+132,y+38,68,4);g.fillStyle=f.projCd>0?'#8a8fb0':'#ffd93d';g.fillRect(x+132,y+38,68*(1-f.projCd/Math.max(1,C.nB.cd)),4);
      g.fillStyle='rgba(140,220,255,.85)';g.fillRect(x+132,y+44,68*(f.sh/60),3);
    });
  }
  function draw(g){
    camera();
    g.save();
    if(E.S.shake>.5)g.translate((Math.random()-.5)*E.S.shake,(Math.random()-.5)*E.S.shake);
    bg(g);
    g.save();g.translate(W/2,H/2);g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);world(g);g.restore();
    offscreen(g);
    g.restore();
    hud(g);
    g.textAlign='center';
    if(E.S.over){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.font='800 50px "Inter Tight",sans-serif';g.fillText(E.overText(),W/2,H/2-10);
      g.font='600 14px "Inter Tight",sans-serif';g.fillStyle='rgba(255,255,255,.85)';g.fillText(F.map(function(f){return CH[f.ch].n+' : '+f.kos+' éjection'+(f.kos>1?'s':'')+' · '+f.dealt+' % infligés'}).join('   ·   '),W/2,H/2+26)}
    else if(E.S.cd>0){var big=E.S.cd>30;g.font='800 '+(big?58:70)+'px "Inter Tight",sans-serif';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.45)';var s=big?'PRÊT ?':'COMBAT !';g.strokeText(s,W/2,H/2);g.fillStyle=big?'#fff':'#ffd93d';g.fillText(s,W/2,H/2)}
    if(slow>0&&!E.S.over){g.fillStyle='rgba(255,255,255,'+(slow/40*.25)+')';g.fillRect(0,0,W,H)}
  }

  /* ---------- manette tactile ---------- */
  function pad(p,label,two){
    var b=function(k,t,l,cls){return '<button data-p="'+p+'" data-k="'+k+'" aria-label="'+l+'"'+(cls?' class="'+cls+'"':'')+'>'+t+'</button>'};
    return '<div class="arPad'+(two?' two':'')+'">'+(two?'<small>'+label+'</small>':'')+
      '<div class="arDir">'+b('u','▲','Haut')+b('l','◀','Gauche')+b('d','▼','Bas')+b('r','▶','Droite')+'</div>'+
      '<div class="arAct">'+b('j','⤒','Sauter','j')+b('a','A','Attaque','a')+b('s','B','Spéciale','s')+b('x','💥','Smash (maintenir pour charger)','x')+b('h','🛡','Bouclier','h')+'</div></div>';
  }

  return{CH:CH,STG:STG,init:init,step:step,draw:draw,pad:pad,F:function(){return F},P:function(){return P},
    _dbg:{MV:MV,BL:BL,ai:ai,cam:cam,kin:kin}};
};

/* styles de la manette et de l'aide */
var css=document.createElement('style');
css.textContent=[
  '.arPads{display:flex;justify-content:space-between;gap:10px;margin:10px auto;max-width:640px;user-select:none;-webkit-user-select:none;touch-action:none;flex-wrap:wrap}',
  '.arPad{display:flex;gap:10px;align-items:center;justify-content:space-between;flex:1;min-width:260px}',
  '.arPad small{display:block;width:100%;font-size:11px;color:rgba(255,255,255,.7)}',
  '.arPad.two{flex-wrap:wrap}',
  '.arDir{display:grid;grid-template-columns:repeat(3,var(--b));grid-template-rows:repeat(2,var(--b));gap:5px;--b:clamp(40px,11vw,54px)}',
  '.arDir [data-k=u]{grid-column:2;grid-row:1}.arDir [data-k=l]{grid-column:1;grid-row:2}.arDir [data-k=d]{grid-column:2;grid-row:2}.arDir [data-k=r]{grid-column:3;grid-row:2}',
  '.arAct{display:grid;grid-template-columns:repeat(3,var(--b));grid-template-rows:repeat(2,var(--b));gap:5px;--b:clamp(44px,12vw,58px)}',
  '.arAct [data-k=j]{grid-column:1;grid-row:2}.arAct [data-k=a]{grid-column:2;grid-row:2}.arAct [data-k=s]{grid-column:3;grid-row:1}.arAct [data-k=x]{grid-column:3;grid-row:2}.arAct [data-k=h]{grid-column:1;grid-row:1}',
  '.arPad.two .arDir,.arPad.two .arAct{--b:clamp(34px,8.6vw,46px)}',
  '.arPad button{width:var(--b);height:var(--b);border-radius:14px;border:0;background:rgba(255,255,255,.16);color:#fff;font:800 18px "Inter Tight",sans-serif;touch-action:none;-webkit-touch-callout:none;box-shadow:0 4px 0 rgba(10,8,36,.55);padding:0}',
  '.arPad button.a{background:#ff7a1a}.arPad button.s{background:#5b3cff}.arPad button.x{background:#e63946}.arPad button.h{background:#2fa8d1}.arPad button.j{background:#1fd65f;color:#032}',
  '.arPad button.on{filter:brightness(1.6);transform:translateY(3px);box-shadow:none}',
  '.arHelp{text-align:left;max-width:640px;margin:6px auto 0;color:rgba(255,255,255,.85);font-size:13px}',
  '.arHelp summary{cursor:pointer;font-weight:700}',
  '.arHelp table{width:100%;border-collapse:collapse;margin-top:6px}.arHelp td{padding:3px 6px;border-top:1px solid rgba(255,255,255,.12);vertical-align:top}',
  '.arHelp kbd{background:rgba(255,255,255,.15);border-radius:4px;padding:0 5px;font:600 12px ui-monospace,monospace}'
].join('\n');
document.head.appendChild(css);
})();
