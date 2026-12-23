const STEPS = [
  {
    icon: 'assets/images/cannon/lantern-cannon.svg',
    title: 'Bidik & Tukar',
    touch:
      'Geser jari untuk membidik. Ketuk meriam atau tombol Tukar untuk menukar bola.',
    desktop:
      'Arahkan meriam dengan mouse. Tukar bola dengan klik kanan atau Spasi.',
  },
  {
    icon: 'assets/images/balls/kurma.svg',
    title: 'Tembak',
    touch:
      'Ketuk tujuan untuk menembak, atau geser lalu lepas. Jaga bola agar tidak masuk gerbang!',
    desktop: 'Klik kiri untuk menembak. Cegah bola mencapai gerbang gapura!',
  },
  {
    icon: 'assets/images/balls/ketupat.svg',
    title: 'Cocokkan 3+',
    touch:
      'Gabungkan minimal 3 takjil sejenis untuk menghapus dan memicu reaksi berantai.',
    desktop:
      'Gabungkan minimal 3 takjil sejenis untuk menghapus dan memicu reaksi berantai.',
  },
];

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
    this.currentSlide = 0;
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;

    const dotsHtml = STEPS.map(
      (_, idx) =>
        `<button type="button" class="howto-dot" data-slide="${idx}" aria-label="Langkah ${idx + 1}"></button>`
    ).join('');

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
            <div id="howto-slide-host"></div>
          </div>
          <div class="howto-dots" role="tablist" aria-label="Langkah permainan">
            ${dotsHtml}
          </div>
          <div class="btn-row howto-actions">
            <button type="button" id="btn-howto-catalog" class="arcade-btn btn-secondary">Lihat Katalog Bola</button>
            <button type="button" id="btn-howto-action" class="arcade-btn btn-primary">Lanjut</button>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.el);

    this.slideHost = this.el.querySelector('#howto-slide-host');
    this.dots = Array.from(this.el.querySelectorAll('.howto-dot'));
    this.closeBtn = this.el.querySelector('#btn-howto-close');
    this.catalogBtn = this.el.querySelector('#btn-howto-catalog');
    this.actionBtn = this.el.querySelector('#btn-howto-action');

    this.closeBtn.addEventListener('click', () => this._confirm());

    this.catalogBtn.addEventListener('click', () => {
      this.hide();
      if (this.onCatalog) this.onCatalog();
    });

    this.actionBtn.addEventListener('click', () => this._nextOrConfirm());

    this.dots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        this.currentSlide = idx;
        this._renderSlide();
      });
    });

    this._onKeyDown = (e) => {
      if (!this.isOpen()) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this._nextOrConfirm();
      } else if (e.code === 'Escape' && this.mode === 'info') {
        e.preventDefault();
        e.stopImmediatePropagation();
        this._confirm();
      }
    };

    window.addEventListener('keydown', this._onKeyDown, true);
    this._renderSlide();
  }

  _renderSlide() {
    const step = STEPS[this.currentSlide];
    const isLast = this.currentSlide === STEPS.length - 1;
    const isStart = this.mode === 'start';

    const specialNoteHtml = isLast
      ? `<div class="howto-special-note">
           <img src="assets/images/effects/special-ring.svg" width="30" height="30" alt="">
           <span>Bola bercincin emas adalah bola spesial. Cocokkan agar efeknya aktif!</span>
         </div>`
      : '';

    this.slideHost.innerHTML = `
      <div class="howto-slide">
        <div class="howto-illustration">
          <img src="${step.icon}" alt="${step.title}">
        </div>
        <span class="howto-step-badge">Langkah ${this.currentSlide + 1} / ${STEPS.length}</span>
        <div class="howto-text">
          <h3>${step.title.replace('&', '&amp;')}</h3>
          <p>${this.isTouch ? step.touch : step.desktop}</p>
        </div>
        ${specialNoteHtml}
      </div>
    `;

    this.dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === this.currentSlide);
      dot.setAttribute('aria-selected', String(idx === this.currentSlide));
    });

    if (isLast) {
      this.actionBtn.textContent = isStart ? 'Mulai Main' : 'Mengerti';
    } else {
      this.actionBtn.textContent = 'Lanjut';
    }
  }

  _nextOrConfirm() {
    if (this.currentSlide < STEPS.length - 1) {
      this.currentSlide += 1;
      this._renderSlide();
      return;
    }
    this._confirm();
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
    this.currentSlide = 0;
    const isStart = mode === 'start';
    this.catalogBtn.classList.toggle('hidden', isStart);
    this._renderSlide();
    this.el.classList.remove('hidden');
    this.el.querySelector('.howto-body').scrollTop = 0;
    this.actionBtn.focus({ preventScroll: true });
  }

  hide() {
    this.el.classList.add('hidden');
  }
}