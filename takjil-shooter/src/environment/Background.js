import { BOARD_PATH_CONFIG } from '../config/pathConfig.js';

const DESKTOP_BG_SRC = 'assets/images/backgrounds/village-board-desktop.webp';
const PORTRAIT_BG_SRC = 'assets/images/backgrounds/village-board-portrait.webp';

const PAL = {
  skyTop: '#6EC6FF',
  skyMid: '#FFD27A',
  skyHorizon: '#FF9E6D',
  grassBase: '#8FD14F',
  cream: '#F2E4CE',
  creamLight: '#FAF1E2',
  creamShade: '#DFC9AA',
  wood: '#996B58',
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export class Background {
  constructor(bgCanvas, path) {
    this.canvas = bgCanvas;
    this.ctx = bgCanvas.getContext('2d');
    this.path = path;

    this.offscreen = document.createElement('canvas');
    this.offscreenCtx = this.offscreen.getContext('2d');

    this.mode = null;
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.time = 0;

    this.desktopImg = null;
    this.portraitImg = null;
    this._loadPromise = null;
  }

  loadAssets() {
    if (!this._loadPromise) {
      this._loadPromise = Promise.all([
        loadImage(DESKTOP_BG_SRC),
        loadImage(PORTRAIT_BG_SRC),
      ]).then(([desktop, portrait]) => {
        this.desktopImg = desktop;
        this.portraitImg = portrait;
        if (this.mode === 'board') {
          this.renderStatic(this.dpr, this.scale, this.offsetX, this.offsetY);
        }
      });
    }
    return this._loadPromise;
  }

  _syncOffscreenSize() {
    if (
      this.offscreen.width !== this.canvas.width ||
      this.offscreen.height !== this.canvas.height
    ) {
      this.offscreen.width = this.canvas.width;
      this.offscreen.height = this.canvas.height;
    }
  }

  _blitOffscreen() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.offscreen, 0, 0);
  }

  renderMenu(dpr) {
    this.mode = 'menu';
    this.dpr = dpr;
    this._syncOffscreenSize();

    const ctx = this.offscreenCtx;
    const width = this.offscreen.width / dpr;
    const height = this.offscreen.height / dpr;
    const unit = Math.min(1.15, Math.max(0.5, width / 1100));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._drawMenuSky(ctx, width, height);
    this._drawMenuSun(ctx, width, height, unit);
    this._drawMenuHilal(ctx, width, unit);

    this.updateAndDraw(0);
  }

  renderStatic(dpr, scale, offsetX, offsetY) {
    this.mode = 'board';
    this.dpr = dpr;
    this.scale = scale;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this._syncOffscreenSize();

    const width = this.offscreen.width;
    const height = this.offscreen.height;
    const ctx = this.offscreenCtx;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAL.grassBase;
    ctx.fillRect(0, 0, width, height);

    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

    const viewW = width / dpr;
    const viewH = height / dpr;
    const visLeft = -offsetX / scale;
    const visRight = (viewW - offsetX) / scale;
    const visTop = -offsetY / scale;
    const visBot = (viewH - offsetY) / scale;
    const isPortrait = viewH > viewW;

    if (isPortrait && this.portraitImg) {
      this._drawPortraitImage(ctx, this.portraitImg, visLeft, visRight, visTop, visBot);
    } else if (!isPortrait && this.desktopImg) {
      this._drawDesktopImage(ctx, this.desktopImg, visLeft, visRight, visTop, visBot);
    }

    this._drawCannonCourtyard(ctx);
    this.path.draw(ctx);
    this.updateAndDraw(0);
  }

  _drawDesktopImage(ctx, img, visLeft, visRight, visTop, visBot) {
    const visW = visRight - visLeft;
    const visH = visBot - visTop;
    const imgAspect = img.naturalWidth / img.naturalHeight;

    // Ensure the central 44% open meadow spans at least 820 board units (covers 0..800 track)
    // and the image covers the full viewport height & width.
    const minDrawWForMeadow = 820 / 0.44;
    const drawW = Math.max(visW, visH * imgAspect, minDrawWForMeadow);
    const drawH = drawW / imgAspect;

    const dx = 400 - drawW * 0.5;
    const dy = 500 - drawH * 0.5;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  _drawPortraitImage(ctx, img, visLeft, visRight, visTop, visBot) {
    const imgW = img.naturalWidth;
    const imgH = img.naturalHeight;
    const visW = visRight - visLeft;
    const drawW = Math.max(visW, 820);
    const dx = 400 - drawW * 0.5;
    const scaleToBoard = drawW / imgW;

    // Source split ratios matching the portrait illustration:
    // Top ~28.2% Pasar Takjil, Middle ~45.3% calm meadow, Bottom ~26.5% Halaman Masjid
    const topSrcH = Math.round(imgH * 0.282);
    const midSrcY = topSrcH;
    const midSrcH = Math.round(imgH * 0.453);
    const botSrcY = midSrcY + midSrcH;
    const botSrcH = imgH - botSrcY;

    const trackTop = 26;
    const trackBot = 974;

    // Preserve natural aspect ratio for top and bottom bands so houses/mosque/people
    // never look squished on shorter portrait viewports.
    const natTopH = topSrcH * scaleToBoard;
    const natBotH = botSrcH * scaleToBoard;

    // 1. Middle calm meadow behind the entire track
    ctx.drawImage(
      img,
      0,
      midSrcY,
      imgW,
      midSrcH,
      dx,
      trackTop - 2,
      drawW,
      trackBot - trackTop + 4
    );

    // 2. Top village band anchored just above trackTop (clips cleanly if taller than visTop)
    if (trackTop > visTop) {
      const topY = trackTop - natTopH;
      if (topY > visTop) {
        // Fill any extra headroom above the top band with seamless top-edge grass
        ctx.drawImage(img, 0, 0, imgW, 24, dx, visTop, drawW, topY - visTop + 2);
      }
      ctx.drawImage(img, 0, 0, imgW, topSrcH, dx, topY, drawW, natTopH + 2);
    }

    // 3. Bottom mosque & bedug band anchored just below trackBot
    if (visBot > trackBot) {
      ctx.drawImage(img, 0, botSrcY, imgW, botSrcH, dx, trackBot - 2, drawW, natBotH + 2);
      const botEnd = trackBot + natBotH;
      if (visBot > botEnd) {
        ctx.drawImage(img, 0, imgH - 24, imgW, 24, dx, botEnd - 2, drawW, visBot - botEnd + 4);
      }
    }
  }

  _drawCannonCourtyard(ctx) {
    const cx = BOARD_PATH_CONFIG.cannon.x;
    const cy = BOARD_PATH_CONFIG.cannon.y;

    ctx.save();
    // Soft bottom-right contact shadow
    ctx.fillStyle = 'rgba(72, 42, 30, 0.24)';
    ctx.beginPath();
    ctx.arc(cx + 5, cy + 7, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PAL.cream;
    ctx.strokeStyle = PAL.wood;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.creamLight;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  updateAndDraw(dt) {
    if (!this.mode) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      this.time += dt;
    }

    this._blitOffscreen();

    if (this.mode === 'menu') {
      const ctx = this.ctx;
      const width = this.canvas.width / this.dpr;
      const height = this.canvas.height / this.dpr;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._drawMenuClouds(ctx, width, height, reduced ? 0 : this.time);
    }
  }

  /* ========================================================================
     MENU UTAMA: Langit Sore, Matahari Terbenam, Hilal Tipis, Awan Empuk
     ======================================================================== */

  _drawMenuSky(ctx, width, height) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, PAL.skyTop);
    sky.addColorStop(0.54, PAL.skyMid);
    sky.addColorStop(1, PAL.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
  }

  _drawMenuSun(ctx, width, height, unit) {
    const sunX = width * 0.5;
    const sunY = height * 0.72;
    const sunR = 66 + unit * 36;

    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.4);
    halo.addColorStop(0, 'rgba(255, 240, 170, 0.75)');
    halo.addColorStop(0.45, 'rgba(255, 210, 122, 0.32)');
    halo.addColorStop(1, 'rgba(255, 158, 109, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, Math.max(0, sunY - sunR * 3.4), width, sunR * 5);

    ctx.save();
    ctx.fillStyle = '#FFE88A';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawMenuHilal(ctx, width, unit) {
    const r = 24 + unit * 16;
    const cx = Math.min(width - r - 48, width * 0.5 + 240 * unit);
    const cy = r + 76;

    ctx.save();
    const glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 2.1);
    glow.addColorStop(0, 'rgba(255, 248, 220, 0.45)');
    glow.addColorStop(1, 'rgba(255, 248, 220, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    ctx.arc(cx + r * 0.38, cy - r * 0.16, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = PAL.creamLight;
    ctx.fill('evenodd');
    ctx.restore();
  }

  _drawMenuClouds(ctx, width, height, time) {
    const clouds = [
      { baseX: 0.14, y: 0.18, s: 1.05, speed: 7 },
      { baseX: 0.78, y: 0.22, s: 0.9, speed: 5.5 },
      { baseX: 0.32, y: 0.34, s: 0.72, speed: 4.5 },
      { baseX: 0.88, y: 0.4, s: 0.8, speed: 6 },
    ];

    for (const c of clouds) {
      const span = width + 260;
      const cx = ((c.baseX * width + time * c.speed) % span) - 130;
      const cy = height * c.y;
      this._drawFluffyCloud(ctx, cx, cy, c.s);
    }
  }

  _drawFluffyCloud(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha = 0.88;

    ctx.fillStyle = '#FFE0B5';
    ctx.beginPath();
    ctx.roundRect(-52, -4, 104, 28, 14);
    ctx.fill();

    ctx.fillStyle = PAL.creamLight;
    ctx.beginPath();
    ctx.arc(-26, -4, 20, 0, Math.PI * 2);
    ctx.arc(0, -14, 26, 0, Math.PI * 2);
    ctx.arc(28, -5, 19, 0, Math.PI * 2);
    ctx.roundRect(-44, -8, 90, 26, 13);
    ctx.fill();
    ctx.restore();
  }
}
