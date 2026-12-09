export class MainMenu {
  constructor(container, { onPlay, onHowToPlay, onCatalog, onSettings }) {
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay menu-overlay hidden';
    this.el.innerHTML = `
      <div class="arcade-panel menu-card">
        <div class="game-logo">TAKJIL SHOOTER</div>
        <div class="game-subtitle">Ramadan Village Arcade</div>
        <div class="best-badge">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <polygon points="12,2 15,8.5 22,9.3 17,14 18.3,21 12,17.5 5.7,21 7,14 2,9.3 9,8.5" fill="#F6C453" stroke="#3B2A2A" stroke-width="2" stroke-linejoin="round"/>
          </svg>
          <span>Rekor Terbaik: <strong id="menu-best-score">0</strong></span>
        </div>
        <div class="btn-stack">
          <button id="btn-play" class="arcade-btn btn-primary">Main Sekarang</button>
          <button id="btn-howto" class="arcade-btn">Cara Bermain</button>
          <button id="btn-catalog" class="arcade-btn">Katalog Bola</button>
          <button id="btn-settings" class="arcade-btn btn-secondary">Pengaturan</button>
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
    this.bestScoreEl.textContent = bestScore.toLocaleString('id-ID');
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
