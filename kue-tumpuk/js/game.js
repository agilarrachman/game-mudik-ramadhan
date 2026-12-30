(function(){
  "use strict";
  var M=window.Matter, Engine=M.Engine, Bodies=M.Bodies, Body=M.Body,
      Composite=M.Composite, Events=M.Events, Query=M.Query;

  /* ============ KONFIGURASI ============ */
  var W=420, H=600;                 /* ukuran dunia; canvas diskalakan dari sini */
  var TOP=24;                       /* ruang gambar di atas kotak untuk tali lentera */
  var DANGER_Y=124, FLOOR_Y=H-4, WALL_T=80;
  var STEP=1000/120;                /* langkah fisika tetap, tidak ikut fps HP */
  var MAX_CATCHUP=70;               /* ms yang boleh dikejar dalam satu frame */
  var DROP_DELAY=0.34, OVER_AFTER=3, SHAKE_WAIT=60, HAMMER_START=2, HAMMER_MAX=3;

  /* w/h mengikuti rasio asli tiap PNG. ch = radius sudut kue kotak;
     tanpa ch berarti badannya elips. */
  var LEVELS=[
    {name:"Mini Nastar",        img:"mini-nastar",        w:36,  h:35},
    {name:"Jumbo Nastar",       img:"jumbo-nastar",       w:52,  h:50},
    {name:"Kastengel",          img:"kastengel",          w:62,  h:39,  ch:12},
    {name:"Putri Salju",        img:"putri-salju",        w:88,  h:82,  board:true},
    {name:"Kue Semprit",        img:"kue-semprit",        w:108, h:101, board:true, fit:0.97},
    {name:"Lidah Kucing",       img:"lidah-kucing",       w:124, h:66,  ch:30, board:true},
    {name:"Toples Kue Lebaran", img:"toples-kue-lebaran", w:116, h:146, ch:16, board:true},
    {name:"Hampers Lebaran",    img:"hampers-lebaran",    w:160, h:168, ch:12, board:true}
  ];
  /* Di HP kue dibesarkan 18% supaya mudah dilihat dan dibidik. */
  if(window.matchMedia("(max-width:760px)").matches){
    LEVELS.forEach(function(L){
      L.w=Math.round(L.w*1.18); L.h=Math.round(L.h*1.18);
      if(L.ch) L.ch=Math.round(L.ch*1.18);
    });
  }
  var LAST=LEVELS.length-1;
  var MERGE_POINTS=[10,20,40,80,150,250,500];
  var DROP_POOL=[0,0,0,1,1,1,2,2,3];

  function $(id){ return document.getElementById(id); }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function fmt(n){ return n.toLocaleString("id-ID"); }
  function load(k,d){ try{ var v=localStorage.getItem(k); return v===null?d:v; }catch(e){ return d; } }
  function save(k,v){ try{ localStorage.setItem(k,String(v)); }catch(e){} }
  function randDrop(){ return DROP_POOL[Math.floor(Math.random()*DROP_POOL.length)]; }

  /* ============ STATE ============ */
  var mode="home";                  /* home | play | pause | over */
  var relaxed=load("kueSantai","0")==="1";
  var soundOn=load("kueSuara","1")==="1", musicOn=load("kueMusik","1")==="1";
  var score=0, shownScore=0, best=parseInt(load("kueRushBest","0"),10)||0, bestAtStart=best;
  var combo=0, comboTimer=0, topLevel=0;
  var current=randDrop(), next=randDrop();
  var aimX=W/2, cooldown=0, queued=false, previewT=1;
  var simT=0, acc=0, dangerT=0, danger=false, pileTop=H;
  var hammers=HAMMER_START, targeting=false, target=null, shakeLeft=0;
  var hasDropped=false;
  var cookies=[], merges=[], particles=[], floaters=[];

  /* ============ SUARA (WebAudio) ============ */
  var AC=null, musicTimer=null, musicStep=0;
  function audio(){
    if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ AC=null; } }
    if(AC && AC.state!=="running" && !document.hidden) AC.resume();
    return AC;
  }
  function note(freq,t0,dur,type,vol,slideTo){
    var ac=audio(); if(!ac) return;
    var t=ac.currentTime+t0, o=ac.createOscillator(), g=ac.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t+dur+0.05);
  }
  function tone(){ if(soundOn) note.apply(null,arguments); }
  var sfx={
    drop:function(){ tone(340,0,0.12,"sine",0.10,180); },
    click:function(){ tone(660,0,0.07,"triangle",0.10); },
    pop:function(lv){
      var f=420+lv*45;
      tone(f,0,0.10,"triangle",0.18); tone(f*1.335,0.05,0.12,"triangle",0.16); tone(f*1.5,0.10,0.16,"sine",0.14);
    },
    golden:function(){
      [523,659,784,1047,784,1047,1319].forEach(function(n,i){ tone(n,i*0.09,0.28,"triangle",0.16); });
    },
    bedug:function(){ tone(130,0,0.34,"sine",0.42,52); tone(310,0,0.07,"triangle",0.16,120); },
    shake:function(){ tone(180,0,0.2,"triangle",0.10,90); tone(520,0.12,0.12,"triangle",0.08); tone(660,0.2,0.12,"triangle",0.07); },
    over:function(){ tone(392,0,0.25,"triangle",0.16); tone(330,0.22,0.25,"triangle",0.16); tone(262,0.44,0.45,"triangle",0.18); }
  };
  var MELODY=[392,440,523,587,523,440,392,330, 349,392,440,523,440,392,349,294,
              392,440,523,587,659,587,523,440, 523,494,440,392,349,330,294,262];
  function musicTick(){
    if(!musicOn||document.hidden||mode==="pause") return;
    var n=MELODY[musicStep%MELODY.length];
    note(n,0,0.34,"triangle",0.05);
    if(musicStep%4===0) note(n/2,0,0.6,"sine",0.04);
    musicStep++;
  }
  function startMusic(){ if(!musicTimer) musicTimer=setInterval(musicTick,265); }

  /* ============ CANVAS & SPRITE ============ */
  var canvas=$("game"), ctx=canvas.getContext("2d");
  var game=$("gameScreen"), field=$("field"), board=$("board");
  var maxDpr=2.5, K=1;              /* K = piksel canvas per satuan dunia */
  var images=LEVELS.map(function(L){
    var im=new Image();
    im.onload=function(){ L.sprite=null; dirty=true; };
    im.src="images/"+L.img+(L.board?"-board":"")+".png";
    return im;
  });
  var dirty=true;

  /* Kue dicetak sekali ke canvas kecil seukuran tampilannya. Mengecilkan
     PNG 512px di setiap frame adalah beban gambar terbesar di HP. */
  function sprite(lv){
    var L=LEVELS[lv];
    if(L.sprite) return L.sprite;
    var im=images[lv];
    if(!im.complete||!im.naturalWidth) return null;
    var c=document.createElement("canvas"), s=c.getContext("2d");
    c.width=Math.ceil(L.w*K); c.height=Math.ceil(L.h*K);
    s.imageSmoothingEnabled=true; s.imageSmoothingQuality="high";
    s.drawImage(im,0,0,c.width,c.height);
    return (L.sprite=c);
  }
  function layout(){
    var wide=window.matchMedia("(min-aspect-ratio:1/1)").matches;
    var cs=getComputedStyle(field);
    var ah=field.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
    var aw=wide? game.clientWidth-2*(game.clientHeight<520?170:250)
               : field.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    if(ah<=0||aw<=0) return;
    var bw=Math.floor(Math.min(aw,ah*W/H,560));
    game.style.setProperty("--bw",bw+"px");
    game.style.setProperty("--bh",Math.round(bw*H/W)+"px");
    var cw=Math.round(bw*Math.min(window.devicePixelRatio||1,maxDpr));
    if(cw!==canvas.width){
      canvas.width=cw; canvas.height=Math.round(cw*(H+TOP)/W); K=cw/W;
      LEVELS.forEach(function(L){ L.sprite=null; });
      cap=null;
    }
    dirty=true;
  }

  /* ============ DUNIA FISIKA ============ */
  var engine=Engine.create({enableSleeping:false});
  engine.gravity.y=1.9;             /* jatuh cepat seperti game merge pada umumnya */
  engine.positionIterations=10; engine.velocityIterations=6; engine.constraintIterations=1;
  var world=engine.world;
  var wall={isStatic:true,friction:0.5,restitution:0};
  Composite.add(world,[
    Bodies.rectangle(W/2,FLOOR_Y+WALL_T/2,W+WALL_T*2,WALL_T,wall),
    Bodies.rectangle(3-WALL_T/2,H/2-H,WALL_T,H*4,wall),
    Bodies.rectangle(W-3+WALL_T/2,H/2-H,WALL_T,H*4,wall)
  ]);

  function makeCookie(lv,x,y,born){
    var L=LEVELS[lv], b, opts={
      restitution:0.06, friction:0.45, frictionStatic:0.6, frictionAir:0.008,
      density:0.0016, slop:0.02
    };
    if(L.ch){
      opts.chamfer={radius:L.ch,quality:4};
      b=Bodies.rectangle(x,y,L.w,L.h,opts);
    } else {
      var v=[], n=18, f=L.fit||1;
      for(var i=0;i<n;i++){
        var a=i/n*Math.PI*2;
        v.push({x:Math.cos(a)*L.w/2*f,y:Math.sin(a)*L.h/2*f});
      }
      b=Body.create(Object.assign({position:{x:x,y:y},vertices:v},opts));
    }
    b.cookie={ lv:lv, born:simT, size:1, px:x, py:y, pa:0,
      pop:1, popV:0, sq:0, sqV:0, ax:0, ay:1, hitAt:-1, flash:0 };
    if(born){
      /* Kue hasil gabungan tumbuh dulu, supaya tetangganya terdorong
         pelan dan tidak terlempar. */
      b.cookie.size=0.7; b.cookie.popV=5; b.cookie.flash=1;
      Body.scale(b,0.7,0.7);
    }
    Composite.add(world,b); cookies.push(b);
    return b;
  }
  function removeCookie(b){
    Composite.remove(world,b);
    var i=cookies.indexOf(b); if(i>=0) cookies.splice(i,1);
    b.cookie.gone=true;
  }

  function bump(b,x,y,power){
    var c=b.cookie;
    if(!c||simT-c.hitAt<0.09) return;
    c.hitAt=simT; c.ax=x; c.ay=y; c.sqV=Math.min(3.4,c.sqV+power*0.34);
  }
  function wantMerge(a,b){
    if(a.cookie&&b.cookie&&a.cookie.lv===b.cookie.lv&&a.cookie.lv<LAST) merges.push([a,b]);
  }
  Events.on(engine,"collisionStart",function(ev){
    ev.pairs.forEach(function(p){
      var a=p.bodyA, b=p.bodyB, n=p.collision.normal;
      wantMerge(a,b);
      var hit=Math.abs((b.velocity.x-a.velocity.x)*n.x+(b.velocity.y-a.velocity.y)*n.y);
      if(hit<1.8) return;
      /* normal bisa menghadap ke mana saja: arahkan dari a ke b */
      var s=((b.position.x-a.position.x)*n.x+(b.position.y-a.position.y)*n.y)<0?-1:1;
      bump(a,n.x*s,n.y*s,hit); bump(b,-n.x*s,-n.y*s,hit);
    });
  });
  Events.on(engine,"collisionActive",function(ev){
    ev.pairs.forEach(function(p){ wantMerge(p.bodyA,p.bodyB); });
  });

  /* Penggabungan dikerjakan setelah langkah fisika selesai, tidak di
     tengah-tengah solver. */
  function doMerges(){
    var list=merges; merges=[];
    list.forEach(function(p){
      var a=p[0], b=p[1];
      if(a.cookie.gone||b.cookie.gone) return;
      var lv=a.cookie.lv+1, L=LEVELS[lv];
      var x=clamp((a.position.x+b.position.x)/2,L.w/2+4,W-L.w/2-4);
      var y=Math.min((a.position.y+b.position.y)/2,FLOOR_Y-L.h/2);
      var vx=(a.velocity.x+b.velocity.x)*0.2, vy=(a.velocity.y+b.velocity.y)*0.2;
      removeCookie(a); removeCookie(b);
      var nb=makeCookie(lv,x,y,true);
      Body.setVelocity(nb,{x:vx,y:Math.min(vy,-1)});
      combo=comboTimer>0?combo+1:1; comboTimer=1.5;
      addScore(MERGE_POINTS[lv-1]+(combo>1?(combo-1)*5:0),x,y-L.h/2,lv);
      topLevel=Math.max(topLevel,lv);
      burst(x,y,lv>=6?24:12,lv>=6);
      if(lv>=6) sfx.golden(); else sfx.pop(lv);
      if(lv===6&&hammers<HAMMER_MAX){
        hammers++; updateTools();
        floaters.push({x:x,y:y+16,text:"+1 Palu",t:0,size:24,color:"#ff6f91"});
      }
      showCombo();
    });
  }
  function reach(b,dx,dy,d){        /* jarak pusat ke tepi kue pada satu arah */
    var L=LEVELS[b.cookie.lv], c=Math.cos(b.angle), s=Math.sin(b.angle);
    var u=(dx*c+dy*s)/d, v=(-dx*s+dy*c)/d;
    return Math.sqrt(L.w*L.w*u*u+L.h*L.h*v*v)/2;
  }
  function nearMerges(){            /* kue kembar yang diam nyaris bersentuhan */
    for(var i=0;i<cookies.length;i++) for(var j=i+1;j<cookies.length;j++){
      var a=cookies[i], b=cookies[j];
      if(a.cookie.lv!==b.cookie.lv||a.cookie.lv===LAST) continue;
      var dx=b.position.x-a.position.x, dy=b.position.y-a.position.y, d=Math.sqrt(dx*dx+dy*dy);
      if(d<0.01||d<(reach(a,dx,dy,d)+reach(b,dx,dy,d))*1.02) merges.push([a,b]);
    }
  }

  var tick=0;
  function step(){
    var i, b, c;
    for(i=0;i<cookies.length;i++){
      b=cookies[i]; c=b.cookie;
      c.px=b.position.x; c.py=b.position.y; c.pa=b.angle;
      if(c.size<1){
        var s=Math.min(1,c.size+0.022);
        Body.scale(b,s/c.size,s/c.size); c.size=s;
      }
    }
    Engine.update(engine,STEP);
    simT+=STEP/1000;
    if(++tick%12===0) nearMerges();
    if(merges.length) doMerges();
    for(i=0;i<cookies.length;i++){  /* pengaman: kue tidak boleh keluar kotak */
      b=cookies[i]; var L=LEVELS[b.cookie.lv];
      if(b.position.y>H+20||b.position.x<-20||b.position.x>W+20){
        Body.setPosition(b,{x:clamp(b.position.x,L.w/2+4,W-L.w/2-4),y:Math.min(b.position.y,FLOOR_Y-L.h/2)});
        Body.setVelocity(b,{x:0,y:0});
      }
    }
  }

  /* ============ SKOR & EFEK ============ */
  function addScore(pts,x,y,lv){
    score+=pts;
    /* gabungan beruntun di tempat yang sama: naikkan angka lama agar tidak bertumpuk */
    floaters.forEach(function(f){ if(Math.abs(f.x-x)<70&&Math.abs(f.y-y)<26) f.y-=26; });
    floaters.push({x:x,y:Math.max(y,40),text:"+"+pts,t:0,size:lv>=6?32:22,color:lv>=6?"#ffc233":"#ffffff"});
    if(score>best){ best=score; $("bestVal").textContent=fmt(best); }
  }
  var COLORS=["#ffd257","#ff9db4","#7ed08a","#ffffff","#ffb066"];
  function burst(x,y,n,gold){
    for(var i=0;i<n;i++){
      var a=Math.random()*Math.PI*2, v=70+Math.random()*190;
      particles.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,r:(gold?4:2.6)+Math.random()*4,
        t:0,life:0.45+Math.random()*0.4,color:gold?"#ffd257":COLORS[i%5],star:gold?true:i%3===0});
    }
  }

  /* ============ MAIN ============ */
  function dropX(){ var h=LEVELS[current].w/2+5; return clamp(aimX,h,W-h); }
  /* sisi atas semua kue menggantung hampir sejajar di bawah tudung */
  function dropY(){ return Math.max(62,33+LEVELS[current].h/2); }
  function drop(){
    if(mode!=="play") return;
    /* Tap saat jeda antar-kue disimpan lalu dijalankan, tidak dibuang. */
    if(cooldown>0){ queued=true; return; }
    queued=false;
    var b=makeCookie(current,dropX(),dropY(),false);
    Body.setVelocity(b,{x:0,y:5});
    sfx.drop();
    current=next; next=randDrop(); showNext();
    previewT=0; cooldown=DROP_DELAY;
    if(!hasDropped){ hasDropped=true; $("tutorial").hidden=true; }
  }
  function cookieAt(x,y){
    var hit=Query.point(cookies,{x:x,y:y})[0];
    if(hit) return hit;
    var bestD=26, found=null;       /* jari tidak presisi: ambil yang terdekat */
    cookies.forEach(function(b){
      var dx=b.position.x-x, dy=b.position.y-y, d=Math.sqrt(dx*dx+dy*dy);
      var gap=d-reach(b,dx,dy,d||1);
      if(gap<bestD){ bestD=gap; found=b; }
    });
    return found;
  }
  function setTargeting(on){
    targeting=on; target=null;
    $("hammerBtn").classList.toggle("on",on);
    $("hammerBtn").setAttribute("aria-pressed",on);
    $("tip").hidden=!on;
    dirty=true;
  }
  function smash(b){
    var x=b.position.x, y=b.position.y;
    removeCookie(b); hammers--; setTargeting(false); updateTools();
    sfx.bedug(); burst(x,y,18,false); shakeBoard();
  }
  function shakeBoard(){
    board.classList.remove("shaking"); void board.offsetWidth; board.classList.add("shaking");
  }
  function doShake(){
    if(mode!=="play"||shakeLeft>0||!cookies.length) return;
    setTargeting(false);
    shakeLeft=SHAKE_WAIT;
    cookies.forEach(function(b){
      Body.setVelocity(b,{x:b.velocity.x+Math.random()*10-5,y:b.velocity.y-(7+Math.random()*6)});
      Body.setAngularVelocity(b,(Math.random()-0.5)*0.35);
    });
    sfx.shake(); shakeBoard(); updateTools();
  }
  function updateTools(){
    var s=Math.ceil(shakeLeft), sb=$("shakeBtn"), hb=$("hammerBtn");
    sb.disabled=s>0; $("shakeCount").textContent=s>0?s+"s":"Siap";
    hb.disabled=hammers<1; $("hammerCount").textContent=hammers+"x";
  }
  function showNext(){
    $("nextImg").src="images/"+LEVELS[next].img+".png";
    $("nextImg").alt=LEVELS[next].name;
  }
  function showCombo(){
    var el=$("combo");
    if(combo>1&&comboTimer>0){
      el.textContent="Kombo x"+combo; el.hidden=false;
      el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");
    } else el.hidden=true;
  }

  function checkDanger(dt){
    var top=H, over=false;
    cookies.forEach(function(b){
      if(simT-b.cookie.born<1.1) return;
      if(Math.abs(b.velocity.y)<2.4){
        top=Math.min(top,b.bounds.min.y);
        if(b.bounds.min.y<DANGER_Y) over=true;
      }
    });
    pileTop=top;
    danger=over&&!relaxed;
    dangerT=danger? dangerT+dt : Math.max(0,dangerT-dt*1.6);
    if(dangerT>=OVER_AFTER) gameOver();
  }

  function reset(){
    cookies.slice().forEach(removeCookie);
    merges=[]; particles=[]; floaters=[];
    score=shownScore=0; bestAtStart=best; combo=comboTimer=0; topLevel=0;
    dangerT=0; danger=false; cooldown=0; queued=false; previewT=1; acc=0; aimX=W/2;
    hammers=HAMMER_START; shakeLeft=0; setTargeting(false);
    current=randDrop(); next=randDrop(); showNext();
    $("scoreVal").textContent="0"; showCombo(); updateTools();
  }
  function closePops(){ ["pausePop","overPop","helpPop"].forEach(function(id){ $(id).hidden=true; }); }
  function openPop(id){ $(id).hidden=false; $(id).querySelector(".sheet").focus({preventScroll:true}); }
  function setMode(m){ mode=m; document.body.dataset.mode=m; dirty=true; }
  function play(){
    closePops(); reset(); setMode("play"); layout();
    $("tutorial").hidden=hasDropped;
    audio(); startMusic();
  }
  function goHome(){ save("kueRushBest",best); closePops(); reset(); showBest(); setMode("home"); }
  function pause(){
    if(mode!=="play") return;
    save("kueRushBest",best);
    pressId=null; setMode("pause"); openPop("pausePop");
  }
  function resume(){
    closePops();
    if(mode==="pause") setMode("play");
  }
  function gameOver(){
    setTargeting(false); setMode("over"); sfx.over(); save("kueRushBest",best);
    var isRecord=score>bestAtStart&&score>0, L=LEVELS[topLevel];
    $("overTitle").textContent=isRecord?"Rekor Baru!":"Kuenya Penuh!";
    $("finalScore").textContent=fmt(score); $("finalBest").textContent=fmt(best);
    $("topImg").src="images/"+L.img+".png"; $("topName").textContent=L.name;
    openPop("overPop");
  }
  function showBest(){
    $("bestVal").textContent=fmt(best);
    $("homeBest").textContent=fmt(best); $("homeBestRow").hidden=!best;
  }

  /* ============ KONTROL ============ */
  function toWorld(e){
    var r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*(H+TOP)-TOP};
  }
  var pressId=null;
  field.addEventListener("pointerdown",function(e){
    if(mode!=="play"||pressId!==null||e.button>0) return;
    pressId=e.pointerId;
    var p=toWorld(e); aimX=p.x;
    if(targeting) target=cookieAt(p.x,p.y);
    audio();
  });
  window.addEventListener("pointermove",function(e){
    if(mode!=="play") return;
    if(pressId!==null? e.pointerId!==pressId : e.pointerType==="touch") return;
    var p=toWorld(e); aimX=p.x;
    if(targeting) target=cookieAt(p.x,p.y);
  });
  window.addEventListener("pointerup",function(e){
    if(e.pointerId!==pressId) return;
    pressId=null;
    if(mode!=="play") return;
    var p=toWorld(e); aimX=p.x;
    if(targeting){ var b=cookieAt(p.x,p.y); if(b) smash(b); }
    else drop();
  });
  window.addEventListener("pointercancel",function(e){ if(e.pointerId===pressId) pressId=null; });

  /* ============ ANTI-ZOOM ============
     Setting viewport saja diabaikan Safari iOS dan Chrome dengan "paksa
     zoom", jadi gestur zoom dihentikan di sumbernya: sentuhan di papan,
     cubitan dua jari, dan semua tap tidak diteruskan ke browser. Tap pada
     tombol lalu dijalankan sendiri, sehingga tap cepat pun tetap masuk. */
  var np={passive:false}, tapX=0, tapY=0, multi=false;
  document.addEventListener("touchstart",function(e){
    if(e.touches.length>1){ multi=true; if(e.cancelable) e.preventDefault(); return; }
    multi=false; tapX=e.touches[0].clientX; tapY=e.touches[0].clientY;
    if(field.contains(e.target)&&e.cancelable) e.preventDefault();
  },np);
  document.addEventListener("touchmove",function(e){
    if(e.cancelable&&(e.touches.length>1||!e.target.closest(".scroll"))) e.preventDefault();
  },np);
  document.addEventListener("touchend",function(e){
    if(!e.cancelable) return;
    e.preventDefault();
    if(multi) return;
    var t=e.changedTouches[0];
    var el=e.target.closest("button,label,a")||(e.target.matches(".pop")?e.target:null);
    if(el&&Math.abs(t.clientX-tapX)<14&&Math.abs(t.clientY-tapY)<14) el.click();
  },np);
  ["gesturestart","gesturechange","gestureend","dblclick","contextmenu"].forEach(function(n){
    document.addEventListener(n,function(e){ e.preventDefault(); },np);
  });
  document.addEventListener("wheel",function(e){ if(e.ctrlKey) e.preventDefault(); },np);

  /* ============ TOMBOL ============ */
  function on(id,fn){ $(id).addEventListener("click",function(){ sfx.click(); fn(); }); }
  on("playBtn",play); on("againBtn",play); on("restartBtn",play);
  on("pauseBtn",pause); on("resumeBtn",resume);
  on("homeBtn",goHome); on("overHomeBtn",goHome);
  on("settingsBtn",function(){ openPop("pausePop"); });
  on("helpBtn",function(){ openPop("helpPop"); });
  on("helpClose",closePops);
  on("shakeBtn",doShake);
  on("hammerBtn",function(){ if(mode==="play"&&hammers>0&&(targeting||cookies.length)) setTargeting(!targeting); });
  ["pausePop","helpPop"].forEach(function(id){
    $(id).addEventListener("click",function(e){ if(e.target===this) resume(); });
  });
  function bindToggle(id,val,fn){
    var el=$(id); el.checked=val;
    el.addEventListener("change",function(){ fn(el.checked); sfx.click(); });
  }
  bindToggle("soundToggle",soundOn,function(v){ soundOn=v; save("kueSuara",v?1:0); });
  bindToggle("musicToggle",musicOn,function(v){ musicOn=v; save("kueMusik",v?1:0); if(v) startMusic(); });
  bindToggle("relaxedToggle",relaxed,function(v){ relaxed=v; save("kueSantai",v?1:0); dangerT=0; });

  document.addEventListener("keydown",function(e){
    var k=e.key.toLowerCase();
    if(k==="escape"||k==="p"){ if(mode==="play") pause(); else if(mode!=="over") resume(); return; }
    if(mode!=="play") return;
    if(k===" "||k==="enter"){
      if(document.activeElement.matches("button:focus-visible")) return;
      e.preventDefault(); if(!e.repeat&&!targeting) drop();
    }
    else if(k==="arrowleft") aimX=clamp(aimX-16,20,W-20);
    else if(k==="arrowright") aimX=clamp(aimX+16,20,W-20);
    else if(k==="s") doShake();
  });
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){ pause(); if(AC) AC.suspend(); }
    else if(AC) AC.resume();
  });

  /* ============ GAMBAR ============ */
  function star(x,y,r){
    ctx.beginPath();
    for(var i=0;i<10;i++){
      var q=i%2?r*0.48:r, a=-Math.PI/2+i*Math.PI/5;
      ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);
    }
    ctx.closePath(); ctx.fill();
  }
  /* Tudung lentera tempat kue menggantung: bagian atas lantern-green.png
     (baris 0-240), dipotong mengikuti lengkung bawah pita emasnya; talinya
     memudar ke atas. Dicetak sekali seperti sprite. */
  var CAP_W=50, CAP_SRC=240, CAP_H=CAP_W*CAP_SRC/194, cap=null, capY=null, capImg=new Image();
  capImg.src="images/lantern-green.png";
  function makeCap(){
    if(!capImg.complete||!capImg.naturalWidth) return null;
    var c=document.createElement("canvas"), g=c.getContext("2d");
    c.width=Math.ceil(CAP_W*K); c.height=Math.ceil(CAP_H*K);
    g.imageSmoothingQuality="high";
    var q=c.width/194;
    g.beginPath(); g.moveTo(0,0); g.lineTo(0,CAP_SRC*q);
    for(var px=0;px<=194;px+=2){
      var u=Math.abs(px-97)/97;
      g.lineTo(px*q,(u>0.87?CAP_SRC:221+20*Math.pow(u,6))*q);
    }
    g.lineTo(194*q,0); g.clip();
    g.drawImage(capImg,0,0,capImg.naturalWidth,CAP_SRC,0,0,c.width,c.height);
    var f=g.createLinearGradient(0,0,0,c.height*0.22);
    f.addColorStop(0,"rgba(0,0,0,0)"); f.addColorStop(1,"#000");
    g.globalCompositeOperation="destination-in"; g.fillStyle=f; g.fillRect(0,0,c.width,c.height);
    return c;
  }
  function ease(t){ var u=t-1; return 1+2.7*u*u*u+1.7*u*u; }

  function draw(now,alpha,dt){
    var i, c, b, L, s;
    function base(){ ctx.setTransform(K,0,0,K,0,TOP*K); }
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); base();

    /* garis batas: samar, makin merah saat tumpukan mendekat */
    var near=relaxed?0:clamp((DANGER_Y+110-pileTop)/110,0,1);
    ctx.globalAlpha=danger?(Math.sin(now/70)*0.25+0.75):0.4+near*0.5;
    ctx.strokeStyle=near>0.3?"#f0412f":"#ffffff"; ctx.lineWidth=danger?4:3; ctx.lineCap="round";
    ctx.setLineDash([10,10]); ctx.beginPath(); ctx.moveTo(12,DANGER_Y); ctx.lineTo(W-12,DANGER_Y); ctx.stroke();

    if(mode==="play"&&!targeting){
      var x=dropX(), ready=cooldown<=0;
      L=LEVELS[current];
      var y=dropY(), top=y-L.h/2;
      capY=capY===null?top:capY+(top-capY)*Math.min(1,dt*16);
      if(!cap) cap=makeCap();
      if(ready){
        ctx.globalAlpha=0.75; ctx.strokeStyle="#fff"; ctx.lineWidth=4; ctx.setLineDash([1,13]);
        ctx.beginPath(); ctx.moveTo(x,y+L.h/2+10); ctx.lineTo(x,FLOOR_Y-8); ctx.stroke();
      }
      ctx.globalAlpha=1;
      s=sprite(current);
      if(ready&&s){
        var z=0.5+0.5*ease(previewT);
        ctx.drawImage(s,x-L.w*z/2,top,L.w*z,L.h*z); /* tumbuh dari bawah tudung */
      }
      if(cap) ctx.drawImage(cap,x-CAP_W/2,capY+9-CAP_H,CAP_W,CAP_H);
    }
    ctx.setLineDash([]); ctx.globalAlpha=1;

    for(i=0;i<cookies.length;i++){
      b=cookies[i]; c=b.cookie; L=LEVELS[c.lv]; s=sprite(c.lv);
      if(!s) continue;
      if(mode==="play"){            /* pegas kenyal: hanya tampilan, bukan fisika */
        c.popV+=((1-c.pop)*170-c.popV*13)*dt; c.pop+=c.popV*dt;
        c.sqV+=(-c.sq*240-c.sqV*8)*dt; c.sq=clamp(c.sq+c.sqV*dt,-0.16,0.24);
        c.flash=Math.max(0,c.flash-dt*3.2);
      }
      var bx=c.px+(b.position.x-c.px)*alpha, by=c.py+(b.position.y-c.py)*alpha;
      var ang=c.pa+(b.angle-c.pa)*alpha, size=c.size*c.pop;
      if(targeting) ang+=Math.sin(now/60+i)*0.035;
      base(); ctx.translate(bx,by);
      if(Math.abs(c.sq)>0.004){
        var ax=Math.atan2(c.ay,c.ax), r=reach(b,c.ax,c.ay,1)*c.sq;
        ctx.translate(c.ax*r,c.ay*r);
        ctx.rotate(ax); ctx.scale(1-c.sq,1+c.sq*0.55); ctx.rotate(-ax);
      }
      if(c.flash>0){
        ctx.globalAlpha=c.flash*0.8; ctx.fillStyle="#fff";
        ctx.beginPath(); ctx.arc(0,0,Math.max(L.w,L.h)*0.6*size,0,7); ctx.fill(); ctx.globalAlpha=1;
      }
      ctx.rotate(ang);
      ctx.drawImage(s,-L.w*size/2,-L.h*size/2,L.w*size,L.h*size);
    }
    base();

    if(targeting&&target&&!target.cookie.gone){
      var tl=LEVELS[target.cookie.lv], q=Math.max(tl.w,tl.h)/2+7;
      ctx.translate(target.position.x,target.position.y);
      [["#5b2b16",9],["#ffc233",5]].forEach(function(st){
        ctx.strokeStyle=st[0]; ctx.lineWidth=st[1]; ctx.beginPath(); ctx.arc(0,0,q,0,7);
        for(var a=0;a<4;a++){
          var cx=Math.cos(a*Math.PI/2), cy=Math.sin(a*Math.PI/2);
          ctx.moveTo(cx*(q-8),cy*(q-8)); ctx.lineTo(cx*(q+8),cy*(q+8));
        }
        ctx.stroke();
      });
      base();
    }

    particles=particles.filter(function(p){ return (p.t+=dt)<p.life; });
    particles.forEach(function(p){
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=520*dt;
      ctx.globalAlpha=1-p.t/p.life; ctx.fillStyle=p.color;
      if(p.star) star(p.x,p.y,p.r+2); else { ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill(); }
    });
    floaters=floaters.filter(function(f){ return (f.t+=dt)<0.95; });
    ctx.textAlign="center"; ctx.lineJoin="round"; ctx.strokeStyle="#5b2b16";
    floaters.forEach(function(f){
      f.y-=38*dt; ctx.globalAlpha=f.t<0.65?1:(0.95-f.t)/0.3;
      ctx.font="400 "+f.size+"px 'Titan One','Arial Black',sans-serif"; ctx.lineWidth=f.size*0.26;
      ctx.strokeText(f.text,f.x,f.y); ctx.fillStyle=f.color; ctx.fillText(f.text,f.x,f.y);
    });
    ctx.globalAlpha=1;
  }

  /* ============ LOOP ============ */
  var last=performance.now(), slow=0;
  function loop(now){
    requestAnimationFrame(loop);
    var ms=now-last; last=now;
    if(mode==="home") return;
    if(mode!=="play"){              /* diam: cukup digambar sekali */
      if(dirty){ dirty=false; draw(now,1,0); }
      return;
    }
    /* Waktu nyata yang lewat selalu dibayar penuh dengan langkah tetap,
       jadi kecepatan jatuh sama di HP 30, 60, maupun 120 fps. */
    acc=Math.min(MAX_CATCHUP,acc+ms);
    while(acc>=STEP&&mode==="play"){ step(); acc-=STEP; }
    var dt=Math.min(0.05,ms/1000);
    if(mode==="play") checkDanger(dt);

    if(cooldown>0){ cooldown-=dt; if(cooldown<=0&&queued) drop(); }
    else if(previewT<1) previewT=Math.min(1,previewT+dt*6);
    if(comboTimer>0){ comboTimer-=dt; if(comboTimer<=0){ combo=0; showCombo(); } }
    if(shakeLeft>0){
      var s0=Math.ceil(shakeLeft); shakeLeft=Math.max(0,shakeLeft-dt);
      if(Math.ceil(shakeLeft)!==s0) updateTools();
    }
    if(shownScore!==score){
      shownScore+=Math.ceil((score-shownScore)*0.25);
      $("scoreVal").textContent=fmt(shownScore);
    }
    /* HP berat: turunkan ketajaman canvas sekali, jangan kecepatan main */
    if(maxDpr>1.5){
      slow=clamp(slow+(ms>24?1:-1),0,90);
      if(slow>=90){ maxDpr=1.5; layout(); }
    }
    draw(now,clamp(acc/STEP,0,1),Math.min(dt,0.033));
  }

  LEVELS.forEach(function(L){
    var im=document.createElement("img");
    im.src="images/"+L.img+".png"; im.alt=L.name; im.title=L.name;
    $("evo").appendChild(im);
  });
  setMode("home"); showNext(); showBest(); updateTools(); layout();
  if(window.ResizeObserver) new ResizeObserver(layout).observe(field);
  window.addEventListener("resize",layout);
  requestAnimationFrame(loop);
})();
