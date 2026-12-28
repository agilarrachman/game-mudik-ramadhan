const CLOSE_ICON_SVG = `
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6 6L18 18M18 6L6 18" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" />
  </svg>
`;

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
        <h2 id="howto-modal-title" class="panel-ribbon">Cara Bermain</h2>
        <button type="button" id="btn-howto-close" class="panel-close-btn" aria-label="Tutup">
          ${CLOSE_ICON_SVG}
        </button>
        <div class="panel-paper">
          <div class="howto-body">
            <div class="howto-slide">
              <div class="howto-illustration">
                <img src="assets/images/balls/ketupat.svg" alt="">
              </div>
              <div class="howto-text">
                <h3>Cocokkan 3+</h3>
                <p>Satukan minimal 3 takjil sejenis sebelum bola masuk gerbang.</p>
              </div>
              <div class="howto-special-note">
                <img src="assets/images/effects/special-ring.svg" width="30" height="30" alt="">
                <span>Bola bercincin emas punya efek spesial.</span>
              </div>
            </div>
          </div>
          <div class="btn-row howto-actions">
            <button type="button" id="btn-howto-catalog" class="arcade-btn btn-secondary">Lihat Katalog Bola</button>
            <button type="button" id="btn-howto-action" class="arcade-btn btn-primary">Mengerti</button>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.el);

    this.closeBtn = this.el.querySelector('#btn-howto-close');
    this.catalogBtn = this.el.querySelector('#btn-howto-catalog');
    this.actionBtn = this.el.querySelector('#btn-howto-action');

    this.closeBtn.addEventListener('click', () => this._confirm());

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
    this.el.querySelector('.howto-body').scrollTop = 0;
    this.actionBtn.focus({ preventScroll: true });
  }

  hide() {
    this.el.classList.add('hidden');
  }
}