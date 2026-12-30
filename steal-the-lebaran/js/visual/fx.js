/* ============================================================================
   STEAL THE LEBARAN — EFEK & PRATINJAU 3D
   Partikel (satu draw call), butir cahaya di udara, tanda barang curian, ikon 3D
   untuk HUD, dan panggung pratinjau hidup di dalam jendela UI. Ikon dan pratinjau
   digambar oleh renderer utama lalu disalin ke kanvas 2D, jadi tetap satu konteks GPU.
   ============================================================================ */
(function(){
"use strict";
var T=THREE,V=window.V3,G=V.geo,PI=Math.PI,clamp=V.clamp;
var FX=V.fx={},R=null,env=null;
FX.init=function(renderer,scene,envTex){
  R=renderer;env=envTex;scene.add(pool.points);scene.add(motes.points);
};

/* ============ Partikel ============ */
var N=420,pool=(function(){
  var g=new T.BufferGeometry(),pos=new Float32Array(N*3),col=new Float32Array(N*4),dat=new Float32Array(N*4);
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('pc',new T.BufferAttribute(col,4).setUsage(T.DynamicDrawUsage));g.setAttribute('pd',new T.BufferAttribute(dat,4).setUsage(T.DynamicDrawUsage));
  var m=new T.ShaderMaterial({uniforms:{uScale:{value:600}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:'attribute vec4 pc,pd;varying vec4 vC;varying vec2 vR;uniform float uScale;void main(){vC=pc;vR=vec2(pd.y,pd.z);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(uScale*pd.x/max(.2,-m.z),180.);}',
    /* bentuk: 0 asap lembut, 1 kilau bintang (aditif), 2 konfeti */
    fragmentShader:'varying vec4 vC;varying vec2 vR;void main(){vec2 p=(gl_PointCoord-.5)*2.;float a=0.;vec3 c=vC.rgb;float add=0.;'+
      'if(vR.x<.5){float d=length(p);a=smoothstep(1.,.25,d);c*=.92+.12*(1.-p.y);}'+
      'else if(vR.x<1.5){float d=length(p);vec2 q=abs(p);float s=max(0.,1.-(q.x*q.y*34.+d*1.05));a=s*s+pow(max(0.,1.-d*2.2),2.);add=1.;}'+
      'else{float s=sin(vR.y),k=cos(vR.y);p=mat2(k,-s,s,k)*p;float w=abs(cos(vR.y*1.7))*.62+.12;a=step(abs(p.x),.72)*step(abs(p.y),w);c*=.75+.35*w;}'+
      'a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(c*a,a*(1.-add*.86));\n#include <colorspace_fragment>\n}'});
  var pt=new T.Points(g,m);pt.frustumCulled=false;pt.renderOrder=8;
  var P=[];for(var i=0;i<N;i++)P.push({l:0});
  return {points:pt,g:g,pos:pos,col:col,dat:dat,P:P,next:0,m:m};
})();
var tc=new T.Color();
function spawn(o){
  var q=pool.P[pool.next];pool.next=(pool.next+1)%N;tc.set(o.c==null?0xffffff:o.c);
  q.x=o.x;q.y=o.y;q.z=o.z;q.vx=o.vx||0;q.vy=o.vy||0;q.vz=o.vz||0;q.l=q.L=o.l||1;q.s0=o.s||.3;q.s1=o.s1==null?q.s0:o.s1;q.k=o.k||0;q.g=o.g||0;q.d=o.d==null?1.5:o.d;q.r=tc.r;q.gr=tc.g;q.b=tc.b;q.a=o.a==null?1:o.a;q.ro=Math.random()*6;q.rv=(Math.random()-.5)*(o.rv||0);q.fl=o.floor==null?-1:o.floor;
}
FX.spawn=spawn;
var CONF=[0xe5433f,0xffc02e,0x35b556,0x35a4f0,0x8a4de8,0xff8a2a,0xffffff];
function rnd(a){return (Math.random()-.5)*2*a;}
FX.dust=function(x,z,c,n,f){for(var i=0;i<(n||2);i++)spawn({x:x+rnd(.2),y:.14,z:z+rnd(.2),vx:rnd(.9)*(f||1),vy:.5+Math.random()*.7,vz:rnd(.9)*(f||1),l:.42+Math.random()*.2,s:.34,s1:.85,c:c||0xf3e3bd,a:.5,k:0,d:2.6});};
FX.sparkle=function(x,y,z,c,n,sp){for(var i=0;i<(n||10);i++){var a=Math.random()*7,e=Math.random()*PI-PI/2,v=(sp||3)*(.5+Math.random()*.7);spawn({x:x,y:y,z:z,vx:Math.cos(a)*Math.cos(e)*v,vy:Math.sin(e)*v+1.2,vz:Math.sin(a)*Math.cos(e)*v,l:.5+Math.random()*.5,s:.55,s1:.05,c:c||0xffe08a,k:1,d:2.4,g:-2.5});}};
FX.confetti=function(x,y,z,n,sp){for(var i=0;i<(n||60);i++){var a=Math.random()*7,v=(sp||5)*(.35+Math.random()*.8);spawn({x:x+rnd(.4),y:y,z:z+rnd(.4),vx:Math.cos(a)*v,vy:4.5+Math.random()*6,vz:Math.sin(a)*v,l:1.7+Math.random()*1.1,s:.26,s1:.2,c:CONF[(Math.random()*CONF.length)|0],k:2,d:1.5,g:-9,rv:18,floor:.06});}};
FX.ring=function(x,z,c,n,r){for(var i=0;i<(n||18);i++){var a=i/(n||18)*PI*2;spawn({x:x+Math.cos(a)*.4,y:.2,z:z+Math.sin(a)*.4,vx:Math.cos(a)*(r||6),vy:.4,vz:Math.sin(a)*(r||6),l:.5,s:.5,s1:.9,c:c||0xffffff,k:0,a:.55,d:3.4});}};
FX.stars=function(x,y,z,t){for(var i=0;i<3;i++){var a=t*7+i*2.09;spawn({x:x+Math.cos(a)*.95,y:y,z:z+Math.sin(a)*.95,l:.16,s:.62,s1:.3,c:0xffe14a,k:1,d:0});}};
FX.rocks=function(x,z,n){for(var i=0;i<(n||6);i++)spawn({x:x+rnd(44),y:rnd(2)+3,z:z+rnd(1.5)+1.5,vx:rnd(2),vy:1+Math.random()*4,vz:2+Math.random()*3,l:.9+Math.random()*.6,s:.9,s1:2.4,c:i%2?0xb9a48c:0xd9c9b0,a:.55,k:0,d:1.2,g:-3});};
/* Butir cahaya di udara: posisinya dihitung di GPU, mengitari pemain tanpa habis. */
var motes=(function(){
  var n=110,g=new T.BufferGeometry(),p=[],i;for(i=0;i<n*3;i++)p.push(Math.random());g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  var m=new T.ShaderMaterial({uniforms:{uTime:V.uTime,uC:{value:new T.Vector3()},uCol:{value:new T.Color(0xfff3c0)},uK:{value:.5},uScale:pool.m.uniforms.uScale},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'uniform vec3 uC;uniform float uTime,uScale;varying float vA;void main(){vec3 b=vec3(44.,11.,44.);vec3 q=position*b+vec3(sin(uTime*.35+position.y*40.)*1.6,uTime*(.22+position.x*.3),cos(uTime*.3+position.x*40.)*1.6);vec3 o=uC-b*.5;q=mod(q-o,b)+o;q.y=mod(position.y*b.y+uTime*(.18+position.x*.3),b.y)+.3;vA=(.45+.55*sin(uTime*(1.4+position.z*2.)+position.x*50.))*smoothstep(0.,1.5,q.y)*smoothstep(11.,7.,q.y);vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(uScale*(.13+position.z*.14)/max(.6,-m.z),26.);vA*=smoothstep(1.5,5.,-m.z);}',
    fragmentShader:'uniform vec3 uCol;uniform float uK;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(uCol*(a*a*1.2)*max(vA,0.)*uK,1.);}'});
  var pt=new T.Points(g,m);pt.frustumCulled=false;pt.renderOrder=7;return {points:pt,m:m};
})();
var MOTE={0:[0xfff0b0,.35],1:[0xf4ffb0,.4],2:[0x9fe8ff,.85],3:[0xffd27a,.8],4:[0xeab0ff,1.1]},mc=new T.Color();
FX.update=function(dt,p,zone,vh,fov){
  pool.m.uniforms.uScale.value=vh/(2*Math.tan(fov*PI/360));
  var M=MOTE[zone]||MOTE[0],k=1-Math.exp(-2*dt);motes.m.uniforms.uCol.value.lerp(mc.set(M[0]),k);motes.m.uniforms.uK.value+=(M[1]-motes.m.uniforms.uK.value)*k;motes.m.uniforms.uC.value.set(p.x,5,p.z);
  var n=0,P=pool.P,po=pool.pos,co=pool.col,da=pool.dat;
  for(var i=0;i<N;i++){var q=P[i];if(q.l<=0)continue;q.l-=dt;if(q.l<=0)continue;var f=Math.exp(-q.d*dt);q.vx*=f;q.vz*=f;q.vy=q.vy*f+q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.ro+=q.rv*dt;
    if(q.fl>=0&&q.y<q.fl){q.y=q.fl;q.vy=0;q.vx*=.8;q.vz*=.8;q.rv*=.8;}
    var t=1-q.l/q.L,a=q.a*Math.min(1,q.l/q.L*(q.k===2?5:2.2));po[n*3]=q.x;po[n*3+1]=q.y;po[n*3+2]=q.z;co[n*4]=q.r;co[n*4+1]=q.gr;co[n*4+2]=q.b;co[n*4+3]=a;da[n*4]=q.s0+(q.s1-q.s0)*t;da[n*4+1]=q.k;da[n*4+2]=q.ro;n++;}
  pool.points.visible=n>0;pool.g.setDrawRange(0,n);if(n){pool.g.attributes.position.needsUpdate=pool.g.attributes.pc.needsUpdate=pool.g.attributes.pd.needsUpdate=true;}
};

/* ============ Tanda barang curian: tiang cahaya + cincin sesuai rarity ruangan ============ */
var RC=V.RARC={1:[0xfff3a0,0x8fe86a],2:[0xaef2ff,0x35b4ff],3:[0xffe98a,0xff9a1e],4:[0xffc8ff,0xb45aff]},bm={},bg=null;
V.beacon=function(id){
  if(!bg){var c1=new T.CylinderGeometry(.78,.62,3.4,24,1,true);c1.translate(0,1.9,0);var c2=new T.CylinderGeometry(.42,.36,4.6,16,1,true);c2.translate(0,2.4,0);var r=new T.RingGeometry(.78,1.65,36,1);r.rotateX(-PI/2);r.translate(0,.05,0);
    var u=r.attributes.uv,p=r.attributes.position;for(var i=0;i<u.count;i++)u.setXY(i,0,(Math.hypot(p.getX(i),p.getZ(i))-.78)/.87);bg=T.BufferGeometryUtils.mergeGeometries([c1,c2,r]);}
  if(!bm[id]){bm[id]=new T.ShaderMaterial({uniforms:{uTime:V.uTime,a:{value:new T.Color(RC[id][0])},b:{value:new T.Color(RC[id][1])}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform vec3 a,b;uniform float uTime;varying vec2 vU;varying float vD;void main(){float y=1.-vU.y;float k=pow(max(0.,y),1.7)*(.34+.08*sin(vU.x*37.7+uTime*1.8)+.05*sin(uTime*3.));gl_FragColor=vec4(mix(b,a,y)*k*smoothstep(70.,34.,vD),1.);}'});}
  var m=new T.Mesh(bg,bm[id]);m.renderOrder=5;return m;
};
/* Panah lantai penunjuk arah pulang saat membawa barang */
V.guideArrow=function(){
  var g=new T.BufferGeometry(),p=[],a=[];for(var i=0;i<3;i++){var z=i*1.05,w=.62,h=.5,t=.3,q=[[-w,z],[0,z+h],[0,z+h+t],[-w,z+t],[w,z],[w,z+t]];[[0,1,2],[0,2,3],[1,4,5],[1,5,2]].forEach(function(f){f.forEach(function(k){p.push(q[k][0],0,q[k][1]);a.push(i);});});}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('ai',new T.Float32BufferAttribute(a,1));
  var m=new T.ShaderMaterial({uniforms:{uTime:V.uTime,uA:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float ai;varying float vI;void main(){vI=ai;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uTime,uA;varying float vI;void main(){float w=.35+.65*pow(.5+.5*sin(uTime*7.-vI*1.5),2.);gl_FragColor=vec4(mix(vec3(.1,.95,.7),vec3(1.),w*.45),uA*w);\n#include <colorspace_fragment>\n}'});
  var ms=new T.Mesh(g,m);ms.renderOrder=3;ms.position.y=.07;return ms;
};
/* Tanda seru 3D di atas kepala penjaga */
var bang=null;V.bang=function(){if(!bang){var b=new V.Builder();b.lathe([[0,-.18],[.13,-.16],[.2,.1],[.3,.72],[.3,.86],[.2,.96],[0,.98]],0,.3,0,0xff3b30,{seg:14,c2:0xc4161c,e:.45,r:.35});b.ball(.2,0,-.18,0,0xff3b30,{e:.45,r:.35});bang=b.geo();}var m=new T.Mesh(bang,V.clay({rim:.8}));m.visible=false;return m;};
/* Cincin lantai di bawah penjaga: warna ruangan saat patroli, merah saat mengejar */
V.guardRing=function(hex){var m=new T.ShaderMaterial({uniforms:{uTime:V.uTime,uC:{value:new T.Color(hex)},uK:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 uC;uniform float uK,uTime;varying vec2 vU;void main(){float r=length(vU),a=atan(vU.y,vU.x);float ring=smoothstep(.1,.0,abs(r-.78))*(.45+.55*step(.0,sin(a*8.+uTime*(1.+uK*5.))));float g=smoothstep(1.,.2,r)*.28;vec3 c=mix(uC,vec3(1.,.12,.08),uK);gl_FragColor=vec4(c*(ring*.8+g)*(.75+uK*.7+uK*.3*sin(uTime*12.)),1.);}'});
  var g=new T.PlaneGeometry(1,1);g.rotateX(-PI/2);var ms=new T.Mesh(g,m);ms.position.y=.06;ms.renderOrder=2;return ms;};
/* Papan nama penjaga */
V.nameTag=function(text,css,w){
  var F='"Titan One", Poppins, sans-serif';
  function draw(x,W,H){V.plank(x,W,H,css);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';var p=56;do{x.font=p+'px '+F;p-=3;}while(x.measureText(text).width>W-100&&p>20);x.lineWidth=16;x.strokeStyle='#2a1208';x.strokeText(text,W/2,H/2+7);x.strokeText(text,W/2,H/2+2);x.fillStyle='#fff8e2';x.fillText(text,W/2,H/2+2);}
  var c=V.canvas(768,144,draw),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  /* gambar ulang begitu font judul selesai dimuat */
  if(document.fonts&&document.fonts.load)document.fonts.load('40px "Titan One"').then(function(){c.getContext('2d').clearRect(0,0,768,144);draw(c.getContext('2d'),768,144);t.needsUpdate=true;},function(){});
  var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(w,w*144/768,1);(V.tags=V.tags||[]).push(s);return s;
};

/* ============ Model ikon ============ */
var GD={m:.8,r:.26},IC={
  coin:function(b){b.tilt(0,0,0,PI/2,0,0,1,function(){b.lathe([[0,-.13],[.86,-.13],[.98,-.08],[1,0],[.98,.08],[.86,.13],[0,.13]],0,0,0,0xffc02e,{seg:36,c2:0xe8940f,m:.6,r:.28});b.torus(.76,.06,0,.13,0,0xffe58a,{rx:PI/2,a:7,seg:32,m:.6,r:.25});b.torus(.76,.06,0,-.13,0,0xffe58a,{rx:PI/2,a:7,seg:32,m:.6,r:.25});});b.add(G.crescent(.44,.12),{x:-.05,z:.17,rz:.6,c:0xfff0b0,m:.5,r:.25,e:.12});b.add(G.star(5,.19,.09,.06,.02),{x:.22,y:.05,z:.18,c:0xfff0b0,m:.5,r:.25,e:.12});},
  bolt:function(b){b.add(G.extrude([[.18,1.15],[-.62,-.12],[-.08,-.12],[-.3,-1.15],[.66,.24],[.1,.24],[.48,1.15]],.26,.1),{c:0xffd21f,c2:0xff9416,r:.3,m:.15,e:.12});},
  shoe:function(b){b.sculpt([{p:[.3,-.28,0],r:[.72,.34,.42],c:0xe5433f,s:[.4,0,0]},{p:[-.38,.05,0],r:[.42,.56,.4],k:.3,c:0xe5433f,s:[.4,0,0]},{p:[-.42,.62,0],r:[.24,.3,.24],sub:1,k:.08,c:0x5a1a1a},{p:[.72,-.36,0],r:[.34,.24,.38],k:.12,c:0xffffff,s:[.4,0,0]}],{cell:.075});b.sculpt([{t:'c',a:[-.5,-.64,0],e:[.8,-.64,0],ra:.2,c:0xffffff,s:[.45,0,0]},{p:[.1,-.62,.18],r:[.9,.12,.24],k:.1,c:0xffffff,s:[.45,0,0]},{p:[.1,-.62,-.18],r:[.9,.12,.24],k:.1,c:0xffffff,s:[.45,0,0]}],{cell:.08});
    for(var i=0;i<3;i++)b.box(.1,.07,.5,.02+i*.2,.2-i*.13,0,0xffffff,{rz:-.55,bev:.03});for(i=0;i<3;i++)b.box(.62-i*.12,.09,.09,-1.12+i*.08,.18-i*.34,0,[0xffd21f,0xffb01e,0xff8a2a][i],{bev:.04,e:.5});b.add(G.extrude([[.1,.38],[-.22,-.04],[-.03,-.04],[-.1,-.38],[.24,.08],[.04,.08],[.18,.38]],.06,.02),{x:-.3,y:-.06,z:.42,c:0xffd21f,e:.3,r:.3});},
  chest:function(b){var w=0xa9572a,g={m:.75,r:.28,bev:.04};b.box(1.9,.85,1.25,0,-.45,0,w,{bev:.07,c2:0x74381a});[-.78,0,.78].forEach(function(x){b.box(.18,.9,1.32,x,-.44,0,0xffc93c,g);});b.box(1.98,.16,1.32,0,-.05,0,0xffc93c,g);
    b.tilt(0,.02,-.6,-.75,0,0,1,function(){b.add(G.lathe([[0,-.95],[.6,-.95],[.63,-.9],[.63,.9],[.6,.95],[0,.95]],20,0,PI),{rz:PI/2,z:.6,c:0xbb6433,r:.65});[-.78,0,.78].forEach(function(x){b.add(G.torus(.63,.065,7,16,PI),{x:x,z:.6,ry:PI/2,c:0xffc93c,m:.75,r:.28});});});
    b.box(.4,.42,.14,0,-.2,.66,0xffe08a,g);b.ball(.08,0,-.22,.75,0x5a3010);b.ball(1,0,.05,.05,0xffd24a,{sx:.8,sy:.34,sz:.48,m:.6,r:.3,e:.2});var R0=V.rng(5);for(var i=0;i<18;i++){var a=R0()*7,q=Math.sqrt(R0());b.add(G.cyl(.15,.15,.05,12,.012),{x:Math.cos(a)*q*.72,y:.08+Math.sqrt(1-q*q)*.32,z:Math.sin(a)*q*.42+.05,rx:R0()-.5,rz:R0()-.5,c:i%3?0xffd24a:0xffe99a,m:.6,r:.28,e:.15});}
    b.add(G.crescent(.26,.09),{x:-.34,y:.52,z:.12,rz:.4,c:0xffe08a,m:.5,r:.26,e:.2});b.add(new T.OctahedronGeometry(.17),{x:.36,y:.44,z:.18,ry:.4,c:0x5fd8ff,r:.08,e:.3});},
  gate:function(b){[-.82,.82].forEach(function(x){b.box(.5,1.7,.5,x,-.3,0,0xfff0d2,{bev:.08,c2:0xe3c691});b.box(.6,.18,.6,x,-1.1,0,0x8a4de8,{bev:.05});b.box(.58,.14,.58,x,.55,0,0xffc93c,{bev:.04,m:.5,r:.35});b.lathe([[.22,0],[.3,.1],[.32,.2],[.24,.36],[.08,.5],[0,.54]],x,.62,0,0x8a4de8,{seg:18,r:.35});b.ball(.06,x,1.2,0,0xffd45a,{m:.6,r:.3});});
    var p=[],i;for(i=0;i<=16;i++){var t=i/8-1,a=Math.abs(t);p.push([t*.6,.2+.72*Math.pow(1-Math.pow(a,2.1),.62)]);}p.push([.6,1.15],[-.6,1.15]);b.add(G.extrude(p,.4,.02),{c:0xfff0d2,c2:0xf0d6a4});b.box(1.4,.16,.5,0,1.2,0,0xffc93c,{bev:.05,m:.5,r:.35});b.add(G.crescent(.22,.08),{y:1.52,rz:.7,c:0xffd45a,m:.5,r:.28,e:.15});
    var q=[[-.58,-1.14],[.58,-1.14]];for(i=16;i>=0;i--){t=i/8-1;a=Math.abs(t);q.push([t*.58,.2+.7*Math.pow(1-Math.pow(a,2.1),.62)]);}b.add(G.extrude(q,.1,0),{z:-.05,c:0xc79bff,c2:0x5a24c4,e:.7});[.44,.28,.13].forEach(function(r,k){b.torus(r,.045,0,-.2,.04+k*.02,[0xe9d0ff,0xffffff,0xffe08a][k],{a:6,seg:24,e:.8});});},
  crown:function(b){var g={m:.65,r:.26};b.lathe([[.78,-.62],[.86,-.6],[.9,-.36],[.84,-.3],[.76,-.32]],0,0,0,0xffb51e,{seg:30,m:.65,r:.26});b.lathe([[.0,-.5],[.7,-.5],[.62,.1],[.4,.32],[0,.36]],0,0,0,0xc8323a,{seg:24,r:.85});for(var i=0;i<6;i++){var a=i/6*PI*2;b.tilt(Math.sin(a)*.82,0,Math.cos(a)*.82,.12,a,0,1,function(){b.add(G.extrude([[-.36,-.36],[.36,-.36],[.27,.12],[0,.62],[-.27,.12]],.07,.035),{c:0xffd24a,c2:0xffa81e,m:.65,r:.26});b.ball(.12,0,.72,0,0xffe99a,g);b.add(new T.OctahedronGeometry(.13),{y:-.08,z:.08,c:i%2?0x35c4ff:0x3fd06a,r:.08,e:.25});});}},
  lock:function(b){b.box(1.5,1.25,.6,0,-.35,0,0xffc02e,{bev:.2,c2:0xe08c10,m:.4,r:.32});b.tube([[-.48,.2,0],[-.48,.7,0],[-.3,1.08,0],[0,1.2,0],[.3,1.08,0],[.48,.7,0],[.48,.2,0]],.14,0xdfe6f0,{seg:24,rs:9,m:.7,r:.25});b.cyl(.21,.21,.1,0,-.24,.31,0x5a3410,{rx:PI/2,seg:18});b.box(.14,.44,.1,0,-.5,.31,0x5a3410,{bev:.03});},
  clover:function(b){for(var i=0;i<4;i++){var a=i*PI/2+PI/4;b.tilt(0,.12,0,0,0,a,1,function(){b.sculpt([{p:[-.2,.52,0],r:[.32,.34,.13],c:0x3fc45a,s:[.45,0,0]},{p:[.2,.52,0],r:[.32,.34,.13],c:0x3fc45a,s:[.45,0,0]},{p:[0,.26,0],r:[.24,.34,.12],c:0x2a9c46,s:[.45,0,0]}],{cell:.09});});}b.tube([[0,.05,0],[.1,-.5,.02],[.36,-1.02,0]],.09,0x2a9c46,{seg:10,rs:7});b.ball(.13,0,.12,.12,0xffd24a,{m:.5,r:.3});},
  trophy:function(b){var g={m:.65,r:.26,seg:26};b.lathe([[0,-.25],[.18,-.25],[.5,.1],[.66,.55],[.7,.95],[.62,.95],[.56,.6],[.38,.2],[0,.05]],0,0,0,0xffc02e,g);b.lathe([[0,-1.05],[.55,-1.05],[.55,-.82],[.36,-.72],[.12,-.58],[.1,-.24],[0,-.24]],0,0,0,0xffb01e,g);b.box(1.2,.2,1.2,0,-1.12,0,0x7a3a1c,{bev:.05});[1,-1].forEach(function(s){b.tube([[s*.64,.82,0],[s*1.02,.76,0],[s*1.0,.36,0],[s*.52,.18,0]],.08,0xffd24a,{seg:14,rs:7,m:.65,r:.26});});b.add(G.star(5,.3,.14,.08,.03),{y:.5,z:.6,rx:-.18,c:0xfff0b0,m:.4,r:.25,e:.2});},
  home:function(b){b.box(1.5,.8,1.2,0,-.6,0,0xfff4e0,{bev:.08,c2:0xe9d2a6});b.box(1.62,.14,1.32,0,-.18,0,0xffc93c,{bev:.05,m:.4,r:.4});b.lathe([[.5,0],[.58,.08],[.66,.3],[.58,.56],[.32,.84],[.08,1.0],[0,1.04]],0,-.1,0,0x23b0a0,{seg:26,c2:0x12766f,r:.35});b.add(G.crescent(.17,.06),{y:1.16,rz:.7,c:0xffd45a,m:.5,r:.28,e:.2});b.add(V.archGeo(.42,.6,.1),{y:-.62,z:.6,c:0x12766f});[-1,1].forEach(function(s){b.cyl(.15,.17,1.4,s*.92,-.3,.2,0xfff4e0,{seg:12});b.lathe([[0,0],[.2,0],[.22,.1],[.12,.3],[0,.42]],s*.92,.4,.2,0x23b0a0,{seg:14});});},
  bin:function(b){b.lathe([[0,-.9],[.52,-.9],[.68,.35],[0,.35]],0,0,0,0x9aa6bf,{seg:18,c2:0x6d7a96});b.lathe([[0,.38],[.78,.38],[.8,.5],[.7,.6],[0,.66]],0,0,0,0xe5433f,{seg:18});b.torus(.2,.06,0,.72,0,0xe5433f,{a:6,seg:16});for(var i=0;i<7;i++){var a=i/7*PI*2;b.box(.07,.9,.04,Math.sin(a)*.62,-.28,Math.cos(a)*.62,0xc4cde0,{ry:a,rx:.12,bev:.015});}}
};
var icg={};function iconGeo(k){if(!icg[k]){var b=new V.Builder();IC[k](b);icg[k]=b.geo();}return icg[k];}

/* ============ Studio kecil untuk ikon & pratinjau ============
   Studio punya kanvas WebGL sendiri (SR). Dulu pratinjau digambar di kanvas dunia lalu disalin
   ke kanvas 2D tiap frame, dan salinan itu yang membuat jendela terasa berat di Safari. */
var SR=null,srW=0,srH=0;
function studioR(){
  if(SR)return SR;SR=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});SR.debug.checkShaderErrors=false;SR.setPixelRatio(1);SR.setClearColor(0,0);
  SR.outputColorSpace=T.SRGBColorSpace;SR.toneMapping=R.toneMapping;SR.toneMappingExposure=R.toneMappingExposure;SR.domElement.className='stage3d hidup';
  var pm=new T.PMREMGenerator(SR);env=pm.fromScene(new T.RoomEnvironment(),.04).texture;pm.dispose();return SR;
}
function studioSize(w,h){studioR();if(w!==srW||h!==srH){srW=w;srH=h;SR.setSize(w,h,false);}return SR;}
function Studio(){
  studioR();var s=new T.Scene();s.environment=env;s.environmentIntensity=.62;s.add(new T.HemisphereLight(0xf4f8ff,0xd9b98c,.95));var d=new T.DirectionalLight(0xfff3dc,2.15);d.position.set(3,6,6);s.add(d);var d2=new T.DirectionalLight(0xbfd8ff,1.1);d2.position.set(-5,3,-4);s.add(d2);
  var c=new T.PerspectiveCamera(28,1,.1,60);this.s=s;this.c=c;
}
var studio=null;
var shots={};
function snap(key,obj,cx,cy,cz,tx,ty,tz,sz,fov){
  if(shots[key])return shots[key];if(!studio)studio=new Studio();
  studio.s.add(obj);studio.c.fov=fov||28;studio.c.aspect=1;studio.c.position.set(cx,cy,cz);studio.c.lookAt(tx,ty,tz);studio.c.updateProjectionMatrix();
  var cv=document.createElement('canvas');cv.width=cv.height=sz||(V.lite?224:176);var w=Math.max(320,cv.width),x=cv.getContext('2d');x.imageSmoothingQuality='high';studioSize(w,w).render(studio.s,studio.c);x.drawImage(SR.domElement,0,0,w,w,0,0,cv.width,cv.height);studio.s.remove(obj);
  return (shots[key]=cv.toDataURL('image/png'));
}
var im=null,ICD={crown:4.8,coin:4.8,shoe:5.0,bolt:5.4,chest:5.3,lock:5.6,trophy:5.2,clover:5.1,bin:4.9,home:5.6};
FX.icon=function(k){
  if(shots['i:'+k])return shots['i:'+k];
  if(V.BASE_IDS&&V.BASE_IDS.indexOf(k)>=0){var it=V.itemMesh(k,'basic');it.rotation.set(.12,-.45,0);return snap('i:'+k,it,0,.25,4.1,0,.06,0);}
  im=im||V.clay({rim:.7,env:1.15});var m=new T.Mesh(iconGeo(k),im);m.rotation.set(k==='chest'?.28:.1,k==='coin'?-.42:(k==='bolt'?-.35:-.5),k==='bolt'?-.12:0);
  return snap('i:'+k,m,0,.15,ICD[k]||6.1,0,k==='gate'?.12:0,0);
};
FX.portrait=function(i){var k='h:'+i;if(shots[k])return shots[k];var h=V.makeHuman(V.OUTFITS[i]);h.rotation.y=.32;h.userData.rig.wave=false;for(var n=0;n<4;n++)h.userData.rig.update(.05,{speed:0,turn:0,carry:false});var u=snap(k,h,0,2.75,6.3,0,2.45,0,192,27);drop(h);return u;};
FX.fullBody=function(i){var k='b:'+i;if(shots[k])return shots[k];var h=V.makeHuman(V.OUTFITS[i]);h.rotation.y=.35;h.userData.rig.wave=true;for(var n=0;n<9;n++)h.userData.rig.update(.05,{speed:0,turn:0,carry:false});var u=snap(k,h,0,2.5,9.6,0,1.8,0,256,27);drop(h);return u;};
/* m = penjaga yang baru dibuat untuk dunia: dipotret dulu, jadi tidak perlu dipahat dua kali */
FX.guard=function(id,m){var k='g:'+id,own=!m;if(shots[k])return shots[k];m=m||V.makeGuardian(id);var H=m.height;m.group.rotation.y=.28;for(var n=0;n<8;n++)m.anim.update(.05,{speed:0,state:'patrol'});
  var f=[0,[.84,1.35,.70],[.84,1.35,.70],[.86,1.45,.70],[.86,1.5,.72]][id],u=snap(k,m.group,0,H*f[0],H*f[1],0,H*f[2],0,256,30);m.group.rotation.y=0;if(own)drop(m.group);return u;};
function drop(o){o.traverse(function(q){if(q.isSkinnedMesh){q.material.dispose();q.skeleton.dispose();}});}
FX.fillIcons=function(root){(root||document).querySelectorAll('[data-ic]').forEach(function(e){var k=e.getAttribute('data-ic');if(e.tagName==='IMG'&&!e.getAttribute('src'))e.src=FX.icon(k);});};
FX.img=function(k,cls){return '<img class="ic3 '+(cls||'')+'" src="'+FX.icon(k)+'" alt="">';};

FX.dropMesh=function(o){drop(o);};FX.iconMesh=function(k){return new T.Mesh(iconGeo(k),V.clay({rim:.7}));};

/* ============ Panggung pratinjau hidup (hadiah, detail katalog, toko, karakter) ============ */
var stages=[];
FX.stage=function(host,opt){
  /* host: elemen DOM; pratinjau bisa diputar dengan menyeret */
  opt=opt||{};var cv=host.querySelector('canvas.stage3d');if(!cv){cv=document.createElement('canvas');cv.className='stage3d';cv.width=cv.height=1;host.appendChild(cv);}
  var st=host._stage;if(!st){st=host._stage={host:host,box:host.closest('.modal,.panel'),cv:cv,seq:0,H:0,st:new Studio(),rot:0,vr:0,t:0,obj:null,root:new T.Group(),scale:1,sv:0,ts:1};st.st.s.add(st.root);stages.push(st);
    var id=null,lx=0;cv.addEventListener('pointerdown',function(e){id=e.pointerId;lx=e.clientX;cv.setPointerCapture(id);e.stopPropagation();});cv.addEventListener('pointermove',function(e){if(e.pointerId!==id)return;st.vr=(e.clientX-lx)*.9;st.rot+=(e.clientX-lx)*.012;lx=e.clientX;});function up(e){if(e.pointerId===id)id=null;}cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);st.drag=function(){return id!==null;};}
  st.cv=cv;return st;
};
FX.setItem=function(st,id,mut,o){o=o||{};clear(st);var m=V.itemMesh(id,mut);if(o.dark){m.material=darkMat();}m.castShadow=false;st.obj=m;st.kind='item';st.root.add(m);st.glow=o.glow||0;st.rot=-.5;st.spin=o.spin==null?.7:o.spin;st.st.c.position.set(0,.55,5.0);st.st.c.lookAt(0,.06,0);st.pop();return m;};
FX.setIcon=function(st,k){clear(st);var m=new T.Mesh(iconGeo(k),V.clay({rim:.7}));st.obj=m;st.kind='item';st.root.add(m);st.rot=-.6;st.spin=.8;st.st.c.position.set(0,.5,k==='shoe'?5.6:6.4);st.st.c.lookAt(0,0,0);st.pop();return m;};
FX.setHuman=function(st,i){clear(st);var h=V.makeHuman(V.OUTFITS[i]);st.obj=h;st.kind='human';st.root.add(h);st.rot=.35;st.spin=0;st.st.c.position.set(0,2.5,9.6);st.st.c.lookAt(0,1.82,0);h.userData.rig.wave=true;st.pop();return h;};
FX.clearStage=function(st){clear(st);};
var seq=0;
function clear(st){st.seq=++seq;if(!st.pop)st.pop=function(){st.scale=.55;st.sv=0;};if(st.obj){st.root.remove(st.obj);if(st.kind==='human')drop(st.obj);st.obj=null;}st.shake=0;st.host.classList.remove('empty');}
var dk=null;function darkMat(){if(!dk){dk=new T.MeshBasicMaterial({color:0x39406b});}return dk;}
/* Kanvas studio dipindah ke relung yang sedang terbuka; hanya satu pratinjau hidup pada satu waktu. */
FX.renderStages=function(dt){
  for(var i=0,s=null;i<stages.length;i++){var q=stages[i],cl=q.box&&q.box.classList;if(q.obj&&cl&&(cl.contains('open')||cl.contains('on'))&&(!s||q.seq>s.seq))s=q;}
  if(s){s.t+=dt;
    var w=s.cv.clientWidth,h=s.cv.clientHeight,pr=Math.min(V.lite?2.25:1.75,window.devicePixelRatio||1);if(!w||!h)return;var W=Math.round(w*pr),H=s.H=Math.round(h*pr);
    if(studioR().domElement.parentNode!==s.host)s.host.insertBefore(SR.domElement,s.cv);studioSize(W,H);
    s.sv+=((s.ts-s.scale)*190-s.sv*15)*dt;s.scale+=s.sv*dt;if(!s.drag())s.rot+=(s.spin||0)*dt;
    if(s.tick&&s.kind==='open'){s.root.scale.setScalar(1);s.root.rotation.y=0;s.root.position.set(0,0,0);s.root.rotation.z=0;s.tick(dt,s);}
    else{s.root.scale.setScalar(Math.max(.01,s.scale));s.root.rotation.y=s.rot;}
    if(s.kind==='open'){}
    else if(s.kind==='human')s.obj.userData.rig.update(dt,{speed:0,turn:0,carry:false});
    else{s.root.position.y=Math.sin(s.t*2)*.05;s.root.rotation.z=s.shake?Math.sin(s.t*38)*.16*s.shake:0;s.root.position.x=s.shake?Math.sin(s.t*31)*.07*s.shake:0;}
    var c=s.st.c;if(c.aspect!==W/H){c.aspect=W/H;c.updateProjectionMatrix();}
    SR.render(s.st.s,c);}
};
FX.compileStage=function(st){studioR().compile(st.st.s,st.st.c);studioSize(64,64).render(st.st.s,st.st.c);};
/* Potret karakter diisi satu per satu, jadi jendela Character langsung terbuka walau potretnya belum siap */
FX.fillPortraits=function(root){
  var l=[].slice.call(root.querySelectorAll('img[data-p]')).filter(function(e){var u=shots['h:'+e.getAttribute('data-p')];if(u)e.src=u;return !u;});
  (function next(){var e=l.shift();if(!e||!e.isConnected)return;e.src=FX.portrait(+e.getAttribute('data-p'));setTimeout(next,40);})();
};
/* Pekerjaan berat yang tersisa dicicil saat pemain diam. sibuk() = true berarti tunggu dulu. */
FX.cicil=function(sibuk,extra){
  function ikon(l){return l.filter(function(k){return !shots['i:'+k];}).map(function(k){return function(){FX.icon(k);};});}
  var q=ikon(V.BASE_IDS||[]).concat(extra||[],ikon(Object.keys(IC)),V.OUTFITS.map(function(o,i){return function(){FX.portrait(i);};}));
  (function go(){if(!q.length)return;if(!sibuk())q.shift()();setTimeout(go,sibuk()?400:90);})();
};
})();
