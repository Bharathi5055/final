/**
 * Compass Abacus — Lightweight Procedural Web Audio Manager
 * Fails gracefully if audio is unavailable or blocked.
 */
(function (root) {
  "use strict";

  const CompassAbacus = (root.CompassAbacus = root.CompassAbacus || {});

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.75;
      this.lastTickTime = 0;
      this.ambienceGain = null;
      this.ambienceSource = null;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(function () {});
        }
        this._ensureAmbience();
        this._syncAmbienceGain();
        return;
      }
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this._ensureAmbience();
        this._syncAmbienceGain();
      } catch (_err) {
        this.ctx = null;
      }
    }

    _ensureAmbience() {
      if (!this.ctx || this.ambienceSource) return;
      try {
        // Generate soft brown/pink-style ocean wave noise buffer (3 seconds looping)
        const sampleRate = this.ctx.sampleRate;
        const length = sampleRate * 3;
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.025 * white) / 1.025;
          lastOut = data[i];
          data[i] *= 2.8;
        }

        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 340;

        // Gentle rolling wave modulation (LFO)
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.type = "sine";
        lfo.frequency.value = 0.14;
        lfoGain.gain.value = 135;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        const gain = this.ctx.createGain();
        gain.gain.value = 0;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        source.start();

        this.ambienceSource = source;
        this.ambienceGain = gain;
      } catch (_err) {
        // Ignore if ambience synthesis fails
      }
    }

    _syncAmbienceGain() {
      if (!this.ctx || !this.ambienceGain) return;
      const target = this.muted ? 0 : 0.08 * this.volume;
      try {
        this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
      } catch (_err) {
        this.ambienceGain.gain.value = target;
      }
    }

    setVolume(value) {
      const clamped = Math.max(0, Math.min(1, Number(value)));
      this.volume = Number.isFinite(clamped) ? clamped : 0.75;
      this._syncAmbienceGain();
      return this.volume;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this._syncAmbienceGain();
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      this._syncAmbienceGain();
      return this.muted;
    }

    playUiClick() {
      if (this.muted || !this.ctx || this.volume <= 0) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.03);
      gain.gain.setValueAtTime(0.05 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    }

    playVictoryFanfare() {
      if (this.muted || !this.ctx || this.volume <= 0) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = now + idx * 0.085;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.095 * this.volume, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.44);
      });
    }

    playBeadClick(isHeaven) {
      if (this.muted || !this.ctx || this.volume <= 0) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isHeaven ? 520 : 380, now);
      osc.frequency.exponentialRampToValueAtTime(isHeaven ? 240 : 170, now + 0.045);

      gain.gain.setValueAtTime(0.14 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    playCompassTick() {
      if (this.muted || !this.ctx || this.volume <= 0) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTickTime < 0.06) return;
      this.lastTickTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);

      gain.gain.setValueAtTime(0.048 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    playPressureWarning() {
      if (this.muted || !this.ctx || this.volume <= 0) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(125, now + 0.22);

      gain.gain.setValueAtTime(0.09 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playResetChime() {
      if (this.muted || !this.ctx || this.volume <= 0) return;
      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = now + idx * 0.045;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.08 * this.volume, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.25);
      });
    }
  }

  CompassAbacus.AudioManager = AudioManager;
})(window);
