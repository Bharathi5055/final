/**
 * Compass Abacus — Application Bootstrap & Navigation Controller
 * Manages smooth transitions between Home, Instructions, Level Selection,
 * Gameplay, Pause, Victory, and Settings while preserving all game progress.
 */
(function (root) {
  "use strict";

  const CompassAbacus = root.CompassAbacus;
  const { STATES, LEVELS } = CompassAbacus.Config;
  const SETTINGS_KEY = "compass_abacus_settings_v1";
  const PROGRESS_KEY = "compass_abacus_progress_v1";

  function byId(id) {
    return document.getElementById(id);
  }

  function safeReadJson(key) {
    try {
      const raw = root.localStorage ? root.localStorage.getItem(key) : null;
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function safeWriteJson(key, value) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (_err) {
      // Safe no-op when storage is unavailable
    }
  }

  function formatTime(totalSeconds) {
    const sec = Math.max(0, Math.floor(totalSeconds || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function formatBearing(deg, cardinal) {
    return `${String(deg).padStart(3, "0")}° ${cardinal}`;
  }

  function formatAbacus(num) {
    return String(num).padStart(5, "0");
  }

  function createDefaultProgress() {
    return {
      unlockedLevel: 1,
      completedLevels: {},
      lastLevelId: 1,
      inProgress: {}
    };
  }

  function init() {
    const canvas = byId("game-canvas");
    const hud = byId("hud");
    const hudFooter = byId("hud-footer");
    const chipBearing = byId("chip-bearing");
    const chipAbacus = byId("chip-abacus");
    const hudBearing = byId("hud-bearing");
    const hudAbacus = byId("hud-abacus");
    const hudScore = byId("hud-score");
    const hudLevelName = byId("hud-level-name");
    const hudProgress = byId("hud-progress");
    const hudInstruction = byId("hud-instruction");
    const hudTimer = byId("hud-timer");
    const objTargetBearing = byId("obj-target-bearing");
    const objTargetAbacus = byId("obj-target-abacus");
    const objLiveFeedback = byId("obj-live-feedback");
    const btnCheckAnswer = byId("btn-check-answer");
    const challengeToast = byId("challenge-toast");
    let toastTimer = null;

    // Screen overlays
    const screens = {
      [STATES.MENU]: byId("screen-menu"),
      [STATES.LEVEL_SELECT]: byId("screen-levels"),
      [STATES.INSTRUCTIONS]: byId("screen-how"),
      [STATES.PAUSED]: byId("screen-pause"),
      [STATES.VICTORY]: byId("screen-victory"),
      [STATES.TIMEOUT]: byId("screen-timeout")
    };
    const screenSettings = byId("screen-settings");

    // Home screen controls
    const btnPlay = byId("btn-play");
    const btnLevels = byId("btn-levels");
    const btnHow = byId("btn-how");
    const btnSettings = byId("btn-settings");
    const btnMenuSettingsTop = byId("btn-menu-settings-top");
    const btnMenuSound = byId("btn-menu-sound");
    const menuSoundIcon = byId("menu-sound-icon");
    const menuSoundLabel = byId("menu-sound-label");
    const homeProgressBadge = byId("home-progress-badge");

    // Level Select controls
    const levelsGrid = byId("levels-grid");
    const levelsProgressSummary = byId("levels-progress-summary");
    const levelsStarsSummary = byId("levels-stars-summary");
    const levelsProgressFill = byId("levels-progress-fill");
    const btnLevelsBack = byId("btn-levels-back");
    const btnLevelsHome = byId("btn-levels-home");

    // Instructions controls
    const btnHowBack = byId("btn-how-back");
    const btnHowHome = byId("btn-how-home");
    const btnHowClose = byId("btn-how-close");
    const btnHowPlay = byId("btn-how-play");

    // Pause controls
    const pauseLevelInfo = byId("pause-level-info");
    const btnResume = byId("btn-resume");
    const btnPauseRestart = byId("btn-pause-restart");
    const btnPauseLevels = byId("btn-pause-levels");
    const btnPauseHow = byId("btn-pause-how");
    const btnPauseSettings = byId("btn-pause-settings");
    const btnMainMenu = byId("btn-main-menu");

    // Victory controls
    const victoryLevelName = byId("victory-level-name");
    const victoryStars = byId("victory-stars");
    const victoryScore = byId("victory-score");
    const victoryBonus = byId("victory-bonus");
    const victoryPenalty = byId("victory-penalty");
    const victoryTime = byId("victory-time");
    const btnVictoryNext = byId("btn-victory-next");
    const btnVictoryReplay = byId("btn-victory-replay");
    const btnVictoryLevels = byId("btn-victory-levels");
    const btnVictoryHome = byId("btn-victory-home");

    // Timeout controls
    const timeoutLevelInfo = byId("timeout-level-info");
    const timeoutScore = byId("timeout-score");
    const timeoutProgress = byId("timeout-progress");
    const timeoutMistakes = byId("timeout-mistakes");
    const btnTimeoutRetry = byId("btn-timeout-retry");
    const btnTimeoutLevels = byId("btn-timeout-levels");
    const btnTimeoutHome = byId("btn-timeout-home");

    // HUD buttons
    const btnHudBack = byId("btn-hud-back");
    const btnHudHome = byId("btn-hud-home");
    const btnPause = byId("btn-pause");
    const btnReset = byId("btn-reset");
    const btnMute = byId("btn-mute");
    const muteIcon = byId("mute-icon");
    const btnHudSettings = byId("btn-hud-settings");
    const btnFullscreen = byId("btn-fullscreen");

    // Settings controls
    const btnSettingsBack = byId("btn-settings-back");
    const btnSettingsHome = byId("btn-settings-home");
    const btnSettingsClose = byId("btn-settings-close");
    const settingSoundToggle = byId("setting-sound-toggle");
    const settingVolume = byId("setting-volume");
    const settingVolumeValue = byId("setting-volume-value");
    const settingGridToggle = byId("setting-grid-toggle");
    const settingHintsToggle = byId("setting-hints-toggle");
    const btnResetProgress = byId("btn-reset-progress");
    const speedButtons = Array.prototype.slice.call(document.querySelectorAll(".seg-btn[data-speed]"));

    const audio = new CompassAbacus.AudioManager();

    const defaultSettings = {
      muted: false,
      volume: 75,
      compassSpeedMultiplier: 1,
      showChartGrid: true,
      showHints: true
    };
    const userSettings = Object.assign({}, defaultSettings, safeReadJson(SETTINGS_KEY) || {});
    audio.setMuted(userSettings.muted);
    audio.setVolume(userSettings.volume / 100);

    let progress = Object.assign(createDefaultProgress(), safeReadJson(PROGRESS_KEY) || {});
    if (!progress.completedLevels) progress.completedLevels = {};
    if (!progress.inProgress) progress.inProgress = {};

    // Navigation history stack (stores screen state names)
    let navHistory = [];
    let settingsOpen = false;
    let settingsReturnState = STATES.MENU;
    let lastCompletedLevelId = 1;
    let resetConfirmTimer = null;

    function getLevelById(id) {
      return LEVELS.find(function (l) {
        return l.id === id;
      }) || LEVELS[0];
    }

    function saveProgress() {
      safeWriteJson(PROGRESS_KEY, progress);
    }

    function captureCurrentLevelProgress() {
      if (!engine || !engine.currentLevel) return;
      if (engine.state === STATES.PLAYING || engine.state === STATES.PAUSED) {
        if (!engine.victoryTriggered && !engine.timeoutTriggered) {
          const snap = engine.getLevelSnapshot();
          progress.inProgress[snap.levelId] = {
            challengeIndex: snap.challengeIndex,
            bearing: snap.bearing,
            abacusValue: snap.abacusValue,
            elapsedSec: snap.elapsedSec,
            timeRemaining: snap.timeRemaining,
            score: snap.score,
            bonusPoints: snap.bonusPoints,
            penaltyPoints: snap.penaltyPoints,
            mistakeCount: snap.mistakeCount
          };
          progress.lastLevelId = snap.levelId;
          saveProgress();
        }
      }
    }

    function getCompletedCount() {
      return Object.keys(progress.completedLevels).filter(function (k) {
        return progress.completedLevels[k] && progress.completedLevels[k].completed;
      }).length;
    }

    function getTotalStars() {
      return Object.keys(progress.completedLevels).reduce(function (sum, key) {
        const rec = progress.completedLevels[key];
        return sum + (rec && rec.stars ? rec.stars : 0);
      }, 0);
    }

    function updateProgressBadges() {
      const done = getCompletedCount();
      const total = LEVELS.length;
      const earnedStars = getTotalStars();
      const maxStars = total * 3;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;

      homeProgressBadge.textContent = `${done} / ${total} Voyages Completed · ${earnedStars} / ${maxStars} ★`;
      levelsProgressSummary.textContent = `${done} / ${total} Complete`;
      levelsStarsSummary.textContent = `${earnedStars} / ${maxStars} ★`;
      levelsProgressFill.style.width = `${pct}%`;
    }

    function difficultyClass(diff) {
      const key = String(diff || "easy").toLowerCase();
      if (key === "master") return "diff-master";
      if (key === "hard") return "diff-hard";
      if (key === "medium") return "diff-medium";
      return "diff-easy";
    }

    function renderLevelsGrid() {
      levelsGrid.innerHTML = "";
      updateProgressBadges();

      LEVELS.forEach(function (level) {
        const unlocked = level.id <= (progress.unlockedLevel || 1);
        const record = progress.completedLevels[level.id];
        const saved = progress.inProgress[level.id];
        const starsCount = record ? record.stars || 0 : 0;
        const diff = level.difficulty || "Easy";

        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        card.setAttribute("role", "listitem");
        card.setAttribute(
          "aria-label",
          unlocked
            ? `Voyage ${level.id}: ${level.title}, ${diff}, ${starsCount} of 3 stars`
            : `Voyage ${level.id}: ${level.title}, locked. Complete Voyage ${level.id - 1} to unlock.`
        );

        if (!unlocked) {
          card.classList.add("locked");
          card.disabled = true;
        } else if (record && record.completed) {
          card.classList.add("completed");
        }

        const starsHtml = unlocked
          ? `<span class="level-stars" aria-hidden="true">${"★".repeat(starsCount)}${"☆".repeat(3 - starsCount)}</span>`
          : `<span class="level-lock-icon" aria-hidden="true">🔒</span><span class="level-stars level-stars-muted" aria-hidden="true">☆☆☆</span>`;

        let statusText = `Unlock after V${level.id - 1}`;
        if (record && record.completed) {
          statusText = `Completed · Best ${formatTime(record.bestTimeSec)}`;
        } else if (saved) {
          const chNum = (saved.challengeIndex || 0) + 1;
          statusText = `Resume Ch.${chNum}/2 · ${formatTime(saved.elapsedSec)}`;
        } else if (unlocked) {
          statusText = "2 Challenges · Ready";
        }

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">Voyage ${level.id}</span>
            <span class="level-diff ${difficultyClass(diff)}">${diff}</span>
          </div>
          <h3 class="level-title">${level.title}</h3>
          <div class="level-sub">${level.subtitle}</div>
          <div class="level-stars-row">${starsHtml}</div>
          <div class="level-targets">
            <span class="level-chip">${formatBearing(level.targetBearing, level.targetCardinal)}</span>
            <span class="level-chip">${formatAbacus(level.targetAbacus)}</span>
          </div>
          <div class="level-status">${statusText}</div>
        `;

        if (unlocked) {
          card.addEventListener("click", function () {
            audio.unlock();
            audio.playBeadClick(true);
            startLevel(level.id, true);
          });
        }

        levelsGrid.appendChild(card);
      });
    }

    function setScreenVisible(el, visible) {
      if (!el) return;
      el.classList.toggle("screen-active", Boolean(visible));
    }

    function syncHintsVisibility() {
      const show = engine.state === STATES.PLAYING && !settingsOpen && userSettings.showHints;
      hudFooter.classList.toggle("hud-hidden", !show);
    }

    function applyScreenState(nextState) {
      Object.keys(screens).forEach(function (stateKey) {
        setScreenVisible(screens[stateKey], stateKey === nextState);
      });
      setScreenVisible(screenSettings, settingsOpen);

      const showHud = nextState === STATES.PLAYING || nextState === STATES.PAUSED;
      hud.classList.toggle("hud-hidden", !showHud);
      syncHintsVisibility();
    }

    function navigateTo(nextState, options) {
      const opts = options || {};
      const prevState = engine.state;

      if (prevState === STATES.PLAYING && nextState !== STATES.PLAYING) {
        captureCurrentLevelProgress();
      }

      if (opts.clearHistory) {
        navHistory = [];
      } else if (!opts.skipHistory && prevState !== nextState) {
        navHistory.push(prevState);
      }

      settingsOpen = false;
      engine.setModalOpen(false);

      if (nextState === STATES.LEVEL_SELECT) {
        renderLevelsGrid();
      } else if (nextState === STATES.MENU) {
        updateProgressBadges();
      } else if (nextState === STATES.PAUSED && engine.currentLevel) {
        pauseLevelInfo.textContent = `Voyage ${engine.currentLevel.id}: ${engine.currentLevel.title} — progress saved (${formatTime(engine.levelElapsed)}).`;
      }

      engine.setState(nextState);
      applyScreenState(nextState);
    }

    function navigateBack() {
      if (settingsOpen) {
        closeSettings();
        return;
      }

      if (engine.state === STATES.PLAYING) {
        navigateTo(STATES.LEVEL_SELECT, { skipHistory: true });
        return;
      }

      const prev = navHistory.pop();
      if (prev) {
        if (prev === STATES.LEVEL_SELECT) renderLevelsGrid();
        navigateTo(prev, { skipHistory: true });
      } else {
        navigateTo(STATES.MENU, { clearHistory: true });
      }
    }

    function navigateHome() {
      captureCurrentLevelProgress();
      settingsOpen = false;
      engine.setModalOpen(false);
      updateProgressBadges();
      navigateTo(STATES.MENU, { clearHistory: true });
    }

    function syncObjectiveBanner(level, ch, chIdx, bearingMatch, abacusMatch) {
      if (!level || !ch) return;
      const totalCh = Array.isArray(level.challenges) ? level.challenges.length : 1;
      hudLevelName.textContent = `Level ${level.id}: ${level.title}`;
      hudInstruction.textContent = ch.instruction || "";
      objTargetBearing.textContent = `Course: ${formatBearing(ch.targetBearing, ch.targetCardinal)}${bearingMatch ? " ✓" : ""}`;
      objTargetAbacus.textContent = abacusMatch
        ? `${ch.expression} = ${ch.answer} ✓`
        : `Solve: ${ch.expression}`;

      if (hudProgress) {
        let dotsHtml = "";
        for (let i = 0; i < totalCh; i++) {
          const cls = i < chIdx ? "ch-dot done" : i === chIdx ? "ch-dot active" : "ch-dot";
          dotsHtml += `<span class="${cls}"></span>`;
        }
        hudProgress.innerHTML = `${dotsHtml}<span id="hud-progress-text">${chIdx + 1}/${totalCh}</span>`;
      }

      if (objLiveFeedback) {
        const val = engine.getValidationState();
        objLiveFeedback.textContent = val.isExactMatch ? "✓ Exact Match!" : val.hint;
        objLiveFeedback.classList.toggle("correct", Boolean(val.isExactMatch));
      }
    }

    function showChallengeToast(text) {
      if (toastTimer) clearTimeout(toastTimer);
      challengeToast.textContent = text;
      challengeToast.classList.remove("hidden");
      toastTimer = setTimeout(function () {
        challengeToast.classList.add("hidden");
        toastTimer = null;
      }, 1500);
    }

    function startLevel(levelId, resumeSaved) {
      const level = getLevelById(levelId);
      progress.lastLevelId = level.id;
      saveProgress();

      const snapshot = resumeSaved ? progress.inProgress[level.id] || null : null;
      if (!resumeSaved) {
        delete progress.inProgress[level.id];
        saveProgress();
      }

      engine.loadLevel(level, snapshot);
      syncObjectiveBanner(level, engine.getActiveChallenge(), engine.challengeIndex, false, false);

      navHistory = [STATES.MENU, STATES.LEVEL_SELECT];
      settingsOpen = false;
      engine.setModalOpen(false);
      engine.setState(STATES.PLAYING);
      applyScreenState(STATES.PLAYING);
    }

    function openSettings() {
      if (engine.state === STATES.PLAYING) {
        captureCurrentLevelProgress();
      }
      settingsReturnState = engine.state;
      settingsOpen = true;
      engine.setModalOpen(true);
      updateSettingsUI();
      applyScreenState(engine.state);
    }

    function closeSettings() {
      settingsOpen = false;
      engine.setModalOpen(false);
      resetProgressButtonLabel();
      applyScreenState(settingsReturnState);
    }

    function resetProgressButtonLabel() {
      if (resetConfirmTimer) {
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = null;
      }
      btnResetProgress.dataset.confirm = "false";
      btnResetProgress.textContent = "Reset";
    }

    function updateSoundUI() {
      const isMuted = audio.muted;
      const isOn = !isMuted;

      btnMute.setAttribute("aria-pressed", String(isMuted));
      muteIcon.textContent = isMuted ? "×" : "♪";

      btnMenuSound.setAttribute("aria-pressed", String(isMuted));
      menuSoundIcon.textContent = isMuted ? "🔇" : "🔊";
      menuSoundLabel.textContent = isMuted ? "Sound: Off" : "Sound: On";

      settingSoundToggle.setAttribute("aria-pressed", String(isOn));
      settingSoundToggle.textContent = isOn ? "On" : "Off";
    }

    function updateSettingsUI() {
      settingVolume.value = String(userSettings.volume);
      settingVolumeValue.textContent = `${userSettings.volume}%`;

      settingGridToggle.setAttribute("aria-pressed", String(userSettings.showChartGrid));
      settingGridToggle.textContent = userSettings.showChartGrid ? "Shown" : "Hidden";

      settingHintsToggle.setAttribute("aria-pressed", String(userSettings.showHints));
      settingHintsToggle.textContent = userSettings.showHints ? "Shown" : "Hidden";

      speedButtons.forEach(function (btn) {
        const val = parseFloat(btn.getAttribute("data-speed"));
        btn.classList.toggle("active", Math.abs(val - userSettings.compassSpeedMultiplier) < 0.01);
      });

      updateSoundUI();
    }

    function persistSettings() {
      userSettings.muted = audio.muted;
      safeWriteJson(SETTINGS_KEY, userSettings);
    }

    function toggleFullscreen() {
      const app = byId("app");
      const fsIcon = byId("fs-icon");
      if (!document.fullscreenElement) {
        if (app.requestFullscreen) {
          app.requestFullscreen()
            .then(function () {
              if (fsIcon) fsIcon.textContent = "⤢";
            })
            .catch(function () {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen()
          .then(function () {
            if (fsIcon) fsIcon.textContent = "⛶";
          })
          .catch(function () {});
      }
    }

    document.addEventListener("fullscreenchange", function () {
      const fsIcon = byId("fs-icon");
      if (fsIcon) {
        fsIcon.textContent = document.fullscreenElement ? "⤢" : "⛶";
      }
    });

    function toggleSound() {
      audio.unlock();
      audio.toggleMute();
      updateSoundUI();
      persistSettings();
      if (!audio.muted) {
        audio.playBeadClick(true);
      }
    }

    function handleVictory(info) {
      audio.playVictoryFanfare();
      const level = info.level;
      lastCompletedLevelId = level.id;

      // Remove in-progress snapshot since this voyage is now complete
      delete progress.inProgress[level.id];

      const existing = progress.completedLevels[level.id];
      progress.completedLevels[level.id] = {
        completed: true,
        stars: existing ? Math.max(existing.stars || 0, info.stars) : info.stars,
        bestTimeSec: existing ? Math.min(existing.bestTimeSec || info.elapsedSec, info.elapsedSec) : info.elapsedSec
      };

      if (level.id < LEVELS.length) {
        progress.unlockedLevel = Math.max(progress.unlockedLevel || 1, level.id + 1);
      }
      saveProgress();
      updateProgressBadges();

      victoryLevelName.textContent = `Voyage ${level.id} · ${level.title}`;
      victoryStars.textContent = "★".repeat(info.stars) + "☆".repeat(3 - info.stars);
      if (victoryScore) victoryScore.textContent = String(info.score || 0);
      if (victoryBonus) victoryBonus.textContent = `+${info.bonusPoints || 0}`;
      if (victoryPenalty) victoryPenalty.textContent = `-${info.penaltyPoints || 0}`;
      victoryTime.textContent = formatTime(info.remainingSec);

      const hasNext = level.id < LEVELS.length;
      btnVictoryNext.textContent = hasNext ? `Next Voyage →` : `All Voyages Complete`;

      engine.setState(STATES.VICTORY);
      applyScreenState(STATES.VICTORY);
    }

    function handleTimeout(info) {
      const level = info.level;
      lastCompletedLevelId = level.id;
      delete progress.inProgress[level.id];
      saveProgress();

      timeoutLevelInfo.textContent = `Level ${level.id}: ${level.title} — the ledger closed before you finished.`;
      timeoutScore.textContent = String(info.score || 0);
      timeoutProgress.textContent = `${info.challengeIndex} / ${info.totalChallenges}`;
      timeoutMistakes.textContent = String(info.mistakeCount || 0);

      engine.setState(STATES.TIMEOUT);
      applyScreenState(STATES.TIMEOUT);
    }

    const engine = new CompassAbacus.GameEngine(canvas, audio, {
      onStateChange: function (state) {
        applyScreenState(state);
      },
      onCloseModal: function () {
        if (settingsOpen) {
          closeSettings();
        } else if (engine.state === STATES.INSTRUCTIONS || engine.state === STATES.LEVEL_SELECT) {
          navigateBack();
        }
      },
      onProgressSnapshot: function (snap) {
        if (!snap) return;
        progress.inProgress[snap.levelId] = {
          challengeIndex: snap.challengeIndex,
          bearing: snap.bearing,
          abacusValue: snap.abacusValue,
          elapsedSec: snap.elapsedSec,
          timeRemaining: snap.timeRemaining,
          score: snap.score,
          bonusPoints: snap.bonusPoints,
          penaltyPoints: snap.penaltyPoints,
          mistakeCount: snap.mistakeCount
        };
        progress.lastLevelId = snap.levelId;
        saveProgress();
      },
      onChallengeComplete: function (info) {
        const ch = info.challenge;
        const eqText = ch ? `${ch.expression} = ${ch.answer}` : "";
        const pts = info.reward ? ` (+${info.reward.totalEarned} pts!)` : "";
        showChallengeToast(`✓ Correct! ${eqText}${pts} — Next challenge…`);
        setTimeout(function () {
          if (engine.state === STATES.PLAYING && engine.currentLevel && engine.currentLevel.id === info.level.id) {
            engine.advanceToNextChallenge();
          }
        }, 1250);
      },
      onHudUpdate: function (data) {
        hudBearing.textContent = data.bearing;
        hudAbacus.textContent = data.abacusVal;
        if (hudScore) hudScore.textContent = String(data.score || 0);
        hudTimer.textContent = formatTime(data.timerSec);
        hudTimer.classList.toggle("low-time", data.timerSec <= 15 && data.timerSec > 0);

        chipBearing.classList.toggle("matched", Boolean(data.bearingMatch));
        chipAbacus.classList.toggle("matched", Boolean(data.abacusMatch));
        objTargetBearing.classList.toggle("matched", Boolean(data.bearingMatch));
        objTargetAbacus.classList.toggle("matched", Boolean(data.abacusMatch));

        syncObjectiveBanner(
          data.level,
          data.challenge,
          data.challengeIndex || 0,
          Boolean(data.bearingMatch),
          Boolean(data.abacusMatch)
        );
      },
      onVictory: handleVictory,
      onTimeout: handleTimeout,
      onToggleMute: toggleSound,
      onToggleFullscreen: toggleFullscreen
    });

    engine.updateSettings({
      compassSpeedMultiplier: userSettings.compassSpeedMultiplier,
      showChartGrid: userSettings.showChartGrid,
      showHints: userSettings.showHints
    });

    // Load last active level metadata (without entering gameplay yet)
    const initialLevel = getLevelById(progress.lastLevelId || 1);
    engine.loadLevel(initialLevel, progress.inProgress[initialLevel.id] || null);
    syncObjectiveBanner(initialLevel, engine.getActiveChallenge(), engine.challengeIndex, false, false);

    // Wire Home buttons
    btnPlay.addEventListener("click", function () {
      audio.unlock();
      audio.playResetChime();
      const targetId = Math.min(progress.lastLevelId || 1, progress.unlockedLevel || 1);
      startLevel(targetId, true);
    });
    btnLevels.addEventListener("click", function () {
      audio.unlock();
      navigateTo(STATES.LEVEL_SELECT);
    });
    btnHow.addEventListener("click", function () {
      audio.unlock();
      navigateTo(STATES.INSTRUCTIONS);
    });
    btnSettings.addEventListener("click", function () {
      audio.unlock();
      openSettings();
    });
    btnMenuSettingsTop.addEventListener("click", function () {
      audio.unlock();
      openSettings();
    });
    btnMenuSound.addEventListener("click", toggleSound);

    // Wire Level Select buttons
    btnLevelsBack.addEventListener("click", navigateBack);
    btnLevelsHome.addEventListener("click", navigateHome);

    // Wire Instructions buttons
    btnHowBack.addEventListener("click", navigateBack);
    btnHowClose.addEventListener("click", navigateBack);
    btnHowHome.addEventListener("click", navigateHome);
    btnHowPlay.addEventListener("click", function () {
      audio.unlock();
      navigateTo(STATES.LEVEL_SELECT);
    });

    // Wire Pause buttons
    btnResume.addEventListener("click", function () {
      audio.unlock();
      audio.playUiClick();
      navigateTo(STATES.PLAYING, { skipHistory: true });
    });
    if (btnPauseRestart) {
      btnPauseRestart.addEventListener("click", function () {
        audio.unlock();
        audio.playResetChime();
        const levelId = engine.currentLevel ? engine.currentLevel.id : 1;
        startLevel(levelId, false);
      });
    }
    btnPauseLevels.addEventListener("click", function () {
      navigateTo(STATES.LEVEL_SELECT);
    });
    btnPauseHow.addEventListener("click", function () {
      navigateTo(STATES.INSTRUCTIONS);
    });
    btnPauseSettings.addEventListener("click", openSettings);
    btnMainMenu.addEventListener("click", navigateHome);

    // Wire Victory buttons
    btnVictoryNext.addEventListener("click", function () {
      audio.unlock();
      if (lastCompletedLevelId < LEVELS.length) {
        startLevel(lastCompletedLevelId + 1, false);
      } else {
        navigateTo(STATES.LEVEL_SELECT, { clearHistory: true });
      }
    });
    btnVictoryReplay.addEventListener("click", function () {
      audio.unlock();
      startLevel(lastCompletedLevelId, false);
    });
    btnVictoryLevels.addEventListener("click", function () {
      navigateTo(STATES.LEVEL_SELECT, { clearHistory: true });
    });
    btnVictoryHome.addEventListener("click", navigateHome);

    // Wire Timeout buttons
    btnTimeoutRetry.addEventListener("click", function () {
      audio.unlock();
      startLevel(lastCompletedLevelId, false);
    });
    btnTimeoutLevels.addEventListener("click", function () {
      navigateTo(STATES.LEVEL_SELECT, { clearHistory: true });
    });
    btnTimeoutHome.addEventListener("click", navigateHome);

    // Wire Gameplay HUD buttons
    btnHudBack.addEventListener("click", function () {
      navigateTo(STATES.LEVEL_SELECT, { clearHistory: false });
    });
    btnHudHome.addEventListener("click", navigateHome);
    btnPause.addEventListener("click", function () {
      captureCurrentLevelProgress();
      navigateTo(STATES.PAUSED, { skipHistory: true });
    });
    btnReset.addEventListener("click", function () {
      audio.unlock();
      engine.resetInstruments();
    });

    if (btnCheckAnswer) {
      btnCheckAnswer.addEventListener("click", function () {
        audio.unlock();
        const val = engine.getValidationState();
        const bearingOk = engine.isBearingMatched();
        if (val.isExactMatch && bearingOk) {
          engine.releasePressure();
          showChallengeToast("✓ Exact Match! Course & Abacus Confirmed!");
          engine.checkVictory();
        } else {
          const pRes = engine.registerMistake();
          audio.playPressureWarning();
          if (pRes.overheated) {
            showChallengeToast(`⚠ Pressure 100%! Reset & -${pRes.penalty} pts (Score: ${pRes.score})`);
          } else if (val.isExactMatch && !bearingOk) {
            const ch = engine.getActiveChallenge();
            showChallengeToast(`-${pRes.penalty} pts · Pressure ${pRes.pressure}% · Align compass to ${formatBearing(ch.targetBearing, ch.targetCardinal)}.`);
          } else {
            showChallengeToast(`-${pRes.penalty} pts · Pressure ${pRes.pressure}% · Hint: ${val.hint}`);
          }
        }
      });
    }
    btnMute.addEventListener("click", toggleSound);
    btnHudSettings.addEventListener("click", function () {
      audio.unlock();
      openSettings();
    });
    btnFullscreen.addEventListener("click", toggleFullscreen);

    // Wire Settings modal buttons
    btnSettingsBack.addEventListener("click", closeSettings);
    btnSettingsClose.addEventListener("click", closeSettings);
    btnSettingsHome.addEventListener("click", navigateHome);

    settingSoundToggle.addEventListener("click", toggleSound);
    settingVolume.addEventListener("input", function () {
      audio.unlock();
      const val = parseInt(settingVolume.value, 10);
      userSettings.volume = val;
      audio.setVolume(val / 100);
      settingVolumeValue.textContent = `${val}%`;
      if (val > 0 && audio.muted) {
        audio.setMuted(false);
        updateSoundUI();
      }
      persistSettings();
    });

    speedButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        audio.unlock();
        const mult = parseFloat(btn.getAttribute("data-speed"));
        userSettings.compassSpeedMultiplier = mult;
        engine.updateSettings({ compassSpeedMultiplier: mult });
        updateSettingsUI();
        persistSettings();
        audio.playCompassTick();
      });
    });

    settingGridToggle.addEventListener("click", function () {
      userSettings.showChartGrid = !userSettings.showChartGrid;
      engine.updateSettings({ showChartGrid: userSettings.showChartGrid });
      updateSettingsUI();
      persistSettings();
    });

    settingHintsToggle.addEventListener("click", function () {
      userSettings.showHints = !userSettings.showHints;
      engine.updateSettings({ showHints: userSettings.showHints });
      updateSettingsUI();
      syncHintsVisibility();
      persistSettings();
    });

    btnResetProgress.addEventListener("click", function () {
      if (btnResetProgress.dataset.confirm !== "true") {
        btnResetProgress.dataset.confirm = "true";
        btnResetProgress.textContent = "Confirm?";
        resetConfirmTimer = setTimeout(resetProgressButtonLabel, 3500);
        return;
      }
      progress = createDefaultProgress();
      saveProgress();
      updateProgressBadges();
      renderLevelsGrid();
      const first = getLevelById(1);
      engine.loadLevel(first, null);
      resetProgressButtonLabel();
      audio.playResetChime();
    });

    // Save progress cleanly if the player closes or refreshes the tab
    root.addEventListener("beforeunload", captureCurrentLevelProgress);

    // Expose handle for debugging / future extensions
    CompassAbacus.app = engine;

    updateSettingsUI();
    updateProgressBadges();
    applyScreenState(STATES.MENU);
    engine.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
