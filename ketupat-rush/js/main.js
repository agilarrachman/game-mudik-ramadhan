import { AudioManager } from './audio.js';
import { Scene3D, MenuScene } from './scene.js';
import { GameState, GUIDED_ORDER_COUNT } from './game.js';
import { GestureGuide } from './tutorial.js';
import { UI } from './ui.js';
import { LOAD_TIPS, INGREDIENT_MAP } from './data.js';
import { setTurbo, paintFrame, delay } from './food/sched.js';

const urlParams = new URLSearchParams(window.location.search);
function parseForcedTier(value) {
  if (value === 'all') return 3;
  const tier = Number(value);
  return value !== null && value !== '' && Number.isInteger(tier) && tier >= 0 && tier <= 3 ? tier : null;
}

const DEBUG_OPTS = {
  customers4: urlParams.get('debug') === 'customers4',
  orders1234: urlParams.get('debug') === 'orders1234',
  forcedTier: parseForcedTier(urlParams.get('tier')) ?? (urlParams.get('debug') === 'orders1234' ? 3 : null),
};

const SAVE_KEY = 'ketupat_rush_endless_v1';
function loadStats() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || { bestRevenue: 0, bestElapsed: 0 }; }
  catch { return { bestRevenue: 0, bestElapsed: 0 }; }
}
function saveStats(stats) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(stats)); } catch { }
}

const audio = new AudioManager();
const ui = new UI(audio);
let bestStats = loadStats();
let gameState = null;
let scene3D = null;
let guide = null;
let menuScene = null;
let gameLoopId = null;

let startToken = 0;

let dragState = null;

function toNDC(clientX, clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 2 - 1,
    y: -((clientY - rect.top) / rect.height) * 2 + 1,
  };
}

function setTrashState(armed, over) {
  ui.setTrashState(armed, over);
  scene3D?.setTrashState(armed, over);
}

function isOverTrash(clientX, fingerY, liftedY) {
  return !!scene3D && (scene3D.isOverTrash(clientX, fingerY) || scene3D.isOverTrash(clientX, liftedY));
}

function getCustomerMatchState(customerId, plateKey) {
  const customer = gameState?.customers.find(c => c.id === customerId);
  if (!customer) return null;
  const plate = gameState.plates[plateKey] || [];
  const orderSet = new Set(customer.order);
  const plateSet = new Set(plate);
  const isMatch = [...orderSet].every(x => plateSet.has(x)) && [...plateSet].every(x => orderSet.has(x));
  return isMatch ? 'match' : 'mismatch';
}

