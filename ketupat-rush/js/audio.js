const MUSIC_URL = new URL('../assets/audio/ketupat-rush-bgm.wav', import.meta.url).href;

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicMuted = false;
    this.sfxMuted = false;
    this.musicVol = 0.45;
    this.sfxVol = 0.7;
    this.started = false;
    this.musicShouldPlay = false;
    this.musicBuffer = null;
    this.musicLoadPromise = null;
    this.musicSource = null;
    this.musicOffset = 0;
    this.musicStartTime = 0;
    this._unlockBound = false;
    this._onGestureHandler = null;
    this._bindUnlock();
  }

  init() {
    if (this.ctx) return Promise.resolve();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return Promise.resolve();
    this.ctx = new AudioCtx();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicMuted ? 0 : this.musicVol;
    this.sfxGain.gain.value = this.sfxMuted ? 0 : this.sfxVol;
    this.musicGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
    this.ctx.onstatechange = () => this._handleContextStateChange();
    this.started = true;
    this._loadMusic();
    return Promise.resolve();
  }

  _bindUnlock() {
    if (this._unlockBound || typeof window === 'undefined') return;
    this._unlockBound = true;
    this._onGestureHandler = () => {
      if (!this.ctx) this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => this._handleContextStateChange()).catch(() => {});
      } else {
        this._handleContextStateChange();
      }
    };
    ['pointerdown', 'touchend', 'keydown', 'click'].forEach(ev =>
      window.addEventListener(ev, this._onGestureHandler, { passive: true, capture: true })
    );
  }

  _unbindUnlock() {
    if (!this._unlockBound || typeof window === 'undefined' || !this._onGestureHandler) return;
    ['pointerdown', 'touchend', 'keydown', 'click'].forEach(ev =>
      window.removeEventListener(ev, this._onGestureHandler, { passive: true, capture: true })
    );
    this._unlockBound = false;
    this._onGestureHandler = null;
  }

  _handleContextStateChange() {
    if (!this.ctx) return;
    if (this.ctx.state === 'running') {
      this._unbindUnlock();
      this._tryStartMusic();
    }
  }

  _loadMusic() {
    if (this.musicBuffer) return Promise.resolve(this.musicBuffer);
    if (this.musicLoadPromise) return this.musicLoadPromise;
    if (!this.ctx || typeof fetch === 'undefined') return Promise.resolve(null);

    this.musicLoadPromise = fetch(MUSIC_URL)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading BGM`);
        return res.arrayBuffer();
      })
      .then(buf => this.ctx.decodeAudioData(buf))
      .then(decoded => {
        this.musicBuffer = decoded;
        this._tryStartMusic();
        return decoded;
      })
      .catch(err => {
        console.warn('[AudioManager] Gagal memuat musik latar:', err);
        this.musicLoadPromise = null;
        return null;
      });
    return this.musicLoadPromise;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => this._handleContextStateChange()).catch(() => {});
    }
  }

  startMusic() {
    this.musicShouldPlay = true;
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => this._handleContextStateChange()).catch(() => {});
    }
    this._loadMusic();
    this._tryStartMusic();
  }

  _tryStartMusic() {
    if (!this.musicShouldPlay || !this.ctx || this.ctx.state !== 'running') return;
    if (!this.musicBuffer || this.musicSource) return;
    this._startBufferLoop();
  }

  _startBufferLoop() {
    if (!this.ctx || !this.musicBuffer || this.musicSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.musicBuffer;
    src.loop = true;
    src.connect(this.musicGain);

    const dur = this.musicBuffer.duration || 0;
    const offset = dur > 0 ? (this.musicOffset % dur) : 0;
    src.start(0, offset);
    this.musicStartTime = this.ctx.currentTime - offset;
    this.musicSource = src;
  }

  _stopMusic({ reset = false } = {}) {
    if (this.musicSource) {
      if (this.ctx && this.musicBuffer && this.musicBuffer.duration > 0) {
        this.musicOffset = reset
          ? 0
          : (this.ctx.currentTime - this.musicStartTime) % this.musicBuffer.duration;
      } else if (reset) {
        this.musicOffset = 0;
      }
      try { this.musicSource.stop(); } catch {}
      try { this.musicSource.disconnect(); } catch {}
      this.musicSource = null;
    } else if (reset) {
      this.musicOffset = 0;
    }
  }

  stopMusic(options) {
    this.musicShouldPlay = false;
    this._stopMusic(options);
  }

  playSfx(type) {
    if (!this.ctx || this.sfxMuted) return;
    const t = this.ctx.currentTime;
    switch (type) {
      case 'place_soft': this._sfxPlace(t, 500, 'sine', 0.15, 0.08); break;
      case 'place_wet': this._sfxPlace(t, 300, 'triangle', 0.2, 0.12); break;
      case 'place_crisp': this._sfxCrisp(t); break;
      case 'correct': this._sfxCorrect(t); break;
      case 'wrong': this._sfxWrong(t); break;
      case 'leave': this._sfxLeave(t); break;
      case 'money': this._sfxMoney(t); break;
      case 'combo': this._sfxCombo(t); break;
      case 'tick': this._sfxTick(t); break;
      case 'button': this._sfxButton(t); break;
      case 'levelup': this._sfxLevelUp(t); break;
      case 'gameover': this._sfxGameOver(t); break;
      case 'impatient': this._sfxImpatient(t); break;
    }
  }

  _sfxPlace(t, freq, type, vol, dur) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  _sfxCrisp(t) {
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.03, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const hpf = this.ctx.createBiquadFilter(); hpf.type = 'highpass'; hpf.frequency.value = 5000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(hpf); hpf.connect(g); g.connect(this.sfxGain);
    src.start(t);
  }

  _sfxCorrect(t) {
    [[523.25, 0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.3]].forEach(([freq, delay]) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.exponentialRampToValueAtTime(0.25, t + delay + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.15);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + delay); osc.stop(t + delay + 0.2);
    });
  }

  _sfxWrong(t) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.3);
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.35);
  }

  _sfxLeave(t) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 0.5);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.55);
  }

  _sfxMoney(t) {
    [[1046.5, 0], [1318.5, 0.08]].forEach(([freq, delay]) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.exponentialRampToValueAtTime(0.2, t + delay + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.1);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + delay); osc.stop(t + delay + 0.15);
    });
  }

  _sfxCombo(t) {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.12);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.15);
    });
  }

  _sfxTick(t) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square'; osc.frequency.value = 1200;
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.04);
  }

  _sfxButton(t) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = 700;
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(g); g.connect(this.sfxGain);
    osc.start(t); osc.stop(t + 0.1);
  }

  _sfxLevelUp(t) {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.3, t + i * 0.1 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + 0.2);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + i * 0.1); osc.stop(t + i * 0.1 + 0.25);
    });
  }

  _sfxGameOver(t) {
    [400, 350, 280, 200].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + i * 0.15);
      g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.15 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.15 + 0.2);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + i * 0.15); osc.stop(t + i * 0.15 + 0.25);
    });
  }

  _sfxImpatient(t) {
    [800, 900].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.1, t + i * 0.12 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.1);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(t + i * 0.12); osc.stop(t + i * 0.12 + 0.12);
    });
  }

  setMusicVol(v) {
    this.musicVol = v;
    if (this.musicGain) this.musicGain.gain.value = this.musicMuted ? 0 : v;
  }
  setSfxVol(v) {
    this.sfxVol = v;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxMuted ? 0 : v;
  }
  toggleMuteMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicGain) this.musicGain.gain.value = this.musicMuted ? 0 : this.musicVol;
    return this.musicMuted;
  }
  toggleMuteSfx() {
    this.sfxMuted = !this.sfxMuted;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxMuted ? 0 : this.sfxVol;
    return this.sfxMuted;
  }

  vibrate(pattern = [30]) {
    if (navigator.vibrate) navigator.vibrate(pattern);
  }
}