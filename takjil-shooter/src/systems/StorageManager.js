const KEYS = {
  BEST_SCORE: 'takjilShooter.bestScore',
  MUSIC_VOLUME: 'takjilShooter.musicVolume',
  SFX_VOLUME: 'takjilShooter.sfxVolume',
  AIM_GUIDE: 'takjilShooter.aimGuide',
  VIBRATION: 'takjilShooter.vibration',
  SEEN_SPECIALS: 'takjilShooter.seenSpecials',
};

export class StorageManager {
  constructor() {
    this.memoryFallback = new Map();
  }

  _getRaw(key) {
    try {
      const val = window.localStorage.getItem(key);
      if (val !== null) return val;
    } catch {
      // Fallback to in-memory map when storage is unavailable
    }
    return this.memoryFallback.has(key) ? this.memoryFallback.get(key) : null;
  }

  _setRaw(key, value) {
    const str = String(value);
    this.memoryFallback.set(key, str);
    try {
      window.localStorage.setItem(key, str);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  getBestScore() {
    const raw = this._getRaw(KEYS.BEST_SCORE);
    const parsed = raw !== null ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  setBestScore(score) {
    this._setRaw(KEYS.BEST_SCORE, Math.floor(score));
  }

  getMusicVolume() {
    const raw = this._getRaw(KEYS.MUSIC_VOLUME);
    const parsed = raw !== null ? parseFloat(raw) : 0.45;
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0.45;
  }

  setMusicVolume(vol) {
    this._setRaw(KEYS.MUSIC_VOLUME, Math.max(0, Math.min(1, vol)));
  }

  getSfxVolume() {
    const raw = this._getRaw(KEYS.SFX_VOLUME);
    const parsed = raw !== null ? parseFloat(raw) : 0.7;
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0.7;
  }

  setSfxVolume(vol) {
    this._setRaw(KEYS.SFX_VOLUME, Math.max(0, Math.min(1, vol)));
  }

  getAimGuide() {
    const raw = this._getRaw(KEYS.AIM_GUIDE);
    if (raw === null) return true;
    return raw === 'true';
  }

  setAimGuide(enabled) {
    this._setRaw(KEYS.AIM_GUIDE, Boolean(enabled));
  }

  getVibration() {
    const raw = this._getRaw(KEYS.VIBRATION);
    if (raw === null) return true;
    return raw === 'true';
  }

  setVibration(enabled) {
    this._setRaw(KEYS.VIBRATION, Boolean(enabled));
  }

  getSeenSpecials() {
    const raw = this._getRaw(KEYS.SEEN_SPECIALS);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  markSpecialSeen(type) {
    const seen = this.getSeenSpecials();
    if (!seen.includes(type)) {
      seen.push(type);
      this._setRaw(KEYS.SEEN_SPECIALS, JSON.stringify(seen));
      return true;
    }
    return false;
  }
}
