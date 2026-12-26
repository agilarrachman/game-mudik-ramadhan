/* Bubble Shooter Ramadan — seluruh logika game.
   Titik edit utama dijelaskan di README.md (cari: COLORS, POWERS,
   totalRowsFor, BOMB_BLAST, BUBBLE_FILL, JIG). */
'use strict';
/* ================= Setup ================= */
var canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
var W=0,H=0,VW=0,VH=0,stageX=0,DPR=1,COLS=10,R=20,rowH=34,TOP=94,OX=5;
var launcher={x:0,y:0},dangerY=0;
var COLORS=[
 {name:'merah', main:'#ff4757',light:'#ff8f9a',dark:'#c81e33',icon:'flame'},
 {name:'biru',  main:'#1e9bff',light:'#7fd0ff',dark:'#0b5fc0',icon:'wave'},
 {name:'hijau', main:'#2ed573',light:'#8bf0ae',dark:'#149a4c',icon:'leaf'},
 {name:'kuning',main:'#ffb52e',light:'#ffd97a',dark:'#d98a00',icon:'star'},
 {name:'ungu',  main:'#a55eea',light:'#d3a6ff',dark:'#6d28c9',icon:'moon'},
 {name:'oranye',main:'#ff7f2a',light:'#ffb37a',dark:'#d65300',icon:'diamond'}
];
var POWERS=[
 {id:'fire', label:'API', img:'assets/bubble-side-bedug.png', shopImg:'assets/blob-bedug.png', price:60, desc:'Membakar semua bubble di jalur tembakannya — tembus sampai ke atas!',    icon:'<svg viewBox="0 0 24 24"><path d="M12 1.8c.9 3.8-3.8 5.7-3.8 9.5a3.9 3.9 0 0 0 7.8 0c0-1.9-1-3.3-1.9-4.7-.3 1.1-.9 1.9-1.9 2.4.6-2.7 0-5.2-.2-7.2z" fill="#ff6b2a"/><path d="M12 22.2a6.7 6.7 0 0 1-6.7-6.7C5.3 11 8.9 8 9.9 4.2c2.6 2 8.8 5.5 8.8 11.3A6.7 6.7 0 0 1 12 22.2z" fill="#ffb52e" opacity=".85"/><path d="M12 20a3.4 3.4 0 0 1-3.4-3.4c0-2.3 1.9-3.9 2.5-5.9 1.4 1.1 4.3 2.9 4.3 5.9A3.4 3.4 0 0 1 12 20z" fill="#ffe29a"/></svg>'},
 {id:'bomb', label:'BOM', img:'assets/bubble-side-ketupat.png', shopImg:'assets/blob-ketupat.png', price:40, desc:'Menghancurkan 5–7 bubble dalam lingkaran ledakan, plus bubble lepas yang ikut jatuh — totalnya bisa 5–10!',    icon:'<svg viewBox="0 0 24 24"><circle cx="11" cy="14.5" r="7.5" fill="#5a3a22"/><circle cx="11" cy="14.5" r="7.5" fill="none" stroke="#38220f" stroke-width="1.4"/><ellipse cx="8.2" cy="11.4" rx="2.6" ry="1.7" fill="#fff" opacity=".55" transform="rotate(-30 8.2 11.4)"/><rect x="9.4" y="5.4" width="3.4" height="3" rx="1" fill="#8a6d3b"/><path d="M12.8 5.6c1.8-2.4 4.4-2.6 6-1.4" stroke="#c98a2d" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M19.6 1.6l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" fill="#FFD45C"/></svg>'},
];

/* ================= State ================= */
var grid=[],parityBase=0,score=0,best=+(localStorage.getItem('bsr_best')||0);
var current=null,next=null,projectile=null,aimAngle=0,aiming=false,pointerIn=false;
var playing=false,paused=false,over=false,combo=0,shotsLeft=8,shake=0,gridAnimY=0;
var particles=[],falling=[],floaters=[],rings=[],starsBg=[],motes=[];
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
var COIN_ICON='<img src="assets/bubble-gold.png" alt="">';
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
  var floorY=H-104-R+10; /* resting centre height on the sand */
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
function drawIcon(g,icon,s){
  g.save();g.fillStyle='rgba(255,255,255,.92)';g.strokeStyle='rgba(255,255,255,.92)';
  var u=s/40;
  if(icon==='flame'){g.beginPath();g.moveTo(0,-11*u);g.bezierCurveTo(5*u,-4*u,8*u,-1*u,8*u,4*u);g.bezierCurveTo(8*u,10*u,4*u,13*u,0,13*u);g.bezierCurveTo(-5*u,13*u,-8*u,9*u,-8*u,4*u);g.bezierCurveTo(-8*u,-1*u,-4*u,-3*u,-3*u,-8*u);g.bezierCurveTo(-1*u,-5*u,1*u,-4*u,1.5*u,-2*u);g.bezierCurveTo(2*u,-6*u,1*u,-9*u,0,-11*u);g.fill();}
  else if(icon==='wave'){g.lineWidth=3.4*u;g.lineCap='round';[-6,1,8].forEach(function(y){g.beginPath();g.moveTo(-11*u,y*u);g.bezierCurveTo(-6*u,(y-5)*u,-2*u,(y+4)*u,2*u,y*u);g.bezierCurveTo(6*u,(y-4)*u,8*u,(y-2)*u,11*u,y*u);g.stroke();});}
  else if(icon==='leaf'){g.beginPath();g.moveTo(0,-12*u);g.bezierCurveTo(9*u,-6*u,10*u,4*u,0,12*u);g.bezierCurveTo(-10*u,4*u,-9*u,-6*u,0,-12*u);g.fill();g.strokeStyle='rgba(20,120,60,.55)';g.lineWidth=2*u;g.beginPath();g.moveTo(0,-9*u);g.lineTo(0,10*u);g.stroke();}
  else if(icon==='star'){g.beginPath();for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=(i%2?5.2:12)*u;var x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fill();}
  else if(icon==='moon'){g.beginPath();g.arc(1*u,0,11*u,Math.PI*.35,Math.PI*1.65);g.bezierCurveTo(-4*u,-6*u,-4*u,6*u,1*u,10.4*u);g.closePath();g.fill();
    g.beginPath();var sx=8*u,sy=-8*u;for(var j=0;j<10;j++){var a2=-Math.PI/2+j*Math.PI/5,rr2=(j%2?2:4.6)*u;var x2=sx+Math.cos(a2)*rr2,y2=sy+Math.sin(a2)*rr2;j?g.lineTo(x2,y2):g.moveTo(x2,y2);}g.closePath();g.fill();}
  else{g.save();g.rotate(Math.PI/4);g.fillRect(-7.5*u,-7.5*u,15*u,15*u);g.restore();
    g.fillStyle='rgba(180,80,0,.5)';g.beginPath();g.arc(0,0,3.4*u,0,7);g.fill();}
  g.restore();
}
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
function buildSprites(){
  sprites={};
  COLORS.forEach(function(col,i){
    makeSprite('c'+i,function(g,d){
      var r=d/2*BUBBLE_FILL;
      var grad=g.createRadialGradient(-r*.38,-r*.42,r*.08,0,0,r*1.12);
      grad.addColorStop(0,col.light);grad.addColorStop(.45,col.main);grad.addColorStop(1,col.dark);
      g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=grad;g.fill();
      /* glossy details, clipped to the circle so the highlight and the
         bottom rim light can never spill past the silhouette */
      g.save();
      g.beginPath();g.arc(0,0,r,0,7);g.clip();
      /* soft lower shading + rim light along the bottom inside edge */
      var shade=g.createRadialGradient(0,r*.55,r*.2,0,r*.55,r*1.05);
      shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.16)');
      g.fillStyle=shade;g.fillRect(-r,-r,r*2,r*2);
      g.beginPath();g.arc(0,0,r*.84,Math.PI*.18,Math.PI*.82);
      g.lineWidth=r*.15;g.strokeStyle='rgba(255,255,255,.32)';g.stroke();
      /* plain colour only — no ornament/icon inside normal bubbles;
         small white highlight, upper-left, fully inside the circle */
      g.beginPath();g.ellipse(-r*.38,-r*.47,r*.29,r*.155,-.6,0,7);
      g.fillStyle='rgba(255,255,255,.9)';g.fill();
      g.beginPath();g.arc(-r*.58,-r*.3,r*.075,0,7);
      g.fillStyle='rgba(255,255,255,.75)';g.fill();
      g.beginPath();g.arc(r*.42,r*.5,r*.12,0,7);
      g.fillStyle='rgba(255,255,255,.26)';g.fill();
      g.restore();
      /* outline drawn INSIDE the circle (stroke centred at r-lw/2, outer
         edge exactly r) so it is never cropped by sprite or neighbour */
      var lw=Math.max(2,d*.048);
      g.beginPath();g.arc(0,0,r-lw/2,0,7);
      g.lineWidth=lw;g.strokeStyle=col.dark;g.stroke();
      g.beginPath();g.arc(0,0,r-lw-Math.max(1,d*.012),0,7);
      g.lineWidth=Math.max(1,d*.02);g.strokeStyle='rgba(255,255,255,.35)';g.stroke();
    });
  });
  makeSprite('fire',function(g,d){
    var r=d/2*BUBBLE_FILL,grad=g.createRadialGradient(0,0,2,0,0,r);
    grad.addColorStop(0,'#fff3b0');grad.addColorStop(.45,'#ffb52e');grad.addColorStop(.8,'#ff6b2a');grad.addColorStop(1,'#d63c00');
    g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=grad;g.fill();
    var lw=Math.max(2,d*.04);
    g.beginPath();g.arc(0,0,r-lw/2,0,7);g.lineWidth=lw;g.strokeStyle='#d63c00';g.stroke();
    drawIcon(g,'flame',d*.62);
  });
  makeSprite('bomb',function(g,d){
    var r=d/2*BUBBLE_FILL,grad=g.createRadialGradient(-r*.4,-r*.45,r*.1,0,0,r*1.1);
    grad.addColorStop(0,'#9a6b45');grad.addColorStop(.5,'#5a3a22');grad.addColorStop(1,'#38220f');
    g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=grad;g.fill();
    var lw=Math.max(2,d*.04);
    g.beginPath();g.arc(0,0,r-lw/2,0,7);g.lineWidth=lw;g.strokeStyle='#FFD45C';g.stroke();
    g.fillStyle='#FFD45C';g.font='700 '+(d*.38)+'px Fredoka';g.textAlign='center';g.textBaseline='middle';g.fillText('✦',0,1);
    g.save();g.beginPath();g.arc(0,0,r,0,7);g.clip();
    g.beginPath();g.ellipse(-r*.36,-r*.48,r*.27,r*.145,-.6,0,7);g.fillStyle='rgba(255,255,255,.8)';g.fill();
    g.restore();
  });
}
function bubbleSprite(b){return b.special?sprites[b.special]:sprites['c'+b.color];}
/* Cropped artwork from the user's Ramadan asset sheet (assets/*.png):
   boy poses, ketupat, bedug, mosque, book, chicken, sheep, blob icons
   and bubble icons are the sheet's own elements with the cream
   background removed and the edge halo cleaned; bushes and lanterns
   are vector-drawn in the same style for sharpness. Normal gameplay
   bubbles are plain glossy colour with no ornament inside. */
