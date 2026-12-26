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
      this.lastTickTime = 0;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch (_err) {
        this.ctx = null;
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playBeadClick(isHeaven) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isHeaven ? 520 : 380, now);
      osc.frequency.exponentialRampToValueAtTime(isHeaven ? 240 : 170, now + 0.045);

      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    playCompassTick() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastTickTime < 0.06) return;
      this.lastTickTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);

      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    playResetChime() {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const start = now + idx * 0.045;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.06, start);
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
