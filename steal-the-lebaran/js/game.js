
"use strict";
window.addEventListener('error',function(e){var d=document.getElementById('err');d.style.display='block';d.textContent='Ups, ada error: '+(e.message||'tidak dikenal');});
/* ============ DATA ============ */
var RARITIES=[
 {id:'basic',name:'Basic',color:'#9aa3ad',w:40,value:20},
 {id:'rare',name:'Rare',color:'#2f7fe0',w:30,value:80},
 {id:'legendary',name:'Legendary',color:'#f5a623',w:20,value:300},
 {id:'secret',name:'Secret',color:'#22242c',w:10,value:1000}
];
var COIN_RANGES={basic:[10,30],rare:[50,120],legendary:[200,500],secret:[800,1500]};
var MUTATIONS=[
 {id:'basic',name:'Basic',mult:1,w:50,tint:null},
 {id:'golden',name:'Golden',mult:3,w:26,tint:0xffc93c},
 {id:'diamond',name:'Diamond',mult:5,w:16,tint:0x9be8ff},
 {id:'celestial',name:'Celestial',mult:12,w:8,tint:0xfff3b0}
];
var BASES=[
 {id:'ketupat',name:'Ketupat',emo:'🧆',cat:'ketupat',color:0x3da33f,img:'assets/hd-ketupat.png',desc:'Anyaman daun kelapa berisi beras, ikon wajib meja Lebaran.'},
 {id:'lantern',name:'Lentera Ramadan',emo:'🏮',cat:'ramadan',color:0xd9a441,img:'assets/hd-lantern.png',desc:'Lentera hangat yang menerangi malam Ramadan.'},
 {id:'crescent',name:'Bulan Sabit',emo:'🌙',cat:'ramadan',color:0xffc93c,img:'assets/hd-crescent.png',desc:'Sabit emas penanda datangnya bulan suci.'},
 {id:'mosque',name:'Ornamen Masjid',emo:'🕌',cat:'ramadan',color:0x2f9e8f,img:'assets/hd-mosque.png',desc:'Miniatur masjid dengan kubah hijau yang megah.'},
 {id:'bedug',name:'Bedug',emo:'🥁',cat:'ramadan',color:0xa06a35,img:'assets/hd-bedug.png',desc:'Bedug besar penanda waktu berbuka dan takbiran.'},
 {id:'nastar',name:'Nastar',emo:'🍍',cat:'food',color:0xf08c1e,img:'assets/hd-nastar.png',desc:'Kue nanas lumer di mulut, primadona toples Lebaran.'},
 {id:'giftbox',name:'Kotak Hadiah Idul Fitri',emo:'🎁',cat:'special',color:0x2fae4e,img:'assets/hd-gift.png',desc:'Parsel misterius untuk sanak saudara.'},
 {id:'thr',name:'Amplop THR',emo:'🧧',cat:'special',color:0x2fbf71,img:'assets/hd-thr.png',desc:'Amplop hijau berisi THR yang paling ditunggu anak-anak.'},
 {id:'baju',name:'Baju Lebaran',emo:'👕',cat:'outfit',color:0x1d2c5e,img:'assets/hd-baju.png',desc:'Baju koko baru untuk salat Id dan silaturahmi.'},
 {id:'decor',name:'Dekorasi Idul Fitri',emo:'✨',cat:'special',color:0xff7ab6,img:'assets/hd-decor.png',desc:'Hiasan bintang dan lampu warna-warni khas Lebaran.'}
];
function baseById(id){for(var i=0;i<BASES.length;i++)if(BASES[i].id===id)return BASES[i];return BASES[0];}
var CATS=[{id:'all',name:'Semua'},{id:'main',name:'Koleksi Utama (15)'},{id:'secret',name:'Secret (5)'}];
var MUT_RARITY={basic:'basic',golden:'rare',diamond:'legendary',celestial:'secret'};
var CATALOG=[];
['ketupat','nastar','lantern','giftbox','baju'].forEach(function(bid){
  ['basic','golden','diamond'].forEach(function(mid){
    var b=baseById(bid),m=MUTATIONS.filter(function(x){return x.id===mid})[0];
    var r=RARITIES.filter(function(x){return x.id===MUT_RARITY[mid]})[0];
    CATALOG.push({key:bid+'_'+mid,base:b,mut:m,rarity:r,value:r.value,cat:'main'});
  });
});
['crescent','mosque','bedug','thr','decor'].forEach(function(bid){
  var b=baseById(bid),m=MUTATIONS.filter(function(x){return x.id==='celestial'})[0];
  var r=RARITIES.filter(function(x){return x.id==='secret'})[0];
  CATALOG.push({key:bid+'_celestial',base:b,mut:m,rarity:r,value:r.value,cat:'secret'});
});
var TOTAL=CATALOG.length;
/* ============ ROOMS ============ */
/* Linear progression north from the safe zone. unlock = successful extractions needed.
   guard: patrol/chase speeds, detection radius, reaction time (s) before the chase starts. */
var ROOMS=[
 {id:1,name:'Ruangan Pemula',short:'BASIC',guardName:'Si Penjaga Jahat',masuk:'Hati-hati, ada Si Penjaga Jahat di sini!',glow:0xff6a00,glowCss:'#ff7a1a',rarities:'Basic',floor:0x5db84c,accent:0x2f9e6e,accentCss:'#2f9e6e',zMin:-18,zMax:12,unlock:0,guard:{patrol:2.6,chase:7.2,detect:11,reaction:.8,attack:1.7},items:['ketupat','nastar','lantern','giftbox','baju']},
 {id:2,name:'Ruangan Penakluk',short:'RARE',guardName:'Penjaga Sangat Jahat',masuk:'Penjaganya lebih kencang. Siap-siap!',glow:0x00b7ff,glowCss:'#35c4ff',rarities:'Rare • Golden',floor:0x4a90d9,accent:0x35c4e8,accentCss:'#35c4e8',zMin:-48,zMax:-18,unlock:2,guard:{patrol:3.2,chase:8.6,detect:15,reaction:.55,attack:1.7},items:['ketupat','nastar','lantern','giftbox','baju']},
 {id:3,name:'Ruangan Sang Legenda',short:'LEGEND',guardName:'Mister Penjaga Sangat Jahat',masuk:'Penjaganya galak banget. Jangan lengah!',glow:0xff1e3c,glowCss:'#ff2a3c',rarities:'Legendary • Diamond',floor:0xe8a33d,accent:0xf5a623,accentCss:'#f5a623',zMin:-78,zMax:-48,unlock:5,guard:{patrol:3.8,chase:10.2,detect:19,reaction:.35,attack:1.8},items:['ketupat','nastar','lantern','giftbox','baju']},
 {id:4,name:'Ruangan Rahasia Mythic',short:'SECRET',guardName:'Ketua Para Penjaga Jahat',masuk:'Sarang ketua penjaga! Ambil, terus lari!',glow:0xb46ae0,glowCss:'#b46ae0',rarities:'Secret Eksklusif',floor:0x33254d,accent:0xb46ae0,accentCss:'#b46ae0',zMin:-108,zMax:-78,unlock:15,secret:true,guard:{patrol:4.4,chase:11.6,detect:23,reaction:.2,attack:1.9},items:['crescent','mosque','bedug','thr','decor']}
];
/* Gate boundaries between zones: z line, half-width of the open gap, room north of it. */
var BOUNDARIES=[{z:12,gap:6.8,north:1,always:true},{z:-18,gap:5,north:2},{z:-48,gap:5,north:3},{z:-78,gap:5,north:4}];
function roomAt(z){if(z>12)return 0;for(var i=0;i<ROOMS.length;i++){if(z<=ROOMS[i].zMax&&z>ROOMS[i].zMin)return ROOMS[i].id;}return 4;}
function isUnlocked(room){if(room.secret)return S.secretRevealed===true;return S.escapes>=room.unlock;}
function unlockText(room){if(room.secret)return 'Kumpulkan '+(15-discoveredCount())+' katalog lagi.';return 'Kurang '+(room.unlock-S.escapes)+' barang lagi!';}
/* .webp = versi ringan dari .png di folder yang sama; _gelap = siluet barang yang belum ditemukan */
function catImg(base,mut,gelap){return 'assets/catalog/'+base.id+'_'+mut.id+(gelap?'_gelap':'')+'.webp';}
/* ============ REWARD ROLLS ============ */
function visualHTML(base,big,mut,gelap){
  if(mut)return '<img decoding="async" class="asset-img catimg mut-'+mut.id+'" src="'+catImg(base,mut,gelap)+'" alt="'+base.name+' '+mut.name+'">';
  if(base.img)return '<img class="asset-img" src="'+base.img+'" alt="'+base.name+'">';
  return '<span class="'+(big?'emo-big':'emo')+'">'+base.emo+'</span>';
}
function thumbHTML(base){
  if(base.img)return '<img class="thumb" src="'+base.img+'" alt="">';
  return '<span style="font-size:22px;line-height:1">'+base.emo+'</span>';
}
function pickFromWeights(pairs){
  var tot=0,i;for(i=0;i<pairs.length;i++)tot+=pairs[i][1];
  var roll=Math.random()*tot;
  for(i=0;i<pairs.length;i++){roll-=pairs[i][1];if(roll<=0)return pairs[i][0];}
  return pairs[0][0];
}
function rollReward(base,roomId){
  var room=ROOMS[(roomId||1)-1]||ROOMS[0];
  var pools={1:[['basic',100]],2:[['basic',55],['golden',45]],3:[['golden',45],['diamond',55]],4:[['celestial',100]]};
  var pool=pools[room.id]||pools[1];
  var m=pickFromWeights(pool.map(function(p){return [MUTATIONS.filter(function(x){return x.id===p[0]})[0],p[1]];}));
  if(S.luckLv>0&&room.id<4&&Math.random()<S.luckLv*0.09){var order=['basic','golden','diamond'];var oi=order.indexOf(m.id);if(oi>-1&&oi<2)m=MUTATIONS.filter(function(x){return x.id===order[oi+1]})[0];}
  var r=RARITIES.filter(function(x){return x.id===MUT_RARITY[m.id]})[0];
  var range=COIN_RANGES[r.id]||[10,30];
  var value=Math.max(5,Math.round((range[0]+Math.random()*(range[1]-range[0]))/5)*5);
  return {base:base,rarity:r,mut:m,value:value,key:base.id+'_'+m.id,room:room.id};
}
/* ============ STATE ============ */
var S={coins:150,collection:{},counts:{},carrying:null,extracted:null,started:false,muted:false,secretRevealed:false,secretRevealing:false,
 speedLevel:1,luckLv:0,standLv:0,outfit:0,steals:0,escapes:0,caught:0,loops:0,lastReward:null,currentRoom:0,announced:{1:true},lockToastAt:0};
var MAX_SPEED_LEVEL=10;
function speedCost(level){return 100*Math.pow(2,level-1);} /* cost from `level` to level+1 — naik 2× tiap level */
function speedMult(){return Math.pow(1.1,S.speedLevel-1);}
function playerLevel(){return 1+Math.floor(S.escapes/3)+Math.floor(discoveredCount()/5);}
function discoveredCount(){return Object.keys(S.collection).length;}
/* ============ SIMPAN PROGRES (localStorage, per browser ini) ============
   Koin, koleksi katalog + hitungan, level speed, upgrade markas (luck/etalase),
   character, statistik curian/barang curian/tertangkap, jumlah putaran (loops),
   dan status Ruangan Rahasia tersimpan otomatis tiap progres berubah (lewat
   updateHUD + simpan darurat saat tab disembunyikan/ditutup), jadi reload atau
   menutup tab tidak lagi menghapus progres. Yang TIDAK disimpan: posisi pemain
   dan barang yang sedang dibawa (selalu mulai dari Zona Aman, tangan kosong).
   Tombol RESET PROGRES (layar awal / menu Markas) menghapus simpanan ini. */
