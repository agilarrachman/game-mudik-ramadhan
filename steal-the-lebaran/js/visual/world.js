/* ============================================================================
   STEAL THE LEBARAN — DUNIA 3D
   Zona Aman + empat ruangan bertema. Semua properti statis tiap ruangan digabung
   jadi satu mesh, jadi satu ruangan hanya butuh beberapa draw call. Ukuran area,
   posisi gerbang, dan aturan buka-kunci dibaca dari ROOMS / BOUNDARIES (game.js).
   ============================================================================ */
(function(){
"use strict";
var T=THREE,V=window.V3,G=V.geo,PI=Math.PI,smooth=V.smooth,clamp=V.clamp;
var W=V.world={colliders:[],gates:{},chunks:[],tick:[]};

/* ---------- Tema tiap zona ---------- */
var TH=V.THEMES={
  0:{wall:0xfff3dc,wallD:0xe6cfa2,plinth:0x2aa79b,trim:0xffc23a,niche:0x35bfae,nicheD:0x1b8f86,dome:0x23b0a0,domeD:0x12766f,css:'#19b8a5',glow:0x5ff0d8,light:0xffd27a},
  1:{wall:0xf7e7bd,wallD:0xd9bd82,plinth:0x8a5a30,trim:0x4fae3f,niche:0x6fc25a,nicheD:0x3d8f3c,dome:0x47a94c,domeD:0x256e34,css:'#3da33f',glow:0xb8ff8a,light:0xffd27a},
  2:{wall:0x5f9ff0,wallD:0x2f62bd,plinth:0x1f3f8a,trim:0x8fe6ff,niche:0x1e4fa8,nicheD:0x12357a,dome:0x2b7fe0,domeD:0x173f94,css:'#2f7fe0',glow:0x6fe0ff,light:0x7fe4ff},
  3:{wall:0xffe3a3,wallD:0xe0a445,plinth:0x9a3a2c,trim:0xffc93c,niche:0xb5382f,nicheD:0x7c1f22,dome:0xf2ae2e,domeD:0xb86c12,css:'#f08a1c',glow:0xffd76a,light:0xffb84a},
  4:{wall:0x5a3a9c,wallD:0x2f1c62,plinth:0x1b0f3d,trim:0xd48aff,niche:0x1d1040,nicheD:0x120828,dome:0x7a3fd0,domeD:0x3a1a80,css:'#9a4fe8',glow:0xe29bff,light:0xd99bff}
};
/* ---------- Suasana langit & cahaya yang melebur saat pindah ruangan ---------- */
var MOOD={
  0:{top:0x2f93ee,mid:0x8fd6ff,hor:0xfff2d2,fog:0xcdeefc,near:58,far:190,hs:0xdff1ff,hg:0xd9c79a,hi:1.25,sun:0xfff0d0,si:2.5,star:0,cloud:0xffffff,env:.5},
  1:{top:0x2b92ee,mid:0x86d4ff,hor:0xf4f8d6,fog:0xc8efdd,near:55,far:180,hs:0xdff3ff,hg:0xa9cf7c,hi:1.2,sun:0xfff2cc,si:2.55,star:0,cloud:0xffffff,env:.48},
  2:{top:0x1d3fae,mid:0x4a96f2,hor:0xbfeaff,fog:0x8cc4f5,near:48,far:165,hs:0xbfdcff,hg:0x5d83d8,hi:1.2,sun:0xe6f2ff,si:2.1,star:.35,cloud:0xd6e8ff,env:.5},
  3:{top:0x5a4fc0,mid:0xff9a5a,hor:0xffe2a0,fog:0xffcf94,near:48,far:165,hs:0xffe6c4,hg:0xe09a4c,hi:1.15,sun:0xffd49a,si:2.6,star:.1,cloud:0xffd9b8,env:.55},
  4:{top:0x0a0526,mid:0x35167c,hor:0x9a45d8,fog:0x3a1b78,near:40,far:150,hs:0xbda2ff,hg:0x6a35c0,hi:1.35,sun:0xe6ccff,si:1.75,star:1,cloud:0x8a62d0,env:.6}
};

/* ============ Shader kecil: langit, dekal lantai, halo lampu, medan energi, air ============ */
var FOG_V='varying float vFogD;',FOG_F='uniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying float vFogD;';
var OUT='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function fogU(u){return T.UniformsUtils.merge([T.UniformsLib.fog,u||{}]);}
function skyDome(){
  var u=W.skyU={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()},star:{value:0},sunDir:{value:new T.Vector3(-.42,.5,.55).normalize()},sunC:{value:new T.Color(0xfff3c8)},uTime:V.uTime};
  var m=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
    vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:'uniform vec3 top,mid,hor,sunC,sunDir;uniform float star,uTime;varying vec3 vD;float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}'+
    'void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(hor,mid,smoothstep(0.,.24,y));c=mix(c,top,smoothstep(.16,.8,y));c=mix(c,hor*.82,smoothstep(0.,-.3,y));'+
    'float s=max(0.,dot(d,sunDir));c+=sunC*(1.-star)*(smoothstep(.9965,.9985,s)*.8+pow(s,60.)*.22+pow(s,8.)*.08);'+
    'if(star>.01){vec3 g=floor(d*90.);float r=h(g);vec3 f=fract(d*90.)-.5;float k=step(.985,r)*smoothstep(.42,.0,length(f))*(.55+.45*sin(uTime*(1.+r*3.)+r*90.));c+=vec3(1.,.95,1.)*k*star*1.4;'+
    'float neb=.5+.5*sin(d.x*4.+sin(d.y*6.+d.z*3.)*1.6);c+=vec3(.42,.12,.62)*neb*neb*star*.24*smoothstep(-.1,.5,y);}'+
    'gl_FragColor=vec4(c,1.);'+OUT+'}'});
  var s=new T.Mesh(new T.SphereGeometry(200,32,18),m);s.frustumCulled=false;s.renderOrder=-10;return s;
}
/* Dekal lantai: bayangan kontak gelap (alpha) dan kolam cahaya (aditif) dalam satu draw call. */
var decalMat=null,haloMat=null;
function Decals(){this.p=[];this.u=[];this.c=[];this.h=[];this.hc=[];}
Decals.prototype.quad=function(x,y,z,rx,rz,col,a,ry){
  var c=Math.cos(ry||0),s=Math.sin(ry||0),q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  for(var i=0;i<6;i++){var e=q[i],lx=e[0]*rx,lz=-e[1]*rz;this.p.push(x+lx*c+lz*s,y,z-lx*s+lz*c);this.u.push(e[0],e[1]);this.c.push(col.r,col.g,col.b,a);}
};
Decals.prototype.shadow=function(x,z,rx,rz,a,ry){this.quad(x,.025,z,rx,rz||rx,{r:0,g:0,b:0},a==null?.42:a,ry);};
Decals.prototype.light=function(x,z,r,hex,k){var c=new T.Color(hex).multiplyScalar(k||.4);this.quad(x,.04,z,r,r,c,0);};
Decals.prototype.halo=function(x,y,z,size,hex,k){var c=new T.Color(hex).multiplyScalar(k||.8);this.h.push(x,y,z);this.hc.push(c.r,c.g,c.b,size);};
Decals.prototype.build=function(par){
  if(this.p.length){
    if(!decalMat)decalMat=new T.ShaderMaterial({uniforms:fogU(),fog:true,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      vertexShader:'attribute vec4 dc;attribute vec2 du;varying vec4 vC;varying vec2 vU;'+FOG_V+'void main(){vC=dc;vU=du;vec4 m=modelViewMatrix*vec4(position,1.);vFogD=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader:'varying vec4 vC;varying vec2 vU;'+FOG_F+'void main(){float t=max(0.,1.-length(vU));t=t*t*(3.-2.*t);t*=1.-smoothstep(fogNear,fogFar,vFogD);gl_FragColor=vec4(vC.rgb*t,vC.a*t);}'});
    var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('du',new T.Float32BufferAttribute(this.u,2));g.setAttribute('dc',new T.Float32BufferAttribute(this.c,4));
    var m=new T.Mesh(g,decalMat);m.renderOrder=1;par.add(m);
  }
  if(this.h.length){
    if(!haloMat)haloMat=new T.ShaderMaterial({uniforms:fogU({uScale:{value:600},uTime:{value:0}}),fog:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'attribute vec4 hc;varying vec3 vC;uniform float uScale,uTime;'+FOG_V+'void main(){vC=hc.rgb*(.88+.12*sin(uTime*5.+position.x*3.1+position.z*1.7));vec4 m=modelViewMatrix*vec4(position,1.);vFogD=-m.z;gl_Position=projectionMatrix*m;gl_PointSize=min(uScale*hc.a/max(.1,-m.z),260.);}',
      fragmentShader:'varying vec3 vC;'+FOG_F+'void main(){float d=length(gl_PointCoord-.5)*2.;float t=max(0.,1.-d);t=t*t*.55+pow(t,5.)*.5;t*=1.-smoothstep(fogNear,fogFar,vFogD);gl_FragColor=vec4(vC*t,1.);}'});
    haloMat.uniforms.uTime=V.uTime;W.haloMat=haloMat;
    var g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(this.h,3));g2.setAttribute('hc',new T.Float32BufferAttribute(this.hc,4));var pt=new T.Points(g2,haloMat);pt.renderOrder=6;par.add(pt);
  }
};
/* mode 0 = segel gerbang, 1 = tirai cahaya Zona Aman, 2 = pusaran portal, 3 = air */
V.energy=function(mode,c1,c2,o){
  o=o||{};
  var m=new T.ShaderMaterial({uniforms:fogU({c1:{value:new T.Color(c1)},c2:{value:new T.Color(c2)},uOpen:{value:0},uTime:{value:0},size:{value:new T.Vector2(o.w||1,o.h||1)}}),fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 vU;varying vec3 vP;'+FOG_V+'void main(){vU=uv;vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vFogD=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:'uniform vec3 c1,c2;uniform float uOpen,uTime;uniform vec2 size;varying vec2 vU;varying vec3 vP;'+FOG_F+
      'float n(vec2 p){return sin(p.x)*sin(p.y);}void main(){vec3 c=c1;float a=0.;float t=uTime;'+
      (mode===0?'vec2 p=vP.xy;vec2 g=vec2(p.x*1.15,p.y*1.15);g.x+=mod(floor(g.y),2.)*.5;vec2 f=abs(fract(g)-.5);float e=smoothstep(.36,.5,max(f.x,f.y));float w=.5+.5*sin(p.y*1.6-t*2.2+sin(p.x*.8+t)*1.3);c=mix(c1,c2,w);a=.2+.32*e+.22*w*w;float dz=n(p*3.1)+n(p.yx*5.3+2.)*.5;float cut=uOpen*2.6-1.3;a*=smoothstep(cut-.05,cut+.12,dz+.01);c+=c2*(1.-smoothstep(cut,cut+.3,dz))*step(.001,uOpen);if(uOpen>.995)discard;':
       mode===1?'float y=vP.y;float w=.5+.5*sin(vP.x*2.2+t*1.4)*sin(vP.x*.9-t*.8);a=pow(max(0.,1.-y/size.y),2.2)*(.42+.3*w);c=mix(c1,c2,w);':
       mode===2?'vec2 p=vU*2.-1.;float r=length(p),an=atan(p.y,p.x);float s=sin(an*3.+r*9.-t*2.6)*.5+.5;float s2=sin(an*5.-r*14.-t*3.4)*.5+.5;c=mix(c1,c2,s*.7+s2*.3);c+=vec3(1.)*pow(max(0.,1.-r),3.)*.9;a=smoothstep(1.,.86,r)*(.9);':
        'vec2 p=vP.xz;float w=sin(p.x*3.+t*1.7+sin(p.y*2.3+t))*sin(p.y*3.4-t*1.3);c=mix(c1,c2,smoothstep(.1,.9,w));a=.9;')+
      'a*=1.-smoothstep(fogNear*1.2,fogFar,vFogD);gl_FragColor=vec4(c,a);'+OUT+'}'});
  m.uniforms.uTime=V.uTime;return m;
};

/* ============ Tekstur lantai ============ */
function khatam(c,x,y,R,fill,stroke,lw){c.beginPath();for(var i=0;i<16;i++){var a=i*PI/8,r=i%2?R*.765:R;var px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(i)c.lineTo(px,py);else c.moveTo(px,py);}c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||4;c.stroke();}}
function speck(c,w,h,n,cols,r0,r1,seed,a){var R=V.rng(seed);c.globalAlpha=a==null?1:a;for(var i=0;i<n;i++){c.fillStyle=cols[(R()*cols.length)|0];var x=R()*w,y=R()*h,r=r0+R()*(r1-r0);for(var dx=-w;dx<=w;dx+=w)for(var dy=-h;dy<=h;dy+=h){if(x+dx<-r||x+dx>w+r||y+dy<-r||y+dy>h+r)continue;c.beginPath();c.ellipse(x+dx,y+dy,r,r*.8,0,0,7);c.fill();}}c.globalAlpha=1;}
function tileTex(base,dark,line,star,starL,cross,noise){return V.tex(512,512,function(c,w,h){
  c.fillStyle=base;c.fillRect(0,0,w,h);speck(c,w,h,70,[dark],20,80,5,noise||.12);
  /* pola girih: bintang delapan di pusat & sudut, dihubungkan pita */
  var s=w/2;c.fillStyle=cross;[[0,s],[s,0],[w,s],[s,h]].forEach(function(p){khatam(c,p[0],p[1],58,cross,line,5);});
  [[0,0],[w,0],[0,h],[w,h],[s,s]].forEach(function(p){khatam(c,p[0],p[1],104,star,line,7);khatam(c,p[0],p[1],66,starL,line,4);khatam(c,p[0],p[1],26,cross,null);});
  c.strokeStyle=line;c.lineWidth=5;c.beginPath();[[0,0,s,s],[w,0,s,s],[0,h,s,s],[w,h,s,s]].forEach(function(l){var dx=l[2]-l[0],dy=l[3]-l[1];c.moveTo(l[0]+dx*.4,l[1]+dy*.4);c.lineTo(l[0]+dx*.6,l[1]+dy*.6);});c.stroke();
},{aniso:8});}
var TX={
  plaza:function(){return tileTex('#f7e4bd','#e6c88e','#fff6df','#2fb3a5','#f7d98a','#f0b04a');},
  grass:function(){return V.tex(512,512,function(c,w,h){c.fillStyle='#6cc24f';c.fillRect(0,0,w,h);speck(c,w,h,46,['#7fd05c','#5bb344'],30,90,3,.5);speck(c,w,h,60,['#8bdb66','#52a63e'],8,22,9,.55);
    var R=V.rng(11);c.lineCap='round';for(var i=0;i<230;i++){var x=R()*w,y=R()*h;c.strokeStyle=R()>.5?'#4c9c39':'#9be574';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+R()*6-3,y-7-R()*6);c.stroke();}
    for(i=0;i<16;i++){var fx=20+R()*(w-40),fy=20+R()*(h-40),cl=['#fff','#ffd84a','#ff9ac0'][i%3];for(var k=0;k<5;k++){c.fillStyle=cl;c.beginPath();c.arc(fx+Math.cos(k*1.256)*5,fy+Math.sin(k*1.256)*5,3.6,0,7);c.fill();}c.fillStyle='#ffb52e';c.beginPath();c.arc(fx,fy,3,0,7);c.fill();}},{aniso:8});},
  blue:function(){return tileTex('#3f7fd8','#2f66bf','#6fb0f2','#2f69c4','#5a9fec','#2a5cb0',.3);},
  gold:function(){return tileTex('#fdebc4','#efc880','#eebf62','#d9705a','#ffdc8c','#f2bf5a',.3);},
  cosmic:function(){return V.tex(1024,1024,function(c,w,h){var g=c.createLinearGradient(0,0,w,h);c.fillStyle='#2b1660';c.fillRect(0,0,w,h);speck(c,w,h,40,['#4a2596','#1d0e46','#3a1d80'],70,190,4,.4);speck(c,w,h,16,['#7a3fd0','#c050d8'],40,120,8,.16);
    var R=V.rng(21),P=[];for(var i=0;i<26;i++)P.push([60+R()*(w-120),60+R()*(h-120)]);c.strokeStyle='rgba(205,160,255,.6)';c.lineWidth=3;for(i=0;i<P.length;i++){var best=null,bd=1e9;for(var j=0;j<P.length;j++){if(j<=i)continue;var d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]);if(d<bd){bd=d;best=P[j];}}if(best&&bd<270){c.beginPath();c.moveTo(P[i][0],P[i][1]);c.lineTo(best[0],best[1]);c.stroke();}}
    P.forEach(function(p,i){khatam(c,p[0],p[1],i%4===0?30:15,i%4===0?'#f3c8ff':'#ffffff',null);});speck(c,w,h,260,['#fff','#e7c8ff','#a9d2ff'],1.2,3.2,6,.85);
    khatam(c,w/2,h/2,190,null,'rgba(220,170,255,.55)',7);khatam(c,w/2,h/2,140,null,'rgba(255,214,120,.55)',4);},{aniso:8});},
  stone:function(){return V.tex(512,512,function(c,w,h){c.fillStyle='#d8b27c';c.fillRect(0,0,w,h);var R=V.rng(5);for(var r=0;r<4;r++)for(var k=0;k<3;k++){var x=k*w/3+(r%2?w/6:0),y=r*h/4;for(var o=0;o<2;o++){var X=x-o*w;c.fillStyle=['#f3dcae','#ecd09b','#f8e6c2','#e8c98f'][(r*3+k*2)%4];rr(c,X+7,y+7,w/3-14,h/4-14,26);c.fill();c.fillStyle='rgba(255,255,255,.35)';rr(c,X+16,y+13,w/3-32,12,6);c.fill();}}speck(c,w,h,50,['#c99c62'],2,5,8,.5);},{aniso:8});},
  rug:function(a,b2,gd){return V.tex(512,512,function(c,w,h){c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle=gd;c.fillRect(0,0,34,h);c.fillRect(w-34,0,34,h);c.fillStyle=b2;c.fillRect(34,0,40,h);c.fillRect(w-74,0,40,h);
    c.fillStyle=gd;for(var i=0;i<8;i++){var y=(i+.5)*h/8;[54,w-54].forEach(function(x){c.save();c.translate(x,y);c.rotate(PI/4);c.fillRect(-10,-10,20,20);c.restore();});}c.fillStyle=gd;c.fillRect(80,0,6,h);c.fillRect(w-86,0,6,h);
    [[w/2,h/4],[w/2,h*.75]].forEach(function(p){khatam(c,p[0],p[1],96,b2,gd,8);khatam(c,p[0],p[1],58,a,gd,5);khatam(c,p[0],p[1],22,gd,null);});[[150,h/2],[w-150,h/2],[150,0],[w-150,0],[150,h],[w-150,h]].forEach(function(p){khatam(c,p[0],p[1],34,b2,gd,5);});[[w/2,0],[w/2,h/2],[w/2,h]].forEach(function(p){khatam(c,p[0],p[1],28,gd,null);});},{aniso:8});}
};
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
V.rr=rr;V.khatam=khatam;
function floor(par,tex,x,z,w,d,tile,y,o){
  o=o||{};tex.wrapS=tex.wrapT=T.RepeatWrapping;
  var g=new T.PlaneGeometry(w,d,o.sub?Math.round(w/6):1,o.sub?Math.round(d/6):1);g.rotateX(-PI/2);g.translate(x,y||0,z);var P=g.attributes.position,U=g.attributes.uv,i,tz=o.tileZ||tile;
  for(i=0;i<P.count;i++)U.setXY(i,(P.getX(i)-(o.ox||0))/tile+(o.center?.5:0),-(P.getZ(i)-(o.oz||0))/tz);
  var m=new T.MeshStandardMaterial({map:tex,roughness:o.r==null?.92:o.r,metalness:o.m||0});
  if(o.sub){var col=[],R=V.rng(7);for(i=0;i<P.count;i++){var k=.9+R()*.16,ex=smooth(30,48,Math.abs(P.getX(i)));col.push(k*(1-ex*.12),k*(1-ex*.04),k*(1-ex*.14));}g.setAttribute('color',new T.Float32BufferAttribute(col,3));m.vertexColors=true;}
  if(o.emi){m.emissive=new T.Color(0xffffff);m.emissiveMap=tex;m.emissiveIntensity=o.emi;}
  if(y){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1;}
  var ms=new T.Mesh(g,m);ms.receiveShadow=true;par.add(ms);return ms;
}

