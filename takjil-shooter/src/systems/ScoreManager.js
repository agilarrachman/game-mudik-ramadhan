import { GAME_CONFIG } from '../config/gameConfig.js';

export class ScoreManager {
  constructor(storage) {
    this.storage = storage;
    this.score = 0;
    this.bestScore = storage.getBestScore();
    this.isNewRecord = false;
    this.ballsDestroyed = 0;
    this.comboCount = 0;
    this.highestCombo = 0;
    this.comboTimer = 0;
    this.chainReactionLevel = 0;
    this.luckyBonusTotal = 0;
  }

  reset() {
    this.score = 0;
    this.bestScore = this.storage.getBestScore();
    this.isNewRecord = false;
    this.ballsDestroyed = 0;
    this.comboCount = 0;
    this.highestCombo = 0;
    this.comboTimer = 0;
    this.chainReactionLevel = 0;
    this.luckyBonusTotal = 0;
  }

  update(dt) {
    if (this.comboCount > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.chainReactionLevel = 0;
      }
    }
  }

  resetComboOnMiss() {
    this.comboCount = 0;
    this.comboTimer = 0;
    this.chainReactionLevel = 0;
  }

  getComboMultiplier() {
    if (this.comboCount <= 1) return 1;
    const raw = 1 + GAME_CONFIG.scoring.comboStep * (this.comboCount - 1);
    return Math.min(GAME_CONFIG.scoring.maxComboMultiplier, raw);
  }

  scoreMatch(matchedBalls, isChainReaction) {
    const unscored = [];
    for (let i = 0; i < matchedBalls.length; i++) {
      if (!matchedBalls[i].scored) {
        matchedBalls[i].scored = true;
        unscored.push(matchedBalls[i]);
      }
    }
    if (unscored.length === 0) return 0;

    this.comboCount++;
    this.comboTimer = GAME_CONFIG.chain.comboWindow;
    if (this.comboCount > this.highestCombo) {
      this.highestCombo = this.comboCount;
    }

    if (isChainReaction) {
      this.chainReactionLevel++;
    } else {
      this.chainReactionLevel = 0;
    }

    const count = unscored.length;
    this.ballsDestroyed += count;

    const base = count * GAME_CONFIG.scoring.basePerBall;
    const extra =
      count > GAME_CONFIG.chain.minMatchCount
        ? (count - GAME_CONFIG.chain.minMatchCount) * GAME_CONFIG.scoring.extraBallBonus
        : 0;
    const chainBonus = isChainReaction
      ? GAME_CONFIG.scoring.chainReactionBonus * this.chainReactionLevel
      : 0;

    const multiplier = this.getComboMultiplier();
    const total = Math.round((base + extra + chainBonus) * multiplier);
    this._addScore(total);
    return total;
  }

  scoreBomb(balls) {
    let count = 0;
    for (let i = 0; i < balls.length; i++) {
      if (!balls[i].scored) {
        balls[i].scored = true;
        count++;
      }
    }
    if (count === 0) return 0;

    this.ballsDestroyed += count;
    const total = count * GAME_CONFIG.scoring.bombPerBall;
    this._addScore(total);
    return total;
  }

  scoreLuckyBonus() {
    const bonus = GAME_CONFIG.scoring.luckyBonus;
    this.luckyBonusTotal += bonus;
    this._addScore(bonus);
    return bonus;
  }

  scoreClearPath() {
    const bonus = GAME_CONFIG.scoring.clearPathBonus;
    this._addScore(bonus);
    return bonus;
  }

  _addScore(points) {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewRecord = true;
    }
  }

  commitBestScore() {
    if (this.score >= this.storage.getBestScore()) {
      this.storage.setBestScore(this.score);
    }
  }
}
