import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_METRICS } from '../config/ballConfig.js';
import { BALL_STATES } from './Ball.js';

export class ProjectilePool {
  constructor() {
    this.pool = [];
    for (let i = 0; i < GAME_CONFIG.chain.maxProjectiles; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        type: 'kurma',
        isSpecial: false,
        isTwin: false,
        hitIndex: -1,
        trailTimer: 0,
      });
    }
  }

  reset() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }

  spawn(x, y, angle, type, isSpecial = false, isTwin = false) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * GAME_CONFIG.cannon.projectileSpeed;
        p.vy = Math.sin(angle) * GAME_CONFIG.cannon.projectileSpeed;
        p.type = type;
        p.isSpecial = isSpecial;
        p.isTwin = isTwin;
        p.hitIndex = -1;
        p.trailTimer = 0;
        return p;
      }
    }
    return null;
  }

  update(dt, chain, worldWidth, worldHeight, onHit, onTrail) {
    const hitRadius = BALL_METRICS.diameter * 0.9;
    const hitRadiusSq = hitRadius * hitRadius;

    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (onTrail) {
        p.trailTimer += dt;
        if (p.trailTimer >= GAME_CONFIG.chain.trailSpawnInterval) {
          p.trailTimer = 0;
          onTrail(p.x, p.y);
        }
      }

      if (p.x < -60 || p.x > worldWidth + 60 || p.y < -60 || p.y > worldHeight + 60) {
        p.active = false;
        continue;
      }

      let bestIdx = -1;
      let bestDistSq = hitRadiusSq;
      const balls = chain.balls;

      for (let j = 0; j < balls.length; j++) {
        const b = balls[j];
        if (b.state === BALL_STATES.REMOVING || b.covered || b.distance < 0) continue;
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const dSq = dx * dx + dy * dy;
        if (dSq <= bestDistSq) {
          bestDistSq = dSq;
          bestIdx = j;
        }
      }

      if (bestIdx !== -1) {
        p.hitIndex = bestIdx;
        p.active = false;
        onHit(p);
      }
    }
  }

  draw(ctx, spriteCache) {
    const diameter = BALL_METRICS.diameter;
    const half = diameter * 0.5;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const sprite = spriteCache.get(`ball_${p.type}`);
      if (sprite) {
        ctx.drawImage(sprite.canvas, p.x - half, p.y - half, diameter, diameter);
      }
    }
  }
}