var ASSETS=['boy-neutral','boy-happy','boy-wave','boy-run','ketupat','bedug',
  'mosque','book','chicken','sheep',
  'bubble-side-ketupat','bubble-side-bedug','bubble-gold'];
var IMG={};
ASSETS.forEach(function(n){var im=new Image();im.src='assets/'+n+'.png';IMG[n]=im;});
function imgReady(im){return im&&im.complete&&im.naturalWidth>0;}
function drawAsset(name,cx,cy,w,h,alpha){
  var im=IMG[name];if(!imgReady(im))return false;
  if(h==null)h=w*im.naturalHeight/im.naturalWidth;
  if(alpha!=null){ctx.save();ctx.globalAlpha=alpha;}
  ctx.drawImage(im,cx-w/2,cy-h/2,w,h);
  if(alpha!=null)ctx.restore();
  return true;
}
var SPECIAL_ASSET={fire:'bubble-side-bedug',bomb:'bubble-side-ketupat'};
function bubbleAsset(b){
  return 'assets/'+SPECIAL_ASSET[b.special]+'.png';
}
function drawBubble(b,x,y,scale){
  var d=R*2*(scale||1);
  /* Normal bubbles are plain glossy colour (canvas sprite, no ornament).
     Only special power-up bubbles keep their distinctive marker asset,
     sized to the same circle diameter so it cannot overlap neighbours. */
  if(b.special&&drawAsset(SPECIAL_ASSET[b.special],x,y,d*BUBBLE_FILL,d*BUBBLE_FILL))return;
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
  launcher.x=W/2;launcher.y=H-Math.max(158,Math.min(178,H*.19));
  dangerY=launcher.y-R*3.4;
  buildSprites();makeBg();
  var hud=document.getElementById('hud');
  hud.style.left=stageX+'px';hud.style.width=W+'px';hud.style.right='auto';
  var bar=document.getElementById('powerBar');
  bar.style.left=stageX+'px';bar.style.width=W+'px';bar.style.right='auto';
  document.getElementById('rowWarn').style.left=(stageX+W/2)+'px';
  var swap=document.getElementById('swapBtn');
  swap.style.left=(stageX+Math.min(W-72,launcher.x+86))+'px';
  swap.style.top=(launcher.y-28)+'px';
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
  starsBg=[];for(var i=0;i<110;i++)starsBg.push({x:Math.random()*VW,y:Math.random()*VH*.7,r:Math.random()*1.7+.5,p:Math.random()*7});
  motes=[];for(var j=0;j<26;j++)motes.push({x:Math.random()*VW,y:Math.random()*VH,r:Math.random()*2.6+1,s:Math.random()*.25+.08,p:Math.random()*7});
}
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
  inventory={fire:1,bomb:1};
  totalRows=totalRowsFor(loopLevel);
  rowsSpawned=INITIAL_ROWS;rowsLeftToSpawn=totalRows-INITIAL_ROWS;
  shotsLeft=shotsPerRow();
  for(var r=0;r<INITIAL_ROWS;r++)grid.push(genRow(r));
  current=newBubble();next=newBubble();
  syncJiggle();triggerRowJiggle(0.55);
  boyMood='idle';
  updateHUD();renderPowers();
  if(typeof shopRows!=='undefined'&&shopRows&&shopRows.fire)renderShop();
}
function startGame(){
  audio();resetGame();playing=true;updateHUD();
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
  document.getElementById('overTitle').innerHTML='Yah, Kena <span class="gold">Garis Bahaya!</span>';
  document.getElementById('finalScore').textContent=score.toLocaleString('id-ID');
  document.getElementById('recordWrap').innerHTML=isRecord&&score>0?'<span class="recordBadge">★ REKOR BARU! ★</span>':'';
  document.getElementById('overBest').textContent=isRecord?
    'Kamu memecahkan rekor sebelumnya! Coba lagi dan menangkan bonus koinnya!':
    'Skor terbaik: '+best.toLocaleString('id-ID')+'  •  Kurang '+Math.max(0,best-score).toLocaleString('id-ID')+' poin lagi untuk memecahkannya. Jangan menyerah — coba lagi, kamu pasti bisa!';
  document.getElementById('overCoins').innerHTML=COIN_ICON+'<span>+'+runCoins.toLocaleString('id-ID')+
    ' koin didapat &nbsp;•&nbsp; Saldo: '+coins.toLocaleString('id-ID')+' koin</span>';
  updateHUD();
  setTimeout(function(){document.getElementById('overOverlay').hidden=false;},650);
}
function winGame(){
  if(won)return;
  won=true;over=true;playing=false;projectile=null;current=null;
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
  addScore(500,W/2,H*.34,'BONUS MENANG! 🎉');
  addCoins(bonus,W/2,H*.4);
  floaters.push({x:W/2,y:H*.3,vy:-26,life:1.8,text:'🏆 MENANG! Semua bubble habis!',size:26});
  var isRecord=score>best;
  if(isRecord){best=score;localStorage.setItem('bsr_best',best);}
  /* quietly raise the difficulty for the next Main Lagi / Play */
  loopLevel=completedLoop+1;localStorage.setItem('bsr_loop',loopLevel);
  document.getElementById('winTitle').innerHTML='Kamu <span class="gold">MENANG!</span>';
  document.getElementById('winDesc').textContent='Semua '+totalRows+' baris bubble habis. Skor akhir kamu (termasuk bonus menang 500):';
  document.getElementById('winScore').textContent=score.toLocaleString('id-ID');
  document.getElementById('winRecordWrap').innerHTML=isRecord&&score>0?'<span class="recordBadge">★ REKOR BARU! ★</span>':'';
  document.getElementById('winBest').textContent=isRecord?
    'Kamu memecahkan rekor sebelumnya!':
    'Skor terbaik: '+best.toLocaleString('id-ID');
  document.getElementById('winCoins').innerHTML=COIN_ICON+'<span>+'+runCoins.toLocaleString('id-ID')+
    ' koin (bonus menang +'+bonus+') &nbsp;•&nbsp; Saldo: '+coins.toLocaleString('id-ID')+'</span>';
  document.getElementById('winNextInfo').textContent='▶ Main lagi — tantangannya makin seru dan bonusnya makin besar! ('+
    totalRowsFor(loopLevel)+' baris • bonus menang +'+winBonusFor(loopLevel)+' koin)';
  updateHUD();
  setTimeout(function(){document.getElementById('winOverlay').hidden=false;},850);
}
function refreshHomeText(){
  document.getElementById('homeDesc').innerHTML=
    'Habiskan <b>'+totalRowsFor(loopLevel)+' baris</b> sebelum garis bahaya • '+
    'Bonus menang <b>+'+winBonusFor(loopLevel)+' koin</b>';
  document.getElementById('homeBest').innerHTML=(best>0?'★ Skor terbaik: '+best.toLocaleString('id-ID')+' &nbsp;•&nbsp; ':'')+
    COIN_ICON+' '+coins.toLocaleString('id-ID')+' koin';
}
function goHome(){
  playing=false;paused=false;over=false;projectile=null;
  document.getElementById('pauseOverlay').hidden=true;
  document.getElementById('overOverlay').hidden=true;
  document.getElementById('winOverlay').hidden=true;
  document.getElementById('homeOverlay').hidden=false;
  resetGame();refreshHomeText();
}

