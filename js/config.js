/**
 * Compass Abacus — Global Configuration & Design Tokens
 * Uses a shared window namespace so the game runs cleanly over file:// and http://
 */
(function (root) {
  "use strict";

  const CompassAbacus = (root.CompassAbacus = root.CompassAbacus || {});

  CompassAbacus.Config = Object.freeze({
    TITLE: "COMPASS ABACUS",

    // Desktop-optimized logical stage (scaled smoothly to any viewport)
    STAGE_WIDTH: 1920,
    STAGE_HEIGHT: 1080,
    MAX_DPR: 2,

    // Frame timing
    MAX_DELTA_SECONDS: 0.05,

    // Game states
    STATES: Object.freeze({
      MENU: "MENU",
      PLAYING: "PLAYING",
      PAUSED: "PAUSED"
    }),

    // Compass tuning
    COMPASS: Object.freeze({
      CENTER_X: 600,
      CENTER_Y: 548,
      RADIUS: 280,
      KEY_ROTATE_SPEED_DEG: 92,
      SPRING_DAMPING: 10
    }),

    // 5-rod Soroban Abacus tuning
    ABACUS: Object.freeze({
      CENTER_X: 1320,
      CENTER_Y: 548,
      WIDTH: 680,
      HEIGHT: 440,
      RODS: 5,
      EARTH_BEADS: 4,
      BEAD_RADIUS_X: 44,
      BEAD_RADIUS_Y: 22
    }),

    // Cartographic drafting palette
    COLORS: Object.freeze({
      bgTop: "#1f2931",
      bgBottom: "#12171c",
      gridMajor: "rgba(214, 174, 98, 0.09)",
      gridMinor: "rgba(214, 174, 98, 0.035)",
      vignette: "rgba(7, 10, 13, 0.55)",
      brassLight: "#f1d38e",
      brassMid: "#c99b49",
      brassDark: "#7b5a23",
      parchment: "#f3e8d2",
      parchmentDark: "#d8c49e",
      ink: "#221d15",
      vermilion: "#c95843",
      teal: "#4f9a94",
      woodLight: "#6f4a2d",
      woodDark: "#3a2515",
      beadActive: "#e2b561",
      beadInactive: "#8b633d",
      beadHover: "#f6dba0",
      steel: "#9fb0bd"
    })
  });
})(window);