var SAVE_KEY='stl_save_v1';
function saveProgress(){
  try{
    var col={};Object.keys(S.collection).forEach(function(k){col[k]=S.collection[k].value;});
    localStorage.setItem(SAVE_KEY,JSON.stringify({v:1,coins:S.coins,collection:col,counts:S.counts,speedLevel:S.speedLevel,luckLv:S.luckLv,standLv:S.standLv,outfit:S.outfit,outfitSet:2,steals:S.steals,escapes:S.escapes,caught:S.caught,loops:S.loops,secretRevealed:S.secretRevealed,announced:S.announced,muted:S.muted}));
  }catch(e){}
}
function clearSavedProgress(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
function loadProgress(){
  var raw=null;try{raw=localStorage.getItem(SAVE_KEY);}catch(e){}
  if(!raw)return false;
  var d=null;try{d=JSON.parse(raw);}catch(e){return false;}
  if(!d||typeof d!=='object')return false;
  function num(v,def,min,max){v=parseInt(v,10);if(isNaN(v))return def;return Math.max(min,Math.min(max,v));}
  S.coins=num(d.coins,150,0,999999999);
  S.speedLevel=num(d.speedLevel,1,1,MAX_SPEED_LEVEL);
  S.luckLv=num(d.luckLv,0,0,4);
  S.standLv=num(d.standLv,0,0,1);
  /* simpanan lama punya 4 character dengan urutan lain — arahkan ke padanannya */
  var of=num(d.outfit,0,0,99);S.outfit=Math.min(d.outfitSet===2?of:([0,3,4,5][of]||0),OUTFITS.length-1);
  S.steals=num(d.steals,0,0,999999);
  S.escapes=num(d.escapes,0,0,999999);
  S.caught=num(d.caught,0,0,999999);
  S.loops=num(d.loops,0,0,9999);
  S.muted=!!d.muted;
  S.collection={};S.counts={};
  if(d.collection&&typeof d.collection==='object'){
    Object.keys(d.collection).forEach(function(k){
      for(var i=0;i<CATALOG.length;i++){if(CATALOG[i].key===k){var e=CATALOG[i];S.collection[k]={base:e.base,mut:e.mut,rarity:e.rarity,value:num(d.collection[k],e.value,0,999999)};break;}}
    });
  }
  if(d.counts&&typeof d.counts==='object'){Object.keys(d.counts).forEach(function(k){if(S.collection[k])S.counts[k]=num(d.counts[k],1,1,999999);});}
  Object.keys(S.collection).forEach(function(k){if(!S.counts[k])S.counts[k]=1;});
  S.announced={1:true};
  ROOMS.forEach(function(room){if(!room.secret&&S.escapes>=room.unlock)S.announced[room.id]=true;});
  if(d.announced&&typeof d.announced==='object'){Object.keys(d.announced).forEach(function(k){if(d.announced[k])S.announced[k]=true;});}
  S.secretRevealed=!!d.secretRevealed||discoveredCount()>=15;
  if(S.secretRevealed)S.announced[4]=true;
  return true;
}
function refreshSaveInfo(){
  var el=document.getElementById('saveInfo'),btn=document.getElementById('btnResetSave');
  if(!el||!btn)return;
  var has=discoveredCount()>0||S.escapes>0||S.steals>0||S.speedLevel>1||S.luckLv>0||S.standLv>0||S.coins!==150||S.loops>0;
  el.style.display=has?'block':'none';btn.style.display=has?'inline-block':'none';
  if(has)el.textContent='Progres tersimpan: '+discoveredCount()+' / '+TOTAL+' katalog • '+fmt(S.coins)+' koin • Speed Lv '+S.speedLevel+(S.loops>0?' • Putaran ke-'+(S.loops+1):'');
}
function showResetConfirm(){var m=document.getElementById('resetModal');if(m)m.classList.add('open');}
function doResetProgress(){
  clearSavedProgress();
  resetRun();
  S.loops=0;
  if(S.outfit!==0)setOutfit(0);
  saveProgress();
  refreshSaveInfo();
  updateHUD();
}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveProgress();});
window.addEventListener('beforeunload',function(){saveProgress();});
/* ============ AUDIO (WebAudio synth) ============ */
var AC=null;
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function tone(f,t0,d,type,vol,slide){if(S.muted)return;var c=ac();if(!c)return;var o=c.createOscillator(),g=c.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,c.currentTime+t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,c.currentTime+t0+d);g.gain.setValueAtTime(vol||.12,c.currentTime+t0);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t0+d);o.connect(g);g.connect(c.destination);o.start(c.currentTime+t0);o.stop(c.currentTime+t0+d+.02);}
function sfx(name){
 if(name==='pickup'){tone(520,0,.09,'square',.12);tone(780,.07,.12,'square',.12);}
 if(name==='drop'){tone(300,0,.15,'square',.12,140);}
 if(name==='safe'){tone(523,0,.1,'triangle',.16);tone(659,.09,.1,'triangle',.16);tone(784,.18,.2,'triangle',.16);}
 if(name==='caught'){tone(220,0,.2,'sawtooth',.14,110);tone(160,.18,.3,'sawtooth',.14,80);}
 if(name==='roar'){tone(92,0,.35,'sawtooth',.16,54);tone(70,.12,.42,'sawtooth',.14,44);tone(120,.3,.2,'sawtooth',.08,60);}
 if(name==='open'){tone(440,0,.08,'square',.1);tone(554,.07,.08,'square',.1);tone(659,.14,.08,'square',.1);tone(880,.21,.25,'square',.12);}
 if(name==='fanfare'){[523,659,784,1046,784,1046].forEach(function(f,i){tone(f,i*.11,.22,'triangle',.16);});}
 if(name==='coin'){tone(988,0,.07,'square',.1);tone(1318,.06,.14,'square',.1);}
 if(name==='zap'){tone(1200,0,.08,'sawtooth',.10,2400);tone(800,.06,.14,'sawtooth',.10,200);tone(1560,.14,.2,'square',.12);}
 if(name==='step'){tone(140+Math.random()*40,0,.05,'triangle',.045);}
}
/* ============ THREE SETUP ============
   Semua bentuk 3D dibuat di js/visual/ (kit, characters, guardians, collectibles,
   world, fx). File ini hanya memakai hasilnya dan mengatur aturan permainan. */
var BOUND_Z=12;
var V=window.V3,FX=V.fx,W=V.world;
V.BASE_IDS=BASES.map(function(b){return b.id;});
var OUTFITS=V.OUTFITS;
var scene,camera,renderer;
var player,bots=[],items=[],stands=[],guardians=[],flyers=[];
var secretGroup=null,secretCover=null,guideArrow=null;
var reveal={active:false,t:0,shown:false,lastRoar:0};
var camYaw=0;
var keys={},joyVec={x:0,y:0};
var playerPos;
/* Keadaan gerak yang dihaluskan: kecepatan pemain, arah hadap, dan kamera */
var vel={x:0,z:0},faceY=0,playerTurn=0;
var cam={yaw:0,fx:0,fz:22,h:6.4,d:12,fov:50,shake:0,intro:0,px:0,py:0,pz:0,tx:0,ty:2.4,tz:22,snap:true};
var caughtFx=null; /* urutan tertangkap: pusing → layar menutup → kembali ke Zona Aman */
var carryMesh=null,carryT=0,carryFrom=null,carryStartZ=0;
var SW=innerWidth,SH=innerHeight; /* ukuran layar; disimpan supaya tidak dibaca ulang tiap frame */
function buildWorld(){
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.3,420);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.debug.checkShaderErrors=false;
  renderer.setPixelRatio(perf.cap());renderer.setSize(SW,SH);
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;
  document.getElementById('game').appendChild(renderer.domElement);
  var pm=new THREE.PMREMGenerator(renderer),envTex=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;pm.dispose();
  scene.environment=envTex;scene.environmentIntensity=.5;
  /* Ruangan Rahasia Mythic dibangun di grup TERSEMBUNYI — wujudnya tidak terlihat sama sekali
     sampai reveal katalog ke-15. Yang terlihat pemain hanya tebing raksasa di utara Sang Legenda. */
  secretGroup=new THREE.Group();secretGroup.visible=false;scene.add(secretGroup);
  secretCover=new THREE.Group();scene.add(secretCover);
  W.build(scene,secretGroup,secretCover,ROOMS,BOUNDARIES);
  FX.init(renderer,scene,envTex);
  /* Etalase koleksi di Zona Aman */
  W.standPos.forEach(function(p,i){var g=new THREE.Group(),m=V.standMesh(i===0);g.add(m);g.position.set(p[0],.04,p[1]);g.scale.setScalar(p[2]);scene.add(g);stands.push({group:g,item:null,slot:i});});
  /* Pemain + bot */
  player=V.makeHuman(OUTFITS[0]);playerPos=new THREE.Vector3(0,0,22);player.position.copy(playerPos);player.rotation.y=0;scene.add(player);
  [{x:4.4,z:17.4,o:1},{x:-7.4,z:16.6,o:4}].forEach(function(d,i){var b=V.makeHuman(OUTFITS[d.o],true);b.position.set(d.x,0,d.z);b.rotation.y=i?.5:-.25;b.userData.ai={t:Math.random()*3+1,target:new THREE.Vector3(d.x,0,d.z),carry:null,phase:'idle',v:0,face:i?.5:-.25};scene.add(b);bots.push(b);});
  /* Penjaga: satu per ruangan — berpatroli di ruangannya, mengejar pencuri sampai gerbang Zona Aman */
  ROOMS.forEach(function(room){
    var gm=V.makeGuardian(room.id),g=gm.group;FX.guard(room.id,gm);
    var ring=V.guardRing(room.glow);ring.scale.setScalar([3.4,4.6,6.2,6.8][room.id-1]);g.add(ring);
    var lbl=V.nameTag(room.guardName,room.glowCss,[3.8,4.8,6.2,6.6][room.id-1]);lbl.position.y=gm.height+.75;g.add(lbl);
    var bang=V.bang();bang.position.y=gm.height+1.5;bang.scale.setScalar([1.1,1.3,1.6,1.8][room.id-1]);g.add(bang);
    var cz=(room.zMax+room.zMin)/2;
    g.position.set(0,0,cz);(room.id===4?secretGroup:scene).add(g);
    var pts=[[-32,.3],[30,.62],[0,.85],[-24,.68],[34,.28]].map(function(p){var q={x:p[0],z:room.zMin+p[1]*(room.zMax-room.zMin)};for(var k=0;k<4;k++)W.push(q,1.2);return new THREE.Vector3(q.x,0,q.z);});
    guardians.push({mesh:g,anim:gm.anim,height:gm.height,ring:ring,bang:bang,lbl:lbl,room:room,state:'patrol',idx:0,pts:pts,alertTimer:0,roarTimer:0,home:new THREE.Vector3(0,0,cz),v:0,face:0,atk:0,free:0,stuck:0,lx:0,lz:cz});
  });
  /* Barang yang bisa dicuri: tiap ruangan punya stoknya sendiri */
  var spotFrac=[[-30,.3],[-11,.68],[12,.35],[32,.72],[-20,.52]];
  ROOMS.forEach(function(room){
    room.items.forEach(function(bid,i){
      var f=spotFrac[i%spotFrac.length];
      spawnItem(baseById(bid),f[0],room.zMin+f[1]*(room.zMax-room.zMin),room.id);
    });
  });
  guideArrow=V.guideArrow();guideArrow.visible=false;scene.add(guideArrow);
  refreshGates(true);
  window.addEventListener('resize',onResize);onResize();
}
function onResize(){dockEdge=null;if($('btnAction'))$('btnAction')._w=0;setVh();SW=innerWidth;SH=innerHeight;camera.aspect=SW/SH;renderer.setPixelRatio(perf.cap());renderer.setSize(SW,SH);camera.updateProjectionMatrix();perf.reset(8);}
/* Menjaga permainan tetap mulus TANPA membuat gambar buram.
   Safari di Mode Daya Rendah membatasi semua game web ke 30 fps. Itu bukan tanda HP kewalahan, dan
   menurunkan resolusi tidak akan menaikkannya. Jadi saat fps rendah, versi paling ringan dicoba
   sebentar: kalau fps tidak ikut naik, kualitas penuh dikembalikan dan fps itu dianggap batas perangkat.
   LV: [pengali resolusi, bayangan tiap n frame, jarak properti kecil]. Resolusi HP tidak pernah di bawah 1,6x. */
var perf={LV:V.lite?[[1,2,30],[.9,2,24],[.8,3,18],[.72,3,14]]:[[1,1,36],[.88,2,28],[.74,2,22],[.58,3,14]],
  lv:0,base:1/60,sum:0,n:0,skip:20,good:0,need:6,hold:0,uji:null,frame:0,
  cap:function(){var d=devicePixelRatio||1;if(!V.lite)return Math.max(.8,Math.min(d,1.75)*this.LV[this.lv][0]);
    return Math.min(d,Math.max(1.6,Math.min(2.25,Math.sqrt(2.6e6/(SW*SH)))*this.LV[this.lv][0]));},
  set:function(lv){this.lv=lv;W.near=this.LV[lv][2];if(Math.abs(renderer.getPixelRatio()-this.cap())>.01)renderer.setPixelRatio(this.cap());this.good=0;this.reset(8);},
  reset:function(k){this.sum=this.n=0;this.skip=k||0;},
  tick:function(raw){
    this.frame++;if(raw>.25||document.hidden)return this.reset(8);if(this.skip>0){this.skip--;return;}
    this.sum+=raw;if(++this.n<(this.uji?24:45))return;var avg=this.sum/this.n,last=this.LV.length-1,now=performance.now();this.reset();
    this.base=Math.max(1/60,Math.min(this.base,avg));
    if(this.uji){var u=this.uji;this.uji=null;
      if(avg>u.avg*.87){this.base=Math.min(.036,avg);this.hold=now+60000;this.set(u.lv);}
      else this.set(Math.min(last,Math.max(1,u.lv+1)));}
    else if(avg>this.base*1.28){if(now<this.hold||this.lv===last)return;this.need=Math.min(60,this.need*2);
      if(this.lv===0){this.uji={avg:avg,lv:0};this.set(last);}else this.set(this.lv+1);}
    else if(this.lv>0&&avg<this.base*1.1&&++this.good>=this.need)this.set(this.lv-1);
  }};
