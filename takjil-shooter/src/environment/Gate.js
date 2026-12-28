import { GAME_CONFIG } from '../config/gameConfig.js';
export class Gate {
  constructor(path, spriteCache) {
    this.path = path;
    this.spriteCache = spriteCache;
    this.pos = { x: 0, y: 0, tx: 1, ty: 0 };
    this.dangerRatio = 0;
    this.pulseTime = 0;
    this.refreshPosition();
  }

  refreshPosition() {
    this.path.getPointAtDistance(this.path.getGateVisualDistance(), this.pos);
  }

  update(dt, frontBallDistance) {
    const gateDist = this.path.getGateDistance();
    this.dangerRatio = gateDist > 0 ? Math.max(0, Math.min(1, frontBallDistance / gateDist)) : 0;
    if (this.dangerRatio > 0.78) {
      this.pulseTime += dt * 6;
    } else {
      this.pulseTime = 0;
    }
  }

  draw(ctx) {
    const ps = GAME_CONFIG.layout.pathScale;
    if (this.dangerRatio > 0.78) {
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime);
      ctx.save();
      ctx.strokeStyle = '#D8503F';
      ctx.lineWidth = (3 + pulse * 3) * ps;
      ctx.globalAlpha = 0.35 + pulse * 0.45;
      ctx.beginPath();
      ctx.arc(this.pos.x, this.pos.y, (44 + pulse * 8) * ps, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const sprite = this.spriteCache.get('gate');
    if (sprite) {
      const pad = (sprite.pad || 0) * ps;
      const w = sprite.width * ps;
      const h = sprite.height * ps;
      ctx.drawImage(
        sprite.canvas,
        this.pos.x - w * 0.35 - pad,
        this.pos.y - h * 0.35 + GAME_CONFIG.path.gateSpriteDrop * ps - pad,
        w + pad * 2,
        h + pad * 2
      );
    }
  }
}