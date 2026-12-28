import { GAME_CONFIG } from '../config/gameConfig.js';
import { BOARD_PATH_CONFIG } from '../config/pathConfig.js';

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.pointerX = BOARD_PATH_CONFIG.cannon.x;
    this.pointerY = BOARD_PATH_CONFIG.cannon.y - 100;
    this.isTouchAiming = false;
    this.activeTouchId = null;

    this._touchStartClientX = 0;
    this._touchStartClientY = 0;
    this._touchMoved = false;
    this._touchStartedInSwapZone = false;

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.worldWidth = GAME_CONFIG.boardWidth;
    this.worldHeight = GAME_CONFIG.boardHeight;

    this.onShoot = null;
    this.onSwap = null;
    this.onPauseToggle = null;
    this.onFirstInteraction = null;
    this._interacted = false;

    this._bindEvents();
  }

  get wasDragged() {
    return this._touchMoved;
  }

  setTransform(
    scale,
    offsetX,
    offsetY,
    worldWidth = GAME_CONFIG.boardWidth,
    worldHeight = GAME_CONFIG.boardHeight
  ) {
    this.scale = scale;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
  }

  _notifyInteraction() {
    if (!this._interacted) {
      this._interacted = true;
      if (this.onFirstInteraction) this.onFirstInteraction();
    }
  }

  _toVirtual(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.offsetX) / this.scale;
    const y = (clientY - rect.top - this.offsetY) / this.scale;
    this.pointerX = Math.max(0, Math.min(this.worldWidth, x));
    this.pointerY = Math.max(0, Math.min(this.worldHeight, y));
  }

  _isInCannonSwapZone(vx, vy) {
    const dx = vx - GAME_CONFIG.layout.cannonX;
    const dy = vy - GAME_CONFIG.layout.cannonY;
    const r = GAME_CONFIG.cannon.swapZoneRadius * GAME_CONFIG.layout.cannonScale;
    return dx * dx + dy * dy <= r * r;
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      this._toVirtual(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      this._notifyInteraction();
      this._toVirtual(e.clientX, e.clientY);
      if (this.onShoot) this.onShoot(this.pointerX, this.pointerY);
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._notifyInteraction();
      if (this.onSwap) this.onSwap();
    });

    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        this._notifyInteraction();
        if (this.activeTouchId !== null) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        this.activeTouchId = touch.identifier;
        this.isTouchAiming = true;
        this._touchStartClientX = touch.clientX;
        this._touchStartClientY = touch.clientY;
        this._touchMoved = false;
        this._toVirtual(touch.clientX, touch.clientY);
        this._touchStartedInSwapZone = this._isInCannonSwapZone(this.pointerX, this.pointerY);
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const touch = e.changedTouches[i];
          if (touch.identifier === this.activeTouchId) {
            const dist = Math.hypot(
              touch.clientX - this._touchStartClientX,
              touch.clientY - this._touchStartClientY
            );
            if (dist > GAME_CONFIG.cannon.tapMaxMovePx) {
              this._touchMoved = true;
            }
            this._toVirtual(touch.clientX, touch.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchend',
      (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const touch = e.changedTouches[i];
          if (touch.identifier === this.activeTouchId) {
            this._toVirtual(touch.clientX, touch.clientY);
            this.activeTouchId = null;
            this.isTouchAiming = false;

            const isSwapTap =
              !this._touchMoved &&
              this._touchStartedInSwapZone &&
              this._isInCannonSwapZone(this.pointerX, this.pointerY);

            if (isSwapTap) {
              if (this.onSwap) this.onSwap();
            } else if (this.onShoot) {
              this.onShoot(this.pointerX, this.pointerY);
            }
            break;
          }
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchcancel',
      (e) => {
        e.preventDefault();
        this.activeTouchId = null;
        this.isTouchAiming = false;
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      this._notifyInteraction();
      if (
        e.code === 'Space' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyQ'
      ) {
        e.preventDefault();
        if (this.onSwap) this.onSwap();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        if (this.onPauseToggle) this.onPauseToggle();
      }
    });
  }
}