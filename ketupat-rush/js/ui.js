import { INGREDIENTS, INGREDIENT_MAP, LOAD_TIPS } from './data.js';
import { getFallbackThumb } from './foods3d.js';

const BUBBLE_HEAD_GAP = 14;
const BUBBLE_MIN_TOP = 72;
const BUBBLE_MIN_SCALE = 0.75;
const BUBBLE_TABLE_GAP = 8;
const PLATE_PRICE_OFFSET_Y = 120;
const PLATE_PRICE_MIN_Y = 56;

function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export class UI {
  constructor(audio) {
    this.audio = audio;
    this.currentScreen = 'loading';
    this.thumbnails = {};
    this.customerBubbles = new Map();
    this.unlockTier = 0;
    this.hintsEnabled = true;
    this._hud = {};
    this._railDirty = true;
    this._railFrame = 0;
    this._bubbleRects = new Map();
    this._hoverBubbleKey = '';
    this._combo = { streak: -1, ratio: -1 };
    this._trashLabel = null;
    this._trashLabelKey = '';
    this._trashLabelWidth = 0;
    this._trashLabelHeight = 0;

    this.onTapStart = null;
    this.onPlay = null;
    this.onClearPlate = null;
    this.onSwitchPlate = null;
    this.onSelectCustomer = null;
    this.onPause = null;
    this.onResume = null;
    this.onRestart = null;
    this.onQuitToMenu = null;

    this._bindButtons();
  }

  setThumbnails(thumbnails) { this.thumbnails = thumbnails || {}; }

  showScreen(id) {
    document.querySelectorAll('.screen').forEach(el => {
      el.classList.toggle('active', el.id === `screen-${id}`);
    });
    this.currentScreen = id;
  }

  showOverlay(id) { document.getElementById(`screen-${id}`)?.classList.add('active'); }
  hideOverlay(id) { document.getElementById(`screen-${id}`)?.classList.remove('active'); }

  updateLoading(pct, tip) {
    const fill = document.getElementById('loading-fill');
    const tipEl = document.getElementById('loading-tip');
    if (fill) fill.style.width = `${pct * 100}%`;
    if (tip && tipEl) tipEl.textContent = tip;
  }

  showLoading() {
    this.setLoadingProgress(0);
    document.getElementById('screen-loading')?.classList.add('active');
  }

  hideLoading() { document.getElementById('screen-loading')?.classList.remove('active'); }

  setLoadingProgress(p) {
    const pct = Math.max(0, Math.min(1, p));
    const tip = LOAD_TIPS[Math.min(LOAD_TIPS.length - 1, Math.floor(pct * LOAD_TIPS.length))];
    this.updateLoading(pct, tip);
    document.getElementById('loading-bar')?.setAttribute('aria-valuenow', String(Math.round(pct * 100)));
  }

  showStartButton() { document.getElementById('btn-tap-start')?.classList.remove('hidden'); }

  updateMenuStats(bestMoney, bestTimeMs) {
    const m = document.getElementById('best-money');
    const t = document.getElementById('best-time');
    if (m) m.textContent = (bestMoney || 0).toLocaleString('id-ID');
    if (t) t.textContent = formatTime(bestTimeMs || 0);
  }

  updateHUD(revenue, elapsedMs, lost, lostLimit, dayNumber) {
    const h = this._hud;

    if (h.revenue !== revenue) {
      h.revenue = revenue;
      const moneyEl = document.getElementById('hud-money-val');
      if (moneyEl) moneyEl.textContent = `Rp ${revenue.toLocaleString('id-ID')}`;
    }

    const sec = Math.floor(elapsedMs / 1000);
    if (h.sec !== sec) {
      h.sec = sec;
      const timerEl = document.getElementById('hud-timer');
      if (timerEl) timerEl.textContent = formatTime(elapsedMs);
    }

    if (h.day !== dayNumber) {
      h.day = dayNumber;
      const phaseEl = document.getElementById('hud-phase');
      if (phaseEl) phaseEl.textContent = `Hari ke-${dayNumber}`;
    }

    const remaining = Math.max(0, lostLimit - lost);
    if (h.remaining !== remaining || h.lostLimit !== lostLimit) {
      h.remaining = remaining;
      h.lostLimit = lostLimit;
      const livesEl = document.getElementById('hud-lives');
      if (livesEl) {
        let html = '';
        for (let i = 0; i < lostLimit; i++) {
          const active = i < remaining;
          html += `<svg class="heart-icon ${active ? 'active' : 'lost'}" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
        }
        livesEl.innerHTML = html;
      }
    }
  }

  updateCombo(streak, decayRatio) {
    const q = Math.round(Math.max(0, decayRatio) * 100);
    if (this._combo.streak === streak && this._combo.ratio === q) return;
    this._combo.streak = streak;
    this._combo.ratio = q;
    const badge = document.getElementById('combo-badge');
    const num = document.getElementById('combo-num');
    const decay = document.getElementById('combo-decay');
    if (!badge) return;
    if (streak >= 2) {
      badge.classList.remove('hidden');
      if (num) num.textContent = `x${streak}`;
      if (decay) decay.style.width = `${Math.max(0, decayRatio) * 100}%`;
    } else {
      badge.classList.add('hidden');
    }
  }

  setPlateBUnlocked() { }

  showDragHint(durationMs = 6000) {
    const hint = document.getElementById('drag-hint');
    if (!hint) return;
    clearTimeout(this._dragHintTimer);
    hint.classList.remove('faded');
    this._dragHintTimer = setTimeout(() => hint.classList.add('faded'), durationMs);
  }
  highlightActivePlate() { }

  setTrashState(armed, over) {
    const el = this._trashLabelEl();
    if (!el) return;
    el.classList.toggle('armed', !!armed);
    el.classList.toggle('over', !!over);
  }

  updateTrashLabel(scene) {
    const el = this._trashLabelEl();
    const anchor = scene.getTrashLabelAnchor();
    if (!el || !anchor) return;
    const parent = el.offsetParent || document.body;
    const origin = parent.getBoundingClientRect();
    if (!this._trashLabelWidth) {
      this._trashLabelWidth = el.offsetWidth;
      this._trashLabelHeight = el.offsetHeight;
    }
    const width = this._trashLabelWidth;
    const height = this._trashLabelHeight;
    const x = Math.max(8, Math.min(origin.width - width - 8, anchor.x - origin.left - width / 2));
    const y = anchor.y - origin.top - height;
    const key = `${Math.round(x)}|${Math.round(y)}`;
    if (key !== this._trashLabelKey) {
      this._trashLabelKey = key;
      el.style.setProperty('--trash-x', `${Math.round(x)}px`);
      el.style.setProperty('--trash-y', `${Math.round(y)}px`);
    }
    el.classList.add('visible');
  }

  _trashLabelEl() {
    if (!this._trashLabel || !this._trashLabel.isConnected) {
      this._trashLabel = document.getElementById('trash-label');
    }
    return this._trashLabel;
  }

  setDragging(active) {
    document.getElementById('btn-catalog')?.classList.toggle('dragging', !!active);
    if (!active) this.hidePlatePrice();
  }

  showPlatePrice(items, clientX, clientY) {
    const label = this._platePriceEl();
    const total = items.reduce((sum, id) => sum + (INGREDIENT_MAP[id]?.price || 0), 0);
    const text = `Total Rp ${total.toLocaleString('id-ID')}`;
    if (label.textContent !== text) label.textContent = text;
    const y = Math.max(PLATE_PRICE_MIN_Y, clientY - PLATE_PRICE_OFFSET_Y);
    label.style.transform = `translate(${Math.round(clientX)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    label.classList.add('visible');
  }

  hidePlatePrice() {
    this._platePriceEl().classList.remove('visible');
  }

  _platePriceEl() {
    if (!this._platePrice || !this._platePrice.isConnected) {
      let el = document.getElementById('plate-price-label');
      if (!el) {
        el = document.createElement('div');
        el.id = 'plate-price-label';
        el.className = 'plate-price-label';
        (document.getElementById('screen-game') || document.body).appendChild(el);
      }
      this._platePrice = el;
    }
    return this._platePrice;
  }

  initMenuCatalog(unlockTier) {
    this.closeCatalog();
    this.updateMenuTier(unlockTier);
  }

  updateMenuTier(unlockTier) {
    this.unlockTier = unlockTier;
    const strip = document.getElementById('unlock-strip');
    if (!strip) return;
    if (unlockTier < 3) {
      strip.classList.remove('hidden');
      strip.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6z"/></svg><span>Menu baru di Hari ${unlockTier + 2}</span>`;
    } else {
      strip.classList.add('hidden');
    }
  }

  renderCatalog() {
    const grid = document.getElementById('catalog-grid');
    if (!grid) return;
    grid.innerHTML = INGREDIENTS.map(ing => {
      const unlocked = ing.unlockAt <= this.unlockTier;
      const src = this.thumbnails[ing.id] || getFallbackThumb(ing.id);
      const meta = unlocked
        ? `Rp ${ing.price.toLocaleString('id-ID')}`
        : `Hari ${ing.unlockAt + 1}`;
      return `<div class="catalog-item${unlocked ? '' : ' locked'}">
        <img src="${src}" alt="" draggable="false">
        <span class="catalog-name">${ing.name}</span>
        <span class="catalog-meta">${meta}</span>
      </div>`;
    }).join('');
  }

  openCatalog() {
    this.renderCatalog();
    this.showOverlay('catalog');
  }

  closeCatalog() {
    this.hideOverlay('catalog');
  }

  markLayoutDirty() {
    this._railDirty = true;
    this._trashLabelWidth = 0;
  }

  spawnCustomerBubble(customer) {
    const layer = document.getElementById('customer-bubbles-layer');
    if (!layer) return;

    const bubble = document.createElement('div');
    bubble.className = 'order-bubble';
    bubble.dataset.customerId = customer.id;
    bubble.dataset.items = customer.order.length;

    const itemsHtml = customer.order.map(id => {
      const ing = INGREDIENT_MAP[id];
      const fb = getFallbackThumb(id);
      const src = this.thumbnails[id] || fb;
      return `<div class="bubble-food" data-ingredient="${id}" title="${ing?.name || id}">
        <img src="${src}" alt="${ing?.name || id}" draggable="false" onerror="this.onerror=null;this.src='${fb}'" />
        <span class="bf-name">${ing?.name || id}</span>
      </div>`;
    }).join('');

    bubble.innerHTML = `
      <div class="bubble-items">${itemsHtml}</div>
      <div class="patience-bar-wrap"><div class="patience-bar" id="patience-${customer.id}"></div></div>
      <div class="bubble-match-badge hidden"></div>
    `;

    bubble.addEventListener('click', () => this.onSelectCustomer?.(customer.id));
    layer.appendChild(bubble);
    this.customerBubbles.set(customer.id, bubble);
    this._railDirty = true;
  }

  updateBubblePositions(scene3D) {
    if (!scene3D || !this.customerBubbles.size) return;

    this._railFrame++;
    if (!this._railDirty && this._railFrame % 8 !== 0) return;
    this._railDirty = false;
    this._anchorBubblesAboveHeads(scene3D);
    const centerXMap = {};
    this._bubbleRects.clear();
    for (const [id, bubble] of this.customerBubbles.entries()) {
      const rect = bubble.getBoundingClientRect();
      this._bubbleRects.set(id, rect);
      if (rect.width > 0) centerXMap[id] = rect.left + rect.width / 2;
    }
    scene3D.alignCustomersToScreenX(centerXMap);
  }

  _anchorBubblesAboveHeads(scene3D) {
    const layer = document.getElementById('customer-bubbles-layer');
    if (!layer) return;
    layer.classList.add('anchored');
    let headY = Infinity;
    for (const id of this.customerBubbles.keys()) {
      const pos = scene3D.getCustomerScreenPos(id);
      if (pos) headY = Math.min(headY, pos.y);
    }
    if (!Number.isFinite(headY)) return;
    const canvasTop = scene3D.canvas.getBoundingClientRect().top;
    headY += canvasTop;
    const tableY = scene3D.getTableTopScreenY() + canvasTop;

    let tallest = 0;
    for (const bubble of this.customerBubbles.values()) tallest = Math.max(tallest, bubble.offsetHeight);

    const lowest = tableY - BUBBLE_TABLE_GAP;
    const natural = headY - BUBBLE_HEAD_GAP;
    const bottom = Math.min(lowest, Math.max(natural, BUBBLE_MIN_TOP + tallest * BUBBLE_MIN_SCALE));
    layer.style.height = `${Math.max(0, bottom - layer.getBoundingClientRect().top)}px`;
    for (const bubble of this.customerBubbles.values()) {
      const height = bubble.offsetHeight;
      const scale = height > 0 ? Math.max(BUBBLE_MIN_SCALE, Math.min(1, (bottom - BUBBLE_MIN_TOP) / height)) : 1;
      bubble.style.setProperty('--bubble-scale', scale.toFixed(3));
    }
  }

  customerAtPoint(clientX, clientY) {
    if (!this.customerBubbles.size) return null;
    for (const [id, bubble] of this.customerBubbles.entries()) {
      const r = this._bubbleRects.get(id) || bubble.getBoundingClientRect();
      const pad = 6;
      if (clientX >= r.left - pad && clientX <= r.right + pad && clientY >= r.top - pad && clientY <= r.bottom + pad + 10) {
        return id;
      }
    }
    return null;
  }

  setCustomerHoverBubble(customerId, matchState) {
    const hk = `${customerId || ''}|${matchState || ''}|${this.hintsEnabled}`;
    if (hk === this._hoverBubbleKey) return;
    this._hoverBubbleKey = hk;
    for (const [id, bubble] of this.customerBubbles.entries()) {
      const isTarget = id === customerId;
      bubble.classList.toggle('drag-hover', isTarget);
      const badge = bubble.querySelector('.bubble-match-badge');
      if (!badge) continue;
      if (!isTarget || !this.hintsEnabled || !matchState) {
        badge.classList.add('hidden');
      } else {
        badge.classList.remove('hidden', 'match', 'mismatch');
        badge.classList.add(matchState);
        badge.innerHTML = matchState === 'match'
          ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
          : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      }
    }
  }

  updateCustomerPatience(customerId, ratio) {
    const bubble = this.customerBubbles.get(customerId);
    const bar = bubble?._bar || (bubble ? (bubble._bar = bubble.querySelector('.patience-bar')) : null);
    if (!bar) return;
    const pct = Math.round(Math.max(0, ratio) * 200) / 200;
    if (bar._pct === pct) return;
    bar._pct = pct;
    bar.style.transform = `scaleX(${pct})`;
    const level = ratio > 0.66 ? '' : ratio > 0.33 ? 'mid' : 'low';
    if (bar._level !== level) {
      bar._level = level;
      bar.className = `patience-bar ${level}`;
    }
  }

  updateCustomerBubbleMatches(customerId, plateItems) {
    const bubble = this.customerBubbles.get(customerId);
    if (!bubble) return;
    bubble.querySelectorAll('.bubble-food').forEach(el => {
      el.classList.toggle('checked', plateItems.includes(el.dataset.ingredient));
    });
  }

  selectCustomerUI(customerId) {
    for (const [id, bubble] of this.customerBubbles.entries()) {
      bubble.classList.toggle('selected', id === customerId);
    }
  }

  highlightWrongBubble(customerId, missing) {
    const bubble = this.customerBubbles.get(customerId);
    if (!bubble) return;
    bubble.classList.add('error-shake');
    bubble.querySelectorAll('.bubble-food').forEach(el => {
      if (missing.includes(el.dataset.ingredient)) el.classList.add('missing-hint');
    });
    setTimeout(() => {
      bubble.classList.remove('error-shake');
      bubble.querySelectorAll('.bubble-food').forEach(el => el.classList.remove('missing-hint'));
    }, 1200);
  }

  removeCustomerBubble(customerId) {
    const bubble = this.customerBubbles.get(customerId);
    if (bubble) {
      bubble.remove();
      this.customerBubbles.delete(customerId);
      this._bubbleRects.delete(customerId);
      this._railDirty = true;
    }
  }

  showToast(text, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = text;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 1450);
  }

  showMoneyFly(text, x, y) {
    const fly = document.createElement('div');
    fly.className = 'money-fly';
    fly.style.left = `${x}px`;
    fly.style.top = `${y}px`;
    fly.textContent = text;
    document.getElementById('screen-game')?.appendChild(fly);
    setTimeout(() => fly.remove(), 1250);
  }

  showServeReward(basePrice, bonus, x, y) {
    const container = document.createElement('div');
    container.className = 'money-fly serve-reward-fly';
    container.style.left = `${x}px`;
    container.style.top = `${y}px`;

    const baseEl = document.createElement('span');
    baseEl.className = 'serve-reward-base';
    baseEl.textContent = `+Rp ${basePrice.toLocaleString('id-ID')}`;
    container.appendChild(baseEl);

    if (bonus > 0) {
      const bonusEl = document.createElement('span');
      bonusEl.className = 'serve-reward-bonus';
      bonusEl.textContent = `+Rp ${bonus.toLocaleString('id-ID')}`;
      container.appendChild(bonusEl);
    }

    document.getElementById('screen-game')?.appendChild(container);
    setTimeout(() => container.remove(), 2250);
  }

  showGameOver(data, bestRevenue) {
    document.getElementById('gameover-reason').textContent = 'Terlalu banyak pelanggan yang menunggu terlalu lama.';
    document.getElementById('go-revenue').textContent = `Rp ${data.revenue.toLocaleString('id-ID')}`;
    document.getElementById('go-time').textContent = formatTime(data.elapsed);
    document.getElementById('go-phase').textContent = `Hari ke-${data.dayNumber}`;
    document.getElementById('go-served').textContent = data.served;
    document.getElementById('go-combo').textContent = `x${data.bestCombo}`;
    document.getElementById('go-best-rev').textContent = `Rp ${bestRevenue.toLocaleString('id-ID')}`;
    this.showOverlay('gameover');
  }

  checkOrientation() {
    const isMobile = window.matchMedia('(pointer: coarse) and (hover: none)').matches;
    const isLandscape = window.innerWidth > window.innerHeight;
    const hint = document.getElementById('rotate-hint');
    if (isMobile && isLandscape && hint) {
      hint.classList.remove('hidden');
      setTimeout(() => hint.classList.add('hidden'), 3500);
    }
  }

  clearGameUI() {
    const layer = document.getElementById('customer-bubbles-layer');
    if (layer) layer.innerHTML = '';
    this.customerBubbles.clear();
    this._trashLabelKey = '';
    this._trashLabelWidth = 0;
    this._trashLabel?.classList.remove('visible', 'armed', 'over');
    this.closeCatalog();
  }

  _bindButtons() {
    document.getElementById('btn-tap-start')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.onTapStart?.(); });
    document.getElementById('btn-play')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.onPlay?.(); });
    document.getElementById('btn-settings-menu')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.showOverlay('settings'); });
    document.getElementById('btn-howto')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.showOverlay('howto'); });
    document.getElementById('btn-howto-close')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('howto'); });
    document.getElementById('btn-menu-mute')?.addEventListener('click', () => {
      if (!this.audio) return;
      if (!this.audio.started) {
        this.audio.init();
        this.audio.resume();
        this.audio.startMusic();
      }
      const currentlyAllMuted = Boolean(this.audio.musicMuted && this.audio.sfxMuted);
      const targetMuted = !currentlyAllMuted;
      if (this.audio.musicMuted !== targetMuted) this.audio.toggleMuteMusic();
      if (this.audio.sfxMuted !== targetMuted) this.audio.toggleMuteSfx();
      this._syncAudioUI();
      if (!targetMuted) this.audio.playSfx('button');
    });
    document.getElementById('btn-catalog')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.onPause?.(); this.openCatalog(); });
    document.getElementById('btn-catalog-close')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.closeCatalog(); this.onResume?.(); });
    document.getElementById('btn-pause')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.onPause?.(); this.showOverlay('pause'); });

    document.getElementById('btn-resume')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('pause'); this.closeCatalog(); this.onResume?.(); });
    document.getElementById('btn-restart')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('pause'); this.closeCatalog(); this.onRestart?.(); });
    document.getElementById('btn-quit-to-menu')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('pause'); this.closeCatalog(); this.onQuitToMenu?.(); });

    document.getElementById('btn-retry-go')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('gameover'); this.onRestart?.(); });
    document.getElementById('btn-menu-go')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('gameover'); this.onQuitToMenu?.(); });

    this._bindVolumeControls('pause');
    this._bindVolumeControls('set');
    document.getElementById('set-hints')?.addEventListener('change', e => {
      this.hintsEnabled = e.target.checked;
    });
    document.getElementById('btn-settings-close')?.addEventListener('click', () => { this.audio?.playSfx('button'); this.hideOverlay('settings'); });
  }

  _bindVolumeControls(prefix) {
    document.getElementById(`${prefix}-music-vol`)?.addEventListener('input', e => {
      this.audio?.setMusicVol(parseFloat(e.target.value));
      this._syncAudioUI();
    });
    document.getElementById(`${prefix}-sfx-vol`)?.addEventListener('input', e => {
      this.audio?.setSfxVol(parseFloat(e.target.value));
      this._syncAudioUI();
    });
    document.getElementById(`${prefix}-mute-music`)?.addEventListener('click', () => {
      this.audio?.toggleMuteMusic();
      this._syncAudioUI();
    });
    document.getElementById(`${prefix}-mute-sfx`)?.addEventListener('click', () => {
      this.audio?.toggleMuteSfx();
      this._syncAudioUI();
    });
  }

  _syncAudioUI() {
    if (!this.audio) return;
    const isAllMuted = Boolean(this.audio.musicMuted && this.audio.sfxMuted);
    const menuBtn = document.getElementById('btn-menu-mute');
    menuBtn?.querySelector('.icon-sound-on')?.classList.toggle('hidden', isAllMuted);
    menuBtn?.querySelector('.icon-sound-off')?.classList.toggle('hidden', !isAllMuted);
    menuBtn?.setAttribute('aria-label', isAllMuted ? 'Nyalakan suara' : 'Bisukan suara');

    ['pause', 'set'].forEach(prefix => {
      const mBtn = document.getElementById(`${prefix}-mute-music`);
      if (mBtn) mBtn.textContent = this.audio.musicMuted ? 'Off' : 'On';
      const sBtn = document.getElementById(`${prefix}-mute-sfx`);
      if (sBtn) sBtn.textContent = this.audio.sfxMuted ? 'Off' : 'On';
      const mVol = document.getElementById(`${prefix}-music-vol`);
      if (mVol) mVol.value = String(this.audio.musicVol);
      const sVol = document.getElementById(`${prefix}-sfx-vol`);
      if (sVol) sVol.value = String(this.audio.sfxVol);
    });
  }
}