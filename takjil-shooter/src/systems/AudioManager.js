export class AudioManager {
  constructor(storage) {
    this.storage = storage;
    this.musicVolume = storage.getMusicVolume();
    this.sfxVolume = storage.getSfxVolume();
    this.ctx = null;
    this.unlocked = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.isMusicPlaying = false;
  }

  unlock() {
    if (this.unlocked) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.isMusicPlaying && !this.musicTimer) {
      this._startMusicLoop();
    }
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.storage.setMusicVolume(this.musicVolume);
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.storage.setSfxVolume(this.sfxVolume);
  }

  startMusic() {
    this.isMusicPlaying = true;
    if (!this.unlocked) return;
    this._startMusicLoop();
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _startMusicLoop() {
    if (this.musicTimer) return;
    const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 880, 783.99, 659.25];
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.isMusicPlaying || this.musicVolume <= 0.01) return;
      if (document.hidden || this.ctx.state !== 'running') return;

      const freq = melody[this.musicStep % melody.length];
      this._playTone(freq, 'triangle', 0.16, this.musicVolume * 0.11, 0);

      if (this.musicStep % 4 === 0) {
        this._playBedug(this.musicVolume * 0.14);
      }
      this.musicStep++;
    }, 320);
  }

  _playBedug(gainVal) {
    if (!this.ctx || gainVal <= 0.001) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  _playTone(freq, type, duration, volume, delay = 0) {
    if (!this.ctx || volume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    if (!this.unlocked) return;
    this._playTone(620, 'triangle', 0.05, this.sfxVolume * 0.2);
  }

  playShoot() {
    if (!this.unlocked || !this.ctx || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
    gain.gain.setValueAtTime(this.sfxVolume * 0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playCollision() {
    if (!this.unlocked) return;
    this._playTone(260, 'triangle', 0.045, this.sfxVolume * 0.18);
  }

  playMatch(combo = 1) {
    if (!this.unlocked) return;
    const semitoneShift = Math.min(10, Math.max(0, combo - 1));
    const root = 440 * Math.pow(2, semitoneShift / 12);
    this._playTone(root, 'triangle', 0.12, this.sfxVolume * 0.25, 0);
    this._playTone(root * 1.25, 'triangle', 0.16, this.sfxVolume * 0.25, 0.06);
  }

  playChainReaction(level = 1) {
    if (!this.unlocked) return;
    const base = 587.33 + level * 55;
    this._playTone(base, 'sine', 0.12, this.sfxVolume * 0.26, 0);
    this._playTone(base * 1.25, 'sine', 0.14, this.sfxVolume * 0.26, 0.05);
    this._playTone(base * 1.5, 'sine', 0.18, this.sfxVolume * 0.28, 0.1);
  }

  playBomb() {
    if (!this.unlocked || !this.ctx || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.26);
    gain.gain.setValueAtTime(this.sfxVolume * 0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playIce() {
    if (!this.unlocked) return;
    this._playTone(1046.5, 'sine', 0.15, this.sfxVolume * 0.22, 0);
    this._playTone(1318.5, 'sine', 0.2, this.sfxVolume * 0.22, 0.06);
  }

  playRewind() {
    if (!this.unlocked || !this.ctx || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.3);
    gain.gain.setValueAtTime(this.sfxVolume * 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  playDouble() {
    if (!this.unlocked) return;
    this._playTone(783.99, 'triangle', 0.1, this.sfxVolume * 0.22, 0);
    this._playTone(783.99, 'triangle', 0.1, this.sfxVolume * 0.22, 0.09);
    this._playTone(1174.66, 'sine', 0.18, this.sfxVolume * 0.22, 0.18);
  }

  playGameOver() {
    if (!this.unlocked) return;
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, idx) => {
      this._playTone(n, 'triangle', 0.18, this.sfxVolume * 0.25, idx * 0.12);
    });
  }
}