/* ================= Coins ================= */
function saveCoins(){localStorage.setItem('bsr_coins',coins);}
function addCoins(n,x,y){
  if(n<=0)return;
  coins+=n;runCoins+=n;saveCoins();
  floaters.push({x:x,y:y+22,vy:-40,life:1,text:'🪙 +'+n,size:16});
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
    floaters.push({x:W/2,y:H*.42,vy:-30,life:1.4,text:'🎁 '+(id==='fire'?'Api':'Bom')+' +1!',size:22});
    addCoins(25,W/2,H*.46);
  }
  updateHUD();
}
function burst(x,y,colorIdx,n){
  var col=colorIdx===null?'#FFD45C':COLORS[colorIdx].main;
  for(var i=0;i<(n||12);i++){
    var a=Math.random()*Math.PI*2,sp=60+Math.random()*190;
    particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-50,life:.55+Math.random()*.4,max:.9,r:2+Math.random()*3.6,color:Math.random()<.3?'#FFF0CE':col});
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
      floaters.push({x:W/2,y:H*.4,vy:-28,life:1.3,text:'💣 Bonus Bom +1!',size:20});}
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
    addScore(500,W/2,H*.38,'BERSIH! 🎉');SFX.record();boyMood='excited';boyMoodT=1.6;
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
        text:rowsLeftToSpawn>0?'Baris baru turun! Sisa '+rowsRemainingTotal()+' baris':'Baris terakhir! Habiskan semuanya! 🎉',size:17});
    }
  }
  /* once the last row has entered, no new row ever comes again */
  current=next;next=newBubble();sanitizeQueue();updateHUD();
  if(checkDanger())gameOver();
}

