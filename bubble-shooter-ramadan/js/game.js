/* Bubble Shooter Ramadan — seluruh logika game.
   Titik edit utama dijelaskan di README.md (cari: COLORS, POWERS,
   totalRowsFor, BOMB_BLAST, BUBBLE_FILL, JIG). */
'use strict';
/* ================= Setup ================= */
var canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
var W=0,H=0,VW=0,VH=0,stageX=0,DPR=1,COLS=10,R=20,rowH=34,TOP=94,OX=5;
var launcher={x:0,y:0},dangerY=0;
var COLORS=[
 {name:'merah', main:'#f5334f',light:'#ff97a2',dark:'#cf1534',edge:'#8e0d22'},
 {name:'biru',  main:'#1f93f5',light:'#8ed6ff',dark:'#0f62c4',edge:'#0a4488'},
 {name:'hijau', main:'#35c759',light:'#a4f3ac',dark:'#16913c',edge:'#0c6428'},
 {name:'kuning',main:'#ffd21c',light:'#fff4a0',dark:'#f0aa00',edge:'#a86b00'},
 {name:'ungu',  main:'#a356ea',light:'#dfb8ff',dark:'#7027c6',edge:'#4d1690'},
 {name:'oranye',main:'#ff7a1a',light:'#ffc08a',dark:'#dd5200',edge:'#9a3600'}
];
var POWERS=[
 {id:'fire', label:'API', img:'assets/ui/fire.webp', price:60, sub:'Tembus ke atas', desc:'Membakar semua bubble di jalur tembakannya — tembus sampai ke atas!'},
 {id:'bomb', label:'BOM', img:'assets/ui/bomb.webp', price:40, sub:'Ledakkan 5–7', desc:'Menghancurkan 5–7 bubble dalam lingkaran ledakan, plus bubble lepas yang ikut jatuh — totalnya bisa 5–10!'}
];
var DISPLAY_FONT="Fredoka,'Baloo 2','Arial Rounded MT Bold','Trebuchet MS',sans-serif";

/* ================= State ================= */
var grid=[],parityBase=0,score=0,best=+(localStorage.getItem('bsr_best')||0);
var current=null,next=null,projectile=null,aimAngle=0,aiming=false,pointerIn=false;
var playing=false,paused=false,over=false,combo=0,shotsLeft=8,shake=0,gridAnimY=0;
var particles=[],falling=[],floaters=[],rings=[],starsBg=[];
var inventory={},nextMilestone=1000,milestoneFlip=false,boyMood='idle',boyMoodT=0,spawnPop=0;
/* Finite run: a fixed total of rows enters, then no more rows ever.
   Win = board empty AND no rows left to enter. Winning quietly makes the
   next run harder; losing retries the same difficulty. Progress persists. */
var loopLevel=Math.max(1,+(localStorage.getItem('bsr_loop')||1));
var totalRows=15,rowsLeftToSpawn=10,rowsSpawned=5,won=false,completedLoop=1;
var INITIAL_ROWS=5;
/* Coins are a separate currency from score: earned by playing, spent on
   power-ups, kept across runs. A brand-new player starts with 60. */
var coins=localStorage.getItem('bsr_coins')===null?60:+(localStorage.getItem('bsr_coins')||0);
var runCoins=0,shopOpen=false,coinFx=[];
var COIN_ICON='<img src="assets/ui/coin.webp" alt="">';
/* Api/Bom yang dibeli dengan koin dan belum ditembakkan. Tetap milik pemain
   lintas permainan, sedangkan stok gratis selalu mulai lagi dari 1. */
var FREE_STOCK={fire:1,bomb:1},owned={fire:0,bomb:0};
try{(function(o){for(var id in owned)owned[id]=Math.max(0,Math.floor(+o[id])||0);})(JSON.parse(localStorage.getItem('bsr_stock'))||{});}catch(e){}
function saveOwned(){localStorage.setItem('bsr_stock',JSON.stringify(owned));}
function startStock(id){return FREE_STOCK[id]+owned[id];}
var soundOn=localStorage.getItem('bsr_sound')!=='0',musicOn=localStorage.getItem('bsr_music')!=='0';
var sprites={};

function totalRowsFor(loop){return Math.min(24,15+(loop-1));}
function winBonusFor(loop){return 100+(loop-1)*25;}
function startColorsFor(loop){return loop>=2?5:4;}
function phaseIndex(){
  var f=totalRows?rowsSpawned/totalRows:0;
  return f>=0.8?2:f>=0.53?1:0;
}
function activeColorCount(){return Math.min(6,startColorsFor(loopLevel)+phaseIndex());}
function shotsPerRow(){
  var base=[7,6,5][phaseIndex()];
  return Math.max(4,base-(loopLevel-1));
}
function boardBubbleCount(){
  var n=0;for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++)if(grid[r][c]!==null)n++;
  return n;
}
function runProgress(){
  var perRow=Math.max(1,COLS-0.5);
  var remaining=boardBubbleCount()+rowsLeftToSpawn*perRow;
  return Math.max(0,Math.min(100,Math.round((1-remaining/(totalRows*perRow))*100)));
}
function rowsRemainingTotal(){return Math.min(totalRows,rowsLeftToSpawn+grid.length);}
function offsetOf(r){return (r+parityBase)%2;}
function colsOf(r){return offsetOf(r)?COLS-1:COLS;}
function cellX(r,c){return OX+R+c*2*R+offsetOf(r)*R;}
function cellY(r){return TOP+R+r*rowH+gridAnimY;}
function inGrid(r,c){return r>=0&&r<grid.length&&c>=0&&c<colsOf(r);}
function neighbors(r,c){
  var d=offsetOf(r)?[[-1,0],[-1,1],[0,-1],[0,1],[1,0],[1,1]]:[[-1,-1],[-1,0],[0,-1],[0,1],[1,-1],[1,0]];
  var out=[];for(var i=0;i<d.length;i++){var nr=r+d[i][0],nc=c+d[i][1];if(inGrid(nr,nc))out.push([nr,nc]);}return out;
}
function ensureRow(r){while(grid.length<=r){var row=[];for(var c=0;c<colsOf(grid.length);c++)row.push(null);grid.push(row);}}
function presentColors(){
  /* Colours still surviving on the board. Colour 0 (merah) is a real
     colour, so test against null explicitly — a truthiness check here
     silently dropped red from the pool, which left red-only endgames
     drawing dead colours that could never be matched. */
  var seen={},out=[];
  for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++){var b=grid[r][c];if(b!==null&&b!==undefined&&!seen[b]){seen[b]=1;out.push(b);}}
  return out.length?out:[0,1,2,3];
}
function randomBubbleColor(){
  /* Always load a colour that is still on the board, so the last bubbles
     can always be matched and the run can always be finished. */
  var pool=presentColors();
  return pool[Math.floor(Math.random()*pool.length)];
}
function sanitizeQueue(){
  /* Re-roll any queued bubble whose colour just left the board (pop,
     drop, Api or Bom wiping out a colour, a fresh wave after a clear,
     or a swap), so current/next always match a surviving colour —
     above all in the endgame, once the last row has entered and no
     new row can bring the colour back. Specials are exempt: Api/Bom
     do not need a colour match. Runs in afterShot() before the next
     shot can be taken, and on swap. */
  if(boardEmpty())return;
  var present=presentColors();
  if(current&&!current.special&&present.indexOf(current.color)<0)current.color=randomBubbleColor();
  if(next&&!next.special&&present.indexOf(next.color)<0)next.color=randomBubbleColor();
}
function newBubble(){return {color:randomBubbleColor(),special:null};}

/* ================= Jiggly bubbles (Matter.js visual physics) =================
   The grid stays authoritative: logical positions, the aim ghost's snap
   cell, match-3 pops, drops, new rows, the danger line and win/lose all
   read the grid exactly as before. Matter.js only moves the *drawing* of
   each bubble: every grid bubble gets a round body tethered by a soft
   spring constraint to its home cell. A shot landing fires an impulse
   along the shot direction; neighbours get smaller, delayed impulses
   radiating outward, so a ripple runs through the cluster and decays
   until every bubble settles back exactly on its cell (idle bubbles are
   snapped home and put to sleep — no drift, no idle jitter).
   Matter.js 0.19.0 is vendored at js/matter.min.js (no CDN). If it
   ever fails to load, a small built-in spring integrator with the same
   impulses takes over so the game — jiggle included — still runs. */
var JIG={engine:null,world:null,bodies:{},pending:[],time:0,acc:0,
  usingMatter:false,lastMax:0,peak:0,lastFireJiggle:0,
  motion:(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)?0.35:1};
var MatterLib=(typeof window!=='undefined'&&window.Matter)||null;
function initJiggle(){
  if(MatterLib&&MatterLib.Engine&&MatterLib.Bodies&&MatterLib.Constraint){
    JIG.engine=MatterLib.Engine.create({enableSleeping:true});
    JIG.engine.gravity.y=0; /* grid bubbles are spring-held, not falling */
    JIG.world=JIG.engine.world;
    JIG.usingMatter=true;
  }
}
initJiggle();
function jiggleKey(r,c){return r+','+c;}
function jiggleEntry(r,c){return JIG.bodies[jiggleKey(r,c)]||null;}
function jiggleWake(e){if(JIG.usingMatter)MatterLib.Sleeping.set(e.body,false);}
function jiggleSpeed(e){
  if(JIG.usingMatter){var v=MatterLib.Body.getVelocity(e.body);return Math.hypot(v.x,v.y)*60;}
  return Math.hypot(e.body.velocity.x,e.body.velocity.y);
}
function jiggleAddVelocity(e,vx,vy){
  jiggleWake(e);
  if(JIG.usingMatter){
    var v=MatterLib.Body.getVelocity(e.body);
    MatterLib.Body.setVelocity(e.body,{x:v.x+vx/60,y:v.y+vy/60});
  }else{e.body.velocity.x+=vx;e.body.velocity.y+=vy;}
}
function jiggleSetPosition(e,x,y){
  if(JIG.usingMatter)MatterLib.Body.setPosition(e.body,{x:x,y:y});
  else{e.body.position.x=x;e.body.position.y=y;}
}
function jiggleStop(e){
  if(JIG.usingMatter){
    MatterLib.Body.setVelocity(e.body,{x:0,y:0});
    MatterLib.Body.setAngularVelocity(e.body,0);
    MatterLib.Sleeping.set(e.body,true);
  }else{e.body.velocity.x=0;e.body.velocity.y=0;}
}
function createJiggleEntry(r,c,color){
  var hx=cellX(r,c),hy=cellY(r),body,con=null;
  if(JIG.usingMatter){
    /* physics radius a touch smaller than the drawing so neighbours only
       collide once the ripple actually pushes them together */
    body=MatterLib.Bodies.circle(hx,hy,R*0.9,{
      frictionAir:0.028,friction:0,restitution:0.55,slop:0.01,
      inertia:Infinity,sleepThreshold:24,
      collisionFilter:{category:0x1,mask:0x1}});
    con=MatterLib.Constraint.create({pointA:{x:hx,y:hy},bodyB:body,
      pointB:{x:0,y:0},stiffness:0.015,damping:0,length:0});
    MatterLib.Composite.add(JIG.world,[body,con]);
    MatterLib.Sleeping.set(body,true);
  }else{
    body={position:{x:hx,y:hy},velocity:{x:0,y:0}};
  }
  var e={r:r,c:c,color:color,body:body,con:con,homeX:hx,homeY:hy,radius:R,
    squashAmp:0,squashAngle:0,squashStart:-9};
  JIG.bodies[jiggleKey(r,c)]=e;
  return e;
}
function removeJiggleEntry(key){
  var e=JIG.bodies[key];if(!e)return;
  if(JIG.usingMatter)MatterLib.Composite.remove(JIG.world,e.con?[e.body,e.con]:e.body);
  delete JIG.bodies[key];
}
function clearGridJiggle(){
  for(var key in JIG.bodies)removeJiggleEntry(key);
  JIG.pending=[];JIG.lastMax=0;
}
function clearJiggle(){
  clearGridJiggle();
  falling.forEach(function(f){removeFallingBody(f);});
}
/* Reconcile physics bodies with the authoritative grid: create bodies for
   new bubbles, retarget springs when a home cell moves (new row sliding
   down, resize), drop bodies whose bubble popped or fell. */