/* ============ Chunk: builder + dekal satu zona ============ */
function Chunk(par,z0,z1){this.z0=z0;this.z1=z1;this.b=this.big=new V.Builder();this.small=new V.Builder();this.big.hasSway=this.small.hasSway=true;this.d=new Decals();this.g=new T.Group();par.add(this.g);W.chunks.push(this);}
var worldMat=null,farMat=null;
/* Bangunan besar (big) selalu tampak; properti kecil (small) disembunyikan kalau pemain jauh. */
Chunk.prototype.props=function(){this.b=this.small;return this.b;};
Chunk.prototype.mesh=function(b){if(!b.p.length)return null;var m=new T.Mesh(b.geo(),worldMat);m.castShadow=true;m.receiveShadow=true;V.castOnly(m);this.g.add(m);this.tris=(this.tris||0)+b.tris();return m;};
Chunk.prototype.build=function(){this.mB=this.mesh(this.big);this.mS=this.mesh(this.small);this.d.build(this.g);this.b=this.big=this.small=this.d=null;};
/* Area yang jauh dari kamera & pemain memakai farMat: material yang sama tanpa `discard`.
   GPU HP bisa melewati piksel yang tertutup, jadi jauh lebih ringan. */
Chunk.prototype.cull=function(z,cz){if(this.z0==null)return;var m=this.z1>Math.min(z,cz)-9.5&&this.z0<Math.max(z,cz)+9.5?worldMat:farMat;if(this.mB)this.mB.material=m;if(this.mS)this.mS.material=m;var d=z>this.z1?z-this.z1:(z<this.z0?this.z0-z:0);if(this.mS){this.mS.visible=d<(W.near||36);this.mS.castShadow=d<13&&this.sh!==0;}if(this.mB)this.mB.castShadow=d<17;};
function solid(x,z,r){W.colliders.push({x:x,z:z,r:r});}

/* ---------- Versi ringan untuk dekorasi massal ---------- */
function archPts(w,h,n){var p=[[-w/2,-h/2],[w/2,-h/2],[w/2,h*.12]],i,t;for(i=1;i<n;i++){t=i/n;p.push([w/2*Math.cos(t*PI/2),h*.12+h*.4*Math.sin(t*PI/2)]);}p.push([0,h*.56]);for(i=n-1;i>0;i--){t=i/n;p.push([-w/2*Math.cos(t*PI/2),h*.12+h*.4*Math.sin(t*PI/2)]);}p.push([-w/2,h*.12]);return p;}
function arch(w,h,d,n){return cachedLeaf('ar'+[w,h,d,n].join(),function(){return G.extrude(archPts(w,h,n||5),d,0);});}
function shapeOf(p){var s=new T.Shape();p.forEach(function(q,i){if(i)s.lineTo(q[0],q[1]);else s.moveTo(q[0],q[1]);});s.closePath();return new T.ShapeGeometry(s);}
function archF(w,h,n){return cachedLeaf('af'+[w,h,n].join(),function(){return shapeOf(archPts(w,h,n||5));});}
function starF(n,R,r){return cachedLeaf('sf'+[n,R,r].join(),function(){var p=[];for(var i=0;i<n*2;i++){var a=i*PI/n+PI/2,q=i%2?r:R;p.push([Math.cos(a)*q,Math.sin(a)*q]);}return shapeOf(p);});}
function mini(id){return cachedLeaf('mini-'+id,function(){var b=new V.Builder(),i,j,s;
  if(id==='ketupat'){b.tilt(0,-.04,0,0,0,PI/4,1,function(){b.box(.86,.86,.3,0,0,0,0x3f9a3a,{bev:.13});for(s=-1;s<=1;s+=2)for(i=0;i<3;i++)for(j=0;j<3;j++){var o=(i+j+(s<0?1:0))%2;b.add(new T.PlaneGeometry(.225,.225),{x:(i-1)*.228,y:(j-1)*.228,z:s*(.158+(o?.004:0)),ry:s<0?PI:0,c:o?0x9be36c:0x5fb845,r:.6});}});b.torus(.13,.03,0,.76,0,0x7fcf4e,{a:4,seg:8,sy:1.4});[[-.14,.35],[.14,-.35]].forEach(function(l){b.cone(.05,.4,l[0],-.8,0,0x5fb845,{rz:PI+l[1]*-1,seg:4});});}
  else{b.lathe([[0,-.6],[.08,-.5],[.32,-.42],[.32,-.32],[0,-.32]],0,0,0,0xe0a03a,{seg:8,m:.7,r:.3});b.lathe([[0,-.32],[.25,-.32],[.29,-.05],[.25,.3],[0,.3]],0,0,0,0xffc65a,{seg:8,c2:0xff9a2e,e:1,r:.3});b.lathe([[0,.3],[.36,.3],[.34,.38],[.2,.58],[.04,.7],[0,.7]],0,0,0,0x1f8f7f,{seg:8,r:.4});for(i=0;i<4;i++){var a=i*PI/2+PI/4;b.add(G.plain(.045,.62,.045),{x:Math.cos(a)*.29,y:0,z:Math.sin(a)*.29,c:0xe0a03a,m:.7,r:.3});}}
  return b.geo();});}
/* ============ Properti kecil ============ */
var P={};
function leafGeo(L,w,droop){
  return cachedLeaf(L+','+w+','+droop,function(){var pos=[],ix=[],n=7,i;for(i=0;i<=n;i++){var t=i/n,x=L*t,y=Math.sin(t*PI*.62)*L*.28-droop*t*t*L,ww=w*Math.sin(Math.min(1,t*1.15+.12)*PI)*(1-t*.25);pos.push(x,y-ww*.32,-ww,x,y,0,x,y-ww*.32,ww);if(i<n){var q=i*3;ix.push(q,q+1,q+3,q+1,q+4,q+3,q+1,q+2,q+4,q+2,q+5,q+4);}}
    var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();var N=g.attributes.normal,a=N.array.slice(),k;var up=N.getY(4)>0;
    var pos2=pos.concat(pos),nn=[],ix2=[];for(k=0;k<a.length;k++)nn.push(up?a[k]:-a[k]);for(k=0;k<a.length;k++)nn.push(up?-a[k]:a[k]);for(k=0;k<ix.length;k+=3){if(up)ix2.push(ix[k],ix[k+1],ix[k+2]);else ix2.push(ix[k],ix[k+2],ix[k+1]);}var off=pos.length/3;for(k=0;k<ix.length;k+=3){if(up)ix2.push(off+ix[k],off+ix[k+2],off+ix[k+1]);else ix2.push(off+ix[k],off+ix[k+1],off+ix[k+2]);}
    var g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(pos2,3));g2.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g2.setIndex(ix2);return g2;});
}
var _lf={};function cachedLeaf(k,f){return _lf[k]||(_lf[k]=f());}
P.palm=function(c,x,z,s,col,sd){
  var b=c.b,lean=(sd||0)*.12;c.d.shadow(x,z,1.1*s,1.1*s,.4);solid(x,z,.55*s);
  b.at(x,0,z,sd||0,s,function(){b.tube([[0,0,0],[.12,1.6,0],[.34,3.3,0],[.72,5.1,0]],function(t){return V.lerp(.34,.2,t)*(1+.09*Math.abs(Math.sin(t*26)));},0x9a6a3c,{seg:26,rs:8,c2:0x6f4826,r:.9});
    b.lathe([[0,0],[.5,0],[.4,.22],[.3,.35],[0,.4]],0,0,0,0x5fae45,{seg:12,r:.9});
    for(var i=0;i<9;i++)b.add(leafGeo(2.7,.36,.62+(i%3)*.12),{x:.72,y:5.05,z:0,ry:i/9*PI*2,rz:.12-(i%3)*.16,c:i%2?(col||0x4fb648):V.shade(col||0x4fb648,-.22),r:.75,sway:[.07,.05,x+i]});
    for(i=0;i<4;i++)b.ball(.17,.72+Math.cos(i*1.6)*.24,4.86,Math.sin(i*1.6)*.24,i%2?0xc9782e:0x8a5426,{ws:9,hs:7});});
};
P.tree=function(c,x,z,s,c1,c2,ns){
  var b=c.b;c.d.shadow(x,z,1.5*s,1.5*s,.45);if(!ns)solid(x,z,.6*s);
  b.at(x,0,z,x,s,function(){b.tube([[0,0,0],[.05,.9,0],[-.03,1.9,0]],function(t){return V.lerp(.34,.2,t);},0x8f5d33,{seg:6,rs:8,r:.9});
    [[0,2.9,0,1.25],[.85,2.45,.2,.86],[-.8,2.5,-.2,.9],[.15,2.45,.85,.82],[-.1,2.5,-.85,.8],[.1,3.7,0,.82]].forEach(function(q,i){b.add(G.ball(11,8),{x:q[0],y:q[1],z:q[2],s:q[3],sy:.88,c:c1,c2:c2,r:.9,sway:[.045,.03,x+z+i*.2]});});});
};
P.bush=function(c,x,z,s,c1,c2,fl){var b=c.b;c.d.shadow(x,z,1.15*s,.9*s,.4);b.at(x,0,z,x*2,s,function(){[[0,.42,0,.62],[.58,.32,.1,.44],[-.56,.34,-.05,.48]].forEach(function(q){b.add(G.ball(10,7),{x:q[0],y:q[1],z:q[2],s:q[3],sy:.85,c:c1,c2:c2,r:.9,sway:[.02,0,x]});});
  if(fl)for(var i=0;i<6;i++){var a=i*1.05+x;b.ball(.1,Math.cos(a)*.6,.55+(i%3)*.16,Math.sin(a)*.42+.1,fl[i%fl.length],{ws:7,hs:5,r:.6});}});};
P.flowers=function(c,x,z,r,n,cols,sd){var b=c.b,R=V.rng(sd||(((x*13+z*7)|0)+999));for(var i=0;i<n;i++){var a=R()*7,q=Math.sqrt(R())*r,fx=x+Math.cos(a)*q,fz=z+Math.sin(a)*q,h=.26+R()*.2,cl=cols[i%cols.length],ph=fx+fz;b.add(G.plain(.04,1,.04),{x:fx,y:h/2,z:fz,sy:h,c:0x3f9a3a,sway:[.02,0,ph],ns:1});
  b.add(starF(5,.17,.09),{x:fx,y:h+.02,z:fz,rx:-PI/2+.35,ry:0,rz:a,c:cl,r:.6,sway:[.02,0,ph],ns:1});b.ball(.05,fx,h+.05,fz+.02,0xffcf3a,{ws:5,hs:4,sway:[.02,0,ph],ns:1});}};
