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
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4.5" y="4" width="6" height="16" rx="2.2" fill="#FFE27A" stroke="#331F16" stroke-width="2.5" />
            <rect x="13.5" y="4" width="6" height="16" rx="2.2" fill="#FFE27A" stroke="#331F16" stroke-width="2.5" />
          </svg>
        </button>
      </div>

      <div class="hud-bottom-right">
        <button id="btn-hud-catalog" class="arcade-btn btn-secondary btn-icon" aria-label="Katalog Bola" title="Katalog Bola Spesial">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 6.2C9.8 4.8 7 4.4 3.8 5V18.6C7 18 9.8 18.4 12 19.8C14.2 18.4 17 18 20.2 18.6V5C17 4.4 14.2 4.8 12 6.2Z" fill="#FFF3D9" stroke="#331F16" stroke-width="2.5" stroke-linejoin="round" />
            <path d="M12 6.2C14.2 4.8 17 4.4 20.2 5V18.6C17 18 14.2 18.4 12 19.8V6.2Z" fill="#49CF92" stroke="#331F16" stroke-width="2.5" stroke-linejoin="round" />
            <polygon points="16,9.5 18.5,12 16,14.5 13.5,12" fill="#FFE27A" stroke="#331F16" stroke-width="1.8" stroke-linejoin="round" />
          </svg>
        </button>
        <button id="btn-hud-swap" class="arcade-btn btn-icon" aria-label="Tukar Bola" title="Tukar Bola (Klik Kanan / Spasi)">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 7H15V4L21 9L15 14V11H5V7Z" fill="#FFF3D9" stroke="#331F16" stroke-width="2.3" stroke-linejoin="round" />
            <path d="M19 17H9V20L3 15L9 10V13H19V17Z" fill="#49CF92" stroke="#331F16" stroke-width="2.3" stroke-linejoin="round" />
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