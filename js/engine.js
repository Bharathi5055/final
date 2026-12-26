/**
 * Compass Abacus — Core Game Loop, State Machine & Input Handling
 */
(function (root) {
  "use strict";

  const CompassAbacus = (root.CompassAbacus = root.CompassAbacus || {});
  const { STATES, LEVELS, MAX_DELTA_SECONDS, COMPASS } = CompassAbacus.Config;

  function shortestAngleDiff(a, b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }

  class GameEngine {
    constructor(canvas, audio, uiCallbacks) {
      this.canvas = canvas;
      this.audio = audio;
      this.ui = uiCallbacks || {};

      this.renderer = new CompassAbacus.Renderer(canvas);
      this.compass = new CompassAbacus.CompassEntity();
      this.abacus = new CompassAbacus.AbacusEntity();

      this.state = STATES.MENU;
      this.modalOpen = false;
      this.currentLevel = LEVELS[0];
      this.levelElapsed = 0;
      this.victoryTriggered = false;
      this.settings = {
        compassSpeedMultiplier: 1,
        showChartGrid: true,
        showHints: true
      };
      this.elapsed = 0;
      this.lastTimestamp = 0;
      this.rafId = null;
      this.keys = new Set();

      this._lastBearingText = "";
      this._lastAbacusText = "";
      this._lastBearingMatch = false;
      this._lastAbacusMatch = false;
      this._lastTimerSec = -1;

      this._onResize = this._handleResize.bind(this);
      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);
      this._onPointerCancel = this._handlePointerCancel.bind(this);
      this._loop = this._tick.bind(this);
    }

    start() {
      this._bindEvents();
      this._syncHud(true);
      this.lastTimestamp = performance.now();
      this.rafId = root.requestAnimationFrame(this._loop);
    }

    destroy() {
      if (this.rafId !== null) {
        root.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this._unbindEvents();
    }

    setState(nextState) {
      this.state = nextState;
      this.keys.clear();
      this.compass.isDragging = false;
      this.abacus.cancelBeadDrag();
      if (typeof this.ui.onStateChange === "function") {
        this.ui.onStateChange(nextState);
      }
    }

    setModalOpen(isOpen) {
      this.modalOpen = Boolean(isOpen);
      if (this.modalOpen) {
        this.keys.clear();
        this.compass.isDragging = false;
        this.abacus.cancelBeadDrag();
      }
    }

    updateSettings(partial) {
      if (!partial) return;
      Object.assign(this.settings, partial);
    }

    loadLevel(level, savedSnapshot) {
      if (!level) return;
      this.currentLevel = level;
      this.victoryTriggered = false;

      if (savedSnapshot && typeof savedSnapshot === "object") {
        this.compass.targetAngle = Number(savedSnapshot.bearing) || 0;
        this.compass.currentAngle = this.compass.targetAngle;
        this.abacus.setValue(savedSnapshot.abacusValue || 0);
        this.levelElapsed = Math.max(0, Number(savedSnapshot.elapsedSec) || 0);
      } else {
        this.compass.reset();
        this.compass.currentAngle = 0;
        this.abacus.reset();
        this.levelElapsed = 0;
      }

      this._syncHud(true);
    }

    getLevelSnapshot() {
      return {
        levelId: this.currentLevel.id,
        bearing: Math.round(((this.compass.targetAngle % 360) + 360) % 360),
        abacusValue: this.abacus.getValue(),
        elapsedSec: Math.round(this.levelElapsed * 10) / 10
      };
    }

    checkVictory() {
      if (this.state !== STATES.PLAYING || this.victoryTriggered || !this.currentLevel) return false;
      const bearingMatch = this.isBearingMatched();
      const abacusMatch = this.isAbacusMatched();
      if (bearingMatch && abacusMatch) {
        this.victoryTriggered = true;
        this.audio.playResetChime();
        const elapsedSec = Math.max(1, Math.round(this.levelElapsed));
        const par = this.currentLevel.parSeconds || 45;
        const stars = elapsedSec <= par ? 3 : elapsedSec <= par * 1.6 ? 2 : 1;
        if (typeof this.ui.onVictory === "function") {
          this.ui.onVictory({
            level: this.currentLevel,
            elapsedSec: elapsedSec,
            stars: stars,
            bearingText: this.compass.getBearingText(),
            abacusText: this.abacus.getFormattedValue()
          });
        }
        return true;
      }
      return false;
    }

    isBearingMatched() {
      if (!this.currentLevel) return false;
      const diff = shortestAngleDiff(this.compass.targetAngle, this.currentLevel.targetBearing);
      return diff <= (this.currentLevel.toleranceDeg || 5);
    }

    isAbacusMatched() {
      if (!this.currentLevel) return false;
      const target = this.getExpectedAnswer();
      return this.abacus.validateAgainst(target).isExactMatch;
    }

    getExpectedAnswer() {
      if (!this.currentLevel) return 0;
      if (this.currentLevel.expression && CompassAbacus.MathEngine) {
        const evaluated = CompassAbacus.MathEngine.evaluateExpression(this.currentLevel.expression);
        if (evaluated.valid) return evaluated.value;
      }
      return this.currentLevel.targetAbacus;
    }

    getValidationState() {
      return this.abacus.validateAgainst(this.getExpectedAnswer());
    }

    resetInstruments() {
      this.compass.reset();
      this.abacus.reset();
      this.audio.playResetChime();
      this._syncHud(true);
      this._emitSnapshot();
    }

    _bindEvents() {
      root.addEventListener("resize", this._onResize);
      root.addEventListener("keydown", this._onKeyDown);
      root.addEventListener("keyup", this._onKeyUp);
      this.canvas.addEventListener("pointerdown", this._onPointerDown);
      root.addEventListener("pointermove", this._onPointerMove);
      root.addEventListener("pointerup", this._onPointerUp);
      root.addEventListener("pointercancel", this._onPointerCancel);
    }

    _unbindEvents() {
      root.removeEventListener("resize", this._onResize);
      root.removeEventListener("keydown", this._onKeyDown);
      root.removeEventListener("keyup", this._onKeyUp);
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      root.removeEventListener("pointermove", this._onPointerMove);
      root.removeEventListener("pointerup", this._onPointerUp);
      root.removeEventListener("pointercancel", this._onPointerCancel);
    }

    _handleResize() {
      this.renderer.resize();
    }

    _handleKeyDown(e) {
      this.audio.unlock();
      const key = e.key.toLowerCase();

      if (key === "m") {
        if (typeof this.ui.onToggleMute === "function") this.ui.onToggleMute();
        return;
      }
      if (key === "f") {
        if (typeof this.ui.onToggleFullscreen === "function") this.ui.onToggleFullscreen();
        return;
      }
      if (key === "escape" || key === "p") {
        if (key === "escape" && (this.modalOpen || this.state === STATES.INSTRUCTIONS || this.state === STATES.LEVEL_SELECT)) {
          if (typeof this.ui.onCloseModal === "function") this.ui.onCloseModal();
          return;
        }
        if (this.modalOpen) return;
        if (this.state === STATES.PLAYING) {
          this.setState(STATES.PAUSED);
        } else if (this.state === STATES.PAUSED) {
          this.setState(STATES.PLAYING);
        }
        return;
      }

      if (this.state !== STATES.PLAYING || this.modalOpen) return;

      if (key === "r") {
        this.resetInstruments();
        return;
      }

      // Number keys 1-5 increment the corresponding abacus rod
      if (key >= "1" && key <= "5" && !e.repeat) {
        const rodIdx = parseInt(key, 10) - 1;
        const isHeaven = this.abacus.incrementRod(rodIdx);
        this.audio.playBeadClick(isHeaven);
        this._syncHud(true);
        return;
      }

      if (key === "arrowleft" || key === "arrowright" || key === "a" || key === "d") {
        e.preventDefault();
        this.keys.add(key);
      }
    }

    _handleKeyUp(e) {
      this.keys.delete(e.key.toLowerCase());
    }

    _handlePointerDown(e) {
      if (this.state !== STATES.PLAYING || this.modalOpen) return;
      this.audio.unlock();

      const pt = this.renderer.clientToStage(e.clientX, e.clientY);

      const beadHit = this.abacus.hitTestBead(pt.x, pt.y);
      if (beadHit) {
        this.abacus.startBeadDrag(beadHit, pt.y, e.pointerId);
        this.abacus.hoverBead = beadHit;
        this.canvas.style.cursor = "grabbing";
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch (_err) {
          // Safe fallback on browsers without pointer capture
        }
        return;
      }

      const stepHit = this.abacus.hitTestStepButton(pt.x, pt.y);
      if (stepHit) {
        const isHeaven = this.abacus.stepRod(stepHit.rodIndex, stepHit.delta);
        this.audio.playBeadClick(isHeaven);
        this._syncHud(true);
        return;
      }

      if (this.compass.hitTest(pt.x, pt.y)) {
        this.compass.isDragging = true;
        this.compass.dragOffsetDeg = this.compass.pointerAngleDeg(pt.x, pt.y) - this.compass.targetAngle;
        this.canvas.style.cursor = "grabbing";
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch (_err) {}
      }
    }

    _handlePointerMove(e) {
      const pt = this.renderer.clientToStage(e.clientX, e.clientY);

      if (this.state !== STATES.PLAYING || this.modalOpen) {
        this.compass.isHovered = false;
        this.abacus.hoverBead = null;
        this.abacus.hoverStep = null;
        this.canvas.style.cursor = "default";
        return;
      }

      // Active bead dragging along the rod (mouse & touch)
      if (this.abacus.dragState && this.abacus.dragState.pointerId === e.pointerId) {
        const res = this.abacus.updateBeadDrag(pt.y);
        if (res.changed) {
          this.audio.playBeadClick(res.isHeaven);
          this._syncHud(true);
        }
        return;
      }

      if (this.compass.isDragging) {
        this.compass.targetAngle = this.compass.pointerAngleDeg(pt.x, pt.y) - this.compass.dragOffsetDeg;
        this._syncHud(false);
        return;
      }

      const beadHit = this.abacus.hitTestBead(pt.x, pt.y);
      const stepHit = !beadHit ? this.abacus.hitTestStepButton(pt.x, pt.y) : null;
      this.abacus.hoverBead = beadHit;
      this.abacus.hoverStep = stepHit;
      this.compass.isHovered = !beadHit && !stepHit && this.compass.hitTest(pt.x, pt.y);

      if (beadHit) {
        this.canvas.style.cursor = "grab";
      } else if (stepHit) {
        this.canvas.style.cursor = "pointer";
      } else if (this.compass.isHovered) {
        this.canvas.style.cursor = "grab";
      } else {
        this.canvas.style.cursor = "default";
      }
    }

    _handlePointerUp(e) {
      if (this.abacus.dragState && (!e || this.abacus.dragState.pointerId === e.pointerId)) {
        const res = this.abacus.endBeadDrag();
        if (res.changed) {
          this.audio.playBeadClick(res.isHeaven);
          this._syncHud(true);
        }
        this.canvas.style.cursor = this.abacus.hoverBead ? "grab" : "default";
        try {
          if (e) this.canvas.releasePointerCapture(e.pointerId);
        } catch (_err) {}
        return;
      }

      if (this.compass.isDragging) {
        this.compass.isDragging = false;
        this.canvas.style.cursor = this.compass.isHovered ? "grab" : "default";
        try {
          if (e) this.canvas.releasePointerCapture(e.pointerId);
        } catch (_err) {}
      }
    }

    _handlePointerCancel(e) {
      if (this.abacus.dragState && (!e || this.abacus.dragState.pointerId === e.pointerId)) {
        this.abacus.cancelBeadDrag();
      }
      this.compass.isDragging = false;
      this.canvas.style.cursor = "default";
    }

    _update(dt) {
      this.elapsed += dt;

      if (this.state === STATES.MENU || this.state === STATES.INSTRUCTIONS || this.state === STATES.LEVEL_SELECT) {
        // Gentle idle drift on non-gameplay screens
        this.compass.rotateBy(dt * 8);
      } else if (this.state === STATES.PLAYING && !this.modalOpen) {
        this.levelElapsed += dt;
        let dir = 0;
        if (this.keys.has("arrowleft") || this.keys.has("a")) dir -= 1;
        if (this.keys.has("arrowright") || this.keys.has("d")) dir += 1;
        if (dir !== 0) {
          const speed = COMPASS.KEY_ROTATE_SPEED_DEG * (this.settings.compassSpeedMultiplier || 1);
          this.compass.rotateBy(dir * speed * dt);
        }
      }

      this.compass.update(dt, () => {
        if (this.state === STATES.PLAYING && !this.modalOpen) {
          this.audio.playCompassTick();
        }
      });
      this.abacus.update(dt);

      if (this.state === STATES.PLAYING) {
        this._syncHud(false);
        this.checkVictory();
      }
    }

    _emitSnapshot() {
      if (typeof this.ui.onProgressSnapshot === "function" && this.currentLevel && !this.victoryTriggered) {
        this.ui.onProgressSnapshot(this.getLevelSnapshot());
      }
    }

    _syncHud(force) {
      const bearing = this.compass.getBearingText();
      const abacusVal = this.abacus.getFormattedValue();
      const bearingMatch = this.isBearingMatched();
      const abacusMatch = this.isAbacusMatched();
      const timerSec = Math.floor(this.levelElapsed);

      if (
        force ||
        bearing !== this._lastBearingText ||
        abacusVal !== this._lastAbacusText ||
        bearingMatch !== this._lastBearingMatch ||
        abacusMatch !== this._lastAbacusMatch ||
        timerSec !== this._lastTimerSec
      ) {
        const changedInstruments = bearing !== this._lastBearingText || abacusVal !== this._lastAbacusText;
        this._lastBearingText = bearing;
        this._lastAbacusText = abacusVal;
        this._lastBearingMatch = bearingMatch;
        this._lastAbacusMatch = abacusMatch;
        this._lastTimerSec = timerSec;
        if (typeof this.ui.onHudUpdate === "function") {
          this.ui.onHudUpdate({
            bearing: bearing,
            abacusVal: abacusVal,
            bearingMatch: bearingMatch,
            abacusMatch: abacusMatch,
            timerSec: timerSec,
            level: this.currentLevel
          });
        }
        if (changedInstruments && this.state === STATES.PLAYING) {
          this._emitSnapshot();
        }
      }
    }

    _tick(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), MAX_DELTA_SECONDS);

      this._update(dt);
      this.renderer.render({
        elapsed: this.elapsed,
        compass: this.compass,
        abacus: this.abacus,
        state: this.state,
        settings: this.settings,
        currentLevel: this.currentLevel
      });

      this.rafId = root.requestAnimationFrame(this._loop);
    }
  }

  CompassAbacus.GameEngine = GameEngine;
})(window);