function bindCanvasPointerEvents(canvas) {
  const cancelActiveDrag = () => {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    ui.setDragging(false);
    setTrashState(false, false);
    scene3D?.clearDragGhost();
    scene3D?.setCustomerHover(null, null);
    ui.setCustomerHoverBubble(null, null);
    if (ds.plateKey) scene3D?.resetPlatePosition(ds.plateKey);
    scene3D?.setActivePlate(gameState?.activePlate || 'a');
  };

  const findServeTarget = (clientX, liftedY, fingerY, plateKey) => {
    return ui.customerAtPoint(clientX, fingerY)
      || ui.customerAtPoint(clientX, liftedY)
      || scene3D.pickCustomerForServe(clientX, liftedY, plateKey)
      || scene3D.pickCustomerForServe(clientX, fingerY, plateKey);
  };

  const onDown = (e) => {
    if (!gameState || gameState.paused || gameState.finished) return;
    canvas.setPointerCapture?.(e.pointerId);
    const { x, y } = toNDC(e.clientX, e.clientY, canvas);
    const isTouch = e.pointerType === 'touch';

    const containerId = scene3D.pickNearestContainerScreen(e.clientX, e.clientY, isTouch ? 68 : 54) || scene3D.pickContainer(x, y);
    if (containerId) {
      dragState = { type: 'food', ingredientId: containerId, startX: e.clientX, startY: e.clientY, moved: false, isTouch };
      const ing = INGREDIENT_MAP[containerId];
      if (ing) document.getElementById('drag-hint').textContent = `${ing.name} — Rp ${ing.price.toLocaleString('id-ID')}`;
      return;
    }

    const plateKey = scene3D.pickPlate(x, y);
    if (plateKey) {
      if (plateKey !== gameState.activePlate) {
        gameState.switchPlate(plateKey);
        scene3D.setActivePlate(plateKey);
        ui.highlightActivePlate(plateKey);
      }
      const itemId = scene3D.pickPlateItem(x, y, plateKey);
      const hasItems = gameState.plates[plateKey].length > 0;
      dragState = {
        type: hasItems ? 'plateOrItem' : 'plate',
        ingredientId: itemId,
        plateKey,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        mode: null,
        isTouch,
      };
      return;
    }

    const custId = scene3D.pickCustomer(x, y);
    if (custId) gameState.selectCustomer(custId);
  };

  const onMove = (e) => {
    if (!gameState || gameState.paused || gameState.finished) return;
    const { x, y } = toNDC(e.clientX, e.clientY, canvas);
    if (!dragState) {
      scene3D.setHoveredContainer(scene3D.pickNearestContainerScreen(e.clientX, e.clientY, 52));
      return;
    }
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) >= 6) {
      dragState.moved = true;
      scene3D.setHoveredContainer(null);
      ui.setDragging(true);
      if (dragState.type === 'plateOrItem') {
        dragState.mode = (dragState.ingredientId && dx > 20 && dy > -10) ? 'removeItem' : 'servePlate';
      }
    }
    if (!dragState.moved) return;

    const effY = dragState.isTouch ? e.clientY - 56 : e.clientY;
    const effNDC = toNDC(e.clientX, effY, canvas);

    if (dragState.type === 'food') {
      const worldPt = scene3D.raycastCounterPlane(effNDC.x, effNDC.y);
      const snap = scene3D.getPlateSnapTarget(e.clientX, effY, worldPt, 80);
      scene3D.showDragGhost(dragState.ingredientId, snap ? snap.worldPt : worldPt);
      scene3D.setPlateDropHighlight('a', snap?.plateKey === 'a');
      scene3D.setPlateDropHighlight('b', snap?.plateKey === 'b');
    } else if (dragState.mode === 'removeItem') {
      const worldPt = scene3D.raycastCounterPlane(effNDC.x, effNDC.y);
      scene3D.showDragGhost(dragState.ingredientId, worldPt);
      setTrashState(true, isOverTrash(e.clientX, e.clientY, effY));
    } else if (dragState.mode === 'servePlate' || dragState.type === 'plate') {
      const worldPt = scene3D.raycastServePlane(effNDC.x, effNDC.y);
      scene3D.setPlateDragPosition(dragState.plateKey, worldPt);
      const hasItems = gameState.plates[dragState.plateKey].length > 0;
      const overTrash = hasItems && isOverTrash(e.clientX, e.clientY, effY);
      setTrashState(hasItems, overTrash);
      const hoverCust = overTrash ? null : findServeTarget(e.clientX, effY, e.clientY, dragState.plateKey);
      const matchState = hoverCust ? getCustomerMatchState(hoverCust, dragState.plateKey) : null;
      scene3D.setCustomerHover(hoverCust, matchState);
      ui.setCustomerHoverBubble(hoverCust, matchState);
    }
  };

  const onUp = (e) => {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    ui.setDragging(false);
    setTrashState(false, false);

    if (!gameState || gameState.paused || gameState.finished) {
      scene3D.clearDragGhost();
      scene3D.setCustomerHover(null, null);
      ui.setCustomerHoverBubble(null, null);
      if (ds.plateKey) scene3D.resetPlatePosition(ds.plateKey);
      return;
    }

    const { x, y } = toNDC(e.clientX, e.clientY, canvas);
    const effY = ds.isTouch ? e.clientY - 56 : e.clientY;
    const effNDC = toNDC(e.clientX, effY, canvas);

    if (ds.type === 'food') {
      scene3D.clearDragGhost();
      scene3D.setActivePlate(gameState.activePlate);
      if (!ds.moved) {
        gameState.addIngredient(ds.ingredientId, gameState.activePlate);
      } else {
        const worldPt = scene3D.raycastCounterPlane(effNDC.x, effNDC.y);
        const snap = scene3D.getPlateSnapTarget(e.clientX, effY, worldPt, 80);
        if (snap) gameState.addIngredient(ds.ingredientId, snap.plateKey);
      }
    } else if (ds.mode === 'removeItem') {
      scene3D.clearDragGhost();
      const worldPt = scene3D.raycastCounterPlane(effNDC.x, effNDC.y);
      const snap = scene3D.getPlateSnapTarget(e.clientX, effY, worldPt, 80);
      if (isOverTrash(e.clientX, e.clientY, effY) || snap?.plateKey !== ds.plateKey) {
        gameState.removeIngredient(ds.ingredientId, ds.plateKey);
      }
    } else if (ds.type === 'plateOrItem' || ds.type === 'plate') {
      scene3D.setCustomerHover(null, null);
      ui.setCustomerHoverBubble(null, null);
      scene3D.resetPlatePosition(ds.plateKey);

      if (!ds.moved) {
        if (ds.ingredientId) gameState.removeIngredient(ds.ingredientId, ds.plateKey);
      } else if (gameState.plates[ds.plateKey].length > 0
        && isOverTrash(e.clientX, e.clientY, effY)) {
        gameState.discardPlate(ds.plateKey);
      } else {
        const custId = findServeTarget(e.clientX, effY, e.clientY, ds.plateKey);
        if (custId && gameState.plates[ds.plateKey].length > 0) {
          gameState.serve(custId, ds.plateKey);
        }
      }
    }
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', cancelActiveDrag);
  window.addEventListener('blur', cancelActiveDrag);

  return () => {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', cancelActiveDrag);
    window.removeEventListener('blur', cancelActiveDrag);
  };
}

