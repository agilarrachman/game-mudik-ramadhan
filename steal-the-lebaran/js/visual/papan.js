/* ============================================================================
   PAPAN — komponen UI "papan kayu Lebaran" digambar sebagai SVG dari kode.
   Tiap gambar dipasang sebagai variabel CSS (--u-…) lalu dipakai style.css lewat
   border-image (9 potong), jadi tajam di semua ukuran dan bisa dipakai tanpa
   server. Ganti warna di C (kain & tombol) atau W (kayu) untuk mengubah gaya.
   ============================================================================ */
(function(){
'use strict';
var W={o:'#2a1208',d:'#4a220f',m:'#6e381a',l:'#8c4f28',h:'#b9763f'},B={o:'#5a360c',d:'#97651c',m:'#d99e38',h:'#ffdf8f'},P={o:'#b99556',d:'#dcc088',m:'#f1dfb2',h:'#fbf0d0'};
/* warna: [muka, terang, gelap, sisi bawah] */
var C={green:['#2f9e55','#6fd07f','#1f7a40','#135229'],gold:['#f0a92a','#ffd873','#cc8213','#8a530a'],red:['#cc3b2c','#f27a5c','#9f2820','#661512'],purple:['#7a45c9','#ab80ee','#5a2ea0','#381a6b'],teal:['#1a9a8d','#5fd0bf','#117369','#0a4b45'],orange:['#de6a1c','#ffa457','#b04c0e','#702d06'],blue:['#2f76d2','#74b1f7','#1f569f','#123668'],cream:['#f1dfb2','#fff6dc','#dcc088','#a47f45'],stone:['#a3957c','#c0b49c','#857861','#5c5242']};
var root=document.documentElement;
function url(w,h,body,o){return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+((o&&o.vb)||('0 0 '+w+' '+h))+'"'+(o&&o.free?' preserveAspectRatio="none"':'')+'>'+body+'</svg>')+'")';}
function set(n,w,h,body,o){root.style.setProperty('--u-'+n,url(w,h,body,o));}
function pl(p,f,x){return '<polygon points="'+p.map(function(q){return q.join(',');}).join(' ')+'" fill="'+f+'"'+(x||'')+'/>';}
function pa(d,f,x){return '<path d="'+d+'" fill="'+(f||'none')+'"'+(x||'')+'/>';}
function ln(d,c,w,x){return '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"'+(x||'')+'/>';}
function khatam(x,y,r,f,x2){var p=[];for(var i=0;i<16;i++){var a=i*Math.PI/8+Math.PI/16*0,q=i%2?r*.74:r;p.push([(x+Math.cos(a)*q).toFixed(1),(y+Math.sin(a)*q).toFixed(1)]);}return pl(p,f,x2);}
function flip(s,w,h,fx,fy){return '<g transform="translate('+(fx?w:0)+' '+(fy?h:0)+') scale('+(fx?-1:1)+' '+(fy?-1:1)+')">'+s+'</g>';}

/* ---------- Papan besar: tiang & balok kayu, siku kuningan, panel berwarna ---------- */
function siku(){return pl([[-2,-2],[72,-2],[60,13],[64,29],[43,32],[34,45],[30,66],[14,60],[-2,74]],B.o)+pl([[1,1],[65,1],[55,12],[58,25],[40,27],[30,40],[26,59],[13,54],[1,66]],B.m)+pl([[1,1],[65,1],[61,6],[7,7],[6,60],[1,66]],B.h)+pl([[55,12],[58,25],[40,27],[30,40],[26,59],[23,58],[26,38],[38,23],[53,21]],B.d)+khatam(23,23,10,B.o)+khatam(22,22,7.4,B.h);}
function papan(c){
  var s=pl([[8,4],[352,6],[357,40],[352,322],[358,354],[186,357],[4,354],[8,320],[3,38]],W.o)+'<rect x="44" y="40" width="272" height="280" fill="'+c[2]+'"/>'+pl([[44,40],[316,40],[316,58],[44,64]],c[3])+pl([[44,40],[58,40],[60,320],[44,320]],c[3])+pl([[306,40],[316,40],[316,320],[309,320]],c[0]);
  s+=pl([[12,14],[53,12],[55,346],[10,347]],W.m)+pl([[12,14],[20,14],[17,347],[10,347]],W.h)+pl([[46,12],[53,12],[55,346],[48,346]],W.d)+ln('M29 14L26 347M37 14L39 347',W.d,2,' opacity=".55"')+pl([[11,104],[21,110],[11,121]],W.o)+pl([[55,250],[45,257],[55,269]],c[3]);
  s+=pl([[307,12],[348,15],[351,346],[305,347]],W.m)+pl([[307,12],[314,12],[312,347],[305,347]],W.l)+pl([[340,14],[348,15],[351,346],[343,346]],W.d)+ln('M322 14L324 347M333 14L330 347',W.d,2,' opacity=".5"')+pl([[350,232],[340,240],[350,252]],W.o)+pl([[306,96],[315,101],[306,110]],c[3]);
  s+=pl([[2,311],[120,308],[358,306],[356,349],[188,353],[4,350]],W.m)+pl([[2,311],[120,308],[358,306],[358,312],[120,315],[2,318]],W.h)+pl([[4,342],[356,341],[356,349],[188,353],[4,350]],W.d)+ln('M8 327L352 323M8 335L352 334',W.d,2,' opacity=".5"')+pl([[92,353],[101,342],[112,352]],W.o)+pl([[262,308],[271,317],[279,307]],W.o);
  s+=pl([[3,6],[357,8],[355,48],[3,50]],W.m)+pl([[3,6],[357,8],[357,14],[3,13]],W.h)+pl([[3,43],[355,41],[355,48],[3,50]],W.d)+ln('M8 24L352 27M8 34L352 34',W.d,2,' opacity=".5"');
  return s+siku()+flip(siku(),360,360,1,0)+flip(siku(),360,360,0,1)+flip(siku(),360,360,1,1);
}
/* ---------- Kertas: tepi dipotong tangan ---------- */
function kertas(){return pl([[5,8],[196,3],[235,7],[238,70],[234,176],[237,233],[122,238],[60,234],[3,238],[6,150],[2,64]],P.o)+pl([[5,4],[196,1],[235,4],[238,66],[233,172],[236,227],[122,232],[60,229],[3,232],[6,146],[2,60]],P.m)+pl([[5,4],[196,1],[235,4],[235,10],[196,7],[5,10]],P.h)+pl([[176,232],[182,204],[236,198],[236,227]],P.d,' opacity=".55"')+pl([[3,196],[44,206],[56,229],[3,232]],P.d,' opacity=".4"')+pl([[2,60],[14,66],[4,76]],P.o)+pl([[238,166],[225,173],[235,182]],P.o)+pl([[5,4],[40,4],[30,22],[4,30]],P.h,' opacity=".6"');}
/* ---------- Kain judul: pinggiran tumpal (segitiga batik) yang berulang ---------- */
function kain(c){
  var s='';
  /* ekor terlipat di kiri & kanan */
  function ekor(){return pl([[0,24],[34,20],[34,86],[0,92],[13,58]],c[3])+pl([[22,20],[42,14],[42,78],[22,90]],'#0003');}
  s+=ekor()+flip(ekor(),180,118,1,0);
  s+=pl([[24,4],[156,4],[156,88],[24,88]],c[0]);
  for(var i=0;i<6;i++){var x=24+i*22;s+=pl([[x,88],[x+22,88],[x+11,106]],c[0])+pl([[x+5,86],[x+17,86],[x+11,97]],'#ffd873');}
  s+=pl([[24,4],[156,4],[156,10],[24,10]],c[1])+'<rect x="24" y="78" width="132" height="4" fill="#ffd873"/><rect x="24" y="14" width="132" height="2.5" fill="'+c[1]+'"/>';
  return s+pl([[24,4],[30,4],[30,88],[24,88]],'#0002')+pl([[150,4],[156,4],[156,88],[150,88]],'#0002');
}
/* ---------- Tombol ukir: muka miring, tepi terang, gompal di sudut ---------- */
function tombol(c,down){
  var y=down?9:0,s=pl([[8,4+y],[152,2+y],[158,9+y],[157,85],[150,90],[10,90],[3,84],[2,11+y]],'#1d0c05')+pl([[7,14+y],[153,14+y],[154,83],[148,87],[11,87],[6,82]],c[3]);
  s+=pl([[10,7+y],[150,5+y],[155,11+y],[154,69+y/2],[147,74+y/2],[12,74+y/2],[6,68+y/2],[5,13+y]],c[0]);
  s+=pl([[10,7+y],[150,5+y],[155,11+y],[146,12+y],[14,13+y],[13,66+y/2],[6,68+y/2],[5,13+y]],c[1]);
  s+=pl([[154,69+y/2],[147,74+y/2],[12,74+y/2],[6,68+y/2],[14,67+y/2],[145,67+y/2],[147,14+y],[155,11+y]],c[2]);
  return s+pl([[121,74+y/2],[127,65+y/2],[136,74+y/2]],c[1])+pl([[5,33+y],[14,37+y],[5,45+y]],c[2]);
}
/* ---------- Plakat kecil HUD ---------- */
function plakat(c){return pl([[6,3],[114,2],[118,12],[116,50],[110,56],[9,55],[2,48],[3,10]],W.o)+pl([[8,6],[112,5],[115,13],[113,48],[108,52],[11,52],[5,46],[6,12]],c?c[2]:W.d)+pl([[8,6],[112,5],[115,13],[108,11],[12,12],[11,44],[5,46],[6,12]],c?c[1]:W.l)+pl([[113,48],[108,52],[11,52],[5,46],[12,45],[107,45],[108,11],[115,13]],c?c[3]:W.o)+pl([[88,52],[93,45],[99,52]],c?c[1]:W.l);}
/* ---------- Jalur isian di atas kertas ---------- */
function jalur(){return pl([[4,3],[96,1],[99,20],[97,39],[3,40],[1,18]],'#d9bd83')+pl([[4,3],[96,1],[96,5],[4,7]],'#c4a466')+pl([[3,40],[97,39],[97,36],[3,37]],'#ecd6a2');}
/* ---------- Kartu katalog: bentuk bingkai beda tiap rarity ---------- */
function kartu(k){
  var c={basic:['#8c4f28','#b9763f','#5d2f15','#3a1b0b'],rare:C.blue,legendary:C.gold,secret:C.purple,lock:C.stone}[k],s='';
  var out=k==='rare'?[[16,2],[144,2],[144,9],[151,9],[151,16],[158,16],[158,150],[151,150],[151,157],[144,157],[144,166],[16,166],[16,157],[9,157],[9,150],[2,150],[2,16],[9,16],[9,9],[16,9]]:k==='legendary'?[[24,2],[136,2],[142,12],[148,18],[158,24],[158,142],[148,148],[142,154],[136,166],[24,166],[18,154],[12,148],[2,142],[2,24],[12,18],[18,12]]:k==='secret'?[[20,2],[140,2],[140,20],[158,20],[158,146],[140,146],[140,166],[20,166],[20,146],[2,146],[2,20],[20,20]]:[[6,3],[153,2],[158,8],[156,160],[150,166],[8,165],[2,159],[3,9]];
  function sh(d,dy){return out.map(function(p){return [p[0]+(p[0]<80?d:-d),p[1]+(p[1]<84?d:-d)+(dy||0)];});}
  s+=pl(out,'#1d0c05')+pl(sh(2.5),c[3])+pl(sh(2.5,-4),c[0])+pl([[24,5],[136,5],[136,9],[24,9]],c[1]);
  s+=pl([[13,14],[147,13],[148,147],[12,148]],c[2])+pl([[15,17],[146,16],[146,145],[15,146]],k==='lock'?'#cfc09c':P.m);
  if(k==='basic')s+=[[10,10],[150,10],[10,154],[150,154]].map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="'+B.h+'"/>';}).join('');
  if(k==='rare')s+=[[19,19],[141,19],[19,143],[141,143]].map(function(p){return khatam(p[0],p[1],8,c[0])+khatam(p[0],p[1],4.5,'#dff0ff');}).join('');
  if(k==='legendary')s+=[[15,15,0],[145,15,1],[15,147,2],[145,147,3]].map(function(p){return '<g transform="translate('+p[0]+' '+p[1]+') scale('+(p[2]%2?-1:1)+' '+(p[2]>1?-1:1)+')">'+pl([[-4,-4],[22,-2],[12,5],[8,8],[5,12],[-2,22]],c[0])+pl([[-1,-1],[13,1],[5,5],[1,13]],c[1])+'</g>';}).join('');
  if(k==='secret')s+=[[20,20],[140,20],[20,144],[140,144]].map(function(p){return khatam(p[0],p[1],15,c[3])+khatam(p[0],p[1],12,c[0])+khatam(p[0],p[1],6,'#ffdf8f');}).join('');
  return s;
}
/* ---------- Relung mihrab: bentuk lengkung beda tiap rarity (kotak 100 × 100) ---------- */
var ARCH={
  basic:'M0 100V44C0 24 20 17 34 11Q46 6 50 0Q54 6 66 11C80 17 100 24 100 44V100Z',
  rare:'M7 100V60C-3 50-2 30 13 22C27 15 44 14 50 0C56 14 73 15 87 22C102 30 103 50 93 60V100Z',
  legendary:'M0 100V50A9 10 0 0 1 5 33A9 10 0 0 1 15 19A10 10 0 0 1 30 9A10 9 0 0 1 46 6L50 0L54 6A10 9 0 0 1 70 9A10 10 0 0 1 85 19A9 10 0 0 1 95 33A9 10 0 0 1 100 50V100Z',
  secret:'M0 100V46H7V34H15V24H25V15H36V7H45L50 0L55 7H64V15H75V24H85V34H93V46H100V100Z',
  plain:'M0 100V30Q0 6 24 6H42Q48 6 50 0Q52 6 58 6H76Q100 6 100 30V100Z'
};
Object.keys(ARCH).forEach(function(k){
  set('arch-'+k,100,100,pa(ARCH[k],'#000'),{vb:'-2 -2 104 104',free:1});
  var g=' stroke-linejoin="round" vector-effect="non-scaling-stroke"';
  set('rim-'+k,100,100,ln(ARCH[k],W.o,12,g)+ln(ARCH[k],B.d,8,g)+ln(ARCH[k],B.m,5.5,g)+ln(ARCH[k],B.h,1.6,g),{vb:'-2 -2 104 104',free:1});
});
/* latar relung: anyaman ketupat, tegel, songket, langit malam */
set('bg-basic',56,56,'<rect width="56" height="56" fill="#1c6146"/>'+pl([[28,0],[56,28],[28,56],[0,28]],'#1f6c4e')+ln('M0 28L28 0L56 28L28 56Z','#2d8561',2.5)+pl([[28,18],[38,28],[28,38],[18,28]],'#2d8561')+pl([[0,-10],[10,0],[0,10],[-10,0]],'#2d8561')+pl([[56,-10],[66,0],[56,10],[46,0]],'#2d8561')+pl([[0,46],[10,56],[0,66],[-10,56]],'#2d8561')+pl([[56,46],[66,56],[56,66],[46,56]],'#2d8561'));
set('bg-rare',64,64,'<rect width="64" height="64" fill="#1b418c"/>'+khatam(32,32,24,'#22509f')+khatam(32,32,24,'none',' stroke="#4c86da" stroke-width="2"')+khatam(32,32,9,'#4c86da')+ln('M32 0V8M32 56V64M0 32H8M56 32H64','#4c86da',2)+pl([[0,-9],[9,0],[0,9],[-9,0]],'#4c86da')+pl([[64,-9],[73,0],[64,9],[55,0]],'#4c86da')+pl([[0,55],[9,64],[0,73],[-9,64]],'#4c86da')+pl([[64,55],[73,64],[64,73],[55,64]],'#4c86da'));
set('bg-legendary',48,60,'<rect width="48" height="60" fill="#7d1c22"/>'+pl([[24,4],[40,30],[24,56],[8,30]],'#8f262a')+ln('M24 4L40 30L24 56L8 30Z','#d99e38',2)+pl([[24,18],[31,30],[24,42],[17,30]],'#d99e38')+pl([[0,-8],[6,0],[0,8],[-6,0]],'#ffdf8f')+pl([[48,-8],[54,0],[48,8],[42,0]],'#ffdf8f')+pl([[0,52],[6,60],[0,68],[-6,60]],'#ffdf8f')+pl([[48,52],[54,60],[48,68],[42,60]],'#ffdf8f')+khatam(0,30,5,'#d99e38')+khatam(48,30,5,'#d99e38'));
set('bg-secret',120,110,'<rect width="120" height="110" fill="#26115c"/>'+pa('M30 22A14 14 0 1 0 42 44A11 11 0 1 1 30 22Z','#6d43c4')+khatam(88,24,8,'#8f66e6')+khatam(66,78,5,'#ffdf8f')+khatam(102,88,9,'#5a35ab')+khatam(16,86,7,'#5a35ab')+[[10,12],[60,16],[74,50],[110,56],[40,70],[84,102],[52,98],[6,56]].map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="1.6" fill="#cbb2ff"/>';}).join('')+ln('M88 24L66 78L102 88','#4a2a94',1.5));

/* ---------- pasang semuanya ---------- */
['green','gold','purple','teal','orange','red','blue'].forEach(function(k){set('papan-'+k,360,360,papan(C[k]));set('kain-'+k,180,118,kain(C[k]));set('plakat-'+k,120,58,plakat(C[k]));});
Object.keys(C).forEach(function(k){set('btn-'+k,160,92,tombol(C[k]));set('btnd-'+k,160,92,tombol(C[k],true));});
['basic','rare','legendary','secret','lock'].forEach(function(k){set('kartu-'+k,160,168,kartu(k));});
set('kertas',240,240,kertas());set('plakat',120,58,plakat());set('jalur',100,42,jalur());
/* tali gantungan, tumpal, bidak bintang delapan */
set('tali',14,22,'<rect x="3" width="8" height="22" fill="#5b3a17"/>'+pl([[3,0],[11,6],[11,12],[3,6]],'#c99a53')+pl([[3,11],[11,17],[11,23],[3,17]],'#e7c17d'));
set('tumpal',22,16,pl([[0,0],[22,0],[11,16]],'#ffd873')+pl([[6,0],[16,0],[11,8]],'#b04c0e'));
set('isi',22,20,'<rect width="22" height="20" fill="#f0a92a"/>'+pl([[0,20],[11,4],[22,20]],'#ffd873')+pl([[6,20],[11,12],[16,20]],'#cc8213'));
function star8(f,e,s){return khatam(60,63,58,'#1d0c05')+khatam(60,65,54,s)+khatam(60,58,54,f)+khatam(60,58,54,'none',' stroke="'+e+'" stroke-width="3.5"')+khatam(60,58,43,'none',' stroke="#ffdf8f" stroke-width="2" opacity=".75"');}
Object.keys(C).forEach(function(k){set('star-'+k,120,124,star8(C[k][0],C[k][1],C[k][3]));});
var kp=[];for(var i=0;i<16;i++){var a=i*Math.PI/8,q=i%2?50*.76:50;kp.push((50+Math.cos(a)*q).toFixed(1)+'% '+(50+Math.sin(a)*q).toFixed(1)+'%');}
root.style.setProperty('--khatam','polygon('+kp.join(',')+')');
window.PAPAN={C:C,W:W,B:B,P:P};
})();
