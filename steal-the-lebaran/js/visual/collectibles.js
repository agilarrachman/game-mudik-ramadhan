/* ============================================================================
   STEAL THE LEBARAN — BARANG KOLEKSI 3D
   Sepuluh barang dimodelkan mengikuti gambar di assets/catalog/. Tiap pasangan
   barang + mutasi hanya dibangun sekali lalu dipakai bersama di ruangan, di atas
   kepala pemain, etalase, dan pratinjau hadiah.
   ============================================================================ */
(function(){
"use strict";
var T=THREE,V=window.V3,G=V.geo,PI=Math.PI;
var GOLD={m:.85,r:.26};
function g(o){var r={m:GOLD.m,r:GOLD.r};for(var k in o)r[k]=o[k];return r;}

/* Semua model berpusat di (0,0,0) dan muat di kotak ±0,7. */
var MODEL={
ketupat:function(b){
  /* bantal belah ketupat dengan anyaman daun 4×4 di dua sisi, pita gantung, dan daun janur */
  var n=4,S=.86,cell=S/n,c1=0x4fae3f,c2=0x7fcf4e,cd=0x2c7a30;
  function bulge(u,v){var a=1-Math.pow(Math.abs(u)/(S*.56),2.4),c=1-Math.pow(Math.abs(v)/(S*.56),2.4);return .25*Math.pow(Math.max(0,a)*Math.max(0,c),.42);}
  b.tilt(0,-.04,0,0,0,PI/4,1,function(){
    b.sculpt([{p:[0,0,0],r:[.44,.44,.22],c:cd},{t:'c',a:[-.3,-.3,0],e:[.3,-.3,0],ra:.13,k:.18,c:cd},{t:'c',a:[-.3,.3,0],e:[.3,.3,0],ra:.13,k:.18,c:cd},{t:'c',a:[-.3,-.3,0],e:[-.3,.3,0],ra:.13,k:.18,c:cd},{t:'c',a:[.3,-.3,0],e:[.3,.3,0],ra:.13,k:.18,c:cd}],{cell:.09});
    for(var sd=-1;sd<=1;sd+=2)for(var i=0;i<n;i++)for(var j=0;j<n;j++){
      var u=(i-(n-1)/2)*cell,v=(j-(n-1)/2)*cell,h=(i+j+(sd<0?1:0))%2,z=bulge(u,v),du=(bulge(u+.03,v)-bulge(u-.03,v))/.06,dv=(bulge(u,v+.03)-bulge(u,v-.03))/.06;
      b.add(G.box(h?cell*1.24:cell*.97,h?cell*.97:cell*1.24,.13,.05),{x:u,y:v,z:sd*(z-.02+(h?.02:0)),rx:-dv*sd*-.75*-1,ry:du*sd*-.75,c:h?0x4fae3f:0x72c74b,c2:h?0x3c9636:0x58ae40,r:.55});}
    /* sisi samping */
    for(var k=0;k<4;k++)b.tilt(0,0,0,0,0,k*PI/2,1,function(){for(var q=0;q<n;q++)b.box(.09,cell*.92,.17,S*.5,(q-(n-1)/2)*cell,0,q%2?c1:c2,{bev:.04,r:.55});});
  });
  b.tube([[0,.58,0],[-.12,.74,0],[-.1,.92,0],[0,.98,0],[.1,.92,0],[.12,.74,0],[0,.58,0]],.034,c2,{seg:22,rs:7,r:.55});
  b.torus(.055,.035,0,.6,0,cd,{rx:PI/2,a:6,seg:12});
  [[-.2,-.62,.25],[.2,-.62,-.25],[0,-.68,0]].forEach(function(l){b.tube([[0,-.6,0],[l[0]*.6,-.7,0],[l[0]*1.3,l[1]-.2,0]],.042,c1,{seg:8,rs:6,taper:.006,sz:.5,r:.55});});
},
nastar:function(b){
  /* sama dengan gambar katalog: kue bulat empuk kuning mentega dengan selai nanas mengilap di tengah */
  var dough=0xffbb45,jam=0xea6a08;
  function cookie(x,y,z,s,tx,tz){b.tilt(x,y,z,tx||0,0,tz||0,s,function(){
    b.lathe([[0,-.14],[.13,-.14],[.225,-.105],[.275,-.035],[.28,.02],[.25,.08],[.19,.12],[.135,.12],[.1,.085],[0,.075]],0,0,0,dough,{seg:20,c2:0xe0953a,r:.5});
    b.ball(1,0,.08,0,jam,{sx:.128,sy:.085,sz:.128,r:.1,e:.14,ws:14,hs:8});b.ball(1,-.045,.142,.045,0xffe2b0,{sx:.03,sy:.012,sz:.022,r:.2,e:.7,ws:6,hs:5});
    });}
  /* piring kue berpita emas + tumpukan 4-1 */
  b.lathe([[0,-.52],[.34,-.52],[.4,-.47],[.72,-.35],[.76,-.32],[.7,-.32],[.4,-.41],[0,-.42]],0,0,0,0x1f9a8d,{seg:32,r:.3});b.torus(.745,.022,0,-.325,0,0xf2b33a,g({rx:PI/2,a:6,seg:36}));b.torus(.36,.03,0,-.51,0,0xf2b33a,g({rx:PI/2,a:6,seg:28}));
  for(var i=0;i<5;i++){var a=i/5*PI*2+PI/2;cookie(Math.cos(a)*.42,-.27,Math.sin(a)*.42,1.0,Math.sin(a)*.42,-Math.cos(a)*.42);}
  for(i=0;i<3;i++){a=i/3*PI*2+PI/2;cookie(Math.cos(a)*.23,-.03,Math.sin(a)*.23,1.0,Math.sin(a)*.5,-Math.cos(a)*.5);}
  cookie(0,.2,.02,1.04,.3,0);
},
lantern:function(b){
  var gold=0xe0a03a,teal=0x1f8f7f,n=6,i;
  b.lathe([[0,-.5],[.1,-.49],[.22,-.44],[.3,-.4],[.33,-.35],[.3,-.31],[0,-.31]],0,0,0,gold,g({seg:24}));b.ball(.07,0,-.55,0,gold,g());b.cone(.045,.12,0,-.63,0,gold,g({rx:PI,seg:8}));
  b.lathe([[0,.3],[.3,.3],[.35,.34],[.32,.4],[.27,.5],[.17,.6],[.07,.66],[0,.67]],0,0,0,teal,{seg:24,r:.4,m:.2});b.torus(.335,.032,0,.335,0,gold,g({rx:PI/2,a:7,seg:28}));b.torus(.325,.032,0,-.35,0,gold,g({rx:PI/2,a:7,seg:28}));
  /* kaca hangat berpendar */
  b.lathe([[0,-.32],[.235,-.32],[.29,-.12],[.3,.05],[.27,.24],[.24,.31],[0,.31]],0,0,0,0xffc65a,{seg:12,c2:0xff9a2e,e:.95,r:.3});
  for(i=0;i<n;i++){var a=i/n*PI*2,s=Math.sin(a),c=Math.cos(a);
    b.tube([[s*.25,-.33,c*.25],[s*.315,-.12,c*.315],[s*.325,.05,c*.325],[s*.29,.24,c*.29],[s*.27,.32,c*.27]],.026,gold,g({seg:10,rs:6}));
    b.tube([[s*.31,.42,c*.31],[s*.2,.57,c*.2],[s*.04,.67,c*.04]],.018,gold,g({seg:8,rs:5}));
    var a2=a+PI/n;b.tilt(Math.sin(a2)*.283,-.02,Math.cos(a2)*.283,0,a2,0,1,function(){b.torus(.085,.014,0,.02,0,teal,{a:5,seg:16,m:.3,r:.4,sy:1.3});b.add(G.star(8,.05,.026,.014,.006),{y:.02,c:gold,m:.85,r:.26});b.box(.2,.03,.02,0,.2,-.005,teal,{bev:.008});b.box(.2,.03,.02,0,-.2,-.012,teal,{bev:.008});});}
  b.ball(.055,0,.7,0,gold,g());b.add(G.crescent(.12,.045),{x:0,y:.86,rz:.75,c:0xffc93c,m:.8,r:.25});
},
giftbox:function(b){
  var gr=0x2fae4e,gd=0x1f8a3b,rb=0xf2a92e;
  b.box(.92,.66,.92,0,-.2,0,gr,{bev:.1,c2:gd,r:.5});b.box(1.0,.22,1.0,0,.18,0,0x3bbf5c,{bev:.07,r:.5});
  b.box(.2,.68,.945,0,-.2,0,rb,{bev:.03,r:.38});b.box(.945,.68,.2,0,-.2,0,rb,{bev:.03,r:.38});b.box(.21,.235,1.025,0,.18,0,0xffbd45,{bev:.03,r:.38});b.box(1.025,.235,.21,0,.18,0,0xffbd45,{bev:.03,r:.38});
  /* pita kupu-kupu empuk */
  [1,-1].forEach(function(s){b.tilt(s*.24,.45,0,0,0,s*.42,1,function(){b.add(G.torus(.15,.062,9,22),{sx:1.35,sy:.92,sz:2.1,c:0xffbd45,c2:0xf0a52a,r:.38});b.ball(1,-s*.03,0,0,0xc97c14,{sx:.12,sy:.08,sz:.05,r:.6,ws:10,hs:7});});});b.ball(1,0,.41,0,0xf2a92e,{sx:.1,sy:.09,sz:.13,r:.38});
  [[.2,.26],[-.2,.26]].forEach(function(t){b.tube([[0,.38,.06],[t[0],.34,t[1]*.8],[t[0]*1.7,.3,t[1]*1.5]],.055,rb,{seg:8,rs:7,taper:.05,sy:1,r:.38});});
  b.add(G.crescent(.12,.03),{x:.27,y:-.24,z:.475,rz:.7,c:0xffe08a,m:.7,r:.3});b.add(G.star(5,.07,.032,.025,.01),{x:-.27,y:-.2,z:.475,c:0xffe08a,m:.7,r:.3});
},
baju:function(b){
  var c=0x24479e,cd=0x172f73,gd=0xe2ad45;
  b.sculpt([{p:[0,-.12,0],r:[.42,.5,.2],c:c,s:[.8,0,0]},{t:'c',a:[-.26,-.5,0],e:[.26,-.5,0],ra:.16,k:.2,c:c,s:[.8,0,0]},{t:'c',a:[-.3,.24,0],e:[.3,.24,0],ra:.16,k:.16,c:c,s:[.8,0,0]},
    {t:'c',a:[.34,.24,0],e:[.62,-.06,.02],ra:.17,rb:.18,k:.08,c:c,s:[.8,0,0]},{t:'c',a:[-.34,.24,0],e:[-.62,-.06,.02],ra:.17,rb:.18,k:.08,c:c,s:[.8,0,0]},{p:[0,.5,.02],r:[.16,.13,.18],sub:1,k:.05,c:cd}],{cell:.07});
  [1,-1].forEach(function(s){b.torus(.165,.035,s*.7,-.15,.02,cd,{rx:PI/2,ry:s*.8,a:7,seg:18,r:.8});});
  b.torus(.175,.045,0,.4,.0,cd,{rx:PI/2-.15,a:8,seg:24,r:.8});b.torus(.178,.013,0,.44,0,gd,g({rx:PI/2-.15,a:5,seg:24}));
  b.box(.1,.56,.03,0,.08,.195,cd,{bev:.012,rx:-.03});for(var i=0;i<4;i++)b.ball(.021,0,.28-i*.135,.22,gd,g({ws:8,hs:6}));
  var oct=new T.OctahedronGeometry(1);for(var r=0;r<2;r++)for(i=0;i<6;i++){var x=(i<3?-1:1)*(.12+(i%3)*.095);b.add(oct,{x:x,y:.17-r*.1,z:.2-Math.abs(x)*.11,ry:x*.7,sx:.034,sy:.044,sz:.014,c:gd,m:.7,r:.3});}
  [1,-1].forEach(function(s){b.box(.29,.014,.014,s*.215,.235,.185,gd,g({bev:.004,ry:s*.18}));b.box(.29,.014,.014,s*.215,.005,.19,gd,g({bev:.004,ry:s*.18}));});
  /* gantungan */
  b.tube([[-.3,.36,-.04],[0,.5,-.02],[.3,.36,-.04]],.022,0xb9793c,{seg:10,rs:6});b.tube([[0,.5,-.02],[0,.66,-.02],[.07,.74,-.02],[.0,.8,-.02],[-.06,.75,-.02]],.016,0xd9dde6,{seg:12,rs:6,m:.8,r:.25});
},
crescent:function(b){
  b.add(G.crescent(.62,.24),{rz:.55,c:0xffd25a,c2:0xf0a52a,m:.5,r:.3});
  b.tube([[.3,.62,0],[.31,.5,0],[.3,.4,0]],.013,0xffe6a0,{seg:6,rs:5,m:.7,r:.3});b.add(G.star(5,.2,.1,.09,.035),{x:.3,y:.2,z:.02,c:0xffe08a,m:.45,r:.28,e:.15});
},
mosque:function(b){
  var w=0xfff1dc,wd=0xead4b4,gr=0x4fa65a;
  b.box(1.2,.1,.86,0,-.56,0,wd,{bev:.03});b.box(.92,.52,.64,0,-.27,0,w,{bev:.05,c2:wd,r:.8});b.box(.98,.07,.7,0,-.01,0,wd,{bev:.025});
  b.lathe([[.3,.0],[.36,.03],[.41,.14],[.4,.26],[.31,.4],[.17,.5],[.05,.56],[0,.6]],0,0,0,gr,{seg:28,c2:0x2f8348,r:.4});b.torus(.33,.03,0,.03,0,0xf2b33a,g({rx:PI/2,a:7,seg:28}));b.cyl(.016,.02,.12,0,.63,0,0xf2b33a,g({seg:8}));b.add(G.crescent(.085,.035),{y:.76,rz:.7,c:0xffc93c,m:.8,r:.25});
  [1,-1].forEach(function(s){b.cyl(.105,.125,.74,s*.6,-.16,0,w,{seg:16,c2:wd});b.torus(.125,.028,s*.6,.2,0,wd,{rx:PI/2,a:6,seg:18});b.lathe([[.0,0],[.12,0],[.135,.06],[.1,.15],[.03,.22],[0,.25]],s*.6,.22,0,gr,{seg:16,r:.4});b.add(G.crescent(.05,.02),{x:s*.6,y:.55,rz:.7,c:0xffc93c,m:.8,r:.25});
    b.add(archGeo(.11,.17,.03),{x:s*.27,y:-.28,z:.325,c:0x3a6d8c,r:.3});b.add(archGeo(.05,.1,.03),{x:s*.6,y:-.08,z:.115,c:0x3a6d8c,r:.3});});
  b.add(archGeo(.16,.3,.04),{x:0,y:-.32,z:.33,c:0xf2b33a,m:.6,r:.35});b.add(archGeo(.12,.25,.05),{x:0,y:-.34,z:.335,c:0x2c5a41,r:.5});
},
bedug:function(b){
  var wd=0xa5602e;b.tilt(0,.1,0,0,.0,PI/2,1,function(){
    b.lathe([[.34,-.5],[.4,-.42],[.435,-.2],[.445,0],[.435,.2],[.4,.42],[.34,.5]],0,0,0,wd,{seg:28,c2:0x8a4c22,r:.65});
    [-.5,.5].forEach(function(y){b.lathe(y>0?[[.36,-.03],[.37,.02],[.33,.05],[0,.06]]:[[0,-.06],[.33,-.05],[.37,-.02],[.36,.03]],0,y,0,0xf6e6c4,{seg:28,r:.8});});
    [-.36,.36].forEach(function(y){b.torus(.425,.035,0,y,0,0xf0dcae,{rx:PI/2,a:7,seg:28});for(var i=0;i<12;i++){var a=i/12*PI*2;b.ball(1,Math.cos(a)*.425,y,Math.sin(a)*.425,0xfff0cf,{sx:.045,sy:.06,sz:.045,ws:8,hs:6});}});
    for(var i=0;i<10;i++){var a=i/10*PI*2;b.box(.03,.62,.02,Math.cos(a)*.44,0,Math.sin(a)*.44,0x7d431d,{ry:-a+PI/2,bev:.008});}});
  [1,-1].forEach(function(s){b.box(.1,.5,.1,s*.32,-.42,.28,0x8a4c22,{rx:-.32,bev:.03});b.box(.1,.5,.1,s*.32,-.42,-.28,0x8a4c22,{rx:.32,bev:.03});b.box(.1,.09,.8,s*.32,-.34,0,0x9c5828,{bev:.03});});b.box(.74,.08,.09,0,-.5,0,0x9c5828,{bev:.03});
  b.tube([[.2,.62,.3],[.42,.72,.1]],.035,0xd9a05b,{seg:4,rs:7});b.ball(.075,.45,.735,.07,0xef5a4a,{r:.5});
},
thr:function(b){
  var gr=0x37a857,gd=0xf2b33a;
  [[-.08,.34,-.045,.12],[.07,.38,-.02,-.08],[0,.3,.01,0]].forEach(function(p,i){b.box(.72,.62,.03,p[0],p[1],p[2],[0xf4ead6,0xfff4e0,0xfffaf0][i],{rz:p[3],bev:.012,r:.85});b.box(.5,.03,.01,p[0],p[1]+.2,p[2]+.018,0x7cc78c,{rz:p[3],bev:.004});b.ball(1,p[0]+.02,p[1]+.1,p[2]+.018,0x8fd4a0,{sx:.1,sy:.1,sz:.008,rz:p[3]});});
  b.box(1.06,.74,.17,0,-.17,0,gr,{bev:.06,c2:0x23803f,r:.55});
  b.add(G.extrude([[-.5,.2],[0,-.16],[.5,.2],[.46,.24],[-.46,.24]],.05,.02),{y:0,z:.1,c:0x4cc26c,r:.55});
  b.tube([[-.5,.2,.13],[-.24,.0,.145],[0,-.165,.15],[.24,.0,.145],[.5,.2,.13]],.024,gd,g({seg:22,rs:6}));
  b.tube([[-.5,.2,.09],[-.52,-.17,.09],[-.48,-.52,.09],[0,-.54,.09],[.48,-.52,.09],[.52,-.17,.09],[.5,.2,.09]],.024,gd,g({seg:44,rs:6}));
  b.cyl(.13,.13,.06,0,-.14,.17,0xffcf4d,g({seg:22,rx:PI/2,bev:.02}));b.add(G.crescent(.07,.025),{x:-.012,y:-.14,z:.21,rz:.6,c:0xfff0b8,m:.6,r:.25});
},
decor:function(b){
  b.add(G.star(5,.34,.18,.14,.05),{x:-.3,y:.28,rz:.12,c:0xffd25a,c2:0xf0a52a,m:.5,r:.3});b.add(G.crescent(.3,.14),{x:.3,y:-.24,rz:.75,c:0xffd25a,c2:0xf0a52a,m:.5,r:.3});
  var pts=[];for(var i=0;i<=16;i++){var t=i/16;pts.push([Math.sin(t*PI*2.2)*.3*(1-.2*t)+.02,.82-t*1.5,Math.cos(t*PI*2.2)*.12]);}
  b.tube(pts,.019,0xc9923a,{seg:46,rs:6,m:.6,r:.35});var col=[0xe5434f,0x2fae6e,0x35b4e8,0xffc02e,0x9a57e0];
  for(i=1;i<10;i++){var p=pts[Math.round(i*1.6)]||pts[16],s=i%2?1:-1;b.ball(.066,p[0]+s*.045,p[1]-.05,p[2]+.05,col[i%5],{r:.2,e:.35,ws:12,hs:9});b.cyl(.024,.03,.035,p[0]+s*.03,p[1]+.005,p[2]+.035,0xffdf90,g({seg:8,bev:.006}));}
  b.torus(.05,.016,0.02,.87,.12,0xffdf90,g({a:6,seg:14}));
}};
function archGeo(w,h,d){var p=[[-w/2,-h/2],[w/2,-h/2],[w/2,h*.12]];for(var i=1;i<8;i++){var t=i/8;p.push([w/2*Math.cos(t*PI/2)*1.0,h*.12+(h*.4)*Math.sin(t*PI/2)]);}p.push([0,h*.56]);for(i=7;i>0;i--){t=i/8;p.push([-w/2*Math.cos(t*PI/2),h*.12+(h*.4)*Math.sin(t*PI/2)]);}p.push([-w/2,h*.12]);return G.extrude(p,d,d*.25);}
V.archGeo=archGeo;

/* ---------- Mutasi: warna & bahan baru + hiasan, siluet aslinya tetap ---------- */
var RAMP={golden:[0xd08a14,0xffbe2e,0xffec9a],diamond:[0x3f9fd0,0x9fe6ff,0xf2feff],celestial:[0xd58a2a,0xffdf94,0xfffbe8]};
function recolor(geo,mut){
  var r=RAMP[mut].map(function(h){return new T.Color(h);}),C=geo.attributes.color,S=geo.attributes.surf,t=new T.Color(),i,lo=1,hi=0,L=[];
  for(i=0;i<C.count;i++){var l=Math.sqrt(C.getX(i)*.3+C.getY(i)*.55+C.getZ(i)*.15);L.push(l);lo=Math.min(lo,l);hi=Math.max(hi,l);}
  for(i=0;i<C.count;i++){var k=(L[i]-lo)/Math.max(.001,hi-lo);if(k<.5)t.copy(r[0]).lerp(r[1],k*2);else t.copy(r[1]).lerp(r[2],k*2-1);
    if(mut==='celestial'){t.setRGB(C.getX(i),C.getY(i),C.getZ(i)).lerp(r[1],.14).lerp(r[2],.12);};C.setXYZ(i,t.r,t.g,t.b);
    if(mut==='golden')S.setXYZ(i,.27,.55,.07);else if(mut==='diamond')S.setXYZ(i,.07,.18,.16);else S.setXYZ(i,Math.min(S.getX(i),.38),Math.max(S.getY(i),.25),.18);}
}
function extras(b,mut){
  var i,a;
  if(mut==='golden'){for(i=0;i<5;i++){a=i/5*PI*2;b.add(G.star(4,.085,.026,.012,.006),{x:Math.cos(a)*.72,y:-.1+((i*37)%60)/90,z:Math.sin(a)*.72,ry:-a+PI/2,c:0xfff0a8,e:1,r:.3});}}
  if(mut==='diamond'){for(i=0;i<6;i++){a=i/6*PI*2+.3;b.add(G.cone(.085,.3+(i%3)*.09,5),{x:Math.cos(a)*.6,y:-.56,z:Math.sin(a)*.6,rz:-Math.cos(a)*.45,rx:Math.sin(a)*.45,c:0xe6fbff,c2:0x5fc4ee,r:.06,m:.15,e:.3});}
    for(i=0;i<4;i++){a=i/4*PI*2;b.add(G.star(4,.075,.02,.01,.005),{x:Math.cos(a)*.7,y:.15+(i%2)*.35,z:Math.sin(a)*.7,ry:-a+PI/2,c:0xffffff,e:1.2,r:.3});}}
  if(mut==='celestial'){b.torus(.34,.032,0,1.02,0,0xffd45a,{rx:PI/2.25,a:8,seg:34,m:.7,r:.22,e:.55});for(i=0;i<8;i++){a=i/8*PI*2;b.add(G.star(5,.06,.026,.02,.008),{x:Math.cos(a)*.82,y:-.25+((i*53)%80)/90,z:Math.sin(a)*.82,ry:-a+PI/2,c:i%2?0xfff3b8:0xd9b0ff,e:1.1,r:.3});}}
}
var cache={},mats={};
V.itemGeo=function(id,mut){
  mut=mut||'basic';var k=id+'_'+mut+(V.lod<1?'_ringan':'');if(cache[k])return cache[k];
  var b=new V.Builder();(MODEL[id]||MODEL.giftbox)(b);
  if(mut!=='basic'){var g0=b.geo();recolor(g0,mut);var b2=new V.Builder();b2.add(g0,{vc:true});extras(b2,mut);return (cache[k]=b2.geo());}
  return (cache[k]=b.geo());
};
V.itemMesh=function(id,mut){
  var k=mut==='diamond'?'d':(mut&&mut!=='basic'?'g':'b');
  var m=mats[k]||(mats[k]=V.clay({rim:k==='d'?1.1:.55,env:k==='b'?1:1.35}));
  var ms=new T.Mesh(V.itemGeo(id,mut),m);ms.castShadow=true;ms.receiveShadow=true;return ms;
};
})();
