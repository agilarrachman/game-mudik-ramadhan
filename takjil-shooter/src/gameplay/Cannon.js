import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_DIAMETER, BALL_METRICS, STANDARD_BALL_TYPES } from '../config/ballConfig.js';

export class Cannon {
  constructor(spriteCache) {
    this.spriteCache = spriteCache;
    this.x = GAME_CONFIG.cannon.x;
    this.y = GAME_CONFIG.cannon.y;
    this.angle = -Math.PI / 2;
    this.targetAngle = -Math.PI / 2;

    this.shootCooldownTimer = 0;
    this.recoilTimer = 0;
    this.swapAnimTimer = 0;
    this.aimGuideEnabled = true;
    this.doubleActive = false;
    this.twin = { active: false, timer: 0, angle: 0, type: '', pool: null, effects: null };
    this.idleTime = 0;
    this.tasselSway = 0;

    this.activeAmmo = { type: STANDARD_BALL_TYPES[0].id };
    this.nextAmmo = { type: STANDARD_BALL_TYPES[1].id };
    this._activeTypeSet = new Set();
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  reset(chain) {
    this.angle = -Math.PI / 2;
    this.targetAngle = -Math.PI / 2;
    this.shootCooldownTimer = 0;
    this.recoilTimer = 0;
    this.swapAnimTimer = 0;
    this.doubleActive = false;
    this.twin.active = false;
    this.idleTime = 0;
    this.tasselSway = 0;
    this.activeAmmo = this._pickValidAmmo(chain);
    this.nextAmmo = this._pickValidAmmo(chain);
  }

  _pickValidAmmo(chain) {
    chain.getActiveTypes(this._activeTypeSet);
    if (this._activeTypeSet.size > 0) {
      const types = Array.from(this._activeTypeSet);
      const chosen = types[Math.floor(Math.random() * types.length)];
      return { type: chosen };
    }
    return { type: STANDARD_BALL_TYPES[0].id };
  }

  ensureValidAmmo(chain) {
    chain.getActiveTypes(this._activeTypeSet);
    if (this._activeTypeSet.size === 0) return;
    if (!this._activeTypeSet.has(this.activeAmmo.type)) {
      const types = Array.from(this._activeTypeSet);
      this.activeAmmo = { type: types[Math.floor(Math.random() * types.length)] };
    }
    if (!this._activeTypeSet.has(this.nextAmmo.type)) {
      const types = Array.from(this._activeTypeSet);
      this.nextAmmo = { type: types[Math.floor(Math.random() * types.length)] };
    }
  }

  aimAt(x, y) {
    const dx = x - this.x;
    const dy = y - this.y;
    if (dx * dx + dy * dy <= 4) return;
    this.targetAngle = Math.atan2(dy, dx);
    this.angle = this.targetAngle;
  }

  swap() {
    const tmp = this.activeAmmo;
    this.activeAmmo = this.nextAmmo;
    this.nextAmmo = tmp;
    this.swapAnimTimer = GAME_CONFIG.cannon.swapAnimDuration;
  }

  update(dt, pointerX, pointerY) {
    this.idleTime += dt;
    this._updateTwin(dt);

    const dx = pointerX - this.x;
    const dy = pointerY - this.y;
    if (dx * dx + dy * dy > 4) {
      this.targetAngle = Math.atan2(dy, dx);
    }

    let diff = this.targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const maxStep = GAME_CONFIG.cannon.maxTurnSpeedRad * dt;
    const prevAngle = this.angle;
    if (Math.abs(diff) <= maxStep) {
      this.angle = this.targetAngle;
    } else {
      this.angle += Math.sign(diff) * maxStep;
    }

    const angleDelta = this.angle - prevAngle;
    const maxSway = GAME_CONFIG.cannon.tasselMaxSway;
    this.tasselSway = Math.max(
      -maxSway,
      Math.min(maxSway, this.tasselSway - angleDelta * 1.4)
    );
    this.tasselSway *= Math.exp(-GAME_CONFIG.cannon.tasselSwayDamping * dt);

    if (this.shootCooldownTimer > 0) {
      this.shootCooldownTimer = Math.max(0, this.shootCooldownTimer - dt);
    }
    if (this.recoilTimer > 0) {
      this.recoilTimer = Math.max(0, this.recoilTimer - dt);
    }
    if (this.swapAnimTimer > 0) {
      this.swapAnimTimer = Math.max(0, this.swapAnimTimer - dt);
    }
  }

  _updateTwin(dt) {
    const twin = this.twin;
    if (!twin.active) return;
    twin.timer -= dt;
    if (twin.timer > 0) return;

    twin.active = false;
    const muzzleOffset = GAME_CONFIG.cannon.muzzleOffset * GAME_CONFIG.layout.cannonScale;
    const travel =
      muzzleOffset - (twin.timer + dt) * GAME_CONFIG.cannon.projectileSpeed;
    const muzzleX = this.x + Math.cos(twin.angle) * travel;
    const muzzleY = this.y + Math.sin(twin.angle) * travel;
    twin.pool.spawn(muzzleX, muzzleY, twin.angle, twin.type, false, true);
    if (twin.effects) {
      twin.effects.spawnShotBurst(muzzleX, muzzleY, twin.angle);
    }
  }

  canShoot() {
    return this.shootCooldownTimer <= 0;
  }

  shoot(projectilePool, chain, effects, isDouble = false) {
    if (!this.canShoot()) return false;

    const muzzleOffset = GAME_CONFIG.cannon.muzzleOffset * GAME_CONFIG.layout.cannonScale;
    const muzzleX = this.x + Math.cos(this.angle) * muzzleOffset;
    const muzzleY = this.y + Math.sin(this.angle) * muzzleOffset;

    const type = this.activeAmmo.type;
    const spawned = projectilePool.spawn(muzzleX, muzzleY, this.angle, type, false, false);
    if (!spawned) return false;

    if (isDouble) {
      this.twin.active = true;
      this.twin.timer = (BALL_METRICS.diameter + 6) / GAME_CONFIG.cannon.projectileSpeed;
      this.twin.angle = this.angle;
      this.twin.type = type;
      this.twin.pool = projectilePool;
      this.twin.effects = effects;
    }

    this.shootCooldownTimer = GAME_CONFIG.cannon.shootCooldown;
    this.recoilTimer = GAME_CONFIG.cannon.recoilDuration;

    if (effects) {
      effects.spawnShotBurst(muzzleX, muzzleY, this.angle);
    }

    this.activeAmmo = this.nextAmmo;
    this.nextAmmo = this._pickValidAmmo(chain);
    return true;
  }

  draw(ctx, worldWidth, worldHeight) {
    if (this.aimGuideEnabled) {
      this._drawAimGuide(ctx, worldWidth, worldHeight);
    }

    const cs = GAME_CONFIG.layout.cannonScale;
    const recoilFrac =
      this.recoilTimer > 0 ? this.recoilTimer / GAME_CONFIG.cannon.recoilDuration : 0;
    const recoilOffset = -Math.sin(recoilFrac * Math.PI) * GAME_CONFIG.cannon.recoilDistance * cs;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.translate(recoilOffset, 0);
    ctx.scale(cs, cs);

    ctx.save();
    ctx.translate(-42, 0);
    ctx.rotate(this.tasselSway);
    ctx.fillStyle = '#D8503F';
    ctx.strokeStyle = '#3B2A2A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-16, -9);
    ctx.lineTo(-19, 0);
    ctx.lineTo(-16, 9);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6C453';
    ctx.beginPath();
    ctx.arc(-4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const sprite = this.spriteCache.get('cannon');
    if (sprite) {
      ctx.drawImage(
        sprite.canvas,
        -sprite.width * 0.5,
        -sprite.height * 0.5,
        sprite.width,
        sprite.height
      );
    }

    const flickerAlpha =
      0.18 + 0.12 * Math.sin(this.idleTime * GAME_CONFIG.cannon.idleFlickerSpeed);
    ctx.fillStyle = '#FFF1D6';
    ctx.globalAlpha = flickerAlpha;
    ctx.beginPath();
    ctx.arc(-2, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    const swapScale =
      this.swapAnimTimer > 0
        ? 1 + 0.25 * Math.sin((this.swapAnimTimer / GAME_CONFIG.cannon.swapAnimDuration) * Math.PI)
        : 1;

    const nextSprite = this.spriteCache.get(`ball_${this.nextAmmo.type}`);
    if (nextSprite) {
      const nr = 13 * swapScale;
      ctx.fillStyle = '#3B2A2A';
      ctx.beginPath();
      ctx.arc(-18, 0, nr + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(nextSprite.canvas, -18 - nr, -nr, nr * 2, nr * 2);
    }

    const ammoSprite = this.spriteCache.get(`ball_${this.activeAmmo.type}`);
    if (ammoSprite) {
      const r = BALL_DIAMETER * 0.42 * swapScale;
      if (this.doubleActive) {
        const dr = r * 0.8;
        const frontX = GAME_CONFIG.cannon.muzzleOffset + dr * 0.5;
        ctx.drawImage(ammoSprite.canvas, frontX - dr * 3, -dr, dr * 2, dr * 2);
        ctx.drawImage(ammoSprite.canvas, frontX - dr, -dr, dr * 2, dr * 2);
      } else {
        ctx.drawImage(ammoSprite.canvas, GAME_CONFIG.cannon.muzzleOffset - r, -r, r * 2, r * 2);
      }
    }

    if (recoilFrac > 0.35) {
      ctx.fillStyle = '#FFF1D6';
      ctx.strokeStyle = '#3B2A2A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(GAME_CONFIG.cannon.muzzleOffset + 12, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawAimGuide(ctx, worldWidth, worldHeight) {
    const cs = GAME_CONFIG.layout.cannonScale;
    const { aimGuideDotSpacing, aimGuideMaxLength, aimGuideRadius, muzzleOffset } =
      GAME_CONFIG.cannon;
    const scaledMuzzle = muzzleOffset * cs;
    const scaledSpacing = aimGuideDotSpacing * cs;
    const scaledRadius = aimGuideRadius * cs;
    const maxLen = aimGuideMaxLength * Math.max(1, GAME_CONFIG.layout.yScale);
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);

    ctx.save();
    ctx.fillStyle = '#FFF1D6';
    ctx.strokeStyle = '#3B2A2A';
    ctx.lineWidth = 1.5;

    for (let d = scaledMuzzle + 26 * cs; d <= maxLen; d += scaledSpacing) {
      const px = this.x + cos * d;
      const py = this.y + sin * d;
      if (px < 10 || px > worldWidth - 10 || py < 10 || py > worldHeight - 10) {
        break;
      }
      ctx.globalAlpha = Math.max(0.2, 0.85 * (1 - d / maxLen));
      ctx.beginPath();
      ctx.arc(px, py, scaledRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}