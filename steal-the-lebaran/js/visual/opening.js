/* ============================================================================
   BUKA HADIAH — adegan 3D kecil di dalam relung mihrab.
   Kotak hantaran jatuh → bergoyang makin kencang sementara tiga jejak cahaya
   mengitarinya → tutup terlempar → barang melompat keluar dan bergoyang.
   Semua cahaya digambar di kanvas relung, jadi tidak pernah keluar dari papan.
   Dipakai lewat V3.opening.start / reveal / glow (lihat doOpenAnimation di game.js).
   ============================================================================ */
(function(){
'use strict';
var V=window.V3,T=THREE,FX=V.fx,PI=Math.PI,O=V.opening={};
function col(h){return new T.Color().setHex(h,T.LinearSRGBColorSpace);}
/* warna cahaya per rarity: [terang, pekat] */
var LIGHT={wait:[0xfff3c4,0xffc65a],basic:[0xfffbe0,0xffdf6e],rare:[0xe2f4ff,0x62b4ff],legendary:[0xfff2b8,0xffb52e],secret:[0xffeaff,0xe39bff]};
O.LIGHT=LIGHT;

/* ---------- Kotak hantaran: anyaman besek, warna mengikuti ruangan ---------- */
var SKIN=[0,{a:0xe6bd6c,b:0xc98f3c,t:0x8f5f26,r:0xd23b30},{a:0x3f7fe0,b:0xdcecff,t:0x1d4a9c,r:0xffc02e},{a:0xb8252c,b:0xd9483a,t:0xffbe35,r:0xffe08a},{a:0x6a3bd0,b:0x3f1f94,t:0xffd45a,r:0xe0a4ff}],boxes={};
function weave(b,w,h,y,s,cols,rows){ /* empat sisi anyaman */
  for(var f=0;f<4;f++)b.at(0,y,0,f*PI/2,1,function(){for(var i=0;i<cols;i++)for(var j=0;j<rows;j++){var k=(i+j)%2,pw=w/cols,ph=h/rows;b.box(pw*(k?1.02:.9),ph*(k?.84:1.02),.05,-w/2+pw*(i+.5),ph*(j+.5),w/2+(k?.035:.015),k?s.a:s.b,{bev:.018,r:.62});}});
}
function boxOf(room){
  if(boxes[room])return boxes[room];var s=SKIN[room],mat=V.clay({rim:.45}),gold={m:.55,r:.3,bev:.03};
  var b=new V.Builder(),w=1.7,h=1.05;b.box(w,h,w,0,h/2,0,V.shade(s.b,-.35),{bev:.05});weave(b,w,h,0,s,6,4);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){b.box(.13,h+.02,.13,p[0]*w/2,h/2,p[1]*w/2,s.t,{bev:.03,r:.5});});b.box(w+.14,.12,w+.14,0,.05,0,s.t,{bev:.03,r:.5});
  for(var f=0;f<4;f++)b.at(0,0,0,f*PI/2,1,function(){b.box(.3,h,.05,0,h/2,w/2+.075,s.r,{bev:.015,r:.45});});
  b.box(w-.16,.04,w-.16,0,h-.02,0,0xffe9a0,{e:1.4,bev:.01});
  var l=new V.Builder(),lw=w+.2,lh=.36;l.box(lw,lh,lw,0,lh/2,0,V.shade(s.b,-.2),{bev:.05});weave(l,lw,lh,0,s,7,2);l.box(lw+.1,.1,lw+.1,0,.04,0,s.t,{bev:.03,r:.5});l.box(lw-.2,.05,lw-.2,0,-.02,0,V.shade(s.r,-.2),{bev:.02});l.box(lw+.04,.06,lw+.04,0,lh+.02,0,s.a,{bev:.03});
  for(f=0;f<4;f++)l.at(0,0,0,f*PI/2,1,function(){l.box(.32,lh,.06,0,lh/2,lw/2+.075,s.r,{bev:.015,r:.45});});l.box(.32,.05,lw+.12,0,lh+.06,0,s.r,{bev:.015,r:.45});l.box(lw+.12,.05,.32,0,lh+.065,0,s.r,{bev:.015,r:.45});
  /* pita simpul + bintang delapan */
  [1,-1].forEach(function(q){l.tilt(q*.32,lh+.28,0,0,0,q*-.42,1,function(){l.torus(.24,.085,0,0,0,s.r,{a:7,seg:18,sx:1.25,r:.45});});l.tilt(q*.16,lh+.1,.3,1.15,q*.4,0,1,function(){l.box(.2,.5,.045,0,-.2,0,V.shade(s.r,-.14),{bev:.015,r:.45});});});l.ball(.15,0,lh+.22,0,V.shade(s.r,-.12),{r:.4,ws:12,hs:8});
  b.add(V.geo.star(8,.25,.18,.08,.03),{y:h*.52,z:w/2+.13,c:0xffd45a,m:.6,r:.28,e:.12});
  var g=new T.Group(),base=new T.Mesh(b.geo(),mat),lid=new T.Mesh(l.geo(),mat);lid.position.y=h;g.add(base,lid);
  return (boxes[room]={g:g,base:base,lid:lid,h:h});
}

