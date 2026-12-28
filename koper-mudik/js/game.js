"use strict";
/* ============ ITEM ART — uploaded PNG assets, illustration only, no text on pieces ============
   5 chains x 4 levels. Index 0..3 = Level 1..4. Transparent PNGs shown whole
   with object-fit:contain inside the board cell. (Unchanged merge assets.) */
var ART = {
bedug:[
 '<img src="assets/bedug_01.png" alt="Bedug tingkat 1" draggable="false">',
 '<img src="assets/bedug_02.png" alt="Bedug tingkat 2" draggable="false">',
 '<img src="assets/bedug_03.png" alt="Bedug tingkat 3" draggable="false">',
 '<img src="assets/bedug_04.png" alt="Bedug tingkat 4" draggable="false">'
],
ketupat:[
 '<img src="assets/ketupat_01.png" alt="Ketupat tingkat 1" draggable="false">',
 '<img src="assets/ketupat_02.png" alt="Ketupat tingkat 2" draggable="false">',
 '<img src="assets/ketupat_03.png" alt="Ketupat tingkat 3" draggable="false">',
 '<img src="assets/ketupat_04.png" alt="Ketupat tingkat 4" draggable="false">'
],
vehicle:[
 '<img src="assets/mobil_mudik_01.png" alt="Mobil Mudik tingkat 1" draggable="false">',
 '<img src="assets/mobil_mudik_02.png" alt="Mobil Mudik tingkat 2" draggable="false">',
 '<img src="assets/mobil_mudik_03.png" alt="Mobil Mudik tingkat 3" draggable="false">',
 '<img src="assets/mobil_mudik_04.png" alt="Mobil Mudik tingkat 4" draggable="false">'
],
outfit:[
 '<img src="assets/outfit_lebaran_01.png" alt="Baju Lebaran tingkat 1" draggable="false">',
 '<img src="assets/outfit_lebaran_02.png" alt="Baju Lebaran tingkat 2" draggable="false">',
 '<img src="assets/outfit_lebaran_03.png" alt="Baju Lebaran tingkat 3" draggable="false">',
 '<img src="assets/outfit_lebaran_04.png" alt="Baju Lebaran tingkat 4" draggable="false">'
],
cookies:[
 '<img src="assets/kue_lebaran_01.png" alt="Kue Lebaran tingkat 1" draggable="false">',
 '<img src="assets/kue_lebaran_02.png" alt="Kue Lebaran tingkat 2" draggable="false">',
 '<img src="assets/kue_lebaran_03.png" alt="Kue Lebaran tingkat 3" draggable="false">',
 '<img src="assets/kue_lebaran_04.png" alt="Kue Lebaran tingkat 4" draggable="false">'
]
};
var COIN_IMG = '<img src="assets/ui-coin.png" alt="" draggable="false">';
var SUITCASE_IMG = '<img id="suitcaseArt" src="assets/ui-suitcase.png" alt="Koper Mudik Lebaran hijau" draggable="false">';

var CHAINS = [
  {id:'bedug',   name:'Bedug'},
  {id:'ketupat', name:'Ketupat'},
  {id:'vehicle', name:'Mobil Mudik'},
  {id:'outfit',  name:'Baju Lebaran'},
  {id:'cookies', name:'Kue Lebaran'}
];
var COIN_PER_TAP = 10, MAX_TAPS = 5, NCELL = 12;
var MERGE_SCORE = [0, 10, 25, 50]; /* score for creating lvl 1..3 (index = new lvl) */

/* ============ STATE ============ */
var uid = 1;
var state;
function freshState(){
  return { coins:0, score:0, merges:0, finalsMade:0, board:new Array(NCELL).fill(null), over:false };
}
state = freshState();

