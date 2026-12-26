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
      VICTORY: "VICTORY",
      TIMEOUT: "TIMEOUT"
    }),

    // 10 nautical adventure voyages with 2 unique mathematical challenges each (20 total)
    LEVELS: Object.freeze([
      {
        id: 1,
        title: "Basic Abacus Introduction",
        subtitle: "Learn 1-Beads & 5-Beads",
        difficulty: "Easy",
        targetBearing: 0,
        targetCardinal: "N",
        targetAbacus: 4,
        toleranceDeg: 6,
        parSeconds: 45,
        challenges: [
          {
            id: "1-1",
            title: "Counting Lower Beads",
            instruction: "Slide 4 lower cream beads UP toward the gold bar in the Ones (1) column to make 4.",
            startValue: 0,
            expression: "0 + 4",
            answer: 4,
            targetBearing: 0,
            targetCardinal: "N"
          },
          {
            id: "1-2",
            title: "Meet the Five Bead",
            instruction: "Pull the upper teal 5-bead DOWN and slide 2 lower beads UP in the Ones (1) column to make 7.",
            startValue: 0,
            expression: "5 + 2",
            answer: 7,
            targetBearing: 0,
            targetCardinal: "N"
          }
        ]
      },
      {
        id: 2,
        title: "Simple Addition",
        subtitle: "Add Ones & Tens",
        difficulty: "Easy",
        targetBearing: 90,
        targetCardinal: "E",
        targetAbacus: 8,
        toleranceDeg: 6,
        parSeconds: 50,
        challenges: [
          {
            id: "2-1",
            title: "Calm Harbor Sum",
            instruction: "Start at 3 in the Ones (1) column. Pull the upper 5-bead DOWN to add 5 and reach 8.",
            startValue: 3,
            expression: "3 + 5",
            answer: 8,
            targetBearing: 90,
            targetCardinal: "E"
          },
          {
            id: "2-2",
            title: "Two-Digit Add",
            instruction: "Start at 12 (1 ten, 2 ones). Add 7 ones by sliding the 5-bead and 2 lower beads to make 19.",
            startValue: 12,
            expression: "12 + 7",
            answer: 19,
            targetBearing: 90,
            targetCardinal: "E"
          }
        ]
      },
      {
        id: 3,
        title: "Basic Subtraction",
        subtitle: "Slide Beads Away",
        difficulty: "Easy",
        targetBearing: 180,
        targetCardinal: "S",
        targetAbacus: 4,
        toleranceDeg: 5,
        parSeconds: 55,
        challenges: [
          {
            id: "3-1",
            title: "Lowering the Count",
            instruction: "Start at 9 in the Ones (1) column. Push the upper 5-bead UP to subtract 5 and leave 4.",
            startValue: 9,
            expression: "9 - 5",
            answer: 4,
            targetBearing: 180,
            targetCardinal: "S"
          },
          {
            id: "3-2",
            title: "Water Casks Issued",
            instruction: "Start at 27 (2 tens, 7 ones). Subtract 13 (1 ten, 3 ones) to leave 14.",
            startValue: 27,
            expression: "27 - 13",
            answer: 14,
            targetBearing: 150,
            targetCardinal: "SE"
          }
        ]
      },
      {
        id: 4,
        title: "Multiple Column Addition",
        subtitle: "Add Across Hundreds",
        difficulty: "Medium",
        targetBearing: 135,
        targetCardinal: "SE",
        targetAbacus: 368,
        toleranceDeg: 5,
        parSeconds: 70,
        challenges: [
          {
            id: "4-1",
            title: "Three-Column Sum",
            instruction: "Start at 124. Add 244 across the 100s, 10s, and 1s columns to make 368.",
            startValue: 124,
            expression: "124 + 244",
            answer: 368,
            targetBearing: 135,
            targetCardinal: "SE"
          },
          {
            id: "4-2",
            title: "Lagoon Carry",
            instruction: "Start at 218. Add 127 (carry 1 into the Tens column) to reach 345.",
            startValue: 218,
            expression: "218 + 127",
            answer: 345,
            targetBearing: 120,
            targetCardinal: "SE"
          }
        ]
      },
      {
        id: 5,
        title: "Mixed Addition and Subtraction",
        subtitle: "Add & Subtract Together",
        difficulty: "Medium",
        targetBearing: 270,
        targetCardinal: "W",
        targetAbacus: 515,
        toleranceDeg: 5,
        parSeconds: 80,
        challenges: [
          {
            id: "5-1",
            title: "Supply Balance",
            instruction: "Start at 420 crates. Add 185 loaded at dawn, then subtract 90 issued to the crew.",
            startValue: 420,
            expression: "420 + 185 - 90",
            answer: 515,
            targetBearing: 270,
            targetCardinal: "W"
          },
          {
            id: "5-2",
            title: "Channel Drift",
            instruction: "Start at 760 yards. Subtract 245 closing the fog buoy, then add 130 for the side current.",
            startValue: 760,
            expression: "760 - 245 + 130",
            answer: 645,
            targetBearing: 240,
            targetCardinal: "SW"
          }
        ]
      },
      {
        id: 6,
        title: "Compass Navigation Challenges",
        subtitle: "Bearing & Abacus Together",
        difficulty: "Medium",
        targetBearing: 225,
        targetCardinal: "SW",
        targetAbacus: 225,
        toleranceDeg: 4,
        parSeconds: 90,
        challenges: [
          {
            id: "6-1",
            title: "Bearing Shift South-West",
            instruction: "Turn the compass from 180° S by +45° to 225° SW, and calculate 180 + 45 on the abacus.",
            startValue: 180,
            expression: "180 + 45",
            answer: 225,
            targetBearing: 225,
            targetCardinal: "SW"
          },
          {
            id: "6-2",
            title: "Return Heading",
            instruction: "Steer from 315° NW back by -120° to 195° S, and calculate 315 - 120 on the abacus.",
            startValue: 315,
            expression: "315 - 120",
            answer: 195,
            targetBearing: 195,
            targetCardinal: "S"
          }
        ]
      },
      {
        id: 7,
        title: "Pressure Gauge Challenges",
        subtitle: "Watch the Boiler Needle",
        difficulty: "Hard",
        usePressureGauge: true,
        targetBearing: 315,
        targetCardinal: "NW",
        targetAbacus: 4805,
        toleranceDeg: 4,
        parSeconds: 105,
        challenges: [
          {
            id: "7-1",
            title: "Vent the Main Valve",
            instruction: "Release steam pressure: start at 5230 PSI, subtract 425, then click Check. Mistakes raise pressure!",
            startValue: 5230,
            expression: "5230 - 425",
            answer: 4805,
            targetBearing: 315,
            targetCardinal: "NW"
          },
          {
            id: "7-2",
            title: "Reserve Tank Balance",
            instruction: "Start at 2648 PSI. Add 1877 to hit 4525 PSI before the pressure gauge hits 100%!",
            startValue: 2648,
            expression: "2648 + 1877",
            answer: 4525,
            targetBearing: 330,
            targetCardinal: "NW"
          }
        ]
      },
      {
        id: 8,
        title: "Declination Storm Challenges",
        subtitle: "Navigate the Magnetic Squall",
        difficulty: "Hard",
        useDeclinationStorm: true,
        targetBearing: 60,
        targetCardinal: "NE",
        targetAbacus: 7342,
        toleranceDeg: 4,
        parSeconds: 120,
        challenges: [
          {
            id: "8-1",
            title: "Eastward Declination Squall",
            instruction: "Storm pushes the needle +15° E! Set bearing 60° NE and calculate 4867 + 2475 on the abacus.",
            startValue: 4867,
            expression: "4867 + 2475",
            answer: 7342,
            targetBearing: 60,
            targetCardinal: "NE",
            declinationDeg: 15
          },
          {
            id: "8-2",
            title: "Westward Tempest Drift",
            instruction: "Magnetic storm shifts the needle -20° W! Set bearing 75° E and calculate 8004 - 2568.",
            startValue: 8004,
            expression: "8004 - 2568",
            answer: 5436,
            targetBearing: 75,
            targetCardinal: "E",
            declinationDeg: -20
          }
        ]
      },
      {
        id: 9,
        title: "Advanced Calculation Puzzles",
        subtitle: "Carries, Borrows & Pressure",
        difficulty: "Hard",
        usePressureGauge: true,
        targetBearing: 210,
        targetCardinal: "SW",
        targetAbacus: 9518,
        toleranceDeg: 3,
        parSeconds: 135,
        challenges: [
          {
            id: "9-1",
            title: "Vortex Depth Ledger",
            instruction: "Multi-column borrow under pressure! Start at 12400, subtract 2882 to reach 9518, and set course 210° SW.",
            startValue: 12400,
            expression: "12400 - 2882",
            answer: 9518,
            targetBearing: 210,
            targetCardinal: "SW"
          },
          {
            id: "9-2",
            title: "Cross-Current Balance",
            instruction: "Start at 6125. Add 1940, subtract 1355 for cross-currents, and hold course 195° S.",
            startValue: 6125,
            expression: "6125 + 1940 - 1355",
            answer: 6710,
            targetBearing: 195,
            targetCardinal: "S"
          }
        ]
      },
      {
        id: 10,
        title: "Final Master Navigator Challenge",
        subtitle: "All Mechanics Combined",
        difficulty: "Master",
        usePressureGauge: true,
        useDeclinationStorm: true,
        targetBearing: 45,
        targetCardinal: "NE",
        targetAbacus: 12345,
        toleranceDeg: 3,
        parSeconds: 150,
        challenges: [
          {
            id: "10-1",
            title: "Meridian Sum in the Squall",
            instruction: "Storm (+10° E) & Pressure active! Start at 8765, compute 8765 + 4580 - 1000, and steer 045° NE.",
            startValue: 8765,
            expression: "8765 + 4580 - 1000",
            answer: 12345,
            targetBearing: 45,
            targetCardinal: "NE",
            declinationDeg: 10
          },
          {
            id: "10-2",
            title: "Grand Fleet Finale",
            instruction: "Final trial (-15° W)! Start at 25400, compute 25400 - 9680 + 4325, and align 350° N to win!",
            startValue: 25400,
            expression: "25400 - 9680 + 4325",
            answer: 20045,
            targetBearing: 350,
            targetCardinal: "N",
            declinationDeg: -15
          }
        ]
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