var itemIdSeq=1;
function spawnItem(base,x,z,roomId,pop){
  var par=(roomId===4&&secretGroup)?secretGroup:scene,q={x:x,z:z};
  for(var k=0;k<4;k++)W.push(q,1.1); /* geser sedikit kalau titiknya menabrak pohon, kios, atau pilar */
  x=q.x;z=q.z;
  var g=V.itemMesh(base.id,roomId===4?'celestial':'basic');g.position.set(x,1.55,z);
  var ped=V.pedestal(roomId||1);ped.position.set(x,0,z);
  var ring=V.beacon(roomId||1);ring.position.set(x,.1,z);
  par.add(ped,ring,g);
  items.push({id:itemIdSeq++,base:base,group:g,ped:ped,ring:ring,x:x,z:z,room:roomId||1,taken:false,bob:Math.random()*6,pop:pop?0:1,near:0});
}
function respawnLater(base,roomId){
  var room=ROOMS[(roomId||1)-1]||ROOMS[0];
  var delay=room.id===4?12000:4000; /* Secret Room stock is deliberately scarce */
  setTimeout(function(){if(!scene)return;var x=0,z=0;
    for(var k=0;k<14;k++){x=Math.random()*80-40;z=room.zMin+3+Math.random()*(room.zMax-room.zMin-6);if(Math.abs(x)<3.5)x+=6;
      if(W.free(x,z,1.5)&&items.every(function(it){return Math.hypot(it.x-x,it.z-z)>5;}))break;}
    spawnItem(base,x,z,room.id,true);},delay);
}
function refreshGates(instant){
  ROOMS.forEach(function(room){var g=W.gates[room.id];if(g)g.setLocked(!isUnlocked(room),instant);});
}
/* ============ UI HELPERS ============ */
function $(id){return document.getElementById(id);}
function setHTML(el,h){if(el&&el._h!==h){el._h=h;el.innerHTML=h;}}
/* Emoji di awal pesan diganti ikon 3D yang dirender dari model game. */
var TOAST_IC={'😱':'!guard','💥':'!guard','🔓':'+gate','🎉':'+giftbox','🎁':'+coin','🔄':'trophy','🪨':'lock','🔒':'lock','🚪':'gate','⚡':'+bolt','🧒':'me','🗑️':'bin','🏃':'shoe','🎓':'ketupat','⏭':'shoe'};
/* 1% tinggi layar yang benar-benar terlihat (di Safari HP, satuan vh ikut menghitung bilah alamat) */
function setVh(){document.documentElement.style.setProperty('--vh',innerHeight/100+'px');}setVh();
var toastTimer=null,lastChaser=1;
/* Sempitkan kotak teks sampai pas dengan baris terpanjang, supaya kertasnya tidak menyisakan ruang kosong */
function fitText(e){
  var h=e.offsetHeight,hi=e.offsetWidth,lo=40;if(!h)return;
  while(hi-lo>1){var m=(lo+hi)>>1;e.style.width=m+'px';if(e.offsetHeight>h||e.scrollWidth>m)lo=m;else hi=m;}
  e.style.width=hi+1+'px';
}
function toast(msg,ms){
  var t=$('toast'),ic='ketupat',cls='';
  Object.keys(TOAST_IC).some(function(e){if(msg.indexOf(e)!==0)return false;ic=TOAST_IC[e];msg=msg.slice(e.length).trim();return true;});
  if(ic[0]==='!'){cls='bad';ic=ic.slice(1);}else if(ic[0]==='+'){cls='good';ic=ic.slice(1);}
  msg=msg.replace(/🪙/g,'koin').replace(/✨\s?/g,'');
  var src=ic==='guard'?FX.guard(lastChaser):(ic==='me'?FX.portrait(S.outfit):FX.icon(ic));
  t.className='';t.innerHTML='<i><img src="'+src+'" alt=""></i><span></span>';t.lastChild.textContent=msg;fitText(t.lastChild);void t.offsetWidth;t.className='on '+cls;
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.className=cls;},ms||2600);
}
function anyChase(){return guardians.some(function(g){return g.state==='chase'||g.state==='alert';});}
var coinShown=null,coinTimer=0;
/* Angka koin menghitung naik/turun, bukan melompat */
function tickCoins(dt){
  if(coinShown===null)coinShown=S.coins;
  if(coinShown!==S.coins){var d=S.coins-coinShown,s=Math.max(1,Math.abs(d)*(1-Math.exp(-7*dt)));coinShown=Math.abs(d)<=s?S.coins:coinShown+(d>0?s:-s);$('coins').textContent=fmt(Math.round(coinShown));}
}
function bump(id){var e=$(id);if(!e)return;e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');}
var lastCoins=null;
function updateHUD(){
  if(coinShown===null){coinShown=S.coins;$('coins').textContent=fmt(S.coins);}
  if(lastCoins!==null&&S.coins>lastCoins)bump('coinPill');lastCoins=S.coins;
  $('colProg').textContent=discoveredCount()+' / '+TOTAL;
  $('speedPill').textContent='Lv '+S.speedLevel+' • ×'+speedMult().toFixed(2).replace(/0+$/,'').replace(/\.$/,'.0');
  $('playerLv').textContent=playerLevel();
  $('badge').style.setProperty('--p',Math.max((S.escapes%3)/3,(discoveredCount()%5)/5).toFixed(3));
  var ds=$('dockSpeedSub'),can=S.speedLevel<MAX_SPEED_LEVEL&&S.coins>=speedCost(S.speedLevel);
  if(ds)ds.textContent=S.speedLevel>=MAX_SPEED_LEVEL?'Lv MAX':(can?'Bisa beli! ':'Lv '+S.speedLevel+' • ')+fmt(speedCost(S.speedLevel));
  var dc=$('dockColSub');if(dc)dc.textContent=discoveredCount()+' / '+TOTAL+' item';
  var dof=$('dockOutfitSub');if(dof)dof.textContent=OUTFITS[S.outfit].name;
  var sb=$('btnSpeed');if(sb)sb.classList.toggle('attention',can);
  var ub=$('btnUpg');if(ub)ub.classList.toggle('attention',UPGS.some(function(u){return u.lv()<u.max&&S.coins>=u.cost();}));
  var cb=$('carryBar'),ab=$('btnAction');
  if(S.extracted){cb.className='hud on ready';setHTML(cb,'<i>'+FX.img(S.extracted.base.id)+'</i><div><b>'+S.extracted.base.name+' aman!</b><small>Hadiahnya lagi dibuka…</small></div>');ab.innerHTML='AMBIL';}
  else if(S.carrying){cb.className='hud on';setHTML(cb,'<i>'+FX.img(S.carrying.base.id)+'</i><div><b>Bawa '+S.carrying.base.name+'</b><small>Cepat balik ke Zona Aman!</small><i class="cp"><u id="carryProg"></u></i></div>');ab.innerHTML='KABUR!';}
  else{cb.className='hud';ab.innerHTML='AMBIL';}
  updateRoomUI();
  saveProgress();
}
function updateRoomUI(){
  var pill=$('roomPill'),room=S.currentRoom?ROOMS[S.currentRoom-1]:null;
  setHTML(pill,room?'<b>'+room.name+'</b><small>'+room.rarities+'</small>':'<b>Zona Aman</b><small>Penjaga nggak bisa masuk</small>');
  pill.setAttribute('data-z',S.currentRoom);
  var ch=anyChase();pill.classList.toggle('danger',ch);document.body.classList.toggle('chased',ch);
  var h='<span class="dot safe z0'+(S.currentRoom===0?' cur':'')+'">'+FX.img('home')+'</span>';
  ROOMS.forEach(function(r){
    if(r.secret&&!S.secretRevealed)return; /* titik ruangan rahasia pun belum kelihatan sebelum reveal */
    var un=isUnlocked(r);
    h+='<i class="lnk'+(un?' open':'')+'"></i><span class="dot z'+(un?r.id+' open':'x')+(S.currentRoom===r.id?' cur':'')+'" title="'+r.name+'">'+(un?r.id:FX.img('lock'))+'</span>';
  });
  setHTML($('roomDots'),h);
}
function refreshStands(){
  var owned=Object.keys(S.collection).map(function(k){return S.collection[k];}).sort(function(a,b){return b.value-a.value;});
  stands.forEach(function(st,i){
    var want=(i===0||S.standLv>0)?owned[i]:null,key=want?want.base.id+'_'+want.mut.id:'';
    if(st.key===key)return;st.key=key;
    if(st.item){st.group.remove(st.item);st.item=null;}
    if(want){var m=V.itemMesh(want.base.id,want.mut.id);m.position.set(0,2.2,0);st.pop=0;st.group.add(m);st.item=m;}
  });
}
/* ============ GAME ACTIONS ============ */
function nearestItem(){var best=null,bd=2.6;items.forEach(function(it){if(it.taken)return;var d=Math.hypot(playerPos.x-it.x,playerPos.z-it.z);if(d<bd){bd=d;best=it;}});return best;}
/* Tombol AMBIL menempel di sebelah kanan avatar pemain: posisinya mengikuti
   proyeksi posisi avatar di layar (sama seperti panah tutorial), jadi selalu
   terlihat di samping karakter. Tombol hanya muncul & bisa dipencet saat pemain
   sudah dekat dengan item yang bisa dicuri; selain itu tombol disembunyikan. */
var dockEdge=null; /* lebar kolom menu di kanan layar, dihitung ulang saat ukuran layar berubah */
function updateActionButton(){
  var ab=$('btnAction');if(!ab)return;
  var show=S.started&&!S.carrying&&!S.extracted&&!caughtFx&&!!nearestItem();
  if(show!==ab._show){ab._show=show;ab.classList.toggle('show',show);ab.disabled=!show;}
  if(show){
    var pt=tutProject(playerPos.x,2.1,playerPos.z);
    if(pt){
      var half=(ab._w||(ab._w=ab.offsetWidth)||84)/2;
      if(dockEdge===null){var dk=$('dock');dockEdge=dk.offsetWidth+(parseFloat(getComputedStyle(dk).right)||0);}
      var bx=Math.max(half+6,Math.min(SW-dockEdge-half-2,pt.x+half+52));
      var by=Math.max(half+64,Math.min(SH-half-10,pt.y));
      ab.style.transform='translate('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px)';
    }
  }
}
function guardianOf(roomId){for(var i=0;i<guardians.length;i++)if(guardians[i].room.id===roomId)return guardians[i];return null;}
function resetGuardians(){
  guardians.forEach(function(g){if(g.state==='chase'||g.state==='alert')g.state='return';g.bang.visible=false;});
  $('chaseBanner').classList.remove('on');
}
function showChase(room){
  lastChaser=room.id;$('chaseImg').src=FX.guard(room.id);
  $('chaseText').textContent=room.guardName+' ngejar kamu!';
  $('chaseBanner').classList.add('on');
}
function dropCarry(){if(carryMesh){scene.remove(carryMesh);carryMesh=null;}}
function doAction(){
  ac();
  if(S.carrying||S.extracted||caughtFx)return;
  var it=nearestItem();if(!it)return;
  it.taken=true;[it.group,it.ped,it.ring].forEach(function(o){if(o.parent)o.parent.remove(o);});
  items=items.filter(function(x){return x!==it;});
  S.carrying={base:it.base,room:it.room};S.steals++;
  carryMesh=V.itemMesh(it.base.id,it.room===4?'celestial':'basic');scene.add(carryMesh);
  /* barang melompat dari alasnya ke atas kepala pemain */
  carryT=0;carryFrom=it.group.position.clone();carryStartZ=playerPos.z;carryMesh.position.copy(carryFrom);
  player.userData.rig.pickup();FX.sparkle(it.x,1.6,it.z,V.RARC[it.room][0],16,3.6);FX.ring(it.x,it.z,V.RARC[it.room][0],14,4);cam.shake=Math.max(cam.shake,.28);
  var gd=guardianOf(it.room);
  if(gd){gd.state='alert';gd.alertTimer=gd.room.guard.reaction;gd.bang.visible=true;}
  sfx('pickup');sfx('roar');
  showChase(ROOMS[it.room-1]);
  nagSpeed(9000);
  respawnLater(it.base,it.room);
  updateHUD();
}
function checkUnlocks(){
  var newly=[];
  ROOMS.forEach(function(room){
    if(room.secret)return; /* Ruangan Rahasia Mythic punya reveal khususnya sendiri di bawah */
    if(isUnlocked(room)&&!S.announced[room.id]){S.announced[room.id]=true;newly.push(room);}
  });
  if(newly.length){refreshGates();cam.shake=Math.max(cam.shake,.45);sfx('fanfare');toast('🔓 '+newly.map(function(r){return r.name;}).join(' dan ')+' sudah terbuka!',3600);}
  if(!S.secretRevealed&&!S.secretRevealing&&discoveredCount()>=15)startSecretReveal();
}
/* ===== REVEAL RUANGAN RAHASIA MYTHIC =====
   Katalog ke-15 terkumpul → bumi bergetar ±1,3 detik sambil banner AWAS tampil,
   lalu wujud ruangan muncul dan tebing raksasa tenggelam ke dalam bumi. */
