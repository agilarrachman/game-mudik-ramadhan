export class SettingsMenu {
  constructor(
    container,
    { onBack, onMusicChange, onSfxChange, onAimGuideChange, onVibrationChange }
  ) {
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden';
    this.el.innerHTML = `
      <div class="arcade-panel menu-card">
        <h2 class="panel-ribbon">Pengaturan</h2>
        <button type="button" id="btn-settings-close" class="panel-close-btn" aria-label="Tutup">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" />
          </svg>
        </button>
        <div class="panel-paper">
          <div class="settings-list">
            <div class="setting-row">
              <label for="set-music">Volume Musik</label>
              <input id="set-music" type="range" min="0" max="1" step="0.05">
            </div>
            <div class="setting-row">
              <label for="set-sfx">Volume SFX</label>
              <input id="set-sfx" type="range" min="0" max="1" step="0.05">
            </div>
            <div class="setting-row">
              <label for="set-aim">Garis Bidik (Aim Guide)</label>
              <input id="set-aim" type="checkbox">
            </div>
            <div class="setting-row">
              <label for="set-vib">Getar (Mobile)</label>
              <input id="set-vib" type="checkbox">
            </div>
          </div>
          <button id="btn-settings-back" class="arcade-btn btn-primary" style="width:100%;">Kembali</button>
        </div>
      </div>
    `;

    container.appendChild(this.el);

    this.musicEl = this.el.querySelector('#set-music');
    this.sfxEl = this.el.querySelector('#set-sfx');
    this.aimEl = this.el.querySelector('#set-aim');
    this.vibEl = this.el.querySelector('#set-vib');

    this.el.querySelector('#btn-settings-back').addEventListener('click', onBack);
    this.el.querySelector('#btn-settings-close').addEventListener('click', onBack);
    this.musicEl.addEventListener('input', (e) => onMusicChange(parseFloat(e.target.value)));
    this.sfxEl.addEventListener('input', (e) => onSfxChange(parseFloat(e.target.value)));
    this.aimEl.addEventListener('change', (e) => onAimGuideChange(e.target.checked));
    this.vibEl.addEventListener('change', (e) => onVibrationChange(e.target.checked));
  }

  show({ musicVol, sfxVol, aimGuide, vibration }) {
    this.musicEl.value = musicVol;
    this.sfxEl.value = sfxVol;
    this.aimEl.checked = aimGuide;
    this.vibEl.checked = vibration;
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
