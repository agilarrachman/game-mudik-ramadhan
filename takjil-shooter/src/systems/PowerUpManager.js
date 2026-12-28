import { BALL_METRICS } from '../config/ballConfig.js';
import { POWERUP_CONFIG, SPECIAL_BALL_TYPES } from '../config/powerUpConfig.js';

export class PowerUpManager {
  constructor() {
    this.activeEffects = [];
    this.hudEffects = [];
    this.rewindHud = {
      type: SPECIAL_BALL_TYPES.REWIND,
      remaining: 0,
      duration: POWERUP_CONFIG.rewind.duration,
    };
    this.doubleHud = {
      type: SPECIAL_BALL_TYPES.DOUBLE,
      remaining: 0,
      duration: POWERUP_CONFIG.double.shots,
    };
    this.iceRecoveryTimer = 0;
    this.doubleShots = 0;

    this.rewinding = false;
    this.rewindTimer = 0;
    this.rewindPrevOffset = 0;
    this.pendingRewind = false;
  }

  reset() {
    this.activeEffects.length = 0;
    this.hudEffects.length = 0;
    this.iceRecoveryTimer = 0;
    this.doubleShots = 0;
    this.rewinding = false;
    this.rewindTimer = 0;
    this.rewindPrevOffset = 0;
    this.pendingRewind = false;
  }

  activateIce() {
    const existing = this.activeEffects.find((e) => e.type === SPECIAL_BALL_TYPES.ICE);
    if (existing) {
      existing.remaining = POWERUP_CONFIG.ice.duration;
      existing.duration = POWERUP_CONFIG.ice.duration;
      this.iceRecoveryTimer = 0;
      return;
    }
    this.activeEffects.push({
      type: SPECIAL_BALL_TYPES.ICE,
      remaining: POWERUP_CONFIG.ice.duration,
      duration: POWERUP_CONFIG.ice.duration,
    });
  }

  activateDouble() {
    this.doubleShots = POWERUP_CONFIG.double.shots;
  }

  hasDoubleShot() {
    return this.doubleShots > 0;
  }

  consumeDoubleShot() {
    if (this.doubleShots > 0) this.doubleShots--;
  }

  activateRewind(hasGap = false) {
    if (this.rewinding || this.pendingRewind) return;
    if (hasGap) {
      this.pendingRewind = true;
      return;
    }
    this._startRewind();
  }

  _startRewind() {
    this.rewinding = true;
    this.rewindTimer = 0;
    this.rewindPrevOffset = 0;
  }

  update(dt, chain) {
    if (this.pendingRewind && !this.rewinding && !chain.hasGap()) {
      this.pendingRewind = false;
      this._startRewind();
    }

    let rewindDelta = 0;
    const isRewindingFrame = this.rewinding;
    if (this.rewinding) {
      this.rewindTimer += dt;
      const t = Math.min(1, this.rewindTimer / POWERUP_CONFIG.rewind.duration);
      const easeOut = 1 - (1 - t) * (1 - t);
      const totalDist = POWERUP_CONFIG.rewind.ballsDistance * BALL_METRICS.spacing;
      const targetOffset = -totalDist * easeOut;
      rewindDelta = targetOffset - this.rewindPrevOffset;
      this.rewindPrevOffset = targetOffset;

      if (t >= 1) {
        this.rewinding = false;
      }
    }

    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const eff = this.activeEffects[i];
      eff.remaining -= dt;
      if (eff.remaining <= 0) {
        if (eff.type === SPECIAL_BALL_TYPES.ICE) {
          this.iceRecoveryTimer = POWERUP_CONFIG.ice.recoveryDuration;
        }
        this.activeEffects.splice(i, 1);
      }
    }

    if (this.iceRecoveryTimer > 0) {
      this.iceRecoveryTimer = Math.max(0, this.iceRecoveryTimer - dt);
    }

    return { isRewinding: isRewindingFrame, rewindDelta };
  }

  getSpeedMultiplier() {
    const ice = this.activeEffects.find((e) => e.type === SPECIAL_BALL_TYPES.ICE);
    if (ice) {
      return POWERUP_CONFIG.ice.speedMultiplier;
    }
    if (this.iceRecoveryTimer > 0) {
      const t = 1 - this.iceRecoveryTimer / POWERUP_CONFIG.ice.recoveryDuration;
      return (
        POWERUP_CONFIG.ice.speedMultiplier +
        (1 - POWERUP_CONFIG.ice.speedMultiplier) * t
      );
    }
    return 1;
  }

  getActiveHudEffects() {
    this.hudEffects.length = 0;
    for (let i = 0; i < this.activeEffects.length; i++) {
      this.hudEffects.push(this.activeEffects[i]);
    }
    if (this.doubleShots > 0) {
      this.doubleHud.remaining = this.doubleShots;
      this.hudEffects.push(this.doubleHud);
    }
    if (this.rewinding) {
      this.rewindHud.remaining = Math.max(
        0,
        POWERUP_CONFIG.rewind.duration - this.rewindTimer
      );
      this.hudEffects.push(this.rewindHud);
    }
    return this.hudEffects;
  }
}