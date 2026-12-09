import { DIFFICULTY_CONFIG } from '../config/difficultyConfig.js';

export class DifficultyManager {
  constructor() {
    this.elapsedTime = 0;
    this.difficulty = 0;
    this.ballSpeed = DIFFICULTY_CONFIG.keyframes[0].speed;
    this.spawnInterval = DIFFICULTY_CONFIG.keyframes[0].spawnInterval;
    this.activeColorCount = DIFFICULTY_CONFIG.minColors;
    this.initialBalls = DIFFICULTY_CONFIG.keyframes[0].initialBalls;
  }

  reset() {
    this.elapsedTime = 0;
    this.difficulty = 0;
    this.ballSpeed = DIFFICULTY_CONFIG.keyframes[0].speed;
    this.spawnInterval = DIFFICULTY_CONFIG.keyframes[0].spawnInterval;
    this.activeColorCount = DIFFICULTY_CONFIG.minColors;
    this.initialBalls = DIFFICULTY_CONFIG.keyframes[0].initialBalls;
  }

  update(dt, chainLengthRatio = 0) {
    this.elapsedTime += dt;
    this.evaluateAt(this.elapsedTime, chainLengthRatio);
  }

  evaluateAt(timeSec, chainLengthRatio = 0) {
    const frames = DIFFICULTY_CONFIG.keyframes;
    const clampedTime = Math.max(0, timeSec);
    this.difficulty = Math.min(1, clampedTime / DIFFICULTY_CONFIG.maxDifficultyTime);

    let prev = frames[0];
    let next = frames[frames.length - 1];
    for (let i = 0; i < frames.length - 1; i++) {
      if (clampedTime >= frames[i].time && clampedTime <= frames[i + 1].time) {
        prev = frames[i];
        next = frames[i + 1];
        break;
      }
    }

    if (clampedTime >= next.time) {
      this.ballSpeed = Math.min(DIFFICULTY_CONFIG.maxSpeed, next.speed);
      this.spawnInterval = Math.max(DIFFICULTY_CONFIG.minSpawnInterval, next.spawnInterval);
      this.initialBalls = next.initialBalls;
      this._tryUnlockColor(next.colorCount, chainLengthRatio);
      return;
    }

    const span = Math.max(0.001, next.time - prev.time);
    const rawT = Math.max(0, Math.min(1, (clampedTime - prev.time) / span));
    // Smooth ease-out interpolation between keyframes
    const t = 1 - (1 - rawT) * (1 - rawT);

    this.ballSpeed = Math.min(
      DIFFICULTY_CONFIG.maxSpeed,
      prev.speed + (next.speed - prev.speed) * t
    );
    this.spawnInterval = Math.max(
      DIFFICULTY_CONFIG.minSpawnInterval,
      prev.spawnInterval + (next.spawnInterval - prev.spawnInterval) * t
    );
    this.initialBalls = Math.round(prev.initialBalls + (next.initialBalls - prev.initialBalls) * t);

    this._tryUnlockColor(prev.colorCount, chainLengthRatio);
  }

  _tryUnlockColor(targetColors, chainLengthRatio) {
    if (
      targetColors > this.activeColorCount &&
      chainLengthRatio < DIFFICULTY_CONFIG.maxChainRatioForColorUnlock
    ) {
      this.activeColorCount = Math.min(DIFFICULTY_CONFIG.maxColors, targetColors);
    }
  }
}
