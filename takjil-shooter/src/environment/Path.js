import { GAME_CONFIG } from '../config/gameConfig.js';
import { BOARD_PATH_CONFIG } from '../config/pathConfig.js';

export class Path {
  constructor() {
    this.sampleCount = GAME_CONFIG.path.sampleCount;
    this.xs = new Float32Array(this.sampleCount + 1);
    this.ys = new Float32Array(this.sampleCount + 1);
    this.txs = new Float32Array(this.sampleCount + 1);
    this.tys = new Float32Array(this.sampleCount + 1);
    this.distances = new Float32Array(this.sampleCount + 1);
    this.totalLength = 0;

    this.waypoints = BOARD_PATH_CONFIG.waypoints;
    this.tunnels = [];
    this._scratch = { x: 0, y: 0, tx: 1, ty: 0 };

    this._buildLookupTable();
    this._buildTunnels();
  }

  rebuild(xScale = 1, yScale = 1) {
    if (Math.abs(xScale - 1) < 0.001 && Math.abs(yScale - 1) < 0.001) {
      this.waypoints = BOARD_PATH_CONFIG.waypoints;
    } else {
      const cx = BOARD_PATH_CONFIG.boardWidth * 0.5;
      this.waypoints = BOARD_PATH_CONFIG.waypoints.map((wp) => ({
        x: cx + (wp.x - cx) * xScale,
        y: wp.y * yScale,
      }));
    }
    this._buildLookupTable();
    this._buildTunnels();
  }