/* ---------- Cahaya ---------- */
var VS='varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function rays(){
  /* dua lapis berkas dengan lebar tidak seragam, berputar berlawanan, memudar sebelum tepi */
  var m=new T.ShaderMaterial({uniforms:{t:{value:0},k:{value:0},f:{value:0},a:{value:col(0xffffff)},b:{value:col(0xffcc55)}},transparent:true,depthWrite:false,vertexShader:VS,
  fragmentShader:'uniform float t,k,f;uniform vec3 a,b;varying vec2 vU;void main(){float r=length(vU),q=atan(vU.y,vU.x);float s1=sin(q*6.+t*.42)+.55*sin(q*10.-t*.3+1.7);float s2=sin(q*9.-t*.55)+.6*sin(q*4.+t*.22);float r1=smoothstep(.35,1.05,s1),r2=smoothstep(.5,1.2,s2);float fall=pow(max(0.,1.-r),1.35);float glow=exp(-r*r*9.);float ring=smoothstep(.09,.0,abs(r-f*1.05))*(1.-f)*step(.001,f);float al=clamp((r1*.62+r2*.42)*fall*k+glow*(.35+.5*k)*min(1.,k*2.)+ring*.9,0.,1.);vec3 c=mix(b,a,clamp(glow*1.4+r1*.35+ring,0.,1.));gl_FragColor=vec4(c,al);}'});
  var g=new T.Mesh(new T.PlaneGeometry(1,1),m);g.position.set(0,.55,-2.6);g.scale.setScalar(9.5);g.renderOrder=-5;return g;
}
/* Jejak cahaya: pita tipis yang mengitari barang, lewat depan dan belakangnya */
function comet(tx,tz){
  var n=56,p=[],ix=[],i;for(i=0;i<=n;i++){p.push(i/n,-1,0,i/n,1,0);if(i<n){var q=i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2);}}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  var m=new T.ShaderMaterial({uniforms:{h:{value:0},R:{value:1.5},len:{value:2.4},w:{value:.1},o:{value:0},y:{value:.7},tl:{value:new T.Vector2(tx,tz)},a:{value:col(0xffffff)},b:{value:col(0xffcc55)}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'uniform float h,R,len,w,y;uniform vec2 tl;varying float vS,vE;vec3 pt(float q){vec3 p=vec3(cos(q)*R,0.,sin(q)*R);p.y+=p.x*tl.x+p.z*tl.y;p.y+=y;return p;}void main(){float s=position.x,q=h-s*len;vec3 a=(modelViewMatrix*vec4(pt(q),1.)).xyz,b=(modelViewMatrix*vec4(pt(q-.03),1.)).xyz;vec3 d=normalize(a-b),n=normalize(cross(d,normalize(a)));float ww=w*pow(1.-s,.8)*smoothstep(0.,.05,s+.012);vS=s;vE=position.y;gl_Position=projectionMatrix*vec4(a+n*ww*position.y,1.);}',
  fragmentShader:'uniform vec3 a,b;uniform float o;varying float vS,vE;void main(){float e=1.-vE*vE;float al=pow(1.-vS,1.5)*e*o;gl_FragColor=vec4(mix(b,a,clamp((1.-vS*2.4)*e,0.,1.)),al);}'});
  var ms=new T.Mesh(g,m);ms.frustumCulled=false;ms.renderOrder=6;return ms;
}
/* Percik bintang (mengorbit) dan serpihan perayaan (menyembur) */
function points(n,burst){
  var s=[],i,r=V.rng(burst?9:4);for(i=0;i<n;i++)s.push(r(),r(),r());var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s,3));
  var m=new T.ShaderMaterial({uniforms:{t:{value:0},o:{value:0},px:{value:300},sp:{value:1},a:{value:col(0xffffff)},b:{value:col(0xffcc55)}},transparent:true,depthWrite:false,
  vertexShader:burst?'uniform float t,px;varying vec3 vR;varying float vA;void main(){vR=position;float q=position.x*6.283,s=1.6+position.y*3.4;vec3 p=vec3(cos(q)*s*t,1.+(3.2+position.z*3.6)*t-4.6*t*t,sin(q)*s*t*.7);vA=smoothstep(1.7,1.,t);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(.075+.06*position.z)/-v.z;gl_Position=projectionMatrix*v;}'
   :'uniform float t,px,sp;varying vec3 vR;varying float vA;void main(){vR=position;float q=position.x*6.283+t*(.5+position.y)*sp,l=fract(position.z+t*(.09+position.y*.1));vec3 p=vec3(cos(q)*(1.1+position.y*1.1),-.5+l*2.9,sin(q)*(1.1+position.y*.9));vA=smoothstep(0.,.15,l)*smoothstep(1.,.7,l)*(.55+.45*sin(t*7.+position.x*40.));vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(.1+.13*position.x)/-v.z;gl_Position=projectionMatrix*v;}',
  fragmentShader:burst?'uniform vec3 a,b;uniform float t,o;varying vec3 vR;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float q=t*(4.+vR.x*9.)+vR.y*6.;p=mat2(cos(q),-sin(q),sin(q),cos(q))*p;p.x/=max(.25,abs(cos(q*.8)));if(abs(p.x)+abs(p.y)>.9)discard;vec3 c=vR.z<.34?a:(vR.z<.7?b:mix(b,vec3(.2,.72,.42),.85));gl_FragColor=vec4(c,vA*o);}'
   :'uniform vec3 a,b;uniform float o;varying vec3 vR;varying float vA;void main(){vec2 p=abs(gl_PointCoord*2.-1.);float s=max(0.,1.-(p.x+p.y)-3.2*p.x*p.y);s=max(s,.055/(p.x*p.y*9.+.09)*max(0.,1.-max(p.x,p.y))*.8);gl_FragColor=vec4(mix(b,a,clamp(s*1.4,0.,1.)),clamp(s*1.5,0.,1.)*vA*o);}'});
  var pt=new T.Points(g,m);pt.frustumCulled=false;pt.renderOrder=7;return pt;
}
function rig(st){
  if(st.op)return st.op;var s=st.st.s,o=st.op={g:new T.Group(),t:0,mode:'',k:0,ko:0};
  o.rays=rays();o.com=[comet(.34,.18),comet(-.42,.1),comet(.06,-.5)];o.sp=points(46);o.bu=points(80,true);o.g.add(o.rays,o.com[0],o.com[1],o.com[2],o.sp,o.bu);s.add(o.g);
  o.item=new T.Group();o.box=new T.Group();o.foot=new T.Group();o.g.add(o.item,o.box,o.foot);return o;
}
function tint(o,k){var L=LIGHT[k]||LIGHT.wait,a=col(L[0]),b=col(L[1]);[o.rays,o.sp,o.bu].concat(o.com).forEach(function(m){m.material.uniforms.a.value.copy(a);m.material.uniforms.b.value.copy(b);});}
function put(g,m){while(g.children.length)g.remove(g.children[0]);if(m)g.add(m);}
function prep(st){
  FX.clearStage(st);var o=rig(st);st.kind='open';st.obj=o.g;st.tick=tick;st.root.add(o.g);
  st.st.c.position.set(0,1.75,7.1);st.st.c.lookAt(0,.78,0);
  if(!o.tap){o.tap=true;st.cv.addEventListener('pointerdown',function(){if(o.mode==='open'||o.mode==='glow')o.poke=0;});}
  return o;
}
/* Mulai: kotak jatuh lalu bergoyang */
O.start=function(st,room){
  var o=prep(st),b=boxOf(room);o.mode='shake';o.t=0;o.ko=0;o.poke=9;o.head=0;o.landed=false;put(o.item,null);put(o.box,b.g);o.b=b;b.g.visible=true;b.lid.position.set(0,b.h,0);b.lid.rotation.set(0,0,0);b.lid.scale.setScalar(1);b.base.scale.setScalar(1);b.base.position.set(0,0,0);
  var p=V.pedestal(room);p.castShadow=false;p.scale.setScalar(1.5);put(o.foot,p);p.position.y=-1.0;o.foot.position.y=0;o.floor=0;tint(o,'wait');return o;
};
/* Terbuka: tutup terlempar, barang melompat keluar */
O.reveal=function(st,id,mut,rarity){var o=st.op;o.mode='open';o.t=0;o.poke=9;tint(o,rarity);var m=V.itemMesh(id,mut);m.castShadow=false;put(o.item,m);st.rot=0;return o;};
/* Pratinjau tenang dengan cahaya mengorbit (detail katalog, layar tamat) */
O.glow=function(st,mesh,rarity,scale){var o=prep(st);o.mode='glow';o.t=0;o.poke=9;put(o.box,null);put(o.foot,null);tint(o,rarity);mesh.castShadow=false;mesh.scale.setScalar(scale||1);put(o.item,mesh);st.rot=0;return o;};
/* Disiapkan di sela waktu senggang, supaya hadiah pertama terbuka tanpa tersendat */
O.warm=function(st){prep(st);[1,2,3,4].forEach(function(r){put(st.op.box,boxOf(r).g);st.op.foot.add(V.pedestal(r));});FX.compileStage(st);put(st.op.box,null);put(st.op.foot,null);FX.clearStage(st);};
function tick(dt,st){
  var o=st.op,t=(o.t+=dt),u=o.rays.material.uniforms,H=st.H||300,R=1.55,spd=2.1,w=.085,op=1,k=1;
  o.k+=dt;u.t.value=o.k;o.sp.material.uniforms.t.value=o.k;o.poke+=dt;
  [o.sp,o.bu].forEach(function(p){p.material.uniforms.px.value=H*1.9;});
  if(o.mode==='shake'){
    /* 0–.32 jatuh, lalu tiga gelombang goyangan yang makin kencang */
    var g=o.box,A=V.clamp((t-.5)/1.55,0,1),fall=Math.min(1,t/.32),y=(1-fall*fall)*4.2,land=t>.32?Math.exp(-(t-.32)*8)*Math.cos((t-.32)*24)*.26:0;
    var pulse=t>.5?Math.pow(Math.abs(Math.sin(PI*(t-.5)/.52)),.7):0,rock=Math.sin(t*(17+A*9))*pulse*(.07+A*.2),hop=Math.abs(Math.sin(t*(8.5+A*4.5)))*pulse*(.06+A*.26),sq=Math.sin(t*(19+A*8))*pulse*(.03+A*.08),crouch=V.smooth(1.92,2.12,t)*.34;
    var sy=1-land+sq-crouch,sx=1/Math.sqrt(Math.max(.4,sy));g.scale.set(sx,sy,sx);g.position.set(rock*-.55,y+hop,0);g.rotation.set(Math.sin(t*13)*pulse*A*.07,-.55+Math.sin(t*5)*pulse*.16,rock);
    o.b.lid.position.y=o.b.h+Math.max(0,Math.sin(t*31))*pulse*A*.17;o.b.lid.rotation.z=Math.sin(t*27)*pulse*A*.09;
    if(o.onLand&&!o.landed&&t>.32){o.landed=true;o.onLand();}
    k=V.clamp((t-.3)/1.7,0,1);k=.12+k*k*.75;R=2.15-A*.75;spd=2+A*8.5;w=.06+A*.07;op=V.clamp((t-.25)*2,0,1);u.f.value=0;o.bu.material.uniforms.o.value=0;o.sp.material.uniforms.o.value=op*.8;
  }else{
    var it=o.item,m=it.children[0],open=o.mode==='open';
    if(open){
      /* tutup terlempar, kotak mengempis dan turun */
      var L=o.b.lid,v=Math.min(t,.9);L.position.set(2.1*v,o.b.h+8.2*v-7.6*v*v,-6.5*v);L.rotation.set(v*3,v*4,-v*7);L.scale.setScalar(Math.max(.001,1-V.smooth(.42,.8,v)));
      var bs=1+Math.exp(-t*7)*Math.cos(t*22)*.24,dn=V.smooth(.3,.62,t);o.box.scale.set(1/Math.sqrt(bs),bs,1/Math.sqrt(bs));o.box.rotation.set(0,-.55,0);o.box.position.set(0,-dn*.4,0);o.b.base.scale.setScalar(Math.max(.001,1-dn));o.b.g.visible=t<.95;o.foot.position.y=-V.smooth(.5,1.1,t)*.62;
      u.f.value=t<.6?1-Math.pow(1-t/.6,2):0;o.bu.material.uniforms.t.value=t;o.bu.material.uniforms.o.value=t<1.7?1:0;
    }else{u.f.value=0;o.bu.material.uniforms.o.value=0;}
    /* barang: pegas melompat → goyang jeli → goyang pelan terus-menerus */
    var e=Math.exp(-t*3.4),sp=1-e*Math.cos(t*13),up=open?V.lerp(.5,.86,1-Math.exp(-t*4.6)*Math.cos(t*7.5)):.62,wob=Math.exp(-o.poke*3.2),cyc=(t%3.4)-2.5,tw=cyc>0?Math.sin(cyc*18)*Math.exp(-cyc*4.6):0;
    /* pusaran cepat saat keluar, lalu mengayun kiri-kanan supaya muka barang selalu terlihat */
    var yaw=(open?-PI*4*Math.exp(-t*2.5):0)+Math.sin(t*1.25)*.72*V.smooth(.4,1.6,t);if(!st.drag())st.rot+=(0-st.rot)*Math.min(1,dt*1.6);
    var js=1+Math.sin(t*17)*Math.exp(-t*3)*.2+Math.sin(o.poke*22)*wob*.16+tw*.05,base=open?1.52:1;
    it.scale.set(base*sp/Math.sqrt(js),base*sp*js,base*sp/Math.sqrt(js));it.position.set(0,up+Math.sin(t*2.1)*.06,0);
    it.rotation.set(Math.sin(t*1.7)*.05,st.rot+yaw,Math.sin(t*2.6)*.075+Math.sin(t*15)*Math.exp(-t*2.5)*.32+Math.sin(o.poke*17)*wob*.26+tw*.15);
    R=open?1.78+Math.exp(-t*5)*-.9:1.62;spd=2.2+(open?9*Math.exp(-t*2.6):0);w=.13+(open?.08*Math.exp(-t*2):0);k=open?.72+.5*Math.exp(-t*2.4):.5;o.sp.material.uniforms.o.value=1;
  }
  u.k.value=k;o.head+=dt*spd;o.head=o.head||0;
  for(var i=0;i<3;i++){var q=o.com[i].material.uniforms;q.h.value=o.head*(i===1?-1:1)*(1+i*.12)+i*2.1;q.len.value=(i===1?-1:1)*(2.3+Math.min(1.4,spd*.16));q.R.value=R*(1+i*.07);q.w.value=w;q.o.value=op;q.y.value=o.mode==='shake'?.72:.82;}
}
})();
