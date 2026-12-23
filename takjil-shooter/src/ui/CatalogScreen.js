import { SPECIAL_CATALOG } from '../config/powerUpConfig.js';

export class CatalogScreen {
  constructor(container, { onBack }) {
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay hidden';

    const cardsHtml = SPECIAL_CATALOG.map((item) => {
      const badgeHtml = item.badgeSrc
        ? `<img class="cat-ring" src="assets/images/effects/special-ring.svg" alt="" aria-hidden="true">
           <img class="cat-badge" src="${item.badgeSrc}" alt="" aria-hidden="true">`
        : '';

      return `
        <div class="catalog-card">
          <div class="catalog-icon">
            <img class="cat-base" src="${item.baseBallSrc}" alt="${item.name}">
            ${badgeHtml}
          </div>
          <div class="catalog-info">
            <h3>${item.name}</h3>
            <p>${item.description}</p>
            <div class="catalog-tip"><strong>Tip:</strong> ${item.tip}</div>
          </div>
        </div>
      `;
    }).join('');

    this.el.innerHTML = `
      <div class="arcade-panel menu-card wide-card catalog-panel">
        <h2 class="panel-ribbon">Katalog Bola Spesial</h2>
        <button type="button" id="btn-catalog-close" class="panel-close-btn" aria-label="Tutup">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6L18 18M18 6L6 18" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" />
          </svg>
        </button>
        <div class="panel-paper panel-paper-scroll">
          <div class="catalog-list">${cardsHtml}</div>
          <button id="btn-catalog-back" class="arcade-btn btn-primary" style="min-width:190px;">Kembali</button>
        </div>
      </div>
    `;

    container.appendChild(this.el);
    this.el.querySelector('#btn-catalog-back').addEventListener('click', onBack);
    this.el.querySelector('#btn-catalog-close').addEventListener('click', onBack);
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