function syncJiggle(){
  var seen={};
  for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++){
    var v=grid[r][c];if(v===null)continue;
    var key=jiggleKey(r,c);seen[key]=1;
    var hx=cellX(r,c),hy=cellY(r),e=JIG.bodies[key];
    if(e&&Math.abs(e.radius-R)>2.5){removeJiggleEntry(key);e=null;}
    if(!e)e=createJiggleEntry(r,c,v);
    e.r=r;e.c=c;e.color=v;
    var moved=Math.hypot(hx-e.homeX,hy-e.homeY);
    e.homeX=hx;e.homeY=hy;
    if(e.con){e.con.pointA.x=hx;e.con.pointA.y=hy;}
    var off=Math.hypot(e.body.position.x-hx,e.body.position.y-hy);
    if(off>R*3.2){jiggleSetPosition(e,hx,hy);jiggleStop(e);} /* teleport: resize */
    else if(moved>0.6)jiggleWake(e); /* home sliding (new row): follow it */
  }
  for(var k in JIG.bodies)if(!seen[k])removeJiggleEntry(k);
}
/* A new row pushes every bubble one row down: shift the body map with it
   so each body (and any ripple still travelling) stays with its bubble. */
function shiftJiggleRows(){
  var nb={};
  for(var key in JIG.bodies){var e=JIG.bodies[key];e.r+=1;nb[jiggleKey(e.r,e.c)]=e;}
  JIG.bodies=nb;
  JIG.pending.forEach(function(p){
    var parts=p.key.split(',');p.key=(+parts[0]+1)+','+parts[1];
  });
}
/* Fire a jelly ripple from (cx,cy): the struck bubble takes the impulse
   along the shot direction, neighbours get radially fading impulses
   delayed by distance so the wave visibly travels through the cluster. */
function triggerJiggle(cx,cy,dirX,dirY,speed,strength,exclude){
  if(!strength)return;
  syncJiggle();
  JIG.peak=0;
  var dl=Math.hypot(dirX,dirY)||1;dirX/=dl;dirY/=dl;
  var base=speed*strength*JIG.motion;
  for(var key in JIG.bodies){
    if(exclude&&exclude[key])continue;
    var e=JIG.bodies[key];
    var dx=e.homeX-cx,dy=e.homeY-cy,dist=Math.hypot(dx,dy);
    if(dist>R*4.8)continue;
    var fall=Math.exp(-dist/(R*2.05)),vx,vy,squash;
    if(dist<R*0.65){
      vx=dirX*base;vy=dirY*base;squash=0.3*strength*JIG.motion;
    }else{
      var mag=base*0.86*fall;
      vx=(dx/dist*0.74+dirX*0.52)*mag;
      vy=(dy/dist*0.74+dirY*0.52)*mag;
      squash=0.2*fall*strength*JIG.motion;
    }
    JIG.pending.push({at:JIG.time+dist/(R*2)*0.05,key:key,vx:vx,vy:vy,
      squash:squash,angle:Math.atan2(vy,vx)});
  }
  if(JIG.pending.length>300)JIG.pending.splice(0,JIG.pending.length-300);
}
/* Whole-cluster wobble when a new row lands / a fresh wave spawns. */
function triggerRowJiggle(power){
  syncJiggle();
  JIG.peak=0;
  for(var key in JIG.bodies){
    var e=JIG.bodies[key];
    var sway=(((e.r*37+e.c*17)%10)/10-0.5)*38;
    JIG.pending.push({at:JIG.time+e.r*0.014,key:key,
      vx:sway*power*JIG.motion,vy:64*power*JIG.motion,
      squash:0.08*power*JIG.motion,angle:Math.PI/2});
  }
  if(JIG.pending.length>300)JIG.pending.splice(0,JIG.pending.length-300);
}
function jiggleSquashOf(amp,start){
  if(!amp)return 0;
  var dt=JIG.time-start;
  if(dt<0||dt>0.85)return 0;
  return amp*Math.exp(-dt*7.2)*Math.cos(dt*29);
}
/* ---- Falling (disconnected) bubbles: free Matter bodies that drop,
   bounce lightly on the sand and walls, then fade away. ---- */
function attachFallingBody(f){
  f.alpha=1;f.age=0;f.bounces=0;f.fading=false;f.dead=false;
  f.squashAmp=0;f.squashStart=-9;
  if(JIG.usingMatter){
    f.body=MatterLib.Bodies.circle(f.x,f.y,R*0.9,{
      frictionAir:0.01,friction:0.05,restitution:0.45,slop:0.01,
      collisionFilter:{category:0x2,mask:0x2}}); /* only vs other fallers */
    MatterLib.Composite.add(JIG.world,f.body);
    MatterLib.Body.setVelocity(f.body,{x:f.vx/60,y:f.vy/60});
    MatterLib.Body.setAngularVelocity(f.body,f.vr/60);
  }else{
    f.body={position:{x:f.x,y:f.y},velocity:{x:f.vx,y:f.vy}};
  }
}
function removeFallingBody(f){
  if(f.body&&JIG.usingMatter)MatterLib.Composite.remove(JIG.world,f.body);
  f.body=null;
}
function syncFallingBody(f){
  if(!f.body)return;
  if(JIG.usingMatter){
    MatterLib.Body.setPosition(f.body,{x:f.x,y:f.y});
    MatterLib.Body.setVelocity(f.body,{x:f.vx/60,y:f.vy/60});
  }else{
    f.body.position.x=f.x;f.body.position.y=f.y;
    f.body.velocity.x=f.vx;f.body.velocity.y=f.vy;
  }
}
function updateFalling(dt){
  var floorY=groundY()-R+4; /* resting centre height on the sand */
  falling.forEach(function(f){
    if(f.dead)return;
    f.age+=dt;
    if(f.x<R){f.x=R;f.vx=Math.abs(f.vx)*0.62;syncFallingBody(f);}
    else if(f.x>W-R){f.x=W-R;f.vx=-Math.abs(f.vx)*0.62;syncFallingBody(f);}
    if(f.y>floorY&&f.vy>0){
      f.y=floorY;
      f.squashAmp=Math.min(0.34,Math.abs(f.vy)/900+0.12);
      f.squashStart=JIG.time;
      f.vy=-f.vy*0.42;f.vx*=0.82;f.bounces++;
      if(Math.abs(f.vy)<150||f.bounces>=3)f.fading=true;
      syncFallingBody(f);
    }
    if(f.age>2.4)f.fading=true;
    if(f.fading){
      f.alpha-=dt*2.4;
      if(f.alpha<=0){f.alpha=0;f.dead=true;removeFallingBody(f);}
    }
  });
}
function stepJigglePhysics(step){
  falling.forEach(function(f){
    if(f.dead||!f.body)return;
    f.vy+=1500*step; /* gravity for fallers only; grid bodies are held */
    if(JIG.usingMatter)MatterLib.Body.setVelocity(f.body,{x:f.vx/60,y:f.vy/60});
    else{f.body.velocity.x=f.vx;f.body.velocity.y=f.vy;}
  });
  if(JIG.usingMatter){
    MatterLib.Engine.update(JIG.engine,step*1000);
  }else{
    /* fallback spring integrator (only if Matter.js failed to load) */
    for(var key in JIG.bodies){
      var e=JIG.bodies[key],pos=e.body.position,vel=e.body.velocity;
      vel.x+=(-720*(pos.x-e.homeX)-8.5*vel.x)*step;
      vel.y+=(-720*(pos.y-e.homeY)-8.5*vel.y)*step;
      pos.x+=vel.x*step;pos.y+=vel.y*step;
    }
    falling.forEach(function(f){
      if(f.dead||!f.body)return;
      f.body.position.x+=f.body.velocity.x*step;
      f.body.position.y+=f.body.velocity.y*step;
    });
  }
  falling.forEach(function(f){
    if(f.dead||!f.body)return;
    f.x=f.body.position.x;f.y=f.body.position.y;
    if(JIG.usingMatter){
      var v=MatterLib.Body.getVelocity(f.body);
      f.vx=v.x*60;f.vy=v.y*60;f.rot=f.body.angle;
    }
  });
}
function stepJiggle(dt){
  JIG.time+=dt;
  if(JIG.pending.length){
    var keep=[];
    JIG.pending.forEach(function(p){
      if(p.at<=JIG.time){
        var e=JIG.bodies[p.key];
        if(e){
          jiggleAddVelocity(e,p.vx,p.vy);
          e.squashAmp=p.squash;e.squashAngle=p.angle;e.squashStart=JIG.time;
        }
      }else keep.push(p);
    });
    JIG.pending=keep;
  }
  /* fixed 60 Hz physics substeps: stable springs, capped work per frame */
  JIG.acc+=dt;
  var step=1/60,steps=0;
  while(JIG.acc>=step&&steps<3){stepJigglePhysics(step);JIG.acc-=step;steps++;}
  if(steps===3)JIG.acc=0;
  updateFalling(dt);
  /* settle check: once a bubble is home and slow, pin it exactly on its
     cell and sleep it — the cluster always returns to the true grid */
  var pendingKeys={};
  JIG.pending.forEach(function(p){pendingKeys[p.key]=1;});
  var max=0;
  for(var key in JIG.bodies){
    var e=JIG.bodies[key];
    var off=Math.hypot(e.body.position.x-e.homeX,e.body.position.y-e.homeY);
    if(off>max)max=off;
    if(JIG.usingMatter&&e.body.isSleeping&&off>0.2)jiggleWake(e);
    else if(off<0.15&&!pendingKeys[key]&&jiggleSpeed(e)<7){
      if(off>0.001||jiggleSpeed(e)>0){jiggleSetPosition(e,e.homeX,e.homeY);jiggleStop(e);}
    }
  }
  JIG.lastMax=max;
  if(max>JIG.peak)JIG.peak=max;
}
/* tiny read-only hook so the jiggle can be measured while testing */
window.__bubbleJiggle={stats:function(){
  return {matter:JIG.usingMatter,bodies:Object.keys(JIG.bodies).length,
    falling:falling.length,pending:JIG.pending.length,
    maxOffset:+JIG.lastMax.toFixed(2),peak:+JIG.peak.toFixed(2)};
}};


/* ================= Audio ================= */
var AC=null,musicTimer=null,musicStep=0;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function tone(f,dur,type,vol,slide,delay){
  if(!soundOn&&type!=='music')return;var ac=audio();if(!ac)return;
  var t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();
  o.type=(type==='music'?'triangle':type)||'sine';o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur+.02);
}
var SFX={
  shoot:function(){tone(520,.16,'sine',.14,980);},
  stick:function(){tone(240,.09,'sine',.16,150);},
  pop:function(n){for(var i=0;i<Math.min(n,8);i++)tone(620+i*110,.14,'sine',.16,900+i*130,i*.045);},
  drop:function(){tone(880,.3,'sine',.13,320);},
  boom:function(){tone(140,.45,'sawtooth',.22,45);tone(70,.5,'sine',.3,38);},
  power:function(){tone(660,.12,'triangle',.16);tone(990,.16,'triangle',.16,null,.09);},
  swap:function(){tone(440,.1,'sine',.12,660);},
  row:function(){tone(196,.25,'triangle',.18);tone(147,.3,'triangle',.18,null,.14);},
  over:function(){[392,330,262,196].forEach(function(f,i){tone(f,.34,'triangle',.18,null,i*.22);});},
  record:function(){[523,659,784,1047].forEach(function(f,i){tone(f,.25,'triangle',.18,null,i*.13);});},
  coin:function(){tone(1319,.09,'sine',.1);tone(1760,.16,'sine',.1,null,.06);},
  buy:function(){[880,1175,1568].forEach(function(f,i){tone(f,.16,'triangle',.16,null,i*.07);});},
  error:function(){tone(220,.18,'square',.07,165);}
};
var MELODY=[293.7,311.1,370,392,440,466.2,523.3,466.2,440,392,370,311.1,293.7,0,220,293.7];
function startMusic(){
  stopMusic();if(!musicOn)return;
  musicTimer=setInterval(function(){
    if(!playing||paused||over||!musicOn)return;
    var f=MELODY[musicStep%MELODY.length];musicStep++;
    if(f)tone(f,.5,'music',.045);
    if(musicStep%4===0)tone(146.8,.7,'music',.035);
  },430);
}
function stopMusic(){if(musicTimer)clearInterval(musicTimer);musicTimer=null;}

