import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_METRICS, STANDARD_BALL_TYPES } from '../config/ballConfig.js';
import { Ball } from '../gameplay/Ball.js';

const HAND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 0 1 4 0v5.5V9a2 2 0 0 1 4 0v1a2 2 0 0 1 3 1z"/></svg>`;
const MOUSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 9-6 1.2 3.4 6.4-3 1.6-3.4-6.5L5 19z"/></svg>`;

const TEXT = {
  drag: 'Geser untuk membidik, lepas untuk menembak',
  tap: 'Atau ketuk langsung ke arah bola',
  click: 'Arahkan mouse, klik untuk menembak',
  swapTouch: 'Ketuk penembak untuk menukar bola',
  swapMouse: 'Klik kanan atau tombol Tukar untuk menukar bola',
};

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export class Tutorial {
  constructor(game, { onFinish }) {
    this.game = game;
    this.onFinish = onFinish;
    this.active = false;
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.el = document.createElement('div');
    this.el.className = 'tutorial hidden';
    this.el.innerHTML = `
      <svg class="tutorial-dim" aria-hidden="true">
        <mask id="tutorial-mask">
          <rect width="100%" height="100%" fill="#fff"></rect>
          <circle></circle><circle></circle><circle></circle>
        </mask>
        <rect width="100%" height="100%" mask="url(#tutorial-mask)"></rect>
      </svg>
      <svg class="tutorial-trail" aria-hidden="true"><path></path></svg>
      <div class="tutorial-ring"></div>
      <div class="tutorial-ring tutorial-ring-alt"></div>
      <div class="tutorial-pointer">${this.isTouch ? HAND : MOUSE}</div>
      <div class="tutorial-caption" role="status"><b></b><span></span></div>
      <button type="button" class="tutorial-skip">Lewati</button>`;
    game.uiLayer.appendChild(this.el);

    this.trail = this.el.querySelector('path');
    this.holes = this.el.querySelectorAll('.tutorial-dim circle');
    [this.ring, this.ringAlt] = this.el.querySelectorAll('.tutorial-ring');
    this.pointer = this.el.querySelector('.tutorial-pointer');
    this.caption = this.el.querySelector('.tutorial-caption');
    this.el.querySelector('.tutorial-skip').addEventListener('click', () => this.finish());
  }

  start() {
    this.steps = this.isTouch ? ['drag', 'tap', 'swap'] : ['click', 'swap'];
    this.index = 0;
    this.active = true;
    this._setupStep();
  }

  cancel() {
    this.active = false;
    this.el.classList.add('hidden');
  }

  finish() {
    if (!this.active) return;
    this.cancel();
    this.onFinish();
  }

  get step() {
    return this.steps[this.index];
  }

  canShoot() {
    if (this.step === 'swap' || this.shotFired) return false;
    if (this.step === 'drag') return this.game.input.wasDragged;
    if (this.step === 'tap') return !this.game.input.wasDragged;
    return true;
  }

  handleShot() {
    this.shotFired = true;
  }

  handleSwap() {
    this.swapped = true;
    this.delay = 0.6;
  }

  reseed() {
    if (this.active) this._setupStep();
  }

  _setupStep() {
    const { chain, projectiles, cannon, path } = this.game;
    const [first, second] = STANDARD_BALL_TYPES.map((type) => type.id);
    this.time = 0;
    this.delay = 0.5;
    this.shotFired = false;
    this.swapped = false;
    projectiles.reset();
    chain.reset();

    this.ammo = this.step === 'tap' ? second : first;
    cannon.activeAmmo = { type: this.ammo };
    cannon.nextAmmo = { type: this.ammo === first ? second : first };

    this.targetDistance = this._findTargetDistance(path);
    const count = this.step === 'swap' ? 0 : 2;
    for (let i = 0; i < count; i += 1) {
      chain.balls.push(new Ball(this.ammo, this.targetDistance + i * BALL_METRICS.spacing));
    }
    chain.syncPositions();
  }

  _findTargetDistance(path) {
    const { cannon } = this.game;
    const point = {};
    const minRange = 120 * GAME_CONFIG.layout.cannonScale;
    let best = path.getGateDistance() * 0.5;
    let bestRange = Infinity;

    for (let d = BALL_METRICS.spacing; d < path.getGateDistance() * 0.85; d += 12) {
      if (path.isUnderTunnel(d, BALL_METRICS.diameter) || path.isUnderTunnel(d + BALL_METRICS.spacing, BALL_METRICS.diameter)) continue;
      path.getPointAtDistance(d, point);
      const range = Math.hypot(point.x - cannon.x, point.y - cannon.y);
      if (range > minRange && range < bestRange) {
        best = d;
        bestRange = range;
      }
    }
    return best;
  }

  update(dt) {
    const { chain, projectiles, cannon } = this.game;
    this.time += dt;
    if (this.step !== 'swap') cannon.activeAmmo = { type: this.ammo };

    const pending = projectiles.pool.some((p) => p.active);
    const cleared = this.step !== 'swap' && this.shotFired && chain.balls.length === 0;

    if (this.shotFired && !pending && !cleared && chain.balls.length === 2) this.shotFired = false;

    if (cleared || this.swapped) {
      this.delay -= dt;
      if (this.delay <= 0) this._next();
    }
  }

  _next() {
    this.index += 1;
    if (this.index >= this.steps.length) {
      this.finish();
      return;
    }
    this._setupStep();
  }

  _toScreen(x, y) {
    const { scale, offsetX, offsetY } = this.game;
    return { x: offsetX + x * scale, y: offsetY + y * scale };
  }

  render(visible) {
    const show = this.active && visible;
    this.el.classList.toggle('hidden', !show);
    if (!show) return;

    const { cannon, input, path, scale } = this.game;
    const cs = GAME_CONFIG.layout.cannonScale;
    const center = this._toScreen(cannon.x, cannon.y);
    const point = {};
    path.getPointAtDistance(this.targetDistance + BALL_METRICS.spacing / 2, point);
    const target = this._toScreen(point.x, point.y);
    const progress = this.reducedMotion ? 1 : (this.time % 2.6) / 2.6;
    let hand = target;
    let pressed = progress > 0.3 && progress < 0.75;
    let trail = '';

    if (this.step === 'drag' || this.step === 'click') {
      const endAngle = Math.atan2(point.y - cannon.y, point.x - cannon.x);
      const range = Math.hypot(point.x - cannon.x, point.y - cannon.y);
      const at = (t) => {
        const angle = endAngle - 1.8 * (1 - t);
        const radius = 85 * cs + (range - 85 * cs) * t * t;
        return { x: cannon.x + Math.cos(angle) * radius, y: cannon.y + Math.sin(angle) * radius };
      };
      const t = ease(clamp((progress - 0.15) / 0.6, 0, 1));
      const world = at(t);
      hand = this._toScreen(world.x, world.y);
      pressed = this.step === 'drag' ? progress > 0.1 && progress < 0.8 : progress > 0.8;
      trail = Array.from({ length: 21 }, (_, i) => {
        const p = this._toScreen(at(i / 20).x, at(i / 20).y);
        return `${i ? 'L' : 'M'}${p.x} ${p.y}`;
      }).join(' ');
      if (!input.isTouchAiming && this.isTouch && !this.shotFired) {
        input.pointerX = world.x;
        input.pointerY = world.y;
      }
    } else if (this.step === 'swap') {
      hand = center;
    }

    const busy = input.isTouchAiming || this.shotFired || this.swapped;
    this.pointer.style.transform = `translate(${hand.x}px, ${hand.y}px) scale(${pressed ? 0.85 : 1.1})`;
    this.pointer.classList.toggle('is-hidden', busy);
    this.pointer.classList.toggle('is-pressed', pressed && !busy);
    this.trail.setAttribute('d', busy ? '' : trail);

    if (this.step === 'swap') {
      const button = document.getElementById('btn-hud-swap').getBoundingClientRect();
      const origin = this.el.getBoundingClientRect();
      this._placeRing(this.ring, center, 140 * cs * scale);
      const swapButton = {
        x: button.left - origin.left + button.width / 2,
        y: button.top - origin.top + button.height / 2,
      };
      this._placeRing(this.ringAlt, swapButton, button.width + 14);
      this._spotlight([center, 76 * cs * scale], [swapButton, button.width / 2 + 12]);
    } else {
      const size = BALL_METRICS.diameter * 2.6 * scale;
      this._placeRing(this.ring, target, size);
      this._spotlight([center, 76 * cs * scale], [target, size / 2 + 8]);
    }
    this.ringAlt.hidden = this.step !== 'swap';

    this._renderCaption(center, target, 75 * cs * scale);
  }

  _spotlight(...areas) {
    this.holes.forEach((hole, i) => {
      const [at, radius] = areas[i] ?? [{ x: 0, y: 0 }, 0];
      hole.setAttribute('cx', at.x);
      hole.setAttribute('cy', at.y);
      hole.setAttribute('r', radius);
    });
  }

  _placeRing(ring, at, size) {
    Object.assign(ring.style, {
      left: `${at.x - size / 2}px`,
      top: `${at.y - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
    });
  }

  _renderCaption(center, target, gap) {
    const text = this.step === 'swap' ? (this.isTouch ? TEXT.swapTouch : TEXT.swapMouse) : TEXT[this.step];
    this.caption.firstElementChild.textContent = `${this.index + 1}/${this.steps.length}`;
    this.caption.lastElementChild.textContent = text;

    const { offsetWidth: width, offsetHeight: height } = this.caption;
    const below = this.step === 'swap' || target.y <= center.y;
    const top = below ? center.y + gap : center.y - gap - height;
    this.caption.style.left = `${clamp(center.x - width / 2, 8, this.el.clientWidth - width - 8)}px`;
    this.caption.style.top = `${clamp(top, 80, this.el.clientHeight - height - 90)}px`;
  }
}