function startSecretReveal(){
  if(S.secretRevealing||S.secretRevealed)return;
  S.secretRevealing=true;reveal.active=true;reveal.t=0;reveal.shown=false;reveal.lastRoar=0;
  var sa=$('secretAlert');if(sa)sa.classList.add('on');
  sfx('roar');
}
function updateSecretReveal(dt){
  if(!reveal.active)return;
  reveal.t+=dt;
  if(reveal.t-reveal.lastRoar>.55){reveal.lastRoar=reveal.t;sfx('roar');}
  cam.shake=Math.max(cam.shake,reveal.t<1.3?.85:.4*Math.max(0,1-(reveal.t-1.3)/2));
  if(secretCover&&!reveal.shown){secretCover.position.x=(Math.random()-.5)*.4;secretCover.position.z=(Math.random()-.5)*.25;}
  if(Math.random()<.5)FX.rocks((Math.random()-.5)*30,-77,2);
  if(reveal.t>=1.3&&!reveal.shown){reveal.shown=true;if(secretGroup)secretGroup.visible=true;}
  if(reveal.shown&&secretCover){var p=Math.min(1,(reveal.t-1.3)/1.8);p=p*p*(3-2*p);secretCover.position.y=-p*13;secretCover.position.x=(Math.random()-.5)*.3*(1-p);secretCover.position.z=0;}
  if(reveal.t>=3.4){
    reveal.active=false;S.secretRevealing=false;S.secretRevealed=true;S.announced[4]=true;
    if(secretCover)secretCover.visible=false;
    var sa=$('secretAlert');if(sa)sa.classList.remove('on');
    sfx('fanfare');refreshGates();updateHUD();
    toast('🔓 Tebingnya terbelah! Ada 5 barang langka.\nAwas, yang jaga ketuanya langsung.',4800);
  }
}
function onExtracted(){
  S.extracted=S.carrying;S.carrying=null;S.escapes++;
  if(carryMesh){flyers.push({m:carryMesh,t:0,x:carryMesh.position.x,y:carryMesh.position.y,z:carryMesh.position.z});carryMesh=null;}
  resetGuardians();
  player.userData.rig.celebrate(1.5);FX.confetti(playerPos.x,2.6,playerPos.z,80,5.5);FX.sparkle(playerPos.x,4,playerPos.z,0xffe08a,16,4);FX.ring(playerPos.x,playerPos.z,0x7dffe0,18,6);
  sfx('safe');toast('🎉 Kamu lolos! Yuk lihat dapat apa…',3000);
  nagSpeed(9000);
  checkUnlocks();
  updateHUD();
  /* Tidak ada tombol BUKA lagi: hadiah langsung terbuka begitu pemain sampai Zona Aman. */
  setTimeout(function(){openOpening();},1000);
}
function onCaught(gd){
  dropCarry();
  var dropped=S.carrying;S.carrying=null;S.caught++;
  resetGuardians();
  if(gd){gd.atk=.6;gd.face=Math.atan2(playerPos.x-gd.mesh.position.x,playerPos.z-gd.mesh.position.z);}
  sfx('caught');sfx('drop');
  if(dropped)spawnItem(dropped.base,playerPos.x,Math.max(ROOMS[dropped.room-1].zMin+2,Math.min(playerPos.z,ROOMS[dropped.room-1].zMax-2)),dropped.room,true);
  /* Pemain pusing sebentar, layar menutup melingkar, lalu bangun lagi di Zona Aman */
  caughtFx={t:0,done:false};vel.x=vel.z=0;player.userData.rig.caught(1.25);cam.shake=1;
  FX.ring(playerPos.x,playerPos.z,0xffffff,20,7);FX.sparkle(playerPos.x,2.4,playerPos.z,0xff8a5a,18,5);
  toast('💥 Ketangkap '+(dropped?ROOMS[dropped.room-1].guardName:'penjaga')+'!\n'+(dropped?'Barangnya jatuh, coba ambil lagi.':'Coba lagi, ya.'),3200);
  nagSpeed(8000);
  updateHUD();
}
function updateCaught(dt,t){
  if(!caughtFx)return;caughtFx.t+=dt;var k=caughtFx.t;
  if(!caughtFx.done){FX.stars(playerPos.x,3.3,playerPos.z,t);
    if(k>.72)$('iris').classList.add('shut');
    if(k>1.2){caughtFx.done=true;playerPos.set(0,0,24);vel.x=vel.z=0;faceY=Math.PI;player.rotation.y=Math.PI;camYaw=Math.round(camYaw/(Math.PI*2))*Math.PI*2;cam.snap=true;player.userData.rig.dizzy=0;}}
  else if(k>1.32){$('iris').classList.remove('shut');caughtFx=null;FX.dust(playerPos.x,playerPos.z,0xfff0d0,8,1.6);}
}
/* Opening flow */
var openingBusy=false;
function openOpening(){
  if(!S.extracted||openingBusy)return;
  var room=S.extracted.room||1,st=FX.stage($('openStage'));
  $('openStage').className='niche n-'+NICHE[room];
  $('openSheet').className='sheet reward z'+room;
  $('openTitle').textContent='Buka Hadiah';$('openCrest').src=FX.icon('giftbox');
  $('rarityBig').textContent='';$('rewardName').textContent='Goyang… goyang…';$('rewardName').className='';
  $('rewardMeta').innerHTML='<p>Kira-kira isinya apa, ya?</p>';
  $('btnCollect').style.display='none';
  V.opening.start(st,room).onLand=function(){sfx('drop');};
  $('openModal').classList.add('open');
  doOpenAnimation();
}
/* Animasi membuka hadiah berjalan sendiri (tanpa tombol BUKA) begitu modal tampil:
   kotak hantaran jatuh, bergoyang makin kencang, lalu tutupnya terlempar (js/visual/opening.js). */
var NICHE={1:'basic',2:'rare',3:'legendary',4:'secret'},CREST={basic:'ketupat',rare:'lantern',legendary:'crown',secret:'crescent'};
function metaRow(ic,k,v,cls){return '<div class="kv '+(cls||'')+'">'+FX.img(ic)+'<span>'+k+'</span><span>'+v+'</span></div>';}
function doOpenAnimation(){
  if(openingBusy||!S.extracted)return;openingBusy=true;ac();
  var sh=$('openSheet'),st=FX.stage($('openStage')),room=S.extracted.room||1;sh.classList.add('shake');
  [760,1280,1700].forEach(function(ms){setTimeout(function(){sfx('step');},ms);});
  setTimeout(function(){
    var rw=rollReward(S.extracted.base,S.extracted.room);S.lastReward=rw;
    V.opening.reveal(st,rw.base.id,rw.mut.id,rw.rarity.id);
    $('openStage').className='niche n-'+rw.rarity.id;
    sh.className='sheet reward pop r-'+rw.rarity.id;
    $('openTitle').textContent='Hadiah Terbuka!';$('openCrest').src=FX.icon(CREST[rw.rarity.id]);
    $('rarityBig').textContent=rw.rarity.name;
    var nm=(rw.mut.id==='basic'?'':rw.mut.name+' ')+rw.base.name;$('rewardName').textContent=nm;$('rewardName').className=nm.length>18?'long':'';
    var own=!!S.collection[rw.key];
    $('rewardMeta').innerHTML=metaRow(CREST[rw.rarity.id],'Mutasi',rw.mut.name)+metaRow('coin','Nilai',fmt(rw.value)+' koin')+metaRow('chest','Katalog',own?'Sudah punya':'Barang baru!',own?'':'new');
    $('coinGain').textContent=fmt(rw.value);
    $('btnCollect').style.display='';
    if(rw.rarity.id==='legendary'||rw.rarity.id==='secret')sfx('fanfare');else sfx('open');
    openingBusy=false;
  },2130);
}
$('btnCollect').addEventListener('click',function(){
  var rw=S.lastReward;if(!rw)return;
  S.coins+=rw.value;
  if(!S.collection[rw.key])S.collection[rw.key]={base:rw.base,mut:rw.mut,rarity:rw.rarity,value:rw.value};
  S.counts[rw.key]=(S.counts[rw.key]||0)+1;
  S.extracted=null;S.lastReward=null;
  flyCoins($('btnCollect'),rw.value);
  $('openModal').classList.remove('open');sfx('coin');
  toast('🎁 +'+fmt(rw.value)+' koin! Katalogmu sekarang '+discoveredCount()+' dari '+TOTAL+'.',2600);
  checkUnlocks();
  if(discoveredCount()>=TOTAL){setTimeout(showWinDone,900);}
  refreshStands();updateHUD();
});
/* Koin 3D terbang dari tombol ke saldo di pojok layar */
function flyCoins(from,v){
  var a=from.getBoundingClientRect(),b=$('coinPill').getBoundingClientRect(),n=Math.min(12,4+Math.floor(v/40)),src=FX.icon('coin');
  for(var i=0;i<n;i++)(function(i){var e=document.createElement('img');e.src=src;e.className='flycoin';e.alt='';document.body.appendChild(e);
    var x0=a.left+a.width/2,y0=a.top+a.height/2,mx=x0+(Math.random()-.5)*180,my=y0-40-Math.random()*120,x1=b.left+22,y1=b.top+b.height/2;
    if(!e.animate){e.remove();return;}
    e.animate([{transform:'translate('+x0+'px,'+y0+'px) scale(.4)',opacity:0},{transform:'translate('+mx+'px,'+my+'px) scale(1.1)',opacity:1,offset:.35,easing:'cubic-bezier(.5,0,.8,.4)'},{transform:'translate('+x1+'px,'+y1+'px) scale(.6)',opacity:1}],{duration:760,delay:i*45,easing:'cubic-bezier(.2,.8,.3,1)',fill:'both'}).onfinish=function(){e.remove();if(i%3===0)bump('coinPill');};})(i);
}
/* ============ GAME SELESAI → LOOPING ============
   Katalog 20/20 lengkap → muncul pemberitahuan GAME SELESAI berisi ringkasan
   putaran. Tombol MAIN LAGI DARI AWAL menjalankan resetRun(): SEMUA progres
   putaran diulang dari awal — katalog 0/20, koin kembali 150, speed Lv 1,
   upgrade markas kosong lagi, ruangan terkunci lagi, dan Ruangan Rahasia
   Mythic bersembunyi lagi di balik tebing — jadi game looping tanpa reload.
   Yang TIDAK ikut direset: character pilihan pemain, status tutorial selesai,
   dan penghitung putaran S.loops. */
function showWinDone(){
  if($('winDone').classList.contains('on'))return;
  S.loops++;
  saveProgress();
  $('winStats').innerHTML=
    '<div class="ws"><b>'+fmt(S.coins)+'</b><span>Koin akhir</span></div>'
   +'<div class="ws"><b>'+S.escapes+'</b><span>Barang lolos</span></div>'
   +'<div class="ws"><b>'+S.steals+'</b><span>Kali mencuri</span></div>'
   +'<div class="ws"><b>'+S.caught+'×</b><span>Ketangkap</span></div>';
  $('winLoop').textContent='Mau main lagi? Katalog, koin, speed, dan ruangannya mulai dari nol.';
  $('winDone').classList.add('on');V.opening.glow(FX.stage($('winStage')),FX.iconMesh('trophy'),'legendary',.98);
  if(player){player.userData.rig.celebrate(3);FX.confetti(playerPos.x,3,playerPos.z,120,7);}
  sfx('fanfare');setTimeout(function(){sfx('fanfare');},450);
}
function resetRun(){
  S.coins=150;S.collection={};S.counts={};S.carrying=null;S.extracted=null;S.lastReward=null;
  S.speedLevel=1;S.luckLv=0;S.standLv=0;S.steals=0;S.escapes=0;S.caught=0;S.currentRoom=0;
  S.announced={1:true};S.secretRevealed=false;S.secretRevealing=false;reveal.active=false;reveal.shown=false;reveal.t=0;
  dropCarry();caughtFx=null;$('iris').classList.remove('shut');
  if(secretGroup)secretGroup.visible=false;
  if(secretCover){secretCover.visible=true;secretCover.position.set(0,0,0);}
  var sa=$('secretAlert');if(sa)sa.classList.remove('on');
  resetGuardians();
  playerPos.set(0,0,22);vel.x=vel.z=0;faceY=S.started?Math.PI:0;cam.snap=true;if(player){player.position.copy(playerPos);player.rotation.y=faceY;}W.setMood(0);
  refreshGates(true);refreshStands();updateHUD();
}
$('btnWinAgain').addEventListener('click',function(){
  $('winDone').classList.remove('on');ac();resetRun();sfx('coin');
  toast('🔄 Putaran ke-'+(S.loops+1)+' dimulai! Katalogmu kosong lagi.\nYuk isi dari Ruangan Pemula.',3600);
});
/* ============ CATALOGUE UI ============ */
var catFilter='all';
/* Tiap tier katalog hanya bisa ditemukan/dikumpulkan dari satu ruangan berlabel:
   Basic → Ruangan Pemula (BASIC), Rare/Golden → Ruangan Penakluk (RARE),
   Legendary/Diamond → Ruangan Sang Legenda (LEGEND), Secret/Celestial → Ruangan Rahasia Mythic (SECRET). */
