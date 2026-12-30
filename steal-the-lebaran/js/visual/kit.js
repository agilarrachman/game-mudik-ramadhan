/* ============================================================================
   STEAL THE LEBARAN — VISUAL KIT
   Fondasi semua tampilan 3D: satu material "clay" untuk seluruh dunia, builder
   yang menggabungkan ratusan bentuk jadi satu mesh (hemat draw call), dan
   pemahat SDF untuk bentuk organik yang mulus (badan penjaga, wajah, dll).
   Tidak ada logika permainan di folder js/visual/ — itu tetap di js/game.js.
   ============================================================================ */
(function(){
"use strict";
var T=THREE;
var V=window.V3={};
/* HP & tablet: bentuk lebih ringan, bayangan lebih hemat (lihat juga `perf` di game.js).
   V.lod = pengali jumlah sisi benda bulat; dunia memakai LOD_DUNIA, karakter & barang tetap 1. */
V.lite=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);V.lod=1;V.LOD_DUNIA=V.lite?.68:1;
V.withLod=function(k,fn){var o=V.lod;V.lod=k;try{return fn();}finally{V.lod=o;}};
function sisi(n,min){return V.lod<1&&n>min?Math.max(min,Math.round(n*(n>30?Math.min(1,V.lod+.14):V.lod))):n;}

/* ---------- Palet bersama ---------- */
V.PAL={
  sky:0x4fb4ff,green:0x35b556,greenD:0x1c7f42,leaf:0x7ed957,gold:0xffc02e,goldD:0xd98a10,goldL:0xffe08a,
  orange:0xff8a2a,purple:0x8a4de8,purpleD:0x4a2496,cream:0xfff3d9,creamD:0xe9d3a4,navy:0x1d2650,
  teal:0x17b8a6,tealD:0x0c7f78,red:0xe5433f,wood:0xa9672f,woodD:0x6f4020,woodL:0xd79a56,stone:0xb9b4ae,white:0xffffff
};

/* ---------- Matematika halus (tidak tergantung frame rate) ---------- */
V.clamp=function(x,a,b){return x<a?a:(x>b?b:x);};
V.lerp=function(a,b,t){return a+(b-a)*t;};
V.smooth=function(a,b,x){x=(x-a)/(b-a);x=x<0?0:(x>1?1:x);return x*x*(3-2*x);};
V.damp=function(a,b,k,dt){return a+(b-a)*(1-Math.exp(-k*dt));};
V.angDiff=function(a,b){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
V.dampAng=function(a,b,k,dt){return a+V.angDiff(a,b)*(1-Math.exp(-k*dt));};
V.rng=function(seed){var s=seed||1;return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};};
V.easeOutBack=function(t){var c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};

/* ---------- Uniform bersama ---------- */
V.uTime={value:0};
/* jarak kamera (mulai hilang, penuh): properti yang menghalangi kamera memudar */
V.uFade={value:new T.Vector2(3.2,8.5)};
/* lubang pandang: dinding yang menutupi pemain dibuat tembus (x,y pusat piksel, z radius, w nyala; uHoleP = posisi pemain xz + arah pandang xz) */
V.uHole={value:new T.Vector4(0,0,1,0)};V.uHoleP={value:new T.Vector4(0,0,0,-1)};
V.uRim={value:new T.Color(0.55,0.62,0.75)};

/* ---------- Material clay tunggal ----------
   Warna, kekasaran, logam, dan pendar disimpan per-vertex (atribut color + surf),
   jadi emas, kain, kayu, dan lampu bisa berada di satu mesh dan satu draw call.
   Atribut sway membuat daun, lentera, dan bendera bergoyang di GPU. */
V.clay=function(opt){
  opt=opt||{};
  var m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,side:opt.double?T.DoubleSide:T.FrontSide,transparent:!!opt.transparent,opacity:opt.opacity==null?1:opt.opacity});
  m.envMapIntensity=opt.env==null?1:opt.env;
  var rim=opt.rim==null?0.35:opt.rim,sway=!!opt.sway,fade=!!opt.fade;
  m.userData.uRimK={value:rim};m.userData.uFlash={value:0};
  m.onBeforeCompile=function(sh){
    sh.uniforms.uTime=V.uTime;sh.uniforms.uRim=V.uRim;sh.uniforms.uRimK=m.userData.uRimK;sh.uniforms.uFlash=m.userData.uFlash;if(fade){sh.uniforms.uFade=V.uFade;sh.uniforms.uHole=V.uHole;sh.uniforms.uHoleP=V.uHoleP;}
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec3 surf;varying vec3 vSurf;uniform float uTime;'+(sway?'\nattribute vec3 sway;':''))
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=surf;'+(sway?'\ntransformed.x+=sway.x*sin(uTime*1.5+sway.z);transformed.z+=sway.x*.7*sin(uTime*1.13+sway.z*1.7);transformed.y+=sway.y*sin(uTime*1.1+sway.z);':''));
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vSurf;uniform vec3 uRim;uniform float uRimK;uniform float uFlash;'+(fade?'uniform vec2 uFade;uniform vec4 uHole;uniform vec4 uHoleP;':''))
      .replace('#include <clipping_planes_fragment>',fade?'#include <clipping_planes_fragment>\n{float cd=length(vViewPosition),keep=smoothstep(uFade.x,uFade.y,cd);if(uHole.w>.5){float hd=distance(gl_FragCoord.xy,uHole.xy)/uHole.z;vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);if(hd<1.&&wp.y>.3&&dot(wp.xz-uHoleP.xy,uHoleP.zw)<-.75)keep=min(keep,smoothstep(.62,1.,hd));}if(keep<1.){float th=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(keep<=th)discard;}}':'#include <clipping_planes_fragment>')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.x;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vSurf.z;')
      .replace('#include <opaque_fragment>','float rimF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);\noutgoingLight+=uRim*rimF*uRimK*(.35+.65*diffuseColor.rgb);\noutgoingLight=mix(outgoingLight,vec3(1.),uFlash);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=function(){return 'clay'+(sway?'S':'')+(fade?'F':'');};
  return m;
};

/* ---------- Geometri dasar (di-cache) ---------- */
var G=V.geo={},gc={};
function cached(k,f){return gc[k]||(gc[k]=f());}
/* Kotak bersudut empuk: 24 vertex / 44 segitiga, normal dibagi supaya tepinya tampak membulat. */
G.box=function(w,h,d,b){
  b=Math.min(b==null?.08:b,w*.49,h*.49,d*.49);
  return cached('b'+[w,h,d,b].map(function(v){return v.toFixed(3);}).join(),function(){
    var H=[w/2,h/2,d/2],p=[],n=[],ix=[];
    for(var c=0;c<8;c++){var s=[c&1?1:-1,c&2?1:-1,c&4?1:-1];
      for(var a=0;a<3;a++){for(var k=0;k<3;k++){p.push(s[k]*(k===a?H[k]:H[k]-b));n.push(k===a?s[k]:0);}}}
    function v(i){return [p[i*3],p[i*3+1],p[i*3+2]];}
    function tri(a,b2,c2,dir){var A=v(a),B=v(b2),C=v(c2),u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],w2=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];
      var cr=[u[1]*w2[2]-u[2]*w2[1],u[2]*w2[0]-u[0]*w2[2],u[0]*w2[1]-u[1]*w2[0]];
      if(cr[0]*dir[0]+cr[1]*dir[1]+cr[2]*dir[2]<0)ix.push(a,c2,b2);else ix.push(a,b2,c2);}
    function idx(s,ax){return ((s[0]>0?1:0)|(s[1]>0?2:0)|(s[2]>0?4:0))*3+ax;}
    var ax,s1,s2,s3;
    for(ax=0;ax<3;ax++){var u=(ax+1)%3,w3=(ax+2)%3;
      for(s1=-1;s1<=1;s1+=2){var q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(e){var s=[0,0,0];s[ax]=s1;s[u]=e[0];s[w3]=e[1];return idx(s,ax);}),dir=[0,0,0];dir[ax]=s1;
        tri(q[0],q[1],q[2],dir);tri(q[0],q[2],q[3],dir);}
      for(s1=-1;s1<=1;s1+=2)for(s2=-1;s2<=1;s2+=2){var e1=[0,0,0],e2=[0,0,0];e1[u]=e2[u]=s1;e1[w3]=e2[w3]=s2;e1[ax]=-1;e2[ax]=1;var dr=[0,0,0];dr[u]=s1;dr[w3]=s2;
        var A=idx(e1,u),B=idx(e1,w3),C=idx(e2,w3),D=idx(e2,u);tri(A,B,C,dr);tri(A,C,D,dr);}}
    for(s1=-1;s1<=1;s1+=2)for(s2=-1;s2<=1;s2+=2)for(s3=-1;s3<=1;s3+=2){var s=[s1,s2,s3];tri(idx(s,0),idx(s,1),idx(s,2),s);}
    var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g;});
};
G.ball=function(ws,hs){ws=sisi(ws||14,8);hs=sisi(hs||10,6);return cached('s'+ws+','+hs,function(){return new T.SphereGeometry(1,ws,hs);});};
G.lathe=function(pts,seg,a0,a1){seg=sisi(seg||16,9);return cached('l'+JSON.stringify(pts)+seg+a0+a1,function(){return new T.LatheGeometry(pts.map(function(p){return new T.Vector2(Math.max(p[0],0),p[1]);}),seg||16,a0||0,a1||Math.PI*2);});};
G.cyl=function(rt,rb,h,seg,bev){
  bev=Math.min(bev==null?.05:bev,h*.3,Math.max(rt,rb)*.5);var H=h/2,p=[[0,-H],[Math.max(rb-bev,0),-H],[rb,-H+bev],[rt,H-bev],[Math.max(rt-bev,0),H],[0,H]];
  return G.lathe(p,seg||14);
};
G.plain=function(w,h,d){return cached('pb'+[w,h,d].join(),function(){return new T.BoxGeometry(w,h,d);});};
G.cone=function(r,h,seg){seg=sisi(seg||10,8);return cached('c'+r+','+h+','+seg,function(){return new T.ConeGeometry(r,h,seg||10);});};
G.torus=function(r,t,a,b,arc){a=sisi(a||8,5);b=sisi(b||20,10);return cached('t'+[r,t,a,b,arc].join(),function(){return new T.TorusGeometry(r,t,a||8,b||20,arc||Math.PI*2);});};
G.tube=function(pts,r,seg,rs,taper){
  /* Tabung melengkung meruncing — dipakai untuk tanduk, ekor, tali, dan lengkungan gerbang. */
  var cv=new T.CatmullRomCurve3(pts.map(function(p){return new T.Vector3(p[0],p[1],p[2]);}));seg=sisi(seg||16,8);rs=sisi(rs||8,5);
  var g=new T.TubeGeometry(cv,seg,1,rs,false),P=g.attributes.position,c=new T.Vector3(),N=g.attributes.normal;
  var rf=typeof r==='function'?r:function(t){return taper==null?r:V.lerp(r,taper,t);};
  for(var i=0;i<=seg;i++){cv.getPointAt(i/seg,c);var rr=rf(i/seg);for(var j=0;j<=rs;j++){var k=i*(rs+1)+j;P.setXYZ(k,c.x+N.getX(k)*rr,c.y+N.getY(k)*rr,c.z+N.getZ(k)*rr);}}
  return g;
};
G.extrude=function(pts,depth,bevel,curve){
  var sh=new T.Shape();pts.forEach(function(p,i){if(!i)sh.moveTo(p[0],p[1]);else sh.lineTo(p[0],p[1]);});sh.closePath();
  var g=new T.ExtrudeGeometry(sh,{depth:depth,bevelEnabled:bevel>0,bevelThickness:bevel||0,bevelSize:bevel||0,bevelSegments:2,curveSegments:curve||8});g.translate(0,0,-depth/2);return g;
};
G.star=function(n,R,r,depth,bevel){return cached('st'+[n,R,r,depth,bevel].join(),function(){var p=[];for(var i=0;i<n*2;i++){var a=i*Math.PI/n+Math.PI/2,rr=i%2?r:R;p.push([Math.cos(a)*rr,Math.sin(a)*rr]);}return G.extrude(p,depth,bevel==null?.03:bevel);});};
/* Bulan sabit tebal: dua busur, bagian tengah lebih gemuk seperti aset katalog. */
G.crescent=function(R,depth,lo){return cached('cr'+R+','+depth+','+(lo||0),function(){var p=[],i,n=lo||22,a0=.62,a1=Math.PI*2-.62,R2=R*.86,ox=R*.46;
  for(i=0;i<=n;i++){var a=V.lerp(a0,a1,i/n);p.push([Math.cos(a)*R,Math.sin(a)*R]);}
  var h0=Math.atan2(Math.sin(a1)*R,Math.cos(a1)*R-ox),h1=Math.atan2(Math.sin(a0)*R,Math.cos(a0)*R-ox);if(h0<0)h0+=Math.PI*2;if(h1<0)h1+=Math.PI*2;
  var r0=Math.hypot(Math.cos(a0)*R-ox,Math.sin(a0)*R);for(i=1;i<n;i++){var b=V.lerp(h0,h1,i/n);p.push([ox+Math.cos(b)*r0,Math.sin(b)*r0]);}
  return G.extrude(p,lo?depth:depth*.4,lo?0:depth*.3);});};

