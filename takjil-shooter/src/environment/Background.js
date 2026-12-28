import { GAME_CONFIG } from '../config/gameConfig.js';
import { BOARD_PATH_CONFIG } from '../config/pathConfig.js';

const BOARD_SVG_SRCS = {
  ground: 'assets/images/backgrounds/menu-ground.svg',
  tree: 'assets/images/backgrounds/board-tree.svg',
  house: 'assets/images/backgrounds/menu-house.svg',
  warung: 'assets/images/backgrounds/menu-warung.svg',
  gerobak: 'assets/images/backgrounds/board-gerobak.svg',
  bedug: 'assets/images/backgrounds/board-bedug.svg',
  mosque: 'assets/images/backgrounds/menu-mosque.svg',
  fence: 'assets/images/backgrounds/board-fence.svg',
};

const PAL = {
  skyTop: '#6EC6FF',
  skyMid: '#FFD27A',
  skyHorizon: '#FF9E6D',
  grassTop: '#A6D84E',
  grassBase: '#8CC83E',
  grassShade: '#77B831',
  grassTuft: '#63A227',
  outline: '#3D231B',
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

    this.svgAssets = {};
    this._loadPromise = null;
  }

  loadAssets() {
    if (!this._loadPromise) {
      const entries = Object.entries(BOARD_SVG_SRCS);
      this._loadPromise = Promise.all(
        entries.map(([key, src]) => loadImage(src).then((img) => [key, img]))
      ).then((results) => {
        for (const [key, img] of results) {
          this.svgAssets[key] = img;
        }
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

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._drawBoardGrass(ctx, viewW, viewH);
    this._drawBoardMicroDetails(ctx, viewW, viewH, scale, offsetX, offsetY);
    this._drawBoardVillageDecor(ctx, viewW, viewH, scale, offsetX, offsetY);

    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
    this._drawCannonCourtyard(ctx);
    this.path.draw(ctx);
    this._blitOffscreen();
  }

  _drawBoardGrass(ctx, w, h) {
    // Full-screen seamless grass meadow matching menu-ground.svg palette (no sky)
    ctx.fillStyle = PAL.grassTop;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = PAL.grassBase;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.08);
    ctx.quadraticCurveTo(w * 0.25, h * 0.02, w * 0.5, h * 0.07);
    ctx.quadraticCurveTo(w * 0.78, h * 0.12, w, h * 0.06);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    if (this.svgAssets.ground) {
      const groundH = Math.min(200, Math.max(110, h * 0.2));
      ctx.drawImage(this.svgAssets.ground, 0, h - groundH, w, groundH);
    } else {
      ctx.fillStyle = PAL.grassShade;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.88);
      ctx.quadraticCurveTo(w * 0.3, h * 0.84, w * 0.62, h * 0.89);
      ctx.quadraticCurveTo(w * 0.84, h * 0.92, w, h * 0.87);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawBoardMicroDetails(ctx, w, h, scale, offsetX, offsetY) {
    const tufts = [
      [0.05, 0.35], [0.12, 0.58], [0.22, 0.44], [0.24, 0.86],
      [0.76, 0.18], [0.81, 0.45], [0.88, 0.88], [0.94, 0.41],
      [0.08, 0.92], [0.77, 0.76], [0.20, 0.19], [0.85, 0.16],
    ];
    ctx.save();
    ctx.strokeStyle = PAL.grassTuft;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const boardMaxY = (GAME_CONFIG.layout.boardHeight - 28) * scale;
    for (const [rx, ry] of tufts) {
      const x = w * rx;
      const y = h * ry;
      if (h >= w && y > offsetY + 30 * scale && y < offsetY + boardMaxY) continue;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 3);
      ctx.lineTo(x - 8, y - 4);
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x, y - 6);
      ctx.moveTo(x + 5, y + 3);
      ctx.lineTo(x + 8, y - 4);
      ctx.stroke();
    }

    const flowers = [
      [0.09, 0.37, '#FFE066'], [0.17, 0.62, '#FFF8EC'], [0.25, 0.46, '#FFE066'],
      [0.78, 0.44, '#FFF8EC'], [0.82, 0.86, '#FFE066'], [0.92, 0.39, '#FFF8EC'],
      [0.14, 0.89, '#FFE066'], [0.76, 0.69, '#FFF8EC'],
    ];
    for (const [rx, ry, col] of flowers) {
      const x = w * rx;
      const y = h * ry;
      if (h >= w && y > offsetY + 30 * scale && y < offsetY + boardMaxY) continue;
      ctx.fillStyle = col;
      ctx.strokeStyle = PAL.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const stones = [
      [0.19, 0.64, 9, 5], [0.82, 0.48, 10, 5.5], [0.23, 0.91, 8, 4.5], [0.79, 0.88, 9, 5],
    ];
    for (const [rx, ry, sx, sy] of stones) {
      const x = w * rx;
      const y = h * ry;
      if (h >= w && y > offsetY + 30 * scale && y < offsetY + boardMaxY) continue;
      ctx.fillStyle = '#B8AE9E';
      ctx.strokeStyle = PAL.outline;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(x, y, sx, sy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Small bushes inside the board's calm inner meadow corners (desktop only)
    if (w > h) {
      const innerBushes = [
        { bx: 318, by: 455 },
        { bx: 482, by: 480 },
        { bx: 330, by: 675 },
      ];
      for (const b of innerBushes) {
        const x = offsetX + b.bx * scale;
        const y = offsetY + b.by * scale;
        const r = 10 * scale;
        ctx.fillStyle = '#6BB838';
        ctx.strokeStyle = PAL.outline;
        ctx.lineWidth = Math.max(1.4, 2 * scale);
        ctx.beginPath();
        ctx.arc(x - r * 0.55, y, r * 0.65, Math.PI, 0);
        ctx.arc(x + r * 0.25, y - r * 0.2, r * 0.75, Math.PI, 0);
        ctx.arc(x + r * 0.85, y, r * 0.55, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Portrait: only small grass tufts & a few flowers in spacious inner meadow (no bush mounds)
      const ys = GAME_CONFIG.layout.yScale;
      const innerAccents = [
        { bx: 300, by: 410 * ys, type: 'flower', col: '#FFE066' },
        { bx: 495, by: 645 * ys, type: 'flower', col: '#FFF8EC' },
        { bx: 465, by: 705 * ys, type: 'tuft' },
        { bx: 285, by: 540 * ys, type: 'tuft' },
      ];
      for (const a of innerAccents) {
        const ax = offsetX + a.bx * scale;
        const ay = offsetY + a.by * scale;
        if (a.type === 'flower') {
          ctx.fillStyle = a.col;
          ctx.strokeStyle = PAL.outline;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ax, ay, Math.max(2.2, 3 * scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.strokeStyle = PAL.grassTuft;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(ax - 3, ay + 2);
          ctx.lineTo(ax - 5, ay - 3);
          ctx.moveTo(ax, ay + 2);
          ctx.lineTo(ax, ay - 4);
          ctx.moveTo(ax + 3, ay + 2);
          ctx.lineTo(ax + 5, ay - 3);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  _drawLightBush(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(62, 110, 30, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, r * 1.2, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#84D14B';
    ctx.strokeStyle = PAL.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x - r * 0.62, y, r * 0.62, Math.PI, 0);
    ctx.arc(x, y - r * 0.24, r * 0.78, Math.PI, 0);
    ctx.arc(x + r * 0.62, y, r * 0.62, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawSvgFitted(ctx, img, x, y, targetW) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const h = targetW * (img.naturalHeight / img.naturalWidth);
    ctx.drawImage(img, x, y - h, targetW, h);
  }

  _drawBoardVillageDecor(ctx, viewW, viewH, scale, offsetX, offsetY) {
    if (viewH >= viewW) {
      this._drawPortraitVillageDecor(ctx, viewW, viewH, scale, offsetX, offsetY);
      return;
    }

    const assets = this.svgAssets;
    const boardRight = offsetX + BOARD_PATH_CONFIG.boardWidth * scale;
    const sideSpace = Math.min(offsetX, viewW - boardRight);

    if (sideSpace < 160) return;

    const k = Math.min(1, sideSpace / 528);
    const pad = Math.max(6, 14 * k);

    // LEFT SIDE (top to bottom): 2 trees + warung, house, gerobak + villagers, big bottom-left tree
    this._drawSvgFitted(ctx, assets.tree, pad - 6 * k, viewH * 0.24, 118 * k);
    this._drawSvgFitted(ctx, assets.tree, pad + 68 * k, viewH * 0.30, 148 * k);
    this._drawSvgFitted(ctx, assets.warung, Math.min(offsetX - 188 * k, pad + 215 * k), viewH * 0.38, 178 * k);

    this._drawSvgFitted(ctx, assets.fence, pad + 8 * k, viewH * 0.60, 108 * k);
    this._drawSvgFitted(ctx, assets.house, pad + 12 * k, viewH * 0.58, 226 * k);

    this._drawSvgFitted(ctx, assets.gerobak, Math.min(offsetX - 240 * k, pad + 148 * k), viewH * 0.80, 232 * k);
    this._drawSvgFitted(ctx, assets.tree, pad - 4 * k, viewH * 0.96, 186 * k);

    // RIGHT SIDE (top to bottom): tree, bedug + villagers, mosque, bottom-right tree
    const rEdge = viewW - pad;
    this._drawSvgFitted(ctx, assets.tree, rEdge - 188 * k, viewH * 0.31, 168 * k);
    this._drawSvgFitted(ctx, assets.fence, rEdge - 104 * k, viewH * 0.43, 102 * k);
    this._drawSvgFitted(ctx, assets.bedug, Math.max(boardRight + 10 * k, rEdge - 485 * k), viewH * 0.38, 238 * k);

    this._drawSvgFitted(ctx, assets.mosque, rEdge - 365 * k, viewH * 0.74, 330 * k);
    this._drawSvgFitted(ctx, assets.tree, rEdge - 178 * k, viewH * 0.91, 164 * k);
  }

  _drawPortraitVillageDecor(ctx, viewW, viewH, scale, offsetX, offsetY) {
    const assets = this.svgAssets;
    const hudTop = 62;
    const trackTop = offsetY + 42 * scale;
    const trackBot = offsetY + (GAME_CONFIG.layout.boardHeight - 38) * scale;
    const topSpace = Math.max(0, trackTop - hudTop);
    const botSpace = Math.max(0, viewH - trackBot);
    const boardRight = offsetX + BOARD_PATH_CONFIG.boardWidth * scale;

    if (topSpace >= 42) {
      const topBaseY = trackTop - 6;
      const maxTopH = topSpace - 6;

      // Left cluster: larger tree + smaller overlapping tree + light-green base bush
      const leftBigH = Math.min(maxTopH, 86);
      const leftBigW = leftBigH * (240 / 260);
      const leftSmallH = leftBigH * 0.72;
      const leftSmallW = leftSmallH * (240 / 260);
      this._drawSvgFitted(ctx, assets.tree, 8, topBaseY, leftBigW);
      this._drawSvgFitted(ctx, assets.tree, 8 + leftBigW * 0.62, topBaseY + 2, leftSmallW);
      this._drawLightBush(ctx, 8 + leftBigW * 0.56, topBaseY + 2, Math.min(13, topSpace * 0.16));

      // Right cluster: asymmetric sizing (slightly smaller big tree + wider small tree), center left open
      const rightBigH = Math.min(maxTopH * 0.92, 78);
      const rightBigW = rightBigH * (240 / 260);
      const rightSmallH = rightBigH * 0.78;
      const rightSmallW = rightSmallH * (240 / 260);
      this._drawSvgFitted(ctx, assets.tree, viewW - 8 - rightBigW, topBaseY, rightBigW);
      this._drawSvgFitted(ctx, assets.tree, viewW - 8 - rightBigW * 0.62 - rightSmallW, topBaseY + 2, rightSmallW);
      this._drawLightBush(ctx, viewW - 8 - rightBigW * 0.56, topBaseY + 2, Math.min(12, topSpace * 0.15));
    }

    // 2. BOTTOM AREA: cohesive village row on one ground line (house, tree, fence, mosque), clear of bottom-right buttons
    if (botSpace >= 76) {
      const groundLineY = viewH - 14;
      const maxBotH = botSpace - 14;
      const btnReserveRight = 132;
      const usableW = viewW - btnReserveRight;

      const houseH = Math.min(maxBotH * 0.84, 94);
      const houseW = houseH * (280 / 210);
      const treeH = Math.min(maxBotH * 0.80, 88);
      const treeW = treeH * (240 / 260);
      const mosqueH = Math.min(maxBotH * 0.96, 122);
      const mosqueW = mosqueH * (320 / 290);
      const fenceW = Math.min(54, Math.max(36, usableW * 0.14));

      // Pack village row tightly along groundLineY
      const totalRowW = houseW + treeW * 0.75 + fenceW + mosqueW - 14;
      const fitScale = Math.min(1, (usableW - 16) / totalRowW);

      const hW = houseW * fitScale;
      const tW = treeW * fitScale;
      const fW = fenceW * fitScale;
      const mW = mosqueW * fitScale;

      const startX = Math.max(8, (usableW - (hW + tW * 0.75 + fW + mW - 14 * fitScale)) * 0.5);
      const treeX = startX + hW - 10 * fitScale;
      const fenceX = treeX + tW * 0.78;
      const mosqueX = fenceX + fW - 4 * fitScale;

      this._drawSvgFitted(ctx, assets.tree, treeX, groundLineY, tW);
      this._drawSvgFitted(ctx, assets.house, startX, groundLineY, hW);
      this._drawSvgFitted(ctx, assets.fence, fenceX, groundLineY, fW);
      this._drawSvgFitted(ctx, assets.mosque, mosqueX, groundLineY, mW);
    }

    // 3. SIDE MARGINS: only trees if wide enough (e.g. 768x1024), no bush mounds
    const sideSpace = Math.min(offsetX, viewW - boardRight);
    if (sideSpace >= 56) {
      const sideTreeW = Math.min(sideSpace - 8, 66);
      this._drawSvgFitted(ctx, assets.tree, 4, viewH * 0.50, sideTreeW);
      this._drawSvgFitted(ctx, assets.tree, viewW - 4 - sideTreeW, viewH * 0.50, sideTreeW);
    }
  }

  _drawCannonCourtyard(ctx) {
    const cx = GAME_CONFIG.layout.cannonX;
    const cy = GAME_CONFIG.layout.cannonY;
    const cs = GAME_CONFIG.layout.cannonScale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(cs, cs);

    // Soft bottom-right contact shadow
    ctx.fillStyle = 'rgba(72, 42, 30, 0.24)';
    ctx.beginPath();
    ctx.arc(5, 7, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PAL.cream;
    ctx.strokeStyle = PAL.wood;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.creamLight;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  updateAndDraw(dt) {
    if (!this.mode || this.mode !== 'menu') return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      this.time += dt;
    }

    this._blitOffscreen();

    const ctx = this.ctx;
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._drawMenuClouds(ctx, width, height, reduced ? 0 : this.time);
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