let unbindPointer = null;

async function init() {
  ui.onPlay = () => {
    audio.init();
    audio.resume();
    audio.startMusic();
    startGame();
  };
  ui.onPause = () => { gameState?.pause(); audio.stopMusic(); };
  ui.onResume = () => { gameState?.resume(); audio.startMusic(); };
  ui.onRestart = () => startGame();
  ui.onQuitToMenu = () => { stopGame(); goToMenu(); };
  ui.onClearPlate = (key) => gameState?.clearPlate(key);
  ui.onSwitchPlate = (key) => {
    gameState?.switchPlate(key);
    scene3D?.setActivePlate(key);
    ui.highlightActivePlate(key);
  };
  ui.onSelectCustomer = (id) => gameState?.selectCustomer(id);

  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', () => { ui.checkOrientation(); ui.markLayoutDirty(); });
  ui.checkOrientation();

  try {
    if (screen.orientation?.lock) await screen.orientation.lock('portrait').catch(() => { });
  } catch { }

  goToMenu();
  window.__APP_READY__ = true;
}

function goToMenu() {
  stopGame({ resetMusic: true });
  ui.showScreen('menu');
  ui.updateMenuStats(bestStats.bestRevenue, bestStats.bestElapsed);
  const menuCanvas = document.getElementById('menu-canvas');
  if (menuCanvas && !menuScene) {
    const scene = new MenuScene(menuCanvas);
    menuScene = scene;

    requestAnimationFrame(() => setTimeout(() => {
      if (menuScene === scene) scene.init();
    }, 150));
  }
  audio.startMusic();
}

