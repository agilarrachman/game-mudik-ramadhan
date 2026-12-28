import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_METRICS } from '../config/ballConfig.js';
import { BALL_STATES } from './Ball.js';

export class BallMatcher {
  constructor(path = null) {
    this.path = path;
  }

  findMatchAt(balls, centerIndex) {
    if (centerIndex < 0 || centerIndex >= balls.length) return [];
    const centerBall = balls[centerIndex];
    if (!centerBall || centerBall.state === BALL_STATES.REMOVING) return [];

    let start = centerIndex;
    let end = centerIndex;

    while (start > 0 && this._isLinked(balls[start - 1], balls[start])) {
      start--;
    }
    while (end < balls.length - 1 && this._isLinked(balls[end], balls[end + 1])) {
      end++;
    }

    if (end - start + 1 < GAME_CONFIG.chain.minMatchCount) return [];

    const indices = [];
    for (let i = start; i <= end; i++) {
      indices.push(i);
    }
    return indices;
  }

  _isLinked(backBall, frontBall) {
    if (backBall.state === BALL_STATES.REMOVING || frontBall.state === BALL_STATES.REMOVING) {
      return false;
    }
    if (backBall.type !== frontBall.type) return false;
    return frontBall.distance - backBall.distance <= BALL_METRICS.spacing + 2.5;
  }
}