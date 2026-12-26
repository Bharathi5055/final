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

    // 10 nautical adventure voyages with multi-column addition/subtraction equations
    LEVELS: Object.freeze([
      {
        id: 1,
        title: "Harbor Watch",
        subtitle: "Calm Morning Departure",
        difficulty: "Easy",
        expression: "8 + 7",
        targetBearing: 0,
        targetCardinal: "N",
        targetAbacus: 15,
        toleranceDeg: 6,
        parSeconds: 30
      },
      {
        id: 2,
        title: "Lighthouse Point",
        subtitle: "Coastal Marker Check",
        difficulty: "Easy",
        expression: "56 - 14",
        targetBearing: 90,
        targetCardinal: "E",
        targetAbacus: 42,
        toleranceDeg: 6,
        parSeconds: 35
      },
      {
        id: 3,
        title: "Tradewind Strait",
        subtitle: "Steady Eastern Current",
        difficulty: "Easy",
        expression: "75 + 45",
        targetBearing: 180,
        targetCardinal: "S",
        targetAbacus: 120,
        toleranceDeg: 5,
        parSeconds: 40
      },
      {
        id: 4,
        title: "Coral Passage",
        subtitle: "Shallow Lagoon Soundings",
        difficulty: "Medium",
        expression: "218 + 127",
        targetBearing: 135,
        targetCardinal: "SE",
        targetAbacus: 345,
        toleranceDeg: 5,
        parSeconds: 45
      },
      {
        id: 5,
        title: "Siren’s Cove",
        subtitle: "Foggy Channel Approach",
        difficulty: "Medium",
        expression: "950 - 270",
        targetBearing: 270,
        targetCardinal: "W",
        targetAbacus: 680,
        toleranceDeg: 5,
        parSeconds: 50
      },
      {
        id: 6,
        title: "Emerald Reef",
        subtitle: "Twilight Beacon Run",
        difficulty: "Medium",
        expression: "840 + 410",
        targetBearing: 225,
        targetCardinal: "SW",
        targetAbacus: 1250,
        toleranceDeg: 4,
        parSeconds: 60
      },
      {
        id: 7,
        title: "Tempest Channel",
        subtitle: "Rough Northern Crossing",
        difficulty: "Hard",
        expression: "5230 - 425",
        targetBearing: 315,
        targetCardinal: "NW",
        targetAbacus: 4805,
        toleranceDeg: 4,
        parSeconds: 70
      },
      {
        id: 8,
        title: "Obsidian Atoll",
        subtitle: "Midnight Star Sighting",
        difficulty: "Hard",
        expression: "4867 + 2475",
        targetBearing: 60,
        targetCardinal: "NE",
        targetAbacus: 7342,
        toleranceDeg: 4,
        parSeconds: 80
      },
      {
        id: 9,
        title: "Maelstrom Gate",
        subtitle: "Precision Tide Reckoning",
        difficulty: "Hard",
        expression: "12400 - 2882",
        targetBearing: 210,
        targetCardinal: "SW",
        targetAbacus: 9518,
        toleranceDeg: 3,
        parSeconds: 90
      },
      {
        id: 10,
        title: "Cartographer’s Crown",
        subtitle: "Master Navigator’s Trial",
        difficulty: "Master",
        expression: "8765 + 4580 - 1000",
        targetBearing: 45,
        targetCardinal: "NE",
        targetAbacus: 12345,
        toleranceDeg: 3,
        parSeconds: 105
      }
    ]),

    // Compass positioned neatly to the left of the main abacus stage
    COMPASS: Object.freeze({
      CENTER_X: 300,
      CENTER_Y: 558,
      RADIUS: 196,
      KEY_ROTATE_SPEED_DEG: 92,
      SPRING_DAMPING: 10
    }),

    // Large centerpiece 5-column Nautical Soroban Abacus occupying the main gameplay area
    ABACUS: Object.freeze({
      CENTER_X: 1185,
      CENTER_Y: 556,
      WIDTH: 1180,
      HEIGHT: 580,
      RODS: 5,
      EARTH_BEADS: 4,
      BEAD_RADIUS_X: 68,
      BEAD_RADIUS_Y: 31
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
