import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_METRICS, BALL_TYPE_MAP } from '../config/ballConfig.js';
import { POWERUP_CONFIG } from '../config/powerUpConfig.js';
import { UI_TOKENS } from '../ui/uiTokens.js';

const SHOT_SPRITES = ['particle_crescent', 'particle_star', 'particle_ketupat'];
const MATCH_SPRITES = ['particle_star', 'particle_ketupat', 'particle_crescent'];

export class EffectsManager {
  constructor(spriteCache = null) {
    this.spriteCache = spriteCache;

    this.particles = [];
    for (let i = 0; i < GAME_CONFIG.chain.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rotation: 0,
        vRot: 0,
        size: 16,
        radius: 4,
        color: '#FFF1D6',
        spriteKey: null,
        life: 0,
        maxLife: 0.35,
      });
    }

    this.popups = [];
    for (let i = 0; i < GAME_CONFIG.chain.maxPopups; i++) {
      this.popups.push({
        active: false,
        x: 0,
        y: 0,
        vy: -48,
        text: '',
        color: '#FFF1D6',
        life: 0,
        maxLife: 0.75,
        scale: 1,
      });
    }

    this.rings = [];
    for (let i = 0; i < 12; i++) {
      this.rings.push({
        active: false,
        x: 0,
        y: 0,
        color: '#FFF1D6',
        maxRadius: 60,
        life: 0,
        maxLife: 0.35,
        isExplosion: false,
      });
    }
  }

  reset() {
    for (let i = 0; i < this.particles.length; i++) this.particles[i].active = false;
    for (let i = 0; i < this.popups.length; i++) this.popups[i].active = false;
    for (let i = 0; i < this.rings.length; i++) this.rings[i].active = false;
  }

  getBallColor(type) {
    if (BALL_TYPE_MAP[type]) return BALL_TYPE_MAP[type].color;
    if (POWERUP_CONFIG[type] && POWERUP_CONFIG[type].color) return POWERUP_CONFIG[type].color;
    return '#FFF1D6';
  }

  _acquireParticle() {
    for (let i = 0; i < this.particles.length; i++) {
      if (!this.particles[i].active) return this.particles[i];
    }
    return null;
  }

  spawnShotBurst(x, y, angle) {
    for (let i = 0; i < 6; i++) {
      const p = this._acquireParticle();
      if (!p) break;
      const spread = (Math.random() - 0.5) * 0.9;
      const speed = 110 + Math.random() * 120;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle + spread) * speed;
      p.vy = Math.sin(angle + spread) * speed;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 8;
      p.size = 13 + Math.random() * 5;
      p.spriteKey = SHOT_SPRITES[i % SHOT_SPRITES.length];
      p.life = 0;
      p.maxLife = 0.24 + Math.random() * 0.1;
    }
  }

  spawnTrailStar(x, y) {
    const p = this._acquireParticle();
    if (!p) return;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 8;
    p.y = y + (Math.random() - 0.5) * 8;
    p.vx = (Math.random() - 0.5) * 24;
    p.vy = (Math.random() - 0.5) * 24;
    p.rotation = Math.random() * Math.PI * 2;
    p.vRot = 3;
    p.size = 10;
    p.spriteKey = 'particle_star';
    p.life = 0;
    p.maxLife = 0.2;
  }

  spawnMatchBurst(x, y, intensity = 1) {
    const count = Math.min(14, 5 + intensity * 2);
    for (let i = 0; i < count; i++) {
      const p = this._acquireParticle();
      if (!p) break;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 80 + Math.random() * (95 + intensity * 20);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      p.size = 14 + Math.random() * 6;
      p.spriteKey = MATCH_SPRITES[i % MATCH_SPRITES.length];
      p.life = 0;
      p.maxLife = 0.36 + Math.random() * 0.16;
    }
  }

  spawnParticles(x, y, color, count = 7) {
    for (let i = 0; i < count; i++) {
      const p = this._acquireParticle();
      if (!p) break;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 70 + Math.random() * 110;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.rotation = 0;
      p.vRot = 0;
      p.radius = 4 + Math.random() * 3;
      p.color = color;
      p.spriteKey = null;
      p.life = 0;
      p.maxLife = 0.28 + Math.random() * 0.14;
    }
  }

  spawnPopup(x, y, text, color = '#FFF1D6', scale = 1) {
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      if (pop.active) continue;
      pop.active = true;
      pop.x = x;
      pop.y = y;
      pop.vy = -36;
      pop.text = text;
      pop.color = color;
      pop.life = 0;
      pop.maxLife = 1.2;
      pop.scale = scale;
      return;
    }
  }

  spawnRing(x, y, color, maxRadius = 60, maxLife = 0.35) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.active) continue;
      r.active = true;
      r.x = x;
      r.y = y;
      r.color = color;
      r.maxRadius = maxRadius;
      r.life = 0;
      r.maxLife = maxLife;
      r.isExplosion = false;
      return;
    }
  }

  spawnExplosion(x, y) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.active) continue;
      r.active = true;
      r.x = x;
      r.y = y;
      r.color = POWERUP_CONFIG.bomb.color;
      r.maxRadius = POWERUP_CONFIG.bomb.radiusInBalls * BALL_METRICS.spacing * 0.8;
      r.life = 0;
      r.maxLife = POWERUP_CONFIG.bomb.explosionDuration;
      r.isExplosion = true;
      return;
    }
  }

  spawnIceBurst(x, y) {
    this.spawnRing(x, y, POWERUP_CONFIG.ice.color, 72, 0.38);
    this.spawnParticles(x, y, POWERUP_CONFIG.ice.color, 8);
    this.spawnMatchBurst(x, y, 2);
  }

  spawnBombBurst(x, y) {
    this.spawnExplosion(x, y);
    this.spawnParticles(x, y, POWERUP_CONFIG.bomb.color, 10);
    this.spawnMatchBurst(x, y, 3);
  }

  spawnDoubleBurst(x, y) {
    this.spawnRing(x, y, POWERUP_CONFIG.double.color, 68, 0.36);
    this.spawnParticles(x, y, POWERUP_CONFIG.double.color, 8);
    this.spawnMatchBurst(x, y, 2);
  }

  spawnRewindLines(chain) {
    const balls = chain.balls;
    const step = Math.max(1, Math.floor(balls.length / 8));
    for (let i = 0; i < balls.length; i += step) {
      const b = balls[i];
      if (b.covered) continue;
      const p = this._acquireParticle();
      if (!p) break;
      p.active = true;
      p.x = b.x;
      p.y = b.y;
      p.vx = -b.tx * 130;
      p.vy = -b.ty * 130;
      p.rotation = Math.atan2(-b.ty, -b.tx);
      p.vRot = 0;
      p.size = 15;
      p.spriteKey = 'particle_crescent';
      p.life = 0;
      p.maxLife = 0.42;
    }
  }

  update(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rotation += p.vRot * dt;
    }

    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
    }

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
      }
    }
  }

  draw(ctx) {
    ctx.save();
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      const t = r.life / r.maxLife;
      const radius = r.maxRadius * (0.3 + 0.7 * t);
      ctx.globalAlpha = 1 - t;
      if (r.isExplosion) {
        ctx.fillStyle = '#F6C453';
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#3B2A2A';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      const sprite = p.spriteKey && this.spriteCache ? this.spriteCache.get(p.spriteKey) : null;

      ctx.globalAlpha = 1 - t;
      if (sprite) {
        const s = p.size * (1 - t * 0.35);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.drawImage(sprite.canvas, -s * 0.5, -s * 0.5, s, s);
        ctx.rotate(-p.rotation);
        ctx.translate(-p.x, -p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = UI_TOKENS.colors.brownDeep;
    ctx.lineJoin = 'round';
    const transform = ctx.getTransform();
    const dpr = Math.min(window.devicePixelRatio || 1, GAME_CONFIG.maxDpr);
    const baseSize = Math.max(23, 18 / (transform.a / dpr));
    const left = -transform.e / transform.a;
    const right = (ctx.canvas.width - transform.e) / transform.a;

    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      if (!pop.active) continue;
      const t = pop.life / pop.maxLife;
      const size = baseSize * pop.scale;
      ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      ctx.font = `800 ${Math.round(size)}px ${UI_TOKENS.fontFamily}`;
      ctx.lineWidth = size * 0.22;

      const half = ctx.measureText(pop.text).width / 2 + ctx.lineWidth;
      const x = Math.max(left + half, Math.min(right - half, pop.x));
      ctx.strokeText(pop.text, x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, x, pop.y);
    }
    ctx.restore();
  }
}