/* ================= Sprites (glossy bubbles) ================= */
/* Pure-round bubble geometry.
   BUBBLE_FILL: the drawn circle's diameter as a fraction of the cell
   diameter (2R). At 0.95 neighbouring bubbles in the hex grid (centres
   exactly 2R apart) never overlap, so no bubble can cover — and flatten
   — the bottom of the one above it; a hairline gap keeps every outline
   fully visible.
   BUBBLE_SPRITE_PAD: the sprite canvas is this many times the nominal
   bubble diameter, i.e. ~17% transparent padding on every side. The
   circle, its outline, highlight and rim light all live well inside
   that padding, so nothing is ever clipped by the sprite edge.
   (Before, the circle filled the sprite edge-to-edge and its outline
   stroke spilled past the canvas, cropping the top/bottom/sides flat.) */
var BUBBLE_FILL=0.95,BUBBLE_SPRITE_PAD=1.34;
function makeSprite(key,painter){
  /* Nominal diameter d is supersampled 1.3x over display size (the loaded
     bubble draws at 1.18x) so bubbles are downscaled, never upscaled —
     crisp glossy HD. The canvas itself is larger still (padding above);
     the painter receives d and draws the circle inside it. */
  var d=Math.max(48,Math.ceil(R*2*DPR*1.3/2)*2);
  var s=Math.ceil(d*BUBBLE_SPRITE_PAD/2)*2,cv=document.createElement('canvas');
  cv.width=cv.height=s;
  var g=cv.getContext('2d');g.translate(s/2,s/2);painter(g,d);sprites[key]=cv;
}
/* Bola permen glossy: gradasi terang di kiri atas, pantulan warna muda di
   dasar, dua kilau putih, outline gelap. Semua di dalam lingkaran. */
function paintBall(g,d,col){
  var r=d/2*BUBBLE_FILL,lw=Math.max(2,d*.055);
  var grad=g.createRadialGradient(-r*.3,-r*.38,r*.06,0,0,r*1.04);
  grad.addColorStop(0,col.light);grad.addColorStop(.42,col.main);grad.addColorStop(.72,col.main);grad.addColorStop(1,col.dark);
  g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=grad;g.fill();
  g.save();g.beginPath();g.arc(0,0,r,0,7);g.clip();
  /* pantulan bawah berbentuk sabit */
  g.beginPath();g.arc(0,0,r*.8,Math.PI*.2,Math.PI*.8);
  g.lineCap='round';g.lineWidth=r*.13;g.strokeStyle=col.light;g.globalAlpha=.75;g.stroke();g.globalAlpha=1;
  /* kubah kilau lembut + sorot tajam di kiri atas */
  var cap=g.createLinearGradient(0,-r*.9,0,-r*.05);
  cap.addColorStop(0,'rgba(255,255,255,.62)');cap.addColorStop(1,'rgba(255,255,255,0)');
  g.beginPath();g.ellipse(0,-r*.42,r*.7,r*.44,0,0,7);g.fillStyle=cap;g.fill();
  g.beginPath();g.ellipse(-r*.4,-r*.46,r*.25,r*.145,-.65,0,7);g.fillStyle='rgba(255,255,255,.96)';g.fill();
  g.beginPath();g.arc(-r*.63,-r*.13,r*.075,0,7);g.fillStyle='rgba(255,255,255,.85)';g.fill();
  g.restore();
  /* outline drawn INSIDE the circle (outer edge exactly r) so it is never
     cropped by sprite or neighbour */
  g.beginPath();g.arc(0,0,r-lw/2,0,7);g.lineWidth=lw;g.strokeStyle=col.edge;g.stroke();
}
var SPECIAL_BALL={
  fire:{main:'#ffb03a',light:'#fff0b0',dark:'#f0641d',edge:'#8a2f08'},
  bomb:{main:'#b28be6',light:'#efe0ff',dark:'#6a38ad',edge:'#3b1c6e'}
};
function buildSprites(){
  sprites={};
  COLORS.forEach(function(col,i){
    makeSprite('c'+i,function(g,d){paintBall(g,d,col);});
    /* tombol "berikutnya" memakai gambar bubble yang persis sama */
    col.url='url('+cropSprite(sprites['c'+i])+')';
  });
  ['fire','bomb'].forEach(function(id){
    makeSprite(id,function(g,d){
      paintBall(g,d,SPECIAL_BALL[id]);
      var im=IMG[id],k=d*.7;
      if(imgReady(im))g.drawImage(im,-k/2,-k/2-d*.01,k,k);
    });
  });
}
function cropSprite(cv){
  /* buang padding transparan sprite supaya lingkaran memenuhi tombol */
  var s=Math.round(cv.width/BUBBLE_SPRITE_PAD*BUBBLE_FILL),o=document.createElement('canvas');o.width=o.height=s;
  o.getContext('2d').drawImage(cv,(cv.width-s)/2,(cv.height-s)/2,s,s,0,0,s,s);
  return o.toDataURL();
}
function bubbleSprite(b){return b.special?sprites[b.special]:sprites['c'+b.color];}
/* Semua gambar yang dilukis di canvas ada di assets/ui/*.webp (latar
   transparan, kecuali latar bg-game). */
var ASSETS=['bg-game','leaf-left','leaf-right','boy-idle','boy-aim','boy-throw','boy-jump','boy-cheer','boy-sad','boy-worry',
  'launcher-base','launcher-barrel','launcher-rim','bedug','fire','bomb','coin'];
var IMG={},RASTER={},artTimer=0;
ASSETS.forEach(function(n){
  var im=new Image();IMG[n]=im;
  im.onload=function(){clearTimeout(artTimer);artTimer=setTimeout(function(){buildSprites();buildScene();updateHUD();},30);};
  im.src='assets/ui/'+n+'.webp';
});
function imgReady(im){return im&&im.complete&&im.naturalWidth>0;}
/* Gambar dikecilkan sekali per ukuran ke canvas kecil, lalu dipakai ulang
   tiap frame: halus dan tajam di DPR berapa pun. */
function drawArt(name,cx,cy,h){
  var im=IMG[name];if(!imgReady(im))return false;
  var ph=Math.max(1,Math.round(h*DPR)),key=name+'@'+ph,cv=RASTER[key];
  if(!cv){
    cv=RASTER[key]=document.createElement('canvas');
    cv.height=ph;cv.width=Math.max(1,Math.round(ph*im.naturalWidth/im.naturalHeight));
    var g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,cv.width,cv.height);
  }
  var w=h*im.naturalWidth/im.naturalHeight;
  ctx.drawImage(cv,cx-w/2,cy-h/2,w,h);
  return true;
}
function drawBubble(b,x,y,scale){
  var d=R*2*(scale||1);
  /* The sprite canvas carries transparent padding (BUBBLE_SPRITE_PAD), so
     it is drawn into a square box that much larger than the nominal
     diameter: width = height exactly, the circle inside stays a perfect
     circle of diameter d*BUBBLE_FILL, and its outline/highlight/rim are
     never clipped by the box or covered by a neighbouring bubble. */
  var img=bubbleSprite(b),box=d*BUBBLE_SPRITE_PAD;
  if(img)ctx.drawImage(img,x-box/2,y-box/2,box,box);
}
/* Squash-and-stretch: positive squash compresses along `angle` and bulges
   sideways (jelly impact), negative stretches along it (fast flight).
   The highlight keeps its orientation; only the silhouette deforms. */
function drawBubbleDeformed(b,x,y,scale,angle,squash,spin){
  if(!squash||Math.abs(squash)<0.004){drawBubble(b,x,y,scale);return;}
  ctx.save();ctx.translate(x,y);ctx.rotate(angle||0);
  ctx.scale(1-squash,1+squash*0.78);
  ctx.rotate(spin===undefined?-(angle||0):spin);
  drawBubble(b,0,0,scale);
  ctx.restore();
}