/* ============ SOUND (WebAudio, no files) ============ */
var soundOn = true, actx = null;
function beep(freq, dur, type, vol, when){
  if(!soundOn) return;
  try{
    if(!actx) actx = new (window.AudioContext||window.webkitAudioContext)();
    if(actx.state==='suspended') actx.resume();
    var t = actx.currentTime + (when||0);
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type||'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol||.12, t); g.gain.exponentialRampToValueAtTime(.001, t+dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t+dur);
  }catch(e){}
}
var sfx = {
  pop:  function(){ beep(520,.09,'sine',.12); beep(780,.08,'sine',.08,.04); },
  merge:function(){ beep(523,.1,'triangle',.14); beep(659,.1,'triangle',.14,.07); beep(880,.16,'triangle',.14,.14); },
  coin: function(){ beep(1180,.07,'square',.06); beep(1560,.12,'square',.06,.06); },
  final:function(){ [523,659,784,1046].forEach(function(f,i){ beep(f,.14,'triangle',.12,i*.08); }); },
  over: function(){ [440,349,293,220].forEach(function(f,i){ beep(f,.2,'sine',.12,i*.16); }); }
};

/* ============ DOM ============ */
var boardEl = document.getElementById('board');
var ghost = document.getElementById('dragGhost');
document.getElementById('suitcaseBtn').innerHTML = SUITCASE_IMG;
var toastTimer = null;
function toast(msg){
  var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(function(){ t.classList.remove('show'); }, 2400);
}
(function(){ var sky=document.getElementById('sky'); for(var i=0;i<20;i++){ var s=document.createElement('span'); s.className='star'; s.textContent='✦'; s.style.left=(Math.random()*97)+'%'; s.style.top=(Math.random()*44)+'%'; s.style.animationDelay=(Math.random()*2.5)+'s'; s.style.fontSize=(9+Math.random()*10)+'px'; sky.appendChild(s);} })();

/* guide */
(function(){
  var body = document.getElementById('guideBody');
  CHAINS.forEach(function(ch){
    var row = document.createElement('div'); row.className='chain-row';
    var html = '<span class="cr-name">'+ch.name+'</span>';
    for(var l=0;l<4;l++){ html += '<span class="cr-item">'+ART[ch.id][l]+'</span>' + (l<3?'<span class="arr">▶</span>':''); }
    row.innerHTML = html; body.appendChild(row);
  });
})();

/* ============ RENDER ============ */
function renderBoard(popUid, mergeUid){
  boardEl.innerHTML = '';
  var filled = 0;
  for(var i=0;i<NCELL;i++){
    (function(idx){
      var it = state.board[idx]; if(it) filled++;
      var cell = document.createElement('div');
      cell.className = 'cell' + (it?' filled':'') + (it && it.lvl===3 ? ' final':'');
      cell.dataset.idx = idx;
      if(it){
        var art = document.createElement('span'); art.className='item-art'; art.innerHTML = ART[it.chain][it.lvl];
        cell.appendChild(art);
        if(it.lvl===3){
          var dots = document.createElement('span'); dots.className='tap-dots';
          for(var d=0;d<MAX_TAPS;d++){ var dot=document.createElement('i'); if(d < MAX_TAPS - it.taps) dot.className='on'; dots.appendChild(dot); }
          cell.appendChild(dots);
        }
        if(popUid && it.uid===popUid) cell.classList.add('pop');
        if(mergeUid && it.uid===mergeUid){ cell.classList.add('merge-fx');
          setTimeout(function(){ cell.classList.remove('merge-fx'); }, 460); }
      }
      boardEl.appendChild(cell);
    })(i);
  }
  document.getElementById('filledVal').textContent = filled;
}
function renderHUD(){
  document.getElementById('coinVal').textContent = state.coins.toLocaleString('id-ID');
  document.getElementById('scoreVal').textContent = state.score.toLocaleString('id-ID');
}
function renderAll(popUid, mergeUid){ renderBoard(popUid, mergeUid); renderHUD(); }