/* ---------- Builder: kumpulkan banyak bentuk jadi satu BufferGeometry ---------- */
var _m=new T.Matrix4(),_m2=new T.Matrix4(),_n=new T.Matrix3(),_v=new T.Vector3(),_q=new T.Quaternion(),_e=new T.Euler(),_s=new T.Vector3(),_c=new T.Color(),_c2=new T.Color();
function Builder(bones){this.p=[];this.n=[];this.c=[];this.s=[];this.w=[];this.i=[];this.iN=[];this.ns=false;this.si=[];this.sw=[];this.bones=bones||null;this.stack=[new T.Matrix4()];this.hasSway=false;}
V.Builder=Builder;
var BP=Builder.prototype;
BP.at=function(x,y,z,ry,s,fn){
  var top=this.stack[this.stack.length-1],m=new T.Matrix4();
  _e.set(0,ry||0,0);_q.setFromEuler(_e);if(typeof s==='object'&&s)_s.set(s[0],s[1],s[2]);else _s.setScalar(s||1);
  m.compose(_v.set(x,y,z),_q,_s);m.premultiply(top);this.stack.push(m);fn(this);this.stack.pop();return this;
};
BP.tilt=function(x,y,z,rx,ry,rz,s,fn){
  var top=this.stack[this.stack.length-1],m=new T.Matrix4();_e.set(rx,ry,rz);_q.setFromEuler(_e);_s.setScalar(s||1);
  m.compose(_v.set(x,y,z),_q,_s);m.premultiply(top);this.stack.push(m);fn(this);this.stack.pop();return this;
};
/* o: {c,c2,r,m,e, x,y,z, rx,ry,rz, sx,sy,sz,s, b(bone), wf(weight fn), sway:[xz,y,phase], hang:pivotY, cf(color fn)} */
BP.add=function(geo,o){
  o=o||{};
  var top=this.stack[this.stack.length-1];
  _e.set(o.rx||0,o.ry||0,o.rz||0);_q.setFromEuler(_e);
  var s=o.s||1;_s.set((o.sx||1)*s,(o.sy||1)*s,(o.sz||1)*s);
  _m.compose(_v.set(o.x||0,o.y||0,o.z||0),_q,_s);_m2.multiplyMatrices(top,_m);_n.getNormalMatrix(_m2);
  var P=geo.attributes.position,N=geo.attributes.normal,cnt=P.count,base=this.p.length/3,i;
  var flip=_m2.determinant()<0;
  _c.set(o.c==null?0xffffff:o.c);var grad=o.c2!=null;if(grad)_c2.set(o.c2);
  var y0=0,y1=1;if(grad){if(!geo.boundingBox)geo.computeBoundingBox();y0=geo.boundingBox.min.y;y1=Math.max(geo.boundingBox.max.y,y0+1e-4);}
  var R=o.r==null?.7:o.r,M=o.m||0,E=o.e||0,bi=0;
  if(this.bones){bi=o.b==null?0:(typeof o.b==='string'?this.bones[o.b]:o.b);if(bi==null)throw new Error('bone? '+o.b);}
  var GC=o.vc?geo.attributes.color:null,GS=geo.attributes.surf,GI=geo.attributes.skinIndex,GW=geo.attributes.skinWeight,out=[0,0,0,0,1,0,0,0];
  for(i=0;i<cnt;i++){
    var lx=P.getX(i),ly=P.getY(i),lz=P.getZ(i);
    _v.set(lx,ly,lz).applyMatrix4(_m2);var wx=_v.x,wy=_v.y,wz=_v.z;this.p.push(wx,wy,wz);
    _v.set(N.getX(i),N.getY(i),N.getZ(i)).applyMatrix3(_n).normalize();this.n.push(_v.x,_v.y,_v.z);
    if(GC){this.c.push(GC.getX(i),GC.getY(i),GC.getZ(i));if(GS)this.s.push(GS.getX(i),GS.getY(i),GS.getZ(i));else this.s.push(R,M,E);}
    else{
      if(o.cf){var cc=o.cf(lx,ly,lz,wx,wy,wz);this.c.push(cc.r,cc.g,cc.b);}
      else if(grad){var t=V.smooth(y0,y1,ly);this.c.push(V.lerp(_c2.r,_c.r,t),V.lerp(_c2.g,_c.g,t),V.lerp(_c2.b,_c.b,t));}
      else this.c.push(_c.r,_c.g,_c.b);
      this.s.push(R,M,E);
    }
    if(o.sway){this.hasSway=true;var a=o.hang!=null?Math.max(0,o.hang-ly*(o.sy||1)*s-(o.y||0)):1;this.w.push(o.sway[0]*a,o.sway[1]||0,o.sway[2]||0);}
    else this.w.push(0,0,0);
    if(this.bones){
      if(GI){this.si.push(GI.getX(i),GI.getY(i),GI.getZ(i),GI.getW(i));this.sw.push(GW.getX(i),GW.getY(i),GW.getZ(i),GW.getW(i));}
      else if(o.wf){out[0]=out[1]=out[2]=out[3]=0;out[4]=1;out[5]=out[6]=out[7]=0;o.wf(wx,wy,wz,out,this.bones);this.si.push(out[0],out[1],out[2],out[3]);this.sw.push(out[4],out[5],out[6],out[7]);}
      else{this.si.push(bi,0,0,0);this.sw.push(1,0,0,0);}
    }
  }
  var ix=geo.index,k,a1,b1,c1,n=ix?ix.count:cnt,I=(this.ns||o.ns)?this.iN:this.i;
  for(k=0;k<n;k+=3){a1=ix?ix.getX(k):k;b1=ix?ix.getX(k+1):k+1;c1=ix?ix.getX(k+2):k+2;if(flip)I.push(base+a1,base+c1,base+b1);else I.push(base+a1,base+b1,base+c1);}
  return this;
};
function mix(o,x,y,z,c){o=o||{};var r={};for(var k in o)r[k]=o[k];r.x=x;r.y=y;r.z=z;r.c=c;return r;}
BP.box=function(w,h,d,x,y,z,c,o){return this.add(G.box(w,h,d,o&&o.bev),mix(o,x,y,z,c));};
BP.ball=function(r,x,y,z,c,o){o=mix(o,x,y,z,c);o.s=(o.s||1)*r;return this.add(G.ball(o.ws,o.hs),o);};
BP.cyl=function(rt,rb,h,x,y,z,c,o){return this.add(G.cyl(rt,rb,h,o&&o.seg,o&&o.bev),mix(o,x,y,z,c));};
BP.cone=function(r,h,x,y,z,c,o){return this.add(G.cone(r,h,o&&o.seg),mix(o,x,y,z,c));};
BP.lathe=function(p,x,y,z,c,o){return this.add(G.lathe(p,o&&o.seg),mix(o,x,y,z,c));};
BP.torus=function(r,t,x,y,z,c,o){return this.add(G.torus(r,t,o&&o.a,o&&o.seg,o&&o.arc),mix(o,x,y,z,c));};
BP.tube=function(pts,r,c,o){o=o||{};return this.add(G.tube(pts,r,o.seg,o.rs,o.taper),mix(o,o.x||0,o.y||0,o.z||0,c));};
BP.geo=function(){
  var g=new T.BufferGeometry(),F=T.Float32BufferAttribute;
  g.setAttribute('position',new F(this.p,3));g.setAttribute('normal',new F(this.n,3));g.setAttribute('color',new F(this.c,3));g.setAttribute('surf',new F(this.s,3));
  if(this.hasSway)g.setAttribute('sway',new F(this.w,3));
  if(this.bones){g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setAttribute('skinWeight',new F(this.sw,4));}
  /* segitiga benda kecil (ns) ditaruh di belakang: digambar normal, tapi dilewati saat menghitung bayangan */
  var ids=this.iN.length?this.i.concat(this.iN):this.i;g.userData.cast=this.i.length;
  g.setIndex(this.p.length/3>65535?new T.Uint32BufferAttribute(ids,1):new T.Uint16BufferAttribute(ids,1));
  g.computeBoundingSphere();return g;
};
BP.tris=function(){return (this.i.length+this.iN.length)/3;};
V.castOnly=function(mesh){var g=mesh.geometry,n=g.userData.cast,all=g.index.count;if(n===all)return mesh;if(!n){mesh.castShadow=false;return mesh;}
  mesh.onBeforeShadow=function(){g.setDrawRange(0,n);};mesh.onAfterShadow=function(){g.setDrawRange(0,all);};return mesh;};