/* ================= Shooting ================= */
function shoot(){
  if(!playing||paused||over||projectile||!current)return;
  var sp=Math.max(820,H*1.15);
  projectile={x:launcher.x,y:launcher.y-R*.4,vx:Math.sin(aimAngle)*sp,vy:-Math.cos(aimAngle)*sp,
    color:current.color,special:current.special,trail:[]};
  current=null;SFX.shoot();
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
function landProjectile(p,hitCell){
  var shotSpeed=Math.hypot(p.vx||0,p.vy||0)||1;
  var shotDirX=(p.vx||0)/shotSpeed,shotDirY=(p.vy||0)/shotSpeed;
  var bestCell=findSnapCell(p.x,p.y,hitCell);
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
function explodeBomb(p,hitCell){
  var ctr=bombCentre(p.x,p.y,hitCell),cx=ctr[0],cy=ctr[1];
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
function stepProjectile(dt){
  var p=projectile;if(!p)return;
  /* fine substeps so the real impact point matches the aim preview */
  var steps=Math.max(3,Math.ceil(Math.hypot(p.vx,p.vy)*dt/(R*.14))),sdt=dt/steps;
  for(var s=0;s<steps;s++){
    if(!projectile)return;
    p.x+=p.vx*sdt;p.y+=p.vy*sdt;
    if(p.x<OX+R){p.x=OX+R;p.vx=Math.abs(p.vx);}
    if(p.x>W-OX-R){p.x=W-OX-R;p.vx=-Math.abs(p.vx);}
    if(p.special==='fire'){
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
      continue;
    }
    var hit=null;
    for(var r2=0;r2<grid.length&&!hit;r2++)for(var c2=0;c2<grid[r2].length;c2++){
      if(grid[r2][c2]===null)continue;
      var dx2=cellX(r2,c2)-p.x,dy2=cellY(r2)-p.y;
      if(dx2*dx2+dy2*dy2<Math.pow(R*1.86,2)){hit=[r2,c2];break;}
    }
    if(hit||p.y<=TOP+R){
      var done=p;projectile=null;
      if(done.special==='bomb')explodeBomb(done,hit);
      else landProjectile(done,hit);
      return;
    }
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
  var b=document.createElement('button');b.className='power';b.setAttribute('aria-label','Power-up '+pw.label);
  b.innerHTML='<img src="'+pw.img+'" alt=""><span class="count">0</span><span class="plabel">'+pw.label+'</span>';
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
    b.classList.toggle('empty',!n);
    b.classList.toggle('armed',!!(current&&current.special===pw.id));
  });
}

/* ================= Shop ================= */
var shopRows={};
(function buildShop(){
  var list=document.getElementById('shopList');
  POWERS.forEach(function(pw){
    var row=document.createElement('div');row.className='shopRow';
    row.innerHTML='<span class="shopIco"><img src="'+pw.shopImg+'" alt=""></span>'+
      '<span class="shopInfo"><span class="shopName">'+pw.label+'<span class="stok"></span></span>'+
      '<div class="shopDesc">'+pw.desc+'<span class="kurang"></span></div></span>'+
      '<button class="buyBtn" aria-label="Beli '+pw.label+' seharga '+pw.price+' koin">'+COIN_ICON+pw.price+'</button>';
    row.querySelector('.buyBtn').addEventListener('click',function(){buyPower(pw.id);});
    list.appendChild(row);shopRows[pw.id]=row;
  });
})();
function renderShop(highlightId){
  document.getElementById('shopSaldoVal').textContent=coins.toLocaleString('id-ID');
  POWERS.forEach(function(pw){
    var row=shopRows[pw.id],btn=row.querySelector('.buyBtn'),kurang=row.querySelector('.kurang');
    row.querySelector('.stok').textContent='• Stok: '+(inventory[pw.id]||0);
    row.classList.toggle('hl',pw.id===highlightId);
    if(coins>=pw.price){btn.disabled=false;kurang.textContent='';}
    else{btn.disabled=true;kurang.textContent=' — kurang '+(pw.price-coins)+' koin lagi';}
  });
}
function openShop(highlightId){
  audio();shopOpen=true;aiming=false;
  document.getElementById('shopCloseBtn').innerHTML=playing?'▶&nbsp; LANJUT MAIN':'✕&nbsp; TUTUP';
  renderShop(highlightId);
  document.getElementById('shopOverlay').hidden=false;
  if(highlightId&&shopRows[highlightId])
    shopRows[highlightId].scrollIntoView({block:'nearest'});
}
function closeShop(){
  shopOpen=false;
  document.getElementById('shopOverlay').hidden=true;
}
function buyPower(id){
  var pw=null;POWERS.forEach(function(p){if(p.id===id)pw=p;});
  if(!pw)return;
  if(coins<pw.price){SFX.error();renderShop(id);return;}
  coins-=pw.price;saveCoins();inventory[id]++;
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
  document.getElementById('comboTxt').textContent=combo>=2?'🔥 COMBO ×'+(1+(combo-1)*.5):
    '🏆 Menang '+prog+'%';
  var warn=document.getElementById('rowWarn');
  if(playing&&!over){
    warn.hidden=false;
    if(rowsLeftToSpawn<=0){
      warn.textContent='Sisa '+rowsRemainingTotal()+' baris • Habiskan semuanya!';
      warn.classList.remove('hot');
    }else if(shotsLeft<=1){
      warn.textContent='⚠ Baris baru setelah tembakan ini! • Sisa '+rowsRemainingTotal()+' baris';
      warn.classList.add('hot');
    }else{
      warn.textContent='Sisa '+rowsRemainingTotal()+' baris • Baris baru: '+shotsLeft+' tembakan';
      warn.classList.remove('hot');
    }
  }else warn.hidden=true;
  if(next){
    var nb=document.getElementById('nextBubble');
    if(next.special){
      /* contain, not cover: the whole icon stays inside the circle */
      nb.style.background='url('+bubbleAsset(next)+') center/88% no-repeat, '+
        'radial-gradient(circle at 36% 32%,#fffdf4,#f3dfae)';
    }else{
      var nc=COLORS[next.color];
      /* round highlight inside the round bubble, same glossy recipe as
         the canvas sprites */
      nb.style.background='radial-gradient(circle at 34% 26%,rgba(255,255,255,.92) 0 16%,rgba(255,255,255,0) 42%),'+
        'radial-gradient(circle at 36% 32%,'+nc.light+','+nc.main+' 52%,'+nc.dark+' 100%)';
    }
  }
  renderPowers();
}

/* ================= Drawing: background ================= */
/* Scene from the asset-sheet mockup, adapted to portrait full-screen
   (no framed board): pale cream sky, soft clouds, faint mosque
   silhouette, hanging lanterns, layered green bushes rooted in the
   bottom corners and a sand strip along the bottom where the
   launcher stands. */
var OUTLINE='rgba(107,63,29,.85)';
function sandTopY(){return H-104;}
function drawCloud(x,y,w,alpha){
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#ffffff';
  [[0,0,.5,.30],[-.3,.05,.34,.22],[.3,.05,.36,.24],[.05,-.1,.34,.26]].forEach(function(e){
    ctx.beginPath();ctx.ellipse(x+e[0]*w,y+e[1]*w,e[2]*w,e[3]*w*.62,0,0,7);ctx.fill();
  });
  ctx.restore();
}
function drawMosqueSilhouette(){
  /* Soft distant mosque: rounded forms filled with a vertical gradient
     that fades out into the sand — no boxy block, no hard cut at the
     ground line. Drawn over the sand so the base melts into it. */
  var base=sandTopY()+26,cx=stageX+W*.70,ds=Math.max(.72,Math.min(1.05,W/460));
  var grad=ctx.createLinearGradient(0,base-158*ds,0,base+6);
  grad.addColorStop(0,'rgba(126,168,96,.34)');
  grad.addColorStop(.72,'rgba(126,168,96,.26)');
  grad.addColorStop(1,'rgba(126,168,96,0)');
  ctx.save();ctx.fillStyle=grad;
  /* distant rounded tree mounds on the horizon (no lollipop trunks) */
  [[stageX+W*.15,46],[stageX+W*.30,32],[stageX+W*.90,38]].forEach(function(tr){
    var r=tr[1]*ds;
    ctx.beginPath();
    ctx.ellipse(tr[0],base-r*.42,r,r*.62,0,Math.PI,0);
    ctx.ellipse(tr[0]-r*.55,base-r*.2,r*.55,r*.4,0,Math.PI,0);
    ctx.ellipse(tr[0]+r*.55,base-r*.2,r*.55,r*.4,0,Math.PI,0);
    ctx.lineTo(tr[0]+r*1.1,base);ctx.lineTo(tr[0]-r*1.1,base);ctx.closePath();ctx.fill();
  });
  /* hall with rounded shoulders, sides sloping gently to the ground */
  ctx.beginPath();
  ctx.moveTo(cx-78*ds,base);
  ctx.quadraticCurveTo(cx-78*ds,base-52*ds,cx-58*ds,base-60*ds);
  ctx.lineTo(cx+58*ds,base-60*ds);
  ctx.quadraticCurveTo(cx+78*ds,base-52*ds,cx+78*ds,base);
  ctx.closePath();ctx.fill();
  /* side domes */
  [-56,56].forEach(function(dx){
    ctx.beginPath();
    ctx.moveTo(cx+(dx-24)*ds,base-58*ds);
    ctx.bezierCurveTo(cx+(dx-24)*ds,base-84*ds,cx+(dx-8)*ds,base-88*ds,cx+dx*ds,base-98*ds);
    ctx.bezierCurveTo(cx+(dx+8)*ds,base-88*ds,cx+(dx+24)*ds,base-84*ds,cx+(dx+24)*ds,base-58*ds);
    ctx.closePath();ctx.fill();
  });
  /* main dome */
  ctx.beginPath();
  ctx.moveTo(cx-46*ds,base-60*ds);
  ctx.bezierCurveTo(cx-46*ds,base-104*ds,cx-16*ds,base-112*ds,cx,base-128*ds);
  ctx.bezierCurveTo(cx+16*ds,base-112*ds,cx+46*ds,base-104*ds,cx+46*ds,base-60*ds);
  ctx.closePath();ctx.fill();
  ctx.fillRect(cx-2*ds,base-142*ds,4*ds,16*ds);
  /* crescent finial */
  ctx.beginPath();ctx.arc(cx,base-148*ds,6*ds,Math.PI*.3,Math.PI*1.7);
  ctx.bezierCurveTo(cx-4*ds,base-152*ds,cx-4*ds,base-144*ds,cx,base-142.4*ds);
  ctx.closePath();ctx.fill();
  /* minarets with rounded caps, feet fading with the same gradient */
  [-96,96].forEach(function(dx){
    ctx.beginPath();
    ctx.moveTo(cx+(dx-7)*ds,base);
    ctx.lineTo(cx+(dx-6)*ds,base-96*ds);
    ctx.quadraticCurveTo(cx+dx*ds,base-126*ds,cx+(dx+6)*ds,base-96*ds);
    ctx.lineTo(cx+(dx+7)*ds,base);
    ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.ellipse(cx+dx*ds,base-94*ds,11*ds,5*ds,0,0,7);ctx.fill();
  });
  /* soft arched door + windows in sky tone, low alpha so they glow
     rather than punch a hard hole */
  ctx.fillStyle='rgba(253,246,216,.38)';
  ctx.beginPath();ctx.arc(cx,base-30*ds,11*ds,Math.PI,0);
  ctx.rect(cx-11*ds,base-30*ds,22*ds,30*ds);ctx.fill();
  [-38,38].forEach(function(dx){
    ctx.beginPath();ctx.arc(cx+dx*ds,base-34*ds,6*ds,Math.PI,0);
    ctx.rect(cx+(dx-6)*ds,base-34*ds,12*ds,16*ds);ctx.fill();
  });
  ctx.restore();
}
/* Layered rounded bush rooted in a bottom corner: overlapping lobes in
   three greens give a scalloped, organic inner edge — no sliced strip,
   no straight vertical cut. Vector-drawn, so it stays razor sharp at
   any DPR. Sits behind the power buttons and never reaches the boy,
   launcher or next bubble. */
function drawBush(side){
  var s=(W<430?.8:1)*Math.max(.78,Math.min(1.06,H/860));
  ctx.save();
  ctx.translate(side<0?stageX:stageX+W,VH+6);
  ctx.scale((side<0?1:-1)*s,s);
  var back=[[6,-158,40],[40,-140,36],[16,-116,46],[54,-98,33],[12,-78,48],[50,-58,35],[10,-34,46],[52,-20,32],[14,-2,44],[58,2,30]];
  var mid=[[20,-132,30],[48,-112,26],[26,-92,34],[58,-72,24],[22,-54,36],[54,-36,25],[24,-14,34]];
  var front=[[30,-104,20],[52,-84,16],[34,-66,22],[56,-46,15],[36,-26,20],[58,-12,13]];
  function lobes(list,color){
    ctx.fillStyle=color;ctx.beginPath();
    list.forEach(function(l){ctx.moveTo(l[0]+l[2],l[1]);ctx.arc(l[0],l[1],l[2],0,7);});
    ctx.fill();
  }
  lobes(back,'#5c8a3c');
  lobes(mid,'#74a83a');
  lobes(front,'#8fbf4d');
  /* soft shade pooling at the root, clipped to the lobe silhouette so
     no rectangular tint ever leaks past the foliage */
  ctx.save();ctx.beginPath();
  back.concat(mid,front).forEach(function(l){
    ctx.moveTo(l[0]+l[2],l[1]);ctx.arc(l[0],l[1],l[2],0,7);
  });
  ctx.clip();
  var sh=ctx.createLinearGradient(0,-70,0,6);
  sh.addColorStop(0,'rgba(46,84,32,0)');sh.addColorStop(1,'rgba(46,84,32,.34)');
  ctx.fillStyle=sh;ctx.fillRect(-46,-70,150,76);
  ctx.restore();
  /* leaf speckles */
  ctx.fillStyle='rgba(255,255,230,.35)';
  [[34,-122],[58,-96],[28,-80],[62,-60],[40,-42],[66,-28],[30,-18]].forEach(function(p){
    ctx.beginPath();ctx.ellipse(p[0],p[1],5,2.6,-.6,0,7);ctx.fill();
  });
  ctx.fillStyle='rgba(46,84,32,.4)';
  [[18,-100],[46,-74],[20,-46],[48,-16]].forEach(function(p){
    ctx.beginPath();ctx.ellipse(p[0],p[1],6,3,.5,0,7);ctx.fill();
  });
  /* whole little white flowers, fully inside the bush and clear of the
     power-button row so none peeks out from behind a button */
  [[28,-36],[32,-96],[50,-130]].forEach(function(p){
    ctx.fillStyle='#fffdf4';
    for(var i=0;i<5;i++){
      var a=i/5*Math.PI*2-Math.PI/2;
      ctx.beginPath();
      ctx.ellipse(p[0]+Math.cos(a)*5.4,p[1]+Math.sin(a)*5.4,4.4,3.4,a,0,7);ctx.fill();
    }
    ctx.beginPath();ctx.arc(p[0],p[1],3.4,0,7);ctx.fillStyle='#f2b33d';ctx.fill();
  });
  ctx.restore();
}
/* Hanging lantern drawn as crisp vector art (the sheet crop was only
   48px wide and upscaled blurry); same gold Ramadan lantern look. */
function drawLantern(x,t,phase){
  ctx.save();ctx.translate(x,54);ctx.rotate(Math.sin(t*1.1+phase)*.06);
  var glow=ctx.createRadialGradient(0,50,2,0,50,54);
  glow.addColorStop(0,'rgba(255,205,90,.45)');glow.addColorStop(1,'rgba(255,205,90,0)');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,50,54,0,7);ctx.fill();
  ctx.strokeStyle='rgba(107,63,29,.85)';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.moveTo(0,-54);ctx.lineTo(0,8);ctx.stroke();
  /* crescent finial */
  ctx.fillStyle='#e09a10';
  ctx.beginPath();ctx.arc(0,2,6.5,Math.PI*.32,Math.PI*1.68);
  ctx.bezierCurveTo(-4.4,-2.4,-4.4,6.4,0,8.2);ctx.closePath();ctx.fill();
  /* cap */
  var gold=ctx.createLinearGradient(-16,0,16,0);
  gold.addColorStop(0,'#c98a1e');gold.addColorStop(.5,'#ffd45c');gold.addColorStop(1,'#c98a1e');
  ctx.fillStyle=gold;
  ctx.beginPath();ctx.moveTo(-13,26);ctx.quadraticCurveTo(0,8,13,26);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(107,63,29,.8)';ctx.lineWidth=1.8;ctx.stroke();
  /* glass body */
  var glass=ctx.createRadialGradient(0,48,2,0,48,26);
  glass.addColorStop(0,'#fff6c9');glass.addColorStop(.55,'#ffdf7e');glass.addColorStop(1,'#f2a93b');
  ctx.beginPath();
  ctx.moveTo(-12,26);ctx.quadraticCurveTo(-17,48,-10,70);
  ctx.lineTo(10,70);ctx.quadraticCurveTo(17,48,12,26);ctx.closePath();
  ctx.fillStyle=glass;ctx.fill();ctx.stroke();
  /* frame ribs + flame */
  ctx.strokeStyle='rgba(169,116,63,.75)';ctx.lineWidth=1.6;
  [-6,0,6].forEach(function(dx){
    ctx.beginPath();ctx.moveTo(dx,27);ctx.quadraticCurveTo(dx*1.5,48,dx*.85,69);ctx.stroke();
  });
  ctx.fillStyle='#ff8a2a';
  ctx.beginPath();ctx.moveTo(0,38);
  ctx.bezierCurveTo(5,46,5,52,0,56);ctx.bezierCurveTo(-5,52,-5,46,0,38);ctx.fill();
  ctx.fillStyle='#fff3b0';
  ctx.beginPath();ctx.moveTo(0,45);
  ctx.bezierCurveTo(2.6,49,2.6,52.4,0,54.4);ctx.bezierCurveTo(-2.6,52.4,-2.6,49,0,45);ctx.fill();
  /* base + drop finial */
  ctx.fillStyle=gold;
  ctx.beginPath();ctx.moveTo(-11,70);ctx.lineTo(11,70);ctx.lineTo(6,79);ctx.lineTo(-6,79);ctx.closePath();
  ctx.fill();ctx.strokeStyle='rgba(107,63,29,.8)';ctx.stroke();
  ctx.beginPath();ctx.arc(0,84,3.6,0,7);ctx.fillStyle='#e09a10';ctx.fill();ctx.stroke();
  ctx.restore();
}
function contactShadow(cx,cy,rx,ry,alpha){
  var g=ctx.createRadialGradient(cx,cy,1,cx,cy,rx);
  g.addColorStop(0,'rgba(122,74,43,'+alpha+')');
  g.addColorStop(.7,'rgba(122,74,43,'+(alpha*.45)+')');
  g.addColorStop(1,'rgba(122,74,43,0)');
  ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);ctx.translate(-cx,-cy);
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,rx,0,7);ctx.fill();ctx.restore();
}
function drawBackground(t){
  /* bright sky: pale mint-blue at the top melting into cream, like the
     mockup scene; never dark, bubbles stay high-contrast */
  var g=ctx.createLinearGradient(0,0,0,VH);
  g.addColorStop(0,'#d9eed6');g.addColorStop(.34,'#f2f2c8');
  g.addColorStop(.62,'#fdf6d8');g.addColorStop(.85,'#fbf0c2');g.addColorStop(1,'#f3dfae');
  ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  /* soft clouds */
  drawCloud(stageX+W*.24,H*.30,W*.42,.5);
  drawCloud(stageX+W*.82,H*.42,W*.36,.45);
  drawCloud(stageX+W*.45,H*.58,W*.5,.32);
  if(VW>W+160){drawCloud(stageX-W*.35,H*.36,W*.4,.4);drawCloud(stageX+W*1.35,H*.5,W*.4,.4);}
  /* small gold sparkles */
  starsBg.forEach(function(st){
    ctx.globalAlpha=.25+.4*Math.abs(Math.sin(t*1.4+st.p));
    ctx.fillStyle='#e8b93e';
    ctx.beginPath();ctx.arc(st.x,st.y,st.r,0,7);ctx.fill();
  });
  ctx.globalAlpha=1;
  /* sand strip along the bottom, top edge a gentle dune curve that
     melts into the sky (soft highlight, no hard ruled line) */
  var sy=sandTopY();
  var sg=ctx.createLinearGradient(0,sy-6,0,VH);
  sg.addColorStop(0,'#f9e9c0');sg.addColorStop(.25,'#f6e2b2');sg.addColorStop(1,'#eecf92');
  ctx.fillStyle=sg;
  ctx.beginPath();ctx.moveTo(0,VH);ctx.lineTo(0,sy+8);
  ctx.quadraticCurveTo(VW*.25,sy-4,VW*.5,sy+5);
  ctx.quadraticCurveTo(VW*.75,sy+12,VW,sy+2);
  ctx.lineTo(VW,VH);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,250,235,.75)';ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(0,sy+9);
  ctx.quadraticCurveTo(VW*.25,sy-3,VW*.5,sy+6);
  ctx.quadraticCurveTo(VW*.75,sy+13,VW,sy+3);ctx.stroke();
  ctx.strokeStyle='rgba(190,150,90,.28)';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(0,sy+14);
  ctx.quadraticCurveTo(VW*.25,sy+2,VW*.5,sy+11);
  ctx.quadraticCurveTo(VW*.75,sy+18,VW,sy+8);ctx.stroke();
  /* sand speckles + a pebble, like the mockup */
  ctx.fillStyle='rgba(190,150,90,.45)';
  for(var i=0;i<26;i++){
    var px=((i*137)%100)/100*VW,py=sy+14+((i*53)%70);
    ctx.beginPath();ctx.ellipse(px,py,3.4,1.7,0,0,7);ctx.fill();
  }
  ctx.fillStyle='rgba(255,250,235,.8)';
  ctx.beginPath();ctx.ellipse(stageX+W*.82,sy+34,15,7,0,0,7);ctx.fill();
  ctx.strokeStyle='rgba(169,116,63,.45)';ctx.lineWidth=1.6;ctx.stroke();
  /* distant mosque silhouette fading into the sand */
  drawMosqueSilhouette();
  /* whole layered bushes rooted in both bottom corners */
  drawBush(-1);drawBush(1);
  /* Wide-screen margins stay plain cream sky with soft clouds only —
     no floating decoration images beside the stage. */
  /* hanging lanterns in the top corners, behind bubbles */
  drawLantern(stageX+27,t,0);
  drawLantern(stageX+W-27,t,2.1);
  /* drifting motes */
  motes.forEach(function(m){
    m.y-=m.s;m.x+=Math.sin(t+m.p)*.18;if(m.y<TOP){m.y=VH;m.x=Math.random()*VW;}
    ctx.globalAlpha=.16+.2*Math.abs(Math.sin(t*2+m.p));
    ctx.fillStyle='#e8c96a';ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,7);ctx.fill();
  });
  ctx.globalAlpha=1;
}