function sparksAt(cellIdx, chars){
  var cell = boardEl.children[cellIdx]; if(!cell) return;
  var br = boardEl.getBoundingClientRect(), cr = cell.getBoundingClientRect();
  var cx = cr.left-br.left+cr.width/2, cy = cr.top-br.top+cr.height/2;
  (chars||['✨','⭐','💛','🌙']).forEach(function(ch,i){
    var s=document.createElement('span'); s.className='spark'; s.textContent=ch;
    s.style.left=cx+'px'; s.style.top=cy+'px';
    var ang=(i/4)*Math.PI*2+Math.random()*.6;
    s.style.setProperty('--dx', Math.cos(ang)*(36+Math.random()*22)+'px');
    s.style.setProperty('--dy', Math.sin(ang)*(36+Math.random()*22)+'px');
    boardEl.appendChild(s); setTimeout(function(){ s.remove(); }, 750);
  });
}

/* ============ GAME LOGIC (unchanged) ============ */
function emptyCells(){ var r=[]; for(var i=0;i<NCELL;i++) if(!state.board[i]) r.push(i); return r; }
function hasPossibleMerge(){
  var seen = {};
  for(var i=0;i<NCELL;i++){
    var it = state.board[i]; if(!it) continue;
    if(it.lvl>=3) continue; /* final items cannot be merged any further, so they don't count as a possible merge */
    var k = it.chain+':'+it.lvl;
    if(seen[k]) return true;
    seen[k] = true;
  }
  return false;
}
function checkGameOver(){
  if(state.over) return;
  if(emptyCells().length===0 && !hasPossibleMerge()){
    state.over = true;
    sfx.over();
    document.getElementById('goScore').textContent = state.score.toLocaleString('id-ID');
    document.getElementById('goCoins').textContent = state.coins.toLocaleString('id-ID');
    setTimeout(function(){ document.getElementById('ovOver').classList.add('show'); }, 450);
  }
}
function openSuitcase(){
  if(state.over) return;
  var emp = emptyCells();
  if(!emp.length){ toast('😮 Papan penuh! Gabungkan item atau panen item emas dulu ya.'); return; }
  var btn = document.getElementById('suitcaseBtn');
  btn.classList.remove('opening'); void btn.offsetWidth; btn.classList.add('opening');
  var ch = CHAINS[Math.floor(Math.random()*CHAINS.length)];
  var it = { uid: uid++, chain: ch.id, lvl: 0, taps: 0 };
  var idx = emp[Math.floor(Math.random()*emp.length)];
  state.board[idx] = it;
  sfx.pop();
  renderAll(it.uid);
  sparksAt(idx, ['✨','🎉','⭐']);
  document.getElementById('suitDesc').textContent = 'Bahan baru masuk papan!';
  checkGameOver();
}
function doMerge(srcIdx, dstIdx){
  var a = state.board[srcIdx];
  var next = { uid: uid++, chain: a.chain, lvl: a.lvl+1, taps: 0 };
  state.board[srcIdx] = null; state.board[dstIdx] = next;
  state.merges++;
  state.score += MERGE_SCORE[next.lvl];
  if(next.lvl===3){ state.finalsMade++; state.score += 40; }
  renderAll(null, next.uid);
  sparksAt(dstIdx, next.lvl===3 ? ['🎉','✨','⭐','🌙','💛'] : ['✨','⭐','💛']);
  if(next.lvl===3){ sfx.final(); toast('🎉 Item lengkap! Ketuk 5× untuk memanen koin 🪙'); }
  else sfx.merge();
  checkGameOver();
}
function tapFinal(idx){
  var it = state.board[idx]; if(!it || it.lvl!==3) return;
  it.taps++;
  state.coins += COIN_PER_TAP;
  state.score += 5;
  sfx.coin();
  /* coin burst flying up toward the HUD */
  var cell = boardEl.children[idx];
  if(cell){
    cell.classList.remove('wobble'); void cell.offsetWidth; cell.classList.add('wobble');
    var br = boardEl.getBoundingClientRect(), cr = cell.getBoundingClientRect();
    for(var c=0;c<3;c++){
      var f = document.createElement('span'); f.className='float-coin'; f.innerHTML = COIN_IMG;
      var sz = 24+Math.random()*8;
      f.style.width = sz+'px'; f.style.height = sz+'px';
      f.style.left = (cr.left-br.left+cr.width/2-sz/2+(Math.random()*36-18))+'px';
      f.style.top = (cr.top-br.top+6)+'px';
      f.style.setProperty('--mx', (Math.random()*44-22)+'px');
      f.style.setProperty('--fx', (Math.random()*30-15)+'px');
      f.style.setProperty('--fy', (-(cr.top-br.top)-70)+'px');
      f.style.animationDelay = (c*0.07)+'s';
      boardEl.appendChild(f); setTimeout(function(el){ return function(){ el.remove(); }; }(f), 1150);
    }
    var plus = document.createElement('span'); plus.className='plus-label'; plus.textContent = '+'+COIN_PER_TAP+' 🪙';
    plus.style.left = (cr.left-br.left+cr.width/2-20)+'px'; plus.style.top = (cr.top-br.top-8)+'px';
    boardEl.appendChild(plus); setTimeout(function(){ plus.remove(); }, 900);
    sparksAt(idx, ['✦','💛','✦']);
  }
  if(it.taps >= MAX_TAPS){
    var cellEl = boardEl.children[idx];
    if(cellEl) cellEl.classList.add('vanish');
    setTimeout(function(){
      if(state.board[idx]===it) state.board[idx] = null;
      renderAll(); checkGameOver();
    }, 360);
    renderHUD();
    toast('✨ Item selesai dipanen! Slot kosong lagi.');
  } else {
    renderAll(); renderHUD();
    /* re-apply wobble after re-render */
    var nc = boardEl.children[idx]; if(nc){ nc.classList.add('wobble'); }
  }
}