/* ---------- Pemahat SDF ----------
   Bentuk organik (badan ogre, kepala, tangan) disusun dari elipsoid & kapsul yang
   dilebur halus, lalu diubah jadi mesh dengan surface nets. Normal diambil dari
   gradien SDF, jadi permukaannya mulus walau jumlah segitiganya kecil. */
V.sculpt=function(prims,o){
  o=o||{};var cell=(o.cell||.09)*(V.lite?1.22:1),pad=cell*2.5,np=prims.length,i,j,k;
  var L=prims.map(function(p){
    var q={t:p.t||'e',k:p.k==null?.12:p.k,kc:p.kc==null?.06:p.kc,sub:!!p.sub,c:new T.Color(p.c==null?0xffffff:p.c),s:p.s||[.7,0,0],b:p.b,bw:p.bw||1,nc:!!p.nc,paint:p.paint||0};
    if(q.t==='e'){q.x=p.p[0];q.y=p.p[1];q.z=p.p[2];var r=typeof p.r==='number'?[p.r,p.r,p.r]:p.r;q.rx=r[0];q.ry=r[1];q.rz=r[2];
      if(p.rot){_e.set(p.rot[0],p.rot[1],p.rot[2]);var m=new T.Matrix4().makeRotationFromEuler(_e).transpose().elements;q.R=[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]];}
      var mr=p.rot?Math.max(r[0],r[1],r[2]):0;q.lo=[q.x-(mr||r[0]),q.y-(mr||r[1]),q.z-(mr||r[2])];q.hi=[q.x+(mr||r[0]),q.y+(mr||r[1]),q.z+(mr||r[2])];}
    else{q.ax=p.a[0];q.ay=p.a[1];q.az=p.a[2];q.bx=p.e[0]-q.ax;q.by=p.e[1]-q.ay;q.bz=p.e[2]-q.az;q.ra=p.ra;q.rb=p.rb==null?p.ra:p.rb;q.l2=q.bx*q.bx+q.by*q.by+q.bz*q.bz||1e-6;
      q.lo=[Math.min(p.a[0]-q.ra,p.e[0]-q.rb),Math.min(p.a[1]-q.ra,p.e[1]-q.rb),Math.min(p.a[2]-q.ra,p.e[2]-q.rb)];q.hi=[Math.max(p.a[0]+q.ra,p.e[0]+q.rb),Math.max(p.a[1]+q.ra,p.e[1]+q.rb),Math.max(p.a[2]+q.ra,p.e[2]+q.rb)];}
    return q;});
  function dist(q,x,y,z){
    if(q.t==='e'){var px=x-q.x,py=y-q.y,pz=z-q.z;if(q.R){var R=q.R,a=R[0]*px+R[3]*py+R[6]*pz,b=R[1]*px+R[4]*py+R[7]*pz,c=R[2]*px+R[5]*py+R[8]*pz;px=a;py=b;pz=c;}
      var ax=px/q.rx,ay=py/q.ry,az=pz/q.rz,k0=Math.sqrt(ax*ax+ay*ay+az*az);if(k0<1e-5)return -Math.min(q.rx,q.ry,q.rz);
      var bx=ax/q.rx,by=ay/q.ry,bz=az/q.rz;return k0*(k0-1)/Math.sqrt(bx*bx+by*by+bz*bz);}
    var ux=x-q.ax,uy=y-q.ay,uz=z-q.az,t=(ux*q.bx+uy*q.by+uz*q.bz)/q.l2;t=t<0?0:(t>1?1:t);ux-=q.bx*t;uy-=q.by*t;uz-=q.bz*t;
    return Math.sqrt(ux*ux+uy*uy+uz*uz)-(q.ra+(q.rb-q.ra)*t);
  }
  /* act = daftar bentuk yang relevan di blok ini; bentuk yang jauh tidak dihitung */
  function field(x,y,z,act){
    var d=1e3;for(var n=0,na=act.length;n<na;n++){var q=act[n];if(q.paint)continue;var e=dist(q,x,y,z),h;
      if(q.sub){h=.5-.5*(d+e)/q.k;h=h<0?0:(h>1?1:h);d=d*(1-h)+(-e)*h+q.k*h*(1-h);}
      else if(d>900)d=e;
      else{h=.5+.5*(d-e)/q.k;h=h<0?0:(h>1?1:h);d=d*(1-h)+e*h-q.k*h*(1-h);}}
    if(o.floor!=null)d=Math.max(d,o.floor-y);
    return d;
  }
  var lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  L.forEach(function(q){if(q.sub||q.paint)return;for(var a=0;a<3;a++){lo[a]=Math.min(lo[a],q.lo[a]-pad);hi[a]=Math.max(hi[a],q.hi[a]+pad);}});
  var nx=Math.ceil((hi[0]-lo[0])/cell)+1,ny=Math.ceil((hi[1]-lo[1])/cell)+1,nz=Math.ceil((hi[2]-lo[2])/cell)+1;
  var D=new Float32Array(nx*ny*nz),BS=6,half=BS*cell*.5,cull=half*1.7321+.16,reach=(BS+2)*cell*.5*1.7321,bnx=Math.ceil(nx/BS),bny=Math.ceil(ny/BS),acts=[];
  for(var bz=0;bz<nz;bz+=BS)for(var by=0;by<ny;by+=BS)for(var bx=0;bx<nx;bx+=BS){
    var ox=lo[0]+bx*cell+half,oy=lo[1]+by*cell+half,oz=lo[2]+bz*cell+half,cd=field(ox,oy,oz,L),skip=Math.abs(cd)>cull*1.35,act=null;
    if(!skip){act=L.filter(function(q){return dist(q,ox,oy,oz)<reach+(q.sub||q.paint?Math.max(q.k,q.kc)+.05:Math.max(q.k,.42));});acts[bx/BS+bnx*(by/BS+bny*(bz/BS))]=act;}
    for(k=bz;k<Math.min(bz+BS,nz);k++)for(j=by;j<Math.min(by+BS,ny);j++)for(i=bx;i<Math.min(bx+BS,nx);i++)D[i+nx*(j+ny*k)]=skip?cd:field(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell,act);}
  var vid=new Int32Array(nx*ny*nz).fill(-1),pos=[],vact=[],idx=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],val=new Float32Array(8);
  for(k=0;k<nz-1;k++)for(j=0;j<ny-1;j++)for(i=0;i<nx-1;i++){
    var o0=i+nx*(j+ny*k),mask=0;for(var c=0;c<8;c++){val[c]=D[o0+(c&1)+((c>>1)&1)*nx+((c>>2)&1)*nx*ny];if(val[c]<0)mask|=1<<c;}
    if(mask===0||mask===255)continue;
    var sx=0,sy=0,sz=0,cn=0;for(var ed=0;ed<12;ed++){var a=E[ed][0],b=E[ed][1];if((val[a]<0)===(val[b]<0))continue;var t=val[a]/(val[a]-val[b]);
      sx+=(a&1)+((b&1)-(a&1))*t;sy+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*t;sz+=((a>>2)&1)+(((b>>2)&1)-((a>>2)&1))*t;cn++;}
    vid[o0]=pos.length/3;vact.push(acts[((i/BS)|0)+bnx*(((j/BS)|0)+bny*((k/BS)|0))]||L);pos.push(lo[0]+(i+sx/cn)*cell,lo[1]+(j+sy/cn)*cell,lo[2]+(k+sz/cn)*cell);
  }
  function quad(a,b,c,d,f){if(a<0||b<0||c<0||d<0)return;if(f)idx.push(a,b,c,a,c,d);else idx.push(a,c,b,a,d,c);}
  for(k=1;k<nz-1;k++)for(j=1;j<ny-1;j++)for(i=1;i<nx-1;i++){
    var p0=i+nx*(j+ny*k),s0=D[p0]<0;
    if(s0!==(D[p0+1]<0))quad(vid[p0-nx-nx*ny],vid[p0-nx*ny],vid[p0],vid[p0-nx],s0);
    if(s0!==(D[p0+nx]<0))quad(vid[p0-1-nx*ny],vid[p0-1],vid[p0],vid[p0-nx*ny],s0);
    if(s0!==(D[p0+nx*ny]<0))quad(vid[p0-1-nx],vid[p0-nx],vid[p0],vid[p0-1],s0);
  }
  var nv=pos.length/3,nor=new Float32Array(nv*3),col=new Float32Array(nv*3),srf=new Float32Array(nv*3),SI=o.bones?new Uint16Array(nv*4):null,SW=o.bones?new Float32Array(nv*4):null,ep=cell*.35,soft=o.soft||9;
  for(i=0;i<nv;i++){
    var x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],gx,gy,gz,gl,AL=vact[i];
    for(var it=0;it<2;it++){
      var f1=field(x+ep,y-ep,z-ep,AL),f2=field(x-ep,y-ep,z+ep,AL),f3=field(x-ep,y+ep,z-ep,AL),f4=field(x+ep,y+ep,z+ep,AL);
      gx=f1-f2-f3+f4;gy=-f1-f2+f3+f4;gz=-f1+f2-f3+f4;gl=Math.sqrt(gx*gx+gy*gy+gz*gz)||1;gx/=gl;gy/=gl;gz/=gl;
      if(it===0){var fd=V.clamp(field(x,y,z,AL),-cell*.6,cell*.6);x-=gx*fd;y-=gy*fd;z-=gz*fd;}
    }
    pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;nor[i*3]=gx;nor[i*3+1]=gy;nor[i*3+2]=gz;
    var d=1e3,cr=1,cg=1,cb=1,r=.7,mt=0,em=0,ws=[];
    for(var n=0;n<AL.length;n++){var q=AL[n],e=dist(q,x,y,z),h;
      if(q.paint)h=V.clamp(.5-.5*e/q.kc,0,1)*q.paint;
      else if(q.sub){h=V.clamp(.5-.5*(d+e)/q.kc,0,1);if(q.nc)h=0;}
      else if(d>900)h=1;else h=V.clamp(.5+.5*(d-e)/q.kc,0,1);
      cr+=(q.c.r-cr)*h;cg+=(q.c.g-cg)*h;cb+=(q.c.b-cb)*h;r+=(q.s[0]-r)*h;mt+=(q.s[1]-mt)*h;em+=(q.s[2]-em)*h;
      if(!q.sub&&!q.paint){d=Math.min(d,e);if(SI&&q.b!=null)ws.push([o.bones[q.b],Math.exp(-Math.max(e,-.05)*soft)*q.bw]);}}
    if(o.shade){var sh=o.shade(x,y,z,gx,gy,gz);cr*=sh;cg*=sh;cb*=sh;}
    col[i*3]=cr;col[i*3+1]=cg;col[i*3+2]=cb;srf[i*3]=r;srf[i*3+1]=mt;srf[i*3+2]=em;
    if(SI){var arr=[],tot=0,wi,wj;
      for(wi=0;wi<ws.length;wi++){for(wj=0;wj<arr.length;wj++)if(arr[wj][0]===ws[wi][0]){arr[wj][1]+=ws[wi][1];break;}if(wj===arr.length)arr.push(ws[wi]);}
      if(arr.length>1)arr.sort(function(a,b){return b[1]-a[1];});if(arr.length>4)arr.length=4;for(wi=0;wi<arr.length;wi++){arr[wi][1]=Math.pow(arr[wi][1],1.4);tot+=arr[wi][1];}
      for(wi=0;wi<4;wi++){SI[i*4+wi]=arr[wi]?arr[wi][0]:0;SW[i*4+wi]=arr[wi]?arr[wi][1]/tot:0;}}
  }
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('surf',new T.BufferAttribute(srf,3));
  if(SI){g.setAttribute('skinIndex',new T.BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.BufferAttribute(SW,4));}
  /* Samakan arah segitiga dengan normal gradien supaya tidak ada sisi yang terbalik. */
  for(i=0;i<idx.length;i+=3){var A=idx[i]*3,B=idx[i+1]*3,C=idx[i+2]*3,ux=pos[B]-pos[A],uy=pos[B+1]-pos[A+1],uz=pos[B+2]-pos[A+2],vx=pos[C]-pos[A],vy=pos[C+1]-pos[A+1],vz=pos[C+2]-pos[A+2];
    if((uy*vz-uz*vy)*(nor[A]+nor[B]+nor[C])+(uz*vx-ux*vz)*(nor[A+1]+nor[B+1]+nor[C+1])+(ux*vy-uy*vx)*(nor[A+2]+nor[B+2]+nor[C+2])<0){var sw=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=sw;}}
  g.setIndex(idx);return g;
};
BP.sculpt=function(prims,o){o=o||{};o.bones=this.bones;return this.add(V.sculpt(prims,o),{vc:true});};