/* ================= Layout ================= */
function resize(){
  VW=window.innerWidth;VH=window.innerHeight;
  /* full devicePixelRatio (up to 3x) so the 2D art renders retina-sharp */
  DPR=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(VW*DPR);canvas.height=Math.round(VH*DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  /* Portrait 9:16 stage centred on wide screens (sky fills the rest, no
     frame/board); on phones the stage is simply the full screen. */
  H=VH;W=Math.min(VW,Math.round(VH*9/16));stageX=Math.round((VW-W)/2);
  var wantCols=Math.max(10,Math.min(12,Math.round(W/46)));
  var colsChanged=grid.length&&wantCols!==COLS;
  COLS=wantCols;
  R=(W-2*OX)/(COLS*2);rowH=R*1.732;
  /* UI DOM berskala mengikuti lebar stage; tinggi HUD dan tombol bawah
     diukur langsung supaya grid dan launcher selalu pas di antaranya */
  var u=unit();document.documentElement.style.setProperty('--k',u.toFixed(3));
  document.body.classList.toggle('wide',VW>W+8);
  var hud=document.getElementById('hud');
  hud.style.left=stageX+'px';hud.style.width=W+'px';
  var bar=document.getElementById('powerBar');
  bar.style.left=stageX+'px';bar.style.width=W+'px';
  TOP=Math.round(hud.offsetHeight-4*u);
  launcher.x=W/2;launcher.y=H-bar.offsetHeight-81*u;
  dangerY=launcher.y-R*3.4;
  var swap=document.getElementById('swapBtn');
  swap.style.left=(stageX+launcher.x+117*u-31*u)+'px';
  swap.style.top=(launcher.y-8*u)+'px';
  /* layar berubah saat tembakan masih terbang: kembalikan ke pelontar,
     karena lintasannya dihitung untuk ukuran layar yang lama */
  if(projectile){current={color:projectile.color,special:projectile.special};projectile=null;updateHUD();renderPowers();}
  /* pegas jeli dibuat ulang di posisi baru, juga saat permainan dijeda */
  clearGridJiggle();syncJiggle();
  RASTER={};
  buildSprites();makeBg();buildScene();
  if(colsChanged){
    /* viewport class changed (rotation / window resize): rebuild the formation
       at the new scale, keeping score and power-ups */
    var keepScore=score,keepInv=inventory,keepShots=shotsLeft,wasPlaying=playing,keepRunCoins=runCoins;
    var keepTotal=totalRows,keepLeft=rowsLeftToSpawn,keepSpawned=rowsSpawned;
    resetGame();score=keepScore;inventory=keepInv;shotsLeft=keepShots;playing=wasPlaying;runCoins=keepRunCoins;
    totalRows=keepTotal;rowsLeftToSpawn=keepLeft;rowsSpawned=keepSpawned;
    updateHUD();
  }
}
function makeBg(){
  var u=unit(),pl=bgPlace(),low=pl.y+195*pl.k; /* awan bergerak tetap di atas bulan masjid */
  starsBg=[];for(var i=0;i<Math.round(VW/26);i++)starsBg.push({x:Math.random()*VW,y:TOP+Math.random()*(low-TOP),r:(2.5+Math.random()*4)*u,p:Math.random()*7});
  clouds=[];
  for(var j=0,n=Math.max(4,Math.round(VW/210));j<n;j++)
    clouds.push({x:(j+.2+Math.random()*.5)*(VW*1.3/n),y:TOP+(low-TOP)*(.12+.8*((j*.41+.15)%1)),w:(90+((j*47)%60))*u,s:2+j%3*1.5,a:.6});
}
function setScreen(name){homeOpen=name==='home';document.body.setAttribute('data-screen',name);}
window.addEventListener('resize',resize);

/* ================= Game flow ================= */
function genRow(r){
  var row=[],n=colsOf(r),cc=activeColorCount();
  for(var c=0;c<n;c++){
    var col;
    var left=c>0?row[c-1]:null,above=(r>0&&grid[r-1]&&c<grid[r-1].length)?grid[r-1][c]:null;
    var roll=Math.random();
    if(left!==null&&roll<.42)col=left;
    else if(above!==null&&above!==undefined&&roll<.68)col=above;
    else col=Math.floor(Math.random()*cc);
    row.push(col);
  }
  return row;
}
function resetGame(){
  clearJiggle();
  grid=[];parityBase=0;score=0;combo=0;projectile=null;particles=[];falling=[];floaters=[];rings=[];
  aimAngle=0;nextMilestone=1000;milestoneFlip=false;over=false;won=false;paused=false;gridAnimY=0;spawnPop=1;runCoins=0;coinFx=[];
  inventory={fire:startStock('fire'),bomb:startStock('bomb')};
  totalRows=totalRowsFor(loopLevel);
  rowsSpawned=INITIAL_ROWS;rowsLeftToSpawn=totalRows-INITIAL_ROWS;
  shotsLeft=shotsPerRow();
  for(var r=0;r<INITIAL_ROWS;r++)grid.push(genRow(r));
  current=newBubble();next=newBubble();
  syncJiggle();triggerRowJiggle(0.55);
  boyMood='idle';boyShot=null;shotKick=0;loadPop=1;winT=0;
  updateHUD();renderPowers();
  if(typeof shopRows!=='undefined'&&shopRows&&shopRows.fire)renderShop();
}
function startGame(){
  audio();setScreen('play');resetGame();playing=true;updateHUD();
  document.getElementById('homeOverlay').hidden=true;
  document.getElementById('overOverlay').hidden=true;
  document.getElementById('winOverlay').hidden=true;
  document.getElementById('pauseOverlay').hidden=true;
  closeShop();
  startMusic();
}
function gameOver(){
  over=true;playing=false;projectile=null;boyMood='sad';boyMoodT=9999;SFX.over();shake=10;
  var isRecord=score>best;
  if(isRecord){best=score;localStorage.setItem('bsr_best',best);setTimeout(function(){SFX.record();},500);}
  document.getElementById('overDesc').textContent=isRecord&&score>0?
    'Bubble menyentuh garis bahaya, tapi rekormu pecah! Coba lagi, menangkan bonus koinnya!':
    'Bubble menyentuh garis bahaya. Jangan menyerah — coba lagi, kamu pasti bisa!';
  document.getElementById('finalScore').textContent=score.toLocaleString('id-ID');
  document.getElementById('recordWrap').innerHTML=isRecord&&score>0?'<span class="recordBadge">REKOR BARU!</span>':'';
  document.getElementById('overBest').textContent=best.toLocaleString('id-ID');
  document.getElementById('overCoins').textContent='+'+runCoins.toLocaleString('id-ID');
  document.getElementById('overSaldo').textContent=coins.toLocaleString('id-ID');
  updateHUD();
  setTimeout(function(){document.getElementById('overOverlay').hidden=false;},650);
}
function winGame(){
  if(won)return;
  won=true;over=true;playing=false;projectile=null;current=null;winT=0;boyShot=null;
  completedLoop=loopLevel;
  var bonus=winBonusFor(completedLoop);
  boyMood='excited';boyMoodT=9999;shake=6;
  /* celebration confetti across the stage */
  for(var i=0;i<130;i++){
    particles.push({x:Math.random()*W,y:-10-Math.random()*H*.35,
      vx:(Math.random()-.5)*130,vy:70+Math.random()*170,life:1.4+Math.random()*1.1,max:2.2,
      r:2.4+Math.random()*4,color:COLORS[i%COLORS.length].main});
  }
  for(var b=0;b<7;b++)burst(W*(.14+b*.12),H*(.24+(b%3)*.09),b%COLORS.length,20);
  rings.push({x:W/2,y:H*.36,r:R,life:.6,big:true});
  SFX.record();setTimeout(function(){SFX.record();},420);
  addScore(500,W/2,H*.34,'BONUS MENANG!');
  addCoins(bonus,W/2,H*.55);
  floaters.push({x:W/2,y:H*.3,vy:-26,life:1.8,text:'MENANG! Semua bubble habis!',size:26});
  var isRecord=score>best;
  if(isRecord){best=score;localStorage.setItem('bsr_best',best);}
  /* quietly raise the difficulty for the next Main Lagi / Play */
  loopLevel=completedLoop+1;localStorage.setItem('bsr_loop',loopLevel);
  document.getElementById('winDesc').textContent='Semua '+totalRows+' baris habis! Bonus menang +500 skor dan +'+bonus+' koin.';
  document.getElementById('winScore').textContent=score.toLocaleString('id-ID');
  document.getElementById('winRecordWrap').innerHTML=isRecord&&score>0?'<span class="recordBadge">REKOR BARU!</span>':'';
  document.getElementById('winBest').textContent=best.toLocaleString('id-ID');
  document.getElementById('winCoins').textContent='+'+runCoins.toLocaleString('id-ID');
  document.getElementById('winSaldo').textContent=coins.toLocaleString('id-ID');
  document.getElementById('winNextInfo').textContent='Main lagi — tantangannya makin seru dan bonusnya makin besar! ('+
    totalRowsFor(loopLevel)+' baris, bonus +'+winBonusFor(loopLevel)+' koin)';
  updateHUD();
  setTimeout(function(){document.getElementById('winOverlay').hidden=false;},1700);
}
function refreshHomeText(){
  document.getElementById('homeDesc').innerHTML='Habiskan <b>'+totalRowsFor(loopLevel)+' baris</b> sebelum bubble menyentuh garis bahaya. '+
    'Bonus menang <b>+'+winBonusFor(loopLevel)+' koin</b>.';
  document.getElementById('homeBest').innerHTML='<span>'+COIN_ICON+coins.toLocaleString('id-ID')+'</span>'+
    (best>0?'<span><svg class="ic"><use href="#i-star"/></svg>'+best.toLocaleString('id-ID')+'</span>':'');
  document.getElementById('homeBest').setAttribute('aria-label',coins+' koin'+(best>0?', skor terbaik '+best:'')+'. Buka toko Api dan Bom');
}
function goHome(){
  playing=false;paused=false;over=false;projectile=null;
  document.getElementById('pauseOverlay').hidden=true;
  document.getElementById('overOverlay').hidden=true;
  document.getElementById('winOverlay').hidden=true;
  document.getElementById('homeOverlay').hidden=false;
  setScreen('home');resetGame();refreshHomeText();
}

/* ================= Coins ================= */
function saveCoins(){localStorage.setItem('bsr_coins',coins);}
function addCoins(n,x,y){
  if(n<=0)return;
  coins+=n;runCoins+=n;saveCoins();
  floaters.push({x:x,y:y+22,vy:-40,life:1,text:'+'+n,size:16,icon:'coin'});
  var rect=document.getElementById('coinBtn').getBoundingClientRect();
  var tx=rect.left+rect.width/2-stageX,ty=rect.top+rect.height/2;
  var count=Math.min(6,Math.max(2,Math.ceil(n/4)));
  for(var i=0;i<count;i++)
    coinFx.push({sx:x+(Math.random()-.5)*36,sy:y+(Math.random()-.5)*24,tx:tx,ty:ty,t:-i*.07,dur:.62});
  SFX.coin();updateHUD();
}

/* ================= Scoring / effects ================= */
function addScore(pts,x,y,label){
  score+=pts;
  floaters.push({x:x,y:y,vy:-46,life:1,text:'+'+pts+(label?' '+label:''),size:pts>=200?24:pts>=80?20:16});
  while(score>=nextMilestone){
    nextMilestone+=1000;
    var id=milestoneFlip?'bomb':'fire';milestoneFlip=!milestoneFlip;
    inventory[id]++;renderPowers();SFX.power();
    floaters.push({x:W/2,y:H*.42,vy:-30,life:1.4,text:'Hadiah '+(id==='fire'?'Api':'Bom')+' +1!',size:22,icon:id});
    addCoins(25,W/2,H*.46);
  }
  updateHUD();
}
function burst(x,y,colorIdx,n){
  var col=colorIdx===null?'#FFD45C':COLORS[colorIdx].main;
  for(var i=0;i<(n||12);i++){
    var a=Math.random()*Math.PI*2,sp=60+Math.random()*190;
    particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-50,life:.55+Math.random()*.4,max:.9,r:2+Math.random()*3.6,color:Math.random()<.3?'#FFF0CE':col,spark:i%3===0});
  }
  rings.push({x:x,y:y,r:R*.5,life:.35});
}
function popCells(cells){
  var cx=0,cy=0;
  cells.forEach(function(cell){
    var x=cellX(cell[0],cell[1]),y=cellY(cell[0]);
    burst(x,y,grid[cell[0]][cell[1]],11);cx+=x;cy+=y;grid[cell[0]][cell[1]]=null;
  });
  cx/=cells.length;cy/=cells.length;
  triggerJiggle(cx,cy,0,-1,165,0.55,null);
  var n=cells.length,base=n*10+Math.max(0,n-3)*(n-2)*5;
  combo++;var mult=1+(combo-1)*.5,pts=Math.round(base*mult);
  addScore(pts,cx,cy,combo>1?'COMBO ×'+mult:'');
  addCoins(n*2+(combo>=2?5*(combo-1):0),cx,cy);
  SFX.pop(n);boyMood=combo>=3?'excited':'happy';boyMoodT=1.1;
  dropUnsupported();
}
function dropUnsupported(){
  var seen={},stack=[];
  if(grid.length)for(var c=0;c<grid[0].length;c++)if(grid[0][c]!==null){seen['0,'+c]=1;stack.push([0,c]);}
  while(stack.length){
    var cur=stack.pop();
    neighbors(cur[0],cur[1]).forEach(function(nb){
      var k=nb[0]+','+nb[1];
      if(!seen[k]&&grid[nb[0]][nb[1]]!==null){seen[k]=1;stack.push(nb);}
    });
  }
  var dropped=[];
  for(var r=0;r<grid.length;r++)for(var c2=0;c2<grid[r].length;c2++){
    if(grid[r][c2]!==null&&!seen[r+','+c2]){
      dropped.push({color:grid[r][c2],special:null,x:cellX(r,c2),y:cellY(r),vx:(Math.random()-.5)*70,vy:20,rot:0,vr:(Math.random()-.5)*5});
      grid[r][c2]=null;
    }
  }
  if(dropped.length){
    falling=falling.concat(dropped);
    dropped.forEach(attachFallingBody);
    while(falling.length>80)removeFallingBody(falling.shift());
    SFX.drop();
    var cx=0,cy=0;dropped.forEach(function(d){cx+=d.x;cy+=d.y;});
    addScore(dropped.length*20,cx/dropped.length,cy/dropped.length,'JATUH!');
    addCoins(dropped.length*4,cx/dropped.length,cy/dropped.length);
    if(dropped.length>=2)
      triggerJiggle(cx/dropped.length,cy/dropped.length,0,1,120,0.38,null);
    if(dropped.length>=5){inventory.bomb++;renderPowers();
      floaters.push({x:W/2,y:H*.4,vy:-28,life:1.3,text:'Bonus Bom +1!',size:20,icon:'bomb'});}
    boyMood='excited';boyMoodT=1.2;
  }
  trimGrid();
}
function trimGrid(){while(grid.length&&grid[grid.length-1].every(function(v){return v===null;}))grid.pop();}
function boardEmpty(){return grid.every(function(row){return row.every(function(v){return v===null;});});}
function checkDanger(){
  for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++)
    if(grid[r][c]!==null&&cellY(r)+R>dangerY)return true;
  return false;
}
function afterShot(){
  trimGrid();
  if(boardEmpty()){
    if(rowsLeftToSpawn<=0){winGame();return;}
    /* board clear but rows remain: bring the next wave in right away */
    addScore(500,W/2,H*.38,'BERSIH!');SFX.record();boyMood='excited';boyMoodT=1.6;
    addCoins(30,W/2,H*.42);
    var wave=Math.min(4,rowsLeftToSpawn);
    rowsLeftToSpawn-=wave;rowsSpawned+=wave;
    parityBase=0;grid=[];clearGridJiggle();
    for(var r=0;r<wave;r++)grid.push(genRow(r));
    syncJiggle();triggerRowJiggle(0.7);
    spawnPop=1;shotsLeft=shotsPerRow();
    floaters.push({x:W/2,y:TOP+34,vy:14,life:1.2,
      text:rowsLeftToSpawn>0?'Gelombang berikutnya! Sisa '+rowsRemainingTotal()+' baris':'Baris terakhir masuk! Habiskan semuanya!',size:17});
  }else if(rowsLeftToSpawn>0){
    shotsLeft--;
    if(shotsLeft<=0){
      parityBase=1-parityBase;
      rowsLeftToSpawn--;rowsSpawned++;
      shiftJiggleRows();
      grid.unshift(genRow(0));
      gridAnimY=-rowH;shotsLeft=shotsPerRow();SFX.row();
      syncJiggle();triggerRowJiggle(1);
      floaters.push({x:W/2,y:TOP+34,vy:14,life:1.1,
        text:rowsLeftToSpawn>0?'Baris baru turun! Sisa '+rowsRemainingTotal()+' baris':'Baris terakhir! Habiskan semuanya!',size:17});
    }
  }
  /* once the last row has entered, no new row ever comes again */
  current=next;next=newBubble();sanitizeQueue();updateHUD();
  if(checkDanger())gameOver();
}