/* ============ DRAG & TAP (unchanged) ============ */
var drag = null;
function sameItem(a,b){ return a && b && a.chain===b.chain && a.lvl===b.lvl; }
function cellFromPoint(x,y){
  var els = document.elementsFromPoint(x,y);
  for(var i=0;i<els.length;i++){ if(els[i].classList && els[i].classList.contains('cell')) return parseInt(els[i].dataset.idx,10); }
  return -1;
}
boardEl.addEventListener('pointerdown', function(ev){
  if(state.over) return;
  var cellEl = ev.target.closest('.cell'); if(!cellEl) return;
  var idx = parseInt(cellEl.dataset.idx,10);
  if(!state.board[idx]) return;
  drag = { idx: idx, startX: ev.clientX, startY: ev.clientY, moved:false };
  try{ boardEl.setPointerCapture(ev.pointerId); }catch(e){}
});
boardEl.addEventListener('pointermove', function(ev){
  if(!drag) return;
  var dx = ev.clientX-drag.startX, dy = ev.clientY-drag.startY;
  if(!drag.moved && Math.hypot(dx,dy) > 9){
    drag.moved = true;
    var it = state.board[drag.idx];
    ghost.innerHTML = ART[it.chain][it.lvl];
    ghost.style.display = 'block';
  }
  if(drag.moved){
    ghost.style.left = ev.clientX+'px'; ghost.style.top = ev.clientY+'px';
    var t = cellFromPoint(ev.clientX, ev.clientY);
    Array.prototype.forEach.call(boardEl.children, function(c,i){
      c.classList.remove('drop-ok','drop-bad');
      if(t===i && i!==drag.idx){
        var a = state.board[drag.idx], b = state.board[i];
        var ok = !b || (sameItem(a,b) && a.lvl < 3);
        c.classList.add(ok?'drop-ok':'drop-bad');
      }
    });
  }
});
boardEl.addEventListener('pointerup', function(ev){
  if(!drag) return;
  var d = drag; drag = null;
  ghost.style.display = 'none';
  Array.prototype.forEach.call(boardEl.children, function(c){ c.classList.remove('drop-ok','drop-bad'); });
  var srcIt = state.board[d.idx]; if(!srcIt) return;
  if(!d.moved){
    if(srcIt.lvl===3) tapFinal(d.idx);
    return;
  }
  var dst = cellFromPoint(ev.clientX, ev.clientY);
  if(dst<0 || dst===d.idx){ renderAll(); return; }
  var dstIt = state.board[dst];
  if(!dstIt){ state.board[dst] = srcIt; state.board[d.idx] = null; renderAll(srcIt.uid); return; }
  if(sameItem(srcIt, dstIt) && srcIt.lvl < 3){ doMerge(d.idx, dst); return; }
  /* swap */
  state.board[dst] = srcIt; state.board[d.idx] = dstIt; renderAll();
  checkGameOver();
});
boardEl.addEventListener('pointercancel', function(){ drag=null; ghost.style.display='none'; renderAll(); });

