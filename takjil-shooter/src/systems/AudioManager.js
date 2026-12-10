const STEPS_PER_BAR = 16;
const BAR_COUNT = 8;
const BASE_BPM = 118;
const MAX_BPM_BOOST = 22;
const SCHEDULE_AHEAD = 0.14;
const SCHEDULER_INTERVAL_MS = 25;

const BASS_ROOTS = [38, 38, 39, 38, 43, 43, 45, 38];
const BASS_PATTERN = { 0: 0, 3: 0, 6: 12, 8: 0, 10: 7, 14: 12 };
const DUM_STEPS = new Set([0, 8]);
const TEK_STEPS = new Set([2, 6, 12]);
const GHOST_STEPS = new Set([10, 14]);

const MELODY = [
  [69, 70, 69, 67, 66, 67, 69, 0],
  [70, 69, 67, 66, 63, 0, 62, 0],
  [62, 63, 66, 67, 69, 67, 66, 63],
  [62, 0, 66, 0, 69, 0, 74, 0],
  [74, 72, 70, 69, 70, 69, 67, 66],
  [67, 69, 70, 69, 67, 66, 63, 66],
  [69, 0, 69, 70, 74, 0, 72, 70],
  [69, 67, 66, 63, 62, 0, 0, 0],
];

const SPARKLE_SCALE = [74, 75, 78, 79, 81, 82, 84, 86];

const midiToFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export class AudioManager {
  constructor(storage) {
    this.storage = storage;
    this.musicVolume = storage.getMusicVolume();
    this.sfxVolume = storage.getSfxVolume();
    this.ctx = null;
    this.unlocked = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextStepTime = 0;
    this.isMusicPlaying = false;
    this.intensity = 0.2;
    this.targetIntensity = 0.2;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.musicFilter = null;
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.unlocked) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this._buildGraph();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.isMusicPlaying && !this.musicTimer) {
      this._startMusicLoop();
    }
  }

  _buildGraph() {
    const ctx = this.ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.2;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.9;
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    this.master = compressor;

    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);

    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 18000;
    this.musicFilter.connect(this.master);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.musicVolume * 0.6;
    this.musicBus.connect(this.musicFilter);

    const length = ctx.sampleRate;
    this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }

  setMusicVolume(vol) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.storage.setMusicVolume(this.musicVolume);
    if (this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.musicVolume * 0.6, this.ctx.currentTime, 0.05);
    }
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.storage.setSfxVolume(this.sfxVolume);
  }

  setIntensity(value) {
    this.targetIntensity = Math.max(0, Math.min(1, value));
  }

  setMuffled(muffled) {
    if (!this.musicFilter) return;
    this.musicFilter.frequency.setTargetAtTime(muffled ? 650 : 18000, this.ctx.currentTime, 0.08);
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
    this.nextStepTime = this.ctx.currentTime + 0.08;
    this.musicTimer = setInterval(() => this._scheduler(), SCHEDULER_INTERVAL_MS);
  }

  _scheduler() {
    if (!this.ctx || !this.isMusicPlaying) return;
    const now = this.ctx.currentTime;

    if (document.hidden || this.ctx.state !== 'running' || this.musicVolume <= 0.01) {
      this.nextStepTime = now + 0.05;
      return;
    }

    if (this.nextStepTime < now - 0.2) this.nextStepTime = now + 0.05;

    while (this.nextStepTime < now + SCHEDULE_AHEAD) {
      this.intensity += (this.targetIntensity - this.intensity) * 0.04;
      this._scheduleStep(this.musicStep, this.nextStepTime);
      const bpm = BASE_BPM + this.intensity * MAX_BPM_BOOST;
      this.nextStepTime += 60 / bpm / 4;
      this.musicStep++;
    }
  }

  _scheduleStep(step, time) {
    const bar = Math.floor(step / STEPS_PER_BAR) % BAR_COUNT;
    const s = step % STEPS_PER_BAR;
    const intensity = this.intensity;
    const bpm = BASE_BPM + intensity * MAX_BPM_BOOST;
    const stepDur = 60 / bpm / 4;
    const bus = this.musicBus;
    const root = BASS_ROOTS[bar];

    if (DUM_STEPS.has(s)) {
      this._dum(time, s === 0 ? 0.55 : 0.42, bus);
    } else if (TEK_STEPS.has(s)) {
      this._tek(time, 0.16, bus);
    } else if (GHOST_STEPS.has(s) && intensity > 0.45) {
      this._tek(time, 0.07, bus);
    }

    if (s % 2 === 1) {
      this._hat(time, 0.035 + intensity * 0.05, bus);
    }

    if (BASS_PATTERN[s] !== undefined) {
      this._bass(midiToFreq(root + BASS_PATTERN[s]), time, stepDur * 2.2, 0.3, bus);
    }

    if (s === 0 && bar % 2 === 0) {
      this._pad([root + 12, root + 19, root + 24], time, stepDur * STEPS_PER_BAR * 2, 0.05, bus);
    }

    if (s % 2 === 0) {
      const note = MELODY[bar][s / 2];
      if (note) {
        this._pluck(midiToFreq(note), time, stepDur * 3.2, 0.17, bus);
        if (intensity > 0.7) {
          this._pluck(midiToFreq(note + 12), time, stepDur * 1.6, 0.05, bus);
        }
      }
    }

    if (intensity > 0.5 && s % 4 === 3) {
      const idx = (bar * 3 + (s >> 2)) % SPARKLE_SCALE.length;
      this._pluck(midiToFreq(SPARKLE_SCALE[idx]), time, stepDur * 1.5, 0.045 + intensity * 0.03, bus);
    }
  }

  _noise(time, duration, filterType, frequency, q, volume, bus) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(time, Math.random() * 0.5, duration + 0.02);
  }

  _dum(time, volume, bus) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.13);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.26);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.28);
    this._noise(time, 0.03, 'lowpass', 900, 0.7, volume * 0.25, bus);
  }

  _tek(time, volume, bus) {
    this._noise(time, 0.07, 'highpass', 2600, 0.8, volume, bus);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, time);
    osc.frequency.exponentialRampToValueAtTime(700, time + 0.05);
    gain.gain.setValueAtTime(volume * 0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  _hat(time, volume, bus) {
    this._noise(time, 0.035, 'highpass', 7500, 0.6, volume, bus);
  }

  _bass(freq, time, duration, volume, bus) {
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(time);
    sub.start(time);
    osc.stop(time + duration + 0.02);
    sub.stop(time + duration + 0.02);
  }

  _pluck(freq, time, duration, volume, bus) {
    const saw = this.ctx.createOscillator();
    const tri = this.ctx.createOscillator();
    const triGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    saw.type = 'sawtooth';
    tri.type = 'triangle';
    saw.frequency.setValueAtTime(freq, time);
    tri.frequency.setValueAtTime(freq, time);
    tri.detune.setValueAtTime(7, time);
    triGain.gain.value = 0.7;
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(3400, time);
    filter.frequency.exponentialRampToValueAtTime(800, time + duration);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    saw.connect(filter);
    tri.connect(triGain);
    triGain.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    saw.start(time);
    tri.start(time);
    saw.stop(time + duration + 0.02);
    tri.stop(time + duration + 0.02);
  }

  _pad(midiNotes, time, duration, volume, bus) {
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 1300;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.3);
    gain.gain.setValueAtTime(volume, time + duration - 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    filter.connect(gain);
    gain.connect(bus);
    for (const midi of midiNotes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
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
    gain.connect(this.sfxBus);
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
    gain.connect(this.sfxBus);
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
    gain.connect(this.sfxBus);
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
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  playDouble() {
    if (!this.unlocked) return;
    this._playTone(783.99, 'triangle', 0.1, this.sfxVolume * 0.22, 0);
    this._playTone(783.99, 'triangle', 0.1, this.sfxVolume * 0.22, 0.09);
    this._playTone(1174.66, 'sine', 0.18, this.sfxVolume * 0.22, 0.18);
  }

  playRouteReveal(duration = 2.6) {
    if (!this.unlocked || !this.ctx || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.09, now + duration * 0.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + duration + 0.05);

    const notes = [62, 66, 67, 69, 70, 74, 75, 78, 79, 81];
    const spacing = duration / notes.length;
    notes.forEach((midi, idx) => {
      this._playTone(midiToFreq(midi), 'triangle', 0.22, this.sfxVolume * 0.16, idx * spacing);
    });
  }

  playGo() {
    if (!this.unlocked) return;
    this._playTone(587.33, 'triangle', 0.18, this.sfxVolume * 0.24, 0);
    this._playTone(739.99, 'triangle', 0.18, this.sfxVolume * 0.24, 0.07);
    this._playTone(880, 'triangle', 0.3, this.sfxVolume * 0.26, 0.14);
  }

  playGameOver() {
    if (!this.unlocked) return;
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, idx) => {
      this._playTone(n, 'triangle', 0.18, this.sfxVolume * 0.25, idx * 0.12);
    });
  }
}