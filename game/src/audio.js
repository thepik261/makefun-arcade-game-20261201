// audio.js — every sound is synthesized live with WebAudio. No audio files.
// One job: short bleeps and thuds that answer the player's actions.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.drone = null;
  }

  /** Browsers only allow audio after a user gesture; call from a key/click handler. */
  unlock() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** A single oscillator note with a fast attack and an exponential fade. */
  note(freq, seconds, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const start = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  /** A slide from one pitch to another: the catch "plink" climbs with the combo. */
  slide(fromFreq, toFreq, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const start = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromFreq, start);
    osc.frequency.exponentialRampToValueAtTime(toFreq, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  catchSound(combo) {
    const base = 520 + Math.min(combo, 8) * 55;
    this.slide(base, base * 1.6, 0.16, 'sine', 0.22);
    this.note(base * 2, 0.1, 'triangle', 0.08);
  }

  nearMissSound() {
    this.slide(1800, 700, 0.18, 'sine', 0.12);
  }

  meteorSound() {
    if (!this.ctx || this.muted) return;
    const start = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, start);
    osc.frequency.exponentialRampToValueAtTime(38, start + 0.4);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.3, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + 0.5);
  }

  waveSound() {
    this.note(392, 0.14, 'square', 0.1);
    this.note(523, 0.14, 'square', 0.1, 0.12);
    this.note(659, 0.22, 'square', 0.12, 0.24);
  }

  gameOverSound() {
    this.note(330, 0.25, 'triangle', 0.16);
    this.note(262, 0.25, 'triangle', 0.16, 0.22);
    this.note(196, 0.5, 'triangle', 0.18, 0.44);
  }

  clickSound() {
    this.note(880, 0.06, 'square', 0.08);
  }

  /** A quiet low drone under gameplay; stopped on game over. */
  startDrone() {
    if (!this.ctx || this.drone) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(55, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, this.ctx.currentTime + 1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.drone = { osc, gain };
  }

  stopDrone() {
    if (!this.ctx || !this.drone) return;
    const { osc, gain } = this.drone;
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.4);
    osc.stop(this.ctx.currentTime + 0.45);
    this.drone = null;
  }
}