/* ============ SCREENS: home <-> board ============ */
var started = false;
function startGame(){
  started = true;
  document.getElementById('screenHome').hidden = true;
  document.getElementById('screenGame').hidden = false;
  window.scrollTo(0,0);
  renderAll();
  sfx.pop();
}
function goHome(){
  document.getElementById('screenGame').hidden = true;
  document.getElementById('screenHome').hidden = false;
  window.scrollTo(0,0);
  sfx.pop();
}
document.getElementById('btnStart').addEventListener('click', startGame);
document.getElementById('btnHome').addEventListener('click', goHome);

/* ============ BUTTONS / OVERLAYS ============ */
document.getElementById('openBtn').addEventListener('click', openSuitcase);
document.getElementById('suitcaseBtn').addEventListener('click', openSuitcase);
document.getElementById('btnSound').addEventListener('click', function(){
  soundOn = !soundOn;
  this.classList.toggle('muted', !soundOn);
  if(soundOn) sfx.pop();
  toast(soundOn ? '🔊 Suara menyala' : '🔇 Suara mati');
});
function openOv(id){ document.getElementById(id).classList.add('show'); }
function closeOv(id){ document.getElementById(id).classList.remove('show'); }
document.getElementById('btnRestart').addEventListener('click', function(){ openOv('ovRestart'); });
document.getElementById('btnGuide').addEventListener('click', function(){ openOv('ovGuide'); });
document.getElementById('btnHow').addEventListener('click', function(){ openOv('ovGuide'); });
document.getElementById('guideStartBtn').addEventListener('click', function(){
  closeOv('ovGuide');
  if(!started) startGame();
});
function restart(){
  state = freshState(); uid = 1;
  seedBoard();
  closeOv('ovRestart'); closeOv('ovOver');
  document.getElementById('suitDesc').textContent = 'Ketuk untuk bahan acak!';
  renderAll();
  toast('🌙 Permainan baru dimulai! Selamat menggabungkan!');
}
document.getElementById('btnRestartYes').addEventListener('click', restart);
document.getElementById('btnPlayAgain').addEventListener('click', restart);
document.getElementById('btnGoHome').addEventListener('click', function(){ closeOv('ovOver'); goHome(); });
Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function(b){
  b.addEventListener('click', function(){ closeOv(b.dataset.close); });
});
Array.prototype.forEach.call(document.querySelectorAll('.overlay'), function(ov){
  ov.addEventListener('click', function(ev){ if(ev.target===ov && ov.id!=='ovOver') ov.classList.remove('show'); });
});

/* ============ INIT — two starter pairs so the first merge is one drag away ============ */
function seedBoard(){
  var starters = [
    { chain:'ketupat', spot:0 }, { chain:'ketupat', spot:1 },
    { chain:'bedug', spot:3 },   { chain:'bedug', spot:4 }
  ];
  starters.forEach(function(s){ state.board[s.spot] = { uid: uid++, chain: s.chain, lvl: 0, taps: 0 }; });
}
seedBoard();
renderAll();
