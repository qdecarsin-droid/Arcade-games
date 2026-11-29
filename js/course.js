/* Arkade : Course du Duel, jeu de kart vu de dessus.
   Chargé AVANT le script du Duel, qui l'utilise via window.ArkiRace(env).
   Le circuit est une courbe fermée échantillonnée : chaque kart garde son indice sur la courbe (ti),
   ce qui donne sa progression, sa position au classement et s'il est sur la piste. */
(function(){
'use strict';

/* ---------- circuits (points de contrôle d'une courbe fermée) ---------- */
var TRK=[
  {n:'Prairie',w:120,grass:['#3f9b4f','#46a656'],road:'#3b3f4f',edge:['#e63946','#fff'],dt:'tree',
   p:[[300,900],[300,500],[420,300],[700,260],[900,420],[1100,300],[1400,280],[1560,480],[1500,760],[1260,840],[1100,1000],[1180,1220],[1000,1380],[640,1360],[460,1200]]},
  {n:'Désert',w:110,grass:['#e2b867','#d9ac58'],road:'#4b4038',edge:['#ff9f1c','#fff3d6'],dt:'cactus',
   p:[[400,1200],[300,900],[420,620],[300,380],[520,220],[800,300],[860,560],[1060,640],[1200,420],[1460,380],[1620,620],[1520,900],[1600,1180],[1340,1380],[1000,1260],[760,1420]]},
  {n:'Neige',w:116,grass:['#e8f1fb','#dfeaf7'],road:'#566173',edge:['#4dabff','#fff'],dt:'pine',ice:1,
   p:[[260,700],[380,360],[720,240],[980,420],[900,700],[1100,860],[1400,700],[1500,400],[1700,560],[1680,980],[1400,1240],[1000,1300],[700,1180],[520,1360],[260,1160]]}
];
var LAPS=3;

function catmull(P,n){
  var out=[],L=P.length;
  for(var i=0;i<L;i++){var p0=P[(i-1+L)%L],p1=P[i],p2=P[(i+1)%L],p3=P[(i+2)%L];
    for(var k=0;k<n;k++){var t=k/n,t2=t*t,t3=t2*t;
      out.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)])}}
  return out;
}
function build(T){
  if(T.S)return T;
  var S=catmull(T.p.map(function(q){return[q[0]*1.3,q[1]*1.3]}),26),N=S.length,tan=[],nor=[],curv=[];
  for(var i=0;i<N;i++){var a=S[(i-1+N)%N],b=S[(i+1)%N],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;tan.push([dx/l,dy/l]);nor.push([-dy/l,dx/l])}
  for(i=0;i<N;i++){var t0=tan[(i-6+N)%N],t1=tan[(i+6)%N];curv.push(Math.abs(t0[0]*t1[1]-t0[1]*t1[0]))}
  var minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;S.forEach(function(p){minx=Math.min(minx,p[0]);miny=Math.min(miny,p[1]);maxx=Math.max(maxx,p[0]);maxy=Math.max(maxy,p[1])});
  T.S=S;T.N=N;T.tan=tan;T.nor=nor;T.curv=curv;T.box=[minx-200,miny-200,maxx+200,maxy+200];
  /* plaques d'accélération et boîtes d'objets */
  T.pads=[Math.floor(N*.18),Math.floor(N*.52),Math.floor(N*.8)];
  T.boxes=[Math.floor(N*.33),Math.floor(N*.66),Math.floor(N*.95)];
  /* décor : arbres ou cactus à distance de la piste */
  var R=mulberry(T.n.length*7919),deco=[];
  for(var k=0;k<260&&deco.length<90;k++){var x=T.box[0]+R()*(T.box[2]-T.box[0]),y=T.box[1]+R()*(T.box[3]-T.box[1]);
    if(nearest(T,x,y,-1).d>T.w*.5+70)deco.push([x,y,14+R()*14])}
  T.deco=deco;
  return T;
}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* point de la piste le plus proche (recherche locale autour de hint si fourni) */
function nearest(T,x,y,hint){
  var best=-1,bd=1e18,N=T.N,from=0,to=N;
  if(hint>=0){from=hint-30;to=hint+30}
  for(var i=from;i<to;i++){var j=(i%N+N)%N,p=T.S[j],dx=x-p[0],dy=y-p[1],d=dx*dx+dy*dy;if(d<bd){bd=d;best=j}}
  return{i:best,d:Math.sqrt(bd)};
}

