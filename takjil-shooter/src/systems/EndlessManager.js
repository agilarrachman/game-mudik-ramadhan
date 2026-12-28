import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_METRICS } from '../config/ballConfig.js';

export class EndlessManager {
  constructor(path, difficultyManager, spawner, chain) {
    this.path = path;
    this.difficulty = difficultyManager;
    this.spawner = spawner;
    this.chain = chain;

    this.isGameOverAnimating = false;
    this.gameOverTimer = 0;
  }

  startNewRun() {
    this.difficulty.reset();
    this.chain.reset();
    this.isGameOverAnimating = false;
    this.gameOverTimer = 0;

    this.spawner.spawnInitialChain(
      this.chain,
      this.difficulty.initialBalls,
      this.difficulty.activeColorCount
    );
  }

  getChainLengthRatio() {
    const gateDist = this.path.getGateDistance();
    if (gateDist <= 0) return 0;
    return (this.chain.balls.length * BALL_METRICS.spacing) / gateDist;
  }

  update(dt, effectiveSpeed, isRewinding, rewindOffset, onGameOverFinished) {
    if (this.isGameOverAnimating) {
      this.gameOverTimer += dt;
      const pullSpeed =
        GAME_CONFIG.chain.gameOverPullSpeed +
        GAME_CONFIG.chain.gameOverPullAccel * this.gameOverTimer;
      this.chain.advanceAll(dt, pullSpeed);

      // Remove balls as they enter the gate until the entire chain is sucked in
      const endDist = this.path.getGateDistance() + 16;
      while (
        this.chain.balls.length > 0 &&
        this.chain.balls[this.chain.balls.length - 1].distance > endDist
      ) {
        this.chain.balls.pop();
      }
      if (
        this.chain.balls.length === 0 ||
        this.gameOverTimer >= GAME_CONFIG.chain.gameOverAnimDuration
      ) {
        this.isGameOverAnimating = false;
        if (onGameOverFinished) onGameOverFinished();
      }
      return;
    }

    const ratio = this.getChainLengthRatio();
    this.difficulty.update(dt, ratio);

    if (!isRewinding) {
      this.spawner.update(
        dt,
        this.chain,
        this.difficulty.spawnInterval,
        this.difficulty.activeColorCount,
        this.difficulty.elapsedTime
      );
    }

    this.chain.update(dt, effectiveSpeed, isRewinding, rewindOffset);

    if (!isRewinding && this.chain.getFrontDistance() >= this.path.getGateDistance()) {
      this.isGameOverAnimating = true;
      this.gameOverTimer = 0;
    }
  }
}