/* ================= Shooting ================= */
function shoot(){
  if(!playing||paused||over||projectile||!current)return;
  var sp=Math.max(820,H*1.15),sid=current.special;
  projectile={x:launcher.x,y:launcher.y-R*.4,vx:Math.sin(aimAngle)*sp,vy:-Math.cos(aimAngle)*sp,
    color:current.color,special:sid,trail:[],leg:0,path:sid==='fire'?null:trajectoryPoints()};
  /* stok gratis terpakai lebih dulu; stok belanja berkurang paling akhir */
  if(sid&&owned[sid]>inventory[sid]){owned[sid]=inventory[sid];saveOwned();}
  current=null;SFX.shoot();
  boyShot={t:0,dir:aimAngle<-.1?-1:1};shotKick=1;loadPop=0;
  renderPowers();
}
/* Classic bubble-shooter snap: the shot sticks to the empty neighbour cell
   of the bubble it hit that is nearest the impact point, or to the nearest
   empty top-row cell when it hits the ceiling. The aim ghost and the real
   landing both use this, so the preview is exactly where the bubble lands. */
function findSnapCell(x,y,hitCell){
  var candidates=[];
  if(hitCell){
    var d=offsetOf(hitCell[0])?[[-1,0],[-1,1],[0,-1],[0,1],[1,0],[1,1]]:[[-1,-1],[-1,0],[0,-1],[0,1],[1,-1],[1,0]];
    for(var i=0;i<d.length;i++){
      var nr=hitCell[0]+d[i][0],nc=hitCell[1]+d[i][1];
      if(nr>=0&&nc>=0&&nc<colsOf(nr)&&(nr>=grid.length||grid[nr][nc]===null))candidates.push([nr,nc]);
    }
  }else{
    for(var c=0;c<colsOf(0);c++)if(!grid.length||grid[0][c]===null)candidates.push([0,c]);
  }
  if(!candidates.length){
    for(var r=0;r<=grid.length;r++)for(var c2=0;c2<colsOf(r);c2++)
      if(r>=grid.length||grid[r][c2]===null)candidates.push([r,c2]);
  }
  var bestCell=null,bestD=1e18;
  candidates.forEach(function(cell){
    var dx=cellX(cell[0],cell[1])-x,dy=cellY(cell[0])-y,dist=dx*dx+dy*dy;
    if(dist<bestD){bestD=dist;bestCell=cell;}
  });
  return bestCell;
}
function landProjectile(p){
  var shotSpeed=Math.hypot(p.vx||0,p.vy||0)||1;
  var shotDirX=(p.vx||0)/shotSpeed,shotDirY=(p.vy||0)/shotSpeed;
  var bestCell=p.path.ghostCell;
  if(!bestCell){gameOver();return;}
  ensureRow(bestCell[0]);
  var r2=bestCell[0],c2=bestCell[1];
  grid[r2][c2]=p.color;SFX.stick();
  /* match */
  var seen={},stack=[[r2,c2]],group=[];seen[r2+','+c2]=1;
  while(stack.length){
    var cur=stack.pop();group.push(cur);
    neighbors(cur[0],cur[1]).forEach(function(nb){
      var k=nb[0]+','+nb[1];
      if(!seen[k]&&grid[nb[0]][nb[1]]===p.color){seen[k]=1;stack.push(nb);}
    });
  }
  var impulse=Math.min(330,Math.max(200,shotSpeed*0.32));
  if(group.length>=3){
    var exclude={};
    group.forEach(function(cell){exclude[jiggleKey(cell[0],cell[1])]=1;});
    triggerJiggle(cellX(r2,c2),cellY(r2),shotDirX,shotDirY,impulse,0.72,exclude);
    popCells(group);
  }else{
    triggerJiggle(cellX(r2,c2),cellY(r2),shotDirX,shotDirY,impulse,1,null);
    combo=0;
  }
  afterShot();
}
/* Blast circle: centred on the bubble the bomb hits (or on the impact
   point at the ceiling), radius 2.3 bubble radii — the centre bubble plus
   its 6 hex neighbours (centres 2R away) = 7 in a dense cluster, about 5
   on the exposed bottom edge, more when the shot lands in a pocket.
   Bubbles left unsupported afterwards still drop as a bonus on top. */
var BOMB_BLAST=2.3;
function bombCentre(x,y,hitCell){
  if(hitCell)return[cellX(hitCell[0],hitCell[1]),cellY(hitCell[0])];
  /* ceiling impact near the cluster: centre on the nearest bubble so the
     blast still covers a full ring instead of clipping the edge */
  var best=null,bestD=Math.pow(R*BOMB_BLAST,2);
  for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++){
    if(grid[r][c]===null)continue;
    var dx=cellX(r,c)-x,dy=cellY(r)-y,d=dx*dx+dy*dy;
    if(d<bestD){bestD=d;best=[cellX(r,c),cellY(r)];}
  }
  return best||[x,y];
}
function bombCells(cx,cy){
  var cells=[],lim=Math.pow(R*BOMB_BLAST,2);
  for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++){
    if(grid[r][c]===null)continue;
    var dx=cellX(r,c)-cx,dy=cellY(r)-cy;
    if(dx*dx+dy*dy<=lim)cells.push([r,c]);
  }
  return cells;
}
function explodeBomb(p){
  var cx=p.path.blast[0],cy=p.path.blast[1]+gridAnimY;
  shake=14;SFX.boom();
  burst(cx,cy,null,48);
  rings.push({x:cx,y:cy,r:R*.6,life:.45,max:.45,big:true,maxR:R*BOMB_BLAST});
  rings.push({x:cx,y:cy,r:R*.35,life:.6,max:.6,big:true,maxR:R*BOMB_BLAST*1.18});
  var cells=bombCells(cx,cy);
  cells.forEach(function(cell){burst(cellX(cell[0],cell[1]),cellY(cell[0]),grid[cell[0]][cell[1]],9);grid[cell[0]][cell[1]]=null;});
  triggerJiggle(cx,cy,p.vx||0,p.vy||-1,320,1.1,null);
  if(cells.length){addScore(cells.length*15,cx,cy,'BOOM! ×'+cells.length);addCoins(cells.length,cx,cy);}
  combo=0;dropUnsupported();boyMood='excited';boyMoodT=1.2;
  afterShot();
}
/* Bubble dan Bom terbang menyusuri lintasan yang sama dengan garis bidik,
   lalu mendarat di sel bayangannya — bukan menghitung tabrakan sendiri. */
function followPath(p,dt){
  var pts=p.path.pts,left=Math.hypot(p.vx,p.vy)*dt;
  while(p.leg<pts.length-1){
    var q=pts[p.leg+1],dx=q[0]-p.x,dy=q[1]-p.y,d=Math.hypot(dx,dy);
    if(d>left){p.x+=dx/d*left;p.y+=dy/d*left;return;}
    p.x=q[0];p.y=q[1];left-=d;p.leg++;
    if(p.leg<pts.length-1)p.vx=-p.vx;
  }
  projectile=null;
  if(p.special==='bomb')explodeBomb(p);
  else landProjectile(p);
}
function stepProjectile(dt){
  var p=projectile;if(!p)return;
  if(p.path){followPath(p,dt);return;}
  /* Api: langkah halus, membakar semua bubble di jalurnya */
  var steps=Math.max(3,Math.ceil(Math.hypot(p.vx,p.vy)*dt/(R*.14))),sdt=dt/steps;
  for(var s=0;s<steps;s++){
    if(!projectile)return;
    p.x+=p.vx*sdt;p.y+=p.vy*sdt;
    if(p.x<OX+R){p.x=OX+R;p.vx=Math.abs(p.vx);}
    if(p.x>W-OX-R){p.x=W-OX-R;p.vx=-Math.abs(p.vx);}
    if(Math.random()<.8)particles.push({x:p.x+(Math.random()-.5)*R,y:p.y+(Math.random()-.5)*R,vx:-p.vx*.08,vy:60,life:.4,max:.4,r:3+Math.random()*4,color:Math.random()<.5?'#ff8a2a':'#FFD45C'});
    var burned=0;
    for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++){
      if(grid[r][c]===null)continue;
      var dx=cellX(r,c)-p.x,dy=cellY(r)-p.y;
      if(dx*dx+dy*dy<Math.pow(R*1.55,2)){burst(cellX(r,c),cellY(r),grid[r][c],10);grid[r][c]=null;burned++;}
    }
    if(burned){addScore(burned*20,p.x,p.y,'TERBAKAR!');addCoins(burned,p.x,p.y);SFX.pop(4);
      if(JIG.time-JIG.lastFireJiggle>0.12){JIG.lastFireJiggle=JIG.time;
        triggerJiggle(p.x,p.y,p.vx,p.vy,190,0.42,null);}}
    if(p.y<TOP+R*.4){projectile=null;combo=0;dropUnsupported();afterShot();return;}
  }
}

/* ================= Input ================= */
function setAim(clientX,clientY){
  var dx=(clientX-stageX)-launcher.x,dy=launcher.y-clientY;
  var a=Math.atan2(dx,Math.max(dy,8));
  /* at most 70 degrees from vertical: always clearly upward, never flat */
  aimAngle=Math.max(-1.22,Math.min(1.22,a));
}
canvas.addEventListener('pointerdown',function(e){
  audio();if(!playing||paused||over||shopOpen)return;
  aiming=true;pointerIn=true;setAim(e.clientX,e.clientY);
  canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',function(e){
  if(!playing||paused||over||shopOpen)return;
  pointerIn=true;setAim(e.clientX,e.clientY);
});
canvas.addEventListener('pointerup',function(e){
  if(!playing||paused||over||shopOpen||!aiming){aiming=false;return;}
  aiming=false;setAim(e.clientX,e.clientY);shoot();
});
canvas.addEventListener('pointercancel',function(){aiming=false;});
document.getElementById('swapBtn').addEventListener('click',function(){
  if(!playing||paused||over||shopOpen||projectile||!current)return;
  var t=current;current=next;next=t;sanitizeQueue();SFX.swap();updateHUD();
});

/* ================= Power-ups ================= */
var powerBar=document.getElementById('powerBar'),powerBtns={};
POWERS.forEach(function(pw){
  var b=document.createElement('button');b.className='power '+pw.id;b.setAttribute('aria-label','Power-up '+pw.label);
  b.innerHTML='<span class="pIco"><img src="'+pw.img+'" alt=""></span><span class="pTxt"><span class="plabel">'+pw.label+
    '</span><span class="psub">'+pw.sub+'</span></span><span class="count">0</span>';
  b.addEventListener('click',function(){usePower(pw.id);});
  powerBar.appendChild(b);powerBtns[pw.id]=b;
});
function usePower(id){
  if(!playing||paused||over||shopOpen)return;
  if(inventory[id]<=0){openShop(id);return;}
  if(projectile||!current||current.special)return;
  audio();
  inventory[id]--;current={color:current.color,special:id};SFX.power();
  renderPowers();updateHUD();
}
function renderPowers(){
  POWERS.forEach(function(pw){
    var b=powerBtns[pw.id],badge=b.querySelector('.count'),n=inventory[pw.id]||0;
    if(n>0){badge.className='count';badge.textContent=n;}
    else{badge.className='count price';badge.innerHTML=COIN_ICON+pw.price;}
    b.setAttribute('aria-label',n>0?'Power-up '+pw.label+', stok '+n:
      'Power-up '+pw.label+' habis, beli seharga '+pw.price+' koin');
    var armed=!!(current&&current.special===pw.id);
    b.classList.toggle('empty',!n&&!armed);
    badge.hidden=armed&&!n;
    b.classList.toggle('armed',armed);
    b.querySelector('.psub').textContent=armed?'Siap ditembak!':n?pw.sub:'Beli di toko';
  });
}