  _catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  }

  _sampleRawSpline(u, out) {
    const pts = this.waypoints;
    const n = pts.length - 1;
    const scaled = Math.max(0, Math.min(n - 0.0001, u * n));
    const seg = Math.floor(scaled);
    const t = scaled - seg;

    const p0 = pts[Math.max(0, seg - 1)];
    const p1 = pts[seg];
    const p2 = pts[Math.min(n, seg + 1)];
    const p3 = pts[Math.min(n, seg + 2)];

    out.x = this._catmullRom(p0.x, p1.x, p2.x, p3.x, t);
    out.y = this._catmullRom(p0.y, p1.y, p2.y, p3.y, t);
  }

  _buildLookupTable() {
    const rawCount = this.sampleCount * 2;
    const rawX = new Float32Array(rawCount + 1);
    const rawY = new Float32Array(rawCount + 1);
    const rawDist = new Float32Array(rawCount + 1);
    const pt = { x: 0, y: 0 };

    let accum = 0;
    for (let i = 0; i <= rawCount; i++) {
      this._sampleRawSpline(i / rawCount, pt);
      rawX[i] = pt.x;
      rawY[i] = pt.y;
      if (i > 0) {
        accum += Math.hypot(rawX[i] - rawX[i - 1], rawY[i] - rawY[i - 1]);
      }
      rawDist[i] = accum;
    }

    this.totalLength = accum;
    let rawIdx = 0;

    for (let i = 0; i <= this.sampleCount; i++) {
      const targetDist = (i / this.sampleCount) * this.totalLength;
      while (rawIdx < rawCount - 1 && rawDist[rawIdx + 1] < targetDist) {
        rawIdx++;
      }
      const d0 = rawDist[rawIdx];
      const d1 = rawDist[rawIdx + 1];
      const frac = d1 > d0 ? (targetDist - d0) / (d1 - d0) : 0;

      this.xs[i] = rawX[rawIdx] + (rawX[rawIdx + 1] - rawX[rawIdx]) * frac;
      this.ys[i] = rawY[rawIdx] + (rawY[rawIdx + 1] - rawY[rawIdx]) * frac;
      this.distances[i] = targetDist;
    }

    for (let i = 0; i <= this.sampleCount; i++) {
      const prev = Math.max(0, i - 1);
      const next = Math.min(this.sampleCount, i + 1);
      const dx = this.xs[next] - this.xs[prev];
      const dy = this.ys[next] - this.ys[prev];
      const len = Math.hypot(dx, dy) || 1;
      this.txs[i] = dx / len;
      this.tys[i] = dy / len;
    }
  }

  _buildTunnels() {
    const defs = BOARD_PATH_CONFIG.tunnels || [];
    this.tunnels = defs.map((def) => {
      const startDist = def.startRatio * this.totalLength;
      const endDist = def.endRatio * this.totalLength;
      return {
        type: def.type,
        startDist,
        endDist,
        midDist: (startDist + endDist) * 0.5,
        length: endDist - startDist,
      };
    });
  }

  isUnderTunnel(distance, margin = 0) {
    for (let i = 0; i < this.tunnels.length; i++) {
      const t = this.tunnels[i];
      if (distance >= t.startDist - margin && distance <= t.endDist + margin) {
        return true;
      }
    }
    return false;
  }

  isNearPath(x, y, minDist) {
    const minSq = minDist * minDist;
    for (let i = 0; i <= this.sampleCount; i += 8) {
      const dx = x - this.xs[i];
      const dy = y - this.ys[i];
      if (dx * dx + dy * dy < minSq) return true;
    }
    return false;
  }

  getGateDistance() {
    return this.totalLength - GAME_CONFIG.path.gateOffset * GAME_CONFIG.layout.pathScale;
  }

  getGateVisualDistance() {
    return this.getGateDistance() - GAME_CONFIG.path.gateVisualBack;
  }

  getPointAtDistance(distance, out) {
    if (distance <= 0) {
      out.x = this.xs[0];
      out.y = this.ys[0];
      out.tx = this.txs[0];
      out.ty = this.tys[0];
      return out;
    }
    if (distance >= this.totalLength) {
      const last = this.sampleCount;
      out.x = this.xs[last];
      out.y = this.ys[last];
      out.tx = this.txs[last];
      out.ty = this.tys[last];
      return out;
    }

    const ratio = distance / this.totalLength;
    const exactIdx = ratio * this.sampleCount;
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(this.sampleCount, i0 + 1);
    const frac = exactIdx - i0;

    out.x = this.xs[i0] + (this.xs[i1] - this.xs[i0]) * frac;
    out.y = this.ys[i0] + (this.ys[i1] - this.ys[i0]) * frac;
    out.tx = this.txs[i0] + (this.txs[i1] - this.txs[i0]) * frac;
    out.ty = this.tys[i0] + (this.tys[i1] - this.tys[i0]) * frac;
    return out;
  }

  draw(ctx) {
    const ps = GAME_CONFIG.layout.pathScale;
    const borderWidth = GAME_CONFIG.path.borderWidth * ps;
    const width = GAME_CONFIG.path.width * ps;
    const grooveWidth = GAME_CONFIG.path.grooveWidth * ps;
    const { outline, pathEdge, pathFill, pathGroove } = GAME_CONFIG.palette;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Soft 8-10 px earth-to-grass transition outside the outline (flat, no drop shadow)
    const outlineWidth = borderWidth + 9; // ~4.5 px smooth brown outline on each side
    this._tracePath(ctx);
    ctx.strokeStyle = 'rgba(139, 178, 86, 0.45)';
    ctx.lineWidth = outlineWidth + 20;
    ctx.stroke();

    this._tracePath(ctx);
    ctx.strokeStyle = 'rgba(156, 152, 92, 0.58)';
    ctx.lineWidth = outlineWidth + 13;
    ctx.stroke();

    this._tracePath(ctx);
    ctx.strokeStyle = 'rgba(168, 134, 92, 0.72)';
    ctx.lineWidth = outlineWidth + 7;
    ctx.stroke();

    // 2. Smooth, even brown outline (~4.5 px) with no bumpy circles
    this._tracePath(ctx);
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    ctx.stroke();

    // 3. Warm brown curb
    this._tracePath(ctx);
    ctx.strokeStyle = pathEdge;
    ctx.lineWidth = borderWidth;
    ctx.stroke();

    // Curb joint ticks
    ctx.setLineDash([3, 19]);
    this._tracePath(ctx);
    ctx.strokeStyle = '#7D543D';
    ctx.lineWidth = borderWidth - 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Warm cream main track surface
    this._tracePath(ctx);
    ctx.strokeStyle = pathFill;
    ctx.lineWidth = width;
    ctx.stroke();

    // 5. Recessed inner ball track groove
    this._tracePath(ctx);
    ctx.strokeStyle = pathGroove;
    ctx.lineWidth = grooveWidth;
    ctx.stroke();

    // Subtle center stone texture
    ctx.setLineDash([4, 28]);
    this._tracePath(ctx);
    ctx.strokeStyle = '#C9AB84';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.setLineDash([]);

    // 6. Sparse, irregularly spaced small grass tufts overlapping the outer edge
    this._drawOuterGrassTufts(ctx, borderWidth);

    ctx.restore();
  }

  _drawOuterGrassTufts(ctx, borderWidth) {
    const endIdx = Math.max(
      1,
      Math.min(
        this.sampleCount,
        Math.round((this.getGateDistance() / this.totalLength) * this.sampleCount)
      )
    );
    const edgeOffset = borderWidth * 0.5 + 3.5;
    const minSafe = borderWidth * 0.5 + 1;

    // Deterministic pseudo-random helper so tufts are irregular, never evenly lined up
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.save();
    ctx.strokeStyle = '#5FA047';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';

    let i = 28;
    while (i < endIdx - 28) {
      i += Math.floor(46 + rand() * 88);
      if (i >= endIdx - 28) break;

      const dist = (i / this.sampleCount) * this.totalLength;
      if (this.isUnderTunnel(dist, 28)) continue;

      const side = rand() > 0.5 ? 1 : -1;
      const nx = -this.tys[i] * side;
      const ny = this.txs[i] * side;
      const jitter = (rand() - 0.5) * 4;
      const px = this.xs[i] + nx * (edgeOffset + jitter);
      const py = this.ys[i] + ny * (edgeOffset + jitter);

      if (this.isNearPath(px, py, minSafe)) continue;
      if (
        Math.hypot(px - GAME_CONFIG.layout.cannonX, py - GAME_CONFIG.layout.cannonY) <
        76 * GAME_CONFIG.layout.cannonScale
      ) {
        continue;
      }

      const h = 5 + rand() * 3;
      ctx.beginPath();
      ctx.moveTo(px - 3, py + 2);
      ctx.lineTo(px - 5, py - h + 1);
      ctx.moveTo(px, py + 2);
      ctx.lineTo(px + 1, py - h);
      ctx.moveTo(px + 3, py + 2);
      ctx.lineTo(px + 5.5, py - h + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawStartTunnel(ctx) {
    const startX = this.xs[0];
    const startY = this.ys[0];
    const angle = Math.atan2(this.tys[0], this.txs[0]);
    const ps = GAME_CONFIG.layout.pathScale;

    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(angle);
    ctx.scale(ps, ps);

    // Recessed dark stone spawn pit integrated into ground
    ctx.fillStyle = '#241B18';
    ctx.strokeStyle = GAME_CONFIG.palette.outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stone archway cap over the back half
    ctx.fillStyle = GAME_CONFIG.palette.pathEdge;
    ctx.beginPath();
    ctx.roundRect(-28, -36, 36, 72, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = GAME_CONFIG.palette.warmAccent;
    ctx.beginPath();
    ctx.arc(-10, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawTunnels(ctx, spriteCache) {
    const ps = GAME_CONFIG.layout.pathScale;
    const resolution = ctx.getTransform().a;

    for (let i = 0; i < this.tunnels.length; i++) {
      const t = this.tunnels[i];
      const sprite = spriteCache.get(`tunnel_${t.type}`);
      if (!sprite) continue;

      if (t.cache?.source !== sprite.canvas || t.cache.resolution !== resolution) {
        t.cache = this._bendSprite(sprite, t, ps, resolution);
      }

      const { canvas, x, y, width, height } = t.cache;
      ctx.save();
      ctx.shadowColor = 'rgba(72, 42, 30, 0.28)';
      ctx.shadowBlur = 10 * resolution;
      ctx.shadowOffsetX = 6 * resolution;
      ctx.shadowOffsetY = 8 * resolution;
      ctx.drawImage(canvas, x, y, width, height);
      ctx.restore();
    }
  }

  _bendSprite(sprite, tunnel, ps, resolution) {
    const slices = 64;
    const length = Math.max(sprite.width * ps, tunnel.length + 24 * ps);
    const thickness = sprite.height * ps;
    const pad = sprite.pad || 0;
    const fullLength = length + pad * 2 * (length / sprite.width);
    const fullThickness = thickness + pad * 2 * (thickness / sprite.height);
    const sliceLength = fullLength / slices;
    const sourceWidth = sprite.canvas.width / slices;
    const overlap = 1.5 * ps;
    const points = Array.from({ length: slices }, (_, i) =>
      this.getPointAtDistance(tunnel.midDist - fullLength / 2 + (i + 0.5) * sliceLength, {})
    );

    const margin = fullThickness / 2 + sliceLength;
    const x = Math.min(...points.map((p) => p.x)) - margin;
    const y = Math.min(...points.map((p) => p.y)) - margin;
    const width = Math.max(...points.map((p) => p.x)) + margin - x;
    const height = Math.max(...points.map((p) => p.y)) + margin - y;

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * resolution);
    canvas.height = Math.ceil(height * resolution);
    const layer = canvas.getContext('2d');
    layer.scale(resolution, resolution);
    layer.translate(-x, -y);

    points.forEach((point, i) => {
      const sx = i * sourceWidth;
      const sw = Math.min(sourceWidth * (1 + overlap / sliceLength), sprite.canvas.width - sx);

      layer.save();
      layer.translate(point.x, point.y);
      layer.rotate(Math.atan2(point.ty, point.tx));
      layer.drawImage(
        sprite.canvas,
        sx,
        0,
        sw,
        sprite.canvas.height,
        -sliceLength / 2,
        -fullThickness / 2,
        (sw / sourceWidth) * sliceLength,
        fullThickness
      );
      layer.restore();
    });

    return { canvas, x, y, width, height, resolution, source: sprite.canvas };
  }

  _tracePath(ctx) {
    // Jalur digambar hanya sampai titik gerbang, sehingga gerbang tepat berada di ujung jalur
    const endIdx = Math.max(
      1,
      Math.min(
        this.sampleCount,
        Math.round((this.getGateDistance() / this.totalLength) * this.sampleCount)
      )
    );
    ctx.beginPath();
    ctx.moveTo(this.xs[0], this.ys[0]);
    for (let i = 4; i <= endIdx; i += 4) {
      ctx.lineTo(this.xs[i], this.ys[i]);
    }
    ctx.lineTo(this.xs[endIdx], this.ys[endIdx]);
  }
}