P.tuft=function(c,x,z,s,col){var b=c.b;for(var i=0;i<4;i++)b.cone(.05*s,.42*s,x+(i-1.5)*.09*s,.2*s,z+(i%2)*.08,col||0x4aa83c,{rz:(1.5-i)*.28,seg:3,r:.9,sway:[.02,0,x],ns:1});};
var rockG=[];
function rockGeo(k){if(rockG[k])return rockG[k];var g=new T.IcosahedronGeometry(1,1),q=g.attributes.position,h={},R=V.rng(k*77+3);for(var i=0;i<q.count;i++){var key=[q.getX(i),q.getY(i),q.getZ(i)].map(function(v){return v.toFixed(2);}).join();var f=h[key]||(h[key]=.8+R()*.34);q.setXYZ(i,q.getX(i)*f,q.getY(i)*f,q.getZ(i)*f);}g.computeVertexNormals();return (rockG[k]=g);}
P.rock=function(c,x,z,s,c1,c2,o){o=o||{};if(!o.fly){c.d.shadow(x,z,1.35*s,1.2*s,.42);if(!o.ns)solid(x,z,.95*s);}c.b.add(rockGeo(((x*3+z)|0)%4&3),{x:x,y:(o.y||0)+.45*s,z:z,ry:x,s:s,sy:o.sy||.8,sx:o.sx||1,c:c1,c2:c2,r:.95,sway:o.fly?[0,.35,x]:null});};
P.lantern=function(c,x,y,z,s,th,len,o){
  /* lentera gantung; bergoyang dari titik gantungnya */
  o=o||{};var b=c.b,ph=x*1.3+z,sw=o.still?null:[.07,0,ph],pv=y+len,gd={m:.8,r:.3,sway:sw,hang:pv},hot=o.c||th.light;
  function A(g0,q){q.sway=sw;q.hang=pv;q.ns=1;b.add(g0,q);}
  if(len)A(G.plain(.035,len,.035),{x:x,y:y+len/2+.45*s,z:z,c:0x5a4030});
  A(G.lathe([[0,-.42],[.1,-.42],[.24,-.34],[.26,-.28],[0,-.28]],8),{x:x,y:y,z:z,s:s,c:th.trim,m:.7,r:.3});
  A(G.lathe([[0,-.28],[.2,-.28],[.25,-.05],[.22,.18],[0,.18]],8),{x:x,y:y,z:z,s:s,c:hot,e:1.25,r:.4});
  A(G.lathe([[0,.18],[.27,.18],[.3,.22],[.18,.36],[.06,.46],[0,.5]],8),{x:x,y:y,z:z,s:s,c:o.cap||th.dome,m:.2,r:.4});
  for(var i=0;i<4;i++){var a=i*PI/2+PI/4;A(G.plain(.03,.46,.03),{x:x+Math.cos(a)*.235*s,y:y-.05*s,z:z+Math.sin(a)*.235*s,s:s,c:th.trim,m:.7,r:.3});}
  c.d.halo(x,y-.02,z,2.6*s,hot,.55);
};
P.post=function(c,x,z,h,th,arms,o){
  o=o||{};var b=c.b,pc=o.pole||0x3b4a6b;c.d.shadow(x,z,.75,.75,.5);c.d.light(x,z+.2,4.2,th.light,o.pool||.16);if(!o.ns)solid(x,z,.42);
  b.lathe([[0,0],[.42,0],[.42,.12],[.3,.24],[.17,.42],[.12,.6],[.1,h-.3],[.16,h-.2],[.16,h-.1],[.08,h],[0,h+.02]],x,0,z,pc,{seg:10,r:.5,m:.25});b.ball(.13,x,h+.1,z,th.trim,{m:.8,r:.28});
  (arms||[1,-1]).forEach(function(s){b.tube([[x,h-.45,z],[x+s*.5,h-.1,z],[x+s*.95,h-.28,z]],.05,pc,{seg:8,rs:6,m:.25,r:.5});P.lantern(c,x+s*.95,h-1.15,z,1.15,th,.42);});
};
P.flag=function(c,p0,p1,sag,cols,n,o){
  /* rentengan bendera segitiga / ketupat / lentera */
  o=o||{};var b=c.b,pts=[],i;for(i=0;i<=10;i++){var t=i/10;pts.push([V.lerp(p0[0],p1[0],t),V.lerp(p0[1],p1[1],t)-Math.sin(t*PI)*sag,V.lerp(p0[2],p1[2],t)]);}
  b.tube(pts,.03,0xf5e6c8,{seg:16,rs:4,r:.9});var ang=-Math.atan2(p1[2]-p0[2],p1[0]-p0[0]);
  var fg=cachedLeaf('flag',function(){var a=new Float32Array([-.3,0,0,0,-.62,0,.3,0,0,-.3,0,0,.3,0,0,0,-.62,0]),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,-1,0,0,-1,0,0,-1],3));return g;}),kg=mini('ketupat');
  for(i=0;i<n;i++){t=(i+.5)/n;var x=V.lerp(p0[0],p1[0],t),y=V.lerp(p0[1],p1[1],t)-Math.sin(t*PI)*sag,z=V.lerp(p0[2],p1[2],t),ph=i*.7+x;
    if(o.ketupat&&i%o.ketupat===1)b.add(kg,{vc:true,x:x,y:y-.62,z:z,s:.62,ry:ang,sway:[.09,0,ph]});
    else if(o.lamp&&i%o.lamp===1)P.lantern(c,x,y-.62,z,.95,o.th,.12,{c:o.lampC});
    else b.add(fg,{x:x,y:y,z:z,ry:ang,c:cols[i%cols.length],r:.85,sway:[.09,0,ph],hang:.02});}
};
P.crate=function(c,x,z,s,ry,col){var b=c.b,cl=col||0xc08a4e;c.d.shadow(x,z,s*.95,s*.95,.45);b.at(x,0,z,ry||0,s,function(){b.box(1,.9,1,0,.45,0,cl,{bev:.05,c2:V.shade(cl,-.25)});[[.47,0],[-.47,0]].forEach(function(p){b.box(.1,.98,1.06,p[0],.48,0,V.shade(cl,-.35),{bev:.03});});b.box(1.06,.12,1.06,0,.86,0,V.shade(cl,-.3),{bev:.03});b.box(1.06,.12,1.06,0,.08,0,V.shade(cl,-.35),{bev:.03});});};
P.jar=function(c,x,y,z,s,fill,lid){var b=c.b;b.at(x,y,z,0,s,function(){b.lathe([[0,0],[.26,0],[.3,.05],[.3,.42],[.24,.5],[0,.5]],0,0,0,0xe8f6ff,{seg:14,r:.12});for(var i=0;i<7;i++)b.ball(.1,Math.cos(i*.9)*.2,.1+(i%3)*.13,Math.sin(i*.9)*.2,fill,{ws:7,hs:5});b.cyl(.27,.27,.12,0,.55,0,lid||0xe5433f,{seg:14});b.ball(.06,0,.64,0,0xffd45a,{ws:8,hs:6});});};
P.chest=function(c,x,z,s,ry,th){
  var b=c.b;c.d.shadow(x,z,1.15*s,.9*s,.5);solid(x,z,.85*s);c.d.light(x,z,3,0xffcf5a,.22);
  b.at(x,0,z,ry,s,function(){var w=0x9a4f24,gd={m:.8,r:.28,bev:.03};b.box(1.5,.7,1,0,.35,0,w,{bev:.05,c2:0x6d3414});[-.6,0,.6].forEach(function(q){b.box(.13,.74,1.06,q,.36,0,0xffc93c,gd);});b.box(1.56,.12,1.06,0,.68,0,0xffc93c,gd);
    b.tilt(0,.72,-.5,-1.05,0,0,1,function(){b.add(G.lathe([[0,-.75],[.5,-.75],[.52,-.7],[.52,.7],[.5,.75],[0,.75]],18,0,PI),{rz:PI/2,x:0,y:0,z:.5,ry:0,c:w,r:.7});[-.6,0,.6].forEach(function(q){b.add(G.torus(.52,.05,6,14,PI),{x:q,y:0,z:.5,ry:PI/2,c:0xffc93c,m:.8,r:.28});});});
    b.box(.3,.3,.1,0,.52,.52,0xffe08a,gd);b.ball(.06,0,.5,.58,0x5a3010,{ws:8,hs:6});
    P.coins(b,0,.66,0,.62,16);b.ball(.13,.3,.92,.12,0xe5434f,{r:.12,e:.15,ws:7,hs:5});b.ball(.12,-.34,.9,.08,0x35b4e8,{r:.12,e:.15,ws:7,hs:5});});
};
P.coins=function(b,x,y,z,r,n){b.ball(1,x,y,z,0xffc02e,{sx:r,sy:r*.42,sz:r*.75,m:.75,r:.32});var R=V.rng(n*7+1);for(var i=0;i<n;i++){var a=R()*7,q=Math.sqrt(R())*r*.95;b.add(G.cyl(.14,.14,.045,8,0),{x:x+Math.cos(a)*q,y:y+Math.sqrt(Math.max(0,1-q*q/r/r))*r*.42+.02,z:z+Math.sin(a)*q*.75,rx:R()*1-.5,rz:R()*1-.5,c:i%3?0xffd24a:0xffe58a,m:.8,r:.26});}};
P.crystal=function(c,x,z,s,c1,c2,n,o){o=o||{};var b=c.b,R=V.rng(((x*31+z*17)|0)+5000);if(!o.fly){c.d.shadow(x,z,1.1*s,1.1*s,.4);if(!o.ns)solid(x,z,.8*s);c.d.light(x,z,3.6*s,c1,.26);}
  for(var i=0;i<n;i++){var a=i/n*PI*2+R(),t=i===0?0:.32+R()*.25,h=(i===0?2.6:1.1+R()*1.0)*s,q=i===0?0:(.35+R()*.25)*s,r=(i===0?.42:.24+R()*.08)*s;
    b.add(crysGeo(),{x:x+Math.cos(a)*q,y:(o.y||0),z:z+Math.sin(a)*q,rz:-Math.cos(a)*t,rx:Math.sin(a)*t,sx:r,sy:h,sz:r,c:c1,c2:c2,e:o.e==null?.5:o.e,r:.12,m:.1,sway:o.fly?[0,.35,o.fly]:null});}
  if(!o.fly)c.d.halo(x,1.2*s,z,4*s,c1,.3);};
var _cr=null;function crysGeo(){if(_cr)return _cr;var g=new T.CylinderGeometry(1,.8,.72,6,1).toNonIndexed(),g2=new T.ConeGeometry(1,.28,6,1).toNonIndexed();g.translate(0,.36,0);g2.translate(0,.86,0);g=T.BufferGeometryUtils.mergeGeometries([g,g2]);g.computeVertexNormals();return (_cr=g);}
P.column=function(c,x,z,h,s,th,o){o=o||{};var b=c.b;c.d.shadow(x,z,1.25*s,1.25*s,.45);if(!o.ns)solid(x,z,.8*s);
  b.at(x,0,z,0,[s,1,s],function(){b.box(1.5,.35,1.5,0,.17,0,th.plinth,{bev:.08});b.lathe([[.0,.3],[.66,.3],[.7,.45],[.62,.62],[.5,.72],[.47,h*.5],[.44,h-.8],[.52,h-.7],[.56,h-.55],[.5,h-.45],[.68,h-.12],[.7,h],[0,h]],0,0,0,th.wall,{seg:16,c2:th.wallD,r:.55});
    b.torus(.52,.07,0,.72,0,th.trim,{rx:PI/2,a:6,seg:18,m:.75,r:.3});b.torus(.55,.07,0,h-.62,0,th.trim,{rx:PI/2,a:6,seg:18,m:.75,r:.3});b.box(1.5,.24,1.5,0,h+.1,0,th.trim,{bev:.07,m:.6,r:.35});});
  if(o.ball)b.ball(.42*s,x,h+.55,z,th.trim,{m:.8,r:.25,ws:14,hs:10});};
P.brazier=function(c,x,z,s,th,flame){var b=c.b;c.d.shadow(x,z,.9*s,.9*s,.45);solid(x,z,.6*s);c.d.light(x,z,5,flame,.32);c.d.halo(x,2.0*s,z,5.4*s,flame,.6);
  b.lathe([[0,0],[.5,0],[.5,.14],[.26,.3],[.16,.7],[.18,1.0],[.34,1.18],[.62,1.42],[.7,1.62],[.6,1.62],[.3,1.42],[0,1.38]],x,0,z,th.trim,{seg:16,s:s,m:.75,r:.32});
  [[0,1.95,.36,.95],[.18,1.8,.24,.62],[-.2,1.82,.24,.66],[.02,1.8,-.2,.6]].forEach(function(f,i){b.add(G.lathe([[0,-.35],[.3,-.3],[.42,-.05],[.3,.3],[.1,.62],[0,.85]],8),{x:x+f[0]*s,y:f[1]*s,z:z+(i===3?-.15:.05*i)*s,sx:f[2]*1.35*s,sy:f[3]*.8*s,sz:f[2]*1.35*s,c:i?flame:0xfff1b0,c2:i?0xff5a1e:flame,e:1.35,r:.6,sway:[.06,.05,x*3+i*2]});});};
