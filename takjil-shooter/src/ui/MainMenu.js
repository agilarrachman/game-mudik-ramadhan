export class MainMenu {
  constructor(container, { onPlay, onHowToPlay, onCatalog, onSettings }) {
    this.countFrame = 0;
    this.el = document.createElement('div');
    this.el.className = 'screen-overlay menu-overlay hidden';
    this.el.innerHTML = `
      <div class="menu-decor" aria-hidden="true">
        <div class="decor-layer decor-bunting">
          <svg class="bunting-svg-mobile" viewBox="0 0 400 52" preserveAspectRatio="xMidYMin meet">
            <g stroke="#3D231B" stroke-width="2" stroke-linejoin="round">
              <path d="M8 6.3 L28 11.2 L18 35.2 Z" fill="#E4432F"></path>
              <path d="M41 13.8 L61 16.7 L51 40.7 Z" fill="#FFC233"></path>
              <path d="M74 18.0 L94 18.9 L84 42.9 Z" fill="#4CC417"></path>
              <path d="M107 18.9 L127 17.9 L117 42.9 Z" fill="#1291F4"></path>
              <path d="M140 16.6 L160 13.6 L150 40.6 Z" fill="#F6E7D0"></path>
              <path d="M173 11.0 L193 6.0 L183 35.0 Z" fill="#E4432F"></path>
              <path d="M206 5.7 L226 10.8 L216 34.8 Z" fill="#FFC233"></path>
              <path d="M239 13.4 L259 16.5 L249 40.5 Z" fill="#4CC417"></path>
              <path d="M272 17.8 L292 18.9 L282 42.9 Z" fill="#1291F4"></path>
              <path d="M305 19.0 L325 18.1 L315 43.0 Z" fill="#F6E7D0"></path>
              <path d="M338 16.8 L358 14.0 L348 40.8 Z" fill="#E4432F"></path>
              <path d="M371 11.4 L391 6.6 L381 35.4 Z" fill="#FFC233"></path>
            </g>
            <path d="M0 4 Q100 34 200 4 Q300 34 400 4" fill="none" stroke="#5C392E" stroke-width="3"></path>
          </svg>
          <svg class="bunting-svg" viewBox="0 0 1200 72" preserveAspectRatio="xMidYMin slice">
            <path d="M0,12 Q150,40 300,14 T600,14 T900,14 T1200,12" fill="none" stroke="#5C392E" stroke-width="3.5" stroke-linecap="round"/>
            <polygon points="35,19 63,24 44,48" fill="#E4432F" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="88,26 116,28 100,53" fill="#FFC233" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="142,29 170,28 156,54" fill="#4CC417" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="196,28 224,24 212,50" fill="#1193F5" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="248,21 276,16 265,42" fill="#F5E6D0" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="330,10 358,8 345,35" fill="#FFC233" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="384,6 412,5 398,32" fill="#E4432F" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="438,5 466,6 452,33" fill="#4CC417" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="492,7 520,10 505,36" fill="#1193F5" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="642,19 670,24 652,48" fill="#4CC417" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="696,26 724,28 708,53" fill="#E4432F" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="750,29 778,28 764,54" fill="#FFC233" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="804,28 832,24 820,50" fill="#F5E6D0" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="856,21 884,16 873,42" fill="#1193F5" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="935,10 963,8 950,35" fill="#E4432F" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="989,6 1017,5 1003,32" fill="#FFC233" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="1043,5 1071,6 1057,33" fill="#4CC417" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="1097,7 1125,10 1110,36" fill="#F5E6D0" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
            <polygon points="1148,11 1176,13 1161,39" fill="#1193F5" stroke="#5C392E" stroke-width="2.2" stroke-linejoin="round"/>
          </svg>
        </div>

        <div class="decor-layer decor-village">
          <img class="village-ground-img" src="assets/images/backgrounds/menu-ground.svg" alt="" />
          <img class="village-obj village-tree-left" src="assets/images/backgrounds/menu-tree-left.svg" alt="" />
          <img class="village-obj village-house" src="assets/images/backgrounds/menu-house.svg" alt="" />
          <img class="village-obj village-warung" src="assets/images/backgrounds/menu-warung.svg" alt="" />
          <img class="village-obj village-gerobak" src="assets/images/backgrounds/menu-gerobak.svg" alt="" />
          <img class="village-obj village-tree-right" src="assets/images/backgrounds/menu-tree-right.svg" alt="" />
          <img class="village-obj village-mosque" src="assets/images/backgrounds/menu-mosque.svg" alt="" />
          <img class="village-obj village-bedug" src="assets/images/backgrounds/menu-bedug.svg" alt="" />
        </div>

        <div class="decor-layer decor-lanterns">
          <div class="menu-lantern menu-lantern-left">
            <svg viewBox="0 0 64 148" width="56" height="130">
              <line x1="32" y1="0" x2="32" y2="28" stroke="#F6B93B" stroke-width="3.5" />
              <circle cx="32" cy="28" r="5" fill="#E5A93B" stroke="#331F16" stroke-width="2.5" />
              <path d="M18 33 h28 l6 12 H12 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <rect x="14" y="45" width="36" height="48" rx="12" fill="#F6B93B" stroke="#331F16" stroke-width="3" />
              <rect x="21" y="51" width="22" height="36" rx="7" fill="#FFF3D9" opacity="0.92" />
              <path d="M24 56 v26 M40 56 v26" stroke="#E5A93B" stroke-width="2" opacity="0.7" />
              <path d="M16 93 h32 l-8 12 H24 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <line x1="32" y1="105" x2="32" y2="132" stroke="#C84534" stroke-width="4" stroke-linecap="round" />
              <circle cx="32" cy="134" r="4" fill="#FFE27A" stroke="#331F16" stroke-width="2" />
            </svg>
          </div>
          <div class="menu-lantern menu-lantern-right">
            <svg viewBox="0 0 64 148" width="56" height="130">
              <line x1="32" y1="0" x2="32" y2="28" stroke="#F6B93B" stroke-width="3.5" />
              <circle cx="32" cy="28" r="5" fill="#E5A93B" stroke="#331F16" stroke-width="2.5" />
              <path d="M18 33 h28 l6 12 H12 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <rect x="14" y="45" width="36" height="48" rx="12" fill="#F6B93B" stroke="#331F16" stroke-width="3" />
              <rect x="21" y="51" width="22" height="36" rx="7" fill="#FFF3D9" opacity="0.92" />
              <path d="M24 56 v26 M40 56 v26" stroke="#E5A93B" stroke-width="2" opacity="0.7" />
              <path d="M16 93 h32 l-8 12 H24 z" fill="#8C5714" stroke="#331F16" stroke-width="3" stroke-linejoin="round" />
              <line x1="32" y1="105" x2="32" y2="132" stroke="#279A6A" stroke-width="4" stroke-linecap="round" />
              <circle cx="32" cy="134" r="4" fill="#FFE27A" stroke="#331F16" stroke-width="2" />
            </svg>
          </div>
        </div>
      </div>

      <div class="menu-shell">
        <header class="menu-title">
          <span class="edition-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M14 3a9 9 0 1 0 7 14.5A7.5 7.5 0 0 1 14 3z" fill="#FFE27A" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
            </svg>
            Edisi Hari Raya
          </span>

          <div class="game-logo-wrap">
            <svg class="logo-ornament logo-ornament-left" viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
              <polygon points="24,4 44,24 24,44 4,24" fill="#49CF92" stroke="#331F16" stroke-width="3.5" stroke-linejoin="round" />
              <polygon points="24,11 37,24 24,37 11,24" fill="#279A6A" stroke="#FFE27A" stroke-width="2" stroke-linejoin="round" />
              <path d="M17 17 L31 31 M31 17 L17 31" stroke="#FFF3D9" stroke-width="2" opacity="0.65" />
            </svg>

            <h1 class="game-logo" aria-label="Takjil Shooter">
              <span class="logo-top">
                <span class="logo-top-stroke" aria-hidden="true">TAKJIL</span>
                <span class="logo-top-fill">TAKJIL</span>
              </span>
              <span class="logo-ribbon-wrap">
                <span class="logo-ribbon">SHOOTER</span>
              </span>
            </h1>

            <svg class="logo-ornament logo-ornament-right" viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
              <path d="M28 6a17 17 0 1 0 14 27.5A14 14 0 0 1 28 6z" fill="#FFE27A" stroke="#331F16" stroke-width="3.5" stroke-linejoin="round" />
              <polygon points="36,11 38,16 43,16.5 39,20 40,25 36,22.5 32,25 33,20 29,16.5 34,16" fill="#FFF3D9" stroke="#331F16" stroke-width="2" stroke-linejoin="round" />
            </svg>
          </div>

          <p class="game-tagline">Cocokkan takjil, jaga gerbang kampung!</p>
        </header>

        <div class="menu-stage-mascot" aria-hidden="true">
          <div class="mascot-glow"></div>
          <img class="float-ball fb-1" src="assets/images/balls/kurma.svg" alt="">
          <img class="float-ball fb-2" src="assets/images/balls/ketupat.svg" alt="">
          <div class="mascot-cannon-pedestal">
            <img class="mascot-cannon" src="assets/images/cannon/lantern-cannon.svg" alt="">
          </div>
          <img class="float-ball fb-3" src="assets/images/balls/nastar.svg" alt="">
          <img class="float-ball fb-4" src="assets/images/balls/kolak.svg" alt="">
          <img class="float-ball fb-5" src="assets/images/balls/lapis.svg" alt="">
        </div>

        <div class="menu-actions">
          <button id="btn-play" class="arcade-btn btn-primary btn-play-hero">Main</button>

          <div class="menu-secondary-grid">
            <button id="btn-howto" class="arcade-btn btn-secondary btn-menu-sec">Cara Main</button>
            <button id="btn-catalog" class="arcade-btn btn-secondary btn-menu-sec">Katalog</button>
            <button id="btn-settings" class="arcade-btn btn-menu-sec">Pengaturan</button>
          </div>

          <div class="menu-footer-row">
            <a href="../index.html" id="btn-back-catalog" class="menu-link">
              <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M4 13L14 5L24 13V23C24 24.1 23.1 25 22 25H6C4.9 25 4 24.1 4 23V13Z" fill="#D4954B" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
                <path d="M2.5 13.5L14 4L25.5 13.5" stroke="#FFE27A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M2.5 13.5L14 4L25.5 13.5" stroke="#331F16" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                <path d="M11 25V17.5C11 15.8 12.3 14.5 14 14.5C15.7 14.5 17 15.8 17 17.5V25H11Z" fill="#279A6A" stroke="#331F16" stroke-width="2.4" stroke-linejoin="round" />
                <circle cx="15.2" cy="20" r="1" fill="#FFE27A" />
              </svg>
              <span>Beranda</span>
            </a>

            <div class="menu-record" aria-label="Skor Rekor Terbaik">
              <span class="trophy-emblem" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                  <path d="M8 5H20V12.5C20 15.8 17.3 18.5 14 18.5C10.7 18.5 8 15.8 8 12.5V5Z" fill="#FFD24A" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
                  <path d="M14 5H20V12.5C20 15.8 17.3 18.5 14 18.5V5Z" fill="#FFAE1F" />
                  <path d="M8 5H20V12.5C20 15.8 17.3 18.5 14 18.5C10.7 18.5 8 15.8 8 12.5V5Z" stroke="#331F16" stroke-width="2.6" stroke-linejoin="round" />
                  <path d="M8 7.5H5.2C4.1 7.5 3.2 8.4 3.2 9.5V10.8C3.2 12.7 4.7 14.2 6.6 14.2H8" stroke="#331F16" stroke-width="2.4" stroke-linecap="round" />
                  <path d="M20 7.5H22.8C23.9 7.5 24.8 8.4 24.8 9.5V10.8C24.8 12.7 23.3 14.2 21.4 14.2H20" stroke="#331F16" stroke-width="2.4" stroke-linecap="round" />
                  <rect x="12" y="18" width="4" height="4" fill="#F6B93B" stroke="#331F16" stroke-width="2.2" />
                  <rect x="8.5" y="21.5" width="11" height="3.5" rx="1.5" fill="#C98216" stroke="#331F16" stroke-width="2.4" />
                  <path d="M15.2 8.2a3.2 3.2 0 1 0 2.5 5.1A2.7 2.7 0 0 1 15.2 8.2Z" fill="#FFF3D9" />
                </svg>
              </span>
              <span class="record-label">Rekor</span>
              <strong id="menu-best-score">0</strong>
            </div>
          </div>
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
    this.el.classList.remove('hidden');
    this._countUp(bestScore);
  }

  hide() {
    cancelAnimationFrame(this.countFrame);
    this.el.classList.add('hidden');
  }

  _countUp(target) {
    cancelAnimationFrame(this.countFrame);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion || target <= 0) {
      this.bestScoreEl.textContent = target.toLocaleString('id-ID');
      return;
    }

    const delay = 500;
    const duration = 850;
    const startTime = performance.now() + delay;
    this.bestScoreEl.textContent = '0';

    const tick = (now) => {
      const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      this.bestScoreEl.textContent = Math.round(target * eased).toLocaleString('id-ID');
      if (progress < 1) this.countFrame = requestAnimationFrame(tick);
    };

    this.countFrame = requestAnimationFrame(tick);
  }
}