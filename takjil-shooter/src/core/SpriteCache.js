import { GAME_CONFIG } from '../config/gameConfig.js';
import { BALL_DIAMETER, STANDARD_BALL_TYPES } from '../config/ballConfig.js';
import { SPECIAL_BALL_TYPES } from '../config/powerUpConfig.js';

export class SpriteCache {
  constructor() {
    this.sprites = new Map();
    this.dpr = 1;
  }

  async loadAll(dpr = 1) {
    const clampedDpr = Math.min(dpr, GAME_CONFIG.maxDpr);
    if (this.sprites.size > 0 && Math.abs(this.dpr - clampedDpr) < 0.01) {
      return;
    }
    this.dpr = clampedDpr;
    this.sprites.clear();
    const entries = [];

    for (const ball of STANDARD_BALL_TYPES) {
      entries.push({
        key: `ball_${ball.id}`,
        src: `assets/images/balls/${ball.id}.svg`,
        width: BALL_DIAMETER,
        height: BALL_DIAMETER,
      });
    }

    for (const specialId of Object.values(SPECIAL_BALL_TYPES)) {
      entries.push({
        key: `ball_${specialId}`,
        src: `assets/images/balls/${specialId}.svg`,
        width: BALL_DIAMETER,
        height: BALL_DIAMETER,
      });
    }

    entries.push(
      {
        key: 'cannon',
        src: 'assets/images/cannon/lantern-cannon.svg',
        width: 116,
        height: 116,
      },
      {
        key: 'gate',
        src: 'assets/images/backgrounds/gate.svg',
        width: 110,
        height: 110,
      },
      {
        key: 'tunnel_bridge',
        src: 'assets/images/tunnels/bridge.svg',
        width: 180,
        height: 96,
      },
      {
        key: 'tunnel_pendopo',
        src: 'assets/images/tunnels/pendopo.svg',
        width: 180,
        height: 100,
      },
      {
        key: 'tunnel_gapura',
        src: 'assets/images/tunnels/gapura.svg',
        width: 180,
        height: 100,
      },
      {
        key: 'particle_crescent',
        src: 'assets/images/effects/particle-crescent.svg',
        width: 24,
        height: 24,
      },
      {
        key: 'particle_star',
        src: 'assets/images/effects/particle-star.svg',
        width: 24,
        height: 24,
      },
      {
        key: 'particle_ketupat',
        src: 'assets/images/effects/particle-ketupat.svg',
        width: 24,
        height: 24,
      },
      {
        key: 'special_ring',
        src: 'assets/images/effects/special-ring.svg',
        width: BALL_DIAMETER + 4,
        height: BALL_DIAMETER + 4,
      },
      {
        key: 'badge_ice',
        src: 'assets/images/effects/badge-ice.svg',
        width: 22,
        height: 22,
      },
      {
        key: 'badge_bomb',
        src: 'assets/images/effects/badge-bomb.svg',
        width: 22,
        height: 22,
      },
      {
        key: 'badge_rewind',
        src: 'assets/images/effects/badge-rewind.svg',
        width: 22,
        height: 22,
      },
      {
        key: 'badge_double',
        src: 'assets/images/effects/badge-double.svg',
        width: 22,
        height: 22,
      }
    );

    await Promise.all(entries.map((entry) => this._loadAndRasterize(entry)));
  }

  _loadAndRasterize({ key, src, width, height }) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(width * this.dpr);
        canvas.height = Math.ceil(height * this.dpr);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        this.sprites.set(key, { canvas, width, height });
        resolve();
      };
      img.onerror = () => reject(new Error(`Failed to load sprite: ${src}`));
      img.src = src;
    });
  }

  get(key) {
    return this.sprites.get(key) || null;
  }
}