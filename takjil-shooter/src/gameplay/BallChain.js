import { GAME_CONFIG } from '../config/gameConfig.js';
import { POWERUP_CONFIG } from '../config/powerUpConfig.js';
import { BALL_METRICS } from '../config/ballConfig.js';
import { Ball, BALL_STATES } from './Ball.js';

export class BallChain {
  constructor(path, matcher) {
    this.path = path;
    this.matcher = matcher;
    this.balls = [];
    this.posScratch = { x: 0, y: 0, tx: 1, ty: 0 };

    this.onMatch = null;
    this.onGapClosed = null;
    this.onPathCleared = null;
    this.animTime = 0;

    this._segStarts = new Int32Array(256);
    this._segEnds = new Int32Array(256);
  }

  reset() {
    this.balls.length = 0;
    this.animTime = 0;
  }

  hasGap() {
    for (let i = 1; i < this.balls.length; i++) {
      if (this.balls[i].distance - this.balls[i - 1].distance > BALL_METRICS.spacing + 0.5) {
        return true;
      }
    }
    return false;
  }

  getFrontDistance() {
    if (this.balls.length === 0) return 0;
    return this.balls[this.balls.length - 1].distance;
  }

  getActiveTypes(outSet) {
    outSet.clear();
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (b.state !== BALL_STATES.REMOVING) {
        outSet.add(b.type);
      }
    }
    return outSet;
  }

  update(dt, chainSpeed, isRewinding = false, rewindOffset = 0) {
    this.animTime += dt;
    if (this.balls.length === 0) return;

    if (isRewinding) {
      if (rewindOffset !== 0) {
        const frontDistance = this.getFrontDistance();
        const maxRetreat = Math.max(0, frontDistance - POWERUP_CONFIG.rewind.minFrontDistance);
        const actualDelta = Math.max(rewindOffset, -maxRetreat);
        if (actualDelta !== 0) {
          for (let i = 0; i < this.balls.length; i++) {
            this.balls[i].distance += actualDelta;
          }
        }
      }
    } else {
      this._moveSegments(dt, chainSpeed);
    }

    this._updateBallAnimations(dt);
    this.syncPositions();
  }

  advanceAll(dt, speed) {
    this.animTime += dt;
    if (this.balls.length === 0) return;

    const delta = speed * dt;
    for (let i = 0; i < this.balls.length; i++) {
      this.balls[i].distance += delta;
    }

    this._updateBallAnimations(dt);
    this.syncPositions();
  }

  _moveSegments(dt, chainSpeed) {
    const n = this.balls.length;
    if (n === 0) return;

    if (n > this._segStarts.length) {
      const cap = Math.max(n, this._segStarts.length * 2);
      this._segStarts = new Int32Array(cap);
      this._segEnds = new Int32Array(cap);
    }

    let segCount = 0;
    let segStart = 0;
    for (let i = 1; i < n; i++) {
      if (this.balls[i].distance - this.balls[i - 1].distance > BALL_METRICS.spacing + 0.5) {
        this._segStarts[segCount] = segStart;
        this._segEnds[segCount] = i - 1;
        segCount++;
        segStart = i;
      }
    }
    this._segStarts[segCount] = segStart;
    this._segEnds[segCount] = n - 1;
    segCount++;

    const rearAdvance = chainSpeed * dt;
    const rearStart = this._segStarts[0];
    const rearEnd = this._segEnds[0];
    for (let i = rearStart; i <= rearEnd; i++) {
      this.balls[i].distance += rearAdvance;
    }

    if (segCount > 1) {
      const pullDelta = GAME_CONFIG.chain.pullBackSpeed * dt;
      for (let s = 1; s < segCount; s++) {
        const sStart = this._segStarts[s];
        const sEnd = this._segEnds[s];
        const prevEnd = this._segEnds[s - 1];
        const minLeadDist = this.balls[prevEnd].distance + BALL_METRICS.spacing;
        const currentLeadDist = this.balls[sStart].distance;
        const targetLeadDist = currentLeadDist - pullDelta;

        if (targetLeadDist <= minLeadDist + 0.5) {
          const actualPull = currentLeadDist - minLeadDist;
          for (let i = sStart; i <= sEnd; i++) {
            this.balls[i].distance -= actualPull;
          }
          if (this.onGapClosed) {
            this.onGapClosed(sStart);
          }
          this._checkMatchAndMark(sStart, true);
        } else {
          for (let i = sStart; i <= sEnd; i++) {
            this.balls[i].distance -= pullDelta;
          }
        }
      }
    }

    for (let i = 1; i < n; i++) {
      const minDist = this.balls[i - 1].distance + BALL_METRICS.spacing;
      if (this.balls[i].distance < minDist) {
        this.balls[i].distance = minDist;
      }
    }
  }

  _updateBallAnimations(dt) {
    let removedAny = false;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === BALL_STATES.INSERTING) {
        b.insertTimer += dt;
        const t = Math.min(1, b.insertTimer / b.insertDuration);
        const easeOut = 1 - (1 - t) * (1 - t);
        b.visualOffset = -BALL_METRICS.spacing * (1 - easeOut);
        if (t >= 1) {
          b.visualOffset = 0;
          b.state = BALL_STATES.NORMAL;
        }
      } else if (b.state === BALL_STATES.REMOVING) {
        b.removeTimer += dt;
        const t = Math.min(1, b.removeTimer / b.removeDuration);
        b.scale = 1 - t * 0.85;
        b.alpha = 1 - t;
        if (t >= 1) {
          this.balls.splice(i, 1);
          removedAny = true;
        }
      }
    }

    if (removedAny && this.balls.length === 0 && this.onPathCleared) {
      this.onPathCleared();
    }
  }

  syncPositions() {
    for (let i = 0; i < this.balls.length; i++) {
      this.balls[i].updatePosition(this.path, this.posScratch);
    }
  }

  insertFromProjectile(projectile) {
    const hitIdx = projectile.hitIndex;
    if (hitIdx < 0 || hitIdx >= this.balls.length) return -1;

    const target = this.balls[hitIdx];
    if (target.covered) return -1;

    const dx = projectile.x - target.x;
    const dy = projectile.y - target.y;
    const dot = dx * target.tx + dy * target.ty;
    let insertIdx = dot >= 0 ? hitIdx + 1 : hitIdx;

    let newDistance = insertIdx === hitIdx + 1 ? target.distance + BALL_METRICS.spacing : target.distance;

    if (this.path.isUnderTunnel(newDistance, BALL_METRICS.radius)) {
      const altIdx = insertIdx === hitIdx + 1 ? hitIdx : hitIdx + 1;
      const altDist = altIdx === hitIdx + 1 ? target.distance + BALL_METRICS.spacing : target.distance;
      if (!this.path.isUnderTunnel(altDist, BALL_METRICS.radius)) {
        insertIdx = altIdx;
        newDistance = altDist;
      } else {
        return -1;
      }
    }

    const newBall = new Ball(projectile.type, newDistance, null);
    newBall.state = BALL_STATES.INSERTING;
    newBall.insertTimer = 0;
    newBall.insertDuration = GAME_CONFIG.chain.insertEaseDuration;
    newBall.visualOffset = 0;

    this.balls.splice(insertIdx, 0, newBall);

    for (let i = insertIdx + 1; i < this.balls.length; i++) {
      const minAllowed = this.balls[i - 1].distance + BALL_METRICS.spacing;
      if (this.balls[i].distance < minAllowed) {
        this.balls[i].distance = minAllowed;
        this.balls[i].state = BALL_STATES.INSERTING;
        this.balls[i].insertTimer = 0;
        this.balls[i].insertDuration = GAME_CONFIG.chain.insertEaseDuration;
      } else {
        break;
      }
    }

    this.syncPositions();
    this._checkMatchAndMark(insertIdx, false);
    return insertIdx;
  }

  _checkMatchAndMark(index, isChainReaction) {
    const matchedIndices = this.matcher.findMatchAt(this.balls, index);
    if (matchedIndices.length === 0) return false;

    const matchedBalls = [];
    for (let i = 0; i < matchedIndices.length; i++) {
      const idx = matchedIndices[i];
      const ball = this.balls[idx];
      if (ball && ball.state !== BALL_STATES.REMOVING) {
        ball.state = BALL_STATES.REMOVING;
        ball.removeTimer = 0;
        ball.removeDuration = GAME_CONFIG.chain.removeDuration;
        matchedBalls.push(ball);
      }
    }

    if (matchedBalls.length > 0 && this.onMatch) {
      this.onMatch(matchedBalls, isChainReaction);
    }
    return matchedBalls.length > 0;
  }

  removeIndices(indices) {
    for (let i = 0; i < indices.length; i++) {
      const idx = indices[i];
      const ball = this.balls[idx];
      if (ball && ball.state !== BALL_STATES.REMOVING) {
        ball.state = BALL_STATES.REMOVING;
        ball.removeTimer = 0;
        ball.removeDuration = GAME_CONFIG.chain.removeDuration;
      }
    }
  }

  removeBallImmediate(ball) {
    const idx = this.balls.indexOf(ball);
    if (idx !== -1) {
      this.balls.splice(idx, 1);
    }
  }

  draw(ctx, spriteCache) {
    let lastAlpha = 1;
    const animTime = this.animTime;
    const balls = this.balls;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (this.path.isUnderTunnel(b.distance, -BALL_METRICS.radius * 0.35)) continue;
      const entryFade = b.distance < 0 ? Math.max(0, 1 + b.distance / BALL_METRICS.radius) : 1;
      if (entryFade <= 0) continue;
      const alpha = b.alpha * entryFade;
      const sprite = spriteCache.get(`ball_${b.type}`);
      if (!sprite) continue;

      if (alpha !== lastAlpha) {
        ctx.globalAlpha = alpha;
        lastAlpha = alpha;
      }

      const pulse = b.isSpecial ? 1 + 0.045 * Math.sin(animTime * 4.5 + b.pulsePhase) : 1;
      const size = BALL_METRICS.diameter * b.scale * pulse;
      const half = size * 0.5;
      ctx.drawImage(sprite.canvas, b.x - half, b.y - half, size, size);

      if (b.isSpecial && alpha > 0.25) {
        const ring = spriteCache.get('special_ring');
        if (ring) {
          const rSize = (BALL_METRICS.diameter + 4 * BALL_METRICS.scale) * b.scale * pulse;
          ctx.drawImage(ring.canvas, b.x - rSize * 0.5, b.y - rSize * 0.5, rSize, rSize);
        }
        const badge = spriteCache.get(`badge_${b.specialType}`);
        if (badge) {
          const bSize = badge.width * b.scale * BALL_METRICS.scale;
          ctx.drawImage(
            badge.canvas,
            b.x + BALL_METRICS.radius * 0.56 - bSize * 0.5,
            b.y - BALL_METRICS.radius * 0.56 - bSize * 0.5,
            bSize,
            bSize
          );
        }
        if (Math.sin(animTime * 2.6 + b.pulsePhase) > 0.93) {
          const glint = spriteCache.get('particle_star');
          if (glint) {
            const gSize = 14 * b.scale * BALL_METRICS.scale;
            ctx.drawImage(
              glint.canvas,
              b.x - BALL_METRICS.radius * 0.65 - gSize * 0.5,
              b.y - BALL_METRICS.radius * 0.65 - gSize * 0.5,
              gSize,
              gSize
            );
          }
        }
      }
    }
    if (lastAlpha !== 1) {
      ctx.globalAlpha = 1;
    }
  }
}