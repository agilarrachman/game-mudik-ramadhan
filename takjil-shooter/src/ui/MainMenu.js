export class MainMenu {
  constructor(container, { onPlay, onHowToPlay, onCatalog, onSettings }) {
    const stars = Array.from(
      { length: 16 },
      (_, i) =>
        `<span class="menu-star" style="left:${(i * 37 + 11) % 100}%;top:${(i * 53 + 7) % 52}%;animation-delay:${((i * 7) % 40) / 10}s"></span>`
    ).join('');

    this.countFrame = 0;
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay menu-overlay hidden';
    this.el.innerHTML = `
      <div class="menu-decor" aria-hidden="true">
        ${stars}
        <span class="shooting-star"></span>
        <div class="menu-lantern menu-lantern-left">
          <svg viewBox="0 0 48 110" width="40" height="92">
            <line x1="24" y1="0" x2="24" y2="22" stroke="#F6C453" stroke-width="2.5" />
            <path d="M15 22 h18 l4 10 H11 z" fill="#8A6A4A" stroke="#3B2A2A" stroke-width="2" stroke-linejoin="round" />
            <rect x="12" y="32" width="24" height="36" rx="9" fill="#F6C453" stroke="#3B2A2A" stroke-width="2.5" />
            <rect x="17" y="37" width="14" height="26" rx="5" fill="#FFF1D6" opacity="0.85" />
            <path d="M13 68 h22 l-6 10 h-10 z" fill="#8A6A4A" stroke="#3B2A2A" stroke-width="2" stroke-linejoin="round" />
            <line x1="24" y1="78" x2="24" y2="96" stroke="#D8503F" stroke-width="2.5" stroke-linecap="round" />
          </svg>
        </div>
        <div class="menu-lantern menu-lantern-right">
          <svg viewBox="0 0 48 110" width="40" height="92">
            <line x1="24" y1="0" x2="24" y2="22" stroke="#F6C453" stroke-width="2.5" />
            <path d="M15 22 h18 l4 10 H11 z" fill="#8A6A4A" stroke="#3B2A2A" stroke-width="2" stroke-linejoin="round" />
            <rect x="12" y="32" width="24" height="36" rx="9" fill="#F6C453" stroke="#3B2A2A" stroke-width="2.5" />
            <rect x="17" y="37" width="14" height="26" rx="5" fill="#FFF1D6" opacity="0.85" />
            <path d="M13 68 h22 l-6 10 h-10 z" fill="#8A6A4A" stroke="#3B2A2A" stroke-width="2" stroke-linejoin="round" />
            <line x1="24" y1="78" x2="24" y2="96" stroke="#2F8F6B" stroke-width="2.5" stroke-linecap="round" />
          </svg>
        </div>
      </div>

      <div class="menu-shell">
        <div class="menu-title">
          <span class="edition-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M14 3a9 9 0 1 0 7 14.5A7.5 7.5 0 0 1 14 3z" fill="#F6C453" stroke="#3B2A2A" stroke-width="2.2" stroke-linejoin="round" />
            </svg>
            Edisi Hari Raya
          </span>

          <h1 class="game-logo" aria-label="Takjil Shooter">
            <span class="logo-top">TAKJIL</span>
            <span class="logo-ribbon">SHOOTER</span>
          </h1>

          <p class="game-tagline">Cocokkan takjil, jaga gerbang kampung!</p>
        </div>

        <div class="menu-showcase" aria-hidden="true">
          <img src="assets/images/balls/kurma.svg" alt="">
          <img src="assets/images/balls/ketupat.svg" alt="">
          <img src="assets/images/balls/nastar.svg" alt="">
          <img src="assets/images/balls/kolak.svg" alt="">
          <img src="assets/images/balls/kastengel.svg" alt="">
        </div>

        <div class="menu-actions">
          <button id="btn-play" class="arcade-btn btn-primary btn-play-hero">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <polygon points="6,4 20,12 6,20" />
            </svg>
            <span>Main</span>
          </button>

          <div class="menu-secondary-grid">
            <button id="btn-howto" class="arcade-btn btn-menu-sec">Cara Bermain</button>
            <button id="btn-catalog" class="arcade-btn btn-menu-sec">Katalog Bola</button>
            <button id="btn-settings" class="arcade-btn btn-menu-sec">Pengaturan</button>
          </div>

          <div class="menu-footer-row">
            <a href="../index.html" id="btn-back-catalog" class="menu-link">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Kembali ke Menu Utama</span>
            </a>

            <div class="menu-record">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <polygon points="12,2 15,8.5 22,9.3 17,14 18.3,21 12,17.5 5.7,21 7,14 2,9.3 9,8.5" fill="#F6C453" stroke="#3B2A2A" stroke-width="2" stroke-linejoin="round" />
              </svg>
              <span>Rekor: <strong id="menu-best-score">0</strong></span>
            </div>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.el);
    this.bestScoreEl = this.el.querySelector('#menu-best-score');

    this.el.querySelector('#btn-play').addEventListener('click', onPlay);
    this.el.querySelector('#btn-howto').addEventListener('click', onHowToPlay);
    this.el.querySelector('#btn-catalog').addEventListener('click', onCatalog);
    this.el.querySelector('#btn-settings').addEventListener('click', onSettings);
  }

  show(bestScore) {
    this.el.classList.remove('hidden');
    this._countUp(bestScore);
  }

  hide() {
    cancelAnimationFrame(this.countFrame);
    this.el.classList.add('hidden');
  }

  _countUp(target) {
    cancelAnimationFrame(this.countFrame);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || target <= 0) {
      this.bestScoreEl.textContent = target.toLocaleString('id-ID');
      return;
    }

    const delay = 700;
    const duration = 900;
    const startTime = performance.now() + delay;
    this.bestScoreEl.textContent = '0';

    const tick = (now) => {
      const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      this.bestScoreEl.textContent = Math.round(target * eased).toLocaleString('id-ID');
      if (progress < 1) this.countFrame = requestAnimationFrame(tick);
    };

    this.countFrame = requestAnimationFrame(tick);
  }
}