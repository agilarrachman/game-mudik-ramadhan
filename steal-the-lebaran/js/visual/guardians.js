/* ============================================================================
   STEAL THE LEBARAN — PENJAGA 3D
   Empat penjaga dengan siluet berbeda, bukan sekadar ganti warna:
     1 Si Penjaga Jahat           — ogre cilik kocak bertanduk mungil + pentungan
     2 Penjaga Sangat Jahat       — ogre gempal bertanduk raksasa, kalung tengkorak
     3 Mister Penjaga Sangat Jahat— penunggang tengkorak bersayap di atas tunggangan
     4 Ketua Para Penjaga Jahat   — raja ogre bermahkota, zirah kristal, sabit kosmik
   Kecepatan, jarak deteksi, dan aturan kejar tetap diatur ROOMS di js/game.js.
   ============================================================================ */
(function(){
"use strict";
var T=THREE,V=window.V3,smooth=V.smooth,clamp=V.clamp,PI=Math.PI,G=V.geo;

/* ---------- Sayap kelelawar: jari tulang + selaput bergelombang dua sisi ---------- */
function wing(b,sd,P,o){
  /* P: {root:[x,y,z], tips:[[x,y,z]...], bone1, bone2, midX} */
  var S=sd>0?'L':'R',root=P.root,tips=P.tips,wrist=P.wrist;
  function m(p){return [sd*p[0],p[1],p[2]];}
  var wf=function(x,y,z,out,B){var w=smooth(P.midX-.25,P.midX+.35,Math.abs(x));out[0]=B['wing'+S];out[1]=B['wtip'+S];out[4]=1-w;out[5]=w;};
  b.tube([m(root),m([(root[0]+wrist[0])/2,(root[1]+wrist[1])/2+.12,(root[2]+wrist[2])/2]),m(wrist)],P.th||.11,o.bone,{seg:8,rs:7,taper:(P.th||.11)*.75,r:.6,wf:wf});
  b.cone((P.th||.11)*.8,.42,sd*wrist[0],wrist[1]+.22,wrist[2],o.claw,{seg:8,rz:sd*-.2,r:.45,wf:wf});
  tips.forEach(function(tp){b.tube([m(wrist),m([(wrist[0]+tp[0])/2+.04,(wrist[1]+tp[1])/2+.09,(wrist[2]+tp[2])/2-.05]),m(tp)],(P.th||.11)*.6,o.bone,{seg:8,rs:6,taper:.018,r:.6,wf:wf});});
  var lines=[P.inner].concat(tips);
  for(var i=0;i<lines.length-1;i++){
    var A=lines[i],B2=lines[i+1],n=6,mm=5,pos=[],nor=[],ix=[],g=new T.BufferGeometry(),u,v;
    var a0=i===0?root:wrist;
    for(u=0;u<=n;u++)for(v=0;v<=mm;v++){var t=u/n,k=v/mm,scal=1-.26*Math.sin(k*PI),r=t*scal;
      var o0=[V.lerp(a0[0],wrist[0],k),V.lerp(a0[1],wrist[1],k),V.lerp(a0[2],wrist[2],k)],e=[V.lerp(A[0],B2[0],k),V.lerp(A[1],B2[1],k),V.lerp(A[2],B2[2],k)];
      pos.push(sd*V.lerp(o0[0],e[0],r),V.lerp(o0[1],e[1],r),V.lerp(o0[2],e[2],r)-.13*Math.sin(k*PI)*Math.sin(t*PI*.9));}
    for(u=0;u<n;u++)for(v=0;v<mm;v++){var q=u*(mm+1)+v;ix.push(q,q+1,q+mm+1,q+1,q+mm+2,q+mm+1);}
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
    var c0=new T.Color(o.mem),c1=new T.Color(o.mem2),tc=new T.Color(),cf=function(x,y){var d=clamp(Math.hypot(Math.abs(x)-wrist[0],y-wrist[1])/2.2,0,1);return tc.copy(c1).lerp(c0,d);};
    b.add(g,{cf:cf,r:.62,wf:wf});
    var g2=g.clone(),ii=[];for(u=0;u<ix.length;u+=3)ii.push(ix[u],ix[u+2],ix[u+1]);g2.setIndex(ii);var N=g2.attributes.normal;for(u=0;u<N.count;u++)N.setXYZ(u,-N.getX(u),-N.getY(u),-N.getZ(u));
    b.add(g2,{cf:cf,r:.62,wf:wf});
  }
}
function skull(b,x,y,z,s,ry,rx,bone,tint){
  b.tilt(x,y,z,rx||0,ry||0,0,s,function(){
    b.sculpt([{p:[0,.06,0],r:[.2,.19,.2],c:tint||0xf0dfb4,s:[.6,0,0],b:bone},{p:[0,-.1,.08],r:[.13,.1,.11],k:.08,c:tint||0xf0dfb4,s:[.6,0,0],b:bone},{p:[.08,.03,.19],r:[.058,.065,.07],sub:1,k:.03,c:0x33180f},{p:[-.08,.03,.19],r:[.058,.065,.07],sub:1,k:.03,c:0x33180f},{p:[0,-.05,.2],r:[.025,.04,.05],sub:1,k:.02,c:0x33180f}],{cell:.05});
    [1,-1].forEach(function(s2){b.ball(1,s2*.08,.03,.15,0x2a140d,{sx:.05,sy:.058,sz:.03,b:bone,r:1,ws:10,hs:8});});
    for(var i=-2;i<=2;i++)b.box(.036,.06,.03,i*.043,-.175,.15,0xfff4d2,{b:bone,bev:.008});
  });
}
function claw(b,x,y,z,len,r,rx,rz,c,bone){b.add(G.cone(r,len,8),{x:x,y:y,z:z,rx:rx,rz:rz||0,c:c,r:.35,b:bone});}
function hornTube(b,pts,r,c0,c1,bone,o){
  /* tanduk beruas: dasar gelap → ujung terang */
  var A=new T.Color(c0),B2=new T.Color(c1),tc=new T.Color(),y0=pts[0],y1=pts[pts.length-1],L=Math.hypot(y1[0]-y0[0],y1[1]-y0[1],y1[2]-y0[2]);
  b.add(G.tube(pts,function(t){return Math.max(.012,r*Math.pow(1-t,.75)*(1+.05*Math.sin(t*34)*(1-t)));},22,10),{cf:function(x,y,z){return tc.copy(A).lerp(B2,smooth(.35,1,Math.hypot(x-y0[0],y-y0[1],z-y0[2])/L));},r:o&&o.r!=null?o.r:.5,m:o&&o.m||0,e:o&&o.e||0,b:bone});
}
function glowEye(b,x,y,z,s,c,bone,ry){b.ball(1,x,y,z,c,{sx:.13*s,sy:.1*s,sz:.06*s,e:1.7,r:.3,b:bone,ry:ry||0,ws:14,hs:10});}

/* =====================  OGRE (ruangan 1, 2, 4)  ===================== */
var ODEF=[['root',null,0,0,0],['hips','root',0,1.15,0],['spine','hips',0,1.75,0],['chest','spine',0,2.6,-.02],['head','chest',0,3.3,.3],['jaw','head',0,3.28,.55],['eyes','head',0,3.66,.95],
 ['armL','chest',1.08,2.95,-.05],['foreL','armL',1.68,2.02,.02],['handL','foreL',1.86,1.12,.22],['armR','chest',-1.08,2.95,-.05],['foreR','armR',-1.68,2.02,.02],['handR','foreR',-1.86,1.12,.22],
 ['legL','hips',.58,1.12,0],['shinL','legL',.7,.6,.02],['legR','hips',-.58,1.12,0],['shinR','legR',-.7,.6,.02],
 ['wingL','chest',.5,3.05,-.7],['wtipL','wingL',1.5,3.6,-.95],['wingR','chest',-.5,3.05,-.7],['wtipR','wingR',-1.5,3.6,-.95],
 ['tail0','hips',0,1.25,-.85],['tail1','tail0',0,.95,-1.6],['tail2','tail1',0,1.15,-2.35],['neck','chest',0,2.95,.6]];

function ogre(P){
  var hs=P.head||1,bl=P.belly||1,am=P.arm||1,def=ODEF.map(function(d){return d.slice();});
  var sk=V.skeleton(def),b=new V.Builder(sk.map),c=P.skin,cL=P.skinL,cD=P.skinD,sf=[.52,0,0],prims=[];
  function hp(p){return [p[0]*hs,3.3+(p[1]-3.3)*hs,.3+(p[2]-.3)*hs];}
  function E(p,r,bone,o){o=o||{};var q={p:p,r:r,b:bone,c:o.c||c,s:sf,k:o.k||.3,kc:o.kc||.25};for(var k in o)if(k!=='c')q[k]=o[k];prims.push(q);}
  function H(p,r,bone,o){E(hp(p),(typeof r==='number'?[r,r,r]:r).map(function(v){return v*hs;}),bone,o);}
  /* badan */
  E([0,1.72,.2],[1.12*bl,1.0,1.0*bl],'spine',{c:c});E([0,1.35,0],[.95*bl,.62,.78],'hips');E([0,2.62,-.05],[1.12,.78,.78],'chest');
  E([.42,2.72,.42],[.56,.42,.36],'chest',{k:.22});E([-.42,2.72,.42],[.56,.42,.36],'chest',{k:.22});E([0,2.95,-.45],[.85,.55,.45],'chest',{c:cD,kc:.4});
  [1,-1].forEach(function(s){var S=s>0?'L':'R';
    E([s*1.12,2.95,-.05],[.6*am,.56*am,.58*am],'arm'+S,{k:.28});
    prims.push({t:'c',a:[s*1.25,2.75,-.03],e:[s*1.68,2.05,.02],ra:.44*am,rb:.36*am,k:.2,c:c,s:sf,b:'arm'+S});
    prims.push({t:'c',a:[s*1.68,2.0,.03],e:[s*1.84,1.25,.2],ra:.37*am,rb:.45*am,k:.16,c:c,kc:.3,s:sf,b:'fore'+S});
    E([s*1.87,.98,.28],[.38*am,.34*am,.38*am],'hand'+S,{k:.16,c:cD,kc:.4});
    [[-.24,.16],[.02,.3],[.26,.18]].forEach(function(f){prims.push({t:'c',a:[s*1.87+f[0]*am,.88,.3+f[1]],e:[s*1.87+f[0]*1.15*am,.62,.4+f[1]],ra:.135*am,rb:.115*am,k:.07,c:cD,s:sf,b:'hand'+S});});
    prims.push({t:'c',a:[s*1.62,1.02,.45],e:[s*1.5,.86,.62],ra:.13*am,rb:.11*am,k:.08,c:cD,s:sf,b:'hand'+S});
    prims.push({t:'c',a:[s*.56,1.1,0],e:[s*.7,.6,.03],ra:.54,rb:.42,k:.2,c:c,s:sf,b:'leg'+S});
    prims.push({t:'c',a:[s*.7,.58,.02],e:[s*.74,.3,.02],ra:.4,rb:.38,k:.15,c:cD,kc:.35,s:sf,b:'shin'+S});
    E([s*.76,.2,.25],[.42,.25,.52],'shin'+S,{k:.18,c:cD});
    [-.24,0,.24].forEach(function(t){E([s*.76+t,.15,.68],[.15,.15,.2],'shin'+S,{k:.08,c:cD});});
  });
  /* kepala: dahi, alis tebal, hidung, rahang bawah besar */
  H([0,3.55,.35],[.7,.62,.62],'head',{k:.22});H([0,3.2,.0],[.62,.5,.55],'chest',{k:.3});H([0,3.8,.78],[.56,.13,.2],'head',{k:.12,c:cD,kc:.1});H([0,3.46,.98],[.17,.14,.16],'head',{k:.09,c:cL});
  H([0,3.12,.66],[.66,.36,.5],'jaw',{k:.16,c:cL,kc:.35});H([.45,3.2,.55],[.27,.3,.36],'jaw',{k:.14});H([-.45,3.2,.55],[.27,.3,.36],'jaw',{k:.14});H([0,3.3,1.1],[.46,.06,.2],'jaw',{k:.06,c:cD});
  prims.push({p:hp([0,3.36,1.12]),r:[.44*hs,.045*hs,.24*hs],sub:1,k:.05,kc:.05,c:0x3a0a10});
  [1,-1].forEach(function(s){prims.push({p:hp([s*.27,3.63,.98]),r:[.17*hs,.13*hs,.13*hs],sub:1,k:.08,kc:.06,c:cD});H([s*.68,3.5,.3],[.12,.2,.1],'head',{k:.07,c:cL});});
  /* warna: perut lebih terang, bercak sisik */
  prims.push({p:[0,1.72,1.0*bl],r:[.78*bl,.72,.5],paint:.75,kc:.45,c:cL});prims.push({p:[0,1.4,1.2*bl],r:[.07,.05,.12],sub:1,k:.05,kc:.05,c:cD});
  var R=V.rng(P.seed||7);for(var i=0;i<16;i++){var s=i%2?1:-1;prims.push({p:[s*(1.15+R()*.55),2.2+R()*1.0,-.25+R()*.6],r:.05+R()*.075,paint:.55,kc:.06,c:i%3?cD:cL});}
  if(P.extra)P.extra(prims,E,H);
  b.sculpt(prims,{cell:.115,soft:4.5,shade:function(x,y,z,nx,ny){return .8+.2*smooth(-.8,.5,ny);}});
  /* cakar */
  [1,-1].forEach(function(s){var S=s>0?'L':'R';[[-.24,.16],[.02,.3],[.26,.18]].forEach(function(f){claw(b,s*1.87+f[0]*1.2*am,.43,.45+f[1],.34*am,.095*am,PI-.35,0,P.claw,'hand'+S);});claw(b,s*1.43,.72,.74,.3*am,.085*am,PI-.7,s*-.3,P.claw,'hand'+S);
    [-.24,0,.24].forEach(function(t){claw(b,s*.76+t,.13,.92,.3,.1,PI/2+.15,0,P.claw,'shin'+S);});});
  /* mata, taring, gigi */
  [1,-1].forEach(function(s){var e=hp([s*.27,3.63,.98]);
    if(P.bigEyes){b.ball(1,e[0],e[1]+.02,e[2]-.02,0xfff6d8,{sx:.2*hs,sy:.19*hs,sz:.12*hs,r:.2,e:.15,b:'eyes'});b.ball(1,e[0]-s*.03,e[1],e[2]+.075*hs,P.eye,{sx:.1*hs,sy:.105*hs,sz:.05*hs,r:.2,e:.5,b:'eyes'});b.ball(1,e[0]-s*.035,e[1],e[2]+.115*hs,0x1c0d08,{sx:.045*hs,sy:.06*hs,sz:.025*hs,r:.2,b:'eyes'});}
    else{glowEye(b,e[0],e[1],e[2]-.02,1.15*hs,P.eye,'eyes');b.ball(1,e[0]-s*.02,e[1],e[2]+.045,0x3a1204,{sx:.026,sy:.06,sz:.02,b:'eyes'});}
    b.add(G.box(.34,.12,.16,.05),{x:e[0],y:e[1]+.17*hs,z:e[2]+.03,rz:s*(P.funny?-.1:.42),ry:s*.2,s:hs,c:cD,r:.7,b:'head'});
    var tk=hp([s*.4,3.36,1.02]);hornTube(b,[tk,[tk[0]+s*.05,tk[1]+.17*hs,tk[2]+.07],[tk[0]+s*.02,tk[1]+(P.tusk||.38)*hs,tk[2]+.02]],.085*hs,0xe9d6a2,0xfff6dc,'jaw');});
  for(i=-3;i<=3;i++){if(P.funny&&i===1)continue;var tp=hp([i*.105,3.35,1.13-Math.abs(i)*.03]);b.cone(.05*hs,.13*hs,tp[0],tp[1],tp[2],0xfff1cf,{b:'jaw',seg:6,r:.45});}
  /* cawat kulit bergerigi + sabuk tulang */
  var sl=G.lathe([[.62,.62],[.86,.78],[.98,1.0],[.98,1.16],[.9,1.2]],36).clone(),SP=sl.attributes.position;
  for(i=0;i<SP.count;i++){if(i%5<2){var an=Math.atan2(SP.getZ(i),SP.getX(i)),z2=Math.sin(an*9)*.12+Math.sin(an*5+1)*.09,fr=Math.max(0,Math.sin(an));SP.setXYZ(i,Math.cos(an)*(i%5?.96:.94)*bl,SP.getY(i)+z2-fr*.12+(i%5?.02:.05),Math.sin(an)*(i%5?.96:.94)*bl);}else SP.setXYZ(i,SP.getX(i)*bl,SP.getY(i),SP.getZ(i)*bl);}
  sl.computeVertexNormals();
  var cw=function(x,y,z,o,B){var w=smooth(1.05,.6,y)*.6,l=smooth(-.4,.4,x);o[0]=B.hips;o[1]=B.legL;o[2]=B.legR;o[4]=1-w;o[5]=w*l;o[6]=w*(1-l);};
  b.add(sl,{c:P.cloth,c2:V.shade(P.cloth,-.4),r:.9,wf:cw});
  b.torus(.93*bl,.085,0,1.18,.03,V.shade(P.cloth,-.35),{rx:PI/2,a:8,seg:34,b:'hips',r:.7,sz:1.2});b.box(.34,.26,.1,0,1.16,.99*bl,P.buckle||0xe3b04a,{b:'hips',bev:.05,m:.8,r:.3});
  P.build(b,hp,hs,bl,am);
  var mat=V.clay({rim:P.rim||.5}),mesh=V.skinned(b,sk,mat,6,2.6),g=new T.Group();g.add(mesh);mesh.scale.setScalar(P.scale);
  g.userData.tris=b.tris();
  return {group:g,B:sk.by,mat:mat,scale:P.scale,height:P.height*P.scale,kind:'ogre',P:P};
}

/* =====================  PENUNGGANG (ruangan 3)  ===================== */
var RDEF=[['root',null,0,0,0],['body','root',0,1.95,0],['neck','body',0,2.3,1.15],['bhead','neck',0,3.0,1.95],['jaw','bhead',0,2.85,2.15],
 ['fL','body',.52,1.85,.95],['f2L','fL',.62,1.1,.92],['fR','body',-.52,1.85,.95],['f2R','fR',-.62,1.1,.92],
 ['rL','body',.52,1.85,-.95],['r2L','rL',.64,1.05,-1.12],['rR','body',-.52,1.85,-.95],['r2R','rR',-.64,1.05,-1.12],
 ['tail0','body',0,2.05,-1.35],['tail1','tail0',0,1.75,-2.1],['tail2','tail1',0,2.0,-2.85],['tail3','tail2',0,2.6,-3.2],
 ['seat','body',0,2.75,-.2],['rchest','seat',0,3.3,-.2],['rhead','rchest',0,4.02,-.1],['eyes','rhead',0,4.25,.2],
 ['armL','rchest',.55,3.75,-.15],['foreL','armL',.95,3.3,.05],['armR','rchest',-.55,3.75,-.15],['foreR','armR',-.98,3.25,-.05],['handR','foreR',-1.2,2.75,.2],
 ['wingL','rchest',.25,3.65,-.5],['wtipL','wingL',1.3,4.7,-.7],['wingR','rchest',-.25,3.65,-.5],['wtipR','wingR',-1.3,4.7,-.7],['thL','seat',.4,2.65,-.05],['thR','seat',-.4,2.65,-.05]];
function rider(){
  var sk=V.skeleton(RDEF),b=new V.Builder(sk.map),c=0xb03a24,cL=0xd4603c,cD=0x561510,bone=0xf0d2ae,boneD=0xc99a78,sf=[.5,0,0],prims=[],i;
  function E(p,r,bn,o){o=o||{};var q={p:p,r:r,b:bn,c:o.c||c,s:sf,k:o.k||.22,kc:o.kc||.2};for(var k in o)if(k!=='c')q[k]=o[k];prims.push(q);}
  function C(a,e,ra,rb,bn,o){o=o||{};prims.push({t:'c',a:a,e:e,ra:ra,rb:rb,b:bn,c:o.c||c,s:sf,k:o.k||.16,kc:o.kc||.2});}
  /* tunggangan */
  E([0,2.05,.75],[.78,.8,.85],'body');E([0,2.0,-.1],[.68,.66,.9],'body');E([0,2.05,-.85],[.74,.74,.72],'body');E([0,1.75,.9],[.55,.6,.55],'body',{c:cL});
  C([0,2.35,1.2],[0,2.95,1.85],.52,.36,'neck',{k:.25});
  [1,-1].forEach(function(s){var S=s>0?'L':'R';
    E([s*.5,1.95,.95],[.4,.58,.46],'f'+S,{k:.2});C([s*.55,1.7,.95],[s*.62,1.1,.9],.32,.24,'f'+S);C([s*.62,1.1,.9],[s*.62,.38,1.02],.25,.18,'f2'+S,{c:cD,kc:.4});E([s*.62,.2,1.12],[.27,.2,.32],'f2'+S,{c:cD,k:.1});
    E([s*.5,1.9,-.95],[.46,.68,.58],'r'+S,{k:.2});C([s*.58,1.6,-.95],[s*.64,1.05,-1.15],.36,.24,'r'+S);C([s*.64,1.05,-1.15],[s*.64,.38,-.98],.24,.18,'r2'+S,{c:cD,kc:.4});E([s*.64,.2,-.88],[.27,.2,.32],'r2'+S,{c:cD,k:.1});});
  C([0,2.1,-1.35],[0,1.78,-2.1],.34,.24,'tail0');C([0,1.78,-2.1],[0,2.0,-2.85],.24,.16,'tail1',{c:cD,kc:.5});C([0,2.0,-2.85],[0,2.6,-3.2],.16,.1,'tail2',{c:cD});C([0,2.6,-3.2],[0,3.05,-3.05],.1,.05,'tail3',{c:cD});
  b.sculpt(prims,{cell:.105,soft:5.5,shade:function(x,y,z,nx,ny){return .76+.24*smooth(-.8,.5,ny);}});
  [[.62,1.12],[.64,-.88]].forEach(function(f,fi){[1,-1].forEach(function(s){[-.15,0,.15].forEach(function(t){claw(b,s*f[0]+t,.12,f[1]+.36,.26,.08,PI/2+.2,0,0x2f1c16,(fi?'r2':'f2')+(s>0?'L':'R'));});
    claw(b,s*(f[0]+.18),1.12,f[1]-(fi?.45:.35),.34,.09,-PI/2-.3,0,boneD,(fi?'r2':'f2')+(s>0?'L':'R'));});});
  /* topeng tengkorak tunggangan */
  b.sculpt([{p:[0,3.08,2.12],r:[.38,.36,.46],c:bone,s:[.6,0,0],b:'bhead'},{t:'c',a:[0,3.0,2.4],e:[0,2.8,2.98],ra:.29,rb:.21,k:.14,c:bone,s:[.6,0,0],b:'bhead'},{p:[0,3.28,2.32],r:[.36,.12,.24],k:.08,c:bone,s:[.6,0,0],b:'bhead'},
    {p:[.3,3.12,2.42],r:[.12,.1,.17],sub:1,k:.05,c:0x3a130c},{p:[-.3,3.12,2.42],r:[.12,.1,.17],sub:1,k:.05,c:0x3a130c},{p:[.1,2.9,3.16],r:[.05,.045,.09],sub:1,k:.03,c:0x3a130c},{p:[-.1,2.9,3.16],r:[.05,.045,.09],sub:1,k:.03,c:0x3a130c}],{cell:.08});
  b.sculpt([{t:'c',a:[0,2.74,2.15],e:[0,2.56,2.82],ra:.2,rb:.13,c:boneD,s:[.6,0,0],b:'jaw'}],{cell:.08});
  [1,-1].forEach(function(s){glowEye(b,s*.31,3.12,2.44,.85,0xffd21f,'bhead',s*.9);
    for(i=0;i<4;i++){b.cone(.04,.16,s*.17,2.68-i*.012,2.55+i*.13,0xfff2d4,{rx:PI,b:'bhead',seg:6});b.cone(.034,.13,s*.13,2.68-i*.02,2.5+i*.11,0xfff2d4,{b:'jaw',seg:6});}
    hornTube(b,[[s*.26,3.3,2.0],[s*.42,3.55,1.72],[s*.5,3.62,1.38]],.13,boneD,bone,'bhead');hornTube(b,[[s*.33,3.08,1.92],[s*.62,3.16,1.68],[s*.74,3.1,1.42]],.1,boneD,bone,'bhead');});
  for(i=0;i<5;i++)b.cone(.12-.01*i,.46-.04*i,0,3.42-i*.26,1.95-i*.26,bone,{rx:-.75-.05*i,b:i<2?'bhead':'neck',seg:7,r:.5});
  for(i=0;i<6;i++){var tz=[[0,2.2,-1.75,'tail0'],[0,2.02,-2.15,'tail1'],[0,2.12,-2.55,'tail1'],[0,2.35,-2.95,'tail2'],[-.0,2.7,-3.32,'tail2'],[0,3.22,-2.98,'tail3']][i];b.cone(.09,i===5?.5:.36,tz[0],tz[1]+.08,tz[2],bone,{rx:i===5?.5:-.6,b:tz[3],seg:7});}
  /* pelana, tas, dan tali kekang */
  b.sculpt([{p:[0,2.42,-.2],r:[.82,.36,.66],c:0x5b4334,s:[.8,0,0],b:'body'},{p:[0,2.72,-.7],r:[.42,.2,.13],k:.12,c:0x5b4334,s:[.8,0,0],b:'body'}],{cell:.1});
  [1,-1].forEach(function(s){b.box(.26,.66,.72,s*.82,2.05,-.3,0x6f5644,{b:'body',bev:.1,r:.8,rz:s*.12});b.box(.1,.3,.74,s*.95,2.26,-.3,0x4a372b,{b:'body',bev:.04,rz:s*.12});b.box(.08,.12,.12,s*1.0,2.1,-.3,0xe9c37a,{b:'body',bev:.03,m:.6,r:.3});
    b.tube([[s*.2,2.66,2.82],[s*.5,2.5,2.1],[s*.6,2.75,1.2],[s*.45,3.05,.55]],.035,0x2d1d18,{b:'neck',seg:16,rs:6});});
  b.torus(.24,.04,0,2.74,2.72,0x2d1d18,{b:'bhead',a:6,seg:18});
  /* penunggang */
  prims=[];
  E([0,2.8,-.2],[.4,.3,.34],'seat',{c:cD});E([0,3.12,-.22],[.32,.4,.26],'seat',{c:0x5d1a14});E([0,3.55,-.2],[.52,.42,.34],'rchest');E([.2,3.62,.02],[.24,.2,.16],'rchest',{k:.1,c:cL});E([-.2,3.62,.02],[.24,.2,.16],'rchest',{k:.1,c:cL});C([0,3.85,-.18],[0,4.05,-.1],.17,.15,'rchest');
  [1,-1].forEach(function(s){var S=s>0?'L':'R';E([s*.58,3.78,-.18],[.27,.25,.26],'arm'+S);C([s*.62,3.7,-.15],s>0?[.95,3.3,.05]:[-.98,3.25,-.05],.19,.15,'arm'+S);
    if(s>0){C([.95,3.3,.05],[.5,3.08,.52],.17,.13,'foreL');E([.46,3.06,.58],[.16,.14,.16],'foreL',{k:.08,c:cD});}else{C([-.98,3.25,-.05],[-1.18,2.8,.16],.17,.14,'foreR');E([-1.2,2.72,.2],[.17,.16,.17],'handR',{k:.08,c:cD});}
    C([s*.38,2.72,-.1],[s*.98,2.52,.5],.28,.2,'th'+S);C([s*.98,2.52,.5],[s*1.05,1.85,.3],.2,.14,'th'+S,{c:cD});E([s*1.06,1.7,.42],[.15,.12,.26],'th'+S,{k:.08,c:0x3a1712});});
  b.sculpt(prims,{cell:.085,soft:7,shade:function(x,y,z,nx,ny){return .76+.24*smooth(-.8,.5,ny);}});
  for(i=0;i<4;i++)b.tube([[-.27+i*.02,3.38-i*.1,.03],[0,3.32-i*.1,.12-i*.012],[.27-i*.02,3.38-i*.1,.03]],.026,boneD,{b:i<2?'rchest':'seat',seg:8,rs:6});
  [1,-1].forEach(function(s){for(i=0;i<3;i++)b.cone(.085,.32,s*(.6+i*.1),4.02-i*.1,-.2,bone,{rz:s*(-.35-.35*i),b:s>0?'armL':'armR',seg:7});});
  /* kepala tengkorak bertanduk */
  b.sculpt([{p:[0,4.32,-.08],r:[.29,.29,.31],c:bone,s:[.6,0,0],b:'rhead'},{p:[0,4.1,.04],r:[.2,.17,.21],k:.09,c:bone,s:[.6,0,0],b:'rhead'},{p:[.115,4.29,.21],r:[.09,.085,.12],sub:1,k:.03,c:0x33100a},{p:[-.115,4.29,.21],r:[.09,.085,.12],sub:1,k:.03,c:0x33100a},{p:[0,4.16,.25],r:[.035,.055,.07],sub:1,k:.02,c:0x33100a},{p:[0,4.045,.26],r:[.15,.03,.12],sub:1,k:.03,c:0x33100a}],{cell:.06});
  [1,-1].forEach(function(s){glowEye(b,s*.115,4.29,.15,.55,0xffc21a,'eyes');hornTube(b,[[s*.2,4.5,-.1],[s*.5,4.72,-.14],[s*.58,5.12,-.1],[s*.4,5.5,-.02]],.12,cD,0xe88a5a,'rhead');});
  for(i=-2;i<=2;i++){b.cone(.024,.08,i*.05,4.075,.225,0xfff2d4,{rx:PI,b:'rhead',seg:5});}
  [1,-1].forEach(function(s){wing(b,s,{root:[.2,3.7,-.45],wrist:[1.35,5.0,-.75],inner:[.5,2.95,-.85],tips:[[1.05,2.9,-1.0],[1.95,3.15,-1.05],[2.65,3.75,-1.0],[2.75,4.6,-.9]],midX:1.15,th:.1},{bone:0x9a2f1f,claw:bone,mem:0x8a2114,mem2:0xd9583a});});
  /* sabit jangkar */
  b.tube([[-1.02,3.35,-.5],[-1.2,2.74,.22],[-1.42,1.95,1.15]],.055,0x3a2a26,{b:'handR',seg:10,rs:8});
  b.tilt(-1.45,1.82,1.3,.72,-.25,0,1,function(){b.add(G.crescent(.72,.13),{rz:PI/2,rx:0,ry:PI/2,y:.35,c:0x6a5a56,m:.75,r:.35,b:'handR'});b.cone(.12,.5,0,-.55,0,0x4d403d,{rx:PI,m:.7,r:.35,b:'handR',seg:8});b.ball(.13,0,-.3,0,0xff5a30,{e:1.1,b:'handR'});});
  var mat=V.clay({rim:.5}),mesh=V.skinned(b,sk,mat,7,2.6),g=new T.Group();g.add(mesh);mesh.scale.setScalar(1.12);
  g.userData.tris=b.tris();
  return {group:g,B:sk.by,mat:mat,scale:1.12,height:5.6*1.12,kind:'rider'};
}

/* ---------- Resep tiap penjaga ---------- */
var RECIPES={
  1:function(){return ogre({skin:0xc9622f,skinL:0xeb9a5c,skinD:0x8f3b1c,claw:0x4a2c1c,eye:0xffb21f,bigEyes:true,funny:true,tusk:.26,cloth:0x4f8a3c,buckle:0xf3dfae,weapon:'gada',head:1.28,belly:.86,arm:.82,scale:.74,height:4.9,seed:3,rim:.45,
    build:function(b,hp,hs){
      [1,-1].forEach(function(s){var r=hp([s*.42,4.02,.3]);hornTube(b,[r,[r[0]+s*.18,r[1]+.18,r[2]],[r[0]+s*.24,r[1]+.46,r[2]+.04]],.15,0x6d4a30,0xf0d9a6,'head');
        wing(b,s,{root:[.4,2.95,-.55],wrist:[1.0,3.5,-.85],inner:[.45,2.35,-.8],tips:[[.95,2.55,-1.0],[1.5,2.8,-1.0],[1.65,3.3,-.95]],midX:.95,th:.07},{bone:0xa64a22,claw:0x6d4a30,mem:0x8f3c1c,mem2:0xe08a4e});});
      /* jambul rambut & pentungan kayu ala penabuh sahur */
      for(var i=0;i<5;i++){var a=(i-2)*.32,t=hp([Math.sin(a)*.12,4.12,.3]);b.tube([t,[t[0]+Math.sin(a)*.25,t[1]+.3,t[2]-.05],[t[0]+Math.sin(a)*.5,t[1]+.42,t[2]+.08]],.05,0x3b2417,{seg:6,rs:6,taper:.012,b:'head'});}
      b.tilt(-1.86,.82,.42,1.15,0,.1,1,function(){b.lathe([[0,-.42],[.1,-.42],[.11,-.3],[.09,-.1],[.11,.5],[.24,1.25],[.3,1.7],[.27,1.98],[.12,2.08],[0,2.08]],0,0,0,0xb9793c,{seg:14,c2:0x7a4a22,r:.8,b:'handR'});[.9,1.3].forEach(function(y){b.torus(y<1?.19:.255,.035,0,y,0,0x5a3a20,{rx:PI/2,b:'handR',a:6,seg:16});});for(var k=0;k<6;k++){var q=k/6*PI*2;b.cone(.06,.16,Math.cos(q)*.3,1.72,Math.sin(q)*.3,0xe9e2d2,{rz:-Math.cos(q)*1.5,rx:Math.sin(q)*1.5,b:'handR',seg:6,m:.5,r:.3});}});
      /* kalung tali + ketupat kecil hasil rampasan */
      b.torus(.62,.045,0,2.9,.22,0x7a5530,{rx:PI/2+.55,b:'neck',a:6,seg:26});b.add(new T.OctahedronGeometry(.24),{x:0,y:2.5,z:.98,c:0x4fae3f,r:.6,b:'neck',sz:.6});b.torus(.1,.02,0,2.77,.96,0x9bd86a,{b:'neck',a:6,seg:12});
    }});},
  2:function(){return ogre({skin:0xa82c28,skinL:0xd0584a,skinD:0x651618,claw:0x2c1d18,eye:0xffd21f,tusk:.46,cloth:0x6b4a32,buckle:0x35c4ff,head:1,belly:1.1,arm:1.08,scale:1.02,height:5.35,seed:11,
    build:function(b,hp){
      [1,-1].forEach(function(s){var r=hp([s*.46,3.98,.28]);hornTube(b,[r,[r[0]+s*.32,r[1]+.18,r[2]],[r[0]+s*.52,r[1]+.72,r[2]],[r[0]+s*.44,r[1]+1.3,r[2]+.06],[r[0]+s*.22,r[1]+1.78,r[2]+.14]],.24,0x2f1c16,0xa87850,'head');
        b.torus(.23,.05,r[0]+s*.06,r[1]+.03,r[2],0x35c4ff,{rx:PI/2,ry:s*-1.0,b:'head',e:.5,m:.3,r:.3,a:6,seg:18});
        wing(b,s,{root:[.5,3.05,-.62],wrist:[1.55,3.95,-1.0],inner:[.55,2.3,-.95],tips:[[1.2,2.55,-1.15],[1.95,2.75,-1.2],[2.4,3.35,-1.15]],midX:1.4,th:.1},{bone:0x8a2622,claw:0x2c1d18,mem:0x7a1e1c,mem2:0xc84a38});});
      /* kalung lima tengkorak */
      b.torus(.78,.05,0,2.92,.18,0x3a251a,{rx:PI/2+.42,b:'neck',a:6,seg:30});
      [[-.72,2.78,.62,-.75],[-.4,2.5,.98,-.4],[0,2.38,1.12,0],[.4,2.5,.98,.4],[.72,2.78,.62,.75]].forEach(function(k,i){skull(b,k[0],k[1],k[2],i===2?1.12:.98,k[3],-.1,'neck');});
      [1,-1].forEach(function(s){b.torus(.47,.075,s*1.78,1.5,.12,0x4a3022,{rx:PI/2-.25,ry:s*.2,b:s>0?'foreL':'foreR',a:8,seg:22,sz:1.8});for(var k=0;k<5;k++){var a=k/5*PI*2;b.cone(.06,.2,s*1.78+Math.cos(a)*.52,1.5,.12+Math.sin(a)*.52,0x9be8ff,{rz:-Math.cos(a)*1.5,rx:Math.sin(a)*1.5,b:s>0?'foreL':'foreR',seg:6,r:.25,e:.2});}});
    }});},
  3:rider,
  4:function(){return ogre({skin:0x6a2f9a,skinL:0x9a57cf,skinD:0x3c1568,claw:0xf0c04a,eye:0xffe27a,tusk:.5,cloth:0x2a1346,buckle:0xffc93c,weapon:'sabit',head:1.02,belly:.98,arm:1.12,scale:1.5,height:5.7,seed:23,rim:.8,
    extra:function(p,E){p.push({t:'c',a:[0,1.35,-.8],e:[0,.95,-1.6],ra:.36,rb:.24,k:.2,c:0x3c1568,s:[.5,0,0],b:'tail0'},{t:'c',a:[0,.95,-1.6],e:[0,1.15,-2.35],ra:.24,rb:.15,k:.12,c:0x3c1568,s:[.5,0,0],b:'tail1'},{t:'c',a:[0,1.15,-2.35],e:[0,1.75,-2.8],ra:.15,rb:.08,k:.1,c:0x3c1568,s:[.5,0,0],b:'tail2'});},
    build:function(b,hp){
      var gold={m:.85,r:.26};
      [1,-1].forEach(function(s){var S=s>0?'L':'R',r=hp([s*.5,3.98,.26]);
        hornTube(b,[r,[r[0]+s*.45,r[1]+.1,r[2]-.04],[r[0]+s*.78,r[1]+.62,r[2]],[r[0]+s*.66,r[1]+1.3,r[2]+.12],[r[0]+s*.3,r[1]+1.85,r[2]+.26]],.23,0xd98a10,0xfff0b0,'head',{m:.8,r:.25});
        wing(b,s,{root:[.55,3.1,-.62],wrist:[2.0,4.7,-1.15],inner:[.6,1.7,-1.0],tips:[[1.45,1.75,-1.3],[2.55,2.2,-1.4],[3.35,3.1,-1.35],[3.5,4.3,-1.2]],midX:1.7,th:.13},{bone:0x4a1f78,claw:0xffc93c,mem:0x2c0f52,mem2:0xb04ae8});
        /* pelindung bahu emas + kristal */
        b.add(G.lathe([[.72,0],[.74,.08],[.6,.4],[.3,.6],[0,.66]],22),{x:s*1.2,y:2.98,z:-.05,rz:s*-.55,c:0xffc23a,c2:0xb86f12,m:.85,r:.28,b:'arm'+S});b.torus(.72,.06,s*1.2,3.0,-.05,0xffe08a,{rx:PI/2,ry:s*-.55,m:.85,r:.25,b:'arm'+S,a:8,seg:26});
        [[0,.62,0,.3,.95],[.24,.5,.12,.17,.6],[-.24,.46,-.1,.17,.55]].forEach(function(k){b.add(G.cone(k[3]*.72,k[4],6),{x:s*(1.42+k[0]*.6),y:3.32+k[1],z:-.05+k[2]*2,rz:s*(-.45-k[0]*.8),c:0xe7a6ff,c2:0x8a3cf0,e:.75,r:.15,b:'arm'+S});});
        b.torus(.5,.09,s*1.78,1.5,.12,0xffc23a,{rx:PI/2-.25,ry:s*.2,b:'fore'+S,a:8,seg:22,sz:2.4,m:.85,r:.28});b.ball(.13,s*1.95,1.5,.6,0xd77aff,{b:'fore'+S,e:1.1,r:.2});});
      /* mahkota raja dengan bulan sabit */
      var cp=hp([0,4.12,.3]);b.lathe([[.5,-.08],[.54,-.06],[.54,.14],[.5,.16],[.46,.14],[.46,-.06]],cp[0],cp[1],cp[2],0xffc23a,{seg:28,m:.85,r:.25,b:'head'});
      for(var i=0;i<8;i++){var a=i/8*PI*2,big=i%2===0;b.cone(.12,big?.42:.28,cp[0]+Math.sin(a)*.5,cp[1]+(big?.32:.25),cp[2]+Math.cos(a)*.5,0xffd45a,{m:.85,r:.25,seg:4,ry:a,b:'head'});if(big)b.ball(.07,cp[0]+Math.sin(a)*.5,cp[1]+.56,cp[2]+Math.cos(a)*.5,0xff7af0,{e:1,b:'head',ws:10,hs:8});}
      b.add(G.crescent(.27,.1),{x:0,y:cp[1]+.62,z:cp[2]+.55,rz:.6,c:0xffe9a0,m:.6,r:.25,e:.35,b:'head'});
      /* rantai emas + liontin inti kosmik */
      b.torus(.8,.075,0,2.92,.18,0xffc23a,{rx:PI/2+.42,b:'neck',a:8,seg:32,m:.85,r:.26});b.add(G.star(8,.3,.17,.08,.03),{x:0,y:2.42,z:1.14,rx:-.15,c:0xffd45a,m:.85,r:.25,b:'neck'});b.ball(.15,0,2.42,1.2,0xe58aff,{e:1.6,r:.2,b:'neck'});
      for(i=0;i<4;i++)b.cone(.13-.015*i,.42-.05*i,0,3.35-i*.42,-.82-(i%3)*.08,0xe7a6ff,{rx:-.9,c2:0x8a3cf0,e:.6,r:.2,b:i<2?'chest':'spine',seg:6});
      b.add(G.crescent(.34,.12),{x:0,y:1.95,z:-2.92,rz:PI/2,ry:PI/2,c:0xffd45a,m:.8,r:.25,b:'tail2'});
      /* sabit kosmik raksasa di tangan kanan */
      b.tilt(-1.86,.86,.45,.12,0,-.08,1,function(){b.cyl(.075,.09,5.0,0,1.35,0,0x2a1346,{seg:10,b:'handR',r:.5});[-.9,.2,1.6,3.0].forEach(function(y){b.torus(.1,.035,0,y,0,0xffc23a,{rx:PI/2,m:.85,r:.25,b:'handR',a:6,seg:14});});
        b.add(G.crescent(1.0,.2),{x:0,y:3.7,z:.5,ry:PI/2,rz:-2.3,rx:0,c:0xb45cf5,c2:0xf3c4ff,e:.35,r:.22,m:.2,b:'handR'});b.ball(.2,0,3.82,0,0xe58aff,{e:1.7,b:'handR',r:.2});b.cone(.1,.55,0,4.25,0,0xffd45a,{m:.85,r:.25,b:'handR',seg:8});b.cone(.12,.4,0,-1.3,0,0xffd45a,{rx:PI,m:.85,r:.25,b:'handR',seg:8});});
    }});}
};

/* ---------- Animator penjaga ---------- */
function Guard(m){this.m=m;this.B=m.B;this.ph=Math.random()*6;this.t=Math.random()*10;this.walk=0;this.run=0;this.al=0;this.at=0;this.belly=0;this.bv=0;this.blink=2;this.step=false;this.roar=0;this.turn=0;}
/* st: {speed, state:'patrol'|'alert'|'chase'|'return', attack:0..1, turn} */
Guard.prototype.update=function(dt,st){
  var B=this.B,D=V.damp,s=(st.speed||0)/this.m.scale;this.t+=dt;var t=this.t,ch=st.state==='chase',al=st.state==='alert';
  this.walk=D(this.walk,s>.15?1:0,9,dt);this.run=D(this.run,ch?1:0,6,dt);this.al=D(this.al,al?1:0,14,dt);this.at=D(this.at,st.attack||0,20,dt);this.turn=D(this.turn,clamp((st.turn||0)*.1,-.3,.3),6,dt);
  this.step=false;
  if(this.m.kind==='rider')this.rider(dt,s,t);else this.ogre(dt,s,t);
  this.blink-=dt;var bl=1;if(this.blink<.14)bl=Math.abs(this.blink-.07)/.07;if(this.blink<=0)this.blink=2+Math.random()*3;B.eyes.scale.y=Math.max(.1,bl)*(1+this.al*.35);
};
Guard.prototype.ogre=function(dt,s,t){
  var B=this.B,r=this.run,w=this.walk,al=this.al,at=this.at,L=V.lerp;
  this.ph+=dt*(s/L(3.1,5.2,r))*PI*2;var ph=this.ph,sn=Math.sin(ph),cs=Math.cos(ph),idle=1-w,br=Math.sin(t*1.7),half=Math.floor(ph/PI);
  if(half!==this._h){this._h=half;if(w>.5){this.step=true;this.bv-=r>.5?2.6:1.5;}}
  var A=L(.42,.82,r)*w;
  B.legL.rotation.x=-sn*A;B.legR.rotation.x=sn*A;B.shinL.rotation.x=Math.max(0,cs)*L(.5,1.1,r)*w;B.shinR.rotation.x=Math.max(0,-cs)*L(.5,1.1,r)*w;
  B.hips.position.y=B.hips.userData.rest.y+Math.abs(cs)*L(.07,.2,r)*w-.05*w-al*.12+br*.012;
  B.hips.rotation.z=cs*L(.09,.07,r)*w;B.hips.rotation.y=-sn*.14*w;
  this.bv+=(-this.belly*130-this.bv*9)*dt;this.belly+=this.bv*dt;var bj=clamp(this.belly,-.14,.14);
  B.spine.scale.set(1-bj*.45,1+bj*.55,1-bj*.45);B.chest.scale.set(1/(1-bj*.45),1/(1+bj*.55),1/(1-bj*.45));
  B.spine.rotation.x=L(.02,.2,r)-al*.28+at*.25+br*.012;B.spine.rotation.z=-cs*.05*w-this.turn*.6;
  B.chest.rotation.x=L(0,.16,r)-al*.18+at*.2;B.chest.rotation.y=sn*L(.12,.2,r)*w+at*.55;B.chest.rotation.z=-cs*.04*w;
  B.head.rotation.x=L(.03,-.26,r)-al*.32+br*.02;B.head.rotation.y=Math.sin(t*.7)*.32*(1-r)*(1-al)-sn*.06*w;B.head.rotation.z=Math.sin(t*.9)*.05+al*Math.sin(t*38)*.05;
  B.jaw.rotation.x=.04+r*(.24+Math.abs(Math.sin(t*7))*.16)+al*.5+at*.4;
  /* lengan: mengayun saat patroli, menjulur ke depan saat mengejar */
  var sw=sn*L(.42,.35,r)*w;
  B.armL.rotation.set(L(sw,-1.45+Math.sin(t*9)*.18,r)-al*.7,0,L(-.12,.1,r)+al*.75);
  B.foreL.rotation.set(L(-.22,-.42,r)-al*.7,0,0);
  var wp=this.m.P.weapon,carry=wp==='sabit';
  var rx=L(carry?-.18-sw*.3:-sw-.1,(carry?-1.35:-2.2)+Math.sin(ph)*.22,r)-al*(carry?.5:.9)+at*(carry?1.1:2.1);
  B.armR.rotation.set(rx,at*.4,L(.1,-.12,r)-al*.45);B.foreR.rotation.set(L(-.3,-.55,r)-al*.4+at*.3,0,0);B.handR.rotation.x=L(carry?.45:.1,carry?2.15:(wp?1.7:-.35),r)+al*(wp?1.1:0)+at*.8;
  B.handL.rotation.x=r*-.35;
  /* sayap, ekor, kalung */
  var wf=Math.sin(t*L(2.2,11,r))*L(.1,.42,r);
  B.wingL.rotation.set(0,L(.12,-.1,r)-wf*.4,wf*.7+r*.12+al*.4);B.wingR.rotation.set(0,-L(.12,-.1,r)+wf*.4,-wf*.7-r*.12-al*.4);B.wtipL.rotation.z=wf*.6-.05;B.wtipR.rotation.z=-wf*.6+.05;
  B.neck.rotation.x=-bj*1.6+Math.sin(ph*2)*.05*w;B.neck.rotation.z=sn*.05*w;
  var tw=Math.sin(t*1.8)*.18+sn*.16*w;B.tail0.rotation.y=tw;B.tail1.rotation.y=tw*1.2+Math.sin(t*1.8-.9)*.12;B.tail2.rotation.y=Math.sin(t*1.8-1.7)*.3;B.tail0.rotation.x=r*.2;
  B.root.position.y=al*Math.abs(Math.sin(t*13))*.28;B.root.rotation.z=-this.turn*.4;
};
Guard.prototype.rider=function(dt,s,t){
  var B=this.B,r=this.run,w=this.walk,al=this.al,at=this.at,L=V.lerp;
  this.ph+=dt*(s/L(3.6,7.4,r))*PI*2;var ph=this.ph,br=Math.sin(t*1.7),half=Math.floor(ph/PI);if(half!==this._h){this._h=half;if(w>.5)this.step=true;}
  /* langkah jalan (diagonal) dilebur ke derap (depan & belakang bergantian) */
  function leg(up,lo,pw,pg,front){var a=Math.sin(ph+pw)*.4,g=Math.sin(ph+pg)*.85,k=L(a,g,r)*w;B[up].rotation.x=-k-(front?al*.9:0);var c=L(Math.max(0,Math.cos(ph+pw))*.55,Math.max(0,Math.cos(ph+pg))*1.25,r)*w;B[lo].rotation.x=(front?c:c*.9)+(front?al*1.2:0);}
  leg('fL','f2L',0,0,true);leg('fR','f2R',PI,.55,true);leg('rL','r2L',PI,PI*.95,false);leg('rR','r2R',0,PI*.95+.55,false);
  var g=Math.sin(ph+.6);
  B.body.position.y=B.body.userData.rest.y+L(Math.abs(Math.cos(ph))*.05,Math.max(0,Math.sin(ph+1.2))*.34,r)*w+br*.015+al*.25;
  B.body.rotation.x=L(0,g*.13,r)*w-al*.42-at*.25;B.body.rotation.z=Math.cos(ph)*.03*w*(1-r)-this.turn*.7;B.body.rotation.y=Math.sin(ph)*.03*w;
  B.neck.rotation.x=L(Math.sin(ph*2)*.05*w,.22-g*.16*w,r)+al*.1+br*.02;B.neck.rotation.y=Math.sin(t*.6)*.25*(1-r)*(1-al);
  B.bhead.rotation.x=L(.05,-.2+g*.1,r)+at*.3;B.jaw.rotation.x=.06+r*(.2+Math.abs(Math.sin(t*6))*.16)+al*.55+at*.5;
  for(var i=0;i<4;i++)B['tail'+i].rotation.set(L(.04*Math.sin(t*1.4-i),.1*Math.sin(ph-i*.7),r)+(i===0?r*.25:0),Math.sin(t*2-i*.8)*(.12+.05*i),0);
  B.seat.rotation.x=L(.02,.24-g*.12*w,r)+al*.3;B.seat.position.y=B.seat.userData.rest.y+Math.max(0,-g)*.1*r*w;
  B.rchest.rotation.x=r*.12-al*.2;B.rchest.rotation.y=Math.sin(t*.8)*.1*(1-r)+at*.5;B.rhead.rotation.x=-r*.28-al*.25;B.rhead.rotation.y=Math.sin(t*.7+1)*.35*(1-r)*(1-al);B.rhead.rotation.z=al*Math.sin(t*36)*.06;
  B.armL.rotation.x=-g*.12*r-al*.4;B.foreL.rotation.x=0;
  B.armR.rotation.set(L(.1+Math.sin(ph)*.05*w,-1.55+Math.sin(t*8)*.2,r)-al*.8+at*2,0,L(0,-.5,r));B.foreR.rotation.x=L(0,-.35,r);B.handR.rotation.x=L(0,-.3,r)+at*.6;
  var wf=Math.sin(t*L(2,10.5,r))*L(.07,.38,r);
  B.wingL.rotation.set(0,L(.25,.02,r)-wf*.4,wf*.8-L(.1,.32,r)+al*.2);B.wingR.rotation.set(0,-L(.25,.02,r)+wf*.4,-wf*.8+L(.1,.32,r)-al*.2);B.wtipL.rotation.z=wf*.6;B.wtipR.rotation.z=-wf*.6;
  B.root.position.y=0;
};
V.makeGuardian=function(id){var m=(RECIPES[id]||RECIPES[1])();m.anim=new Guard(m);m.tris=m.group.userData.tris;return m;};
})();
