import { GAME_CONFIG } from '../config/gameConfig.js';
import { BOARD_PATH_CONFIG } from '../config/pathConfig.js';

function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Background {
  constructor(bgCanvas, path) {
    this.canvas = bgCanvas;
    this.ctx = bgCanvas.getContext('2d');
    this.path = path;
  }

  renderStatic(dpr, scale, offsetX, offsetY) {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const ctx = this.ctx;
    const pal = GAME_CONFIG.palette;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = pal.nightGround;
    ctx.fillRect(0, 0, width, height);

    // Transform into board coordinate space (centered, covers extended left/right/top/bottom seamlessly)
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

    const rng = createSeededRng(20261209);
    const minX = -offsetX / scale - 80;
    const maxX = (width / dpr - offsetX) / scale + 80;
    const minY = -offsetY / scale - 80;
    const maxY = (height / dpr - offsetY) / scale + 80;

    this._drawVillageGround(ctx, minX, maxX, minY, maxY, rng);
    this._drawCourtyardAndPond(ctx);
    this._drawLandmarks(ctx);
    this._drawPathDecorations(ctx, rng);

    // Integrated ground path
    this.path.draw(ctx);
  }

  _drawVillageGround(ctx, minX, maxX, minY, maxY, rng) {
    const pal = GAME_CONFIG.palette;

    // Subtle organic night turf patches across entire viewport
    ctx.fillStyle = pal.nightTurf;
    for (let i = 0; i < 42; i++) {
      const px = minX + rng() * (maxX - minX);
      const py = minY + rng() * (maxY - minY);
      const rx = 45 + rng() * 90;
      const ry = 30 + rng() * 65;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Garden turf pockets inside board
    ctx.fillStyle = pal.gardenTurf;
    const gardens = [
      { x: 400, y: 420, rx: 120, ry: 72 },
      { x: 400, y: 720, rx: 145, ry: 55 },
      { x: 140, y: 150, rx: 75, ry: 55 },
      { x: 660, y: 150, rx: 75, ry: 55 },
    ];
    for (const g of gardens) {
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, g.rx, g.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small grass tufts & pebbles away from path
    ctx.strokeStyle = '#2B4D48';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 95; i++) {
      const gx = minX + rng() * (maxX - minX);
      const gy = minY + rng() * (maxY - minY);
      if (this.path.isNearPath(gx, gy, 54)) continue;
      ctx.beginPath();
      ctx.moveTo(gx - 4, gy + 3);
      ctx.lineTo(gx - 6, gy - 4);
      ctx.moveTo(gx, gy + 3);
      ctx.lineTo(gx + 1, gy - 5);
      ctx.moveTo(gx + 4, gy + 3);
      ctx.lineTo(gx + 7, gy - 3);
      ctx.stroke();
    }
  }

  _drawCourtyardAndPond(ctx) {
    const pal = GAME_CONFIG.palette;

    // Central cannon stone plaza
    const cx = BOARD_PATH_CONFIG.cannon.x;
    const cy = BOARD_PATH_CONFIG.cannon.y;
    ctx.save();
    ctx.fillStyle = pal.courtyardTile;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#3D4E6D';
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Top-down village pond with crescent moon reflection
    const pond = BOARD_PATH_CONFIG.landmarks.pond;
    ctx.save();
    ctx.fillStyle = pal.pathEdge;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx + 7, pond.ry + 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.water;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crescent moon reflection on water
    ctx.fillStyle = '#D4A847';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(pond.x - 14, pond.y - 2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.water;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(pond.x - 9, pond.y - 4, 9, 0, Math.PI * 2);
    ctx.fill();

    // Lily pads
    ctx.fillStyle = pal.mosqueDark;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(pond.x + 24, pond.y + 8, 8, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(pond.x + 24, pond.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawLandmarks(ctx) {
    const pal = GAME_CONFIG.palette;

    // Top-down Mosque dome at top edge of board
    const m = BOARD_PATH_CONFIG.landmarks.mosque;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.fillStyle = pal.courtyardTile;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-84, -38, 168, 58, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.mosqueDark;
    ctx.beginPath();
    ctx.arc(0, -10, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.mosqueGreen;
    ctx.beginPath();
    ctx.arc(0, -10, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.warmAccent;
    ctx.beginPath();
    ctx.arc(0, -10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Top-down Village Houses in extended margins
    for (const h of BOARD_PATH_CONFIG.landmarks.houses) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);

      // Ground shadow
      ctx.fillStyle = '#141D30';
      ctx.beginPath();
      ctx.roundRect(-h.w * 0.5 + 6, -h.h * 0.5 + 6, h.w, h.h, 6);
      ctx.fill();

      // Pitched roof seen from above
      ctx.fillStyle = pal.roofBrown;
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-h.w * 0.5, -h.h * 0.5, h.w, h.h, 6);
      ctx.fill();
      ctx.stroke();

      // Shaded half of pitched roof + ridge beam
      ctx.fillStyle = '#603820';
      ctx.fillRect(-h.w * 0.5 + 2, 0, h.w - 4, h.h * 0.5 - 2);
      ctx.fillStyle = pal.pathEdge;
      ctx.fillRect(-h.w * 0.5, -4, h.w, 8);
      ctx.strokeRect(-h.w * 0.5, -4, h.w, 8);

      // Warm porch lantern dot
      ctx.fillStyle = pal.warmAccent;
      ctx.beginPath();
      ctx.arc(h.w * 0.5 + 8, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // Top-down Tree Canopies
    for (const t of BOARD_PATH_CONFIG.landmarks.trees) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.fillStyle = '#141D30';
      ctx.beginPath();
      ctx.arc(5, 6, t.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.mosqueDark;
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.mosqueGreen;
      ctx.beginPath();
      ctx.arc(-t.r * 0.18, -t.r * 0.18, t.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawPathDecorations(ctx, rng) {
    const pal = GAME_CONFIG.palette;
    const posts = [];
    const total = this.path.totalLength;
    const pt = { x: 0, y: 0, tx: 1, ty: 0 };

    // Sample path normals at regular intervals to place lanterns & pelita outside curb
    for (let d = 140; d < total - 140; d += 190) {
      if (this.path.isUnderTunnel(d, 48)) continue;
      this.path.getPointAtDistance(d, pt);
      const side = rng() > 0.5 ? 1 : -1;
      const offset = 54 + rng() * 10;
      const lx = pt.x - pt.ty * side * offset;
      const ly = pt.y + pt.tx * side * offset;

      if (this.path.isNearPath(lx, ly, 44)) continue;
      if (Math.hypot(lx - BOARD_PATH_CONFIG.cannon.x, ly - BOARD_PATH_CONFIG.cannon.y) < 88) {
        continue;
      }
      posts.push({ x: lx, y: ly });
    }

    // Solid flat warm light pools around lanterns (no neon blur)
    ctx.save();
    ctx.fillStyle = pal.warmAccent;
    ctx.globalAlpha = 0.12;
    for (const p of posts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // String cords + mini ketupat/flag pennants between adjacent posts
    ctx.save();
    for (let i = 0; i < posts.length - 1; i++) {
      const a = posts[i];
      const b = posts[i + 1];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > 230) continue;
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      if (this.path.isNearPath(midX, midY, 42)) continue;

      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? pal.mosqueGreen : pal.warmAccent;
      ctx.beginPath();
      ctx.moveTo(midX, midY - 5);
      ctx.lineTo(midX + 5, midY);
      ctx.lineTo(midX, midY + 5);
      ctx.lineTo(midX - 5, midY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Lantern posts seen from above
    ctx.save();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.2;
    for (const p of posts) {
      ctx.fillStyle = pal.pathEdge;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.warmAccent;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