P.stall=function(c,x,z,ry,a1,a2,goods){
  var b=c.b;c.d.shadow(x,z,3.1,2.0,.42,ry);[-1.1,0,1.1].forEach(function(q){solid(x+Math.cos(ry)*q*1.2,z-Math.sin(ry)*q*1.2,1.05);});
  b.at(x,0,z,ry,1,function(){
    [[-1.9,.85],[1.9,.85],[-1.9,-.85],[1.9,-.85]].forEach(function(p){b.cyl(.085,.1,p[1]>0?2.75:3.25,p[0],p[1]>0?1.37:1.62,p[1],0xa9672f,{seg:8,c2:0x7a4720});});
    b.box(4.0,.95,1.3,0,.48,.25,0xc98a4b,{bev:.06,c2:0x94592a});for(var i=0;i<7;i++)b.box(.5,.72,.06,-1.68+i*.56,.48,.92,i%2?a1:a2,{bev:.03});b.box(4.2,.14,1.5,0,1.0,.25,0xe9b878,{bev:.05});
    for(i=0;i<8;i++){var cx=-1.96+i*.56;b.tilt(cx,3.02,.02,.24,0,0,1,function(){b.box(.56,.1,2.5,0,0,0,i%2?a1:a2,{bev:.03,r:.85});});b.add(G.cyl(.28,.28,.09,10,.02),{x:cx,y:2.7,z:1.24,rx:PI/2,c:i%2?a1:a2,r:.85});}
    b.box(4.7,.16,.16,0,3.32,-1.15,0xa9672f,{bev:.05});
    goods(b,c);});
};
function goodsKue(b){[[-1.5,0xf2b45c,0xe5433f],[-.9,0xf7e2b0,0x35b556],[-.3,0xc9803a,0x3a78d8],[.3,0xf2b45c,0xffc02e]].forEach(function(j){P.jar({b:b},j[0],1.06,.3,.95,j[1],j[2]);});b.add(V.itemGeo('nastar'),{vc:true,x:1.2,y:1.5,z:.35,s:.75});}
function goodsKetupat(b){for(var i=0;i<4;i++)b.add(mini('ketupat'),{vc:true,x:-1.45+i*.95,y:2.05,z:.95,s:.62,ry:.2*i,sway:[.05,0,i]});b.box(1.3,.3,.8,-.9,1.2,.3,0xd9a55c,{bev:.08});for(i=0;i<5;i++)b.add(mini('ketupat'),{vc:true,x:-1.35+i*.24,y:1.42,z:.3+(i%2)*.16,s:.34,rz:1.2,ry:i});b.add(V.itemGeo('giftbox'),{vc:true,x:.7,y:1.42,z:.3,s:.62,ry:.4});b.add(V.itemGeo('thr'),{vc:true,x:1.45,y:1.45,z:.4,s:.5,ry:-.3});}
function goodsLampu(b){['lantern','lantern','lantern'].forEach(function(k,i){b.add(mini('lantern'),{vc:true,x:-1.35+i*1.0,y:1.62,z:.3,s:.78,ry:i});});for(var i=0;i<3;i++)b.add(mini('lantern'),{vc:true,x:-1.1+i*1.1,y:2.05,z:1.05,s:.46,sway:[.05,0,i*2]});b.add(V.itemGeo('crescent','celestial'),{vc:true,x:1.5,y:1.62,z:.35,s:.55});}
P.saung=function(c,x,z,ry){var b=c.b;c.d.shadow(x,z,3.4,3.0,.5,ry);solid(x,z,2.25);b.at(x,0,z,ry,1,function(){
  [[-1.7,1.4],[1.7,1.4],[-1.7,-1.4],[1.7,-1.4]].forEach(function(p){b.cyl(.13,.14,3.1,p[0],1.55,p[1],0xd9b25e,{seg:8,c2:0xa67c34});[.8,1.6,2.4].forEach(function(y){b.torus(.14,.025,p[0],y,p[1],0x9a7330,{rx:PI/2,a:5,seg:10});});});
  b.box(4.0,.22,3.4,0,.75,0,0xc98a4b,{bev:.06,c2:0x94592a});for(var i=0;i<6;i++)b.box(.58,.05,3.3,-1.6+i*.64,.88,0,i%2?0xdba564:0xd0954f,{bev:.02});b.box(1.7,.08,1.7,0,.93,0,0xe5433f,{bev:.03});b.box(1.4,.09,1.4,0,.94,0,0xffd76a,{bev:.03});b.box(1.0,.1,1.0,0,.95,0,0x35a852,{bev:.03});
  for(i=0;i<3;i++){var w=5.4-i*1.45,h=.62,y=3.15+i*.52;b.add(roofGeo(),{y:y,sx:w,sy:h+.42,sz:w*.86,c:i%2?0xd9a94e:0xc7923a,c2:0x8a5f22,r:.95});}b.ball(.2,0,5.2,0,0xffc93c,{m:.7,r:.3});
  b.add(V.itemGeo('nastar'),{vc:true,x:0,y:1.38,z:0,s:.75});});P.lantern(c,x,2.6,z,.95,TH[1],.35);};
var _rf=null;function roofGeo(){if(_rf)return _rf;var g=new T.CylinderGeometry(.18,.72,1,4,1).toNonIndexed();g.rotateY(PI/4);g.translate(0,.3,0);g.computeVertexNormals();return (_rf=g);}
P.house=function(c,x,z,ry,s,wall,roof){var b=c.b;b.at(x,0,z,ry,s,function(){b.box(5,3,4,0,1.5,0,wall,{bev:.1,c2:V.shade(wall,-.2)});b.box(5.2,.4,4.2,0,.2,0,0x9a6a3c,{bev:.05});b.add(roofGeo(),{y:3.35,sx:7.4,sy:2.4,sz:6.2,c:roof,c2:V.shade(roof,-.35),r:.85});b.box(1.0,1.9,.14,0,1.15,2.02,0x7a4a26,{bev:.04});[[-1.55],[1.55]].forEach(function(p){b.box(1.0,.95,.14,p[0],1.65,2.02,0xffffff,{bev:.04});b.box(.8,.75,.16,p[0],1.65,2.03,0xffdf8a,{bev:.03,e:.5});});b.box(1.8,.14,1.2,0,2.55,2.5,roof,{bev:.04,rx:.2});});};
P.hill=function(c,x,z,rx,h,rz,c1,c2){c.b.add(G.ball(18,9),{x:x,y:-h*.12,z:z,sx:rx,sy:h,sz:rz,c:c1,c2:c2,r:1});};

/* ============ Arsitektur ============ */
function onion(b,x,y,z,r,th,o){o=o||{};b.lathe([[r*.78,0],[r*.86,r*.05],[r*.98,r*.3],[r,r*.55],[r*.86,r*.9],[r*.55,r*1.2],[r*.24,r*1.42],[r*.08,r*1.6],[0,r*1.66]],x,y,z,th.dome,{seg:o.seg||20,c2:th.domeD,r:.35,m:o.m||.1});b.torus(r*.82,r*.09,x,y+r*.04,z,th.trim,{rx:PI/2,a:6,seg:o.seg||20,m:.7,r:.3});b.cyl(r*.03+.02,r*.05+.02,r*.4,x,y+r*1.78,z,th.trim,{seg:6,m:.8,r:.28});b.add(G.crescent(r*.24,r*.12,9),{x:x,y:y+r*2.18,z:z,rz:.72,c:0xffd45a,m:.6,r:.28,e:.25});}
function wallRun(c,th,x0,z0,x1,z1,h,o){
  /* dinding berpanel lengkung kubah + mahkota merlon; dipakai semua sekat & pagar */
  o=o||{};var L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/(o.bay||5.6))),w=L/n,ry=-Math.atan2(z1-z0,x1-x0),b=c.b;
  c.d.shadow((x0+x1)/2,(z0+z1)/2,L/2+1,1.9,.5,ry);
  var A1=archF(w*.46,h*.7,5),A2=arch(w*.56,h*.79,.1,5),ME=arch(.86,1.0,.55,4);
  b.at((x0+x1)/2,0,(z0+z1)/2,ry,1,function(){
    b.box(L,.55,1.35,0,.27,0,th.plinth,{bev:.08,r:.8});b.box(L,h-.4,.95,0,h/2+.2,0,th.wall,{bev:.04,c2:th.wallD,r:.85});b.box(L,.3,1.35,0,h+.05,0,th.trim,{bev:.08,r:.45,m:.3});
    for(var i=0;i<n;i++){var x=-L/2+(i+.5)*w;
      [1,-1].forEach(function(s){if(o.one&&s!==o.one)return;b.add(A2,{x:x,y:h*.44,z:s*.49,c:th.trim,r:.45,m:.3,ns:1});b.add(A1,{x:x,y:h*.42,z:s*.552,ry:s>0?0:PI,c:th.niche,c2:th.nicheD,r:.7,ns:1});b.add(starF(8,.32,.22),{x:x,y:h*.46,z:s*.57,ry:s>0?0:PI,c:th.trim,m:.4,r:.35,e:.15,ns:1});});
      b.add(ME,{x:x-w*.25,y:h+.62,z:0,c:th.wall,c2:th.wallD});b.add(ME,{x:x+w*.25,y:h+.62,z:0,c:th.wall,c2:th.wallD});}
    for(i=0;i<=n;i++){x=-L/2+i*w;b.box(.62,h+.35,1.3,x,(h+.35)/2,0,th.wallD,{bev:.08,r:.8});b.box(.82,.22,1.5,x,h+.42,0,th.trim,{bev:.06,m:.35,r:.42});if(!o.noBall)b.ball(.27,x,h+.76,0,th.dome,{r:.3,ws:10,hs:6,ns:1});}
  });
  if(o.lamps)for(var i=0;i<=n;i+=o.lamps){var t=i/n,px=V.lerp(x0,x1,t),pz=V.lerp(z0,z1,t),nx=Math.sin(ry),nz=Math.cos(ry);[1,-1].forEach(function(s){if(o.one&&s!==o.one)return;P.lantern(c,px+nx*s*.95,h*.62,pz+nz*s*.95,.95,th,.1,{still:true});c.d.light(px+nx*s*1.6,pz+nz*s*1.6,2.6,th.light,.2);});}
}
function archCurve(hw,y0,y1,n){var p=[];for(var i=0;i<=n;i++){var t=i/n*2-1,s=Math.sign(t)||1,a=Math.abs(t);p.push([t*hw,y0+(y1-y0)*Math.pow(1-Math.pow(a,2.1),.62)]);}return p;}
function gate(c,th,z,gap,o){
  /* gerbang besar: dua menara berkubah + lengkung runcing + papan nama */
  o=o||{};var b=c.b,tx=gap+1.15,h=o.h||8.2,ap=o.apex||8.1,top=ap+2.15,sp=3.9,k=1;
  [1,-1].forEach(function(s){
    c.d.shadow(s*tx,z,2.1,2.1,.5);solid(s*tx,z,1.35);
    b.box(2.7,.7,2.7,s*tx,.35,z,th.plinth,{bev:.12});b.box(2.2,h,2.2,s*tx,h/2+.5,z,th.wall,{bev:.14,c2:th.wallD,r:.8});[2.2,h-.3].forEach(function(y){b.box(2.5,.3,2.5,s*tx,y,z,th.trim,{bev:.08,m:.4,r:.4});});
    [1,-1].forEach(function(f){b.add(arch(1.25,2.9,.16,7),{x:s*tx,y:4.6,z:z+f*1.12,c:th.trim,m:.35,r:.42});b.add(archF(.98,2.55,7),{x:s*tx,y:4.55,z:z+f*1.21,ry:f>0?0:PI,c:th.niche,c2:th.nicheD});});
    b.box(2.8,.42,2.8,s*tx,h+.68,z,th.wallD,{bev:.1});for(var i=0;i<8;i++){var a=i/8*PI*2+PI/8;b.cyl(.09,.1,1.0,s*tx+Math.cos(a)*1.0,h+1.35,z+Math.sin(a)*1.0,th.wall,{seg:6});}b.cyl(1.25,1.25,.25,s*tx,h+1.95,z,th.trim,{seg:18,m:.4,r:.4});onion(b,s*tx,h+2.05,z,1.22,th);
    P.lantern(c,s*(gap-.55),3.5,z+1.3,1.25,th,.9);P.lantern(c,s*(gap-.55),3.5,z-1.3,1.25,th,.9);c.d.light(s*(gap-.6),z+1.6,3.2,th.light,.25);
  });
  var cv=archCurve(gap+.1,sp,ap,26),poly=cv.slice();poly.push([gap+.1,top],[-gap-.1,top]);
  b.add(G.extrude(poly,1.5,0),{z:z,c:th.wall,c2:th.wallD,r:.8});
  [1,-1].forEach(function(f){b.tube(cv.map(function(p){return [p[0],p[1]-.02,z+f*.78];}),.17,th.trim,{seg:32,rs:6,m:.5,r:.35});b.tube(cv.map(function(p){return [p[0]*.968,p[1]-.2,z+f*.7];}),.06,th.glow,{seg:30,rs:5,e:1.1,r:.4,ns:1});
    [1,-1].forEach(function(s){b.add(G.star(8,.52,.36,.1,.03),{x:s*(gap-1.15),y:top-.85,z:z+f*.8,c:th.trim,m:.5,r:.35});b.ball(.18,s*(gap-1.15),top-.85,z+f*.88,th.glow,{e:.9});});});
  b.box(gap*2+.4,.42,1.95,0,top+.1,z,th.trim,{bev:.1,m:.4,r:.4});var m=Math.round(gap*2/1.35);for(var i=0;i<m;i++)if(Math.abs(i-(m-1)/2)>1.6)b.add(arch(.95,1.05,.6,5),{x:(i-(m-1)/2)*(gap*2/m),y:top+.8,z:z,c:th.wall,c2:th.wallD});
  onion(b,0,top+.25,z,1.05,th);
  return {apex:ap,spring:sp,top:top};
}
/* papan nama 3D: tekstur kanvas di dalam bingkai tebal */
/* Papan kayu bergaris serat; tepi bawahnya warna ruangan (dipakai papan gerbang & papan nama penjaga) */
V.plank=function(c,w,h,ac){
  var R=V.rng(Math.round(w*3+h)),i;c.fillStyle='#2a1208';c.fillRect(0,0,w,h);var n=h>200?3:2,ph=(h-12)/n;
  for(i=0;i<n;i++){var y=6+i*ph;c.fillStyle=['#74401d','#6a3819','#7a4521'][i%3];c.fillRect(6,y,w-12,ph-4);c.fillStyle='#96592e';c.fillRect(6,y,w-12,Math.max(3,h*.018));c.fillStyle='#4a220f';c.fillRect(6,y+ph-4-h*.02,w-12,h*.02);
    c.strokeStyle='rgba(60,26,10,.55)';c.lineWidth=Math.max(2,h*.012);for(var k=0;k<3;k++){var yy=y+ph*(.25+k*.22+R()*.06);c.beginPath();c.moveTo(6,yy);c.bezierCurveTo(w*.3,yy+R()*14-7,w*.65,yy+R()*14-7,w-6,yy+R()*8-4);c.stroke();}}
  c.fillStyle=ac;c.fillRect(6,h-6-h*.05,w-12,h*.05);[[.022,.12],[.978,.12],[.022,.84],[.978,.84]].forEach(function(q){c.fillStyle='#5a360c';c.beginPath();c.arc(w*q[0],h*q[1],h*.045,0,7);c.fill();c.fillStyle='#ffdf8f';c.beginPath();c.arc(w*q[0],h*q[1]-h*.008,h*.03,0,7);c.fill();});
};
function drawSign(cv,o){var c=cv.getContext('2d'),w=cv.width,h=cv.height;c.clearRect(0,0,w,h);V.plank(c,w,h,o.accent||'#ffc02e');
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  function tx(t,x,y,px,fill,mw,st,f){f=f||'"Titan One", Poppins, sans-serif';var wt=f[0]==='P'?'700 ':'';c.font=wt+px+'px '+f;while(c.measureText(t).width>mw&&px>20){px-=3;c.font=wt+px+'px '+f;}if(st){if(f[0]==='P'){c.fillStyle=st;c.fillText(t,x,y+px*.075);}else{c.lineWidth=px*.24;c.strokeStyle=st;c.strokeText(t,x,y+px*.09);c.strokeText(t,x,y);}}c.fillStyle=fill;c.fillText(t,x,y);}
  tx(o.title,w/2,h*(o.sub?.33:.5),h*(o.sub?.35:.47),'#fff3cf',w-120,'#2a1208');
  /* dua label kain miring di bawah nama */
  function label(x,bw,f,t){var y=h*.6,q=h*.27;c.fillStyle='#2a1208';c.beginPath();c.moveTo(x-4,y-3);c.lineTo(x+bw+4,y-6);c.lineTo(x+bw-10,y+q*.5);c.lineTo(x+bw+4,y+q+5);c.lineTo(x-4,y+q+4);c.lineTo(x+10,y+q*.5);c.fill();c.fillStyle=f;c.beginPath();c.moveTo(x+3,y+2);c.lineTo(x+bw-3,y-1);c.lineTo(x+bw-16,y+q*.5);c.lineTo(x+bw-3,y+q);c.lineTo(x+3,y+q-1);c.lineTo(x+16,y+q*.5);c.fill();tx(t,x+bw/2,y+q*.54,h*.15,'#ffffff',bw-56,'rgba(30,10,4,.6)','Poppins, sans-serif');}
  if(o.sub){label(w*.055,w*.43,o.accent,o.sub);label(w*.515,w*.43,o.locked?'#b8332a':(o.locked===false?'#2f8a4a':'#c77f14'),o.state);}
}
function sign(par,x,y,z,w,h,o){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=Math.round(1024*h/w);drawSign(cv,o);var tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
  var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,fog:true}));m.position.set(x,y,z);if(o.ry)m.rotation.y=o.ry;par.add(m);
  var S={mesh:m,o:o,h:h,a:1,gate:y>7,redraw:function(n){for(var k in n)o[k]=n[k];drawSign(cv,o);tx.needsUpdate=true;}};signs.push(S);return S;
}
var signs=[],signV=new T.Vector3(),blankTx=null;
/* Di HP, papan nama gerbang yang lewat di belakang HUD dikosongkan tulisannya supaya tidak bertumpuk.
   top = batas bawah HUD dalam piksel; 0 = semua tulisan tampil. */
