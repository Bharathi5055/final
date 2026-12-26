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

    // Game states / screens
    STATES: Object.freeze({
      MENU: "MENU",
      INSTRUCTIONS: "INSTRUCTIONS",
      LEVEL_SELECT: "LEVEL_SELECT",
      PLAYING: "PLAYING",
      PAUSED: "PAUSED",
      VICTORY: "VICTORY"
    }),

    // Nautical adventure voyages (target bearing & 5-rod abacus value)
    LEVELS: Object.freeze([
      {
        id: 1,
        title: "Harbor Watch",
        subtitle: "Calm Morning Departure",
        targetBearing: 0,
        targetCardinal: "N",
        targetAbacus: 15,
        toleranceDeg: 5,
        parSeconds: 30
      },
      {
        id: 2,
        title: "Tradewind Strait",
        subtitle: "Steady Eastern Current",
        targetBearing: 90,
        targetCardinal: "E",
        targetAbacus: 120,
        toleranceDeg: 5,
        parSeconds: 40
      },
      {
        id: 3,
        title: "Coral Passage",
        subtitle: "Shallow Lagoon Soundings",
        targetBearing: 135,
        targetCardinal: "SE",
        targetAbacus: 345,
        toleranceDeg: 5,
        parSeconds: 50
      },
      {
        id: 4,
        title: "Emerald Reef",
        subtitle: "Twilight Beacon Run",
        targetBearing: 225,
        targetCardinal: "SW",
        targetAbacus: 1250,
        toleranceDeg: 5,
        parSeconds: 60
      },
      {
        id: 5,
        title: "Tempest Channel",
        subtitle: "Rough Northern Crossing",
        targetBearing: 315,
        targetCardinal: "NW",
        targetAbacus: 4805,
        toleranceDeg: 4,
        parSeconds: 75
      },
      {
        id: 6,
        title: "Cartographer’s Crown",
        subtitle: "Master Navigator’s Trial",
        targetBearing: 45,
        targetCardinal: "NE",
        targetAbacus: 12345,
        toleranceDeg: 4,
        parSeconds: 90
      }
    ]),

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

    // Nautical adventure palette: navy blue, ocean teal, antique gold, and cream
    COLORS: Object.freeze({
      bgTop: "#0e2b45",
      bgMid: "#0b2238",
      bgBottom: "#061524",
      oceanTeal: "#1d7a84",
      oceanTealBright: "#2ea9b3",
      oceanFoam: "rgba(247, 238, 216, 0.16)",
      gridMajor: "rgba(218, 178, 92, 0.16)",
      gridMinor: "rgba(46, 169, 179, 0.08)",
      rhumbLine: "rgba(218, 178, 92, 0.1)",
      vignette: "rgba(4, 12, 22, 0.6)",
      brassLight: "#f6df9b",
      brassMid: "#d4a84b",
      brassDark: "#7e5c1c",
      parchment: "#f7eed8",
      parchmentMid: "#ead8b0",
      parchmentDark: "#cbb282",
      navyDeep: "#091b2e",
      navyMid: "#133252",
      navySoft: "#1d466d",
      ink: "#162436",
      vermilion: "#c94c3e",
      vermilionDark: "#8f2f24",
      woodLight: "#1b3a54",
      woodDark: "#0b1c2d",
      beadActive: "#e5b856",
      beadInactive: "#dfd0b0",
      beadHover: "#fff0bf",
      steel: "#a9bcc9",
      chartLand: "rgba(232, 212, 168, 0.14)",
      chartLandEdge: "rgba(246, 223, 155, 0.34)",
      chartShallow: "rgba(46, 169, 179, 0.14)"
    })
  });
})(window);
