(function(){
      "use strict";
      var M = window.Matter;
      var Engine=M.Engine, Bodies=M.Bodies, Body=M.Body, Composite=M.Composite,
          Events=M.Events, Vector=M.Vector, Sleeping=M.Sleeping;

      /* ============ CONFIG ============ */
      var W=420, H=600;
      var DANGER_Y=118, DROP_Y=64, WALL_T=60;
      /* w/h follow each PNG's real aspect ratio (the jar is 408x512,
         i.e. taller than wide — drawing it into the old 141x135 box is
         what stretched it sideways). Physics bodies are built from the
         same w/h, so the artwork is never distorted and cookies rest
         on the outline you actually see. r is only a nominal scale
         reference for the preview / evolution icons. */
      var LEVELS=[
        {name:"Mini Nastar",        r:18, w:36,  h:35,  ellipse:true},  /* 512x500 */
        {name:"Jumbo Nastar",       r:26, w:52,  h:50,  ellipse:true},  /* 512x493 */
        {name:"Kastengel",          r:31, w:62,  h:39,  ch:12},         /* 512x321 */
        {name:"Putri Salju",        r:44, w:88,  h:82,  ellipse:true},  /* 512x475 */
        {name:"Kue Semprit",        r:54, w:108, h:101, star:true},     /* 512x478 flower */
        {name:"Lidah Kucing",       r:62, w:124, h:66,  ch:30},         /* 512x272 pill */
        {name:"Toples Kue Lebaran", r:73, w:116, h:146, ch:16},         /* 408x512 jar, upright */
        {name:"Hampers Lebaran",    r:80, w:160, h:168, ch:12}          /* 489x512 basket */
      ];
      /* Phones only: cookies looked tiny next to the board, so on
         narrow screens every cookie (physics body + artwork, which
         both read these same numbers) is scaled up ~18%. Desktop
         sizes are untouched. */
      if(window.matchMedia && window.matchMedia("(max-width:760px)").matches){
        LEVELS.forEach(function(L){
          L.r=Math.round(L.r*1.18);
          if(L.w) L.w=Math.round(L.w*1.18);
          if(L.h) L.h=Math.round(L.h*1.18);
          if(L.ch) L.ch=Math.round(L.ch*1.18);
        });
      }
      var MERGE_POINTS=[10,20,40,80,150,250,500]; /* merging two of level i (0-based) */
      var DROP_POOL=[0,0,0,1,1,1,2,2,3];         /* levels 1-4, weighted small */

      /* ============ STATE ============ */
      var started=false, paused=false, gameOver=false, relaxed=false;
      var score=0, displayScore=0, best=0;
      try{ best=parseInt(localStorage.getItem("kueRushBest")||"0",10)||0; }catch(e){ best=0; }
      var combo=0, comboTimer=0;
      var currentLevel=randDrop(), nextLevel=randDrop();
      var aimX=W/2, canDrop=true, dropCooldown=0, previewPop=1;
      var dangerTimer=0, dangerActive=false;
      var hasDropped=false;
      var shakeReadyAt=0; /* timestamp (performance.now) when Shake can be used again */
      var particles=[], floaters=[];
      var anim=new Map(); /* bodyId -> {pop, squash, born} */

      function randDrop(){ return DROP_POOL[Math.floor(Math.random()*DROP_POOL.length)]; }

      /* half extents of a level's physics body (circles: r; Lidah Kucing: w/2, h/2) */
      function halfW(lv){ var L=LEVELS[lv]; return L.w? L.w/2 : L.r; }
      function halfH(lv){ var L=LEVELS[lv]; return L.h? L.h/2 : L.r; }

      /* Cookie artwork: HD transparent PNGs (512px long side), tight-cropped
         with no drop shadow and no neighbouring-icon leakage, front-facing
         (Kastengel & Lidah Kucing straightened). Each is drawn inside its
         physics-body box with its aspect ratio preserved (see drawCookie),
         so nothing is ever stretched; the springy squash/pop "jiggly"
         animation lives in the render loop. */
      var COOKIE_SRC=["images/mini-nastar.png","images/jumbo-nastar.png",
        "images/kastengel.png","images/putri-salju.png","images/kue-semprit.png",
        "images/lidah-kucing.png","images/toples-kue-lebaran.png","images/hampers-lebaran.png"];
      var cookieImgs=COOKIE_SRC.map(function(src){
        var im=new Image(); im.src=src; return im;
      });
      /* Board sprites: every source PNG is ~512px, but on the board the
         cookies span 36px (Mini Nastar) to 160px (Hampers), so the same
         source stroke looked thin on small cookies and thick on big
         ones (measured ~1.4px vs ~3.1px on screen). The five big
         cookies therefore get board variants whose dark strokes
         (outline + inner lines) are thinned in the file itself, so on
         the board every cookie's stroke reads the same, fairly thin
         ~1.5px. Silhouette, faces and filled areas (eyes, mouth, bow)
         are untouched, and physics/jiggly are unchanged. The evolution
         bar and next-cookie preview draw all cookies at one size,
         where the originals already match, so they keep COOKIE_SRC. */
      var COOKIE_BOARD_SRC=["images/mini-nastar.png","images/jumbo-nastar.png",
        "images/kastengel.png","images/putri-salju-board.png","images/kue-semprit-board.png",
        "images/lidah-kucing-board.png","images/toples-kue-lebaran-board.png","images/hampers-lebaran-board.png"];
      var cookieBoardImgs=COOKIE_BOARD_SRC.map(function(src){
        var im=new Image(); im.src=src; return im;
      });

      /* ============ DOM ============ */
      function $(id){ return document.getElementById(id); }
      var canvas=$("game"), ctx=canvas.getContext("2d");
      var frame=$("boardFrame");
      var boardShell=document.querySelector(".board-shell");
      var scoreVal=$("scoreVal"), bestVal=$("bestVal"), comboVal=$("comboVal"),
          comboCard=$("comboCard"), scoreCard=$("scoreCard");
      bestVal.textContent=best.toLocaleString("id-ID");

      /* HiDPI scaling */
      function fitCanvas(){
        var dpr=Math.min(window.devicePixelRatio||1,2);
        canvas.width=W*dpr; canvas.height=H*dpr;
        ctx.setTransform(dpr,0,0,dpr,0,0);
      }
      fitCanvas();

      /* ============ AUDIO (WebAudio synth) ============ */
      var AC=null, soundOn=true, musicOn=true, musicTimer=null, musicStep=0;
      function audio(){
        if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ AC=null; } }
        if(AC && AC.state==="suspended") AC.resume();
        return AC;
      }
      function tone(freq,t0,dur,type,vol,slideTo){
        if(!soundOn) return; var ac=audio(); if(!ac) return;
        var o=ac.createOscillator(), g=ac.createGain();
        o.type=type||"sine"; o.frequency.setValueAtTime(freq,ac.currentTime+t0);
        if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,ac.currentTime+t0+dur);
        g.gain.setValueAtTime(0.0001,ac.currentTime+t0);
        g.gain.exponentialRampToValueAtTime(vol||0.16,ac.currentTime+t0+0.015);
        g.gain.exponentialRampToValueAtTime(0.0001,ac.currentTime+t0+dur);
        o.connect(g); g.connect(ac.destination);
        o.start(ac.currentTime+t0); o.stop(ac.currentTime+t0+dur+0.05);
      }
      function sfxDrop(){ tone(340,0,0.12,"sine",0.10,180); }
      function sfxPop(level){
        var base=420+level*45;
        tone(base,0,0.10,"triangle",0.18);
        tone(base*1.335,0.05,0.12,"triangle",0.16);
        tone(base*1.5,0.10,0.16,"sine",0.14);
      }
      function sfxGolden(){
        var notes=[523,659,784,1047,784,1047,1319];
        for(var i=0;i<notes.length;i++) tone(notes[i],i*0.09,0.28,"triangle",0.16);
        tone(262,0,0.5,"sine",0.08); tone(392,0.1,0.5,"sine",0.08);
      }
      function sfxOver(){
        tone(392,0,0.25,"triangle",0.16); tone(330,0.22,0.25,"triangle",0.16); tone(262,0.44,0.45,"triangle",0.18);
      }
      function sfxClick(){ tone(660,0,0.07,"triangle",0.10); }
      function sfxShake(){
        tone(90,0,0.35,"sawtooth",0.05,55);
        tone(180,0.05,0.2,"triangle",0.10,90);
        tone(520,0.14,0.12,"triangle",0.08);
        tone(660,0.22,0.12,"triangle",0.07);
      }
      /* gentle festive loop: pentatonic plucks + soft bass */
      var MELODY=[392,440,523,587,523,440,392,330, 349,392,440,523,440,392,349,294,
                  392,440,523,587,659,587,523,440, 523,494,440,392,349,330,294,262];
      function musicTick(){
        if(!musicOn || !soundOn) return;
        var n=MELODY[musicStep%MELODY.length];
        tone(n,0,0.34,"triangle",0.055);
        if(musicStep%4===0) tone(n/2,0,0.6,"sine",0.045);
        if(musicStep%8===4) tone(n*2,0,0.2,"sine",0.02);
        musicStep++;
      }
      function startMusic(){
        if(musicTimer) return;
        musicTimer=setInterval(musicTick,265);
      }
      function setSound(on){
        soundOn=on; musicOn=on;
        $("soundIconOn").style.display=on?"":"none";
        $("soundIconOff").style.display=on?"none":"";
        $("soundBtn").classList.toggle("off",!on);
        $("soundToggle").checked=on;
        if(on){ audio(); startMusic(); }
      }

      /* ============ COOKIE ART (HD PNG sprites) ============ */
      function rr(c,x,y,w,h,r){
        c.beginPath();
        c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
        c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
      }
      var FALLBACK_FILL=["#f7b733","#f59a1a","#f2b13c","#fdfbf5","#f78fb0","#eebd6d","#c4e8f4","#c98a4b"];
      function drawCookie(c,level,x,y,r,angle,onBoard){
        c.save(); c.translate(x,y); c.rotate(angle||0);
        /* sprite fills the physics body exactly (halfW x halfH at this
           scale), so cookies touch where they are drawn — no gap */
        var scale=r/LEVELS[level].r;
        var dw=halfW(level)*2*scale, dh=halfH(level)*2*scale;
        /* on the board use the stroke-normalised sprite (see
           COOKIE_BOARD_SRC); fall back to the original until it loads */
        var img=onBoard? cookieBoardImgs[level] : cookieImgs[level];
        if(onBoard && !(img && img.complete && img.naturalWidth>0)) img=cookieImgs[level];
        if(img && img.complete && img.naturalWidth>0){
          /* contain-fit: preserve the PNG's aspect ratio inside the body
             box, so the art can never be stretched even if the rounded
             w/h in LEVELS is a pixel off the source ratio */
          var imgAspect=img.naturalWidth/img.naturalHeight;
          if(dw/dh>imgAspect) dw=dh*imgAspect; else dh=dw/imgAspect;
          c.imageSmoothingEnabled=true;
          if("imageSmoothingQuality" in c) c.imageSmoothingQuality="high";
          c.drawImage(img,-dw/2,-dh/2,dw,dh);
        } else { /* brief placeholder while the PNG loads */
          rr(c,-dw/2,-dh/2,dw,dh,Math.min(dw,dh)*0.32);
          c.fillStyle=FALLBACK_FILL[level]; c.fill();
          c.lineWidth=Math.max(2,r*0.08); c.strokeStyle="#6b4226"; c.stroke();
        }
        c.restore();
      }

      /* ============ PHYSICS WORLD ============ */
      /* No sleeping: a sleeping body can freeze mid-overlap and never
         get pushed back out of its neighbours, which read as cookies
         sinking into each other. Extra solver iterations + the physics
         substeps in the frame loop keep the stack solid instead. */
      var engine=Engine.create({ enableSleeping:false });
      engine.gravity.y=1.05;
      engine.positionIterations=12;
      engine.velocityIterations=8;
      engine.constraintIterations=4;
      var world=engine.world;
      var wallOpts={ isStatic:true, friction:0.9, restitution:0, render:{visible:false} };
      var floor=Bodies.rectangle(W/2,H+WALL_T/2-6,W+WALL_T*2,WALL_T,wallOpts);
      var wallL=Bodies.rectangle(-WALL_T/2+4,H/2,WALL_T,H*3,wallOpts);
      var wallR=Bodies.rectangle(W+WALL_T/2-4,H/2,WALL_T,H*3,wallOpts);
      Composite.add(world,[floor,wallL,wallR]);

      /* Kue Semprit's art is a scalloped flower: petal tips at the full
         w/h, shallow valleys between them (~90% of the tip radius — the
         old 78% valleys let neighbours sink visibly into the petals).
         The body is assembled from convex parts that tile that outline:
         a centre octagon through the 8 valley points plus the 8 petal
         triangles, all scaled to the art's w/h ellipse.
         (Bodies.fromVertices on the whole flower cannot do this: without
         poly-decomp it falls back to the convex hull, so the flower is
         assembled from convex parts instead.) */
      function makeStarBody(x,y,L,physOpts){
        var partOpts=Object.assign({},physOpts); delete partOpts.label;
        var rx=L.w/2, ry=L.h/2, inner=0.9;
        function pt(a,f){ return {x:x+Math.cos(a)*rx*f, y:y+Math.sin(a)*ry*f}; }
        var centre=[];
        for(var i=0;i<8;i++) centre.push(pt(i*Math.PI/4+Math.PI/8,inner));
        var parts=[Bodies.fromVertices(x,y,[centre],partOpts)];
        for(var k=0;k<8;k++){
          var aO=k*Math.PI/4;
          var o=pt(aO,1), i1=pt(aO-Math.PI/8,inner), i2=pt(aO+Math.PI/8,inner);
          var cx=(o.x+i1.x+i2.x)/3, cy=(o.y+i1.y+i2.y)/3;
          parts.push(Bodies.fromVertices(cx,cy,[[o,i1,i2]],partOpts));
        }
        return Body.create(Object.assign({},physOpts,{parts:parts}));
      }
      /* Round cookies are slightly wider than tall in the art, so their
         body is a 24-gon ellipse matching w/h exactly instead of a
         circle that either pokes out top/bottom or leaves a gap. */
      function makeEllipseBody(x,y,L,physOpts){
        var verts=[];
        for(var i=0;i<24;i++){
          var a=i/24*Math.PI*2;
          verts.push({x:x+Math.cos(a)*L.w/2, y:y+Math.sin(a)*L.h/2});
        }
        return Bodies.fromVertices(x,y,[verts],physOpts);
      }
      /* collision pairs report a compound body's parts, not the parent:
         resolve any body/part back to its cookie parent (itself if simple) */
      function cookieParent(b){
        if(!b) return null;
        var p=b.parent||b;
        if(p.label==="cookie") return p;
        return b.label==="cookie"? b : null;
      }
      /* true/false when any part of a touches any part of b, or null when
         no collision API is available. A compound body's own vertices are
         only its convex hull, so they cannot be used for this check. */
      function partsTouching(a,b){
        var coll=M.Collision||M.SAT;
        if(!coll||!coll.collides) return null;
        var pa=a.parts.length>1? a.parts.slice(1):a.parts;
        var pb=b.parts.length>1? b.parts.slice(1):b.parts;
        for(var i=0;i<pa.length;i++) for(var j=0;j<pb.length;j++){
          var res=coll.collides(pa[i],pb[j]);
          if(res&&res.collided) return true;
        }
        return false;
      }

      function makeCookie(level,x,y,opts){
        opts=opts||{};
        var L=LEVELS[level];
        /* Soft and grippy, barely bouncy: cookies should land, squish
           and stay stacked where they fell instead of bouncing and
           wedging into each other. Tiny slop so resting contacts do
           not visibly interpenetrate. */
        var physOpts={
          restitution:0.08, friction:0.65, frictionStatic:0.9, frictionAir:0.01,
          density:0.0016, slop:0.01,
          label:"cookie"
        };
        var b;
        if(L.star){ /* Kue Semprit: compound body built to the flower outline */
          b=makeStarBody(x,y,L,physOpts);
        } else if(L.ellipse){ /* Mini/Jumbo Nastar, Putri Salju: ellipse body matching the art */
          b=makeEllipseBody(x,y,L,physOpts);
        } else { /* Kastengel, Lidah Kucing, Toples, Hampers: rounded rectangle sized to the artwork */
          physOpts.chamfer={ radius:(L.ch!=null? L.ch : L.h*0.46) };
          b=Bodies.rectangle(x,y,L.w,L.h,physOpts);
        }
        b.plugin.level=level;
        b.plugin.bornAt=performance.now();
        b.plugin.fromMerge=!!opts.fromMerge;
        /* jiggly state: pop = merge birth scale spring, squash = impact
           compression spring along (axisX,axisY), the contact direction */
        anim.set(b.id,{
          pop:opts.fromMerge?0.55:1, popVel:0,
          squash:0, squashVel:0, axisX:0, axisY:1, lastSquashAt:0,
          flash:opts.fromMerge?1:0
        });
        Composite.add(world,b);
        return b;
      }
      function cookies(){
        return Composite.allBodies(world).filter(function(b){ return b.label==="cookie"; });
      }

      /* Jiggly squash on impact: feed the spring an impulse sized by how
         hard the two bodies actually met along the contact normal, and
         remember the contact direction so the cookie compresses along
         the hit (landing flat squashes vertically, a side bump squashes
         sideways) and bulges out perpendicular to it. The spring then
         overshoots and wobbles back — that oscillation is the jelly. */
      function squashImpulse(b,dirX,dirY,impact){
        var a=anim.get(b.id); if(!a) return;
        var now=performance.now();
        if(now-a.lastSquashAt<90) return; /* one impulse per landing, not per contact point */
        a.lastSquashAt=now;
        a.axisX=dirX; a.axisY=dirY;
        a.squashVel=Math.min(3.6,a.squashVel+impact*0.5);
      }
      Events.on(engine,"collisionStart",function(ev){
        ev.pairs.forEach(function(p){
          var n=(p.collision&&p.collision.normal)?p.collision.normal:{x:0,y:1};
          var rvx=p.bodyB.velocity.x-p.bodyA.velocity.x;
          var rvy=p.bodyB.velocity.y-p.bodyA.velocity.y;
          var impact=Math.abs(rvx*n.x+rvy*n.y);
          if(impact<1.4) return;
          var a=cookieParent(p.bodyA), b=cookieParent(p.bodyB);
          /* normal points from A to B: A's contact side faces +normal,
             B's faces -normal */
          if(a) squashImpulse(a,n.x,n.y,impact);
          if(b) squashImpulse(b,-n.x,-n.y,impact);
        });
      });

      /* ============ MERGE LOGIC ============ */
      var merging=new Set();
      function tryMerge(rawA,rawB){
        var a=cookieParent(rawA), b=cookieParent(rawB);
        if(!a||!b) return;
        if(a===b) return;
        var la=a.plugin.level, lb=b.plugin.level;
        if(la!==lb || la>=7) return;
        if(merging.has(a.id)||merging.has(b.id)) return;
        if(!a.parent||!b.parent) return;
        merging.add(a.id); merging.add(b.id);
        var mx=(a.position.x+b.position.x)/2, my=(a.position.y+b.position.y)/2;
        /* keep the bigger newborn inside the walls/floor so it is not
           born already sunk into them */
        mx=Math.max(halfW(la+1)+4,Math.min(W-halfW(la+1)-4,mx));
        my=Math.min(my,H-6-halfH(la+1));
        var vx=(a.velocity.x+b.velocity.x)/2, vy=(a.velocity.y+b.velocity.y)/2;
        Composite.remove(world,a); Composite.remove(world,b);
        anim.delete(a.id); anim.delete(b.id);
        var nb=makeCookie(la+1,mx,my,{fromMerge:true});
        Body.setVelocity(nb,{x:vx*0.4,y:Math.min(vy*0.4,-1.2)});
        Body.setAngularVelocity(nb,(a.angularVelocity+b.angularVelocity)/2);
        var pts=MERGE_POINTS[la];
        combo = (comboTimer>0)? combo+1 : 1;
        comboTimer=2.5;
        var bonus=(combo>=2)? (combo-1)*5 : 0;
        addScore(pts+bonus,mx,my-halfH(la+1),la+1,combo);
        burst(mx,my,la+1);
        if(la+1>=6){ sfxGolden(); goldenBurst(mx,my); }
        else sfxPop(la+1);
        setTimeout(function(){ merging.delete(a.id); merging.delete(b.id); },30);
      }
      Events.on(engine,"collisionStart",function(ev){
        ev.pairs.forEach(function(p){ tryMerge(p.bodyA,p.bodyB); });
      });
      /* distance from a cookie's centre to its outline in a world direction */
      function outlineRadius(b,worldAng){
        var lv=b.plugin.level, rel=worldAng-b.angle;
        var c=Math.cos(rel), s=Math.sin(rel);
        return Math.sqrt(Math.pow(halfW(lv)*c,2)+Math.pow(halfH(lv)*s,2));
      }
      /* reliability sweep: resting contacts that never fired a fresh collision */
      var sweepAcc=0;
      function mergeSweep(dt){
        sweepAcc+=dt;
        if(sweepAcc<0.12) return;
        sweepAcc=0;
        var list=cookies();
        for(var i=0;i<list.length;i++){
          for(var j=i+1;j<list.length;j++){
            var a=list[i], b=list[j];
            if(a.plugin.level!==b.plugin.level||a.plugin.level>=7) continue;
            var pt=partsTouching(a,b);
            var touching=!!pt;
            if(!touching){
              /* resting neighbours can sit a hair apart now that the
                 solver no longer lets them interpenetrate: treat a
                 centre distance within the sum of their outline radii
                 (ellipse support along the joining direction) as touching */
              var dx=b.position.x-a.position.x, dy=b.position.y-a.position.y;
              var dist=Math.sqrt(dx*dx+dy*dy);
              if(dist>0.01){
                var ang=Math.atan2(dy,dx);
                var ra=outlineRadius(a,ang), rb=outlineRadius(b,ang+Math.PI);
                touching=dist<(ra+rb)*1.02;
              }
            }
            if(touching){ tryMerge(a,b); return; }
          }
        }
      }

      /* ============ SCORE / FX ============ */
      function addScore(pts,x,y,newLevel,comboN){
        score+=pts;
        floaters.push({x:x,y:y,text:"+"+pts,t:0,big:newLevel>=6,
                       color:newLevel>=6?"#d98a06":(comboN>=3?"#e2543e":"#3d8b4f")});
        if(comboN>=2) floaters.push({x:x,y:y-30,text:"KOMBO x"+comboN,t:0,big:false,color:"#e07b1f"});
        scoreCard.style.transform="scale(1.09)";
        setTimeout(function(){ scoreCard.style.transform=""; },140);
        scoreCard.style.transition="transform .14s ease";
        if(score>best){
          best=score; bestVal.textContent=best.toLocaleString("id-ID");
          try{ localStorage.setItem("kueRushBest",String(best)); }catch(e){}
        }
      }
      function burst(x,y,level){
        var colors=["#ffd66e","#ffb7c9","#8fd07a","#fff3bf","#ffb38a"];
        var n=level>=6?22:12;
        for(var i=0;i<n;i++){
          var a=Math.random()*Math.PI*2, sp=1+Math.random()*3.2;
          particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1.4,
            r:2.5+Math.random()*3.5,t:0,life:0.55+Math.random()*0.4,
            color:colors[i%colors.length],shape:i%4===0?"star":"dot",gold:level>=6});
        }
      }
      function goldenBurst(x,y){
        for(var i=0;i<10;i++){
          var a=Math.random()*Math.PI*2, sp=1.4+Math.random()*3.4;
          particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-2,
            r:5+Math.random()*5,t:0,life:0.9+Math.random()*0.5,
            color:"#ffd66e",shape:i%2?"moon":"star",gold:true});
        }
      }

      /* ============ DROP ============ */
      function drop(){
        if(!started||paused||gameOver||!canDrop) return;
        var hw=halfW(currentLevel);
        var x=Math.max(hw+8,Math.min(W-hw-8,aimX));
        var b=makeCookie(currentLevel,x,DROP_Y,{});
        Body.setVelocity(b,{x:0,y:1});
        sfxDrop();
        currentLevel=nextLevel; nextLevel=randDrop();
        drawNext(); previewPop=0;
        canDrop=false; dropCooldown=0.55;
        if(!hasDropped){ hasDropped=true; var ht=$("handTut"); ht.setAttribute("hidden",""); ht.style.display="none"; }
      }
      function pointerX(clientX){
        var rect=canvas.getBoundingClientRect();
        return (clientX-rect.left)/rect.width*W;
      }
      /* ---- prevent double-tap / pinch zoom on mobile ---- */
      document.addEventListener("gesturestart",function(e){ e.preventDefault(); });
      document.addEventListener("gesturechange",function(e){ e.preventDefault(); });
      document.addEventListener("dblclick",function(e){ e.preventDefault(); },{passive:false});
      var lastTouchEnd=0;
      document.addEventListener("touchend",function(e){
        var now=Date.now();
        if(now-lastTouchEnd<=300){ e.preventDefault(); }
        lastTouchEnd=now;
      },{passive:false});
      document.addEventListener("wheel",function(e){
        if(e.ctrlKey) e.preventDefault();
      },{passive:false});

      var pressing=false;
      frame.addEventListener("pointermove",function(e){
        aimX=pointerX(e.clientX);
      });
      frame.addEventListener("pointerdown",function(e){
        if(e.target.closest(".overlay")||e.target.closest("button")) return;
        pressing=true; aimX=pointerX(e.clientX); audio();
      });
      window.addEventListener("pointerup",function(e){
        if(!pressing) return;
        pressing=false;
        if(e.target.closest(".overlay")||e.target.closest("button")||e.target.closest(".modal-back")) return;
        aimX=pointerX(e.clientX);
        drop();
      });
      frame.addEventListener("touchmove",function(e){ e.preventDefault(); },{passive:false});

      /* ============ GAME OVER CHECK ============ */
      function checkDanger(dt){
        if(relaxed||gameOver||!started){ dangerActive=false; dangerTimer=0; return; }
        var now=performance.now(), over=false;
        cookies().forEach(function(b){
          if(now-b.plugin.bornAt<1200) return;
          if(b.position.y-halfH(b.plugin.level) < DANGER_Y && Math.abs(b.velocity.y)<2.2) over=true;
        });
        dangerActive=over;
        if(over){
          dangerTimer+=dt;
          if(dangerTimer>=3) doGameOver();
        } else dangerTimer=Math.max(0,dangerTimer-dt*1.6);
      }
      function doGameOver(){
        gameOver=true; sfxOver();
        $("finalScore").textContent=score.toLocaleString("id-ID");
        $("finalBest").textContent=best.toLocaleString("id-ID");
        $("overOverlay").hidden=false;
      }

      /* ============ RESET / FLOW ============ */
      function resetGame(){
        cookies().forEach(function(b){ Composite.remove(world,b); anim.delete(b.id); });
        particles=[]; floaters=[]; merging.clear();
        score=0; displayScore=0; combo=0; comboTimer=0;
        dangerTimer=0; dangerActive=false; gameOver=false;
        currentLevel=randDrop(); nextLevel=randDrop(); drawNext();
        canDrop=true; dropCooldown=0; previewPop=1;
        scoreVal.textContent="0"; updateComboUI();
      }
      function startGame(){
        started=true; paused=false;
        if(!hasDropped){ var ht=$("handTut"); ht.removeAttribute("hidden"); ht.style.display=""; }
        $("startOverlay").hidden=true;
        $("pauseOverlay").hidden=true;
        $("overOverlay").hidden=true;
        audio(); startMusic();
      }

      /* ============ UI WIRING ============ */
      function drawNext(){
        var nc=$("nextCanvas"), nctx=nc.getContext("2d");
        nctx.clearRect(0,0,76,76);
        drawCookie(nctx,nextLevel,38,40,Math.min(30,LEVELS[nextLevel].r+8),0);
        $("nextName").textContent=LEVELS[nextLevel].name;
      }
      function updateComboUI(){
        if(combo>=2 && comboTimer>0){
          comboVal.textContent="x"+combo;
          comboCard.classList.add("hot");
        } else {
          comboVal.textContent="—";
          comboCard.classList.remove("hot");
        }
      }
      function setPaused(p){
        if(!started||gameOver) return;
        paused=p;
        $("pauseOverlay").hidden=!p;
      }
      function setRelaxed(on){
        relaxed=on;
        $("relaxedToggle").checked=on;
        if(on){ dangerTimer=0; dangerActive=false; }
      }
      /* Opening card -> board: the card pops out, then the board
         scene (panels, board, evolution bar) pops in and play begins. */
      var openingLeaving=false;
      $("startBtn").addEventListener("click",function(){
        if(openingLeaving) return;
        openingLeaving=true;
        sfxClick();
        var opening=$("startOverlay");
        opening.classList.add("leaving");
        var reduced=window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(function(){
          document.body.classList.remove("opening-screen");
          document.querySelector(".wrap").classList.add("entered");
          resetGame(); startGame(); /* startGame hides the opening card */
        },reduced?0:380);
      });
      $("againBtn").addEventListener("click",function(){ sfxClick(); resetGame(); startGame(); });
      $("resumeBtn").addEventListener("click",function(){ sfxClick(); setPaused(false); });
      $("restartFromPauseBtn").addEventListener("click",function(){ sfxClick(); resetGame(); setPaused(false); started=true; $("startOverlay").hidden=true; });
      $("pauseBtn").addEventListener("click",function(){ sfxClick(); setPaused(!paused); });

      /* hamburger menu (phones): Suara / Jeda / Atur live inside it */
      var menuGroup=$("menuGroup");
      $("menuBtn").addEventListener("click",function(e){
        e.stopPropagation(); sfxClick();
        menuGroup.classList.toggle("open");
      });
      menuGroup.addEventListener("click",function(e){
        if(e.target.closest("button")) menuGroup.classList.remove("open");
      });
      document.addEventListener("click",function(e){
        if(!e.target.closest(".panel-left")) menuGroup.classList.remove("open");
      });

      /* ============ SHAKE (cooldown 60 detik) ============ */
      function updateShakeUI(){
        var btn=$("shakeBtn"), lab=$("shakeLabel");
        var rem=Math.ceil((shakeReadyAt-performance.now())/1000);
        if(rem>0){
          btn.disabled=true;
          btn.classList.add("off");
          lab.textContent="Shake "+rem+"s";
        } else {
          btn.disabled=false;
          btn.classList.remove("off");
          lab.textContent="Shake";
        }
      }
      function doShake(){
        if(!started||paused||gameOver) return;
        if(performance.now()<shakeReadyAt) return;
        var list=cookies();
        if(!list.length) return;
        shakeReadyAt=performance.now()+60000;
        list.forEach(function(b){
          if(Sleeping) Sleeping.set(b,false);
          Body.setVelocity(b,{
            x:b.velocity.x+(Math.random()*7-3.5),
            y:b.velocity.y-(6+Math.random()*5)
          });
          Body.setAngularVelocity(b,(Math.random()-0.5)*0.35);
          var a=anim.get(b.id);
          if(a){ a.axisX=0; a.axisY=1; a.squashVel=Math.min(3.6,a.squashVel+2.2); a.lastSquashAt=performance.now(); }
        });
        sfxShake();
        if(boardShell){
          boardShell.classList.remove("shaking");
          void boardShell.offsetWidth;
          boardShell.classList.add("shaking");
        }
        burst(W/2,H-46,3);
        updateShakeUI();
      }
      $("shakeBtn").addEventListener("click",function(){ doShake(); });
      setInterval(updateShakeUI,250);
      updateShakeUI();
      $("soundBtn").addEventListener("click",function(){ setSound(!soundOn); if(soundOn) sfxClick(); });
      $("soundToggle").addEventListener("change",function(){ setSound(this.checked); });
      $("settingsBtn").addEventListener("click",function(){
        sfxClick();
        if(started&&!gameOver) setPaused(true);
        $("settingsModal").hidden=false;
      });
      $("closeSettingsBtn").addEventListener("click",function(){
        sfxClick();
        $("settingsModal").hidden=true;
        if(started&&!gameOver) setPaused(false);
      });
      $("settingsModal").addEventListener("click",function(e){
        if(e.target===this){ this.hidden=true; if(started&&!gameOver) setPaused(false); }
      });
      $("relaxedToggle").addEventListener("change",function(){ setRelaxed(this.checked); sfxClick(); });
      $("restartBtn").addEventListener("click",function(){
        sfxClick(); resetGame();
        $("settingsModal").hidden=true;
        if(started){ setPaused(false); $("startOverlay").hidden=true; $("overOverlay").hidden=true; }
      });
      document.addEventListener("keydown",function(e){
        if(e.key===" "||e.key==="Enter"){
          if(document.body.classList.contains("opening-screen")){ $("startBtn").click(); e.preventDefault(); }
          else if(started&&!paused&&!gameOver){ drop(); e.preventDefault(); }
        }
        if(e.key==="p"||e.key==="P"||e.key==="Escape"){
          if(!$("settingsModal").hidden){ $("settingsModal").hidden=true; if(started&&!gameOver) setPaused(false); }
          else setPaused(!paused);
        }
        if(e.key==="ArrowLeft") aimX=Math.max(20,aimX-18);
        if(e.key==="ArrowRight") aimX=Math.min(W-20,aimX+18);
        if(e.key==="s"||e.key==="S") doShake();
      });

      /* evolution bar */
      var evoPainters=[];
      (function buildEvo(){
        var track=$("evoTrack");
        LEVELS.forEach(function(lv,i){
          if(i>0){
            var ar=document.createElement("div"); ar.className="evo-arrow"; ar.textContent="›";
            track.appendChild(ar);
          }
          var item=document.createElement("div"); item.className="evo-item";
          var badge=document.createElement("div"); badge.className="evo-lv"; badge.textContent=i+1;
          var cv=document.createElement("canvas");
          var size=54; cv.width=size*2; cv.height=size*2; cv.style.width=size+"px"; cv.style.height=size+"px";
          var c2=cv.getContext("2d"); c2.scale(2,2);
          var paint=function(){
            c2.clearRect(0,0,size,size);
            drawCookie(c2,i,size/2,size/2+2,Math.min(size/2-3,lv.r),0);
          };
          paint(); evoPainters.push(paint);
          var nm=document.createElement("div"); nm.className="evo-name"; nm.textContent=lv.name;
          item.appendChild(badge); item.appendChild(cv); item.appendChild(nm);
          track.appendChild(item);
        });
      })();
      drawNext();
      /* redraw previews with the real PNGs once they have loaded */
      cookieImgs.forEach(function(im){
        im.addEventListener("load",function(){
          evoPainters.forEach(function(p){ p(); });
          drawNext();
        });
      });

      /* ============ RENDER ============ */
      function drawStarShape(c,x,y,r,fill){
        c.beginPath();
        for(var i=0;i<10;i++){
          var rad=i%2? r*0.45:r, a=-Math.PI/2+i*Math.PI/5;
          var px=x+Math.cos(a)*rad, py=y+Math.sin(a)*rad;
          i?c.lineTo(px,py):c.moveTo(px,py);
        }
        c.closePath(); c.fillStyle=fill; c.fill();
      }
      function drawMoonShape(c,x,y,r,fill){
        c.save();
        c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=fill; c.fill();
        c.globalCompositeOperation="destination-out";
        c.beginPath(); c.arc(x+r*0.5,y-r*0.35,r*0.85,0,Math.PI*2); c.fill();
        c.restore();
      }
      var last=performance.now();
      function frameLoop(now){
        requestAnimationFrame(frameLoop);
        var dt=Math.min(0.033,(now-last)/1000); last=now;
        /* physics substeps (~120Hz): halving the step is what stops fast
           or heavy cookies tunnelling into the stack — each substep the
           solver pushes overlaps back out before they can grow */
        function stepPhysics(ms){
          var steps=Math.max(1,Math.ceil(ms/8.34)), h=ms/steps;
          for(var i=0;i<steps;i++) Engine.update(engine,h);
        }
        if(started&&!paused&&!gameOver){
          stepPhysics(Math.min(16.7,dt*1000));
          mergeSweep(dt);
          checkDanger(dt);
        } else if(started&&!paused&&gameOver){
          stepPhysics(Math.min(16.7,dt*1000)*0.25);
        }
        if(dropCooldown>0){ dropCooldown-=dt; if(dropCooldown<=0) canDrop=true; }
        if(previewPop<1) previewPop=Math.min(1,previewPop+dt*4);
        if(comboTimer>0){ comboTimer-=dt; if(comboTimer<=0){ combo=0; } updateComboUI(); }

        /* score count-up */
        if(displayScore!==score){
          var diff=score-displayScore;
          displayScore+=Math.ceil(Math.abs(diff)*0.25)*(diff>0?1:-1);
          if(Math.abs(score-displayScore)<2) displayScore=score;
          scoreVal.textContent=Math.round(displayScore).toLocaleString("id-ID");
        }

        /* ---- draw ---- */
        ctx.clearRect(0,0,W,H);
        /* container inner decorations */
        ctx.save();
        ctx.globalAlpha=0.14; ctx.fillStyle="#d99a1f";
        ctx.beginPath(); ctx.arc(46,540,26,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(382,556,20,0,Math.PI*2); ctx.fill();
        ctx.restore();
        drawMoonShape(ctx,388,44,11,"rgba(224,154,16,.32)");
        drawStarShape(ctx,30,44,8,"rgba(224,154,16,.38)");
        drawStarShape(ctx,352,86,6,"rgba(224,110,140,.35)");

        /* danger line */
        var dangerFlash=dangerActive && Math.floor(now/220)%2===0;
        ctx.save();
        ctx.strokeStyle=dangerActive?(dangerFlash?"#e23b2e":"#ff8a7a"):"rgba(190,90,60,.45)";
        ctx.lineWidth=dangerActive?3:2;
        ctx.setLineDash([9,7]);
        ctx.beginPath(); ctx.moveTo(10,DANGER_Y); ctx.lineTo(W-10,DANGER_Y); ctx.stroke();
        ctx.setLineDash([]);
        if(dangerActive){
          ctx.fillStyle="#e23b2e";
          ctx.font="700 13px Fredoka, sans-serif"; ctx.textAlign="center";
          ctx.fillText("AWAS! Kue hampir penuh!",W/2,DANGER_Y-8);
          ctx.fillStyle="rgba(226,59,46,.85)";
          var tw=(W-120)*(dangerTimer/3);
          rr(ctx,60,DANGER_Y+6,tw,5,2.5); ctx.fill();
        }
        ctx.restore();

        /* guide line + preview */
        if(started&&!paused&&!gameOver&&canDrop){
          var pr=LEVELS[currentLevel].r, phw=halfW(currentLevel), phh=halfH(currentLevel);
          var gx=Math.max(phw+8,Math.min(W-phw-8,aimX));
          ctx.save();
          ctx.strokeStyle="rgba(122,74,43,.42)"; ctx.lineWidth=2; ctx.setLineDash([6,7]);
          ctx.beginPath(); ctx.moveTo(gx,DROP_Y+phh+4); ctx.lineTo(gx,H-14); ctx.stroke();
          ctx.restore();
          var popScale=0.6+0.4*easeOutBack(previewPop);
          /* idle jelly breathing while aiming */
          var breathe=Math.sin(now/170)*0.035;
          ctx.save();
          ctx.translate(gx,DROP_Y);
          ctx.scale(popScale*(1+breathe),popScale*(1-breathe));
          drawCookie(ctx,currentLevel,0,0,pr,0,true);
          ctx.restore();
        }

        /* cookies */
        cookies().forEach(function(b){
          var lv=b.plugin.level, r=LEVELS[lv].r, hw=halfW(lv), hh=halfH(lv);
          var a=anim.get(b.id);
          if(!a){ a={pop:1,popVel:0,squash:0,squashVel:0,axisX:0,axisY:1,lastSquashAt:0,flash:0}; anim.set(b.id,a); }
          if(!paused){
            /* damped springs, integrated in two half-steps for stability:
               pop overshoots past full size then settles; squash
               compresses, stretches back past rest, and wobbles out */
            for(var s2=0;s2<2;s2++){
              var h=dt/2;
              a.popVel+=((1-a.pop)*150-a.popVel*11)*h;
              a.pop+=a.popVel*h;
              a.squashVel+=(-a.squash*230-a.squashVel*6.2)*h;
              a.squash+=a.squashVel*h;
            }
            if(Math.abs(a.pop-1)<0.001&&Math.abs(a.popVel)<0.01){ a.pop=1; a.popVel=0; }
            if(Math.abs(a.squash)<0.001&&Math.abs(a.squashVel)<0.01){ a.squash=0; a.squashVel=0; }
            a.squash=Math.max(-0.22,Math.min(0.3,a.squash));
            if(a.flash>0) a.flash=Math.max(0,a.flash-dt*2.4);
          }
          var sq=a.squash;
          var along=1-sq, perp=1+sq*0.55; /* bulge sideways as it compresses */
          ctx.save();
          ctx.translate(b.position.x,b.position.y);
          /* Anchor the contact side: shift the centre toward the hit by
             the amount the outline pulled in, so the touching edge stays
             put instead of the squash opening a gap or the stretch-back
             pushing through the cookie below. */
          var axisAng=Math.atan2(a.axisY,a.axisX);
          var extent=outlineRadius(b,axisAng);
          ctx.translate(a.axisX*extent*sq,a.axisY*extent*sq);
          ctx.rotate(axisAng-Math.PI/2); /* local Y now points along the hit */
          ctx.scale(perp*a.pop,along*a.pop);
          ctx.rotate(-(axisAng-Math.PI/2));
          if(a.flash>0){
            ctx.save(); ctx.globalAlpha=a.flash*0.75;
            ctx.beginPath(); ctx.ellipse(0,0,hw*1.12,hh*1.12,0,0,Math.PI*2);
            ctx.fillStyle=lv>=6?"#ffd66e":"#fff3bf"; ctx.fill(); ctx.restore();
          }
          drawCookie(ctx,lv,0,0,r,b.angle,true);
          ctx.restore();
        });

        /* particles */
        particles=particles.filter(function(p){ return p.t<p.life; });
        particles.forEach(function(p){
          p.t+=dt; p.x+=p.vx; p.y+=p.vy; p.vy+=4.5*dt; p.vx*=0.985;
          var al=1-p.t/p.life;
          ctx.save(); ctx.globalAlpha=al;
          if(p.shape==="star") drawStarShape(ctx,p.x,p.y,p.r+2,p.color);
          else if(p.shape==="moon") drawMoonShape(ctx,p.x,p.y,p.r+1,p.color);
          else { ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fillStyle=p.color; ctx.fill(); }
          ctx.restore();
        });

        /* floating score text */
        floaters=floaters.filter(function(f){ return f.t<1.15; });
        floaters.forEach(function(f){
          f.t+=dt; f.y-=34*dt;
          var al=f.t<0.75?1:1-(f.t-0.75)/0.4;
          ctx.save(); ctx.globalAlpha=Math.max(0,al);
          ctx.font=(f.big?"700 27px":"800 19px")+" Fredoka, Nunito, sans-serif";
          ctx.textAlign="center";
          ctx.lineWidth=4; ctx.strokeStyle="rgba(255,253,246,.95)";
          ctx.strokeText(f.text,f.x,f.y); ctx.fillStyle=f.color; ctx.fillText(f.text,f.x,f.y);
          ctx.restore();
        });
      }
      function easeOutBack(t){
        var c1=1.70158, c3=c1+1;
        return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);
      }
      requestAnimationFrame(frameLoop);
    })();