V.fadeSigns=function(cam,top,dt,layar){
  /* papan nama penjaga memudar kalau penjaganya terlalu dekat dengan kamera */
  (V.tags||[]).forEach(function(t){t.getWorldPosition(signV);var o=V.clamp((signV.distanceTo(cam.position)-7)/4,0,1);t.material.opacity=o;if(o<.02)t.visible=false;});
  for(var i=0;i<signs.length;i++){var s=signs[i],m=s.mesh,to=1;if(!s.gate)continue;
    if(top){m.getWorldPosition(signV);signV.y-=s.h*.5;signV.project(cam);if(signV.z<1&&(.5-signV.y*.5)*layar<top+34)to=0;}
    if(s.a===to)continue;s.a=Math.abs(s.a-to)<.02?to:V.damp(s.a,to,12,dt);m.material.opacity=s.a;
    if(!s.blank){if(!blankTx){blankTx=new T.CanvasTexture(V.canvas(1024,244,function(c,w,h){V.plank(c,w,h,'#ffc02e');}));blankTx.colorSpace=T.SRGBColorSpace;}
      s.blank=new T.Mesh(m.geometry,new T.MeshBasicMaterial({map:blankTx,transparent:true,fog:true}));s.blank.position.set(0,0,-.02);m.add(s.blank);}
    s.blank.visible=s.a<1;}
};
function signFrame(b,x,y,z,w,h,th,ry){b.at(x,y,z,ry||0,1,function(){b.box(w+.55,h+.55,.3,0,0,-.2,th.trim,{bev:.14,m:.45,r:.35});b.box(w+.16,h+.16,.32,0,0,-.17,0x141a38,{bev:.08,r:.8});[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(p){b.ball(.2,p[0]*(w/2+.16),p[1]*(h/2+.16),.0,th.dome,{r:.3,ws:10,hs:8});});});}

/* ============ ZONA AMAN ============ */
function buildSafe(par){
  var c=new Chunk(par,12,40),b=c.b,th=TH[0],d=c.d,i;
  floor(c.g,TX.grass(),0,46,240,68,13,0,{sub:true});
  floor(c.g,TX.plaza(),0,21.6,40,19.2,4.8,.03,{r:.7,oz:2.4});
  floor(c.g,TX.rug('#1c8f86','#0f625f','#ffd36a'),0,20.5,5.4,20,5.4,.055,{center:true,tileZ:5.4});
  /* tepi plaza */
  [[0,31.4,40.8,.7],[-20.3,21.6,.7,20],[20.3,21.6,.7,20]].forEach(function(e){b.box(e[2],.22,e[3],e[0],.08,e[1],0xffe3a6,{bev:.07});});
  /* pagar & gerbang utama */
  gate(c,th,12,6.8,{apex:8.6});wallRun(c,th,-47.5,12,-9.4,12,3.4,{lamps:2});wallRun(c,th,9.4,12,47.5,12,3.4,{lamps:2});
  wallRun(c,th,-47.8,12.4,-47.8,33,2.6,{bay:5});wallRun(c,th,47.8,33,47.8,12.4,2.6,{bay:5});wallRun(c,th,-47.5,33,-8.5,33,1.5,{bay:4.8});wallRun(c,th,8.5,33,47.5,33,1.5,{bay:4.8});
  signFrame(b,0,9.75,13.0,7.6,1.45,th);sign(c.g,0,9.75,13.06,7.6,1.45,{title:'STEAL THE LEBARAN',bg:'#0f6f69'});
  signFrame(b,0,9.75,11.0,7.6,1.45,th,PI);sign(c.g,0,9.75,10.94,7.6,1.45,{title:'ZONA AMAN',bg:'#12a08f',ry:PI});
  /* tirai cahaya pembatas aman */
  var cur=new T.Mesh(new T.PlaneGeometry(13.4,3.2),V.energy(1,0x35ffd6,0xd8fff4,{h:3.2}));cur.geometry.translate(0,1.6,0);cur.position.set(0,.02,12);cur.renderOrder=4;c.g.add(cur);d.light(0,12,7.5,0x35ffd6,.22);
  b=c.props();
  /* tiang lampu + rentengan */
  [[-19,14.2],[19,14.2],[-19,29.6],[19,29.6]].forEach(function(p){P.post(c,p[0],p[1],6.4,th,[1,-1],{pole:0x1f6f73});});
  var fl=[0xe5433f,0xffc02e,0x35b556,0x35a4f0,0xff8a2a];P.flag(c,[-19,6.6,14.2],[-19,6.6,29.6],1.3,fl,13,{ketupat:3});P.flag(c,[19,6.6,14.2],[19,6.6,29.6],1.3,fl,13,{ketupat:3});
  P.flag(c,[-46,5.4,14],[-19,6.6,14.2],1.7,fl,18,{lamp:4,th:th});P.flag(c,[46,5.4,14],[19,6.6,14.2],1.7,fl,18,{lamp:4,th:th});
  /* etalase koleksi: panggung setengah lingkaran */
  d.shadow(-13.4,20.6,5.4,5.4,.4);b.cyl(4.7,4.9,.22,-13.4,.11,20.6,0xffe9bd,{seg:40,bev:.06});b.cyl(4.2,4.25,.14,-13.4,.27,20.6,0x23a79a,{seg:40,bev:.04});b.torus(4.22,.07,-13.4,.33,20.6,0xffc93c,{rx:PI/2,a:6,seg:44,m:.6,r:.35});b.add(G.star(8,2.1,1.5,.05,.01),{x:-13.4,y:.35,z:20.6,rx:PI/2,c:0xffd76a,r:.6});b.add(G.star(8,1.5,1.1,.05,.01),{x:-13.4,y:.37,z:20.6,rx:PI/2,c:0x1c8f86,r:.6});
  W.standPos=[[-13.4,20.6,1.25],[-15.4,17.9,1],[-16.7,20.7,1],[-15.4,23.4,1],[-11.4,17.6,1]];
  W.standPos.forEach(function(p){solid(p[0],p[1],.75*p[2]);});
  signFrame(b,-13.4,4.4,16.0,4.6,.95,th);sign(c.g,-13.4,4.4,16.06,4.6,.95,{title:'ETALASE KOLEKSI',bg:'#1d2650'});[-1,1].forEach(function(s){b.cyl(.1,.12,4.0,-13.4+s*2.2,2.0,15.8,0xa9672f,{seg:8});});
  /* air mancur */
  var fx=13.4,fz=20.6;d.shadow(fx,fz,4.6,4.6,.45);solid(fx,fz,3.1);
  b.lathe([[0,0],[3.1,0],[3.2,.12],[3.1,.3],[3.0,.62],[3.15,.72],[3.1,.86],[2.7,.86],[2.62,.72],[2.62,.35],[0,.35]],fx,0,fz,0xfff0d2,{seg:8,c2:0xe3c691,r:.7});b.lathe([[0,.3],[.5,.3],[.34,.6],[.26,1.2],[.34,1.42],[1.25,1.72],[1.3,1.86],[1.15,1.86],[.3,1.66],[0,1.66]],fx,0,fz,0x2fb3a5,{seg:20,r:.4});b.lathe([[0,1.6],[.2,1.6],[.15,2.2],[.24,2.34],[.66,2.52],[.68,2.62],[.56,2.62],[.1,2.5],[0,2.5]],fx,0,fz,0xffc93c,{seg:16,m:.6,r:.35});b.add(G.crescent(.42,.16),{x:fx,y:3.15,z:fz,rz:.7,c:0xffd45a,m:.6,r:.28,e:.2});
  for(i=0;i<8;i++){var a=i/8*PI*2;b.add(G.star(8,.24,.16,.05,.01),{x:fx+Math.cos(a+PI/8)*2.86,y:.5,z:fz+Math.sin(a+PI/8)*2.86,ry:-a-PI/8+PI/2,c:0x23a79a});b.tube([[fx+Math.cos(a)*1.2,1.86,fz+Math.sin(a)*1.2],[fx+Math.cos(a)*1.7,1.72,fz+Math.sin(a)*1.7],[fx+Math.cos(a)*2.05,.7,fz+Math.sin(a)*2.05]],.055,0xd8f7ff,{seg:8,rs:5,e:.35,r:.1,sway:[.03,.02,i]});}
  var wat=new T.Mesh(new T.CircleGeometry(2.7,24),V.energy(3,0x2f9fe0,0xbdf1ff));wat.geometry.rotateX(-PI/2);wat.position.set(fx,.74,fz);c.g.add(wat);var wat2=new T.Mesh(new T.CircleGeometry(1.18,20),wat.material);wat2.geometry.rotateX(-PI/2);wat2.position.set(fx,1.8,fz);c.g.add(wat2);
  /* lapak & taman sisi */
  P.stall(c,-29,17.2,.12,0xe5433f,0xfff3d9,goodsKue);P.stall(c,29,17.2,-.12,0x35a852,0xfff3d9,goodsKetupat);
  P.stall(c,-34.5,27.5,1.25,0xff8a2a,0xfff3d9,goodsKetupat);P.stall(c,34.5,27.5,-1.25,0x8a4de8,0xfff3d9,goodsLampu);
  [[-24,28.2,1],[24,28.4,1.05],[-42,17.6,1.1],[42,17.4,1.05],[-41,29,.95],[41,29.4,1]].forEach(function(p,k){if(k%2)P.palm(c,p[0],p[1],p[2]*.95,null,k);else P.tree(c,p[0],p[1],p[2]*1.1,0x8ddc62,0x3a9440);});
  [[-23,14.6],[23,14.6],[-37,14.4],[37,14.4],[-25,31.4],[25,31.4],[-12.5,31.9],[12.5,31.9]].forEach(function(p,k){P.bush(c,p[0],p[1],.95,0x77cf57,0x378f3d,[[0xffffff,0xff9ac0],[0xffd84a,0xffffff],[0xff7f6a,0xffd84a]][k%3]);});
  [[-30,23.5,2],[30,23.5,2],[-23.5,21,1.3],[23.5,21,1.3]].forEach(function(p){P.flowers(c,p[0],p[1],p[2],9,[0xffffff,0xff8fb4,0xffd84a,0xff7f4a]);});
  P.crate(c,-24.8,18.4,.9,.4);P.crate(c,25,18.6,.95,-.3);b.add(V.itemGeo('bedug'),{vc:true,x:0,y:1.35,z:29.7,s:1.9});solid(0,29.7,1.3);d.shadow(0,29.7,1.9,1.2,.5);
  b=c.b=c.big;
  /* masjid besar di selatan */
  var mz=56,w=0xfff4e0,wd=0xe9d2a6;
  floor(c.g,TX.plaza(),0,40,17,14.5,4.8,.035,{r:.7});for(i=0;i<4;i++)b.box(22-i*1.2,.4,8-i*1.1,0,.2+i*.4,mz-7.5+i*.55,i%2?0xfff0d2:0xf5dfb4,{bev:.06});
  b.box(34,9,14,0,4.5+1.2,mz+2,w,{bev:.3,c2:wd});b.box(35,.7,15,0,10.4,mz+2,th.trim,{bev:.2,m:.35,r:.4});b.box(14,11,4,0,5.5+1.2,mz-5.6,w,{bev:.3,c2:wd});b.box(14.8,.6,4.8,0,12.4,mz-5.6,th.trim,{bev:.2,m:.35,r:.4});
  b.add(V.archGeo(7.2,9.4,.4),{x:0,y:5.9,z:mz-7.65,c:th.trim,m:.4,r:.4,ry:PI});b.add(V.archGeo(6.2,8.6,.5),{x:0,y:5.6,z:mz-7.7,c:0x1b8f86,c2:0x0f5f5c,ry:PI});b.add(V.archGeo(3.2,5.6,.6),{x:0,y:4.1,z:mz-7.8,c:0x8a5426,c2:0x5c3616,ry:PI});b.add(G.star(8,1.0,.72,.2,.05),{x:0,y:8.0,z:mz-8.0,c:0xffd45a,m:.5,r:.3,e:.2});
  for(i=0;i<8;i++){var ax=(i<4?-1:1)*(8.8+(i%4)*2.15);b.add(arch(1.5,4.8,.3,7),{x:ax,y:5.2,z:mz-5.05,c:th.trim,m:.35,r:.4,ry:PI});b.add(arch(1.15,4.3,.35,7),{x:ax,y:5.1,z:mz-5.1,c:0xffd98a,c2:0xffb84a,e:.45,ry:PI});}
  b.cyl(6.6,6.9,2.2,0,11.6,mz+2,w,{seg:32,bev:.1});for(i=0;i<16;i++){a=i/16*PI*2;b.add(archF(.9,1.5,5),{x:Math.sin(a)*6.72,y:11.6,z:mz+2+Math.cos(a)*6.72,ry:a,c:0xffd98a,e:.45});}
  onion(b,0,12.7,mz+2,6.8,th,{seg:36});[-12.5,12.5].forEach(function(x){b.cyl(2.5,2.6,1,x,11.2,mz+1,w,{seg:20});onion(b,x,11.6,mz+1,2.6,th,{seg:22});});onion(b,0,12.6,mz-5.6,1.7,th);
  [-21,21].forEach(function(x){b.box(4,2,4,x,1,mz-3,th.plinth,{bev:.2});b.cyl(1.35,1.6,14,x,8.5,mz-3,w,{seg:16,c2:wd});b.cyl(2.1,1.6,.9,x,15.4,mz-3,th.trim,{seg:18,m:.35,r:.4});b.cyl(1.0,1.1,3.4,x,17.4,mz-3,w,{seg:14});b.cyl(1.6,1.2,.6,x,19,mz-3,th.trim,{seg:16,m:.35,r:.4});onion(b,x,19.3,mz-3,1.4,th,{seg:18});for(var k=0;k<3;k++)b.torus(1.55-k*.07,.12,x,4.5+k*3.6,mz-3,th.niche,{rx:PI/2,a:6,seg:18});});
  /* pemandangan luar */
  P.hill(c,-80,56,30,12,24,0x8fd86a,0x5cb24a);P.hill(c,82,60,32,14,26,0x86d264,0x54a945);P.hill(c,0,92,70,16,20,0x9ddf78,0x63b850);P.hill(c,-70,20,20,7,26,0x93da6e,0x5fb44c);P.hill(c,72,18,20,8,26,0x8cd668,0x59ae48);
  [[-58,18,.9,1,0xfff1d6,0xe0693a],[-60,34,1.2,1.1,0xd8f0ff,0x3a86c8],[58,20,-1,1,0xffe2c4,0xc8473a],[62,36,-1.3,1.15,0xe6f8d6,0x3da35a],[-38,48,.4,1.05,0xfff1d6,0xc8473a],[39,49,-.4,1.1,0xffe9f0,0xe0693a]].forEach(function(h){P.house(c,h[0],h[1],h[2],h[3],h[4],h[5]);});
  [[-52,27],[53,28],[-29,41],[29,42],[-49,42],[50,43],[-70,44],[70,46],[-14,38.5],[14,38.5],[-26,62],[27,63]].forEach(function(p,k){if(k%3===0)P.palm(c,p[0],p[1],1.2,null,k);else P.tree(c,p[0],p[1],1.25,k%2?0x8ddc62:0x6fc850,0x3a9440,true);});
  c.build();
}