var TIER_SOURCE={
 basic:{room:'Ruangan Pemula',label:'BASIC'},
 golden:{room:'Ruangan Penakluk',label:'RARE'},
 diamond:{room:'Ruangan Sang Legenda',label:'LEGEND'},
 celestial:{room:'Ruangan Rahasia Mythic',label:'SECRET'}
};
function tierSource(e){return TIER_SOURCE[e.mut.id]||TIER_SOURCE.basic;}
function renderCatalog(){
  var n=discoveredCount();
  $('catTitle').textContent='Katalog Lebaran';
  $('catProgText').textContent=n+' / '+TOTAL+' ditemukan'+(n>=TOTAL?' • TAMAT!':(n<15?' • '+(15-n)+' lagi buat buka ruangan rahasia':''));
  $('catProgBar').style.width=(n/TOTAL*100)+'%';
  var tabs=$('catTabs');tabs.innerHTML='';
  CATS.forEach(function(c){var b=document.createElement('button');b.className='tab'+(catFilter===c.id?' on':'');b.textContent=c.name;b.addEventListener('click',function(){catFilter=c.id;renderCatalog();});tabs.appendChild(b);});
  var grid=$('catGrid');grid.innerHTML='';
  CATALOG.filter(function(e){return catFilter==='all'||e.cat===catFilter;}).forEach(function(e,i){
    var inst=S.collection[e.key],owned=!!inst,r=owned?inst.rarity:e.rarity,cnt=S.counts[e.key]||0;
    var card=document.createElement('button');card.type='button';card.className='card r-'+r.id+(owned?'':' locked');card.style.setProperty('--i',i);
    card.innerHTML='<span class="tag">'+r.name+'</span><span class="tile">'+visualHTML(e.base,false,e.mut,!owned)+(owned&&cnt>1?'<em>×'+cnt+'</em>':'')+'</span><b class="nm">'+(owned?(e.mut.id==='basic'?'':e.mut.name+' ')+e.base.name:'???')+'</b><small class="src">'+tierSource(e).room+'</small>';
    card.setAttribute('aria-label',owned?(e.mut.name+' '+e.base.name+', '+r.name):'Belum ditemukan, '+r.name+', dari '+tierSource(e).room);
    card.addEventListener('click',function(){showDetail(e,owned);});
    grid.appendChild(card);
  });
}
function showDetail(e,owned){
  var inst=S.collection[e.key],src=tierSource(e);
  $('detTitle').textContent=owned?((e.mut.id==='basic'?'':e.mut.name+' ')+e.base.name):'Belum Ditemukan';
  $('detEmo').className='niche n-'+e.rarity.id+(owned?'':' locked');
  $('detailModal').classList.add('open');
  if(owned)V.opening.glow(FX.stage($('detEmo')),V.itemMesh(e.base.id,e.mut.id),e.rarity.id,1.12);else FX.setItem(FX.stage($('detEmo')),e.base.id,e.mut.id,{dark:true,spin:.8});
  $('detRarity').textContent=owned?inst.rarity.name:e.rarity.name;
  $('detRoom').textContent=src.room+' ('+src.label+')';
  $('detMut').textContent=owned?e.mut.name:'—';
  $('detStatus').textContent=owned?('Dimiliki ×'+(S.counts[e.key]||1)):'Belum ditemukan';
  $('detValue').textContent=owned?(fmt(inst.value)+' koin'):'—';
  $('detDesc').textContent=owned?e.base.desc:'Curi '+e.base.name+' di '+src.room+' buat dapat yang ini.';
}
$('btnCatalog').addEventListener('click',function(){ac();renderCatalog();$('catModal').classList.add('open');});
$('btnGuide').addEventListener('click',function(){ac();$('guideModal').classList.add('open');});
/* ============ ROOMS UI ============ */
function renderRooms(){
  var list=$('roomsList');list.innerHTML='<div class="sumrow"><span>Barang diamankan <b>'+S.escapes+'</b></span><span>Level pemain <b>'+playerLevel()+'</b></span></div>';
  ROOMS.forEach(function(room){
    var un=isUnlocked(room),row=document.createElement('div');row.className='roomrow'+(un?'':' locked')+(S.currentRoom===room.id?' here':'');row.classList.add('r-'+NICHE[room.id]);
    if(room.secret&&!S.secretRevealed){
      row.className='roomrow locked mystery r-secret';
      row.innerHTML='<div class="pic niche n-secret">'+FX.img('lock')+'</div><div class="info"><b>Ruangan Misterius</b><p>Ada tebing besar di ujung Ruangan Sang Legenda. Katanya ada ruangan di baliknya…</p><div class="bar"><i style="width:'+Math.min(100,discoveredCount()/15*100)+'%"></i><span>'+discoveredCount()+' / 15 katalog</span></div></div><span class="st">Tersembunyi</span>';
      list.appendChild(row);return;
    }
    row.innerHTML='<div class="pic niche n-'+NICHE[room.id]+'"><img src="'+FX.guard(room.id)+'" alt="'+room.guardName+'"></div><div class="info"><b>'+room.name+'</b><div class="chips"><span class="tag">'+room.rarities+'</span>'+'</div><p>Dijaga '+room.guardName+', kecepatan lari '+room.guard.chase.toFixed(1)+'.</p>'
      +(un?'':'<div class="bar"><i style="width:'+Math.min(100,S.escapes/room.unlock*100)+'%"></i><span>'+Math.min(S.escapes,room.unlock)+' / '+room.unlock+' barang diamankan</span></div>')+'</div><span class="st'+(un?' ok':'')+'">'+(un?(S.currentRoom===room.id?'Di sini':'Terbuka'):'Terkunci')+'</span>';
    list.appendChild(row);
  });
}
$('btnRooms').addEventListener('click',function(){ac();renderRooms();$('roomsModal').classList.add('open');});
/* ============ SPEED SHOP ============ */
function fmt(n){return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
function renderSpeedShop(){
  var maxed=S.speedLevel>=MAX_SPEED_LEVEL,cost=maxed?0:speedCost(S.speedLevel),afford=S.coins>=cost;
  var cur=8.6*speedMult(),next=8.6*Math.pow(1.1,S.speedLevel),pips='';
  $('speedTitle').textContent='Beli Speed';
  for(var i=1;i<=MAX_SPEED_LEVEL;i++)pips+='<i class="'+(i<=S.speedLevel?'on':(i===S.speedLevel+1?'next':''))+'"></i>';
  var html='<div class="lvl"><span>Level '+S.speedLevel+'</span><small>maksimum '+MAX_SPEED_LEVEL+'</small></div><div class="pips">'+pips+'</div>'
    +'<div class="cmp"><div><small>Sekarang</small><b>'+cur.toFixed(1)+'</b><span>×'+speedMult().toFixed(2)+'</span></div>'+(maxed?'':'<em aria-hidden="true"></em><div class="nx"><small>Level '+(S.speedLevel+1)+'</small><b>'+next.toFixed(1)+'</b><span>+10%</span></div>')+'</div>';
  if(maxed)html+='<p class="fineprint">Ini sudah paling kencang! Tapi tetap hati-hati sama penjaga di ruangan jauh.</p>';
  else html+='<div class="kv"><span>Koin kamu</span><span>'+fmt(S.coins)+'</span></div>'
      +'<button class="bigbtn green two" id="btnBuySpeed" '+(afford?'':'disabled')+'><span class="top">'+FX.img('coin')+'<span>'+fmt(cost)+' koin</span></span><b>'+(afford?'UPGRADE':'Kurang '+fmt(cost-S.coins)+' koin')+'</b></button>'
      +'<p class="fineprint">Harganya naik 2× tiap level.</p>';
  $('speedBody').innerHTML=html;
  var btn=$('btnBuySpeed');
  if(btn)btn.addEventListener('click',function(){
    if(S.speedLevel>=MAX_SPEED_LEVEL||S.coins<speedCost(S.speedLevel))return;
    S.coins-=speedCost(S.speedLevel);S.speedLevel++;
    sfx('zap');sfx('fanfare');
    var fx=$('flashFx');fx.classList.remove('go');void fx.offsetWidth;fx.classList.add('go');
    var st=$('speedStage')._stage;if(st&&st.op){st.op.poke=0;}
    FX.sparkle(playerPos.x,2,playerPos.z,0xffd21f,26,5);
    toast('⚡ Larimu makin kencang! Speed level '+S.speedLevel+'.',3000);
    renderSpeedShop();updateHUD();
  });
}
function openSpeedShop(){ac();renderSpeedShop();$('speedModal').classList.add('open');var m=FX.iconMesh('shoe');m.rotation.y=-.5;V.opening.glow(FX.stage($('speedStage')),m,'legendary',1.3);}
$('btnSpeed').addEventListener('click',openSpeedShop);
/* ============ BASE UPGRADES (luck + display stands) ============ */
var UPGS=[
 {id:'luck',ic:'clover',name:'Jimat Keberuntungan',desc:'Lebih gampang dapat hadiah yang langka.',cost:function(){return 180*(S.luckLv+1);},lv:function(){return S.luckLv;},max:4},
 {id:'stand',ic:'trophy',name:'Etalase Markas Mewah',desc:'Pajang 5 koleksi terbaikmu di Zona Aman.',cost:function(){return 250;},lv:function(){return S.standLv;},max:1}
];
function renderUpgrades(){
  var list=$('upgList');list.innerHTML='<div class="sumrow"><span>Koin kamu <b>'+fmt(S.coins)+'</b></span></div>';
  UPGS.forEach(function(u){
    var lv=u.lv(),maxed=lv>=u.max,cost=maxed?0:u.cost(),pips='';for(var i=0;i<u.max;i++)pips+='<i class="'+(i<lv?'on':(i===lv?'next':''))+'"></i>';
    var row=document.createElement('div');row.className='upg';
    row.innerHTML='<div class="pic">'+FX.img(u.ic)+'</div><div class="info"><b>'+u.name+'</b><p>'+u.desc+'</p><div class="pips sm">'+pips+'</div></div>';
    var btn=document.createElement('button');btn.className='buybtn';btn.innerHTML=maxed?'MAX':FX.img('coin')+fmt(cost);btn.disabled=maxed||S.coins<cost;btn.setAttribute('aria-label',maxed?u.name+' sudah maksimum':'Beli '+u.name+' seharga '+fmt(cost)+' koin');
    btn.addEventListener('click',function(){
      if(u.lv()>=u.max||S.coins<u.cost())return;S.coins-=u.cost();
      if(u.id==='luck')S.luckLv++;if(u.id==='stand')S.standLv++;
      sfx('coin');refreshStands();renderUpgrades();updateHUD();
    });
    row.appendChild(btn);list.appendChild(row);
  });
  var rrow=document.createElement('div');rrow.className='upg reset';
  rrow.innerHTML='<div class="pic">'+FX.img('bin')+'</div><div class="info"><b>Reset Progres</b><p>Hapus semuanya dan mulai dari nol.</p></div>';
  var rbtn=document.createElement('button');rbtn.className='buybtn red';rbtn.textContent='Reset';
  rbtn.addEventListener('click',function(){showResetConfirm();});
  rrow.appendChild(rbtn);list.appendChild(rrow);
}
$('btnUpg').addEventListener('click',function(){ac();renderUpgrades();$('upgModal').classList.add('open');});
function setOutfit(i){
  S.outfit=i;
  var np=V.makeHuman(OUTFITS[i]);
  np.position.copy(player.position);np.rotation.y=player.rotation.y;
  scene.remove(player);player.traverse(function(o){if(o.isSkinnedMesh){o.geometry.dispose();o.material.dispose();o.skeleton.dispose();}});
  player=np;scene.add(player);$('badgeImg').src=FX.portrait(i);
  if(S.started){FX.sparkle(playerPos.x,2,playerPos.z,0xffffff,20,4);player.userData.rig.celebrate(.8);}
}
function renderOutfits(){
  $('outfitTitle').textContent='Pilih Character';
  $('outfitName').innerHTML='<b>'+OUTFITS[S.outfit].name+'</b><small>'+OUTFITS[S.outfit].tag+'</small>';
  var list=$('outfitList');list.innerHTML='';
  OUTFITS.forEach(function(o,i){
    var cur=i===S.outfit,btn=document.createElement('button');btn.type='button';btn.className='ofit'+(cur?' on':'');btn.style.setProperty('--c',V.css(o.shirt));
    btn.innerHTML='<img data-p="'+i+'" alt=""><b>'+o.name+'</b><small>'+(cur?'Dipakai':'Pakai')+'</small>';btn.setAttribute('aria-pressed',cur);
    btn.addEventListener('click',function(){
      if(i===S.outfit)return;
      setOutfit(i);sfx('open');saveProgress();renderOutfits();updateHUD();
      var h=FX.setHuman(FX.stage($('outfitStage')),i);h.userData.rig.wave=false;h.userData.rig.celebrate(1);
      toast('🧒 Sekarang kamu jadi '+o.name+'!',2200);
    });
    list.appendChild(btn);
  });
  FX.fillPortraits(list);
}
$('btnOutfit').addEventListener('click',function(){ac();renderOutfits();$('outfitModal').classList.add('open');FX.setHuman(FX.stage($('outfitStage')),S.outfit);});
function paintSound(){$('btnSound').classList.toggle('off',S.muted);$('btnSound').setAttribute('aria-pressed',!S.muted);}
$('btnSound').addEventListener('click',function(){S.muted=!S.muted;paintSound();saveProgress();if(!S.muted)sfx('coin');});
document.querySelectorAll('[data-close]').forEach(function(b){b.addEventListener('click',function(){$(b.getAttribute('data-close')).classList.remove('open');});});
/* Ketuk area gelap di luar jendela atau tekan Esc untuk menutup (kecuali hadiah & konfirmasi) */
document.querySelectorAll('.modal').forEach(function(m){if(!m.querySelector('[data-close]'))return;m.addEventListener('pointerdown',function(e){if(e.target===m)m.classList.remove('open');});});
window.addEventListener('keydown',function(e){if(e.key!=='Escape')return;var o=[].slice.call(document.querySelectorAll('.modal.open')).filter(function(m){return m.querySelector('[data-close]');});if(o.length)o[o.length-1].classList.remove('open');});
$('btnAction').addEventListener('click',doAction);
var speedAlertTimer=null,speedAlertSeen=false,speedNagAt=0;
function showSpeedAlert(ms){var a=$('speedAlert');if(!a)return;a.classList.add('on');speedAlertSeen=true;speedNagAt=Date.now();clearTimeout(speedAlertTimer);speedAlertTimer=setTimeout(function(){a.classList.remove('on');},ms||9000);}
/* Pengingat BELI SPEED yang SERING muncul — tiap mencuri, tiap berhasil mengamankan
   barang curian, tiap tertangkap, tiap masuk ruangan baru, dan berkala tiap ±45 detik
   (cek di animate) — supaya pemain tahu: mau lari cepat harus beli speed dulu.
   Jeda minimum 15 detik antar pengingat, tidak muncul saat tutorial berjalan,
   dan berhenti total setelah speed mencapai level maksimum. */
function nagSpeed(ms){if(tutActive)return;if(S.speedLevel>=MAX_SPEED_LEVEL)return;if(Date.now()-speedNagAt<15000)return;showSpeedAlert(ms||8000);}
function hideSpeedAlert(){$('speedAlert').classList.remove('on');clearTimeout(speedAlertTimer);}
$('speedAlertClose').addEventListener('click',hideSpeedAlert);
$('btnSpeedAlert').addEventListener('click',function(){hideSpeedAlert();openSpeedShop();});
$('btnStartSpeed').addEventListener('click',openSpeedShop);
/* Tutup layar awal: kamera meluncur ke belakang pemain dan HUD masuk */
function enterGame(){ac();S.started=true;cam.intro=1;faceY=Math.PI;document.body.classList.add('playing');$('start').classList.add('gone');setTimeout(function(){$('start').style.display='none';},520);setTimeout(function(){$('hint').classList.add('off');},14000);updateHUD();}
$('btnStart').addEventListener('click',function(){enterGame();
  if(!tutIsDone()){startTutorial();}
  else{toast('🏃 Masuk gerbang, ambil satu barang,\nterus lari balik ke sini!',3400);showSpeedAlert(10000);}});
$('btnTutReplay').addEventListener('click',function(){enterGame();startTutorial();});
$('btnResetSave').addEventListener('click',function(){ac();showResetConfirm();});
$('btnResetNo').addEventListener('click',function(){$('resetModal').classList.remove('open');});
$('btnResetYes').addEventListener('click',function(){$('resetModal').classList.remove('open');var um=$('upgModal');if(um)um.classList.remove('open');doResetProgress();toast('🗑️ Progres sudah dihapus.\nKamu mulai lagi dengan 150 koin.',3200);});
/* ===== DOCK: TANPA EXPAND — satu klik langsung membuka pop-out =====
   Dulu tombol dock di HP meng-expand dulu (klik pertama) baru beraksi (klik
   kedua). Sekarang expand dihapus total: handler asli tiap tombol dock di atas
   (KATALOG / BELI SPEED / RUANGAN / MARKAS / CHARACTER) langsung membuka
   pop-out modal-nya masing-masing dalam satu klik, di semua ukuran layar.
   Info label + subjudul tombol tampil sebagai judul pop-out-nya. */
/* ============ INPUT ============ */
window.addEventListener('keydown',function(e){keys[e.key.toLowerCase()]=true;if((e.key===' '||e.key.toLowerCase()==='e')&&!e.target.closest('button,.modal')){e.preventDefault();if(S.started&&!document.querySelector('.modal.open'))doAction();}});
window.addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
window.addEventListener('blur',function(){keys={};joyVec.x=joyVec.y=0;});
var dragId=null,lastPX=0;
/* ===== JOYSTICK TRANSPARAN TAK TERLIHAT DI SELURUH LAYAR (mobile) =====
   Tidak ada tombol joystick & tidak ada tombol kursor lagi. Sentuh & seret di mana pun
   pada area game: titik sentuh menjadi pusat joystick tak terlihat — seret ke atas =
   maju, bawah = mundur, kiri/kanan = geser menyamping. Lepas sentuhan = berhenti.
   Pointer mouse (desktop) tetap menyeret untuk memutar kamera; WASD/panah juga bisa. */
var joyTouchId=null,joyOX=0,joyOY=0;
document.addEventListener('pointerdown',function(e){
  if(e.target.closest('button,.modal,#start,#dock,#tutDone,#winDone'))return;
  if(e.pointerType==='mouse'){dragId=e.pointerId;lastPX=e.clientX;return;}
  if(S.started&&joyTouchId===null){joyTouchId=e.pointerId;joyOX=e.clientX;joyOY=e.clientY;joyVec.x=0;joyVec.y=0;ac();}
});
document.addEventListener('pointermove',function(e){
  if(e.pointerId===dragId){camYaw-=(e.clientX-lastPX)*.005;lastPX=e.clientX;return;}
  if(e.pointerId===joyTouchId){
    var dx=e.clientX-joyOX,dy=e.clientY-joyOY,len=Math.hypot(dx,dy),max=55;
    if(len<7){joyVec.x=0;joyVec.y=0;}
    else{if(len>max){dx=dx/len*max;dy=dy/len*max;}joyVec.x=dx/max;joyVec.y=dy/max;}
  }
});
function ptrEnd(e){if(e.pointerId===dragId)dragId=null;if(e.pointerId===joyTouchId){joyTouchId=null;joyVec.x=0;joyVec.y=0;}}
document.addEventListener('pointerup',ptrEnd);
document.addEventListener('pointercancel',ptrEnd);
/* ============ BOT AI (rival bots stay around Basic Room + safe zone) ============ */
function updateBot(b,dt,t){
  var ai=b.userData.ai;ai.t-=dt;
  var p=b.position;
  if(ai.t<=0){
    if(ai.phase==='idle'){ai.phase='run';ai.target.set(Math.random()*64-32,0,-2-Math.random()*12);ai.t=6+Math.random()*4;}
    else if(ai.phase==='run'){ai.phase='back';if(!ai.carry&&Math.random()<.8){ai.carry=V.itemMesh(BASES[Math.floor(Math.random()*BASES.length)].id,'basic');ai.carry.scale.setScalar(.01);b.add(ai.carry);b.userData.rig.pickup();}ai.target.set(Math.random()*16-8,0,22+Math.random()*5);ai.t=9;}
    else{ai.phase='idle';ai.t=2+Math.random()*3;if(ai.carry){b.remove(ai.carry);ai.carry=null;b.userData.rig.celebrate(.9);}}
  }
  /* lewat gerbang, tidak menembus pagar */
  var tx=ai.target.x,tz=ai.target.z;
  if((p.z-BOUND_Z)*(tz-BOUND_Z)<0){var s=p.z>BOUND_Z?1:-1;if(Math.abs(p.x)>4.4){tx=V.clamp(p.x,-3.6,3.6);tz=BOUND_Z+s*2.6;}else{tx=V.clamp(p.x,-3.6,3.6);tz=BOUND_Z-s*3;}}
  var dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),want=d>.4?(ai.phase==='back'?7.5:5.5):0;
  ai.v=V.damp(ai.v,want,7,dt);
  if(d>.05&&ai.v>.05){var st=Math.min(d,ai.v*dt);p.x+=dx/d*st;p.z+=dz/d*st;W.push(p,.55);if(want)ai.face=Math.atan2(dx,dz);}
  var pr=b.rotation.y;b.rotation.y=V.dampAng(pr,ai.face,9,dt);
  b.userData.rig.update(dt,{speed:ai.v,turn:V.angDiff(pr,b.rotation.y)/Math.max(dt,.001),carry:!!ai.carry});
  if(ai.carry){var c=ai.carry;c.scale.setScalar(V.damp(c.scale.x,.92,9,dt));c.position.set(0,b.userData.headTop+.82+Math.sin(t*3+b.id)*.05,.05);c.rotation.y=t*1.2;}
}
/* ============ GUARDIAN AI (one per room; patrols its room, chases map-wide to the safe gate) ============ */
/* While chasing or returning home, steer through the gate gap of the nearest room boundary
   between the guardian and its target, so it crosses rooms instead of clipping divider walls. */
