import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_SPACING } from '../config/ballConfig.js';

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
    return (this.chain.balls.length * BALL_SPACING) / gateDist;
  }

  update(dt, effectiveSpeed, isRewinding, rewindOffset, onGameOverFinished) {
    if (this.isGameOverAnimating) {
      this.gameOverTimer += dt;
      this.chain.update(dt, GAME_CONFIG.chain.gameOverPullSpeed, false, 0);
      // Remove balls that enter deep into gate during closing animation
      const endDist = this.path.totalLength + 20;
      while (
        this.chain.balls.length > 0 &&
        this.chain.balls[this.chain.balls.length - 1].distance > endDist
      ) {
        this.chain.balls.pop();
      }
      if (this.gameOverTimer >= GAME_CONFIG.chain.gameOverAnimDuration) {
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