async function startGame() {
  stopGame({ keepMusic: true });
  audio.startMusic();
  if (menuScene) { menuScene.destroy(); menuScene = null; }
  const token = ++startToken;

  ui.showScreen('game');
  ui.clearGameUI();
  ui.showLoading();
  setTurbo(true);

  const canvas = document.getElementById('game-canvas');
  const sceneForThisStart = new Scene3D(canvas);
  scene3D = sceneForThisStart;
  window.__SCENE3D__ = scene3D;
  scene3D.onContextRestoredCallback = (thumbs) => ui.setThumbnails(thumbs);

  let thumbnails;
  try {
    thumbnails = await sceneForThisStart.init((p) => { if (token === startToken) ui.setLoadingProgress(p); });
  } catch (err) {
    console.error('[startGame] gagal memuat aset:', err);
    if (token !== startToken) return;
    setTurbo(false);
    ui.hideLoading();
    stopGame();
    goToMenu();
    ui.showToast('Gagal memuat game. Coba lagi.', 'error');
    return;
  }
  if (token !== startToken || scene3D !== sceneForThisStart) return;
  setTurbo(false);
  ui.setThumbnails(thumbnails);

  unbindPointer = bindCanvasPointerEvents(canvas);

  const guidedOrders = ui.hintsEnabled && !DEBUG_OPTS.customers4 && !DEBUG_OPTS.orders1234 ? GUIDED_ORDER_COUNT : 0;
  gameState = new GameState(audio, onGameEvent, { ...DEBUG_OPTS, guidedOrders });
  guide = new GestureGuide(gameState, scene3D, canvas);
  scene3D.setUnlockedTier(gameState.diff.unlockTier, gameState.diff.plateBUnlocked);
  scene3D.setActivePlate('a');
  ui.initMenuCatalog(gameState.diff.unlockTier);

  ui.setLoadingProgress(1);
  await delay(220);
  await paintFrame();
  if (token !== startToken || scene3D !== sceneForThisStart) return;
  ui.hideLoading();

  gameState.start();
  audio.startMusic();

  function loop(now) {
    gameLoopId = requestAnimationFrame(loop);
    if (!gameState) return;
    gameState.tick(now);

    if (gameState.comboStreak >= 2) {
      const ratio = 1 - gameState.comboElapsedMs / gameState.comboWindowMs;
      ui.updateCombo(gameState.comboStreak, ratio);
    } else {
      ui.updateCombo(0, 0);
    }

    ui.updateBubblePositions(scene3D);
    ui.updateTrashLabel(scene3D);
    guide?.update();
    for (const c of gameState.customers) {
      if (c.state === 'WAITING' || c.state === 'IMPATIENT') {
        ui.updateCustomerPatience(c.id, c.patienceLeft / c.patienceMax);
      }
    }
  }
  gameLoopId = requestAnimationFrame(loop);
}

function stopGame({ keepMusic = false, resetMusic = false } = {}) {
  startToken++;
  setTurbo(false);
  ui.hideLoading();
  if (gameLoopId) { cancelAnimationFrame(gameLoopId); gameLoopId = null; }
  if (unbindPointer) { unbindPointer(); unbindPointer = null; }
  if (guide) { guide.destroy(); guide = null; }
  if (gameState) { gameState.destroy(); gameState = null; }
  if (scene3D) { scene3D.destroy(); scene3D = null; }
  dragState = null;
  if (!keepMusic) audio.stopMusic({ reset: resetMusic });
}