/* ================= Shop ================= */
var shopRows={};
(function buildShop(){
  var list=document.getElementById('shopList');
  POWERS.forEach(function(pw){
    var row=document.createElement('div');row.className='shopRow '+pw.id;
    row.innerHTML='<span class="shopIco"><img src="'+pw.img+'" alt=""></span>'+
      '<span class="shopName">'+pw.label+'</span><span class="stok"></span>'+
      '<span class="shopDesc">'+pw.desc+'</span><span class="kurang"></span>'+
      '<button class="btn gold buyBtn" aria-label="Beli '+pw.label+' seharga '+pw.price+' koin">'+COIN_ICON+'<span>'+pw.price+'</span></button>';
    row.querySelector('.buyBtn').addEventListener('click',function(){buyPower(pw.id);});
    list.appendChild(row);shopRows[pw.id]=row;
  });
})();
function renderShop(highlightId){
  document.getElementById('shopSaldoVal').textContent=coins.toLocaleString('id-ID');
  POWERS.forEach(function(pw){
    var row=shopRows[pw.id],btn=row.querySelector('.buyBtn'),kurang=row.querySelector('.kurang');
    row.querySelector('.stok').textContent='Stok: '+(playing?inventory[pw.id]||0:startStock(pw.id));
    row.classList.toggle('hl',pw.id===highlightId);
    if(coins>=pw.price){btn.disabled=false;kurang.textContent='';}
    else{btn.disabled=true;kurang.textContent='Kurang '+(pw.price-coins)+' koin lagi';}
  });
}
function openShop(highlightId){
  audio();shopOpen=true;aiming=false;
  document.getElementById('shopCloseBtn').innerHTML=playing?'<svg class="ic"><use href="#i-play"/></svg><span>LANJUT MAIN</span>':'<span>TUTUP TOKO</span>';
  renderShop(highlightId);
  document.getElementById('shopOverlay').hidden=false;
  if(highlightId&&shopRows[highlightId])
    shopRows[highlightId].scrollIntoView({block:'nearest'});
}
function closeShop(){
  shopOpen=false;
  if(homeOpen)refreshHomeText();
  document.getElementById('shopOverlay').hidden=true;
}
function buyPower(id){
  var pw=null;POWERS.forEach(function(p){if(p.id===id)pw=p;});
  if(!pw)return;
  if(coins<pw.price){SFX.error();renderShop(id);return;}
  coins-=pw.price;saveCoins();inventory[id]++;owned[id]++;saveOwned();
  SFX.buy();renderPowers();renderShop(id);updateHUD();
  var row=shopRows[id];
  row.classList.remove('flash');void row.offsetWidth;row.classList.add('flash');
  setTimeout(function(){row.classList.remove('flash');},650);
  pulseCoinBtn();
}
function pulseCoinBtn(){
  var b=document.getElementById('coinBtn');
  b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse');
}
document.getElementById('coinBtn').addEventListener('click',function(){
  if(shopOpen)return;openShop();
});
document.getElementById('shopCloseBtn').addEventListener('click',closeShop);
document.getElementById('pauseShopBtn').addEventListener('click',function(){openShop();});
document.getElementById('overShopBtn').addEventListener('click',function(){openShop();});

/* ================= HUD ================= */
function updateHUD(){
  document.getElementById('scoreVal').textContent=score.toLocaleString('id-ID');
  document.getElementById('coinVal').textContent=coins.toLocaleString('id-ID');
  document.getElementById('coinBtn').setAttribute('aria-label',
    'Buka toko Api dan Bom, saldo '+coins+' koin');
  document.getElementById('bestVal').textContent=Math.max(best,score).toLocaleString('id-ID');
  var prog=runProgress();
  document.getElementById('starFill').style.width=prog+'%';
  document.querySelectorAll('.star').forEach(function(s){s.classList.toggle('on',prog>=+s.dataset.at);});
  var combotxt=document.getElementById('comboTxt');
  combotxt.textContent=combo>=2?'COMBO ×'+(1+(combo-1)*.5).toLocaleString('id-ID'):'Menang '+prog+'%';
  combotxt.classList.toggle('combo',combo>=2);
  var warn=document.getElementById('rowWarn'),nextTxt=document.getElementById('rowNextTxt'),live=playing&&!over;
  warn.classList.toggle('idle',!live);
  document.getElementById('rowsLeftTxt').textContent='Sisa '+rowsRemainingTotal()+' baris';
  nextTxt.textContent=rowsLeftToSpawn<=0?'Habiskan semuanya!':shotsLeft<=1?'Baris turun setelah ini!':'Baris baru: '+shotsLeft+' tembakan';
  warn.classList.toggle('hot',live&&rowsLeftToSpawn>0&&shotsLeft<=1);
  if(next){
    var nb=document.getElementById('nextBubble');
    nb.style.background=next.special?
      'url(assets/ui/'+next.special+'.webp) center/78% no-repeat, radial-gradient(circle at 40% 32%,#fff6cf,#ffcb33)':
      COLORS[next.color].url+' center/cover no-repeat';
  }
  renderPowers();
}

/* ================= Drawing: background ================= */
/* Pemandangan yang sama dengan menu pembuka: langit biru muda ke krem,
   masjid di atas bukit, jalan pasir, pagar, dan daun di sudut atas.
   Bagian yang diam digambar sekali ke canvas `scene` (lihat buildScene),
   lalu awan dan kerlip digambar di atasnya tiap frame. */
var OUTLINE='#6b3a20';
var scene=null,clouds=[];
var homeOpen=true;
function unit(){return Math.max(.56,Math.min(1.3,W/390));}
/* garis kaki anak, bedug, dan dasar launcher */
function groundY(){return launcher.y+70*unit();}
/* Letak gambar latar bg-game. Satuannya piksel sketsa 1586×992: punggung
   bukit (y=478) diletakkan di garis bahaya. HP memakai 900 satuan paling
   kiri yang memuat masjid, layar lebar memakai seluruh lebarnya. */
function bgPlace(){
  var wide=VW/VH>.8,base=dangerY-(wide?30:4)*unit(),k=Math.max(VW/(wide?1586:900),(VH-base)/514);
  return {k:k,x:wide?(VW-1586*k)/2:-40*k,y:base-478*k};
}
function buildScene(){
  if(!VW||!VH)return;
  var cv=document.createElement('canvas');cv.width=canvas.width;cv.height=canvas.height;
  var g=cv.getContext('2d'),u=unit(),horizon=dangerY-6*u;
  g.setTransform(DPR,0,0,DPR,0,0);g.imageSmoothingQuality='high';
  var im=IMG['bg-game'],s=g.createLinearGradient(0,0,0,Math.max(1,horizon));
  s.addColorStop(0,'#a9e2ee');s.addColorStop(.45,'#c6ebec');s.addColorStop(1,'#fdf4d8');
  g.fillStyle=s;g.fillRect(0,0,VW,VH);
  if(imgReady(im)){
    var b=bgPlace(),k=b.k,ix=b.x,iy=b.y;
    var pic=document.createElement('canvas');pic.width=cv.width;pic.height=cv.height;
    var p=pic.getContext('2d');p.setTransform(DPR,0,0,DPR,0,0);p.imageSmoothingQuality='high';
    p.drawImage(im,ix,iy,1586*k,992*k);
    /* tepi atas gambar melebur ke langit */
    p.globalCompositeOperation='destination-in';
    var f=p.createLinearGradient(0,iy,0,iy+200*k);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'#000');
    p.fillStyle=f;p.fillRect(0,0,VW,VH);
    g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(pic,0,0);g.restore();
  }
  /* langit dibuat lebih pucat di belakang bubble supaya warnanya menonjol */
  var veil=g.createLinearGradient(0,0,0,horizon);
  veil.addColorStop(0,'rgba(255,250,232,.12)');veil.addColorStop(.3,'rgba(255,250,232,.38)');veil.addColorStop(.8,'rgba(255,250,232,.3)');veil.addColorStop(1,'rgba(255,250,232,0)');
  g.fillStyle=veil;g.fillRect(0,0,VW,horizon);
  if(VW/VH<=.8)[['leaf-left',0],['leaf-right',1]].forEach(function(l){
    var a=IMG[l[0]];if(!imgReady(a))return;
    var w=a.naturalWidth*.44*u,h=a.naturalHeight*.44*u;g.drawImage(a,l[1]?VW-w:0,0,w,h);
  });
  scene=cv;
}
function drawCloud(x,y,w,alpha){
  ctx.save();ctx.globalAlpha=alpha;
  [['#e6efe0',3],['#fffdf4',0]].forEach(function(k){
    ctx.fillStyle=k[0];ctx.beginPath();
    [[-.3,0,.13],[-.12,-.07,.17],[.1,-.1,.2],[.3,-.01,.14]].forEach(function(e){
      ctx.moveTo(x+(e[0]+e[2])*w,y+e[1]*w+k[1]);ctx.arc(x+e[0]*w,y+e[1]*w+k[1],e[2]*w,0,7);});
    ctx.rect(x-.3*w,y-.02*w+k[1],.6*w,.15*w);ctx.fill();
  });
  ctx.restore();
}
function drawSparkle(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.16,y-r*.16,x+r,y);ctx.quadraticCurveTo(x+r*.16,y+r*.16,x,y+r);
  ctx.quadraticCurveTo(x-r*.16,y+r*.16,x-r,y);ctx.quadraticCurveTo(x-r*.16,y-r*.16,x,y-r);ctx.fill();
}
function drawBackground(t){
  if(scene){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(scene,0,0);ctx.restore();}
  else{ctx.fillStyle='#c6ebec';ctx.fillRect(0,0,VW,VH);}
  clouds.forEach(function(c){
    var span=VW+c.w*1.4,x=((c.x+t*c.s)%span+span)%span-c.w*.7;
    drawCloud(x,c.y,c.w,c.a);
  });
  starsBg.forEach(function(st){
    var k=Math.sin(t*1.2+st.p);if(k<=0)return;
    ctx.globalAlpha=.75*k;drawSparkle(st.x,st.y,st.r*(.6+.4*k),'#fff');
  });
  ctx.globalAlpha=1;
}
function contactShadow(cx,cy,rx,ry,alpha){
  ctx.fillStyle='rgba(122,74,30,'+alpha+')';
  ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,7);ctx.fill();
}

/* ================= Drawing: boy mascot ================= */
/* Anak berpeci di kiri pelontar dengan bedug di sampingnya. Tiap pose:
   [lebar, tinggi, sumbu kaki] dalam piksel gambar; semua pose digambar
   dengan skala yang sama sehingga ukuran badannya tidak berubah.
   Urutan prioritas: menang, kalah, melempar, senang, membidik, cemas, diam. */
