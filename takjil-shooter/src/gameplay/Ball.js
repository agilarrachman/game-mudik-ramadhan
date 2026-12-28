import { BALL_METRICS } from '../config/ballConfig.js';

export const BALL_STATES = {
  NORMAL: 'normal',
  INSERTING: 'inserting',
  REMOVING: 'removing',
};

let nextBallId = 1;

export class Ball {
  constructor(type, distance = 0, specialType = null) {
    this.id = nextBallId++;
    this.type = type;
    this.distance = distance;
    this.state = BALL_STATES.NORMAL;
    this.specialType = specialType;
    this.isSpecial = specialType !== null;
    this.covered = false;
    this.pulsePhase = (this.id * 1.37) % (Math.PI * 2);

    this.x = 0;
    this.y = 0;
    this.tx = 1;
    this.ty = 0;

    this.scale = 1;
    this.alpha = 1;
    this.scored = false;

    this.insertTimer = 0;
    this.insertDuration = 0;
    this.visualOffset = 0;

    this.removeTimer = 0;
    this.removeDuration = 0;
  }

  updatePosition(path, posScratch) {
    const raw = this.distance + this.visualOffset;
    path.getPointAtDistance(Math.max(0, raw), posScratch);
    const behindStart = Math.min(0, raw);
    this.x = posScratch.x + posScratch.tx * behindStart;
    this.y = posScratch.y + posScratch.ty * behindStart;
    this.tx = posScratch.tx;
    this.ty = posScratch.ty;
    this.covered = path.isUnderTunnel(this.distance, BALL_METRICS.radius);
  }
}