window.ArkiRace=function(E){
  var W=E.W,H=E.H,T=build(TRK[0]),K=[],items=[],oil=[],FX=[],skid=[],cam={x:0,y:0,z:1},tick=0,tn=0;
  var COLS=[['#3be8ff','Turbo'],['#ff5d8f','Rubis'],['#ffd93d','Soleil'],['#7dff7a','Menthe']];

  function kart(i,col,name,ai){
    var start=T.N-8-Math.floor(i/2)*9,p=T.S[(start+T.N)%T.N],n=T.nor[(start+T.N)%T.N],side=(i%2?1:-1)*T.w*.22;
    start=(start+T.N)%T.N;
    return{i:i,x:p[0]+n[0]*side,y:p[1]+n[1]*side,a:Math.atan2(T.tan[start][1],T.tan[start][0]),vx:0,vy:0,sp:0,ti:start,lap:-1,prog:start-T.N,fin:0,
      col:col,name:name,ai:ai,boost:0,item:null,shield:0,spin:0,drift:0,dcharge:0,dside:0,laps:[],lapT0:0,best:0,place:i+1,cap:1,skill:1,lastPad:-99,roll:0}
  }
  function init(trackIdx,mode,myCol,lvl,me){
    T=build(TRK[trackIdx||0]);K=[];items=[];oil=[];FX=[];skid=[];tick=0;tn=trackIdx||0;
    var c0=COLS[myCol||0][0],others=COLS.filter(function(c,i){return i!==(myCol||0)}).map(function(c){return c[0]});
    if(mode==='bot'){
      K.push(kart(0,c0,'Toi',false));
      for(var i=1;i<4;i++){var k=kart(i,others[i-1],['Bolide','Fusée','Comète'][i-1],true);k.skill=[.86,.95,1.03][lvl==null?1:lvl]*(1-.03*(i-1));K.push(k)}
    }else{
      K.push(kart(me===2?1:0,c0,mode==='online'?'Toi':'Joueur 1',false));K.push(kart(me===2?0:1,others[0],mode==='online'?'Adversaire':'Joueur 2',false));
      K[0].i=0;K[1].i=1;
    }
    var p=K[0];cam.x=p.x;cam.y=p.y;cam.z=1;
    return K;
  }

  /* ---------- entrées ---------- */
  function kin(p){
    var k=E.keys,I=E.inp()[p]||{};
    var a=p?{l:k.ArrowLeft,r:k.ArrowRight,b:k.ArrowDown,u:k.Enter||k.k||k.l}:{l:k.a||k.q,r:k.d,b:k.s||k[' '],u:k.e||k.f};
    return{l:a.l||I.l,r:a.r||I.r,b:a.b||I.b,u:a.u||I.u};
  }

  /* ---------- physique d'un kart ---------- */
  var MAXS=7.2;
  function stepKart(c,inp){
    if(c.fin){c.sp*=.97;c.vx=Math.cos(c.a)*c.sp;c.vy=Math.sin(c.a)*c.sp;c.x+=c.vx;c.y+=c.vy;return}
    var near=nearest(T,c.x,c.y,c.ti),off=near.d>T.w*.5,far=near.d>T.w*.5+60;
    /* progression : on avance si l'indice augmente (en tenant compte du tour complet) */
    var d=near.i-c.ti;if(d<-T.N/2)d+=T.N;if(d>T.N/2)d-=T.N;
    if(Math.abs(d)<40){c.prog+=d;c.ti=near.i}
    var lapNow=Math.floor(c.prog/T.N);
    if(lapNow>c.lap){c.lap=lapNow;if(c.lap>=1){var lt=E.S.t-c.lapT0;c.laps.push(lt);if(!c.best||lt<c.best)c.best=lt;if(c===K[0]&&c.lap<LAPS)pop('Tour '+(c.lap+1)+'/'+LAPS,'#fff')}c.lapT0=E.S.t;
      if(c.lap>=LAPS){c.fin=E.S.t;if(c===K[0])E.sfx(880,.4,'triangle',.08,1320)}}
    if(c.spin>0){c.spin--;c.a+=.32;c.sp*=.93;c.x+=c.vx*.9;c.y+=c.vy*.9;c.vx*=.94;c.vy*=.94;return}
    var steer=(inp.r?1:0)-(inp.l?1:0),top=MAXS*c.cap*(c.boost>0?1.45:1)*(off?(far?.35:.55):1)*(T.ice&&!off?1.03:1);
    /* accélération automatique, frein / dérapage */
    var braking=inp.b&&!(c.sp>MAXS*.55&&steer);
    if(braking)c.sp-=.22;else c.sp+=c.boost>0?.32:.11;
    c.sp=Math.max(0,Math.min(top,c.sp));if(c.sp>top)c.sp*=.95;
    /* dérapage : frein + virage à bonne vitesse */
    var wantDrift=inp.b&&steer&&c.sp>MAXS*.55&&!off;
    if(wantDrift&&!c.drift){c.drift=1;c.dside=steer;c.dcharge=0;c.roll=steer*.15}
    if(c.drift){
      if(!wantDrift){if(c.dcharge>70){c.boost=Math.max(c.boost,c.dcharge>140?70:42);pop(c.dcharge>140?'Super turbo !':'Turbo !','#ffd93d',c);E.sfx(c.dcharge>140?700:520,.2,'square',.06,1400)}c.drift=0;c.dcharge=0;c.roll=0}
      else{c.dcharge++;var dsteer=c.dside*(.04+(steer===c.dside?.025:-.012));c.a+=dsteer*Math.min(1,c.sp/3);
        if(tick%2===0){var col=c.dcharge>140?'#ff7af2':c.dcharge>70?'#ffd93d':'rgba(255,255,255,.8)';spark(c.x-Math.cos(c.a)*14+Math.cos(c.a+Math.PI/2)*9,c.y-Math.sin(c.a)*14+Math.sin(c.a+Math.PI/2)*9,1,col,1.2);spark(c.x-Math.cos(c.a)*14-Math.cos(c.a+Math.PI/2)*9,c.y-Math.sin(c.a)*14-Math.sin(c.a+Math.PI/2)*9,1,col,1.2)}}
    }
    if(!c.drift)c.a+=steer*.052*Math.min(1,c.sp/2.2)*(T.ice?1.08:1);
    /* adhérence : la vitesse suit la direction du kart, moins vite en dérapage ou sur la glace */
    var grip=c.drift?.07:(T.ice?.09:.2);
    var tx=Math.cos(c.a)*c.sp,ty=Math.sin(c.a)*c.sp;
    c.vx+=(tx-c.vx)*grip;c.vy+=(ty-c.vy)*grip;
    c.x+=c.vx;c.y+=c.vy;
    if(c.boost>0){c.boost--;if(tick%2===0)FX.push({t:'f',x:c.x-Math.cos(c.a)*18,y:c.y-Math.sin(c.a)*18,vx:-Math.cos(c.a)*2,vy:-Math.sin(c.a)*2,l:14,m:14})}
    if(c.shield>0)c.shield--;
    if(off&&c.sp>2&&tick%3===0)spark(c.x,c.y,1,T.ice?'#fff':'#7a5a2a',1.5);
    if((c.drift||Math.abs(steer)&&c.sp>MAXS*.8)&&tick%2===0)skid.push([c.x-Math.cos(c.a)*10,c.y-Math.sin(c.a)*10,c.a]);
    if(skid.length>700)skid.splice(0,skid.length-700);
    /* bords du monde */
    if(c.x<T.box[0]){c.x=T.box[0];c.vx=Math.abs(c.vx)}if(c.x>T.box[2]){c.x=T.box[2];c.vx=-Math.abs(c.vx)}
    if(c.y<T.box[1]){c.y=T.box[1];c.vy=Math.abs(c.vy)}if(c.y>T.box[3]){c.y=T.box[3];c.vy=-Math.abs(c.vy)}
    /* plaques d'accélération */
    T.pads.forEach(function(pi){var p=T.S[pi];if((c.x-p[0])*(c.x-p[0])+(c.y-p[1])*(c.y-p[1])<44*44&&E.S.t-c.lastPad>40){c.lastPad=E.S.t;c.boost=Math.max(c.boost,50);if(c===K[0])E.sfx(500,.18,'square',.06,1300)}});
    /* boîtes d'objets */
    T.boxes.forEach(function(bi,n){var p=T.S[bi];[-1,0,1].forEach(function(o){var id=n*3+o+1,bx=p[0]+T.nor[bi][0]*o*T.w*.28,by=p[1]+T.nor[bi][1]*o*T.w*.28;
      if(items[id]>E.S.t)return;if((c.x-bx)*(c.x-bx)+(c.y-by)*(c.y-by)<30*30){items[id]=E.S.t+240;spark(bx,by,12,'#fff',3);
        if(!c.item){c.item=pickItem(c);if(c===K[0]){pop(ITEM[c.item].n+' !',ITEM[c.item].c);E.sfx(660,.12,'triangle',.05,990)}}}})});
    /* objets */
    if(inp.u&&!c.up&&c.item)useItem(c);c.up=!!inp.u;
    /* flaques d'huile */
    for(var j=oil.length-1;j>=0;j--){var o2=oil[j];if(o2.owner===c.i&&E.S.t-o2.t0<40)continue;
      if((c.x-o2.x)*(c.x-o2.x)+(c.y-o2.y)*(c.y-o2.y)<26*26){oil.splice(j,1);if(c.shield>0){c.shield=0;pop('Bouclier !','#4dabff',c)}else{c.spin=45;c.drift=0;if(c===K[0]){pop('Glissade !','#ff7a1a');E.sfx(200,.4,'sawtooth',.06,80)}}}}
  }
  var ITEM={turbo:{n:'Turbo',c:'#ffd93d',ic:'⚡'},oil:{n:'Flaque',c:'#b48cff',ic:'💧'},shield:{n:'Bouclier',c:'#4dabff',ic:'🛡'},triple:{n:'Triple turbo',c:'#ff7a1a',ic:'🔥'}};
  function pickItem(c){
    var r=Math.random();
    if(c.place>=3)return r<.35?'triple':r<.75?'turbo':'shield';
    if(c.place===1)return r<.55?'oil':r<.85?'shield':'turbo';
    return r<.4?'turbo':r<.7?'oil':'shield';
  }
  function useItem(c){
    var it=c.item;
    if(it==='turbo'){c.boost=Math.max(c.boost,60);c.item=null}
    else if(it==='triple'){c.boost=Math.max(c.boost,60);c.item='turbo'}
    else if(it==='oil'){oil.push({x:c.x-Math.cos(c.a)*28,y:c.y-Math.sin(c.a)*28,owner:c.i,t0:E.S.t});c.item=null}
    else if(it==='shield'){c.shield=600;c.item=null}
    if(c===K[0])E.sfx(it==='oil'?180:600,.15,'square',.05,it==='oil'?90:1200);
  }

  /* ---------- ordinateur ---------- */
  function ai(c){
    var look=12+Math.round(c.sp*2.2),j=(c.ti+look)%T.N,tg=T.S[j],nr=T.nor[j];
    /* ligne de course : on coupe un peu les virages */
    var cv=T.curv[(c.ti+look+6)%T.N],sideOff=((c.i*37)%3-1)*T.w*.12;
    var tx=tg[0]+nr[0]*sideOff,ty=tg[1]+nr[1]*sideOff,da=Math.atan2(ty-c.y,tx-c.x)-c.a;
    while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
    var k={l:da<-.06,r:da>.06,b:false,u:false};
    var lim=MAXS*c.skill*Math.max(.5,1-cv*.9);if(c.sp>lim+.6&&Math.abs(da)>.25)k.b=true;
    c.cap=c.skill;
    if(c.item){if(c.item==='oil'&&K.some(function(o){return o!==c&&o.prog<c.prog&&c.prog-o.prog<40}))k.u=true;
      else if((c.item==='turbo'||c.item==='triple')&&cv<.15)k.u=true;else if(c.item==='shield')k.u=true}
    return k;
  }

  /* ---------- boucle ---------- */
  function places(){
    var arr=K.slice().sort(function(a,b){if(a.fin&&b.fin)return a.fin-b.fin;if(a.fin)return -1;if(b.fin)return 1;return b.prog-a.prog});
    arr.forEach(function(c,i){c.place=i+1});
  }
  function collide(){
    for(var i=0;i<K.length;i++)for(var j=i+1;j<K.length;j++){var a=K[i],b=K[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d<24&&d>0){var o=(24-d)/2,nx=dx/d,ny=dy/d;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;var rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
        if(rv<0){a.vx+=nx*rv*.6;a.vy+=ny*rv*.6;b.vx-=nx*rv*.6;b.vy-=ny*rv*.6;a.sp*=.93;b.sp*=.93;if(tick%6===0){spark((a.x+b.x)/2,(a.y+b.y)/2,6,'#ffd93d',3);E.sfx(140,.08,'square',.06,70)}}}}
  }
  function step(mode){
    tick++;
    if(mode==='online'){
      var m=K[0],q=K[1],o=E.opp();
      stepKart(m,m.ai?ai(m):kin(0));
      if(o){q.x+=(o.x-q.x)*.35;q.y+=(o.y-q.y)*.35;q.a=o.a;q.prog=o.prog;q.lap=o.lap;q.fin=o.fin;q.boost=o.bo||0;q.spin=o.sp||0;q.shield=o.sh||0;q.col=o.col||q.col;q.ti=nearest(T,q.x,q.y,q.ti).i;
        (o.oil||[]).forEach(function(z){var id=z[2];if(!oil.some(function(w){return w.id===id})&&!(q.usedOil||{})[id]){(q.usedOil=q.usedOil||{})[id]=1;oil.push({x:z[0],y:z[1],owner:1,t0:E.S.t,id:id})}})}
      collide();places();
      E.send({x:Math.round(m.x),y:Math.round(m.y),a:+m.a.toFixed(3),prog:m.prog,lap:m.lap,fin:m.fin,bo:m.boost,sp:m.spin,sh:m.shield,col:m.col,
        oil:oil.filter(function(z){return z.owner===0}).slice(-4).map(function(z){z.id=z.id||(m.i+'-'+z.t0);return[Math.round(z.x),Math.round(z.y),z.id]})});
      if(m.fin&&(!q.fin||m.fin<=q.fin))E.finish(1);else if(q.fin&&!m.fin)E.finish(2);
    }else{
      K.forEach(function(c,i){stepKart(c,c.ai?ai(c):kin(i))});
      collide();places();
      var me=K[0];
      if(mode==='local'){if(K[0].fin||K[1].fin)E.finish(K[0].fin&&(!K[1].fin||K[0].fin<=K[1].fin)?1:2)}
      else if(me.fin||K.slice(1).every(function(c){return c.fin})){E.finish(me.fin&&me.place===1?1:2)}
    }
    stepFx();
  }
  function stepFx(){for(var i=FX.length-1;i>=0;i--){var x=FX[i];x.l--;if(x.vx!=null){x.x+=x.vx;x.y+=x.vy;x.vx*=.94;x.vy*=.94}if(x.t==='t')x.y-=.4;if(x.l<=0)FX.splice(i,1)}}
  function spark(x,y,n,c,sp){for(var i=0;i<n;i++){var a=Math.random()*6.28,v=(sp||2)*(.3+Math.random());FX.push({t:'p',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:16+Math.random()*10,m:26,c:c})}}
  function pop(s,c,k){FX.push({t:'t',s:s,c:c||'#fff',x:k?k.x:null,y:k?k.y-30:null,l:60,m:60})}

  /* ---------- dessin ---------- */
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  function camera(mode){
    var tg=mode==='local'?K.slice(0,2):[K[0]],x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    tg.forEach(function(c){x0=Math.min(x0,c.x);y0=Math.min(y0,c.y);x1=Math.max(x1,c.x);y1=Math.max(y1,c.y)});
    var me=K[0],ahead=mode==='local'?0:28;
    var tx=(x0+x1)/2+(mode==='local'?0:Math.cos(me.a)*me.sp*ahead/MAXS*3),ty=(y0+y1)/2+(mode==='local'?0:Math.sin(me.a)*me.sp*ahead/MAXS*3);
    var z=mode==='local'?Math.max(.38,Math.min(1,Math.min(W/(x1-x0+380),H/(y1-y0+300)))):1.05-me.sp/MAXS*.2;
    cam.x+=(tx-cam.x)*.12;cam.y+=(ty-cam.y)*.12;cam.z+=(z-cam.z)*.06;
  }
  function trackPath(g,off){var S=T.S,n=T.nor;g.beginPath();for(var i=0;i<=T.N;i++){var j=i%T.N,x=S[j][0]+n[j][0]*off,y=S[j][1]+n[j][1]*off;if(i)g.lineTo(x,y);else g.moveTo(x,y)}g.closePath()}
  function drawWorld(g){
    var gr=T.grass;g.fillStyle=gr[0];g.fillRect(T.box[0]-400,T.box[1]-400,T.box[2]-T.box[0]+800,T.box[3]-T.box[1]+800);
    g.fillStyle=gr[1];for(var y=T.box[1]-400;y<T.box[3]+400;y+=80)g.fillRect(T.box[0]-400,y,T.box[2]-T.box[0]+800,40);
    /* piste : bordure, asphalte, ligne centrale */
    g.lineJoin='round';g.lineCap='round';
    g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=T.w+34;trackPath(g,0);g.stroke();
    g.strokeStyle=T.edge[1];g.lineWidth=T.w+16;trackPath(g,0);g.stroke();
    g.strokeStyle=T.edge[0];g.lineWidth=T.w+16;g.setLineDash([26,26]);trackPath(g,0);g.stroke();g.setLineDash([]);
    g.strokeStyle=T.road;g.lineWidth=T.w;trackPath(g,0);g.stroke();
    g.strokeStyle='rgba(255,255,255,.05)';g.lineWidth=T.w*.55;trackPath(g,0);g.stroke();
    g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;g.setLineDash([24,30]);trackPath(g,0);g.stroke();g.setLineDash([]);
    /* traces de pneus */
    g.fillStyle='rgba(0,0,0,.18)';skid.forEach(function(s){g.save();g.translate(s[0],s[1]);g.rotate(s[2]);g.fillRect(-3,-11,6,4);g.fillRect(-3,7,6,4);g.restore()});
    /* ligne d'arrivée */
    var s0=T.S[0],t0=T.tan[0],n0=T.nor[0];g.save();g.translate(s0[0],s0[1]);g.rotate(Math.atan2(t0[1],t0[0]));
    for(var r=0;r<2;r++)for(var k=-6;k<6;k++){g.fillStyle=(r+k)%2?'#fff':'#111';g.fillRect(r*9-9,k*T.w/12,9,T.w/12)}g.restore();
    /* plaques d'accélération */
    T.pads.forEach(function(pi){var p=T.S[pi],t=T.tan[pi];g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(t[1],t[0]));g.globalAlpha=.75+.25*Math.sin(tick/6);
      g.fillStyle='#ffd93d';rr(g,-26,-22,52,44,8);g.fill();g.fillStyle='#ff7a1a';[-12,4].forEach(function(o){g.beginPath();g.moveTo(o,-14);g.lineTo(o+12,0);g.lineTo(o,14);g.lineTo(o+5,0);g.closePath();g.fill()});g.restore()});g.globalAlpha=1;
    /* boîtes d'objets */
    T.boxes.forEach(function(bi,n){var p=T.S[bi];[-1,0,1].forEach(function(o){var id=n*3+o+1;if(items[id]>E.S.t)return;var bx=p[0]+T.nor[bi][0]*o*T.w*.28,by=p[1]+T.nor[bi][1]*o*T.w*.28,b=Math.sin(tick/10+id)*3;
      g.save();g.translate(bx,by+b);g.rotate(tick/40+id);var hue=(tick*3+id*40)%360;g.fillStyle='hsla('+hue+',90%,65%,.9)';rr(g,-13,-13,26,26,6);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.rotate(-(tick/40+id));g.fillStyle='#fff';g.font='800 16px "Inter Tight",sans-serif';g.textAlign='center';g.fillText('?',0,6);g.restore()})});
    oil.forEach(function(o){g.fillStyle='rgba(60,20,90,.85)';g.beginPath();g.ellipse(o.x,o.y,20,14,0,0,7);g.fill();g.fillStyle='rgba(180,140,255,.5)';g.beginPath();g.ellipse(o.x-5,o.y-4,6,3,0,0,7);g.fill()});
    /* décor */
    T.deco.forEach(function(d){var x=d[0],y=d[1],s=d[2];g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(x+5,y+6,s,s*.6,0,0,7);g.fill();
      if(T.dt==='cactus'){g.fillStyle='#3e8e41';rr(g,x-5,y-s*1.6,10,s*1.6,5);g.fill();rr(g,x-14,y-s*1.1,6,s*.7,3);g.fill();rr(g,x+8,y-s*1.3,6,s*.8,3);g.fill()}
      else if(T.dt==='pine'){g.fillStyle='#2e6b4a';g.beginPath();g.moveTo(x,y-s*2);g.lineTo(x+s,y);g.lineTo(x-s,y);g.closePath();g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(x,y-s*2);g.lineTo(x+s*.4,y-s*1.2);g.lineTo(x-s*.4,y-s*1.2);g.closePath();g.fill()}
      else{g.fillStyle='#2b7a3a';g.beginPath();g.arc(x,y,s,0,7);g.fill();g.fillStyle='#3fae55';g.beginPath();g.arc(x-s*.25,y-s*.25,s*.6,0,7);g.fill()}});
  }
  function drawKart(g,c){
    g.save();g.translate(c.x,c.y);
    g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(3,5,19,12,c.a,0,7);g.fill();
    g.rotate(c.a+(c.drift?c.dside*.25:0));
    if(c.shield>0){g.strokeStyle='rgba(77,171,255,'+(.5+.3*Math.sin(tick/4))+')';g.lineWidth=3;g.beginPath();g.arc(0,0,24,0,7);g.stroke()}
    g.fillStyle='#16161e';[[-10,-12],[-10,8],[8,-12],[8,8]].forEach(function(w){rr(g,w[0]-5,w[1],10,5,2);g.fill()});
    g.fillStyle=c.col;rr(g,-16,-9,32,18,7);g.fill();
    g.fillStyle='rgba(255,255,255,.35)';rr(g,-13,-7,22,4,2);g.fill();
    g.fillStyle='rgba(0,0,0,.25)';rr(g,-16,4,32,5,3);g.fill();
    g.fillStyle='#fff';rr(g,10,-7,7,14,3);g.fill();
    /* pilote */
    g.fillStyle='#222';g.beginPath();g.arc(-3,0,7.5,0,7);g.fill();g.fillStyle=c.col;g.beginPath();g.arc(-3,0,6.5,0,7);g.fill();
    g.fillStyle='#10152e';rr(g,-1,-4,5,8,2);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(1,-3,1.5,5);
    if(c.boost>0){g.fillStyle='#ff9a1a';g.beginPath();g.moveTo(-16,-4);g.lineTo(-30-Math.random()*10,0);g.lineTo(-16,4);g.fill();g.fillStyle='#ffe066';g.beginPath();g.moveTo(-16,-2);g.lineTo(-24-Math.random()*6,0);g.lineTo(-16,2);g.fill()}
    g.restore();
    if(c!==K[0]||E.mode()==='local'){g.fillStyle='#fff';g.font='700 11px "Inter Tight",sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.5)';g.strokeText(c.name,c.x,c.y-24);g.fillText(c.name,c.x,c.y-24)}
  }
  function minimap(g){
    var b=T.box,mw=120,mh=mw*(b[3]-b[1])/(b[2]-b[0]),x=W-mw-10,y=H-mh-10,s=mw/(b[2]-b[0]);
    if(mh>110){mh=110;s=mh/(b[3]-b[1]);mw=(b[2]-b[0])*s;x=W-mw-10;y=H-mh-10}
    g.fillStyle='rgba(10,6,32,.55)';rr(g,x-6,y-6,mw+12,mh+12,10);g.fill();
    g.save();g.translate(x,y);g.scale(s,s);g.translate(-b[0],-b[1]);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=T.w*.45;g.lineJoin='round';trackPath(g,0);g.stroke();g.restore();
    K.slice().reverse().forEach(function(c){g.fillStyle=c.col;g.beginPath();g.arc(x+(c.x-b[0])*s,y+(c.y-b[1])*s,c===K[0]?4.5:3.5,0,7);g.fill();if(c===K[0]){g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke()}});
  }
  function fmt(fr){var s=fr/60;return Math.floor(s/60)+':'+('0'+(s%60).toFixed(2)).slice(-5)}
  function hud(g,mode){
    var me=K[0],ord=['1er','2e','3e','4e'];
    /* place */
    g.textAlign='left';g.fillStyle='rgba(10,6,32,.6)';rr(g,10,10,116,64,14);g.fill();
    g.fillStyle=me.place===1?'#ffd93d':'#fff';g.font='900 38px "Inter Tight",sans-serif';g.fillText(ord[me.place-1]||'',20,52);
    g.font='700 12px "Inter Tight",sans-serif';g.fillStyle='rgba(255,255,255,.85)';g.fillText('Tour '+Math.min(LAPS,Math.max(1,me.lap+1))+'/'+LAPS,20,68);
    /* temps */
    var cur=E.S.cd>0?0:E.S.t-(E.S.cdEnd||0);
    g.fillStyle='rgba(10,6,32,.6)';rr(g,134,10,128,40,12);g.fill();g.fillStyle='#fff';g.font='700 15px ui-monospace,monospace';g.fillText(fmt(Math.max(0,me.fin?me.fin-(E.S.cdEnd||0):cur)),146,36);
    /* objet */
    g.fillStyle='rgba(10,6,32,.6)';rr(g,W/2-30,10,60,60,14);g.fill();g.strokeStyle=me.item?ITEM[me.item].c:'rgba(255,255,255,.25)';g.lineWidth=3;rr(g,W/2-30,10,60,60,14);g.stroke();
    if(me.item){g.font='30px sans-serif';g.textAlign='center';g.fillText(ITEM[me.item].ic,W/2,52)}
    /* classement */
    if(mode==='bot'){var arr=K.slice().sort(function(a,b){return a.place-b.place});
      arr.forEach(function(c,i){var y=88+i*20;g.fillStyle=c===me?'rgba(255,255,255,.9)':'rgba(10,6,32,.55)';rr(g,10,y,116,17,8);g.fill();g.fillStyle=c.col;g.beginPath();g.arc(21,y+8.5,5,0,7);g.fill();g.fillStyle=c===me?'#10152e':'#fff';g.textAlign='left';g.font='700 11px "Inter Tight",sans-serif';g.fillText((i+1)+'. '+c.name,31,y+12.5)})}
    /* compteur de vitesse et jauge de dérapage */
    g.fillStyle='rgba(10,6,32,.6)';rr(g,10,H-46,150,36,12);g.fill();g.fillStyle='#fff';g.textAlign='left';g.font='800 16px "Inter Tight",sans-serif';g.fillText(Math.round(Math.hypot(me.vx,me.vy)*22)+' km/h',20,H-22);
    if(me.drift){var dc=Math.min(1,me.dcharge/140);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(96,H-30,56,8);g.fillStyle=me.dcharge>140?'#ff7af2':me.dcharge>70?'#ffd93d':'#fff';g.fillRect(96,H-30,56*dc,8)}
    minimap(g);
  }
  function draw(g,mode){
    if(!K.length)return;
    camera(mode);
    g.save();
    if(E.S.shake>.5)g.translate((Math.random()-.5)*E.S.shake,(Math.random()-.5)*E.S.shake);
    g.translate(W/2,H/2);g.scale(cam.z,cam.z);g.translate(-cam.x,-cam.y);
    drawWorld(g);
    K.slice().sort(function(a,b){return a.y-b.y}).forEach(function(c){drawKart(g,c)});
    FX.forEach(function(x){var a=Math.max(0,x.l/x.m);
      if(x.t==='p'){g.globalAlpha=a;g.fillStyle=x.c;g.beginPath();g.arc(x.x,x.y,2.5,0,7);g.fill()}
      else if(x.t==='f'){g.globalAlpha=a;g.fillStyle=a>.5?'#ffe066':'#ff7a1a';g.beginPath();g.arc(x.x,x.y,5*a+2,0,7);g.fill()}
      else if(x.t==='t'&&x.x!=null){g.globalAlpha=Math.min(1,a*2);g.fillStyle=x.c;g.font='800 16px "Inter Tight",sans-serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.5)';g.strokeText(x.s,x.x,x.y);g.fillText(x.s,x.x,x.y)}
      g.globalAlpha=1});
    g.restore();
    FX.forEach(function(x){if(x.t==='t'&&x.x==null){var a=Math.max(0,x.l/x.m);g.globalAlpha=Math.min(1,a*2);g.fillStyle=x.c;g.font='900 30px "Inter Tight",sans-serif';g.textAlign='center';g.lineWidth=6;g.strokeStyle='rgba(0,0,0,.5)';g.strokeText(x.s,W/2,H*.34+(1-a)*-20);g.fillText(x.s,W/2,H*.34+(1-a)*-20);g.globalAlpha=1}});
    hud(g,mode);
    g.textAlign='center';
    if(E.S.cd>0){var n=Math.ceil(E.S.cd/60);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,0,W,H);
      /* feux de départ */
      for(var i=0;i<3;i++){g.fillStyle='#111';g.beginPath();g.arc(W/2-50+i*50,H/2-10,20,0,7);g.fill();g.fillStyle=i<4-n?'#ff3b3b':'#401010';g.beginPath();g.arc(W/2-50+i*50,H/2-10,15,0,7);g.fill()}
      g.fillStyle='#fff';g.font='800 22px "Inter Tight",sans-serif';g.fillText('Accélération automatique · ■ pour freiner ou déraper',W/2,H/2+50);
      if(E.S.cd===179||E.S.cd===119||E.S.cd===59)E.sfx(440,.15,'square',.06)}
    else if(E.S.t<(E.S.cdEnd||0)+45&&!E.S.over){if(E.S.t===(E.S.cdEnd||0)+1)E.sfx(880,.3,'square',.07);g.fillStyle='#7dff7a';g.font='900 64px "Inter Tight",sans-serif';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.4)';g.strokeText('GO !',W/2,H/2);g.fillText('GO !',W/2,H/2)}
    if(E.S.over){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,W,H);
      var me=K[0],title=mode==='local'?'JOUEUR '+E.S.over+' GAGNE !':mode==='bot'?(['1re place !','2e place','3e place','4e place'][me.place-1]||''):(E.S.over===1?'VICTOIRE !':'DÉFAITE');
      g.fillStyle=me.place===1||E.S.over===1?'#ffd93d':'#fff';g.font='900 46px "Inter Tight",sans-serif';g.fillText(title,W/2,H/2-30);
      g.font='600 15px "Inter Tight",sans-serif';g.fillStyle='#fff';
      if(me.fin)g.fillText('Temps : '+fmt(me.fin-(E.S.cdEnd||0))+(me.best?'  ·  meilleur tour : '+fmt(me.best):''),W/2,H/2+4);
      if(E.S.rec)g.fillText('🏆 Nouveau record sur ce circuit !',W/2,H/2+28);else if(E.S.best)g.fillText('Record : '+E.S.best.toFixed(2)+' s',W/2,H/2+28)}
  }

  return{TRK:TRK,init:init,step:step,draw:draw,K:function(){return K},
    pad:function(p,label,two){var b=function(k,t,l,c){return '<button data-p="'+p+'" data-k="'+k+'" aria-label="'+l+'"'+(c?' class="'+c+'"':'')+'>'+t+'</button>'};
      return '<div class="arPad'+(two?' two':'')+'">'+(two?'<small>'+label+'</small>':'')+'<div class="crG">'+b('l','◀','Gauche')+b('r','▶','Droite')+'</div><div class="crG">'+b('b','■','Freiner ou déraper','h')+b('u','★','Objet','x')+'</div></div>'},
    _dbg:{T:function(){return T},nearest:nearest}};
};
var css=document.createElement('style');css.textContent='.crG{display:flex;gap:8px;--b:clamp(56px,15vw,70px)}.arPad.two .crG{--b:clamp(44px,11vw,56px)}';document.head.appendChild(css);
})();