var POSE={idle:[327,486,153],aim:[337,487,140],'throw':[380,486,166],jump:[346,492,183],cheer:[362,514,180],sad:[328,467,149],worry:[326,467,154]};
var BOY_H=486,THROW_TIME=.46,boyShot=null,winT=0;
function drawPose(name,x,feetY,h,o){
  var m=POSE[name],k=h/BOY_H,ph=m[1]*k;
  ctx.save();ctx.translate(x,feetY-(o.y||0));ctx.rotate(o.rot||0);
  ctx.scale((o.flip?-1:1)*(2-(o.sy||1)),o.sy||1);
  drawArt('boy-'+name,(m[0]/2-m[2])*k,-ph/2,ph);
  ctx.restore();
}
/* Lompatan berulang: jongkok sebentar, melayang, lalu mendarat. */
function hopCycle(t,period,height){
  var p=(t%period)/period,ground=.2;
  if(p<ground)return {air:false,y:0,sy:1-.14*Math.sin(p/ground*Math.PI),n:Math.floor(t/period)};
  var q=(p-ground)/(1-ground);
  return {air:true,y:4*q*(1-q)*height,sy:1+.05*Math.cos(q*Math.PI*2),n:Math.floor(t/period)};
}
function drawBoy(t){
  var u=unit(),h=Math.min(124*u,(H-dangerY)*.64),feetY=groundY()+4*u,m=JIG.motion;
  var cx=Math.max(50*u,launcher.x-142*u),aimDir=aimAngle<-.1?-1:1,pose='idle',o={},c;
  /* menang: anak melompat maju ke samping pelontar sambil membesar, dan
     bertukar tempat dengan bedug */
  var go=won?Math.min(1,winT/.75):0;go=go*go*(3-2*go);
  drawArt('bedug',launcher.x-(80+66*go)*u,feetY-20*u,48*u);
  if(won){
    cx+=(launcher.x-74*u-cx)*go;h*=1+.3*go;
    c=hopCycle(winT,.68,52*u*m);pose=c.air?'jump':'cheer';
    o={y:c.y,sy:c.sy,flip:c.n%2===1,rot:c.air?Math.sin(winT*9)*.05*m:0};
  }else if(boyMood==='sad'){
    pose='sad';o={sy:1-.018*(1+Math.sin(t*1.8)),rot:Math.sin(t*.9)*.012};
  }else if(boyShot){
    /* melempar searah tembakan: badan memanjang lalu memantul kembali */
    var st=boyShot.t;pose='throw';
    o={flip:boyShot.dir<0,sy:1+.13*m*Math.exp(-8*st)*Math.cos(20*st),
      y:Math.sin(Math.min(1,st/.26)*Math.PI)*11*u*m,rot:boyShot.dir*.1*m*Math.exp(-7*st)};
  }else if(boyMood==='excited'){
    c=hopCycle(t,.5,24*u*m);pose=c.air?'jump':'cheer';o={y:c.y,sy:c.sy};
  }else if(boyMood==='happy'){
    c=hopCycle(t,.42,10*u*m);pose='cheer';o={y:c.y,sy:c.sy};
  }else if(aiming&&playing&&!paused&&!shopOpen){
    /* ancang-ancang: condong menjauhi arah tembakan, sedikit bergetar */
    pose='aim';o={flip:aimDir<0,rot:-aimDir*(.04+Math.abs(aimAngle)*.05),sy:.965+.012*Math.sin(t*15)*m};
  }else if(boyMood==='worried'){
    pose='worry';cx+=Math.sin(t*26)*1.6*m;
  }else o={sy:1+.013*Math.sin(t*2.4)*m,rot:.014*Math.sin(t*1.2)*m};
  /* tangan yang terentang ke kiri tidak boleh terpotong tepi layar */
  var box=POSE[pose],reach=(o.flip?box[0]-box[2]:box[2])*h/BOY_H;
  cx=Math.max(cx,reach+4*u);
  contactShadow(cx,feetY,h*.27*(1-(o.y||0)/(h*1.1)),5*u,.24);
  drawPose(pose,cx,feetY+2*u,h,o);
  if(pose==='worry'){
    var ex=cx+h*.36,ey=feetY-h*.84;
    ctx.fillStyle='#7fd0ff';ctx.strokeStyle='#0f62c4';ctx.lineWidth=1.8;
    ctx.beginPath();
    ctx.moveTo(ex,ey-8);ctx.quadraticCurveTo(ex+6,ey+2,ex+4,ey+7);
    ctx.quadraticCurveTo(ex,ey+11,ex-4,ey+7);ctx.quadraticCurveTo(ex-6,ey+2,ex,ey-8);
    ctx.fill();ctx.stroke();
    strokedText('!',cx,feetY-h-6*u,24*u,'#ffd23c');
  }
}
function strokedText(text,x,y,size,fill){
  ctx.font='700 '+Math.round(size)+'px '+DISPLAY_FONT;ctx.textAlign='center';ctx.lineJoin='round';
  ctx.lineWidth=size*.26;ctx.strokeStyle=OUTLINE;ctx.strokeText(text,x,y+size*.05);
  ctx.fillStyle=fill;ctx.fillText(text,x,y);
}

/* ================= Drawing: launcher + aim ================= */
/* Exact shot path: a ray from the centre of the loaded bubble, reflecting
   off the side walls at the true mirror angle until it reaches the ceiling
   or the first bubble. The shot itself flies along this very path, so the
   ghost cell (and the bomb blast) is always exactly what will happen. */
function trajectoryPoints(){
  /* hitung pada posisi akhir grid, juga selagi baris baru masih turun */
  var slide=gridAnimY;gridAnimY=0;
  var tr=traceShot();gridAnimY=slide;
  return tr;
}
function traceShot(){
  var x=launcher.x,y=launcher.y-R*.4;
  var dx=Math.sin(aimAngle),dy=-Math.cos(aimAngle);
  var special=current?current.special:null;
  var pts=[[x,y]],bounces=[],impact=null,hit=null;
  var hitRad=R*1.86;
  for(var iter=0;iter<40&&!impact;iter++){
    var bestT=Infinity,bestType=null,bestCell=null,t;
    if(dx>1e-6){t=((W-OX-R)-x)/dx;if(t>.01){bestT=t;bestType='wall';}}
    else if(dx<-1e-6){t=((OX+R)-x)/dx;if(t>.01){bestT=t;bestType='wall';}}
    t=((TOP+R)-y)/dy;
    if(t>.01&&t<bestT){bestT=t;bestType='ceil';bestCell=null;}
    if(special!=='fire'){
      for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++){
        if(grid[r][c]===null)continue;
        var relX=cellX(r,c)-x,relY=cellY(r)-y;
        var proj=relX*dx+relY*dy;
        if(proj<=0)continue;
        var perp2=relX*relX+relY*relY-proj*proj;
        if(perp2>=hitRad*hitRad)continue;
        t=Math.max(0,proj-Math.sqrt(hitRad*hitRad-perp2));
        if(t<bestT){bestT=t;bestType='bubble';bestCell=[r,c];}
      }
    }
    if(bestType===null)break;
    x+=dx*bestT;y+=dy*bestT;
    pts.push([x,y]);
    if(bestType==='wall'){bounces.push([x,y]);dx=-dx;}
    else{impact=[x,y];hit=bestCell;}
  }
  var ghostCell=null,ghost=impact;
  if(impact&&special!=='fire'&&special!=='bomb'){
    ghostCell=findSnapCell(impact[0],impact[1],hit);
    if(ghostCell)ghost=[cellX(ghostCell[0],ghostCell[1]),cellY(ghostCell[0])];
  }
  var blast=special==='bomb'&&impact?bombCentre(impact[0],impact[1],hit):null;
  return {pts:pts,bounces:bounces,impact:impact,hit:hit,ghost:ghost,ghostCell:ghostCell,blast:blast,dir:[dx,dy],special:special};
}
/* Pelontar: laras anyaman ketupat di atas dudukan kayu. Laras berayun
   mengelilingi pusat bubble, jadi titik awal tembakan tidak pernah
   bergeser. Bibir laras digambar terakhir supaya bubble tampak duduk di
   dalamnya. Koordinat dalam satuan gambar 600×600, pusat bubble di (300,46). */
var LAUNCH={barrel:[180,60,240,340],rim:[180,60,240,340],base:[110,268,380,210]},shotKick=0,loadPop=1;
function launcherPart(name,s){
  var b=LAUNCH[name];
  drawArt('launcher-'+name,(b[0]+b[2]/2-300)*s,(b[1]+b[3]/2-46)*s,b[3]*s);
}
function drawLauncher(t){
  var u=unit(),lx=launcher.x,by=launcher.y-R*.4,s=.2*u,kick=shotKick*shotKick*9*u*JIG.motion;
  contactShadow(lx,by+86*u,46*u,5*u,.22);
  function swing(part){
    ctx.save();ctx.translate(lx,by);ctx.rotate(aimAngle*.11);ctx.translate(0,kick);
    launcherPart(part,s);ctx.restore();
  }
  swing('barrel');
  if(current&&!projectile){
    if(current.special){
      var gl=ctx.createRadialGradient(lx,by,2,lx,by,R*2.4);
      gl.addColorStop(0,'rgba(255,226,122,.85)');gl.addColorStop(1,'rgba(255,226,122,0)');
      ctx.fillStyle=gl;ctx.beginPath();ctx.arc(lx,by,R*2.4,0,7);ctx.fill();
    }
    /* uniform scale pulse only — the loaded bubble stays a perfect circle */
    drawBubble(current,lx,by,(1.18+Math.sin(t*3)*.02)*(.55+.45*loadPop));
  }
  swing('rim');
  ctx.save();ctx.translate(lx,by);ctx.translate(0,86*u);ctx.scale(1+shotKick*.05,1-shotKick*.07);ctx.translate(0,-86*u);
  launcherPart('base',s);ctx.restore();
}
function drawAim(t){
  if(!playing||paused||over||shopOpen||projectile||!current)return;
  var tr=trajectoryPoints();
  /* titik-titik mengalir dari pusat bubble mengikuti lintasan pantul,
     berwarna sama dengan bubble yang terpasang */
  var tint=current.special==='fire'?'#ff8a2e':current.special==='bomb'?'#8a57cf':COLORS[current.color].main;
  var gap=17,travelled=0,nextDot=R+9+(t*34)%gap;
  for(var i=0;i<tr.pts.length-1;i++){
    var ax=tr.pts[i][0],ay=tr.pts[i][1],bx=tr.pts[i+1][0],by=tr.pts[i+1][1];
    var segLen=Math.hypot(bx-ax,by-ay);
    if(segLen<.001)continue;
    var ux=(bx-ax)/segLen,uy=(by-ay)/segLen;
    while(nextDot<=travelled+segLen){
      var d=nextDot-travelled,px=ax+ux*d,py=ay+uy*d;
      ctx.beginPath();ctx.arc(px,py,5.2,0,7);ctx.fillStyle='#fff';ctx.fill();
      ctx.beginPath();ctx.arc(px,py,3.3,0,7);ctx.fillStyle=tint;ctx.fill();
      nextDot+=gap;
    }
    travelled+=segLen;
  }
  /* bounce markers on the walls */
  tr.bounces.forEach(function(p){
    ctx.beginPath();ctx.arc(p[0],p[1],8,0,7);
    ctx.fillStyle='#ffcb33';ctx.fill();ctx.lineWidth=2.6;ctx.strokeStyle=OUTLINE;ctx.stroke();
    drawSparkle(p[0],p[1],5,'#fff');
  });
  if(!tr.impact)return;
  if(tr.special==='bomb'){
    /* blast preview: translucent circle on the bubble that will be hit,
       every bubble whose centre falls inside it highlighted, with a count
       badge — exactly the set explodeBomb will destroy */
    var cx=tr.blast[0],cy=tr.blast[1]+gridAnimY;
    var cells=bombCells(cx,cy),pulse=.5+.5*Math.sin(t*6);
    ctx.save();
    ctx.beginPath();ctx.arc(cx,cy,R*BOMB_BLAST,0,7);
    ctx.fillStyle='rgba(255,90,40,'+(.15+.06*pulse)+')';ctx.fill();
    ctx.lineWidth=5.5;ctx.strokeStyle='rgba(255,255,255,.9)';ctx.stroke();
    ctx.setLineDash([9,6]);ctx.lineDashOffset=-t*22;ctx.lineWidth=3;ctx.strokeStyle='#e0332b';
    ctx.stroke();ctx.setLineDash([]);
    cells.forEach(function(cell){
      var bx=cellX(cell[0],cell[1]),by=cellY(cell[0]);
      ctx.beginPath();ctx.arc(bx,by,R*.92,0,7);
      ctx.fillStyle='rgba(255,240,200,'+(.26+.16*pulse)+')';ctx.fill();
      ctx.lineWidth=2.8;ctx.strokeStyle='#fff';ctx.stroke();
    });
    if(cells.length){
      var label='×'+cells.length,bh=30,bw=66;
      var tx=Math.max(bw/2+4,Math.min(W-bw/2-4,cx)),ty=Math.max(TOP+bh/2+2,cy-R*BOMB_BLAST-bh/2-3);
      roundRect(tx-bw/2,ty-bh/2,bw,bh,bh/2);
      ctx.fillStyle='#fff8e4';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=OUTLINE;ctx.stroke();
      drawArt('bomb',tx-15,ty-1,27);
      ctx.font='700 18px '+DISPLAY_FONT;ctx.textAlign='center';ctx.fillStyle='#c4242f';ctx.fillText(label,tx+14,ty+6);
    }
    ctx.restore();
    return;
  }
  /* ghost bubble on the exact cell where the shot will stick */
  if(tr.ghost&&tr.ghostCell){
    var gy=tr.ghost[1]+gridAnimY;
    ctx.save();
    ctx.globalAlpha=.5+.14*Math.sin(t*6);
    drawBubble(current,tr.ghost[0],gy,1);
    ctx.globalAlpha=1;
    ctx.setLineDash([6,5]);ctx.lineDashOffset=-t*14;ctx.lineWidth=2.6;ctx.strokeStyle='#fff';
    ctx.beginPath();ctx.arc(tr.ghost[0],gy,R*BUBBLE_FILL+1.5,0,7);ctx.stroke();
    ctx.restore();
  }
  /* arrowhead at the impact point, pointing along the final direction */
  var ang=Math.atan2(tr.dir[1],tr.dir[0]);
  ctx.save();ctx.translate(tr.impact[0]-tr.dir[0]*3,tr.impact[1]-tr.dir[1]*3);ctx.rotate(ang);
  ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-8.5);ctx.lineTo(-3.5,0);ctx.lineTo(-7,8.5);ctx.closePath();
  ctx.lineJoin='round';ctx.lineWidth=4.4;ctx.strokeStyle=OUTLINE;ctx.stroke();ctx.fillStyle='#ffcb33';ctx.fill();
  ctx.restore();
}
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  if(ctx.roundRect){ctx.roundRect(x,y,w,h,r);return;}
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function drawDangerLine(t){
  var near=false,u=unit();
  for(var dr=0;dr<grid.length;dr++)for(var dc=0;dc<grid[dr].length;dc++)
    if(grid[dr][dc]!==null&&cellY(dr)>dangerY-rowH*3.2)near=true;
  ctx.save();ctx.globalAlpha=near?.85+.15*Math.sin(t*9):.72;
  ctx.lineCap='round';ctx.setLineDash([13,11]);
  ctx.lineWidth=6.4;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.moveTo(9,dangerY);ctx.lineTo(W-9,dangerY);ctx.stroke();
  ctx.lineWidth=3.4;ctx.strokeStyle='#e4574a';ctx.stroke();
  ctx.setLineDash([]);
  ctx.font='700 '+(11*u)+'px '+DISPLAY_FONT;ctx.textAlign='center';
  ctx.globalAlpha=1;
  var label='GARIS BAHAYA',lw=ctx.measureText(label).width+18*u,lh=19*u,x=W-lw/2-8;
  roundRect(x-lw/2,dangerY-lh/2,lw,lh,lh/2);
  ctx.fillStyle='#e4574a';ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=OUTLINE;ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillText(label,x,dangerY+3.8*u);
  ctx.restore();
}