function onGameEvent(event, data) {
  if (!gameState || !scene3D) return;

  switch (event) {
    case 'tick':
      ui.updateHUD(gameState.revenue, data.elapsed, gameState.lost, gameState.lostLimit, data.diff.dayNumber);
      break;

    case 'difficulty_step':
      scene3D.setUnlockedTier(data.diff.unlockTier, data.diff.plateBUnlocked);
      ui.updateMenuTier(data.diff.unlockTier);
      if (data.newPlateB) {
        ui.setPlateBUnlocked(true);
        ui.showToast('Piring B Terbuka!', 'success');
      }
      if (data.newDay && data.newTier) ui.showToast(`Hari ke-${data.diff.dayNumber} Dimulai! Menu baru terbuka`, 'success');
      else if (data.newDay) ui.showToast(`Hari ke-${data.diff.dayNumber} Dimulai!`, 'info');
      else if (data.newTier) ui.showToast('Menu Baru Terbuka!', 'info');
      break;

    case 'customer_spawn': {
      const c = data.customer;
      scene3D.addCustomerMesh(c.id, c.archetypeId, c.slotIdx);
      ui.spawnCustomerBubble(c);
      break;
    }

    case 'customer_impatient':
      scene3D.setCustomerMood(data.customerId, 'impatient');
      break;

    case 'customer_leave':
      scene3D.setCustomerMood(data.customerId, 'angry');
      ui.showToast(`Pelanggan pergi! (${data.lostCount}/${gameState.lostLimit})`, 'error');
      break;

    case 'customer_removed':
      scene3D.removeCustomerMesh(data.customerId);
      ui.removeCustomerBubble(data.customerId);
      if (gameState.selectedCustomer === data.customerId) {
        gameState.selectedCustomer = null;
        ui.selectCustomerUI(null);
      }
      break;

    case 'customer_selected':
      ui.selectCustomerUI(data.customerId);
      if (data.customerId) {
        ui.updateCustomerBubbleMatches(data.customerId, gameState.plates[gameState.activePlate]);
      }
      break;

    case 'ingredient_added':
    case 'ingredient_removed':
    case 'plate_cleared':
      scene3D.syncPlateItems(data.plate, gameState.plates[data.plate]);
      if (gameState.selectedCustomer) {
        ui.updateCustomerBubbleMatches(gameState.selectedCustomer, gameState.plates[gameState.activePlate]);
      }
      break;

    case 'plate_discarded': {
      scene3D.syncPlateItems(data.plate, []);
      if (gameState.selectedCustomer) {
        ui.updateCustomerBubbleMatches(gameState.selectedCustomer, gameState.plates[gameState.activePlate]);
      }
      ui.showToast(`Makanan terbuang! -Rp ${data.paid.toLocaleString('id-ID')}`, 'error');
      const trashPos = scene3D.getTrashClientPos();
      if (trashPos) ui.showMoneyFly(`-Rp ${data.paid.toLocaleString('id-ID')}`, trashPos.x - 30, trashPos.y - 50);
      break;
    }

    case 'plate_switched':
      scene3D.setActivePlate(data.plate);
      ui.highlightActivePlate(data.plate);
      break;

    case 'serve_correct':
      scene3D.setCustomerMood(data.customerId, 'happy');
      scene3D.syncPlateItems(data.plate, []);
      ui.showToast(`Tepat! +Rp ${data.payment.toLocaleString('id-ID')}`, 'success');
      {
        const r = ui.customerBubbles.get(data.customerId)?.getBoundingClientRect();
        if (r) ui.showMoneyFly(`+Rp ${data.payment.toLocaleString('id-ID')}`, r.left + r.width / 2 - 30, r.bottom + 4);
      }
      break;

    case 'serve_wrong':
      scene3D.setCustomerMood(data.customerId, 'angry');
      ui.highlightWrongBubble(data.customerId, data.missing);
      ui.showToast('Pesanan belum sesuai!', 'error');
      break;

    case 'serve_empty':
      ui.showToast('Piring masih kosong!', 'info');
      break;

    case 'rush_wave':
      ui.showToast(`Jam Ramai! ${data.count} pelanggan datang!`, 'info');
      break;

    case 'combo_reset':
      ui.updateCombo(0, 0);
      break;

    case 'removal_fee':
      ui.showToast(`Biaya ganti: Rp ${data.fee.toLocaleString('id-ID')}`, 'info');
      break;

    case 'vip_bonus':
      ui.showToast(`Bonus VIP! +Rp ${data.bonus.toLocaleString('id-ID')}`, 'success');
      break;

    case 'game_over': {
      cancelAnimationFrame(gameLoopId);
      gameLoopId = null;
      guide?.destroy();
      guide = null;
      audio.stopMusic();
      if (data.revenue > bestStats.bestRevenue) bestStats.bestRevenue = data.revenue;
      if (data.elapsed > bestStats.bestElapsed) bestStats.bestElapsed = data.elapsed;
      saveStats(bestStats);
      ui.showGameOver(data, bestStats.bestRevenue);
      break;
    }
  }
}

function onKey(e) {
  if (!gameState || gameState.finished) return;
  switch (e.key) {
    case ' ': case 'Enter': e.preventDefault(); gameState.serve(); break;
    case 'Escape': case 'p': case 'P':
      if (gameState.paused) { gameState.resume(); audio.startMusic(); ui.hideOverlay('pause'); }
      else { gameState.pause(); audio.stopMusic(); ui.showOverlay('pause'); }
      break;
    case 'c': case 'C': gameState.clearPlate(); break;
    case 'Tab':
      e.preventDefault();
      if (gameState.diff.plateBUnlocked) {
        const other = gameState.activePlate === 'a' ? 'b' : 'a';
        gameState.switchPlate(other);
      }
      break;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameState && !gameState.paused && !gameState.finished) {
    dragState = null;
    ui.setDragging(false);
    scene3D?.clearDragGhost();
    gameState.pause();
    audio.stopMusic();
    ui.showOverlay('pause');
  }
});

init();