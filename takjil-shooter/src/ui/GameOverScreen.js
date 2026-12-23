import { formatTime } from './GameplayHUD.js';

export class GameOverScreen {
  constructor(container, { onRetry, onHome }) {
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden';
    this.el.innerHTML = `
      <div class="arcade-panel menu-card">
        <h2 class="panel-ribbon ribbon-danger">Permainan Berakhir</h2>
        <button type="button" id="btn-go-close" class="panel-close-btn" aria-label="Ke Halaman Awal">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" />
          </svg>
        </button>
        <div class="panel-paper">
          <div id="go-new-record" class="new-record-tag hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <polygon points="12,2 15.2,8.4 22.2,9.4 17.1,14.3 18.3,21.2 12,17.9 5.7,21.2 6.9,14.3 1.8,9.4 8.8,8.4" fill="#FFF3D9" stroke="#331F16" stroke-width="2.4" stroke-linejoin="round" />
            </svg>
            <span>Rekor Baru!</span>
          </div>
          <div class="stats-grid">
            <div class="stat-box">
              <span class="hud-label">Skor Akhir</span>
              <div class="hud-value" id="go-score">0</div>
            </div>
            <div class="stat-box">
              <span class="hud-label">Rekor Terbaik</span>
              <div class="hud-value" id="go-best">0</div>
            </div>
            <div class="stat-box">
              <span class="hud-label">Waktu Bertahan</span>
              <div class="hud-value" id="go-time">00:00</div>
            </div>
            <div class="stat-box">
              <span class="hud-label">Bola Hancur</span>
              <div class="hud-value" id="go-balls">0</div>
            </div>
            <div class="stat-box" style="grid-column: span 2;">
              <span class="hud-label">Combo Tertinggi</span>
              <div class="hud-value" id="go-combo">0x</div>
            </div>
          </div>
          <div class="btn-stack" style="width:100%;">
            <button id="btn-go-retry" class="arcade-btn btn-primary">Main Lagi</button>
            <button id="btn-go-home" class="arcade-btn btn-secondary">Ke Halaman Awal</button>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.el);

    this.newRecordEl = this.el.querySelector('#go-new-record');
    this.scoreEl = this.el.querySelector('#go-score');
    this.bestEl = this.el.querySelector('#go-best');
    this.timeEl = this.el.querySelector('#go-time');
    this.ballsEl = this.el.querySelector('#go-balls');
    this.comboEl = this.el.querySelector('#go-combo');

    this.el.querySelector('#btn-go-retry').addEventListener('click', onRetry);
    this.el.querySelector('#btn-go-home').addEventListener('click', onHome);
    this.el.querySelector('#btn-go-close').addEventListener('click', onHome);
  }

  show({ score, bestScore, isNewRecord, elapsedTime, ballsDestroyed, highestCombo }) {
    this.scoreEl.textContent = score.toLocaleString('id-ID');
    this.bestEl.textContent = bestScore.toLocaleString('id-ID');
    this.timeEl.textContent = formatTime(elapsedTime);
    this.ballsEl.textContent = ballsDestroyed.toLocaleString('id-ID');
    this.comboEl.textContent = `${highestCombo}x`;
    this.newRecordEl.classList.toggle('hidden', !isNewRecord);
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