/* ================= Drawing: boy mascot ================= */
/* The sheet's boy in a white peci, standing left of the ketupat
   launcher with a small bedug beside him, as in the mockup. Poses:
   neutral = idle/worried/sad, happy = pop, run = celebrating. */
function drawBoy(t){
  /* 116px tall from a 234px crop: downscaled ~2x, stays sharp */
  var h=Math.min(116,Math.max(100,W*.27));
  var feetY=sandTopY()+10;
  var cx=Math.max(52,launcher.x-118);
  var bounce=boyMood==='excited'?Math.abs(Math.sin(t*11))*11:
             boyMood==='happy'?Math.abs(Math.sin(t*7))*5:Math.sin(t*2.2)*1.8;
  if(boyMood==='worried')cx+=Math.sin(t*26)*1.6;
  var pose=boyMood==='excited'?'boy-run':boyMood==='happy'?'boy-happy':'boy-neutral';
  /* soft contact shadows so boy and bedug sit on the sand */
  contactShadow(cx,feetY+2,h*.34,7,.3);
  contactShadow(launcher.x-66,feetY+2,30,6,.3);
  /* small bedug between the boy and the launcher, whole and upright:
     the sheet crop lies diagonally, so counter-rotate it to stand on
     the sand with its drum head on top */
  ctx.save();ctx.translate(launcher.x-66,feetY-22);ctx.rotate(.46);
  drawAsset('bedug',0,0,58,50,1);
  ctx.restore();
  ctx.save();
  if(boyMood==='sad')ctx.filter='saturate(.55) brightness(.97)';
  var w=h*(IMG[pose]&&IMG[pose].naturalWidth?IMG[pose].naturalWidth/IMG[pose].naturalHeight:.65);
  drawAsset(pose,cx,feetY-h/2-bounce,w,h,1);
  ctx.restore();
  /* expression accents for worried / sad (nearest pose + face cue) */
  if(boyMood==='worried'||boyMood==='sad'){
    var ex=cx+w*.34,ey=feetY-h+16-bounce;
    ctx.fillStyle='#7fd0ff';ctx.strokeStyle='rgba(11,95,192,.7)';ctx.lineWidth=1.4;
    ctx.beginPath();
    ctx.moveTo(ex,ey-8);ctx.quadraticCurveTo(ex+6,ey+2,ex+4,ey+7);
    ctx.quadraticCurveTo(ex,ey+11,ex-4,ey+7);ctx.quadraticCurveTo(ex-6,ey+2,ex,ey-8);
    ctx.fill();ctx.stroke();
    if(boyMood==='worried'){
      ctx.font='700 19px Fredoka';ctx.textAlign='center';
      ctx.lineWidth=3.5;ctx.strokeStyle='rgba(107,63,29,.9)';
      ctx.strokeText('!',cx-w*.36,ey+2);ctx.fillStyle='#ff6b2a';
      ctx.fillText('!',cx-w*.36,ey+2);
    }
  }
}