/* ---------- Rangka (skeleton) dari daftar titik dunia ---------- */
V.skeleton=function(def){
  /* def: [[nama, induk|null, x,y,z], ...] — semua rotasi awal nol supaya animasi mudah dibaca */
  var map={},bones=[],by={},w={};
  def.forEach(function(d,i){var b=new T.Bone();b.name=d[0];map[d[0]]=i;by[d[0]]=b;w[d[0]]=[d[2],d[3],d[4]];
    if(d[1]){var p=w[d[1]];b.position.set(d[2]-p[0],d[3]-p[1],d[4]-p[2]);by[d[1]].add(b);}else b.position.set(d[2],d[3],d[4]);
    b.userData.rest=b.position.clone();bones.push(b);});
  return {map:map,bones:bones,by:by,root:bones[0],world:w};
};
V.skinned=function(builder,sk,mat,radius,cy){
  var geo=builder.isBufferGeometry?builder:builder.geo(),mesh=new T.SkinnedMesh(geo,mat);
  mesh.add(sk.root);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(sk.bones));
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,cy||2,0),radius||4);
  mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
};

/* ---------- Tekstur kanvas ---------- */
V.canvas=function(w,h,fn){var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c;};
V.tex=function(w,h,fn,o){o=o||{};var t=new T.CanvasTexture(V.canvas(w,h,fn));t.colorSpace=T.SRGBColorSpace;if(o.repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(o.repeat[0],o.repeat[1]);}t.anisotropy=o.aniso||4;return t;};
var _glow=null;
V.glowTex=function(){return _glow||(_glow=V.tex(128,128,function(c){var g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128);}));};
V.css=function(hex){return '#'+('000000'+hex.toString(16)).slice(-6);};
V.shade=function(hex,f){var c=new T.Color(hex);if(f<0)c.multiplyScalar(1+f);else c.lerp(new T.Color(0xffffff),f);return c.getHex();};
})();