function gateWaypoint(gd,tx,tz){
  var ep=gd.mesh.position,best=null,bd=1e9;
  for(var i=0;i<BOUNDARIES.length;i++){
    var b=BOUNDARIES[i];
    if((ep.z-b.z)*(tz-b.z)<0){var d=Math.abs(ep.z-b.z);if(d<bd){bd=d;best=b;}}
  }
  if(!best)return {x:tx,z:tz};
  if(Math.abs(ep.x)>best.gap-1.6){var s=ep.z>best.z?1:-1;return {x:0,z:best.z+s*Math.max(2.6,Math.min(6,Math.abs(ep.z-best.z)))};} /* slide sideways to the gate opening first */
  return {x:0,z:best.z+(tz>ep.z?1.6:-1.6)};
}
function updateGuardian(gd,dt,t){
  var room=gd.room,ep=gd.mesh.position;
  var eSpeed=0,eTarget=null;
  if(gd.atk>0)gd.atk-=dt;
  if(gd.state==='alert'){
    gd.alertTimer-=dt;gd.face=Math.atan2(playerPos.x-ep.x,playerPos.z-ep.z);
    if(gd.alertTimer<=0){gd.state='chase';gd.roarTimer=0;updateRoomUI();}
  }else if(gd.state==='chase'){
    /* The chase does NOT end at the room edge: the guardian pursues across every room
       until the player crosses the safe gate (or drops / loses the loot). */
    if(!S.carrying||playerPos.z>BOUND_Z+0.4){
      gd.state='return';gd.bang.visible=false;$('chaseBanner').classList.remove('on');updateRoomUI();
    }else{
      eTarget=playerPos;eSpeed=room.guard.chase;
      gd.roarTimer-=dt;if(gd.roarTimer<=0){gd.roarTimer=1.15;sfx('roar');}
      var distE=Math.hypot(playerPos.x-ep.x,playerPos.z-ep.z);
      if(distE<room.guard.attack){onCaught(gd);}
    }
  }else if(gd.state==='return'){
    eTarget=gd.home;eSpeed=room.guard.patrol*1.9;
    if(Math.hypot(ep.x-gd.home.x,ep.z-gd.home.z)<1.2)gd.state='patrol';
  }else{ /* patrol — also notices a thief carrying this room's loot inside detection radius */
    if(S.carrying&&S.carrying.room===room.id&&playerPos.z<=room.zMax&&playerPos.z>=room.zMin){
      var dd=Math.hypot(playerPos.x-ep.x,playerPos.z-ep.z);
      if(dd<room.guard.detect){gd.state='alert';gd.alertTimer=room.guard.reaction;gd.bang.visible=true;sfx('roar');showChase(room);updateRoomUI();}
    }
    var pt=gd.pts[gd.idx];eTarget=pt;eSpeed=room.guard.patrol;
    if(Math.hypot(ep.x-pt.x,ep.z-pt.z)<1.3)gd.idx=(gd.idx+1)%gd.pts.length;
  }
  var ox=ep.x,oz=ep.z;
  if(eTarget&&gd.state!=='alert'&&gd.atk<=.1){
    var destX=eTarget.x,destZ=eTarget.z;
    if(gd.state==='chase'||gd.state==='return'){var gw=gateWaypoint(gd,destX,destZ);destX=gw.x;destZ=gw.z;}
    var edx=destX-ep.x,edz=destZ-ep.z,ed=Math.hypot(edx,edz);
    gd.v=V.damp(gd.v,eSpeed,7,dt);
    if(ed>.15){var stp=Math.min(ed,gd.v*dt);ep.x+=edx/ed*stp;ep.z+=edz/ed*stp;gd.face=Math.atan2(edx,edz);}
    /* mengitari pohon, kios, dan pilar; kalau sampai tersangkut, tembus sebentar supaya kejaran tidak macet */
    if(gd.free>0)gd.free-=dt;else{W.push(ep,.55);if(Math.hypot(ep.x-ox,ep.z-oz)<gd.v*dt*.3){gd.stuck+=dt;if(gd.stuck>.5){gd.free=1.2;gd.stuck=0;}}else gd.stuck=0;}
    ep.x=Math.max(-45,Math.min(45,ep.x));
    if(gd.state==='patrol'){ep.z=Math.max(room.zMin+0.7,Math.min(room.zMax-0.7,ep.z));} /* patrol stays in its own room */
    else{ep.z=Math.max(-106,Math.min(BOUND_Z-0.8,ep.z));} /* chase/return roam the whole map — but NEVER enter the safe zone */
  }else gd.v=V.damp(gd.v,0,12,dt);
  animGuardian(gd,dt,t);
}
/* Tampilan penjaga: arah hadap, langkah, tanda seru, dan cincin lantai dilebur halus */
function animGuardian(gd,dt,t){
  var g=gd.mesh,pr=g.rotation.y;
  gd.lbl.visible=gd.bang.visible?false:Math.abs(g.position.z-playerPos.z)<34;
  g.visible=Math.abs(g.position.z-playerPos.z)<62;if(!g.visible)return;
  g.rotation.y=V.dampAng(pr,gd.face,gd.state==='chase'?11:6,dt);
  gd.anim.update(dt,{speed:gd.v,state:gd.state,attack:gd.atk>0?Math.sin(Math.min(1,gd.atk/.6)*Math.PI):0,turn:V.angDiff(pr,g.rotation.y)/Math.max(dt,.001)});
  var hot=gd.state==='chase'||gd.state==='alert',u=gd.ring.material.uniforms.uK;u.value=V.damp(u.value,hot?1:0,8,dt);
  if(gd.bang.visible){var s=[1.1,1.3,1.6,1.8][gd.room.id-1]*(1+Math.sin(t*14)*.09);gd.bang.scale.setScalar(s);gd.bang.position.y=gd.height+1.2+Math.abs(Math.sin(t*7))*.35;gd.bang.rotation.y=-g.rotation.y+cam.yaw;}
  if(gd.anim.step&&gd.v>1){var near=Math.hypot(g.position.x-playerPos.x,g.position.z-playerPos.z);if(near<34)FX.dust(g.position.x,g.position.z,DUST[roomAt(g.position.z)],hot?4:2,1+gd.room.id*.25);if(hot&&near<22)cam.shake=Math.max(cam.shake,(.1+gd.room.id*.06)*(1-near/22));}
}
var DUST={0:0xfbeccb,1:0xe6f0c0,2:0xbfe0ff,3:0xffe6b0,4:0xd9b8ff};
/* ============ KAMERA ============
   Mengikuti pemain dengan peredam eksponensial (tidak tergantung FPS), sedikit melihat
   ke arah lari, dan naik sendiri kalau ada dinding di antara kamera dan pemain. */
