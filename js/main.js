/**
 * Compass Abacus — Application Bootstrap
 * Connects home screen controls, instructions, settings, audio, and GameEngine.
 */
(function (root) {
  "use strict";

  const CompassAbacus = root.CompassAbacus;
  const { STATES } = CompassAbacus.Config;
  const STORAGE_KEY = "compass_abacus_settings_v1";

  function byId(id) {
    return document.getElementById(id);
  }

  function loadSavedSettings() {
    try {
      const raw = root.localStorage ? root.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  function saveSettings(data) {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (_err) {
      // Safe no-op when storage is unavailable
    }
  }

  function init() {
    const canvas = byId("game-canvas");
    const hud = byId("hud");
    const hudFooter = byId("hud-footer");
    const hudBearing = byId("hud-bearing");
    const hudAbacus = byId("hud-abacus");

    const screenMenu = byId("screen-menu");
    const screenPause = byId("screen-pause");
    const screenHow = byId("screen-how");
    const screenSettings = byId("screen-settings");

    // Home screen buttons
    const btnPlay = byId("btn-play");
    const btnHow = byId("btn-how");
    const btnSettings = byId("btn-settings");
    const btnMenuSettingsTop = byId("btn-menu-settings-top");
    const btnMenuSound = byId("btn-menu-sound");
    const menuSoundIcon = byId("menu-sound-icon");
    const menuSoundLabel = byId("menu-sound-label");

    // Modal & HUD buttons
    const btnHowClose = byId("btn-how-close");
    const btnSettingsClose = byId("btn-settings-close");
    const btnPause = byId("btn-pause");
    const btnResume = byId("btn-resume");
    const btnPauseHow = byId("btn-pause-how");
    const btnPauseSettings = byId("btn-pause-settings");
    const btnMainMenu = byId("btn-main-menu");
    const btnReset = byId("btn-reset");
    const btnMute = byId("btn-mute");
    const muteIcon = byId("mute-icon");
    const btnHudSettings = byId("btn-hud-settings");
    const btnFullscreen = byId("btn-fullscreen");

    // Settings controls
    const settingSoundToggle = byId("setting-sound-toggle");
    const settingVolume = byId("setting-volume");
    const settingVolumeValue = byId("setting-volume-value");
    const settingGridToggle = byId("setting-grid-toggle");
    const settingHintsToggle = byId("setting-hints-toggle");
    const speedButtons = Array.prototype.slice.call(document.querySelectorAll(".seg-btn[data-speed]"));

    const audio = new CompassAbacus.AudioManager();
    const defaults = {
      muted: false,
      volume: 75,
      compassSpeedMultiplier: 1,
      showChartGrid: true,
      showHints: true
    };
    const userSettings = Object.assign({}, defaults, loadSavedSettings() || {});

    audio.setMuted(userSettings.muted);
    audio.setVolume(userSettings.volume / 100);

    let activeModal = null; // null | "how" | "settings"
    let modalReturnScreen = screenMenu;

    function syncHintsVisibility() {
      const shouldShow = engine.state === STATES.PLAYING && !activeModal && userSettings.showHints;
      hudFooter.classList.toggle("hidden", !shouldShow);
    }

    function updateSoundUI() {
      const isMuted = audio.muted;
      const isOn = !isMuted;

      // HUD mute button
      btnMute.setAttribute("aria-pressed", String(isMuted));
      muteIcon.textContent = isMuted ? "×" : "♪";

      // Home screen Sound button
      btnMenuSound.setAttribute("aria-pressed", String(isMuted));
      menuSoundIcon.textContent = isMuted ? "🔇" : "🔊";
      menuSoundLabel.textContent = isMuted ? "Sound: Off" : "Sound: On";

      // Settings modal Sound toggle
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
      saveSettings(userSettings);
    }

    function openModal(type, returnScreen) {
      activeModal = type;
      modalReturnScreen = returnScreen || screenMenu;
      engine.setModalOpen(true);

      screenMenu.classList.add("hidden");
      screenPause.classList.add("hidden");
      screenHow.classList.add("hidden");
      screenSettings.classList.add("hidden");

      if (type === "how") {
        screenHow.classList.remove("hidden");
      } else if (type === "settings") {
        updateSettingsUI();
        screenSettings.classList.remove("hidden");
      }
      syncHintsVisibility();
    }

    function closeModal() {
      if (!activeModal) return;
      activeModal = null;
      engine.setModalOpen(false);
      screenHow.classList.add("hidden");
      screenSettings.classList.add("hidden");

      if (modalReturnScreen === screenMenu && engine.state === STATES.MENU) {
        screenMenu.classList.remove("hidden");
      } else if (modalReturnScreen === screenPause && engine.state === STATES.PAUSED) {
        screenPause.classList.remove("hidden");
      }
      syncHintsVisibility();
    }

    function updateOverlays(state) {
      activeModal = null;
      engine.setModalOpen(false);
      screenHow.classList.add("hidden");
      screenSettings.classList.add("hidden");

      if (state === STATES.MENU) {
        screenMenu.classList.remove("hidden");
        screenPause.classList.add("hidden");
        hud.classList.add("hidden");
      } else if (state === STATES.PLAYING) {
        screenMenu.classList.add("hidden");
        screenPause.classList.add("hidden");
        hud.classList.remove("hidden");
      } else if (state === STATES.PAUSED) {
        screenMenu.classList.add("hidden");
        screenPause.classList.remove("hidden");
        hud.classList.remove("hidden");
      }
      syncHintsVisibility();
    }

    function toggleFullscreen() {
      const app = byId("app");
      if (!document.fullscreenElement) {
        if (app.requestFullscreen) {
          app.requestFullscreen().catch(function () {});
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    }

    function toggleSound() {
      audio.unlock();
      audio.toggleMute();
      updateSoundUI();
      persistSettings();
      if (!audio.muted) {
        audio.playBeadClick(true);
      }
    }

    const engine = new CompassAbacus.GameEngine(canvas, audio, {
      onStateChange: updateOverlays,
      onCloseModal: closeModal,
      onHudUpdate: function (bearing, abacusVal) {
        hudBearing.textContent = bearing;
        hudAbacus.textContent = abacusVal;
      },
      onToggleMute: toggleSound,
      onToggleFullscreen: toggleFullscreen
    });

    engine.updateSettings({
      compassSpeedMultiplier: userSettings.compassSpeedMultiplier,
      showChartGrid: userSettings.showChartGrid,
      showHints: userSettings.showHints
    });

    // Home screen controls
    btnPlay.addEventListener("click", function () {
      audio.unlock();
      audio.playResetChime();
      engine.setState(STATES.PLAYING);
    });

    btnHow.addEventListener("click", function () {
      audio.unlock();
      openModal("how", screenMenu);
    });

    btnSettings.addEventListener("click", function () {
      audio.unlock();
      openModal("settings", screenMenu);
    });

    btnMenuSettingsTop.addEventListener("click", function () {
      audio.unlock();
      openModal("settings", screenMenu);
    });

    btnMenuSound.addEventListener("click", toggleSound);

    // Pause & HUD controls
    btnPause.addEventListener("click", function () {
      engine.setState(STATES.PAUSED);
    });

    btnResume.addEventListener("click", function () {
      audio.unlock();
      engine.setState(STATES.PLAYING);
    });

    btnPauseHow.addEventListener("click", function () {
      openModal("how", screenPause);
    });

    btnPauseSettings.addEventListener("click", function () {
      openModal("settings", screenPause);
    });

    btnHudSettings.addEventListener("click", function () {
      audio.unlock();
      openModal("settings", null);
    });

    btnMainMenu.addEventListener("click", function () {
      engine.setState(STATES.MENU);
    });

    btnReset.addEventListener("click", function () {
      audio.unlock();
      engine.resetInstruments();
    });

    btnMute.addEventListener("click", toggleSound);
    btnFullscreen.addEventListener("click", toggleFullscreen);

    // Modal close buttons
    btnHowClose.addEventListener("click", closeModal);
    btnSettingsClose.addEventListener("click", closeModal);

    // Settings controls wiring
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

    // Expose handle for debugging / future extensions
    CompassAbacus.app = engine;

    updateSettingsUI();
    updateOverlays(STATES.MENU);
    engine.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