/* ================= Drawing: launcher + aim ================= */
/* Exact shot path: a ray from the centre of the loaded bubble, reflecting
   off the side walls at the true mirror angle until it reaches the ceiling
   or the first bubble (same wall bounds and hit radius as the projectile).
   The ghost sits on the snapped grid cell where the bubble will stick. */
function trajectoryPoints(){
  var x=launcher.x,y=launcher.y-R*.4;
  var dx=Math.sin(aimAngle),dy=-Math.cos(aimAngle);
  var special=current?current.special:null;
  var pts=[[x,y]],bounces=[],impact=null,hit=null;
  var hitRad=R*1.86;
  for(var iter=0;iter<8&&!impact;iter++){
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
        t=proj-Math.sqrt(hitRad*hitRad-perp2);
        if(t>.01&&t<bestT){bestT=t;bestType='bubble';bestCell=[r,c];}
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
  return {pts:pts,bounces:bounces,impact:impact,hit:hit,ghost:ghost,ghostCell:ghostCell,dir:[dx,dy],special:special};
}
function drawLauncher(t){
  var lx=launcher.x,ly=launcher.y;
  /* soft contact shadow + green stand */
  contactShadow(lx,ly+70,52,9,.32);
  ctx.beginPath();ctx.ellipse(lx,ly+66,40,10,0,0,7);
  ctx.fillStyle='#74a83a';ctx.fill();
  ctx.lineWidth=2.4;ctx.strokeStyle=OUTLINE;ctx.stroke();
  ctx.beginPath();ctx.moveTo(lx-24,ly+66);ctx.quadraticCurveTo(lx,ly+44,lx+24,ly+66);
  ctx.quadraticCurveTo(lx,ly+74,lx-24,ly+66);ctx.closePath();
  ctx.fillStyle='#8fbf4d';ctx.fill();ctx.stroke();
  /* gold disc behind the ketupat, as in the mockup */
  var dg=ctx.createRadialGradient(lx-12,ly+12,4,lx,ly+30,44);
  dg.addColorStop(0,'#ffe9a8');dg.addColorStop(.6,'#ffd45c');dg.addColorStop(1,'#e09a10');
  ctx.beginPath();ctx.arc(lx,ly+30,40,0,7);ctx.fillStyle=dg;ctx.fill();
  ctx.lineWidth=2.6;ctx.strokeStyle=OUTLINE;ctx.stroke();
  /* the sheet's ketupat as the launcher body, leaning with the aim */
  ctx.save();ctx.translate(lx,ly+62);ctx.rotate(aimAngle*.32);
  drawAsset('ketupat',0,-38,62,91,1);
  ctx.restore();
  /* loaded bubble: centre fixed, the aim arrow and the shot both
     start exactly here */
  if(current&&!projectile){
    var bobY=ly-R*.4;
    if(current.special){
      var gl=ctx.createRadialGradient(lx,bobY,2,lx,bobY,R*2.1);
      gl.addColorStop(0,'rgba(255,212,92,.65)');gl.addColorStop(1,'rgba(255,212,92,0)');
      ctx.fillStyle=gl;ctx.beginPath();ctx.arc(lx,bobY,R*2.1,0,7);ctx.fill();
    }
    /* uniform scale pulse only — the loaded bubble stays a perfect
       circle at rest, never squashed oval */
    drawBubble(current,lx,bobY,1.18+Math.sin(t*3)*.02);
  }
}
function drawAim(t){
  if(!playing||paused||over||shopOpen||projectile||!current)return;
  var tr=trajectoryPoints();
  /* dotted arrow along the full bouncing path, starting at the centre of
     the loaded bubble (first dot just outside it) */
  var travelled=0,nextDot=R+9;
  for(var i=0;i<tr.pts.length-1;i++){
    var ax=tr.pts[i][0],ay=tr.pts[i][1],bx=tr.pts[i+1][0],by=tr.pts[i+1][1];
    var segLen=Math.hypot(bx-ax,by-ay);
    if(segLen<.001)continue;
    var ux=(bx-ax)/segLen,uy=(by-ay)/segLen;
    while(nextDot<=travelled+segLen){
      var d=nextDot-travelled,px=ax+ux*d,py=ay+uy*d;
      ctx.beginPath();ctx.arc(px,py,4.4,0,7);
      ctx.fillStyle='#ffffff';ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='rgba(107,63,29,.9)';ctx.stroke();
      nextDot+=16;
    }
    travelled+=segLen;
  }
  /* bounce markers on the walls */
  tr.bounces.forEach(function(p){
    ctx.beginPath();ctx.arc(p[0],p[1],7,0,7);
    ctx.fillStyle='rgba(255,212,92,.9)';ctx.fill();
    ctx.lineWidth=2.2;ctx.strokeStyle='#6b3f1d';ctx.stroke();
    ctx.beginPath();ctx.arc(p[0],p[1],2.4,0,7);ctx.fillStyle='#6b3f1d';ctx.fill();
  });
  if(!tr.impact)return;
  /* arrowhead at the impact point, pointing along the final direction */
  var ang=Math.atan2(tr.dir[1],tr.dir[0]);
  var hx=tr.impact[0]-tr.dir[0]*4,hy=tr.impact[1]-tr.dir[1]*4;
  ctx.save();ctx.translate(hx,hy);ctx.rotate(ang);
  ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-8);ctx.lineTo(-3.5,0);ctx.lineTo(-7,8);ctx.closePath();
  ctx.fillStyle='#FFD45C';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#6b3f1d';ctx.stroke();
  ctx.restore();
  if(tr.special==='bomb'){
    /* blast preview: translucent circle on the bubble that will be hit,
       every bubble whose centre falls inside it highlighted, with a count
       badge — exactly the set explodeBomb will destroy */
    var ctr=bombCentre(tr.impact[0],tr.impact[1],tr.hit),cx=ctr[0],cy=ctr[1];
    var cells=bombCells(cx,cy),pulse=.5+.5*Math.sin(t*6);
    ctx.save();
    ctx.beginPath();ctx.arc(cx,cy,R*BOMB_BLAST,0,7);
    ctx.fillStyle='rgba(255,90,40,'+(.13+.05*pulse)+')';ctx.fill();
    ctx.setLineDash([8,6]);ctx.lineWidth=2.8;ctx.strokeStyle='rgba(224,51,43,.9)';
    ctx.stroke();ctx.setLineDash([]);
    cells.forEach(function(cell){
      var bx=cellX(cell[0],cell[1]),by=cellY(cell[0]);
      ctx.beginPath();ctx.arc(bx,by,R*.94,0,7);
      ctx.fillStyle='rgba(255,240,200,'+(.28+.14*pulse)+')';ctx.fill();
      ctx.lineWidth=2.6;ctx.strokeStyle='rgba(255,255,255,.95)';ctx.stroke();
      ctx.beginPath();ctx.arc(bx,by,R*.94,0,7);
      ctx.lineWidth=1.4;ctx.strokeStyle='rgba(200,30,51,.85)';ctx.stroke();
    });
    if(cells.length){
      var label='💣 ×'+cells.length;
      ctx.font='700 14px Fredoka';ctx.textAlign='center';ctx.textBaseline='middle';
      var tw=ctx.measureText(label).width+18,ty=cy-R*BOMB_BLAST-13;
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(cx-tw/2,ty-11,tw,22,11);else ctx.rect(cx-tw/2,ty-11,tw,22);
      ctx.fillStyle='rgba(200,30,51,.92)';ctx.fill();
      ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
      ctx.fillStyle='#fff';ctx.fillText(label,cx,ty+1);
    }
    ctx.restore();
    return;
  }
  if(!tr.ghost||!tr.ghostCell)return;
  /* ghost bubble on the exact cell where the shot will stick */
  if(Math.hypot(tr.ghost[0]-tr.impact[0],tr.ghost[1]-tr.impact[1])>4){
    ctx.save();ctx.setLineDash([3,5]);ctx.lineWidth=2;ctx.strokeStyle='rgba(107,63,29,.65)';
    ctx.beginPath();ctx.moveTo(tr.impact[0],tr.impact[1]);ctx.lineTo(tr.ghost[0],tr.ghost[1]);ctx.stroke();ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha=.5+.14*Math.sin(t*6);
  drawBubble(current,tr.ghost[0],tr.ghost[1],1);
  ctx.globalAlpha=1;
  ctx.setLineDash([6,5]);ctx.lineWidth=2.6;ctx.strokeStyle='#6b3f1d';
  ctx.beginPath();ctx.arc(tr.ghost[0],tr.ghost[1],R*BUBBLE_FILL+2.5,0,7);ctx.stroke();
  ctx.restore();
}

/* ================= Main loop ================= */
var lastTs=0;
function frame(ts){
  requestAnimationFrame(frame);
  var dt=Math.min(.033,(ts-lastTs)/1000||.016);lastTs=ts;
  var t=ts/1000;
  if(!paused&&!shopOpen){
    if(projectile)stepProjectile(dt);
    if(gridAnimY<0)gridAnimY=Math.min(0,gridAnimY+dt*rowH*3.2);
    if(spawnPop>0)spawnPop=Math.max(0,spawnPop-dt*2.2);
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
  /* danger line */
  if(playing||over){
    var near=false;
    for(var dr=0;dr<grid.length;dr++)for(var dc=0;dc<grid[dr].length;dc++)
      if(grid[dr][dc]!==null&&cellY(dr)>dangerY-rowH*3.2)near=true;
    ctx.save();ctx.setLineDash([12,9]);
    ctx.strokeStyle=near?('rgba(224,51,43,'+(.7+.3*Math.sin(t*9))+')'):'rgba(224,51,43,.45)';
    ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(6,dangerY);ctx.lineTo(W-6,dangerY);ctx.stroke();
    ctx.setLineDash([]);ctx.font='900 10px Nunito';ctx.fillStyle=near?'#c81e33':'rgba(200,30,51,.8)';
    ctx.textAlign='right';ctx.fillText('GARIS BAHAYA',W-10,dangerY-6);ctx.restore();
  }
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
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
  });
  ctx.globalAlpha=1;
  rings.forEach(function(p){
    ctx.globalAlpha=Math.max(0,p.life*1.8);ctx.strokeStyle='#e09a10';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.stroke();
  });
  ctx.globalAlpha=1;
  /* floaters */
  floaters.forEach(function(f){
    ctx.globalAlpha=Math.min(1,f.life*1.6);
    ctx.font='700 '+f.size+'px Fredoka';ctx.textAlign='center';
    ctx.lineWidth=4;ctx.strokeStyle='rgba(107,63,29,.92)';
    ctx.strokeText(f.text,f.x,f.y);ctx.fillStyle='#ffe27a';ctx.fillText(f.text,f.x,f.y);
  });
  ctx.globalAlpha=1;
  /* coins flying to the HUD balance */
  coinFx.forEach(function(c){
    if(c.t<0)return;
    var k=Math.min(1,c.t/c.dur),e=k*k*(3-2*k);
    var x=c.sx+(c.tx-c.sx)*e,y=c.sy+(c.ty-c.sy)*e-Math.sin(k*Math.PI)*46;
    var r=9.5-3.5*k;
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle='#FFD45C';ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle='#b97a08';ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,r*.62,0,7);ctx.strokeStyle='#e09a10';ctx.lineWidth=1.4;ctx.stroke();
    ctx.beginPath();ctx.ellipse(x-r*.34,y-r*.42,r*.32,r*.18,-.6,0,7);
    ctx.fillStyle='rgba(255,255,255,.8)';ctx.fill();
  });
  ctx.restore();
}
function burstTrail(p){
  if(Math.random()<.7)particles.push({x:p.x+(Math.random()-.5)*R*.8,y:p.y+(Math.random()-.5)*R*.8,
    vx:-p.vx*.05,vy:40,life:.32,max:.32,r:2.4+Math.random()*3,color:p.special==='fire'?'#ff8a2a':'#8fbf4d'});
}