/* ============ RUANGAN 1 — kampung hijau ============ */
function buildR1(par){
  var c=new Chunk(par,-18,12),b=c.b,d=c.d,th=TH[1],i;
  floor(c.g,TX.grass(),0,-3,97,30,12,0,{sub:true});floor(c.g,TX.stone(),0,-3,6,30,6,.03,{center:true});
  [1,-1].forEach(function(s){for(i=0;i<10;i++){var z=10.4-i*3;b.add(rockGeo(i&3),{x:s*3.35,y:.05,z:z,s:.34,sy:.7,ry:i,c:0xd9d2c4,c2:0xa39b8c,r:.95});if(i%2)P.tuft(c,s*3.8,z+.7,1.1);}});
  /* pagar bambu samping */
  [-47.4,47.4].forEach(function(x){for(i=0;i<31;i++){var h=2.3+((i*7)%5)*.14,z=11.4-i;b.cyl(.2,.22,h,x+(i%2)*.12,h/2,z,i%3?0xd9c25e:0xb9cf5a,{seg:7,c2:0x9a8236,bev:.05});}[.8,1.8].forEach(function(y){b.box(.16,.16,30,x+(x>0?-.25:.25),y,-3,0xa67c34,{bev:.04});});d.shadow(x,-3,1.4,16,.4);});
  sideScenery(c,-3,30,[0x8fd86a,0x5cb24a],0);b=c.props();
  /* dekor padat menempel dinding + beberapa titik tengah */
  P.saung(c,-21,-12.5,.35);P.tree(c,23.5,5.2,1.15,0x9be36c,0x3f9a42);P.tree(c,-38.5,6.5,1.25,0x8ddc62,0x37903c);P.tree(c,39.5,-13,1.2,0x9be36c,0x3f9a42);P.tree(c,-43,-13.6,1.1,0x8ddc62,0x37903c);P.palm(c,41.6,8.4,1.05,null,1);P.palm(c,-43.6,1.5,1.0,null,2);P.palm(c,18.5,-14.6,1.0,null,4);P.palm(c,-8.4,-14.8,.9,null,5);P.palm(c,43.4,-3,1.0,null,3);
  /* kebun ketupat: pohon janur bergantung ketupat */
  [[-15,8.3],[15.5,8.8],[31,-13.4]].forEach(function(p,k){d.shadow(p[0],p[1],1.4,1.4,.42);solid(p[0],p[1],.5);b.tube([[p[0],0,p[1]],[p[0]+.1,2.2,p[1]],[p[0]+.7,4.1,p[1]],[p[0]+1.9,4.4,p[1]+.1],[p[0]+2.6,3.6,p[1]+.1]],function(t){return V.lerp(.17,.05,t);},0xc9b44e,{seg:18,rs:7});[[.55,3.4],[1.25,3.55],[2.0,3.45],[2.6,2.9]].forEach(function(q,j){b.add(mini('ketupat'),{vc:true,x:p[0]+q[0],y:q[1],z:p[1]+.08,s:.62,ry:j*.5,sway:[.07,0,j+k]});});for(i=0;i<8;i++)b.add(leafGeo(1.1,.13,.9),{x:p[0]+.5+i*.28,y:4.15+Math.sin(i*.45)*.25,z:p[1],ry:i%2?1.4:-1.4,c:0xb9e05a,sway:[.05,.03,i]});});
  /* kolam teratai */
  var px=29,pz=-4.6;d.shadow(px,pz,3.4,2.7,.35);var pond=new T.Mesh(new T.CircleGeometry(1,26),V.energy(3,0x2fa6d8,0xaef0f5));pond.geometry.rotateX(-PI/2);pond.geometry.scale(2.7,1,2.0);pond.position.set(px,.09,pz);c.g.add(pond);for(i=0;i<15;i++){var a=i/15*PI*2;b.add(rockGeo(i&3),{x:px+Math.cos(a)*2.8,y:.1,z:pz+Math.sin(a)*2.1,s:.42+(i%3)*.08,sy:.7,ry:i,c:0xd9d2c4,c2:0x9d958a,r:.95});}
  [[-.9,.4],[.8,-.6],[.3,.9]].forEach(function(p){b.add(G.cyl(.42,.42,.04,14,.01),{x:px+p[0],y:.13,z:pz+p[1],c:0x4fae45});for(var j=0;j<6;j++)b.ball(1,px+p[0]+Math.cos(j*1.05)*.13,.25,pz+p[1]+Math.sin(j*1.05)*.13,0xff9ac0,{sx:.09,sy:.13,sz:.09,ws:7,hs:5});});solid(px,pz,2.5);
  /* gerobak & bedug */
  P.stall(c,34.5,-15.1,0,0xe5433f,0xfff3d9,goodsKue);b.add(V.itemGeo('bedug'),{vc:true,x:-31.5,y:1.5,z:8.8,s:2.0,ry:.3});solid(-31.5,8.8,1.5);d.shadow(-31.5,8.8,2,1.4,.5);
  [[-26,8.9],[-9.5,9.4],[9.5,9.4],[27,9],[35,8.8],[-34,-15.4],[-14,-15.6],[12.4,-15.4],[25.4,-15.6],[44.6,-9],[-45,8],[44.8,3.2],[-45,-7]].forEach(function(p,k){P.bush(c,p[0],p[1],.9+(k%3)*.12,0x7fd45a,0x3b933e,[[0xffffff,0xff9ac0],[0xffd84a,0xff8a4a],[0xff6f7f,0xffffff]][k%3]);});
  [[-26,-2,2.2],[18,-1,1.8],[-37,-4,2],[37,-8,1.8],[-6.5,-9,1.3],[7,3,1.4],[-19,3,1.7],[24,-9.5,1.5],[40,2,1.3]].forEach(function(p,k){P.flowers(c,p[0],p[1],p[2],10,[[0xffffff,0xffd84a],[0xff8fb4,0xffffff,0xff6f7f],[0xffb03a,0xffe27a]][k%3]);});
  var R=V.rng(9);for(i=0;i<56;i++){var tx=R()*88-44,tz=R()*27-16.4;if(Math.abs(tx)>4.4)P.tuft(c,tx,tz,.8+R()*.6,i%3?0x58b545:0x86d45a);}
  [[-6.5,6.5],[6.5,6.5],[-6.5,-6],[6.5,-6]].forEach(function(p){P.post(c,p[0],p[1],4.9,th,[p[0]>0?-1:1],{pole:0x8a5a30,pool:.1});});
  P.flag(c,[-6.5,5.0,6.5],[-6.5,5.0,-6],1.0,[0xe5433f,0xffc02e,0x35b556,0x35a4f0],11,{ketupat:4});P.flag(c,[6.5,5.0,6.5],[6.5,5.0,-6],1.0,[0x35a4f0,0xffc02e,0xe5433f,0x35b556],11,{ketupat:4});
  P.rock(c,-34.8,-9.2,.8,0xcfc8ba,0x8f887a);P.rock(c,10.5,-13.7,.7,0xcfc8ba,0x8f887a);P.crate(c,-27.4,10.2,.85,.3);P.crate(c,-28.4,9.4,.7,.9);
  c.build();
}
function sideScenery(c,cz,dp,hc,kind){
  var s,k;for(s=-1;s<=1;s+=2){c.b.add(new T.PlaneGeometry(90,dp),{x:s*93,y:-.05,z:cz,rx:-PI/2,c:hc[1],r:1});P.hill(c,s*78,cz+5,20,9+(s>0?2:0),17,hc[0],hc[1]);P.hill(c,s*104,cz-7,26,16,19,hc[0],hc[1]);
    if(kind===0){for(k=0;k<4;k++)P.tree(c,s*(53+(k*5)%9),cz-dp*.4+k*dp*.27,1.3+(k%2)*.3,k%2?0x8ddc62:0x73cb52,0x3a9440,true);P.house(c,s*66,cz+3,-s*1.4,1.15,[0xfff1d6,0xffe2c4][s>0?0:1],[0xc8473a,0x3a86c8][s>0?0:1]);}
    if(kind===1){for(k=0;k<3;k++)minaret(c,s*(56+k*7),cz-10+k*9.5,1+(k%2)*.35,TH[2]);}
    if(kind===2){for(k=0;k<3;k++)minaret(c,s*(56+k*8),cz-10+k*9.5,1.15+(k%2)*.3,TH[3]);for(k=0;k<3;k++)P.palm(c,s*(52.5+k*2),cz+9-k*8.5,1.3,0x8fae3a,k);}}
}
function minaret(c,x,z,s,th){var b=c.b;b.at(x,0,z,0,s,function(){b.box(3.4,1.6,3.4,0,.8,0,th.plinth,{bev:.15});b.cyl(1.0,1.25,10,0,6.4,0,th.wall,{seg:14,c2:th.wallD});b.cyl(1.7,1.2,.8,0,11.6,0,th.trim,{seg:14,m:.35,r:.4});b.cyl(.8,.9,2.4,0,13.0,0,th.wall,{seg:12});onion(b,0,14.2,0,1.2,th,{seg:16});for(var k=0;k<3;k++)b.add(archF(.6,1.6,5),{x:0,y:3.6+k*2.7,z:1.2-k*.06,c:th.light,e:.7});});}

/* ============ RUANGAN 2 — pasar malam lentera biru ============ */
function buildR2(par){
  var c=new Chunk(par,-48,-18),b=c.b,d=c.d,th=TH[2],i;
  floor(c.g,TX.blue(),0,-33,97,30,6,0,{sub:true,r:.55});floor(c.g,TX.rug('#1f55b8','#163a86','#8fe6ff'),0,-33,5.8,30,5.8,.03,{center:true});
  [1,-1].forEach(function(s){wallRun(c,th,s*47.6,s>0?-18.6:-47.4,s*47.6,s>0?-47.4:-18.6,3.6,{bay:4.8,lamps:2,one:1});});
  sideScenery(c,-33,30,[0x4f8fe0,0x2c5cb0],1);b=c.props();
  /* kolam kristal di tengah kiri–kanan */
  [[-21,-39.5],[21.5,-27.5]].forEach(function(p,k){d.shadow(p[0],p[1],3.8,3.8,.4);solid(p[0],p[1],2.7);b.lathe([[0,0],[2.7,0],[2.8,.1],[2.7,.5],[2.75,.62],[2.4,.62],[2.35,.35],[0,.3]],p[0],0,p[1],0x8fc4ff,{seg:8,c2:0x2f62bd,r:.5});var wt=new T.Mesh(new T.CircleGeometry(2.4,20),V.energy(3,0x1f7fe8,0xa9f4ff));wt.geometry.rotateX(-PI/2);wt.position.set(p[0],.5,p[1]);c.g.add(wt);P.crystal(c,p[0],p[1],.95,0x9ff0ff,0x2f8ff0,6,{ns:true,e:.7});});
  /* lapak pasar malam */
  P.stall(c,-31,-20.8,0,0x2f7fe0,0xf3fbff,goodsLampu);P.stall(c,29,-45.2,0,0x35c4e8,0xf3fbff,goodsKue);P.stall(c,-12.5,-20.6,0,0x8a4de8,0xf3fbff,goodsKetupat);P.stall(c,-34,-45.2,0,0x2f7fe0,0xf3fbff,goodsLampu);
  /* tiang lentera & bentangan lampu di atas jalan */
  var po=[[-7,-22.5],[7,-22.5],[-7,-33],[7,-33],[-7,-43.5],[7,-43.5]];po.forEach(function(p){P.post(c,p[0],p[1],5.8,th,[1,-1],{pole:0x1d3270,pool:.24});});
  [[0,2],[2,4],[1,3],[3,5]].forEach(function(q){var a=po[q[0]],e=po[q[1]];P.flag(c,[a[0],5.95,a[1]],[e[0],5.95,e[1]],.95,[0x8fe6ff,0x3f8ff0,0xffffff],9,{lamp:3,th:th});});
  [[-7,-22.5,-24,-21],[7,-22.5,24,-21],[-7,-43.5,-26,-46],[7,-43.5,24,-46]].forEach(function(q){P.flag(c,[q[0],5.95,q[1]],[q[2],5.2,q[3]],1.5,[0x8fe6ff,0x3f8ff0,0xffffff,0xb79bff],12,{lamp:4,th:th});b.cyl(.1,.13,5.3,q[2],2.65,q[3],0x1d3270,{seg:8});solid(q[2],q[3],.35);});
  /* lentera raksasa & kristal sudut */
  [[-41,-24.5,1.9],[41.5,-41.5,2.1],[40.5,-22,1.7],[-41.5,-42.5,1.8]].forEach(function(p){d.shadow(p[0],p[1],1.6,1.6,.5);solid(p[0],p[1],1.2);b.cyl(1.2,1.35,.5,p[0],.25,p[1],th.plinth,{seg:16});b.cyl(1.0,1.05,.2,p[0],.58,p[1],th.trim,{seg:16,m:.4,r:.35});b.add(V.itemGeo('lantern','diamond'),{vc:true,x:p[0],y:.7+.72*p[2],z:p[1],s:p[2]});d.halo(p[0],.7+.7*p[2],p[1],7,0x6fe0ff,.5);d.light(p[0],p[1],5,0x6fe0ff,.35);});
  [[44,-31],[-44.4,-33.5],[15.5,-46],[-17.5,-46.2],[17,-20.2],[34.5,-20.4],[-44.5,-20.6],[44.6,-46.4]].forEach(function(p,k){P.crystal(c,p[0],p[1],.8+(k%3)*.14,k%2?0x9ff0ff:0x9db8ff,k%2?0x2f8ff0:0x5a4fe0,5);});
  P.crate(c,-26.8,-20.6,.95,.2,0x5f8fd6);P.crate(c,24.4,-44.8,.95,-.2,0x5f8fd6);P.jar(c,-26.8,.85,-20.6,1,0xf2b45c,0x35c4e8);
  [[-34,-35],[34,-34],[12.5,-39.5],[-13.5,-27.5]].forEach(function(p){b.add(G.cyl(1.9,1.95,.06,32,.02),{x:p[0],y:.03,z:p[1],c:0x1b3f8f,r:.5});b.add(starF(8,1.7,1.25),{x:p[0],y:.075,z:p[1],rx:-PI/2,ns:1,c:0x7fd4ff,r:.4,e:.1});b.add(starF(8,1.1,.8),{x:p[0],y:.09,z:p[1],rx:-PI/2,ns:1,c:0x2558b4,r:.4});d.light(p[0],p[1],3.4,0x6fe0ff,.16);});
  c.build();
}

