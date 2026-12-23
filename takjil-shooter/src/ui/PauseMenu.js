export class PauseMenu {
  constructor(container, { onResume, onRetry, onCatalog, onHome, onMusicChange, onSfxChange }) {
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden';
    this.el.innerHTML = `
      <div class="arcade-panel menu-card">
        <h2 class="panel-ribbon">Permainan Dijeda</h2>
        <button type="button" id="btn-pause-close" class="panel-close-btn" aria-label="Lanjutkan">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" />
          </svg>
        </button>
        <div class="panel-paper">
          <div class="settings-list">
            <div class="setting-row">
              <label for="pause-music">Volume Musik</label>
              <input id="pause-music" type="range" min="0" max="1" step="0.05">
            </div>
            <div class="setting-row">
              <label for="pause-sfx">Volume SFX</label>
              <input id="pause-sfx" type="range" min="0" max="1" step="0.05">
            </div>
          </div>
          <div class="btn-stack" style="width:100%;">
            <button id="btn-resume" class="arcade-btn btn-primary">Lanjutkan</button>
            <button id="btn-pause-catalog" class="arcade-btn">Katalog Bola</button>
            <button id="btn-pause-retry" class="arcade-btn">Mulai Ulang</button>
            <button id="btn-pause-home" class="arcade-btn btn-secondary">Ke Menu Utama</button>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.el);

    this.musicSlider = this.el.querySelector('#pause-music');
    this.sfxSlider = this.el.querySelector('#pause-sfx');

    this.el.querySelector('#btn-resume').addEventListener('click', onResume);
    this.el.querySelector('#btn-pause-close').addEventListener('click', onResume);
    this.el.querySelector('#btn-pause-catalog').addEventListener('click', onCatalog);
    this.el.querySelector('#btn-pause-retry').addEventListener('click', onRetry);
    this.el.querySelector('#btn-pause-home').addEventListener('click', onHome);
    this.musicSlider.addEventListener('input', (e) => onMusicChange(parseFloat(e.target.value)));
    this.sfxSlider.addEventListener('input', (e) => onSfxChange(parseFloat(e.target.value)));
  }

  show(musicVol, sfxVol) {
    this.musicSlider.value = musicVol;
    this.sfxSlider.value = sfxVol;
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
