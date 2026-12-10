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
      const midDist = (startDist + endDist) * 0.5;
      this.getPointAtDistance(midDist, this._scratch);
      return {
        type: def.type,
        startDist,
        endDist,
        x: this._scratch.x,
        y: this._scratch.y,
        angle: Math.atan2(this._scratch.ty, this._scratch.tx),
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
    return this.totalLength - GAME_CONFIG.path.gateOffset;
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
    const { trenchWidth, borderWidth, width, grooveWidth } = GAME_CONFIG.path;
    const { outline, pathTrench, pathEdge, pathFill, pathGroove } = GAME_CONFIG.palette;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer earth shadow trench
    this._tracePath(ctx);
    ctx.strokeStyle = pathTrench;
    ctx.lineWidth = trenchWidth;
    ctx.stroke();

    // Stone/brick curb outline
    this._tracePath(ctx);
    ctx.strokeStyle = outline;
    ctx.lineWidth = borderWidth + 5;
    ctx.stroke();

    // Raised stone/brick curb
    this._tracePath(ctx);
    ctx.strokeStyle = pathEdge;
    ctx.lineWidth = borderWidth;
    ctx.stroke();

    // Brick/stone curb joint ticks
    ctx.setLineDash([3, 19]);
    this._tracePath(ctx);
    ctx.strokeStyle = '#6D5238';
    ctx.lineWidth = borderWidth - 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Packed earth / paving main surface
    this._tracePath(ctx);
    ctx.strokeStyle = pathFill;
    ctx.lineWidth = width;
    ctx.stroke();

    // Recessed inner ball track groove
    this._tracePath(ctx);
    ctx.strokeStyle = pathGroove;
    ctx.lineWidth = grooveWidth;
    ctx.stroke();

    // Subtle paving stone center texture
    ctx.setLineDash([4, 28]);
    this._tracePath(ctx);
    ctx.strokeStyle = '#B8916A';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  drawStartTunnel(ctx) {
    const startX = this.xs[0];
    const startY = this.ys[0];
    const angle = Math.atan2(this.tys[0], this.txs[0]);

    ctx.save();
    ctx.translate(startX, startY);
    ctx.rotate(angle);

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
    for (let i = 0; i < this.tunnels.length; i++) {
      const t = this.tunnels[i];
      const sprite = spriteCache.get(`tunnel_${t.type}`);
      if (!sprite) continue;

      const drawWidth = Math.max(sprite.width, t.length + 24);
      const drawHeight = sprite.height;

      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      ctx.drawImage(sprite.canvas, -drawWidth * 0.5, -drawHeight * 0.5, drawWidth, drawHeight);
      ctx.restore();
    }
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