export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class GameplayHUD {
  constructor(container, { onPause, onSwap, onCatalog }) {
    this.el = document.createElement('div');
    this.el.className = 'hud-container hidden';
    this.el.innerHTML = `
      <div class="hud-top-left">
        <div class="hud-pill">
          <span class="hud-label">Skor</span>
          <span class="hud-value" id="hud-score">0</span>
        </div>
        <div class="hud-pill">
          <span class="hud-label">Rekor</span>
          <span class="hud-value" id="hud-best">0</span>
        </div>
        <div class="hud-pill">
          <span class="hud-label">Waktu</span>
          <span class="hud-value" id="hud-time">00:00</span>
        </div>
      </div>

      <div class="hud-top-right">
        <div class="hud-effects" id="hud-effects"></div>
        <button id="btn-hud-pause" class="arcade-btn btn-secondary btn-icon" aria-label="Jeda">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5" y="4" width="5" height="16" rx="1.5" fill="#3B2A2A"/>
            <rect x="14" y="4" width="5" height="16" rx="1.5" fill="#3B2A2A"/>
          </svg>
        </button>
      </div>

      <div class="hud-bottom-right">
        <button id="btn-hud-catalog" class="arcade-btn btn-secondary btn-icon" aria-label="Katalog Bola" title="Katalog Bola Spesial">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 6C10 4.8 7.5 4.5 4 5V19C7.5 18.5 10 18.8 12 20C14 18.8 16.5 18.5 20 19V5C16.5 4.5 14 4.8 12 6Z" stroke="#3B2A2A" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M12 6V20" stroke="#3B2A2A" stroke-width="2.4" stroke-linecap="round"/>
          </svg>
        </button>
        <button id="btn-hud-swap" class="arcade-btn btn-icon" aria-label="Tukar Bola" title="Tukar Bola (Klik Kanan / Spasi)">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 8H18M18 8L14 4M18 8L14 12" stroke="#3B2A2A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M20 16H6M6 16L10 12M6 16L10 20" stroke="#3B2A2A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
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

    this._lastEffectKey = '';

    this.el.querySelector('#btn-hud-pause').addEventListener('click', (e) => {
      e.stopPropagation();
      onPause();
    });

    this.el.querySelector('#btn-hud-catalog').addEventListener('click', (e) => {
      e.stopPropagation();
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
    this.scoreEl.textContent = score.toLocaleString('id-ID');
    this.bestEl.textContent = bestScore.toLocaleString('id-ID');
    this.timeEl.textContent = formatTime(elapsedTime);

    const effectKey = activeEffects.map((e) => e.type).join(',');
    if (effectKey !== this._lastEffectKey) {
      this._lastEffectKey = effectKey;
      this.effectsEl.innerHTML = activeEffects
        .map(
          (e) => `
          <div class="effect-badge" data-effect="${e.type}">
            <img src="assets/images/balls/${e.type}.svg" width="20" height="20" alt="${e.type}">
            <div class="effect-bar-track">
              <div class="effect-bar-fill" style="transform: scaleX(${Math.max(0, e.remaining / e.duration)})"></div>
            </div>
          </div>
        `
        )
        .join('');
    } else if (activeEffects.length > 0) {
      const fills = this.effectsEl.querySelectorAll('.effect-bar-fill');
      for (let i = 0; i < activeEffects.length && i < fills.length; i++) {
        const ratio = Math.max(0, Math.min(1, activeEffects[i].remaining / activeEffects[i].duration));
        fills[i].style.transform = `scaleX(${ratio})`;
      }
    }
  }
}