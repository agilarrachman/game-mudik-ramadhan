import { STANDARD_BALL_TYPES, BALL_METRICS } from '../config/ballConfig.js';
import { POWERUP_CONFIG } from '../config/powerUpConfig.js';
import { Ball } from './Ball.js';

export class BallSpawner {
  constructor() {
    this.spawnTimer = 0;
    this.typeCounts = new Map();
    this.lastTypes = [];

    this.specialTimer = 0;
    this.nextSpecialDelay = this._randomRange(
      POWERUP_CONFIG.firstSpawnMinTime,
      POWERUP_CONFIG.firstSpawnMaxTime
    );
    this.debugPowerups = false;
    this.onSpecialSpawned = null;
  }

  setDebugPowerups(enabled) {
    this.debugPowerups = Boolean(enabled);
    if (this.debugPowerups) {
      this.nextSpecialDelay = POWERUP_CONFIG.debugSpawnInterval;
    }
  }

  _randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  reset() {
    this.spawnTimer = 0;
    this.typeCounts.clear();
    this.lastTypes.length = 0;
    this.specialTimer = 0;
    this.nextSpecialDelay = this.debugPowerups
      ? POWERUP_CONFIG.debugSpawnInterval
      : this._randomRange(POWERUP_CONFIG.firstSpawnMinTime, POWERUP_CONFIG.firstSpawnMaxTime);
  }

  _pickStandardType(activeColorCount) {
    const available = STANDARD_BALL_TYPES.slice(0, activeColorCount);
    const len = this.lastTypes.length;
    const avoidType =
      len >= 2 && this.lastTypes[len - 1] === this.lastTypes[len - 2]
        ? this.lastTypes[len - 1]
        : null;

    const candidates = available.filter((t) => t.id !== avoidType);
    const pool = candidates.length > 0 ? candidates : available;

    let minCount = Infinity;
    for (const t of pool) {
      const c = this.typeCounts.get(t.id) || 0;
      if (c < minCount) minCount = c;
    }

    let totalWeight = 0;
    const weights = pool.map((t) => {
      const c = this.typeCounts.get(t.id) || 0;
      const w = 1 / (1 + (c - minCount));
      totalWeight += w;
      return w;
    });

    let r = Math.random() * totalWeight;
    let chosen = pool[pool.length - 1].id;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosen = pool[i].id;
        break;
      }
    }

    this.typeCounts.set(chosen, (this.typeCounts.get(chosen) || 0) + 1);
    this.lastTypes.push(chosen);
    if (this.lastTypes.length > 4) this.lastTypes.shift();
    return chosen;
  }

  _canSpawnSpecial(chain) {
    const maxSpecials = this.debugPowerups
      ? POWERUP_CONFIG.debugMaxSpecialsInChain
      : POWERUP_CONFIG.maxSpecialsInChain;
    const minBalls = this.debugPowerups
      ? POWERUP_CONFIG.debugMinBallsBetween
      : POWERUP_CONFIG.minBallsBetweenSpecials;

    let count = 0;
    let minIndexFromBack = Infinity;
    for (let i = 0; i < chain.balls.length; i++) {
      if (chain.balls[i].isSpecial) {
        count++;
        if (i < minIndexFromBack) minIndexFromBack = i;
      }
    }
    if (count >= maxSpecials) return false;
    if (minIndexFromBack < minBalls) return false;
    return true;
  }

  _pickSpecialType(elapsedTime) {
    const entries = Object.entries(POWERUP_CONFIG.types).filter(
      ([, cfg]) => this.debugPowerups || elapsedTime >= cfg.unlockTime
    );

    if (entries.length === 0) return null;

    let totalWeight = 0;
    for (const [, cfg] of entries) totalWeight += cfg.weight;

    let r = Math.random() * totalWeight;
    for (const [id, cfg] of entries) {
      r -= cfg.weight;
      if (r <= 0) return id;
    }
    return entries[entries.length - 1][0];
  }

  spawnInitialChain(chain, count, activeColorCount) {
    this.reset();
    for (let i = 0; i < count; i++) {
      const type = this._pickStandardType(activeColorCount);
      // Bola terdepan mulai tepat di belakang pintu masuk (jarak negatif), lalu masuk perlahan ke jalur
      const distance = (i - count) * BALL_METRICS.spacing;
      const ball = new Ball(type, distance, null);
      chain.balls.push(ball);
    }
    chain.syncPositions();
  }

  update(dt, chain, spawnInterval, activeColorCount, elapsedTime) {
    this.spawnTimer += dt;
    this.specialTimer += dt;

    if (this.spawnTimer < spawnInterval) return;

    const backBall = chain.balls[0];
    if (!backBall || backBall.distance >= BALL_METRICS.spacing - 0.5) {
      this.spawnTimer -= spawnInterval;

      let specialType = null;
      if (this.specialTimer >= this.nextSpecialDelay && this._canSpawnSpecial(chain)) {
        specialType = this._pickSpecialType(elapsedTime);
        if (specialType) {
          this.specialTimer = 0;
          this.nextSpecialDelay = this.debugPowerups
            ? POWERUP_CONFIG.debugSpawnInterval
            : this._randomRange(
              POWERUP_CONFIG.spawnIntervalMin,
              POWERUP_CONFIG.spawnIntervalMax
            );
        }
      }

      const ballType = this._pickStandardType(activeColorCount);

      const dist = backBall ? Math.max(0, backBall.distance - BALL_METRICS.spacing) : 0;
      const ball = new Ball(ballType, dist, specialType);
      chain.balls.unshift(ball);
      ball.updatePosition(chain.path, chain.posScratch);

      if (specialType && this.onSpecialSpawned) {
        this.onSpecialSpawned(specialType);
      }
    }
  }
}