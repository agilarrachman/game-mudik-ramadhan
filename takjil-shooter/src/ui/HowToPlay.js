export class HowToPlay {
  constructor(container, { onBack, onCatalog }) {
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden';
    this.el.innerHTML = `
      <div class="arcade-panel menu-card wide-card howto-panel">
        <h2 class="panel-title">Cara Bermain</h2>
        <div class="howto-steps">
          <div class="howto-step">
            <img src="assets/images/cannon/lantern-cannon.svg" width="44" height="44" alt="Bidik & Tukar">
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
          <button id="btn-howto-back" class="arcade-btn btn-primary" style="min-width:160px;">Mengerti</button>
        </div>
      </div>
    `;

    container.appendChild(this.el);
    this.el.querySelector('#btn-howto-catalog').addEventListener('click', onCatalog);
    this.el.querySelector('#btn-howto-back').addEventListener('click', onBack);
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
