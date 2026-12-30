/* ============================================================================
   STEAL THE LEBARAN — KARAKTER PEMAIN 3D
   Tiap karakter = satu SkinnedMesh (1 draw call) dengan rangka 17 tulang dan
   animasi prosedural: diam, jalan, lari, membawa barang, mengambil, tertangkap,
   dan merayakan. Semua perpindahan pose dilebur halus.
   ============================================================================ */
(function(){
"use strict";
var T=THREE,V=window.V3,smooth=V.smooth,clamp=V.clamp,PI=Math.PI;

/* ---------- Pilihan karakter (dipakai game.js untuk menu CHARACTER) ---------- */
V.OUTFITS=[
 {name:'Santri Cilik',tag:'Gamis putih, kopiah motif, ransel penuh buku',shirt:0xf7f8fc,skin:0xf4bd94,head:'kummah',body:'robe',robe:0xf8f9fd,robe2:0xdfe5f2,shoe:0x9a5228,glasses:0x7a452a,brow:0x4a2c1c,hair:0x4b3225,pack:0x9a6a43,mouth:'o'},
 {name:'Hijab Anggun',tag:'Hijab lembayung, gamis khaki, bros emas',shirt:0xb9a6ae,skin:0xffd9c2,head:'hijab',hijab:0xb7a5ad,hijab2:0x94808c,body:'robe',robe:0xc9a86c,robe2:0xa8854b,shoe:0xb0602c,brow:0x7a5040,girl:true,jewel:true,mouth:'smile'},
 {name:'Koko Biru',tag:'Baju koko biru bordir emas dan peci hitam',shirt:0x2f6fe0,skin:0xe9a877,head:'peci',peci:0x20222c,hair:0x1e1a1c,body:'koko',top:0x2b67d8,top2:0x1c4aa8,trim:0xf2b33a,pants:0x23293d,shoe:0xffffff,brow:0x33241c,mouth:'grin'},
 {name:'Hijab Pink',tag:'Hijab pink, gamis hitam, sepatu putih',shirt:0xf59ab6,skin:0xffd6ba,head:'hijab',hijab:0xf59ab6,hijab2:0xd9708f,body:'robe',robe:0x3c3c4a,robe2:0x26262f,shoe:0xffffff,brow:0x5a3a34,girl:true,mouth:'smile'},
 {name:'Puffer Hitam',tag:'Jaket puffer, topi hitam, papan skate',shirt:0x2b2d36,skin:0xf0b488,head:'cap',capc:0x1b1d25,hair:0x2a201c,body:'puffer',top:0x2f323d,top2:0x1c1e26,trim:0xff7a3a,pants:0x4d5568,shoe:0xff7a3a,brow:0x2c1f19,skate:true,mouth:'grin'},
 {name:'Koko Hijau Emas',tag:'Koko hijau, sarung emas, peci berpita',shirt:0x1da851,skin:0xe0a070,head:'peci',peci:0x14583a,band:0xf2b33a,hair:0x1e1a1c,body:'koko',top:0x1fa257,top2:0x0f7a3d,trim:0xffc94a,sarong:0xb9822a,sarong2:0x6d3f14,shoe:0x7a4a28,brow:0x33241c,mouth:'smile'}
];

var DEF=[['root',null,0,0,0],['hips','root',0,1.0,0],['chest','hips',0,1.35,0],['head','chest',0,2.06,0],['eyes','head',0,2.62,.5],
 ['armL','chest',.42,1.84,0],['foreL','armL',.6,1.48,.01],['handL','foreL',.74,1.15,.04],
 ['armR','chest',-.42,1.84,0],['foreR','armR',-.6,1.48,.01],['handR','foreR',-.74,1.15,.04],
 ['legL','hips',.2,.98,0],['shinL','legL',.2,.56,.02],['legR','hips',-.2,.98,0],['shinR','legR',-.2,.56,.02],
 ['cape','chest',0,1.9,-.22],['tass','chest',0,1.93,.34]];

/* ---------- Potongan tubuh ---------- */
function robeWeights(topY,hemY,k){return function(x,y,z,o,B){
  o[0]=B.chest;o[1]=B.hips;o[2]=B.legL;o[3]=B.legR;
  if(y>1.1){var w=smooth(1.1,1.55,y);o[4]=w;o[5]=1-w;}
  else{var lw=smooth(1.02,hemY,y)*k,l=smooth(-.3,.3,x);o[4]=0;o[5]=1-lw;o[6]=lw*l;o[7]=lw*(1-l);}
};}
function foldLathe(prof,seg,folds,amp,sz,cut){
  /* Lathe dengan lipatan kain yang makin dalam ke arah kelim. */
  if(prof[0][1]>prof[prof.length-1][1])prof=prof.slice().reverse(); /* profil harus dari bawah ke atas agar sisi luar menghadap keluar */
  var g=G().lathe(prof,seg).clone(),P=g.attributes.position,y0=1e9,y1=-1e9,i;
  for(i=0;i<P.count;i++){y0=Math.min(y0,P.getY(i));y1=Math.max(y1,P.getY(i));}
  for(i=0;i<P.count;i++){var x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=Math.atan2(z,x),t=1-(y-y0)/(y1-y0),r=1+amp*t*t*Math.cos(a*folds+.6);
    P.setXYZ(i,x*r,cut?y+cut(a,t):y,z*r*sz);}
  g.computeVertexNormals();
  /* jahit normal di sambungan lathe (kolom pertama = kolom terakhir) */
  var N=g.attributes.normal,rows=prof.length,last=P.count-rows;
  for(i=0;i<rows;i++){var nx=N.getX(i)+N.getX(last+i),ny=N.getY(i)+N.getY(last+i),nz=N.getZ(i)+N.getZ(last+i),l=Math.hypot(nx,ny,nz)||1;N.setXYZ(i,nx/l,ny/l,nz/l);N.setXYZ(last+i,nx/l,ny/l,nz/l);}
  return g;
}
function G(){return V.geo;}

function armPart(b,sd,o){
  var S=sd>0?'L':'R',sl=o.top||o.robe,sl2=o.top2||o.robe2||sl,puff=o.body==='puffer';
  var pts=[[sd*.36,1.87,0],[sd*.5,1.68,0],[sd*.6,1.48,.01],[sd*.68,1.3,.02],[sd*.73,1.18,.035]];
  var wf=function(x,y,z,out,B){var w=smooth(1.58,1.38,y);out[0]=B['arm'+S];out[1]=B['fore'+S];out[4]=1-w;out[5]=w;};
  var rad=puff?function(t){return .2+.035*Math.abs(Math.sin(t*PI*3));}:function(t){return V.lerp(.205,.16,smooth(0,.8,t));};
  b.add(G().tube(pts,rad,puff?18:12,12),{c:sl,c2:sl2,r:puff?.45:.82,wf:wf});
  b.ball(puff?.23:.196,sd*.385,1.85,0,sl,{r:puff?.45:.82,b:'arm'+S});
  /* manset */
  b.torus(puff?.15:.148,.04,sd*.735,1.17,.036,o.trim&&!puff?o.trim:V.shade(sl,-.12),{a:8,seg:16,rx:PI/2,ry:sd*.42,r:.7,b:'fore'+S,m:o.trim&&!puff?.35:0});
  b.ball(1,sd*.732,1.18,.035,V.shade(sl2,-.45),{sx:.14,sy:.03,sz:.14,rz:sd*.42,b:'fore'+S,r:1,ws:12,hs:6});
  /* tangan */
  b.sculpt([{p:[sd*.765,1.06,.045],r:[.1,.115,.115],c:o.skin,b:'hand'+S},
    {t:'c',a:[sd*.75,1.09,.12],e:[sd*.71,1.03,.2],ra:.045,rb:.04,k:.05,c:o.skin,b:'hand'+S},
    {t:'c',a:[sd*.79,1.0,.1],e:[sd*.78,.92,.12],ra:.042,rb:.038,k:.03,c:o.skin,b:'hand'+S},
    {t:'c',a:[sd*.8,.99,.03],e:[sd*.79,.9,.04],ra:.044,rb:.038,k:.03,c:o.skin,b:'hand'+S},
    {t:'c',a:[sd*.79,1.0,-.04],e:[sd*.78,.92,-.045],ra:.042,rb:.036,k:.03,c:o.skin,b:'hand'+S}],{cell:.042});
}
function legPart(b,sd,o){
  var S=sd>0?'L':'R',long=o.body==='robe'||o.sarong,pc=long?V.shade(o.skin,-.05):o.pants;
  var wf=function(x,y,z,out,B){var w=smooth(.68,.44,y);out[0]=B['leg'+S];out[1]=B['shin'+S];out[4]=1-w;out[5]=w;};
  b.add(G().tube([[sd*.2,1.0,0],[sd*.2,.78,.01],[sd*.2,.56,.02],[sd*.2,.34,.01],[sd*.2,.17,0]],function(t){return long?.12:V.lerp(.2,.165,t);},10,12),{c:pc,c2:V.shade(pc,-.15),r:.85,wf:wf});
  if(!long)b.torus(.15,.04,sd*.2,.21,0,V.shade(pc,-.2),{a:8,seg:14,rx:PI/2,b:'shin'+S});
  else b.cyl(.13,.13,.14,sd*.2,.24,0,0xffffff,{b:'shin'+S,seg:12});
  /* sepatu */
  b.sculpt([{p:[sd*.21,.13,.16],r:[.175,.15,.2],c:o.shoe,b:'shin'+S},{p:[sd*.205,.15,-.02],r:[.15,.17,.17],k:.12,c:o.shoe,b:'shin'+S}],{cell:.055,floor:.05,bones:b.bones});
  b.add(G().ball(16,6),{x:sd*.208,y:.045,z:.075,sx:.195,sy:.05,sz:.3,c:o.shoe===0xffffff?0xd9dde6:V.shade(o.shoe,-.45),r:.8,b:'shin'+S});
  for(var i=0;i<3;i++)b.box(.14,.022,.03,sd*.208,.26-i*.03,.08+i*.055,o.shoe===0xffffff?0xaeb6c6:V.shade(o.shoe,.35),{b:'shin'+S,bev:.01,rx:.5});
}

function headPart(b,o){
  var sk=o.skin,bl=V.shade(sk,0),girl=o.girl,ez=.505;
  b.sculpt([{p:[0,2.6,0],r:[girl?.55:.6,.545,.545],c:sk,s:[.55,0,0],b:'head'},{p:[girl?.21:.27,2.42,girl?.2:.17],r:girl?.25:.29,k:.18,c:sk,s:[.55,0,0],b:'head'},{p:[girl?-.21:-.27,2.42,girl?.2:.17],r:girl?.25:.29,k:.18,c:sk,s:[.55,0,0],b:'head'},
    {p:[0,2.27,.17],r:[.24,.16,.24],k:.16,c:sk,s:[.55,0,0],b:'head'},{t:'c',a:[0,2.2,0],e:[0,1.9,0],ra:.17,k:.08,c:V.shade(bl,-.12),s:[.6,0,0],b:'head'},
    {p:[.4,2.42,.42],r:[.17,.12,.17],paint:.62,kc:.16,c:0xff6f6a},{p:[-.4,2.42,.42],r:[.17,.12,.17],paint:.62,kc:.16,c:0xff6f6a}],{cell:.085});
  /* telinga & hidung */
  if(!girl){[1,-1].forEach(function(s){b.ball(.13,s*.61,2.52,0,sk,{sx:.6,sy:1.1,sz:.85,r:.55,b:'head'});b.ball(.075,s*.655,2.52,.035,V.shade(sk,-.2),{sx:.5,sy:1.1,sz:.8,r:.6,b:'head'});});}
  b.ball(girl?.048:.072,0,2.475,.575,girl?V.shade(sk,-.06):V.shade(sk,-.08),{sx:1.1,b:'head',r:.45});
  /* mata: sklera, iris, pupil, dua kilau */
  [1,-1].forEach(function(s){
    var ex=s*.225,ey=2.6;
    b.ball(1,ex,ey,ez-.035,0xffffff,{sx:girl?.118:.13,sy:girl?.152:.155,sz:.075,r:.18,b:'eyes',ws:16,hs:12});
    b.ball(1,ex-s*.008,ey-.004,ez+.012,girl?0x6a3e22:0x8a4f1e,{sx:girl?.1:.092,sy:girl?.128:.102,sz:.045,r:.15,b:'eyes',ws:16,hs:12});
    b.ball(1,ex-s*.008,ey-.004,ez+.034,0x17100e,{sx:.058,sy:girl?.082:.064,sz:.03,r:.1,b:'eyes'});
    b.ball(1,ex-s*.008+.034,ey+.048,ez+.058,0xffffff,{sx:.03,sy:.034,sz:.014,r:.3,e:.9,b:'eyes',ws:8,hs:6});
    b.ball(1,ex-s*.008-.032,ey-.046,ez+.054,0xffffff,{sx:.014,sy:.016,sz:.01,r:.3,e:.7,b:'eyes',ws:8,hs:6});
    if(girl){b.tube([[ex-s*.1,ey+.115,ez+.02],[ex,ey+.163,ez+.03],[ex+s*.1,ey+.125,ez],[ex+s*.165,ey+.15,ez-.045]],.018,0x2a1a18,{b:'eyes',seg:10,rs:6,r:.6,taper:.007});
      b.tube([[ex+s*.105,ey+.07,ez],[ex+s*.17,ey+.075,ez-.045]],.012,0x2a1a18,{b:'eyes',seg:4,rs:5,r:.6,taper:.004});}
    var by=girl?2.815:2.79;
    b.tube([[ex-s*.1,by+(girl?.012:.006),ez+.03],[ex+s*.01,by+(girl?.034:.042),ez+.014],[ex+s*.135,by-(girl?.02:.012),ez-.05]],girl?.02:.036,o.brow,{b:'head',seg:8,rs:7,r:.8,taper:girl?.01:.022});
  });
  /* mulut */
  if(o.mouth==='o'){b.ball(1,0,2.275,.565,0x7a2320,{sx:.062,sy:.068,sz:.03,r:.6,b:'head'});b.ball(1,0,2.25,.58,0xe8686a,{sx:.04,sy:.032,sz:.022,r:.5,b:'head'});b.torus(.064,.013,0,2.275,.572,V.shade(sk,-.18),{b:'head',a:6,seg:18,r:.6});}
  else if(o.mouth==='grin'){b.add(G().lathe([[0,-.09],[.05,-.078],[.09,-.045],[.115,0],[0,0]],16),{x:0,y:2.3,z:.548,sz:.45,c:0x8a2422,r:.6,b:'head',rx:-.12});b.box(.17,.034,.03,0,2.288,.585,0xffffff,{b:'head',bev:.012,rx:-.12});b.ball(1,0,2.235,.578,0xef7376,{sx:.055,sy:.025,sz:.02,b:'head'});}
  else{b.tube([[-.095,2.315,.56],[-.045,2.28,.585],[0,2.27,.592],[.045,2.28,.585],[.095,2.315,.56]],.0155,0xb0483f,{b:'head',seg:12,rs:6,r:.6});}
  /* rambut */
  if(!girl)b.sculpt([{p:[0,2.72,-.075],r:[.635,.55,.555],c:o.hair,s:[.75,0,0],b:'head'},{p:[0,2.36,.52],r:[.68,.52,.62],sub:1,k:.06,nc:1},{p:[0,2.62,.62],r:[.5,.34,.4],sub:1,k:.05,nc:1},{p:[0,1.95,.05],r:[.8,.36,.8],sub:1,k:.05,nc:1}],{cell:.085});
  if(o.glasses){
    [1,-1].forEach(function(s){b.torus(.205,.024,s*.24,2.585,.6,o.glasses,{a:8,seg:28,b:'head',r:.35,ry:s*.13});b.tube([[s*.44,2.6,.565],[s*.6,2.6,.34],[s*.645,2.58,.02]],.02,o.glasses,{b:'head',seg:8,rs:6,r:.35});});
    b.tube([[-.045,2.61,.63],[0,2.63,.645],[.045,2.61,.63]],.02,o.glasses,{b:'head',seg:6,rs:6,r:.35});
  }
  b.at(0,o.head==='kummah'?.045:.035,0,0,1,function(){
  if(o.head==='kummah')kummah(b);
  if(o.head==='peci'){
    b.lathe([[.0,2.8],[.6,2.8],[.625,2.83],[.615,2.9],[.565,3.27],[.54,3.33],[.49,3.35],[0,3.3]],0,0,0,o.peci,{seg:28,sz:.95,r:.78,b:'head',rx:-.04});
    if(o.band){b.torus(.612,.028,0,2.87,-.11,o.band,{rx:PI/2,a:6,seg:28,b:'head',m:.7,r:.3});for(var i=0;i<12;i++){var a=i/12*PI*2;b.add(new T.OctahedronGeometry(1),{x:Math.sin(a)*.6,y:3.03,z:Math.cos(a)*.57-.12,ry:a,sx:.05,sy:.07,sz:.022,c:o.band,m:.7,r:.3,b:'head'});}}
  }
  if(o.head==='cap'){
    b.lathe([[0,2.79],[.62,2.79],[.64,2.84],[.61,3.02],[.5,3.2],[.3,3.3],[0,3.33]],0,0,-.02,o.capc,{seg:24,sz:.96,r:.75,b:'head'});
    b.add(G().ball(18,8),{x:0,y:2.85,z:.56,sx:.46,sy:.05,sz:.4,rx:.12,c:o.capc,c2:o.trim,r:.7,b:'head'});
    b.ball(.05,0,3.33,-.02,o.trim,{b:'head'});b.add(G().star(5,.12,.055,.04),{x:0,y:3.03,z:.56,rx:-.32,c:0xffffff,b:'head',r:.5});
  }});
}
function kummah(b){
  /* Kopiah bordir: pita, motif wajik biru, dan sulur krem dibuat timbul. */
  b.lathe([[.0,2.82],[.6,2.82],[.625,2.85],[.625,2.92],[.615,3.18],[.6,3.3],[.52,3.41],[.32,3.47],[0,3.49]],0,0,-.02,0xeee7dc,{seg:32,sz:.95,r:.92,b:'head'});
  function band(y,r,t,c){b.torus(r,t,0,y,-.02,c,{rx:PI/2,a:6,seg:34,sy:.95,b:'head',r:.9});}
  b.lathe([[.632,2.93],[.638,3.0],[.633,3.12],[.622,3.2]],0,0,-.02,0xa98d7b,{seg:32,sz:.95,r:.95,b:'head'});
  band(2.86,.628,.03,0xfbf7f0);band(2.925,.632,.016,0x5d84c4);band(3.205,.622,.016,0x5d84c4);band(3.25,.612,.02,0xfbf7f0);
  var oct=new T.OctahedronGeometry(1);
  for(var i=0;i<14;i++){var a=i/14*PI*2,x=Math.sin(a),z=Math.cos(a)*.95;
    b.add(oct,{x:x*.638,y:3.065,z:z*.638-.02,ry:a,sx:.075,sy:.105,sz:.02,c:0xf8f3ea,r:.9,b:'head'});
    b.add(oct,{x:x*.646,y:3.065,z:z*.646-.02,ry:a,sx:.045,sy:.07,sz:.022,c:0x5d84c4,r:.9,b:'head'});
    var a2=a+PI/14;x=Math.sin(a2);z=Math.cos(a2)*.95;
    b.ball(.028,x*.638,3.125,z*.638-.02,0xf8f3ea,{b:'head',r:.9,ws:8,hs:6});b.ball(.028,x*.64,3.0,z*.64-.02,0xf8f3ea,{b:'head',r:.9,ws:8,hs:6});
    if(i%2===0){b.add(oct,{x:Math.sin(a)*.5,y:3.415,z:Math.cos(a)*.475-.02,ry:a,rx:-1.0,sx:.05,sy:.08,sz:.018,c:0x5d84c4,r:.9,b:'head'});}}
}
function hijab(b,o){
  var h=o.hijab,h2=o.hijab2;
  /* kerudung membungkus kepala dengan bukaan wajah */
  b.sculpt([{p:[0,2.66,-.06],r:[.71,.7,.68],c:h,s:[.8,0,0],b:'head'},{p:[0,2.1,.04],r:[.44,.24,.42],k:.2,c:h,s:[.8,0,0],b:'head'},{p:[0,2.28,-.3],r:[.5,.42,.36],k:.2,c:h2,kc:.2,s:[.8,0,0],b:'head'},
    {p:[0,2.52,.68],r:[.475,.475,.5],sub:1,k:.07,kc:.05,c:h2}],{cell:.085});
  /* ciput putih di dahi */
  b.sculpt([{p:[0,2.62,0],r:[.635,.605,.585],c:0xffffff,s:[.85,0,0],b:'head'},{p:[0,2.38,.6],r:[.56,.5,.5],sub:1,k:.03,nc:1},{p:[0,2.62,-.5],r:[.8,.9,.72],sub:1,k:.02,nc:1}],{cell:.075});
  /* lipatan melingkar di wajah */
  var ring=[];for(var i=0;i<=20;i++){var a=-.35*PI+i/20*1.7*PI;ring.push([Math.cos(a+PI*.0)*.5,2.5+Math.sin(a)*.5,.4+Math.cos(a*1.0)*0-.1*Math.abs(Math.cos(a))]);}
  b.tube(ring.slice(0,21),.045,h,{seg:30,rs:8,r:.8,b:'head'});
  /* kain leher bertumpuk */
  b.torus(.33,.105,0,2.04,.05,h,{rx:PI/2-.18,a:10,seg:24,b:'chest',r:.8});b.torus(.38,.1,0,1.93,.05,V.shade(h,-.06),{rx:PI/2-.1,a:10,seg:24,b:'chest',r:.8});
  /* cape: depan lebih pendek, samping & belakang jatuh sampai siku */
  var cape=foldLathe([[.2,2.06],[.36,1.98],[.5,1.86],[.6,1.7],[.68,1.5],[.76,1.3],[.8,1.2]],44,11,.07,.86,function(a,t){var f=Math.max(0,Math.sin(a));return t*t*(f*f*.34-Math.max(0,-Math.sin(a))*.2);});
  var wf=function(x,y,z,out,B){var t=smooth(1.8,1.2,y),side=smooth(.3,.62,Math.abs(x)),bk=smooth(.1,-.4,z);out[0]=B.chest;out[1]=B.cape;out[2]=x>0?B.armL:B.armR;out[5]=t*bk*.85;out[6]=t*side*.38*(1-bk*.6);out[4]=Math.max(0,1-out[5]-out[6]);};
  b.add(cape,{c:h,c2:h2,r:.82,wf:wf});
  var inner=cape.clone();inner.scale(.975,1,.975);var ix=inner.index.array.slice();for(var k=0;k<ix.length;k+=3){var q=ix[k];ix[k]=ix[k+1];ix[k+1]=q;}inner.setIndex(new T.BufferAttribute(ix,1));var N=inner.attributes.normal;for(k=0;k<N.count;k++)N.setXYZ(k,-N.getX(k),-N.getY(k),-N.getZ(k));
  b.add(inner,{c:V.shade(h2,-.3),r:.95,wf:wf});
  if(o.jewel){
    /* bando emas + bunga bros */
    var arc=[];for(i=0;i<=16;i++){var u=i/16*PI;arc.push([Math.cos(u)*.7,2.62+Math.sin(u)*.735,.07]);}
    b.tube(arc,.024,0xe9a04a,{seg:26,rs:7,m:.75,r:.3,b:'head'});
    [[.56,3.05,.18,1],[-.6,2.96,.16,.7],[-.67,2.76,.14,.5]].forEach(function(p){for(var j=0;j<5;j++){var a=j/5*PI*2;b.ball(.05*p[3],p[0]+Math.cos(a)*.055*p[3],p[1]+Math.sin(a)*.055*p[3],p[2]+.05,0xf6c98a,{m:.5,r:.3,b:'head',ws:8,hs:6});}b.ball(.04*p[3],p[0],p[1],p[2]+.08,0xffffff,{e:.25,r:.2,b:'head',ws:8,hs:6});});
    /* kalung mutiara + liontin bunga */
    for(i=0;i<=16;i++){var a3=-.0+i/16*PI;b.ball(.026,Math.cos(a3)*.24,1.86-Math.sin(a3)*.32,.5+Math.sin(a3)*.09,0xf3c7a0,{m:.4,r:.3,b:'tass',ws:8,hs:6});}
    b.box(.06,.2,.03,0,1.44,.6,0xe0a03a,{m:.7,r:.3,b:'tass',bev:.012});
    for(i=0;i<5;i++){var a4=i/5*PI*2+.3;b.ball(.05,Math.cos(a4)*.055,1.31+Math.sin(a4)*.055,.61,0xf08aa0,{r:.35,b:'tass',ws:8,hs:6});}b.ball(.034,0,1.31,.65,0xffd9a0,{b:'tass',ws:8,hs:6});
  }
}
function bodyPart(b,o){
  if(o.body==='robe'){
    var prof=[[.16,2.04],[.3,1.98],[.42,1.86],[.465,1.68],[.45,1.42],[.46,1.2],[.5,.95],[.55,.7],[.6,.47],[.63,.33],[.6,.3]];
    b.add(foldLathe(prof,40,8,.05,.84),{c:o.robe,c2:o.robe2,r:.86,wf:robeWeights(2,.33,.8)});
    b.add(G().cyl(.585,.585,.02,28,.005),{y:.345,sz:.84,c:0x2a2430,r:1,wf:robeWeights(2,.33,.8)});
    b.torus(.615,.022,0,.325,0,V.shade(o.robe2,.1),{rx:PI/2,a:6,seg:36,sy:.84,r:.8,wf:robeWeights(2,.33,.8)});
    if(o.girl){b.torus(.458,.045,0,1.3,0,o.jewel?0xc9813a:V.shade(o.robe,.12),{rx:PI/2,a:8,seg:30,sy:.85,sz:1.3,r:.55,b:'hips'});if(o.jewel)b.box(.16,.15,.05,0,1.3,.4,0xe7b04a,{m:.75,r:.28,b:'hips',bev:.03});}
    else{/* kerah, belahan, dan rumbai */
      b.torus(.235,.042,0,2.0,.02,0xffffff,{rx:PI/2-.12,a:8,seg:22,r:.8,b:'chest'});
      b.box(.075,.6,.03,0,1.62,.395,0xffffff,{rx:.02,b:'chest',bev:.012,r:.85});[1,-1].forEach(function(s){b.box(.012,.6,.02,s*.05,1.62,.398,0xc9d1e4,{b:'chest',bev:.004});});
      b.tube([[.03,1.96,.27],[.11,1.92,.36],[.15,1.8,.415]],.016,0xe6ebf5,{b:'tass',seg:8,rs:6});b.ball(.036,.15,1.79,.42,0xffffff,{b:'tass',ws:8,hs:6});b.cone(.045,.17,.15,1.69,.43,0xf4f7ff,{b:'tass',seg:10});}
  }else{
    var puff=o.body==='puffer';
    var p2=puff?[[.14,2.05],[.34,2.0],[.47,1.9],[.53,1.79],[.49,1.7],[.55,1.59],[.51,1.48],[.56,1.37],[.51,1.26],[.545,1.15],[.5,1.02],[.44,.98],[0,1.0]]
      :[[.16,2.05],[.3,1.99],[.42,1.88],[.465,1.7],[.45,1.45],[.455,1.2],[.475,1.0],[.485,.86],[.46,.83],[0,.86]];
    var wf=function(x,y,z,out,B){var w=smooth(1.1,1.55,y);out[0]=B.chest;out[1]=B.hips;out[4]=w;out[5]=1-w;};
    b.add(foldLathe(p2,34,6,puff?.01:.03,.86),{c:o.top,c2:o.top2,r:puff?.42:.85,wf:wf});
    b.ball(1,0,.92,0,o.sarong||o.pants,{sx:.4,sy:.2,sz:.34,b:'hips',r:.85});
    if(puff){b.torus(.27,.09,0,2.03,.0,o.top,{rx:PI/2-.1,a:10,seg:22,r:.45,b:'chest'});b.box(.045,.95,.03,0,1.52,.475,0xd8dce6,{b:'chest',bev:.012,m:.7,r:.3});b.box(.17,.1,.03,.24,1.72,.445,o.trim,{b:'chest',bev:.02});}
    else{
      b.torus(.225,.05,0,2.02,.02,V.shade(o.top,-.08),{rx:PI/2-.12,a:8,seg:22,r:.8,b:'chest'});b.torus(.228,.016,0,2.065,.02,o.trim,{rx:PI/2-.12,a:6,seg:22,m:.7,r:.3,b:'chest'});
      b.box(.1,.68,.03,0,1.63,.395,V.shade(o.top,-.12),{b:'chest',bev:.012,rx:.01});
      for(var i=0;i<4;i++)b.ball(.026,0,1.88-i*.155,.42,o.trim,{m:.8,r:.25,b:'chest',ws:8,hs:6});
      /* bordir dada */
      var oct=new T.OctahedronGeometry(1);[1,-1].forEach(function(s){for(var r=0;r<3;r++)for(var c=0;c<3-(r>1?1:0);c++){var x=s*(.12+c*.1),y=1.86-r*.13-c*.012,z=Math.sqrt(Math.max(.02,1-(x/.46)*(x/.46)))*.395+.006;b.add(oct,{x:x,y:y,z:z,ry:x*1.3,sx:.036,sy:.05,sz:.014,c:o.trim,m:.7,r:.3,b:'chest'});}});
      b.torus(.482,.02,0,.89,0,o.trim,{rx:PI/2,a:6,seg:34,sy:.86,m:.7,r:.3,b:'hips'});
    }
    if(o.sarong){
      var cA=new T.Color(o.sarong),cB=new T.Color(o.sarong2);
      b.add(foldLathe([[.44,.98],[.47,.88],[.475,.7],[.49,.5],[.5,.36],[.48,.33]],48,5,.05,.86),{r:.8,wf:robeWeights(2,.33,.78),cf:function(x,y,z){var k=((Math.round((Math.atan2(z,x)/PI+1)*24)%6)+6)%6;return k<2?cB:cA;}});
      [[.72,.482],[.5,.496]].forEach(function(h){b.torus(h[1],.016,0,h[0],0,0xf3cf7a,{rx:PI/2,a:6,seg:36,sy:.86,m:.6,r:.35,wf:robeWeights(2,.33,.78)});});
      b.torus(.492,.024,0,.35,0,o.sarong2,{rx:PI/2,a:6,seg:36,sy:.86,wf:robeWeights(2,.33,.78)});
      b.add(G().cyl(.46,.46,.02,24,.005),{y:.37,sz:.84,c:0x2a1c12,r:1,wf:robeWeights(2,.33,.78)});
    }
  }
  if(o.pack){
    var c=o.pack,cd=V.shade(c,-.25);
    b.box(.62,.72,.32,0,1.52,-.56,c,{b:'cape',bev:.11,r:.75});b.box(.46,.34,.14,0,1.37,-.76,V.shade(c,.1),{b:'cape',bev:.06,r:.75});b.box(.5,.1,.18,0,1.56,-.745,cd,{b:'cape',bev:.04,r:.75});
    b.box(.08,.16,.06,0,1.49,-.84,0xe8b85a,{b:'cape',bev:.02,m:.7,r:.3});
    [1,-1].forEach(function(s){b.tube([[s*.24,1.86,-.42],[s*.27,2.02,-.12],[s*.29,1.92,.22],[s*.31,1.62,.36],[s*.37,1.34,.22],[s*.36,1.22,-.2],[s*.28,1.22,-.45]],.052,cd,{b:'chest',seg:22,rs:8,sz:1.02,r:.8});b.box(.1,.08,.05,s*.31,1.62,.41,0xe8b85a,{b:'chest',bev:.02,m:.7,r:.3});b.box(.14,.34,.2,s*.36,1.4,-.56,V.shade(c,-.08),{b:'cape',bev:.05,r:.75});});
    /* buku pelajaran & penggaris menyembul dari ransel */
    [[-.17,0xf09a3a,.42,.05],[-.045,0x2f8fa8,.5,-.04],[.08,0x58b45a,.38,.03]].forEach(function(k){b.box(.1,k[2],.24,k[0],1.9+k[2]*.18,-.56,k[1],{b:'cape',bev:.02,rz:k[3],r:.6});b.box(.07,k[2]*.96,.2,k[0],1.91+k[2]*.2,-.57,0xfff6e4,{b:'cape',bev:.01,rz:k[3],r:.9});});
    b.box(.07,.62,.025,.2,2.0,-.52,0xe3b572,{b:'cape',bev:.01,rz:-.22,r:.7});
  }
  if(o.skate){
    b.tilt(0,1.55,-.52,0,0,.55,1,function(){b.box(.32,1.15,.06,0,0,0,0xff5a4a,{b:'cape',bev:.03,r:.4});b.ball(1,0,.57,0,0xff5a4a,{sx:.16,sy:.13,sz:.032,b:'cape',r:.4});b.ball(1,0,-.57,0,0xff5a4a,{sx:.16,sy:.13,sz:.032,b:'cape',r:.4});
      b.add(G().star(5,.13,.06,.02,.01),{z:-.04,c:0xffd24a,b:'cape',r:.4});[.36,-.36].forEach(function(y){b.box(.26,.05,.06,0,y,-.06,0xc3cad6,{b:'cape',m:.8,r:.3,bev:.02});[.14,-.14].forEach(function(x){b.cyl(.06,.06,.06,x,y,-.1,0x37d0e8,{b:'cape',rz:PI/2,seg:12,r:.35});});});});
    b.tube([[-.34,1.88,-.36],[-.3,2.02,.0],[-.12,1.86,.43],[.14,1.62,.535],[.4,1.34,.42],[.53,1.2,.1],[.42,1.1,-.35]],.04,0x14151a,{b:'chest',seg:14,rs:6});
  }
}

/* ---------- Rakit karakter ---------- */
var bentuk=new Map();
V.makeHuman=function(o,ghost){ /* ghost: memudar saat menutupi kamera (dipakai bot) */
  var sk=V.skeleton(DEF),geo=bentuk.get(o);
  if(!geo){var b=new V.Builder(sk.map); /* sekali dipahat, dipakai pemain, bot, potret, dan jendela Character */
    bodyPart(b,o);headPart(b,o);if(o.head==='hijab')hijab(b,o);
    [1,-1].forEach(function(s){armPart(b,s,o);legPart(b,s,o);});
    geo=b.geo();geo.userData.tris=b.tris();bentuk.set(o,geo);}
  var mat=V.clay({rim:.45,fade:!!ghost}),mesh=V.skinned(geo,sk,mat,3.4,1.8),g=new T.Group();g.add(mesh);
  g.userData.rig=new HumanRig(sk.by,mat,o);g.userData.tris=geo.userData.tris;
  g.userData.headTop=o.head==='kummah'?3.53:(o.head==='hijab'?3.36:3.39);
  return g;
};

/* ---------- Animator manusia ---------- */
function HumanRig(B,mat,o){
  this.B=B;this.mat=mat;this.robe=o.body==='robe'||!!o.sarong;this.ph=Math.random()*6;this.run=0;this.car=0;this.lean=0;this.turn=0;this.t=Math.random()*10;
  this.blink=1+Math.random()*3;this.cape=0;this.capeV=0;this.tass=0;this.tassV=0;this.pick=0;this.joy=0;this.dizzy=0;this.dz=0;this.jy=0;this.squash=0;this.sqV=0;this.step=false;this.lookY=0;this.wave=0;this.wv=0;
}
V.HumanRig=HumanRig;
HumanRig.prototype.pickup=function(){this.pick=1;};
HumanRig.prototype.celebrate=function(s){this.joy=s||1.4;};
HumanRig.prototype.caught=function(s){this.dizzy=s||1;};
/* st: {speed, turn, carry, talk} — dipanggil tiap frame, semua nilai dilebur dengan damp */
HumanRig.prototype.update=function(dt,st){
  var B=this.B,D=V.damp,s=st.speed||0;this.t+=dt;var t=this.t;
  this.run=D(this.run,clamp(s/7,0,1),s>0.2?12:9,dt);var rw=this.run,fast=clamp((s-8)/12,0,1);
  this.car=D(this.car,st.carry?1:0,11,dt);this.turn=D(this.turn,clamp((st.turn||0)*.09,-.35,.35),8,dt);
  this.pick=Math.max(0,this.pick-dt*3.2);this.joy=Math.max(0,this.joy-dt);this.dizzy=Math.max(0,this.dizzy-dt);this.dz=D(this.dz,this.dizzy>0?1:0,14,dt);this.wv=D(this.wv,this.wave&&s<.2?1:0,8,dt);
  var stride=this.robe?3.5+s*.11:4+s*.12;this.ph+=dt*(s/stride)*PI*2;
  var ph=this.ph,sn=Math.sin(ph),cs=Math.cos(ph),c=this.car,dz=this.dz,idle=1-rw;
  /* langkah kaki → efek debu & suara (dibaca game.js) */
  this.step=false;var half=Math.floor(ph/PI);if(half!==this._half){if(rw>.35)this.step=true;this._half=half;if(rw>.35)this.sqV-=1.1*rw;}
  this.sqV+=(-this.squash*240-this.sqV*16)*dt;this.squash+=this.sqV*dt;
  /* kaki */
  var A=(this.robe?.78:.95)+fast*.2,K=this.robe?1.0:1.35;
  B.legL.rotation.x=(-sn*A-.08)*rw;B.legR.rotation.x=(sn*A-.08)*rw;
  B.shinL.rotation.x=(Math.max(0,cs)*K+.12)*rw+.02;B.shinR.rotation.x=(Math.max(0,-cs)*K+.12)*rw+.02;
  B.legL.rotation.z=.03*idle;B.legR.rotation.z=-.03*idle;
  /* pinggul & badan */
  var bob=Math.abs(cs)*(.13+fast*.05)*rw,br=Math.sin(t*2.1);
  B.hips.position.y=B.hips.userData.rest.y+bob+br*.012*idle-.04*rw-(this.pick>0?Math.sin(this.pick*PI)*.22:0);
  B.hips.rotation.y=-sn*.2*rw;B.hips.rotation.z=cs*.05*rw+Math.sin(t*.9)*.02*idle;
  this.lean=D(this.lean,rw*(.2+fast*.12)*(1-c*.45),9,dt);var pk=Math.sin(this.pick*PI);
  B.hips.rotation.x=this.lean*.55+pk*.35;
  B.chest.rotation.x=this.lean*.5+br*.015*idle+pk*.3;B.chest.rotation.y=sn*.3*rw;B.chest.rotation.z=-cs*.04*rw;
  B.root.rotation.z=-this.turn*(.55+fast*.4);
  this.lookY=D(this.lookY,(Math.sin(t*.55)>.55?.45:(Math.sin(t*.43+2)>.7?-.45:0))*idle,3,dt);
  B.head.rotation.x=-this.lean*.85+br*.02*idle-c*.1-pk*.35+Math.sin(ph*2)*.03*rw;B.head.rotation.y=-sn*.09*rw+this.lookY-this.turn*.6;B.head.rotation.z=Math.sin(t*1.3)*.025*idle+this.turn*.25;
  /* lengan: ayun lari ⇄ angkat barang di atas kepala */
  var aA=.95+fast*.25,swL=sn*aA*rw,swR=-sn*aA*rw,wob=Math.sin(ph*2)*.05*rw+Math.sin(t*2.6)*.03;
  var lx=V.lerp(swL+br*.03*idle,-2.72+wob,c),rx=V.lerp(swR+br*.03*idle,-2.72+wob,c),az=V.lerp(-.24+.1*rw,.34,c);
  var el=V.lerp(-(.14+rw*(1.15+Math.max(0,-sn)*.35)),-.28,c),er=V.lerp(-(.14+rw*(1.15+Math.max(0,sn)*.35)),-.28,c);
  if(pk>0){lx=V.lerp(lx,-1.5,pk);rx=V.lerp(rx,-1.5,pk);}
  if(this.wv>.01){var w=this.wv;rx=V.lerp(rx,-2.5,w);er=V.lerp(er,-.35+Math.sin(t*9)*.35,w);}
  var arz=az;
  if(this.joy>0){var j=clamp(this.joy*4,0,1);lx=V.lerp(lx,-2.75+Math.sin(t*16)*.25,j);rx=V.lerp(rx,-2.75-Math.sin(t*16)*.25,j);el=V.lerp(el,-.2,j);er=V.lerp(er,-.2,j);az=arz=V.lerp(az,.1,j);}
  if(dz>.01){lx=V.lerp(lx,-1.7+Math.sin(t*13)*.35,dz);rx=V.lerp(rx,-1.7-Math.sin(t*13)*.35,dz);az=arz=V.lerp(az,.5,dz);}
  B.armL.rotation.set(lx,0,az);B.armR.rotation.set(rx,0,-arz);B.foreL.rotation.set(el,0,V.lerp(0,-.25,c));B.foreR.rotation.set(er,0,V.lerp(0,.25,c)+this.wv*Math.sin(t*9)*.25);
  var st2=1+c*.28;B.armL.scale.setScalar(1);B.armR.scale.setScalar(1);B.armL.scale.y=B.armR.scale.y=st2;B.handL.scale.y=B.handR.scale.y=1/st2;
  /* lompat gembira & jatuh pusing */
  var jy=this.joy>0?Math.abs(Math.sin(this.joy*7.2))*.55:0;this.jy=D(this.jy,jy,24,dt);
  B.root.position.y=this.jy-dz*.62;B.root.rotation.x=-dz*.55;B.root.rotation.y=this.joy>0?Math.sin(this.joy*3)*.3:0;
  if(dz>.01){B.legL.rotation.x=V.lerp(B.legL.rotation.x,-1.15,dz);B.legR.rotation.x=V.lerp(B.legR.rotation.x,-1.15,dz);B.head.rotation.z=Math.sin(t*9)*.28*dz;B.head.rotation.x+=.25*dz;}
  var sq=clamp(this.squash,-.12,.12);B.root.scale.set(1-sq*.5,1+sq,1-sq*.5);
  /* kain, ransel, dan rumbai pakai pegas kecil supaya ikut bergerak */
  var tc=rw*(.32+fast*.3)+Math.abs(cs)*.12*rw+br*.02;this.capeV+=((tc-this.cape)*90-this.capeV*9)*dt;this.cape+=this.capeV*dt;B.cape.rotation.x=this.cape;B.cape.rotation.z=-this.turn*.5+sn*.05*rw;
  var tt=-rw*.25+Math.sin(ph*2)*.3*rw;this.tassV+=((tt-this.tass)*120-this.tassV*7)*dt;this.tass+=this.tassV*dt;B.tass.rotation.x=this.tass;B.tass.rotation.z=sn*.16*rw;
  /* kedip */
  this.blink-=dt;var bl=1;if(this.blink<.13)bl=Math.abs(this.blink-.065)/.065;if(this.blink<=0)this.blink=1.6+Math.random()*3.2;
  if(dz>.5)bl=.18;B.eyes.scale.y=Math.max(.08,bl)*(c>.5&&rw>.3?1.12:1);
};
})();
