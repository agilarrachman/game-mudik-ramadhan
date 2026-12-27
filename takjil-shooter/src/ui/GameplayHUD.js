import { RAMADAN_ICONS } from './uiTokens.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class GameplayHUD {
  constructor(container, { onPause, onSwap, onCatalog, onToggleSound }) {
    this.el = document.createElement('div');
    this.el.className = 'hud-container hidden';
    this.el.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-pill">
          <span class="hud-pill-icon icon-green">${RAMADAN_ICONS.ketupat}</span>
          <span class="hud-label">Skor</span>
          <span class="hud-value" id="hud-score">0</span>
        </div>
        <div class="hud-pill">
          <span class="hud-pill-icon">${RAMADAN_ICONS.hilal}</span>
          <span class="hud-label">Rekor</span>
          <span class="hud-value" id="hud-best">0</span>
        </div>
        <div class="hud-pill">
          <span class="hud-pill-icon icon-red">${RAMADAN_ICONS.bedug}</span>
          <span class="hud-label">Waktu</span>
          <span class="hud-value" id="hud-time">00:00</span>
        </div>
      </div>

      <div class="hud-top-right">
        <div class="hud-effects" id="hud-effects"></div>
        <div class="hud-top-actions">
          <button id="btn-hud-sound" class="arcade-btn btn-secondary btn-icon" aria-label="Suara" title="Suara ON/OFF">
            ${RAMADAN_ICONS.soundOn}
          </button>
          <button id="btn-hud-pause" class="arcade-btn btn-icon" aria-label="Jeda" title="Jeda">
            ${RAMADAN_ICONS.pause}
          </button>
        </div>
      </div>

      <div class="hud-bottom-right">
        <button id="btn-hud-catalog" class="arcade-btn btn-secondary btn-icon" aria-label="Katalog Bola" title="Katalog Bola Spesial">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 6.2C9.8 4.8 7 4.4 3.8 5V18.6C7 18 9.8 18.4 12 19.8C14.2 18.4 17 18 20.2 18.6V5C17 4.4 14.2 4.8 12 6.2Z" fill="#FFF8EC" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round" />
            <path d="M12 6.2C14.2 4.8 17 4.4 20.2 5V18.6C17 18 14.2 18.4 12 19.8V6.2Z" fill="#FFC233" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round" />
            <polygon points="16,9.5 18.2,11.7 16,13.9 13.8,11.7" fill="#4CC417" />
          </svg>
          <span id="hud-catalog-badge" class="ui-badge badge-green hidden">!</span>
        </button>
        <button id="btn-hud-swap" class="arcade-btn btn-primary btn-icon" aria-label="Tukar Bola" title="Tukar Bola (Klik Kanan / Spasi)">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 7.5H15V4.5L21 9.5L15 14.5V11.5H5V7.5Z" fill="#FFFFFF" />
            <path d="M19 16.5H9V19.5L3 14.5L9 9.5V12.5H19V16.5Z" fill="#FFE066" />
          </svg>
        </button>
      </div>
    `;

    container.appendChild(this.el);

    this.scoreEl = this.el.querySelector('#hud-score');
    this.bestEl = this.el.querySelector('#hud-best');
    this.timeEl = this.el.querySelector('#hud-time');
    this.effectsEl = this.el.querySelector('#hud-effects');
    this.swapBtnEl = this.el.querySelector('#btn-hud-swap');
    this.soundBtnEl = this.el.querySelector('#btn-hud-sound');
    this.catalogBadgeEl = this.el.querySelector('#hud-catalog-badge');

    this._lastEffectKey = '';
    this._lastScore = -1;
    this._lastBestScore = -1;
    this._lastElapsedSec = -1;
    this._effectFillEls = [];

    this.el.querySelector('#btn-hud-pause').addEventListener('click', (e) => {
      e.stopPropagation();
      onPause();
    });

    this.soundBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onToggleSound) onToggleSound();
    });

    this.el.querySelector('#btn-hud-catalog').addEventListener('click', (e) => {
      e.stopPropagation();
      this.setCatalogBadge(false);
      onCatalog();
    });

    this.swapBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      onSwap();
    });

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'hud-toast hidden';
    this.el.appendChild(this.toastEl);
    this._toastTimer = null;
  }

  setSoundEnabled(enabled) {
    this.soundBtnEl.innerHTML = enabled ? RAMADAN_ICONS.soundOn : RAMADAN_ICONS.soundOff;
    this.soundBtnEl.classList.toggle('btn-secondary', enabled);
    this.soundBtnEl.classList.toggle('btn-muted', !enabled);
    this.soundBtnEl.setAttribute('aria-pressed', String(!enabled));
  }

  setCatalogBadge(visible) {
    if (!this.catalogBadgeEl) return;
    this.catalogBadgeEl.classList.toggle('hidden', !visible);
  }

  showToast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 3200);
  }

  triggerSwapFeedback() {
    this.swapBtnEl.classList.remove('swap-pop');
    void this.swapBtnEl.offsetWidth;
    this.swapBtnEl.classList.add('swap-pop');
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  update(score, bestScore, elapsedTime, activeEffects) {
    if (score !== this._lastScore) {
      this._lastScore = score;
      this.scoreEl.textContent = score.toLocaleString('id-ID');
    }
    if (bestScore !== this._lastBestScore) {
      this._lastBestScore = bestScore;
      this.bestEl.textContent = bestScore.toLocaleString('id-ID');
    }
    const elapsedSec = Math.max(0, Math.floor(elapsedTime));
    if (elapsedSec !== this._lastElapsedSec) {
      this._lastElapsedSec = elapsedSec;
      this.timeEl.textContent = formatTime(elapsedSec);
    }

    if (activeEffects.length === 0 && this._lastEffectKey === '') return;

    let effectKey = '';
    for (let i = 0; i < activeEffects.length; i++) {
      effectKey += (i > 0 ? ',' : '') + activeEffects[i].type;
    }

    if (effectKey !== this._lastEffectKey) {
      this._lastEffectKey = effectKey;
      this.effectsEl.innerHTML = activeEffects
        .map(
          (e) => `
          <div class="effect-badge" data-effect="${e.type}">
            <img src="assets/images/balls/${e.type}.svg" width="22" height="22" alt="${e.type}">
            <div class="effect-bar-track">
              <div class="effect-bar-fill" style="transform: scaleX(${Math.max(0, e.remaining / e.duration)})"></div>
            </div>
          </div>
        `
        )
        .join('');
      this._effectFillEls = Array.from(this.effectsEl.querySelectorAll('.effect-bar-fill'));
    } else if (activeEffects.length > 0) {
      const fills = this._effectFillEls;
      for (let i = 0; i < activeEffects.length && i < fills.length; i++) {
        const ratio = Math.max(0, Math.min(1, activeEffects[i].remaining / activeEffects[i].duration));
        fills[i].style.transform = `scaleX(${ratio})`;
      }
    }
  }
}