var holeV=new THREE.Vector3(),holeS=new THREE.Vector2();
function updateCamera(dt,t){
  var ar=camera.aspect,tall=ar<.75,mid=ar<1.1,sp=Math.hypot(vel.x,vel.z);
  cam.yaw=V.damp(cam.yaw,camYaw,14,dt);
  if(cam.snap){cam.snap=false;cam.yaw=camYaw;cam.fx=playerPos.x;cam.fz=playerPos.z;cam.h=6.4;}
  var chase=S.carrying?1:0;
  cam.fx=V.damp(cam.fx,playerPos.x+vel.x*.17,8.5,dt);cam.fz=V.damp(cam.fz,playerPos.z+vel.z*.17,8.5,dt);
  cam.d=V.damp(cam.d,(tall?15.5:(mid?13.6:11.6))+chase*1.1,3,dt);
  var x=cam.fx+Math.sin(cam.yaw)*cam.d,z=cam.fz+Math.cos(cam.yaw)*cam.d,h=(tall?8.2:(mid?7.2:6.2))+chase*.4;
  x=V.clamp(x,-46.2,46.2);z=V.clamp(z,-106.2,45);
  for(var i=0;i<BOUNDARIES.length;i++){var b=BOUNDARIES[i];if((z-b.z)*(cam.fz-b.z)>=0)continue;var k=(b.z-cam.fz)/(z-cam.fz),wx=cam.fx+(x-cam.fx)*k;if(Math.abs(wx)>b.gap-.6)h=Math.max(h,Math.min(9,2.2+3.1/Math.max(k,.12)));}
  cam.h=V.damp(cam.h,h,5,dt);
  var px=x,py=cam.h,pz=z,tx=cam.fx,ty=tall?2.7:2.5,tz=cam.fz,fov=(tall?62:(mid?56:50))+V.clamp((sp-8.6)*.55,0,6)+chase*2;
  /* Layar awal: kamera sinematik di depan pemain, lalu meluncur ke belakangnya saat MULAI */
  if(!S.started||cam.intro>0){
    var s=Math.sin(t*.25),e=1;
    if(S.started){cam.intro=Math.max(0,cam.intro-dt/1.25);e=cam.intro;e=e*e*(3-2*e);}
    var off=V.clamp(ar*1.75-.35,0,3.1),cx=tall?s*1.2:-off-.5+s*.8,cz=tall?33.5:33.4,cy=tall?3.6:3.1+Math.cos(t*.2)*.2,ttx=tall?0:-off,tty=tall?3.7:3.3;
    px=V.lerp(px,cx,e);py=V.lerp(py,cy,e)+Math.sin(e*Math.PI)*1.2;pz=V.lerp(pz,cz,e);tx=V.lerp(tx,ttx,e);ty=V.lerp(ty,tty,e);tz=V.lerp(tz,20,e);fov=V.lerp(fov,tall?58:44,e);
  }
  var intro=S.started?cam.intro:1;V.uFade.value.set(V.lerp(3.2,6.6,intro),V.lerp(8.5,8.2,intro));
  cam.shake=Math.max(0,cam.shake-dt*1.9);var q=cam.shake*cam.shake*.55;
  V.fadeSigns(camera,tall&&S.started&&!cam.intro?150:0,dt,SH);
  camera.position.set(px+(Math.sin(t*61)+Math.sin(t*37))*q*.5,py+(Math.sin(t*53+1)+Math.sin(t*41))*q*.45,pz+Math.sin(t*47+2)*q*.5);
  camera.lookAt(tx,ty,tz);if(q>.001)camera.rotateZ(Math.sin(t*43)*q*.03);
  cam.fov=V.damp(cam.fov,fov,S.started&&!cam.intro?5:30,dt);if(Math.abs(cam.fov-camera.fov)>.01){camera.fov=cam.fov;camera.updateProjectionMatrix();}
  camera.updateMatrixWorld();holeV.set(playerPos.x,1.9,playerPos.z).applyMatrix4(camera.matrixWorldInverse);var dist=-holeV.z;holeV.applyMatrix4(camera.projectionMatrix);renderer.getDrawingBufferSize(holeS);
  V.uHole.value.set((holeV.x*.5+.5)*holeS.x,(holeV.y*.5+.5)*holeS.y,holeS.y*3.3/(2*Math.tan(camera.fov*Math.PI/360)*dist),intro>.02?0:1);var hx=playerPos.x-camera.position.x,hz=playerPos.z-camera.position.z,hl=Math.hypot(hx,hz)||1;V.uHoleP.value.set(playerPos.x,playerPos.z,hx/hl,hz/hl);
}
/* ============ PEMAIN ============ */
function updatePlayer(dt,t){
  var rig=player.userData.rig,ix=joyVec.x,iz=joyVec.y;
  if(keys['a']||keys['arrowleft'])ix-=1;if(keys['d']||keys['arrowright'])ix+=1;
  if(keys['w']||keys['arrowup'])iz-=1;if(keys['s']||keys['arrowdown'])iz+=1;
  var il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}
  if(caughtFx)il=ix=iz=0;
  var speed=8.6*speedMult()*(S.carrying?.88:1);
  var moving=il>.12,mx=0,mz=0;
  if(moving){
    var fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw);
    mx=fx*(-iz)+rx*ix;mz=fz*(-iz)+rz*ix;faceY=Math.atan2(mx,mz);
  }
  /* percepatan & pengereman halus; kecepatan puncaknya tetap sama */
  var k=moving?13:16;vel.x=V.damp(vel.x,mx*speed,k,dt);vel.z=V.damp(vel.z,mz*speed,k,dt);
  if(!moving&&Math.hypot(vel.x,vel.z)<.05)vel.x=vel.z=0;
  var prevX=playerPos.x,prevZ=playerPos.z;
  playerPos.x+=vel.x*dt;playerPos.z+=vel.z*dt;
  W.push(playerPos,.55);
  items.forEach(function(it){var dx=playerPos.x-it.x,dz=playerPos.z-it.z,d=Math.hypot(dx,dz);if(d<1.35&&d>.001&&!caughtFx){playerPos.x=it.x+dx/d*1.35;playerPos.z=it.z+dz/d*1.35;}});
  playerPos.x=Math.max(-45,Math.min(45,playerPos.x));
  playerPos.z=Math.max(-106,Math.min(31,playerPos.z));
  /* Gate / wall collision: divider walls block outside the gap; locked gates block the gap */
  BOUNDARIES.forEach(function(b){
    var rm=ROOMS[b.north-1],south=prevZ>b.z,closed=south&&!b.always&&!isUnlocked(rm),hid=closed&&rm.secret,edge=hid?2.7:1.15;
    if(Math.abs(playerPos.x)>b.gap&&!hid){
      var lim=b.z+(south?1.15:-1.15);if(south?playerPos.z<lim:playerPos.z>lim){playerPos.z=Math.abs(prevZ-b.z)<1.15?(south?Math.max(prevZ,playerPos.z):Math.min(prevZ,playerPos.z)):lim;vel.z*=.5;}
    }else if(closed&&playerPos.z<b.z+edge){
      playerPos.z=Math.max(playerPos.z,Math.min(prevZ,b.z+edge));vel.z=Math.max(0,vel.z);
      if(!reveal.active){var now=Date.now();
      if(now-S.lockToastAt>2500){S.lockToastAt=now;if(W.gates[rm.id])W.gates[rm.id].bump();cam.shake=Math.max(cam.shake,.3);sfx('drop');
        if(rm.secret&&!S.secretRevealed)toast('🪨 Buntu! Ada apa ya di balik tebing ini?\n'+unlockText(rm),3200);
        else toast('🔒 '+rm.name+' masih dikunci.\n'+unlockText(rm),3000);}}
    }
  });
  var real=dt>0?Math.min(speed*1.05,Math.hypot(playerPos.x-prevX,playerPos.z-prevZ)/dt):0;
  player.position.set(playerPos.x,0,playerPos.z);
  var pr=player.rotation.y;player.rotation.y=V.dampAng(pr,faceY,13,dt);playerTurn=V.damp(playerTurn,V.angDiff(pr,player.rotation.y)/Math.max(dt,.001),12,dt);
  rig.wave=false;rig.update(dt,{speed:moving?Math.max(real,speed*.35):real,turn:playerTurn,carry:!!S.carrying});
  if(rig.step){sfx('step');FX.dust(playerPos.x-Math.sin(faceY)*.35,playerPos.z-Math.cos(faceY)*.35,DUST[S.currentRoom],S.speedLevel>4?3:2,1);}
  if(real>10&&Math.random()<dt*Math.min(40,real*2))FX.spawn({x:playerPos.x+(Math.random()-.5),y:.4+Math.random()*2.6,z:playerPos.z+(Math.random()-.5),vx:-vel.x*.15,vz:-vel.z*.15,l:.35,s:.34,s1:.05,c:0xbfe9ff,k:1,d:1});
  if(carryMesh){
    carryT=Math.min(1,carryT+dt*3.1);var hy=player.userData.headTop+.86+Math.sin(t*3.2)*.05,a=carryT*carryT*(3-2*carryT);
    if(carryT<1)carryMesh.position.set(V.lerp(carryFrom.x,playerPos.x,a),V.lerp(carryFrom.y,hy,a)+Math.sin(a*Math.PI)*1.3,V.lerp(carryFrom.z,playerPos.z,a));
    else carryMesh.position.set(playerPos.x+Math.sin(player.rotation.y)*.06,hy+rig.jy,playerPos.z+Math.cos(player.rotation.y)*.06);
    carryMesh.scale.setScalar(1.08+Math.sin(a*Math.PI)*.25);carryMesh.rotation.y=player.rotation.y+Math.sin(t*1.4)*.35+(1-a)*6;carryMesh.rotation.z=-playerTurn*.03;
  }
}
/* ============ MAIN LOOP ============ */
var lastNow=0,time=0,uiT=0,dtHalus=1/60,jendela=document.getElementsByClassName('modal open');
function animate(now){
  requestAnimationFrame(animate);
  if(!lastNow)lastNow=now;var raw=(now-lastNow)/1000;lastNow=now;
  if(jendela.length)perf.reset(8);perf.tick(raw);
  /* selisih kecil antar-frame hanya derau jam browser; diratakan supaya gerak kamera tidak bergetar */
  raw=Math.min(raw,.05);dtHalus=Math.abs(raw-dtHalus)<.004?dtHalus+(raw-dtHalus)*.15:raw;step(dtHalus);
}
function step(dt){
  time+=dt;var t=time;V.uTime.value=t;
  try{
    if(S.started){
      updatePlayer(dt,t);updateCaught(dt,t);
      /* Room enter detection + notification */
      var rNow=roomAt(playerPos.z);
      if(rNow!==S.currentRoom){
        S.currentRoom=rNow;W.setMood(rNow);
        if(rNow>0){var rm2=ROOMS[rNow-1];toast('🚪 '+rm2.masuk,2600);sfx('open');nagSpeed(8000);}
        updateRoomUI();
      }
      if(S.carrying&&playerPos.z>BOUND_Z+1.2)onExtracted();
      /* Pengingat BELI SPEED berkala: tiap ±45 detik selama bermain (tanpa modal terbuka) */
      if(S.speedLevel<MAX_SPEED_LEVEL&&Date.now()-speedNagAt>45000&&!document.querySelector('.modal.open'))nagSpeed(7000);
      guardians.forEach(function(gd){if(gd.room.id===4&&!S.secretRevealed)return;updateGuardian(gd,dt,t);});
      updateSecretReveal(dt);
      updateActionButton();
    }else{
      player.userData.rig.wave=Math.sin(t*.5)>-.35;player.userData.rig.update(dt,{speed:0,turn:0,carry:false});
      guardians.forEach(function(gd){if(gd.room.id===1){gd.v=0;gd.face=0;animGuardian(gd,dt,t);}else gd.mesh.visible=false;});
    }
    bots.forEach(function(b){updateBot(b,dt,t);});
    updateItems(dt,t);
    updateGuide(dt);
    updateCamera(dt,t);
    var vh=SH*renderer.getPixelRatio();
    W.update(dt,t,playerPos,camera,vh);FX.update(dt,playerPos,S.currentRoom,vh,camera.fov);
    tickCoins(dt);uiT+=dt;if(uiT>.1){uiT=0;tickBars();}
    try{updateTutorialFrame();}catch(e){}
    FX.renderStages(dt);
  }catch(err){var d=$('err');d.style.display='block';d.textContent='Error: '+err.message;if(window.console)console.error(err);}
  /* jendela terbuka di HP: dunia di belakangnya cukup digambar sesekali, tenaganya untuk isi jendela */
  if(V.lite&&jendela.length&&perf.frame%4)return;
  if(perf.frame%perf.LV[perf.lv][1]===0||jendela.length)renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera);
}
/* Dijalankan sekali di layar muat: semua shader, tekstur, dan bentuk dikirim ke GPU lebih dulu,
   supaya pindah ruangan, mengambil barang, dan dikejar penjaga tidak tersendat saat pertama kali. */
