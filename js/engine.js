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
      this.challengeIndex = 0;
      this.levelElapsed = 0;
      this.timeLimitSec = 80;
      this.timeRemaining = 80;
      this.score = 0;
      this.bonusPoints = 0;
      this.penaltyPoints = 0;
      this.mistakeCount = 0;
      this.challengeMistakes = 0;
      this.victoryTriggered = false;
      this.timeoutTriggered = false;
      this._transitioningChallenge = false;
      this.pressure = 0; // 0..100 (animated gauge value)
      this.targetPressure = 0;
      this.pressureShake = 0; // decaying shake intensity
      this.pressureFlash = 0; // decaying crimson/gold feedback flash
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
      this._lastScore = -1;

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

    getActiveChallenge() {
      if (!this.currentLevel) return null;
      const list = this.currentLevel.challenges;
      if (Array.isArray(list) && list.length > 0) {
        return list[Math.min(this.challengeIndex, list.length - 1)];
      }
      return {
        id: String(this.currentLevel.id),
        title: this.currentLevel.title,
        instruction: "Match the bearing and calculate the target value.",
        startValue: 0,
        expression: this.currentLevel.expression || String(this.currentLevel.targetAbacus),
        answer: this.currentLevel.targetAbacus,
        targetBearing: this.currentLevel.targetBearing,
        targetCardinal: this.currentLevel.targetCardinal
      };
    }

    loadLevel(level, savedSnapshot) {
      if (!level) return;
      this.currentLevel = level;
      this.victoryTriggered = false;
      this.timeoutTriggered = false;
      this._transitioningChallenge = false;
      this.timeLimitSec = Math.max(60, Math.round((level.parSeconds || 45) * 1.8));

      if (savedSnapshot && typeof savedSnapshot === "object") {
        const maxIdx = Array.isArray(level.challenges) ? Math.max(0, level.challenges.length - 1) : 0;
        this.challengeIndex = Math.max(0, Math.min(maxIdx, Number(savedSnapshot.challengeIndex) || 0));
        this.compass.targetAngle = Number(savedSnapshot.bearing) || 0;
        this.compass.currentAngle = this.compass.targetAngle;
        this.abacus.setValue(savedSnapshot.abacusValue || 0);
        this.levelElapsed = Math.max(0, Number(savedSnapshot.elapsedSec) || 0);
        this.timeRemaining = typeof savedSnapshot.timeRemaining === "number"
          ? Math.max(5, Math.min(this.timeLimitSec, savedSnapshot.timeRemaining))
          : Math.max(5, this.timeLimitSec - this.levelElapsed);
        this.score = Math.max(0, Number(savedSnapshot.score) || 0);
        this.bonusPoints = Math.max(0, Number(savedSnapshot.bonusPoints) || 0);
        this.penaltyPoints = Math.max(0, Number(savedSnapshot.penaltyPoints) || 0);
        this.mistakeCount = Math.max(0, Number(savedSnapshot.mistakeCount) || 0);
        this.challengeMistakes = 0;
      } else {
        this.challengeIndex = 0;
        const ch = this.getActiveChallenge();
        this.compass.reset();
        this.compass.currentAngle = 0;
        this.abacus.reset();
        this.abacus.setValue(ch ? ch.startValue || 0 : 0);
        this.levelElapsed = 0;
        this.timeRemaining = this.timeLimitSec;
        this.score = 0;
        this.bonusPoints = 0;
        this.penaltyPoints = 0;
        this.mistakeCount = 0;
        this.challengeMistakes = 0;
      }

      this.targetPressure = level.usePressureGauge ? 15 : 0;
      this.pressure = this.targetPressure;
      this.pressureShake = 0;
      this.pressureFlash = 0;

      this._syncHud(true);
    }

    registerMistake() {
      const amount = this.currentLevel && this.currentLevel.usePressureGauge ? 22 : 12;
      const penalty = this.currentLevel && this.currentLevel.usePressureGauge ? 50 : 40;
      this.mistakeCount += 1;
      this.challengeMistakes += 1;
      this.penaltyPoints += penalty;
      this.score = Math.max(0, this.score - penalty);

      this.targetPressure = Math.min(100, this.targetPressure + amount);
      this.pressureShake = 1;
      this.pressureFlash = 1;

      const overheated = this.targetPressure >= 100;
      if (overheated) {
        // Vent pressure and reset the active challenge's starting value
        const ch = this.getActiveChallenge();
        if (ch) {
          this.abacus.setValue(ch.startValue || 0);
        }
        this.targetPressure = 25;
      }
      this._syncHud(true);
      this._emitSnapshot();
      return {
        pressure: Math.round(this.targetPressure),
        overheated: overheated,
        penalty: penalty,
        score: this.score
      };
    }

    releasePressure() {
      this.targetPressure = Math.max(0, this.targetPressure - 25);
      this.pressureFlash = 0.35;
    }

    awardChallengeScore() {
      const basePoints = 250;
      const speedBonus = Math.round(Math.max(0, this.timeRemaining) * 2);
      const accuracyBonus = this.challengeMistakes === 0 ? 100 : 0;
      const earnedBonus = speedBonus + accuracyBonus;
      this.bonusPoints += earnedBonus;
      this.score += basePoints + earnedBonus;
      this.challengeMistakes = 0;
      return {
        basePoints: basePoints,
        speedBonus: speedBonus,
        accuracyBonus: accuracyBonus,
        totalEarned: basePoints + earnedBonus
      };
    }

    advanceToNextChallenge() {
      if (!this.currentLevel || !Array.isArray(this.currentLevel.challenges)) return false;
      if (this.challengeIndex + 1 >= this.currentLevel.challenges.length) return false;
      this.challengeIndex += 1;
      this.challengeMistakes = 0;
      this.releasePressure();
      const ch = this.getActiveChallenge();
      this.abacus.setValue(ch ? ch.startValue || 0 : 0);
      this._transitioningChallenge = false;
      this._syncHud(true);
      this._emitSnapshot();
      return true;
    }

    getLevelSnapshot() {
      return {
        levelId: this.currentLevel.id,
        challengeIndex: this.challengeIndex,
        bearing: Math.round(((this.compass.targetAngle % 360) + 360) % 360),
        abacusValue: this.abacus.getValue(),
        elapsedSec: Math.round(this.levelElapsed * 10) / 10,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        score: this.score,
        bonusPoints: this.bonusPoints,
        penaltyPoints: this.penaltyPoints,
        mistakeCount: this.mistakeCount
      };
    }

    checkVictory() {
      if (
        this.state !== STATES.PLAYING ||
        this.victoryTriggered ||
        this.timeoutTriggered ||
        this._transitioningChallenge ||
        !this.currentLevel
      ) {
        return false;
      }

      const bearingMatch = this.isBearingMatched();
      const abacusMatch = this.isAbacusMatched();
      if (!bearingMatch || !abacusMatch) return false;

      const reward = this.awardChallengeScore();
      const list = this.currentLevel.challenges || [];
      if (list.length > 0 && this.challengeIndex + 1 < list.length) {
        // Challenge 1 complete — notify UI and advance smoothly to Challenge 2
        this._transitioningChallenge = true;
        this.audio.playResetChime();
        const completedCh = this.getActiveChallenge();
        this._syncHud(true);
        if (typeof this.ui.onChallengeComplete === "function") {
          this.ui.onChallengeComplete({
            level: this.currentLevel,
            challengeIndex: this.challengeIndex,
            challenge: completedCh,
            totalChallenges: list.length,
            reward: reward,
            score: this.score
          });
        }
        return true;
      }

      // Final challenge of the voyage complete -> Victory!
      this.victoryTriggered = true;
      this.audio.playResetChime();
      const elapsedSec = Math.max(1, Math.round(this.levelElapsed));
      const remainingSec = Math.max(0, Math.round(this.timeRemaining));
      const par = this.currentLevel.parSeconds || 45;
      const stars = elapsedSec <= par && this.mistakeCount === 0
        ? 3
        : elapsedSec <= par * 1.45
          ? 2
          : 1;
      this._syncHud(true);
      if (typeof this.ui.onVictory === "function") {
        this.ui.onVictory({
          level: this.currentLevel,
          elapsedSec: elapsedSec,
          remainingSec: remainingSec,
          score: this.score,
          bonusPoints: this.bonusPoints,
          penaltyPoints: this.penaltyPoints,
          mistakeCount: this.mistakeCount,
          stars: stars,
          bearingText: this.compass.getBearingText(),
          abacusText: this.abacus.getFormattedValue()
        });
      }
      return true;
    }

    isBearingMatched() {
      const ch = this.getActiveChallenge();
      if (!ch || !this.currentLevel) return false;
      const diff = shortestAngleDiff(this.compass.targetAngle, ch.targetBearing);
      return diff <= (this.currentLevel.toleranceDeg || 5);
    }

    isAbacusMatched() {
      if (!this.currentLevel) return false;
      const target = this.getExpectedAnswer();
      return this.abacus.validateAgainst(target).isExactMatch;
    }

    getExpectedAnswer() {
      const ch = this.getActiveChallenge();
      if (ch && ch.expression && CompassAbacus.MathEngine) {
        const evaluated = CompassAbacus.MathEngine.evaluateExpression(ch.expression);
        if (evaluated.valid) return evaluated.value;
      }
      if (ch && typeof ch.answer === "number") return ch.answer;
      return this.currentLevel ? this.currentLevel.targetAbacus : 0;
    }

    getValidationState() {
      return this.abacus.validateAgainst(this.getExpectedAnswer());
    }

    resetInstruments() {
      const ch = this.getActiveChallenge();
      this.compass.reset();
      this.abacus.reset();
      this.abacus.setValue(ch ? ch.startValue || 0 : 0);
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
      } else if (
        this.state === STATES.PLAYING &&
        !this.modalOpen &&
        !this.victoryTriggered &&
        !this.timeoutTriggered &&
        !this._transitioningChallenge
      ) {
        this.levelElapsed += dt;
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        // Low-time urgency gently elevates boiler pressure into warning/danger zones
        if (this.timeRemaining > 0 && this.timeRemaining <= 15 && this.targetPressure < 82) {
          this.targetPressure = Math.min(82, this.targetPressure + dt * 2.5);
        }
        if (this.timeRemaining <= 0) {
          this.timeoutTriggered = true;
          this.targetPressure = 100;
          this.pressureShake = 1;
          this.pressureFlash = 1;
          this.audio.playPressureWarning();
          this._syncHud(true);
          if (typeof this.ui.onTimeout === "function") {
            this.ui.onTimeout({
              level: this.currentLevel,
              challengeIndex: this.challengeIndex,
              totalChallenges: (this.currentLevel.challenges || []).length || 1,
              score: this.score,
              mistakeCount: this.mistakeCount
            });
          }
        }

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

      // Smoothly animate central pressure gauge needle and feedback decay
      const pLerp = 1 - Math.exp(-7 * dt);
      this.pressure += (this.targetPressure - this.pressure) * pLerp;
      this.pressureShake = Math.max(0, this.pressureShake - dt * 2.4);
      this.pressureFlash = Math.max(0, this.pressureFlash - dt * 1.8);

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
      const timerSec = Math.ceil(this.timeRemaining);
      const scoreVal = this.score;

      if (
        force ||
        bearing !== this._lastBearingText ||
        abacusVal !== this._lastAbacusText ||
        bearingMatch !== this._lastBearingMatch ||
        abacusMatch !== this._lastAbacusMatch ||
        timerSec !== this._lastTimerSec ||
        scoreVal !== this._lastScore
      ) {
        const changedInstruments = bearing !== this._lastBearingText || abacusVal !== this._lastAbacusText;
        this._lastBearingText = bearing;
        this._lastAbacusText = abacusVal;
        this._lastBearingMatch = bearingMatch;
        this._lastAbacusMatch = abacusMatch;
        this._lastTimerSec = timerSec;
        this._lastScore = scoreVal;
        if (typeof this.ui.onHudUpdate === "function") {
          this.ui.onHudUpdate({
            bearing: bearing,
            abacusVal: abacusVal,
            bearingMatch: bearingMatch,
            abacusMatch: abacusMatch,
            timerSec: timerSec,
            score: scoreVal,
            bonusPoints: this.bonusPoints,
            penaltyPoints: this.penaltyPoints,
            mistakeCount: this.mistakeCount,
            level: this.currentLevel,
            challenge: this.getActiveChallenge(),
            challengeIndex: this.challengeIndex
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
        currentLevel: this.currentLevel,
        activeChallenge: this.getActiveChallenge(),
        pressure: this.pressure,
        pressureShake: this.pressureShake,
        pressureFlash: this.pressureFlash
      });

      this.rafId = root.requestAnimationFrame(this._loop);
    }
  }

  CompassAbacus.GameEngine = GameEngine;
})(window);
