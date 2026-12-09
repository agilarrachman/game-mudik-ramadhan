export class HowToPlay {
  constructor(container, { onCloseInfo, onConfirmStart, onCatalog }) {
    this.onCloseInfo = onCloseInfo;
    this.onConfirmStart = onConfirmStart;
    this.onCatalog = onCatalog;
    this.mode = 'info';

    this.el = document.createElement('div');
    this.el.className = 'screen-overlay howto-modal-overlay hidden';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'howto-modal-title');
    this.el.innerHTML = `
      <div class="arcade-panel menu-card wide-card howto-panel">
        <h2 id="howto-modal-title" class="panel-title">Cara Bermain</h2>
        <div class="howto-steps">
          <div class="howto-step">
            <img src="assets/images/cannon/lantern-cannon.svg" width="44" height="44" alt="Bidik dan Tukar">
            <h3>1. Bidik &amp; Tukar</h3>
            <p>Arahkan meriam ke rantai. Tukar bola: klik kanan / Spasi (desktop) atau ketuk meriam / tombol Tukar (mobile).</p>
          </div>
          <div class="howto-step">
            <img src="assets/images/balls/kurma.svg" width="44" height="44" alt="Tembak">
            <h3>2. Tembak</h3>
            <p>Klik kiri atau lepas sentuhan untuk menembak. Cegah bola mencapai gerbang gapura!</p>
          </div>
          <div class="howto-step">
            <img src="assets/images/balls/ketupat.svg" width="44" height="44" alt="Cocokkan">
            <h3>3. Cocokkan 3+</h3>
            <p>Gabungkan minimal 3 takjil sejenis untuk menghapus dan memicu reaksi berantai.</p>
          </div>
        </div>
        <div class="howto-special-note">
          Bola dengan cincin emas adalah bola spesial. Cocokkan agar efeknya aktif.
        </div>
        <div class="btn-row">
          <button id="btn-howto-catalog" class="arcade-btn">Lihat Katalog Bola</button>
          <button id="btn-howto-action" class="arcade-btn btn-primary" style="min-width:170px;">Mengerti</button>
        </div>
      </div>
    `;

    container.appendChild(this.el);

    this.catalogBtn = this.el.querySelector('#btn-howto-catalog');
    this.actionBtn = this.el.querySelector('#btn-howto-action');

    this.catalogBtn.addEventListener('click', () => {
      this.hide();
      if (this.onCatalog) this.onCatalog();
    });

    this.actionBtn.addEventListener('click', () => this._confirm());

    this._onKeyDown = (e) => {
      if (!this.isOpen()) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this._confirm();
      } else if (e.code === 'Escape' && this.mode === 'info') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this._confirm();
      }
    };

    window.addEventListener('keydown', this._onKeyDown, true);
  }

  _confirm() {
    const activeMode = this.mode;
    this.hide();
    if (activeMode === 'start') {
      if (this.onConfirmStart) this.onConfirmStart();
    } else {
      if (this.onCloseInfo) this.onCloseInfo();
    }
  }

  isOpen() {
    return !this.el.classList.contains('hidden');
  }

  show(mode = 'info') {
    this.mode = mode;
    const isStart = mode === 'start';
    this.catalogBtn.classList.toggle('hidden', isStart);
    this.actionBtn.textContent = isStart ? 'Mulai Main' : 'Mengerti';
    this.el.classList.remove('hidden');
    this.actionBtn.focus({ preventScroll: true });
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