function hangatkan(){
  var tutup=[],sisi=[];scene.traverse(function(o){if(!o.visible&&(o!==secretGroup||S.secretRevealed)&&o!==secretCover){o.visible=true;tutup.push(o);}if(o.frustumCulled){o.frustumCulled=false;sisi.push(o);}});
  updateCamera(.016,0);W.update(.016,0,playerPos,camera,SH);
  renderer.setScissor(0,0,2,2);renderer.setScissorTest(true);
  [false,true].forEach(function(dekat){W.warm(dekat);renderer.compile(scene,camera);renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);});
  renderer.setScissorTest(false);tutup.forEach(function(o){o.visible=false;});sisi.forEach(function(o){o.frustumCulled=true;});
}
function updateItems(dt,t){
  var best=S.started&&!S.carrying&&!S.extracted?nearestItem():null;
  items.forEach(function(it){
    var vis=Math.abs(it.z-playerPos.z)<58;it.group.visible=it.ring.visible=it.ped.visible=vis;if(!vis)return;
    if(it.pop<1)it.pop=Math.min(1,it.pop+dt*2.2);
    it.near=V.damp(it.near,it===best?1:0,10,dt);var s=(it.pop<1?Math.max(.01,V.easeOutBack(it.pop)):1);
    it.group.position.y=1.62+Math.sin(t*2.2+it.bob)*.12+it.near*.15;it.group.rotation.y=t*.9+it.bob;it.group.scale.setScalar(s*(1.05+it.near*(.16+Math.sin(t*9)*.04)));
    it.ped.scale.setScalar(Math.max(.01,Math.min(1,it.pop*1.6)));it.ring.scale.set(s*(1+it.near*.25),s,s*(1+it.near*.25));
  });
  stands.forEach(function(st,i){if(!st.item)return;st.pop=Math.min(1,(st.pop||0)+dt*1.8);st.item.rotation.y=t*.7+i;st.item.position.y=2.25+Math.sin(t*1.7+i)*.07;st.item.scale.setScalar(Math.max(.01,V.easeOutBack(st.pop)*1.05));});
  for(var i=flyers.length-1;i>=0;i--){var f=flyers[i];f.t+=dt*1.15;if(f.t>=1){scene.remove(f.m);flyers.splice(i,1);continue;}f.m.position.set(f.x,f.y+Math.sin(f.t*Math.PI*.75)*2.2,f.z);f.m.rotation.y+=dt*(6+f.t*16);f.m.scale.setScalar(1.08*(f.t<.7?1+f.t*.5:Math.max(.01,(1-f.t)/.3*1.35)));if(Math.random()<.5)FX.sparkle(f.m.position.x,f.m.position.y,f.m.position.z,0xffe08a,1,2);}
}
/* Panah hijau di lantai: arah pulang ke Zona Aman selama membawa barang */
function updateGuide(dt){
  var u=guideArrow.material.uniforms.uA,on=!!S.carrying;u.value=V.damp(u.value,on?.95:0,8,dt);guideArrow.visible=u.value>.02;if(!on)return;
  var gx=0,gz=BOUND_Z+1;for(var i=BOUNDARIES.length-1;i>=0;i--){var b=BOUNDARIES[i];if(playerPos.z<b.z-.5){gz=b.z+1;break;}}
  var a=Math.atan2(gx-playerPos.x,gz-playerPos.z);guideArrow.rotation.y=V.dampAng(guideArrow.rotation.y,a,9,dt);
  guideArrow.position.x=playerPos.x+Math.sin(guideArrow.rotation.y)*1.5;guideArrow.position.z=playerPos.z+Math.cos(guideArrow.rotation.y)*1.5;
}
function tickBars(){
  if(!S.carrying)return;var p=$('carryProg');if(p)p.style.transform='scaleX('+V.clamp((playerPos.z-carryStartZ)/Math.max(1,BOUND_Z+1.2-carryStartZ),0,1).toFixed(3)+')';
  var gd=guardianOf(S.carrying.room);if(gd){var d=Math.hypot(gd.mesh.position.x-playerPos.x,gd.mesh.position.z-playerPos.z);$('chaseDist').style.transform='scaleX('+V.clamp(1-(d-1.7)/24,.04,1).toFixed(3)+')';$('vignette').style.opacity=V.clamp(1.15-d/22,.3,1).toFixed(2);}
}
/* ============ FIRST-TIME INTERACTIVE TUTORIAL ============
   Pemain baru dipandu langkah demi langkah DI DALAM game: panah animasi + ring
   highlight mengikuti target 3D/UI, dan langkah hanya lanjut setelah pemain
   benar-benar melakukan aksinya. Status selesai disimpan (localStorage) supaya
   tutorial tidak muncul lagi di kunjungan berikutnya; tombol 🎓 PUTAR TUTORIAL
   di layar awal bisa memutarnya ulang kapan pun. */
var TUT_KEY='stl_tutorial_done_v1';
var tutActive=false,tutStep=-1,tutMoveStart=null,tutPickupPos=null,tutGuardAt=0;
function tutIsDone(){try{return localStorage.getItem(TUT_KEY)==='1';}catch(e){return !!window.__tutDoneMem;}}
function tutMarkDone(){try{localStorage.setItem(TUT_KEY,'1');}catch(e){}window.__tutDoneMem=true;}
var TUT_STEPS=[
 {title:'Ayo Jalan!',text:matchMedia('(hover:none)').matches?'Geser jari di layar buat jalan.':'Tekan WASD atau tombol panah buat jalan.'},
 {title:'Itu Barangnya!',text:'Ikuti panah kuning ke barang yang bersinar.'},
 {title:'Ambil!',text:'Dekati barangnya, lalu tekan tombol AMBIL.'},
 {title:'Ketahuan, Lari!',text:'Penjaga ngejar kamu! Kalau ketangkap, barangnya jatuh.'},
 {title:'Balik ke Zona Aman!',text:'Lari lewat gerbang hijau. Penjaga nggak bisa masuk ke sana.'},
 {title:'Kamu Lolos!',text:'Hadiahnya terbuka sendiri. Tekan KOLEKSI buat ambil koinnya.'}
];
function startTutorial(){
  tutActive=true;tutStep=-1;tutMoveStart=playerPos.clone();tutPickupPos=null;
  document.body.classList.add('tut-on');
  $('tutUI').classList.add('on');
  setTutStep(0);
  toast('🎓 Ikuti panah kuningnya, ya!',2600);
}
function setTutStep(n){
  tutStep=n;
  var st=TUT_STEPS[n];if(!st)return;
  $('tutStepLabel').textContent='Tutorial, langkah '+(n+1)+' / '+TUT_STEPS.length;
  $('tutTitle').textContent=st.title;$('tutImg').src=n===3?FX.guard(1):FX.icon(['shoe','lantern','ketupat','','home','giftbox'][n]);
  $('tutText').textContent=st.text;
  var dots=$('tutDots');dots.querySelectorAll('.td').forEach(function(d){d.remove();});
  for(var i=0;i<TUT_STEPS.length;i++){var d=document.createElement('span');d.className='td'+(i<n?' done':(i===n?' cur':''));dots.insertBefore(d,$('tutSkip'));}
  var card=$('tutCard');card.classList.remove('pop');void card.offsetWidth;card.classList.add('pop');
  sfx('open');
}
function endTutorial(skipped){
  tutActive=false;tutStep=-1;
  document.body.classList.remove('tut-on');
  $('tutUI').classList.remove('on');
  tutMarkDone();
  if(skipped){toast('⏭ Oke, tutorialnya dilewati. Selamat main!',2400);showSpeedAlert(9000);}
  else{sfx('fanfare');$('tutDone').classList.add('on');FX.setHuman(FX.stage($('tutStage')),S.outfit);player.userData.rig.celebrate(1.5);}
}
$('tutSkip').addEventListener('click',function(){if(tutActive)endTutorial(true);});
$('btnTutDone').addEventListener('click',function(){$('tutDone').classList.remove('on');ac();sfx('coin');});
function tutNearestItem(){
  var best=null,bd=1e9;
  items.forEach(function(it){if(it.taken)return;var d=Math.hypot(playerPos.x-it.x,playerPos.z-it.z);if(d<bd){bd=d;best=it;}});
  return best;
}
function tutProject(x,y,z){
  camera.updateMatrixWorld();var v=new THREE.Vector3(x,y,z);v.project(camera);
  if(v.z>1)return null;
  return {x:(v.x*.5+.5)*SW,y:(-v.y*.5+.5)*SH};
}
function tutPlace(pt,ringSize){
  var ring=$('tutRing'),arr=$('tutArrow');
  if(!pt){ring.style.display='none';arr.style.display='none';return;}
  var cx=Math.max(50,Math.min(SW-50,pt.x)),cy=Math.max(80,Math.min(SH-170,pt.y));
  ring.style.display='block';arr.style.display='block';
  ring.style.translate=cx.toFixed(1)+'px '+cy.toFixed(1)+'px'; /* translate: tidak menata ulang halaman tiap frame */
  if(ringSize&&ring._s!==ringSize){ring._s=ringSize;ring.style.width=ringSize+'px';ring.style.height=ringSize+'px';ring.style.margin=(-ringSize/2)+'px 0 0 '+(-ringSize/2)+'px';}
  arr.style.translate=cx.toFixed(1)+'px '+(cy-(ringSize?ringSize/2:44)-6).toFixed(1)+'px';
}
function updateTutorialFrame(){
  if(!tutActive||!S.started)return;
  /* --- cek penyelesaian langkah (pemain harus benar-benar beraksi) --- */
  if(tutStep===0){ /* bergerak */
    if(tutMoveStart&&Math.hypot(playerPos.x-tutMoveStart.x,playerPos.z-tutMoveStart.z)>3.2)setTutStep(1);
  }else if(tutStep===1){ /* mendekati item */
    if(S.carrying){tutPickupPos=playerPos.clone();tutGuardAt=Date.now();setTutStep(3);}
    else{var it1=tutNearestItem();if(it1&&Math.hypot(playerPos.x-it1.x,playerPos.z-it1.z)<4.2)setTutStep(2);}
  }else if(tutStep===2){ /* mengambil item */
    if(S.carrying){tutPickupPos=playerPos.clone();tutGuardAt=Date.now();setTutStep(3);}
  }else if(tutStep===3){ /* menghindari penjaga: lari menjauh dari titik ambil */
    if(S.extracted)setTutStep(5);
    else if(!S.carrying)setTutStep(1); /* tertangkap / barang jatuh — ulangi dari item */
    else if((tutPickupPos&&Math.hypot(playerPos.x-tutPickupPos.x,playerPos.z-tutPickupPos.z)>7)||Date.now()-tutGuardAt>6000)setTutStep(4);
  }else if(tutStep===4){ /* membawa ke zona aman */
    if(S.extracted)setTutStep(5);
    else if(!S.carrying)setTutStep(1);
  }else if(tutStep===5){ /* hadiah terbuka otomatis — langkah selesai setelah reward dikoleksi */
    if(!S.extracted&&!$('openModal').classList.contains('open')){endTutorial(false);return;}
  }
  /* --- posisikan panah + ring highlight mengikuti target langkah ini --- */
  if(cam.intro>0){tutPlace(null);return;}
  if(tutStep===0){
    tutPlace(tutProject(playerPos.x,2.1,playerPos.z),150);
  }else if(tutStep===1||tutStep===2){
    var it=tutNearestItem();
    if(it)tutPlace(tutProject(it.x,1.7,it.z),92);else tutPlace(null);
  }else if(tutStep===3){
    var gd=guardianOf(S.carrying?S.carrying.room:1);
    if(gd)tutPlace(tutProject(gd.mesh.position.x,gd.height+.6,gd.mesh.position.z),110);else tutPlace(null);
  }else if(tutStep===4){
    tutPlace(tutProject(0,3.2,BOUND_Z),120);
  }else if(tutStep===5){
    var cb5=$('btnCollect');
    if(cb5&&cb5.style.display!=='none'&&$('openModal').classList.contains('open')){var r5=cb5.getBoundingClientRect();tutPlace({x:r5.left+r5.width/2,y:r5.top+r5.height/2},120);}
    else tutPlace({x:innerWidth/2,y:innerHeight/2},120);
  }
}
/* ============ BOOT ============ */
function boot(){
  try{
    loadProgress();
    buildWorld();
    if(S.secretRevealed){secretGroup.visible=true;secretCover.visible=false;}
    if(S.outfit>0)setOutfit(S.outfit);
    paintSound();
    refreshStands();refreshGates(true);
    FX.fillIcons();$('badgeImg').src=FX.portrait(S.outfit);
    updateHUD();refreshSaveInfo();
    perf.set(0);hangatkan();
    requestAnimationFrame(animate);
    document.body.classList.add('ready');if(window.muatBeres)muatBeres();
    /* ikon, potret, dan adegan buka hadiah disiapkan saat pemain diam, supaya menu langsung terbuka */
    var gerakAt=0;setTimeout(function(){FX.cicil(function(){var n=performance.now();if(S.carrying||S.extracted||caughtFx||jendela.length||Math.hypot(vel.x,vel.z)>.3||Math.hypot(joyVec.x,joyVec.y)>.05)gerakAt=n;return S.started&&n-gerakAt<1500;},
      [function(){V.opening.warm(FX.stage($('openStage')));}]);},120);
  }catch(err){document.body.classList.add('ready');var d=$('err');d.style.display='block';d.textContent='Gagal memuat 3D: '+err.message;if(window.console)console.error(err);}
}
/* beri browser kesempatan menampilkan layar muat dulu sebelum dunia dibangun */
setTimeout(boot,60);