/* ============ RUANGAN 3 — istana emas ============ */
function buildR3(par){
  var c=new Chunk(par,-78,-48),b=c.b,d=c.d,th=TH[3],i;
  floor(c.g,TX.gold(),0,-63,97,30,6,0,{sub:true,r:.38,m:.05});floor(c.g,TX.rug('#b3262b','#7c1720','#ffd36a'),0,-63,6.4,30,6.4,.03,{center:true});
  [1,-1].forEach(function(s){wallRun(c,th,s*47.6,s>0?-48.6:-77.4,s*47.6,s>0?-77.4:-48.6,4.0,{bay:4.8,lamps:2,one:1});});
  sideScenery(c,-63,30,[0xe8b45a,0xc07f34],2);b=c.props();
  [[-7.2,-53],[7.2,-53],[-7.2,-63],[7.2,-63],[-7.2,-73],[7.2,-73]].forEach(function(p,k){P.column(c,p[0],p[1],6.2,.95,th,{ball:true});});
  [[-7.2,-53,-7.2,-63],[-7.2,-63,-7.2,-73],[7.2,-53,7.2,-63],[7.2,-63,7.2,-73]].forEach(function(q){P.flag(c,[q[0],6.0,q[1]],[q[2],6.0,q[3]],.9,[0xc8473a,0xffc93c,0xfff1d6],8,{lamp:3,th:th});});
  /* singgasana & harta */
  [[-24,-73.6,.0],[25,-73.4,0]].forEach(function(p,k){b.box(9,.4,4.4,p[0],.2,p[1],0xfff0cc,{bev:.1,c2:0xe0a445});b.box(8,.4,3.6,p[0],.55,p[1],0xc8473a,{bev:.1});d.shadow(p[0],p[1],5.6,3.2,.45);solid(p[0]-2.6,p[1],1.9);solid(p[0],p[1],1.9);solid(p[0]+2.6,p[1],1.9);
    if(!k){b.box(2.2,.5,1.7,p[0],1.0,p[1],0xffc93c,{bev:.1,m:.7,r:.3});b.box(1.9,.3,1.5,p[0],1.35,p[1]+.05,0xc8473a,{bev:.12,r:.8});b.add(V.archGeo(2.4,3.6,.4),{x:p[0],y:2.7,z:p[1]-.8,c:0xffc93c,m:.7,r:.3});b.add(V.archGeo(1.8,2.9,.5),{x:p[0],y:2.55,z:p[1]-.77,c:0xc8473a,r:.8});b.add(G.crescent(.42,.15),{x:p[0],y:5.05,z:p[1]-.8,rz:.7,c:0xffe08a,m:.6,r:.25,e:.3});[1,-1].forEach(function(s){b.box(.35,.9,1.5,p[0]+s*1.15,1.55,p[1],0xffc93c,{bev:.1,m:.7,r:.3});b.ball(.24,p[0]+s*1.15,2.1,p[1]+.6,0xe5434f,{r:.12,e:.3});});}
    else{P.coins(b,p[0],.75,p[1],2.6,46);b.add(V.itemGeo('giftbox','golden'),{vc:true,x:p[0]-1.4,y:2.1,z:p[1],s:1.1,ry:.4});b.add(V.itemGeo('lantern','golden'),{vc:true,x:p[0]+1.3,y:2.2,z:p[1]+.1,s:1.2,rz:-.15});b.add(V.itemGeo('mosque','celestial'),{vc:true,x:p[0],y:2.75,z:p[1]-.4,s:1.3});}
    d.halo(p[0],2.2,p[1]+1,8,0xffcf5a,.34);});
  P.chest(c,-37.5,-51.6,1.25,.35);P.chest(c,37,-51.4,1.25,-.35);P.chest(c,-42.6,-74.4,1.35,.9);P.chest(c,42.4,-74.6,1.35,-.9);P.chest(c,14.8,-75.2,1.1,-.1);
  [[-14.5,-50.8],[14.5,-50.8],[-33.8,-74.8],[34.4,-74.8],[-43.8,-62],[43.8,-62]].forEach(function(p){P.brazier(c,p[0],p[1],1.2,th,0xffa42e);});
  /* pohon kurma emas dalam pot, karpet bundar, air mancur emas */
  [[-26,-51],[26,-51],[-15.6,-74.8],[-44,-69],[44,-68.6],[-44,-54.6],[44,-55]].forEach(function(p,k){b.lathe([[0,0],[.7,0],[.95,.5],[1.0,.8],[.85,.85],[0,.8]],p[0],0,p[1],0xc8473a,{seg:14,r:.5});b.torus(.98,.08,p[0],.8,p[1],0xffc93c,{rx:PI/2,a:6,seg:18,m:.7,r:.3});solid(p[0],p[1],.9);d.shadow(p[0],p[1],1.4,1.4,.45);b.at(p[0],.75,p[1],k,.72,function(){b.tube([[0,0,0],[.06,1.4,0],[.2,2.9,0]],function(t){return V.lerp(.3,.18,t)*(1+.08*Math.abs(Math.sin(t*20)));},0xa8713a,{seg:16,rs:7});for(var j=0;j<8;j++)b.add(leafGeo(2.1,.3,.7+(j%2)*.12),{x:.2,y:2.85,ry:j/8*PI*2,c:j%2?0xe0b83a:0xb9942a,m:.35,r:.4,sway:[.05,.04,k+j]});});});
  [[-22,-61.5,3.0],[22,-60,3.0],[-36,-62,2.2],[36,-64,2.2]].forEach(function(p){b.add(G.cyl(p[2],p[2]+.05,.06,40,.02),{x:p[0],y:.03,z:p[1],c:0xb3262b,r:.9});b.torus(p[2]-.12,.07,p[0],.06,p[1],0xffc93c,{rx:PI/2,a:5,seg:40,m:.6,r:.35});b.add(starF(8,p[2]*.72,p[2]*.52),{x:p[0],y:.075,z:p[1],rx:-PI/2,ns:1,c:0xffd76a,m:.3,r:.5});b.add(starF(8,p[2]*.46,p[2]*.33),{x:p[0],y:.09,z:p[1],rx:-PI/2,ns:1,c:0x7c1720,r:.9});d.light(p[0],p[1],p[2]+1.5,0xffcf5a,.14);});
  c.build();
}

/* ============ RUANGAN 4 — taman kosmik rahasia ============ */
function buildR4(par){
  var c=new Chunk(par,-108,-78),b=c.b,d=c.d,th=TH[4],i;
  floor(c.g,TX.cosmic(),0,-93,97,30.5,24,0,{r:.32,m:.1,emi:.34,oz:-93+12,center:true});floor(c.g,TX.rug('#4a1f96','#2a0f5e','#f3b8ff'),0,-93,5.8,30,5.8,.03,{center:true,emi:.18});
  /* tepi melayang: batu besar di bawah & samping lantai */
  for(i=0;i<22;i++){var s=i%2?1:-1,z=-79.5-((i/2)|0)*2.9;b.add(rockGeo(i&3),{x:s*49.4,y:-1.2,z:z,s:2.6+(i%3)*.5,sy:.9,ry:i,c:0x5a3a9c,c2:0x1b0f3d,r:.9});}for(i=0;i<34;i++)b.add(rockGeo(i&3),{x:-49.5+i*3,y:-1.3,z:-109.4,s:2.3+(i%3)*.5,sy:.95,ry:i,c:0x5a3a9c,c2:0x1b0f3d,r:.9});
  [1,-1].forEach(function(s){wallRun(c,th,s*47.6,s>0?-79:-107.4,s*47.6,s>0?-107.4:-79,2.8,{bay:5.6,lamps:1,one:1});});wallRun(c,th,-47.2,-108,-8.5,-108,3.4,{lamps:1,one:1});wallRun(c,th,8.5,-108,47.2,-108,3.4,{lamps:1,one:1});
  /* portal agung */
  var pz=-107.2;b.add(G.torus(3.9,.52,12,44),{x:0,y:4.7,z:pz,c:0x8a4de8,c2:0x4a2496,m:.4,r:.3,e:.15});b.add(G.torus(4.45,.16,8,44),{x:0,y:4.7,z:pz+.1,c:0xffd45a,m:.8,r:.26});b.add(G.torus(3.36,.1,8,40),{x:0,y:4.7,z:pz+.3,c:0xff9cff,e:1.3});for(i=0;i<12;i++){var a=i/12*PI*2;b.add(G.star(5,.42,.2,.14,.04),{x:Math.cos(a)*4.45,y:4.7+Math.sin(a)*4.45,z:pz+.35,rz:a,c:i%2?0xffd45a:0xf0b8ff,e:.7,r:.25});}
  [1,-1].forEach(function(s){b.box(3.2,1.1,3,s*4.3,.55,pz,th.plinth,{bev:.15});P.crystal(c,s*6.6,pz+1.2,1.3,0xe7a6ff,0x7a2bd8,6);});b.add(G.crescent(1.05,.36),{x:0,y:10.0,z:pz,rz:.7,c:0xffe08a,m:.5,r:.25,e:.45});
  var pt=new T.Mesh(new T.CircleGeometry(3.45,40),V.energy(2,0x5a1fd0,0xff9cf5));pt.position.set(0,4.7,pz+.1);pt.renderOrder=3;c.g.add(pt);d.light(0,pz+3.5,9,0xd07aff,.45);d.halo(0,4.7,pz+1,18,0xb05aff,.4);solid(-4.3,pz,1.8);solid(4.3,pz,1.8);
  /* planet, pulau melayang, bintang gantung */
  [[-30,8.6,-99,2.4,0xff9ad0,0xa03aa8],[31,9.6,-101,3.0,0x7fd0ff,0x3a4fd0],[-14,10.8,-104,1.5,0xffd98a,0xe07a3a],[40,6.8,-86,1.4,0xb9ff9a,0x2f9a7a]].forEach(function(p,k){b.add(G.ball(22,16),{x:p[0],y:p[1],z:p[2],s:p[3],c:p[4],c2:p[5],e:.16,r:.55,sway:[0,.4,k*2]});if(k<2)b.add(G.torus(p[3]*1.55,.12,6,44),{x:p[0],y:p[1],z:p[2],rx:1.25,ry:.35,sz:.4,c:0xffe6b0,e:.35,r:.4,sway:[0,.4,k*2]});});
  [[-39,4.6,-94],[24,5.4,-105],[-23,5.0,-106]].forEach(function(p,k){P.rock(c,p[0],p[2],1.7,0x7a57c0,0x2a1558,{fly:true,y:p[1]-.8});P.crystal(c,p[0],p[2],.7,0xe7a6ff,0x7a2bd8,4,{fly:p[0],y:p[1]+.9});});
  for(i=0;i<26;i++){var R=V.rng(i*97+13),x=R()*86-43,z2=-80-R()*26;b.add(starF(5,.22+((i*7)%5)*.03,.11),{x:x,y:4.6+R()*4.4,z:z2,rz:R()*3,ry:R()-.5,c:i%3?0xfff0b8:0xe0b0ff,e:1.1,r:.3,sway:[.05,.3,i*1.7]});}
  b=c.props();
  /* taman kristal & pilar bintang */
  [[-43.5,-82],[43.5,-83],[-43.8,-104],[43.6,-103.6],[-28,-105.6],[17.5,-105.4],[-18.5,-80.6],[19,-80.8],[35.5,-105.6],[-36.5,-80.8]].forEach(function(p,k){P.crystal(c,p[0],p[1],1.0+(k%3)*.2,[0xe7a6ff,0x9fdcff,0xffb0e8][k%3],[0x7a2bd8,0x3a4fd0,0xb02a9a][k%3],6);});
  [[-8.6,-84.5],[8.6,-84.5],[-8.6,-93],[8.6,-93],[-8.6,-101.5],[8.6,-101.5]].forEach(function(p){P.column(c,p[0],p[1],4.6,.85,th);b.add(G.star(5,.62,.3,.2,.06),{x:p[0],y:5.75,z:p[1],c:0xffe08a,e:.85,r:.25,sway:[0,.14,p[1]]});d.halo(p[0],5.75,p[1],5.5,0xffd98a,.5);d.light(p[0],p[1],3.4,0xd07aff,.3);});
  [[-26,-92,2.8],[27,-91,2.8],[0,-93,4.4]].forEach(function(p){b.torus(p[2],.06,p[0],.06,p[1],0xffb8ff,{rx:PI/2,a:5,seg:48,e:.9});b.torus(p[2]*.72,.05,p[0],.06,p[1],0xffe08a,{rx:PI/2,a:5,seg:44,e:.7});b.add(starF(8,p[2]*.6,p[2]*.44),{x:p[0],y:.05,z:p[1],rx:-PI/2,ns:1,c:0x6a35c0,e:.25,r:.4});d.light(p[0],p[1],p[2]+1.6,0xc070ff,.24);});
  P.chest(c,-33.5,-84,1.2,.5);P.chest(c,34,-96,1.2,-.7);
  c.build();
}
/* tebing penutup ruangan rahasia (tenggelam saat reveal) */
function buildCliff(par){
  var c=new Chunk(par,-81,-78),b=c.b,i,R=V.rng(31);
  b.box(97,7,2.2,0,3.4,-79.8,0x6b5a4c,{bev:.2,c2:0x43372f});
  for(i=0;i<27;i++){var x=-49+i*3.75,s=2.5+R()*1.4;b.add(rockGeo(i&3),{x:x,y:1.4+R()*.8,z:-79.2,s:s,sx:1.05,sy:1.1,sz:.62,ry:R()*3,c:0x8d7a68,c2:0x4a3d34,r:.95});b.add(rockGeo((i+1)&3),{x:x+1.6,y:5.0+R()*1.4,z:-79.7,s:s*.94,sz:.7,ry:R()*3,c:0x9d8a76,c2:0x5a4b40,r:.95});b.add(rockGeo((i+2)&3),{x:x+.6,y:7.7+R()*.7,z:-80.4,s:2.2,sy:.5,ry:R()*3,c:0x86c45a,c2:0x4d8a3c,r:1});}
  /* lambang bulan berpendar — petunjuk ada sesuatu di baliknya */
  c.d.halo(0,3.4,-76.8,9,0xb05aff,.3);c.d.light(0,-75.5,8,0xb05aff,.3);b.add(rockGeo(1),{x:0,y:3.2,z:-77.6,s:2.6,sz:.5,c:0x7a6858,c2:0x4a3d34,r:.95});b.add(G.star(8,1.15,.82,.16,.04),{x:0,y:3.4,z:-76.35,c:0x5a3a7c,e:.25,r:.5});b.add(G.crescent(.6,.2),{x:0,y:3.4,z:-76.2,rz:.7,c:0xd99bff,e:.9,r:.4});
  c.build();return c;
}
/* istana jauh di ujung utara, siluet penanda tujuan */
function buildFar(par){
  var c=new Chunk(par),b=c.b,th={wall:0xc9b4f0,wallD:0x7a5cc0,trim:0xffd98a,dome:0x9a6ae8,domeD:0x5a35b0,light:0xffd98a,plinth:0x5a4a9c};
  b.at(0,-6,-176,0,1.7,function(){b.add(rockGeo(1),{y:-6,s:26,sy:.42,c:0x7a6ac0,c2:0x3a2a7c});b.box(30,9,12,0,7,0,th.wall,{bev:.3,c2:th.wallD});b.cyl(7,7.4,2.6,0,12.6,0,th.wall,{seg:26});onion(b,0,13.8,0,7,th,{seg:30});[-12,12].forEach(function(x){onion(b,x,11.5,0,3,th,{seg:20});});[-19,19].forEach(function(x){b.cyl(1.4,1.7,17,x,10,2,th.wall,{seg:14,c2:th.wallD});b.cyl(2.2,1.6,.9,x,18.6,2,th.trim,{seg:14});onion(b,x,19,2,1.7,th,{seg:16});});for(var i=0;i<9;i++)b.add(archF(1.6,4.6,6),{x:-12+i*3,y:6.4,z:6.1,c:th.light,e:.8});});
  c.build();
}
function buildClouds(par){
  var b=new V.Builder(),R=V.rng(8);b.hasSway=true;
  for(var i=0;i<16;i++){var a=i/16*PI*2,rr2=105+R()*45,x=Math.cos(a)*rr2,z=-34+Math.sin(a)*rr2*1.15,y=30+R()*22,s=3.2+R()*2.6,ph=i;
    [[0,0,0,1.5],[1.7,-.2,.3,1.1],[-1.7,-.15,-.2,1.15],[.8,.7,0,1.05],[-.8,.55,.1,.95],[2.9,-.45,0,.7],[-2.8,-.45,.1,.75]].forEach(function(q){b.add(G.ball(12,8),{x:x+q[0]*s*Math.abs(Math.sin(a))+q[2]*s,y:y+q[1]*s,z:z+q[0]*s*Math.abs(Math.cos(a)),s:q[3]*s,sy:.72,c:0xffffff,c2:0xdbe9fb,e:.3,r:1,sway:[2.2,.5,ph]});});}
  var m=V.clay({sway:true,rim:.1});var ms=new T.Mesh(b.geo(),m);ms.frustumCulled=false;par.add(ms);W.cloudMat=m;
}