/* ================= Buttons ================= */
document.getElementById('playBtn').addEventListener('click',startGame);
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
  document.getElementById('pauseScore').textContent='Sisa '+rowsRemainingTotal()+' baris • Menuju menang '+runProgress()+'%  •  Skor: '+score.toLocaleString('id-ID')+'  •  Terbaik: '+Math.max(best,score).toLocaleString('id-ID')+'  •  🪙 '+coins.toLocaleString('id-ID')+' koin';
  syncToggles();
  document.getElementById('pauseOverlay').hidden=false;
});
function syncToggles(){
  document.getElementById('soundBtn').textContent=soundOn?'🔊 Suara: Nyala':'🔇 Suara: Mati';
  document.getElementById('musicBtn').textContent=musicOn?'🎵 Musik: Nyala':'🎵 Musik: Mati';
}
document.getElementById('soundBtn').addEventListener('click',function(){
  soundOn=!soundOn;localStorage.setItem('bsr_sound',soundOn?'1':'0');syncToggles();if(soundOn)SFX.power();
});
document.getElementById('musicBtn').addEventListener('click',function(){
  musicOn=!musicOn;localStorage.setItem('bsr_music',musicOn?'1':'0');syncToggles();
  if(musicOn){audio();startMusic();}else stopMusic();
});
document.addEventListener('visibilitychange',function(){
  if(document.hidden&&playing&&!over&&!paused)document.getElementById('pauseBtn').click();
});


/* ================= Boot ================= */
resize();
resetGame();
refreshHomeText();
syncToggles();
requestAnimationFrame(frame);
