import { BALL_METRICS } from '../config/ballConfig.js';
import { POWERUP_CONFIG, SPECIAL_BALL_TYPES } from '../config/powerUpConfig.js';
import { BALL_STATES } from './Ball.js';

export class SpecialBallExecutor {
  static activate(ball, chain, powerUpManager, scoreManager, effects, audio) {
    const type = ball.specialType;
    if (!type || ball.covered) return;

    switch (type) {
      case SPECIAL_BALL_TYPES.ICE: {
        powerUpManager.activateIce();
        effects.spawnIceBurst(ball.x, ball.y);
        effects.spawnPopup(ball.x, ball.y - 26, POWERUP_CONFIG.ice.label, POWERUP_CONFIG.ice.color, 1.15);
        if (audio) audio.playIce();
        break;
      }

      case SPECIAL_BALL_TYPES.BOMB: {
        const radiusDist = POWERUP_CONFIG.bomb.radiusInBalls * BALL_METRICS.spacing;
        const centerDist = ball.distance;
        const toRemoveIndices = [];
        const bombedBalls = [];

        for (let i = 0; i < chain.balls.length; i++) {
          const b = chain.balls[i];
          if (b.state === BALL_STATES.REMOVING || b.covered || b.distance < 0) continue;
          if (b !== ball && Math.abs(b.distance - centerDist) <= radiusDist + 2) {
            toRemoveIndices.push(i);
            bombedBalls.push(b);
          }
        }

        const pts = scoreManager.scoreBomb(bombedBalls);
        if (pts > 0) {
          effects.spawnPopup(ball.x, ball.y - 16, `+${pts}`, '#FFF1D6');
        }
        effects.spawnPopup(ball.x, ball.y - 38, POWERUP_CONFIG.bomb.label, POWERUP_CONFIG.bomb.color, 1.2);
        effects.spawnBombBurst(ball.x, ball.y);
        chain.removeIndices(toRemoveIndices);
        if (audio) audio.playBomb();
        break;
      }

      case SPECIAL_BALL_TYPES.REWIND: {
        powerUpManager.activateRewind(chain.hasGap());
        effects.spawnRewindLines(chain);
        effects.spawnPopup(ball.x, ball.y - 26, POWERUP_CONFIG.rewind.label, POWERUP_CONFIG.rewind.color, 1.15);
        if (audio) audio.playRewind();
        break;
      }

      case SPECIAL_BALL_TYPES.DOUBLE: {
        powerUpManager.activateDouble();
        effects.spawnDoubleBurst(ball.x, ball.y);
        effects.spawnPopup(ball.x, ball.y - 26, POWERUP_CONFIG.double.label, POWERUP_CONFIG.double.color, 1.15);
        if (audio) audio.playDouble();
        break;
      }

      default:
        break;
    }
  }
}