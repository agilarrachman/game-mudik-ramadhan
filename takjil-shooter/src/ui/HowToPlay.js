const STEPS = [
  {
    icon: 'assets/images/cannon/lantern-cannon.svg',
    title: '1. Bidik & Tukar',
    touch:
      'Geser jari di layar untuk membidik. Ketuk meriam atau tombol Tukar untuk menukar bola.',
    desktop:
      'Arahkan meriam dengan mouse. Tukar bola dengan klik kanan atau tombol Spasi.',
  },
  {
    icon: 'assets/images/balls/kurma.svg',
    title: '2. Tembak',
    touch:
      'Ketuk titik tujuan untuk langsung menembak, atau geser untuk membidik lalu lepas jari. Cegah bola mencapai gerbang gapura!',
    desktop: 'Klik kiri untuk menembak. Cegah bola mencapai gerbang gapura!',
  },
  {
    icon: 'assets/images/balls/ketupat.svg',
    title: '3. Cocokkan 3+',
    touch:
      'Gabungkan minimal 3 takjil sejenis untuk menghapus dan memicu reaksi berantai.',
    desktop:
      'Gabungkan minimal 3 takjil sejenis untuk menghapus dan memicu reaksi berantai.',
  },
];

export class HowToPlay {
  constructor(container, { onCloseInfo, onConfirmStart, onCatalog }) {
    this.onCloseInfo = onCloseInfo;
    this.onConfirmStart = onConfirmStart;
    this.onCatalog = onCatalog;
    this.mode = 'info';

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const stepsHtml = STEPS.map(
      (step) => `
        <div class="howto-step">
          <div class="howto-icon">
            <img src="${step.icon}" width="36" height="36" alt="">
          </div>
          <div class="howto-text">
            <h3>${step.title.replace('&', '&amp;')}</h3>
            <p>${isTouch ? step.touch : step.desktop}</p>
          </div>
        </div>
      `
    ).join('');

    this.el = document.createElement('div');
    this.el.className = 'screen-overlay howto-modal-overlay hidden';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'howto-modal-title');
    this.el.innerHTML = `
      <div class="arcade-panel menu-card wide-card howto-panel">
        <h2 id="howto-modal-title" class="panel-title">Cara Bermain</h2>
        <div class="howto-body">
          <div class="howto-steps">${stepsHtml}</div>
          <div class="howto-special-note">
            <img src="assets/images/effects/special-ring.svg" width="30" height="30" alt="">
            <span>Bola dengan cincin emas adalah bola spesial. Cocokkan agar efeknya aktif.</span>
          </div>
        </div>
        <div class="btn-row howto-actions">
          <button id="btn-howto-catalog" class="arcade-btn">Lihat Katalog Bola</button>
          <button id="btn-howto-action" class="arcade-btn btn-primary">Mengerti</button>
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
    this.el.querySelector('.howto-body').scrollTop = 0;
    this.actionBtn.focus({ preventScroll: true });
  }

  hide() {
    this.el.classList.add('hidden');
  }
}