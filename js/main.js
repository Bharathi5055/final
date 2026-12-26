/**
 * Compass Abacus — Application Bootstrap
 * Connects DOM controls, overlays, audio, and the core GameEngine.
 */
(function (root) {
  "use strict";

  const CompassAbacus = root.CompassAbacus;
  const { STATES } = CompassAbacus.Config;

  function byId(id) {
    return document.getElementById(id);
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

    const btnPlay = byId("btn-play");
    const btnHow = byId("btn-how");
    const btnHowClose = byId("btn-how-close");
    const btnPause = byId("btn-pause");
    const btnResume = byId("btn-resume");
    const btnPauseHow = byId("btn-pause-how");
    const btnMainMenu = byId("btn-main-menu");
    const btnReset = byId("btn-reset");
    const btnMute = byId("btn-mute");
    const muteIcon = byId("mute-icon");
    const btnFullscreen = byId("btn-fullscreen");

    const audio = new CompassAbacus.AudioManager();
    let howReturnScreen = screenMenu;

    function updateOverlays(state) {
      screenHow.classList.add("hidden");
      if (state === STATES.MENU) {
        screenMenu.classList.remove("hidden");
        screenPause.classList.add("hidden");
        hud.classList.add("hidden");
        hudFooter.classList.add("hidden");
      } else if (state === STATES.PLAYING) {
        screenMenu.classList.add("hidden");
        screenPause.classList.add("hidden");
        hud.classList.remove("hidden");
        hudFooter.classList.remove("hidden");
      } else if (state === STATES.PAUSED) {
        screenMenu.classList.add("hidden");
        screenPause.classList.remove("hidden");
        hud.classList.remove("hidden");
        hudFooter.classList.add("hidden");
      }
    }

    function updateMuteButton(muted) {
      btnMute.setAttribute("aria-pressed", String(muted));
      muteIcon.textContent = muted ? "×" : "♪";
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

    const engine = new CompassAbacus.GameEngine(canvas, audio, {
      onStateChange: updateOverlays,
      onHudUpdate: function (bearing, abacusVal) {
        hudBearing.textContent = bearing;
        hudAbacus.textContent = abacusVal;
      },
      onToggleMute: function () {
        const muted = audio.toggleMute();
        updateMuteButton(muted);
      },
      onToggleFullscreen: toggleFullscreen
    });

    // Wire UI buttons
    btnPlay.addEventListener("click", function () {
      audio.unlock();
      engine.setState(STATES.PLAYING);
    });

    btnHow.addEventListener("click", function () {
      audio.unlock();
      howReturnScreen = screenMenu;
      screenMenu.classList.add("hidden");
      screenHow.classList.remove("hidden");
    });

    btnPauseHow.addEventListener("click", function () {
      howReturnScreen = screenPause;
      screenPause.classList.add("hidden");
      screenHow.classList.remove("hidden");
    });

    btnHowClose.addEventListener("click", function () {
      screenHow.classList.add("hidden");
      howReturnScreen.classList.remove("hidden");
    });

    btnPause.addEventListener("click", function () {
      engine.setState(STATES.PAUSED);
    });

    btnResume.addEventListener("click", function () {
      engine.setState(STATES.PLAYING);
    });

    btnMainMenu.addEventListener("click", function () {
      engine.setState(STATES.MENU);
    });

    btnReset.addEventListener("click", function () {
      audio.unlock();
      engine.resetInstruments();
    });

    btnMute.addEventListener("click", function () {
      audio.unlock();
      updateMuteButton(audio.toggleMute());
    });

    btnFullscreen.addEventListener("click", toggleFullscreen);

    // Expose handle for debugging / future extensions
    CompassAbacus.app = engine;

    updateOverlays(STATES.MENU);
    engine.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