/* ================= Main loop ================= */
var lastTs=0;
function frame(ts){
  requestAnimationFrame(frame);
  var dt=Math.min(.033,(ts-lastTs)/1000||.016);lastTs=ts;
  var t=ts/1000;
  if(homeOpen)return; /* canvas tertutup penuh oleh menu pembuka */
  if(!paused&&!shopOpen){
    if(projectile)stepProjectile(dt);
    if(gridAnimY<0)gridAnimY=Math.min(0,gridAnimY+dt*rowH*3.2);
    if(spawnPop>0)spawnPop=Math.max(0,spawnPop-dt*2.2);
    if(boyShot&&(boyShot.t+=dt)>THROW_TIME)boyShot=null;
    if(shotKick>0)shotKick=Math.max(0,shotKick-dt*4.5);
    if(current&&!projectile&&loadPop<1)loadPop=Math.min(1,loadPop+dt*7);
    if(won)winT+=dt;
    syncJiggle();stepJiggle(dt);
    if(boyMoodT>0){boyMoodT-=dt;if(boyMoodT<=0&&boyMood!=='sad')boyMood='idle';}
    if(playing&&!over&&(boyMood==='idle')){
      var lowest=0;
      for(var r=0;r<grid.length;r++)for(var c=0;c<grid[r].length;c++)
        if(grid[r][c]!==null)lowest=Math.max(lowest,cellY(r));
      if(lowest>dangerY-rowH*3.2)boyMood='worried';
    }else if(boyMood==='worried'&&playing){
      var lowest2=0;
      for(var r2=0;r2<grid.length;r2++)for(var c2=0;c2<grid[r2].length;c2++)
        if(grid[r2][c2]!==null)lowest2=Math.max(lowest2,cellY(r2));
      if(lowest2<=dangerY-rowH*3.2)boyMood='idle';
    }
    particles=particles.filter(function(p){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;return p.life>0;});
    rings=rings.filter(function(p){p.life-=dt;
      if(p.maxR){var k=Math.max(0,1-p.life/(p.max||.45));p.r=p.maxR*(1-Math.pow(1-k,2));}
      else p.r+=dt*(p.big?340:170);
      return p.life>0;});
    falling=falling.filter(function(f){return !f.dead;});
    floaters=floaters.filter(function(f){f.life-=dt;f.y+=f.vy*dt;return f.life>0;});
    coinFx=coinFx.filter(function(c){
      c.t+=dt;
      if(c.t>=c.dur){pulseCoinBtn();return false;}
      return true;
    });
    if(shake>0)shake=Math.max(0,shake-dt*38);
  }
  ctx.save();
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  drawBackground(t);
  ctx.translate(stageX,0);
  if(playing||over)drawDangerLine(t);
  /* grid bubbles */
  var popScale=spawnPop>0?1-Math.sin(spawnPop*Math.PI)*.22:1;
  for(var gr=0;gr<grid.length;gr++)for(var gc=0;gc<grid[gr].length;gc++){
    var v=grid[gr][gc];if(v===null)continue;
    var je=jiggleEntry(gr,gc);
    if(je)drawBubbleDeformed({color:v,special:null},
      je.body.position.x,je.body.position.y,popScale,
      je.squashAngle,jiggleSquashOf(je.squashAmp,je.squashStart));
    else drawBubble({color:v,special:null},cellX(gr,gc),cellY(gr),popScale);
  }
  /* falling */
  falling.forEach(function(f){
    ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,f.alpha===undefined?1:f.alpha));
    drawBubbleDeformed({color:f.color,special:null},f.x,f.y,1,
      Math.PI/2,jiggleSquashOf(f.squashAmp,f.squashStart),f.rot-Math.PI/2);
    ctx.restore();
  });
  drawAim(t);
  /* projectile */
  if(projectile){
    if(projectile.special==='fire'||projectile.special==='bomb')
      burstTrail(projectile);
    /* pure round in flight too — no stretch, a perfect glossy circle */
    drawBubble(projectile,projectile.x,projectile.y,1);
  }
  drawBoy(t);
  drawLauncher(t);
  /* particles & rings */
  particles.forEach(function(p){
    ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;
    if(p.spark){drawSparkle(p.x,p.y,p.r*2.3,p.color);return;}
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
  });
  ctx.globalAlpha=1;
  rings.forEach(function(p){
    ctx.globalAlpha=Math.min(1,Math.max(0,p.life*1.8));ctx.strokeStyle=p.maxR?'#ff7a2e':'#fff6cf';ctx.lineWidth=p.maxR?6:3.4;
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.stroke();
  });
  ctx.globalAlpha=1;
  /* floaters */
  floaters.forEach(function(f){
    ctx.globalAlpha=Math.min(1,f.life*1.6);
    /* teks (dan ikonnya) selalu muat di layar: dikecilkan bila terlalu
       panjang, digeser bila muncul di dekat tepi */
    ctx.font='700 '+f.size+'px '+DISPLAY_FONT;
    var ic=f.icon?f.size*1.35:0,tw=ctx.measureText(f.text).width+ic,fit=Math.min(1,(W-24)/tw),half=tw*fit/2+8;
    var fx=Math.max(half,Math.min(W-half,f.x)),size=f.size*fit;ic*=fit;
    if(ic)drawArt(f.icon,fx-tw*fit/2+ic*.42,f.y-size*.36,Math.round(ic));
    strokedText(f.text,fx+ic/2,f.y,size,'#ffe27a');
  });
  ctx.globalAlpha=1;
  /* coins flying to the HUD balance */
  coinFx.forEach(function(c){
    if(c.t<0)return;
    var k=Math.min(1,c.t/c.dur),e=k*k*(3-2*k);
    var x=c.sx+(c.tx-c.sx)*e,y=c.sy+(c.ty-c.sy)*e-Math.sin(k*Math.PI)*46;
    drawArt('coin',x,y,Math.round(24-7*k));
  });
  ctx.restore();
}
function burstTrail(p){
  if(Math.random()<.7)particles.push({x:p.x+(Math.random()-.5)*R*.8,y:p.y+(Math.random()-.5)*R*.8,
    vx:-p.vx*.05,vy:40,life:.32,max:.32,r:2.4+Math.random()*3,color:p.special==='fire'?'#ff8a2a':'#b28be6'});
}

/* ================= Buttons ================= */
document.getElementById('playBtn').addEventListener('click',startGame);
document.getElementById('homeBest').addEventListener('click',function(){openShop();});
document.getElementById('settingsBtn').addEventListener('click',function(){audio();document.getElementById('settingsOverlay').hidden=false;});
document.getElementById('settingsCloseBtn').addEventListener('click',function(){document.getElementById('settingsOverlay').hidden=true;});
/* Keluar: kembali ke halaman daftar game. Kalau halaman itu tidak ada (game
   dipasang sendiri), coba tutup tab, lalu tampilkan pesan pamit. */
document.getElementById('exitBtn').addEventListener('click',function(){
  var hub=new URL('../index.html',location.href),dir=function(p){return p.replace(/index\.html$/,'');};
  function bye(){window.close();document.getElementById('homeNote').hidden=false;}
  if(location.protocol==='file:'){location.href=hub;return;}
  if(dir(hub.pathname)===dir(location.pathname)){bye();return;} /* game ada di akar situs */
  fetch(hub,{method:'HEAD'}).then(function(r){if(r.ok)location.href=hub;else bye();}).catch(bye);
});
document.getElementById('againBtn').addEventListener('click',startGame);
document.getElementById('winAgainBtn').addEventListener('click',startGame);
document.getElementById('winHomeBtn').addEventListener('click',goHome);
document.getElementById('winShopBtn').addEventListener('click',function(){openShop();});
document.getElementById('overHomeBtn').addEventListener('click',goHome);
document.getElementById('homeBtn').addEventListener('click',goHome);
document.getElementById('restartBtn').addEventListener('click',startGame);
document.getElementById('resumeBtn').addEventListener('click',function(){
  paused=false;document.getElementById('pauseOverlay').hidden=true;
});
document.getElementById('pauseBtn').addEventListener('click',function(){
  if(!playing||over)return;audio();
  paused=true;
  document.getElementById('pauseScoreVal').textContent=score.toLocaleString('id-ID');
  document.getElementById('pauseRows').textContent=rowsRemainingTotal();
  document.getElementById('pauseProg').textContent=runProgress()+'%';
  syncToggles();
  document.getElementById('pauseOverlay').hidden=false;
});
/* Suara & Musik: tombol bundar di menu pembuka dan sakelar di menu jeda
   memakai data-toggle yang sama */
function syncToggles(){
  document.querySelectorAll('[data-toggle]').forEach(function(b){
    var snd=b.getAttribute('data-toggle')==='sound',on=snd?soundOn:musicOn;
    b.classList.toggle('off',!on);b.setAttribute('aria-pressed',on);
    b.setAttribute('aria-label',(snd?'Suara':'Musik')+(on?' menyala':' mati'));
  });
}
function toggleAudio(kind){
  if(kind==='sound'){
    soundOn=!soundOn;localStorage.setItem('bsr_sound',soundOn?'1':'0');syncToggles();if(soundOn)SFX.power();
  }else{
    musicOn=!musicOn;localStorage.setItem('bsr_music',musicOn?'1':'0');syncToggles();
    if(musicOn){audio();startMusic();}else stopMusic();
  }
}
document.querySelectorAll('[data-toggle]').forEach(function(b){
  b.addEventListener('click',function(){toggleAudio(b.getAttribute('data-toggle'));});
});
document.addEventListener('visibilitychange',function(){
  if(document.hidden&&playing&&!over&&!paused)document.getElementById('pauseBtn').click();
});


/* ================= Boot ================= */
setScreen('home');
resize();
resetGame();
refreshHomeText();
syncToggles();
requestAnimationFrame(frame);