/* ============ Segel gerbang terkunci + gembok 3D ============ */
function lockGate(par,room,b,info,signObj){
  var g=new T.Group();g.position.set(0,0,b.z);par.add(g);var th=TH[room.id];
  var cv=archCurve(b.gap,info.spring,info.apex-.1,24),sh=new T.Shape();sh.moveTo(-b.gap,0);cv.forEach(function(p){sh.lineTo(p[0],p[1]);});sh.lineTo(b.gap,0);sh.closePath();
  var mat=V.energy(0,room.secret?0x7a2bd8:0xd8323c,room.secret?0xf0a0ff:0xff9a5a),pl=new T.Mesh(new T.ShapeGeometry(sh,8),mat);pl.renderOrder=4;g.add(pl);
  var B2=new V.Builder();
  B2.box(1.9,1.6,.62,0,0,0,0xffc02e,{bev:.2,c2:0xd98a10,m:.55,r:.32});B2.tube([[-.62,.7,0],[-.62,1.35,0],[-.4,1.85,0],[0,2.02,0],[.4,1.85,0],[.62,1.35,0],[.62,.7,0]],.17,0xe3e9f2,{seg:26,rs:9,m:.85,r:.25});B2.cyl(.27,.27,.12,0,.08,.32,0x4a2c10,{rx:PI/2,seg:18});B2.box(.17,.52,.1,0,-.28,.33,0x4a2c10,{bev:.03});B2.box(1.5,.12,.06,0,.58,.32,0xffe08a,{bev:.03,m:.5,r:.3});[[-.72,-.58],[.72,-.58],[-.72,.36],[.72,.36]].forEach(function(p){B2.ball(.08,p[0],p[1],.31,0xffe9a8,{m:.6,r:.3,ws:8,hs:6});});
  var lk=new T.Mesh(B2.geo(),V.clay({rim:.5}));lk.position.set(0,3.1,.55);lk.castShadow=true;g.add(lk);
  var CB=new V.Builder();[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(function(s){for(var i=0;i<11;i++){var t=(i+1)/11.5,x=s[0]*(.9+t*(b.gap-1.1)),y=3.1+s[1]*(.35+t*(s[1]>0?1.9:2.1));CB.add(G.torus(.19,.055,6,12),{x:x,y:y,z:.3,rz:Math.atan2(s[1]*2,s[0]*(b.gap-1.1)),rx:i%2?PI/2:0,sx:1.35,c:0xc6cedc,m:.85,r:.28});}});
  var ch=new T.Mesh(CB.geo(),lk.material);g.add(ch);
  var st={group:g,open:0,target:0,vis:true};
  st.setLocked=function(L,instant){st.target=L?0:1;if(instant){st.open=st.target;}if(L)g.visible=true;if(signObj)signObj.redraw({locked:L,state:L?st.lockText:'TERBUKA'});};
  W.tick.push(function(dt,t){if(st.open!==st.target){st.open=st.target>st.open?Math.min(1,st.open+dt*.75):0;}
    if(st.open>=1){g.visible=false;return;}g.visible=true;mat.uniforms.uOpen.value=st.open;var o=st.open,e=o*o;lk.position.y=3.1+Math.sin(t*1.8)*.08-e*4.2;lk.rotation.y=Math.sin(t*1.2)*.16+o*5;lk.rotation.z=st.shake>0?Math.sin(t*46)*.2*st.shake:0;st.shake=Math.max(0,(st.shake||0)-dt*2.4);lk.scale.setScalar(Math.max(.01,1-e));ch.position.y=-e*5;ch.scale.setScalar(1+o*.2);ch.visible=o<.8;});
  st.bump=function(){st.shake=1;};
  return st;
}

/* ============ Bangun semuanya ============ */
W.build=function(scene,secretGroup,secretCover,ROOMS,BOUNDARIES){
  worldMat=V.clay({sway:true,rim:.16,fade:true});farMat=V.clay({sway:true,rim:.16});W.worldMat=worldMat;V.lod=V.LOD_DUNIA;
  W.sky=skyDome();scene.add(W.sky);
  buildSafe(scene);buildR1(scene);buildR2(scene);buildR3(scene);
  buildR4(secretGroup);buildCliff(secretCover);buildFar(scene);buildClouds(scene);
  BOUNDARIES.forEach(function(b){if(b.always)return;var room=ROOMS[b.north-1],th=TH[room.id],par=room.secret?secretGroup:scene,c=new Chunk(par,b.z-1,b.z+1),info=gate(c,th,b.z,b.gap,{apex:7.7,h:7.6});
    wallRun(c,th,-47.4,b.z,-(b.gap+2.4),b.z,3.6,{lamps:2});wallRun(c,th,b.gap+2.4,b.z,47.4,b.z,3.6,{lamps:2});
    signFrame(c.b,0,9.35,b.z+1.05,8.4,2.0,th);var s=sign(c.g,0,9.35,b.z+1.12,8.4,2.0,{title:room.name,sub:room.rarities.toUpperCase(),state:'',accent:th.css,bg:'#1d2650',locked:true});
    signFrame(c.b,0,9.35,b.z-1.05,8.4,2.0,th,PI);sign(c.g,0,9.35,b.z-1.12,8.4,2.0,{title:ROOMS[b.north-2].name,sub:'KE ZONA AMAN',state:ROOMS[b.north-2].short,accent:'#12a08f',bg:'#1d2650',ry:PI});
    var g=lockGate(par,room,b,info,s);g.lockText=room.secret?'BUTUH 15 KATALOG':'AMANKAN '+room.unlock+' BARANG';W.gates[room.id]=g;c.build();});
  if(document.fonts&&document.fonts.ready){var rd=function(){signs.forEach(function(s){s.redraw({});});};document.fonts.ready.then(rd);if(document.fonts.load)Promise.all([document.fonts.load('40px "Titan One"'),document.fonts.load('700 40px Poppins')]).then(rd,function(){});}
  V.lod=1;
  /* cahaya */
  W.hemi=new T.HemisphereLight(0xffffff,0xffffff,1);scene.add(W.hemi);W.sun=new T.DirectionalLight(0xffffff,2);W.sun.castShadow=true;var sc=W.sun.shadow.camera;var ls=W.shadowHalf=V.lite?27:34,px=V.lite?1024:2048;sc.left=-ls;sc.right=ls;sc.top=ls;sc.bottom=-ls;sc.near=10;sc.far=130;W.sun.shadow.mapSize.set(px,px);W.sun.shadow.bias=-.0006;W.sun.shadow.normalBias=.045;scene.add(W.sun);scene.add(W.sun.target);
  scene.fog=new T.Fog(0xffffff,50,180);W.scene=scene;W.cur=null;W.setMood(0,true);
};
/* Suasana: semua warna dilebur, jadi perpindahan ruangan terasa seperti perjalanan. */
var cA=new T.Color();
W.setMood=function(id,now){W.moodId=id;if(now)W.blend(1);};
W.blend=function(k){
  var m=MOOD[W.moodId]||MOOD[0],u=W.skyU,s=W.scene;function C(t,h){t.lerp(cA.set(h),k);}
  C(u.top.value,m.top);C(u.mid.value,m.mid);C(u.hor.value,m.hor);C(s.fog.color,m.fog);C(W.hemi.color,m.hs);C(W.hemi.groundColor,m.hg);C(W.sun.color,m.sun);C(W.cloudMat.color,m.cloud);
  u.star.value+=(m.star-u.star.value)*k;s.fog.near+=(m.near-s.fog.near)*k;s.fog.far+=(m.far-s.fog.far)*k;W.hemi.intensity+=(m.hi-W.hemi.intensity)*k;W.sun.intensity+=(m.si-W.sun.intensity)*k;s.environmentIntensity+=(m.env-s.environmentIntensity)*k;
  V.uRim.value.copy(W.hemi.color).multiplyScalar(.9);
};
W.update=function(dt,t,p,cam,vh){
  W.blend(1-Math.exp(-2.2*dt));W.sky.position.copy(cam.position);
  /* bayangan mengikuti pemain, dikunci ke texel supaya tidak bergetar */
  var tx=W.shadowHalf*2/W.sun.shadow.mapSize.x*4,cx=Math.round(p.x/tx)*tx,cz=Math.round((p.z-8)/tx)*tx;W.sun.target.position.set(cx,0,cz);W.sun.position.set(cx-22,46,cz+30);
  if(W.haloMat)W.haloMat.uniforms.uScale.value=vh*.62;
  for(var i=0;i<W.tick.length;i++)W.tick[i](dt,t);
  for(i=0;i<W.chunks.length;i++)W.chunks[i].cull(p.z,cam.position.z);
};
/* Saat layar muat: pasang satu versi material ke semua area & tampilkan semua properti kecil,
   supaya data 3D-nya sudah terkirim ke GPU sebelum pemain berjalan ke sana. */
W.warm=function(near){W.chunks.forEach(function(c){[c.mB,c.mS].forEach(function(m){if(m){m.material=near?worldMat:farMat;m.visible=true;}});});};
/* ---------- Tabrakan ringan dengan properti padat ---------- */
W.push=function(p,r){
  var hit=false;for(var i=0;i<W.colliders.length;i++){var c=W.colliders[i],dx=p.x-c.x,dz=p.z-c.z,R=c.r+r,d2=dx*dx+dz*dz;if(d2<R*R){var d=Math.sqrt(d2)||.001,k=R-d;dx/=d;dz/=d;var s=(p.x*c.z-p.z*c.x)>=0?1:-1;p.x+=dx*k-dz*k*.35*s;p.z+=dz*k+dx*k*.35*s;hit=true;}}return hit;
};
W.free=function(x,z,r){for(var i=0;i<W.colliders.length;i++){var c=W.colliders[i];if(Math.hypot(x-c.x,z-c.z)<c.r+r)return false;}return true;};
/* ---------- Alas barang per ruangan & alas etalase ---------- */
var ped={};
V.pedestal=function(id){
  if(!ped[id])V.withLod(V.LOD_DUNIA,function(){var th=TH[id],b=new V.Builder(),gl=th.glow,a;
    if(id===1){b.cyl(.72,.8,.55,0,.27,0,0xb9793c,{seg:16,c2:0x7a4a22,r:.85});b.cyl(.62,.62,.06,0,.57,0,0xf0d09a,{seg:16,bev:.02});for(var i=0;i<3;i++)b.torus(.2+i*.15,.018,0,.605,0,0xc99a5a,{rx:PI/2,a:4,seg:18});for(i=0;i<5;i++){var a=i*1.25;b.ball(.11,Math.cos(a)*.86,.09,Math.sin(a)*.86,i%2?0x6fc84f:0xff9ac0,{ws:7,hs:5});}}
    else{b.cyl(.95,1.0,.18,0,.09,0,th.plinth,{seg:id===4?6:8,bev:.04});b.lathe([[0,.15],[.62,.15],[.5,.26],[.42,.38],[.5,.5],[.7,.56],[.72,.64],[0,.64]],0,0,0,th.wall,{seg:18,c2:th.wallD,r:.45});b.torus(.7,.05,0,.6,0,th.trim,{rx:PI/2,a:6,seg:24,m:.7,r:.3});for(i=0;i<4;i++){a=i*PI/2+PI/4;if(id===2)b.add(crysGeo(),{x:Math.cos(a)*.86,y:.14,z:Math.sin(a)*.86,rz:-Math.cos(a)*.3,rx:Math.sin(a)*.3,sx:.1,sy:.5,sz:.1,c:0x9ff0ff,c2:0x2f8ff0,e:.5,r:.12});if(id===3)b.ball(.12,Math.cos(a)*.86,.26,Math.sin(a)*.86,0xffd45a,{m:.8,r:.25,ws:10,hs:8});if(id===4)b.add(G.star(5,.17,.08,.05,.02),{x:Math.cos(a)*.88,y:.34,z:Math.sin(a)*.88,ry:-a+PI/2,c:0xffe08a,e:.9});}}
    b.torus(.92,.035,0,.66,0,gl,{rx:PI/2,a:5,seg:30,e:1.1});ped[id]=b.geo();});
  var m=new T.Mesh(ped[id],V._pedMat||(V._pedMat=V.clay({rim:.3})));m.castShadow=true;m.receiveShadow=true;return m;
};
V.standMesh=function(big){var k=big?'S1':'S0';if(!ped[k]){var b=new V.Builder();b.lathe([[0,0],[.7,0],[.74,.12],[.5,.26],[.34,.5],[.34,.72],[.52,.9],[.68,.98],[.7,1.1],[0,1.1]],0,.3,0,big?0xffc93c:0xfff0d2,{seg:20,c2:big?0xd98a10:0xe0c08a,m:big?.6:0,r:big?.3:.5});b.torus(.68,.05,0,1.36,0,big?0xffffff:0xffc93c,{rx:PI/2,a:6,seg:24,m:.6,r:.3});b.torus(.36,.05,0,.92,0,0x23a79a,{rx:PI/2,a:6,seg:18});ped[k]=b.geo();}
  var m=new T.Mesh(ped[k],V._pedMat||(V._pedMat=V.clay({rim:.3})));m.castShadow=true;m.receiveShadow=true;return m;};
})();
