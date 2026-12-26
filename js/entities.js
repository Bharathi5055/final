/**
 * Compass Abacus — Interactive Instrument Entities
 * Contains the Compass dial and 5-rod Soroban Abacus models and hit-testing.
 */
(function (root) {
  "use strict";

  const CompassAbacus = (root.CompassAbacus = root.CompassAbacus || {});
  const { COMPASS, ABACUS } = CompassAbacus.Config;
  const MathEngine = CompassAbacus.MathEngine;

  function normalizeAngleDeg(deg) {
    let a = deg % 360;
    if (a < 0) a += 360;
    return a;
  }

  function shortestAngleDiff(fromDeg, toDeg) {
    let diff = ((toDeg - fromDeg + 540) % 360) - 180;
    return diff;
  }

  function cardinalLabel(deg) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const idx = Math.round(normalizeAngleDeg(deg) / 45) % 8;
    return dirs[idx];
  }

  class CompassEntity {
    constructor() {
      this.x = COMPASS.CENTER_X;
      this.y = COMPASS.CENTER_Y;
      this.radius = COMPASS.RADIUS;
      this.targetAngle = 0; // degrees
      this.currentAngle = 0; // smoothed degrees
      this.isHovered = false;
      this.isDragging = false;
      this.dragOffsetDeg = 0;
      this.lastTickStep = 0;
    }

    reset() {
      this.targetAngle = 0;
      this.isDragging = false;
    }

    rotateBy(deltaDeg) {
      this.targetAngle = normalizeAngleDeg(this.targetAngle + deltaDeg);
    }

    update(dt, onTick) {
      const diff = shortestAngleDiff(this.currentAngle, this.targetAngle);
      const factor = 1 - Math.exp(-COMPASS.SPRING_DAMPING * dt);
      this.currentAngle = normalizeAngleDeg(this.currentAngle + diff * factor);

      const tickStep = Math.floor(this.currentAngle / 15);
      if (tickStep !== this.lastTickStep) {
        this.lastTickStep = tickStep;
        if (typeof onTick === "function") onTick();
      }
    }

    hitTest(px, py) {
      const dx = px - this.x;
      const dy = py - this.y;
      return dx * dx + dy * dy <= (this.radius + 26) * (this.radius + 26);
    }

    pointerAngleDeg(px, py) {
      return normalizeAngleDeg((Math.atan2(py - this.y, px - this.x) * 180) / Math.PI + 90);
    }

    getBearingText() {
      const rounded = Math.round(normalizeAngleDeg(this.targetAngle)) % 360;
      const padded = String(rounded).padStart(3, "0");
      return `${padded}° ${cardinalLabel(rounded)}`;
    }
  }

  class AbacusEntity {
    constructor() {
      this.x = ABACUS.CENTER_X;
      this.y = ABACUS.CENTER_Y;
      this.width = ABACUS.WIDTH;
      this.height = ABACUS.HEIGHT;
      this.rodCount = ABACUS.RODS;
      this.earthCount = ABACUS.EARTH_BEADS;
      this.beadRx = ABACUS.BEAD_RADIUS_X;
      this.beadRy = ABACUS.BEAD_RADIUS_Y;

      this.left = this.x - this.width / 2;
      this.top = this.y - this.height / 2;
      this.beamY = this.top + 178;
      this.innerPadX = 148;
      this.rodSpacing = (this.width - this.innerPadX * 2) / (this.rodCount - 1);

      this.placeLabels = ["10,000", "1,000", "100", "10", "1"];
      this.hoverBead = null; // { rodIndex, isHeaven, earthIndex }
      this.hoverStep = null; // { rodIndex, delta }
      this.dragState = null; // Active bead drag state for mouse & touch

      this.rods = [];
      for (let i = 0; i < this.rodCount; i++) {
        this.rods.push({
          index: i,
          x: this.left + this.innerPadX + i * this.rodSpacing,
          label: this.placeLabels[i] || "",
          heavenActive: false,
          earthActiveCount: 0, // 0..4 beads pushed up against beam
          heavenPos: 0, // animated 0..1
          earthPos: new Array(this.earthCount).fill(0) // animated 0..1
        });
      }
    }

    reset() {
      this.dragState = null;
      this.rods.forEach((rod) => {
        rod.heavenActive = false;
        rod.earthActiveCount = 0;
      });
    }

    getRodDigit(rod) {
      return MathEngine ? MathEngine.beadStateToDigit(rod) : (rod.heavenActive ? 5 : 0) + rod.earthActiveCount;
    }

    setRodDigit(rodIndex, value) {
      const rod = this.rods[rodIndex];
      if (!rod) return;
      const beadState = MathEngine
        ? MathEngine.digitToBeadState(value)
        : {
            heavenActive: ((value % 10) + 10) % 10 >= 5,
            earthActiveCount: ((value % 10) + 10) % 10 % 5
          };
      rod.heavenActive = beadState.heavenActive;
      rod.earthActiveCount = beadState.earthActiveCount;
    }

    incrementRod(rodIndex) {
      const rod = this.rods[rodIndex];
      if (!rod) return false;
      this.setRodDigit(rodIndex, this.getRodDigit(rod) + 1);
      return rod.heavenActive;
    }

    getValue() {
      if (MathEngine) {
        return MathEngine.computeFromRods(this.rods).total;
      }
      let total = 0;
      for (let i = 0; i < this.rods.length; i++) {
        total = total * 10 + this.getRodDigit(this.rods[i]);
      }
      return total;
    }

    setValue(value) {
      if (MathEngine) {
        const states = MathEngine.decomposeToBeads(value, this.rodCount);
        for (let i = 0; i < this.rodCount; i++) {
          this.rods[i].heavenActive = states[i].heavenActive;
          this.rods[i].earthActiveCount = states[i].earthActiveCount;
        }
        return;
      }
      let v = Math.max(0, Math.min(99999, Math.floor(Number(value) || 0)));
      for (let i = this.rods.length - 1; i >= 0; i--) {
        this.setRodDigit(i, v % 10);
        v = Math.floor(v / 10);
      }
    }

    addValue(delta) {
      if (!MathEngine) {
        this.setValue(this.getValue() + delta);
        return { result: this.getValue(), carries: [], overflow: false };
      }
      const res = MathEngine.add(this.getValue(), delta, this.rodCount);
      this.setValue(res.result);
      return res;
    }

    subtractValue(delta) {
      if (!MathEngine) {
        this.setValue(Math.max(0, this.getValue() - delta));
        return { result: this.getValue(), borrows: [], underflow: false };
      }
      const res = MathEngine.subtract(this.getValue(), delta, this.rodCount);
      this.setValue(res.result);
      return res;
    }

    validateAgainst(targetValue) {
      if (!MathEngine) {
        const actual = this.getValue();
        return {
          isExactMatch: actual === targetValue,
          actualValue: actual,
          targetValue: targetValue,
          difference: targetValue - actual,
          columnMatches: this.rods.map(() => actual === targetValue),
          hint: actual === targetValue ? "Exact match!" : ""
        };
      }
      return MathEngine.validateAnswer(this.rods, targetValue);
    }

    getFormattedValue() {
      return String(this.getValue()).padStart(this.rodCount, "0");
    }

    getHeavenBeadY(rod, activeProgress) {
      const restY = this.top + 66;
      const activeY = this.beamY - 52;
      return restY + (activeY - restY) * activeProgress;
    }

    getEarthBeadY(earthIndex, activeProgress) {
      const step = this.beadRy * 2 + 8;
      const activeY = this.beamY + 56 + earthIndex * step;
      const restY = this.top + this.height - 54 - (this.earthCount - 1 - earthIndex) * step;
      return restY + (activeY - restY) * activeProgress;
    }

    update(dt) {
      const speed = 1 - Math.exp(-20 * dt);
      const drag = this.dragState;

      for (let r = 0; r < this.rods.length; r++) {
        const rod = this.rods[r];
        const draggingThisHeaven = drag && drag.rodIndex === r && drag.isHeaven;
        if (!draggingThisHeaven) {
          const targetH = rod.heavenActive ? 1 : 0;
          rod.heavenPos += (targetH - rod.heavenPos) * speed;
        }

        for (let b = 0; b < this.earthCount; b++) {
          const inDraggedGroup = drag && !drag.isHeaven && drag.rodIndex === r && drag.groupIndices.includes(b);
          if (!inDraggedGroup) {
            const targetE = b < rod.earthActiveCount ? 1 : 0;
            rod.earthPos[b] += (targetE - rod.earthPos[b]) * speed;
          }
        }
      }
    }

    startBeadDrag(hit, pointerY, pointerId) {
      if (!hit) return null;
      const rod = this.rods[hit.rodIndex];
      if (!rod) return null;

      if (hit.isHeaven) {
        const startProgress = rod.heavenPos;
        const restY = this.getHeavenBeadY(rod, 0);
        const activeY = this.getHeavenBeadY(rod, 1);
        this.dragState = {
          pointerId: pointerId,
          rodIndex: hit.rodIndex,
          isHeaven: true,
          earthIndex: -1,
          groupIndices: [],
          startY: pointerY,
          startProgress: startProgress,
          currentProgress: startProgress,
          travelY: activeY - restY, // positive (downward = active)
          moved: false,
          initialActive: rod.heavenActive
        };
        return this.dragState;
      }

      const idx = hit.earthIndex;
      const isCurrentlyActive = idx < rod.earthActiveCount;
      // Moving upward activates the bead + inactive beads above it;
      // Moving downward deactivates the bead + active beads below it.
      const groupIndices = [];
      if (isCurrentlyActive) {
        for (let b = idx; b < rod.earthActiveCount; b++) {
          groupIndices.push(b);
        }
      } else {
        for (let b = rod.earthActiveCount; b <= idx; b++) {
          groupIndices.push(b);
        }
      }

      const restY = this.getEarthBeadY(idx, 0);
      const activeY = this.getEarthBeadY(idx, 1);
      const startProgress = rod.earthPos[idx];

      this.dragState = {
        pointerId: pointerId,
        rodIndex: hit.rodIndex,
        isHeaven: false,
        earthIndex: idx,
        groupIndices: groupIndices,
        startY: pointerY,
        startProgress: startProgress,
        currentProgress: startProgress,
        travelY: activeY - restY, // negative (upward = active)
        moved: false,
        initialActive: isCurrentlyActive
      };
      return this.dragState;
    }

    updateBeadDrag(pointerY) {
      const drag = this.dragState;
      if (!drag) return { changed: false, isHeaven: false };

      const rod = this.rods[drag.rodIndex];
      if (!rod) return { changed: false, isHeaven: false };

      const deltaY = pointerY - drag.startY;
      if (Math.abs(deltaY) > 6) {
        drag.moved = true;
      }

      const travel = drag.travelY || 1;
      const nextProgress = Math.max(0, Math.min(1, drag.startProgress + deltaY / travel));
      drag.currentProgress = nextProgress;

      let changed = false;

      if (drag.isHeaven) {
        rod.heavenPos = nextProgress;
        const shouldBeActive = nextProgress >= 0.5;
        if (rod.heavenActive !== shouldBeActive) {
          rod.heavenActive = shouldBeActive;
          changed = true;
        }
        return { changed: changed, isHeaven: true };
      }

      // Slide the entire connected group smoothly along the rod
      for (let i = 0; i < drag.groupIndices.length; i++) {
        const bIdx = drag.groupIndices[i];
        rod.earthPos[bIdx] = nextProgress;
      }

      // Update live column value when crossing the halfway point
      const prevCount = rod.earthActiveCount;
      if (nextProgress >= 0.5) {
        // Group is pushed up against the beam -> ensure all beads up to earthIndex are active
        if (drag.initialActive) {
          // If dragging an already-active bead back above 0.5, keep original active group
          const maxIdx = drag.groupIndices[drag.groupIndices.length - 1];
          rod.earthActiveCount = Math.max(rod.earthActiveCount, maxIdx + 1);
        } else {
          rod.earthActiveCount = Math.max(rod.earthActiveCount, drag.earthIndex + 1);
        }
      } else {
        // Group is pulled down away from the beam -> deactivate from earthIndex downward
        rod.earthActiveCount = Math.min(rod.earthActiveCount, drag.earthIndex);
      }

      if (rod.earthActiveCount !== prevCount) {
        changed = true;
      }
      return { changed: changed, isHeaven: false };
    }

    endBeadDrag() {
      const drag = this.dragState;
      if (!drag) return { toggled: false, changed: false, isHeaven: false };

      this.dragState = null;

      // Short click / tap toggles the bead cleanly
      if (!drag.moved) {
        const isHeaven = this.toggleBead({
          rodIndex: drag.rodIndex,
          isHeaven: drag.isHeaven,
          earthIndex: drag.earthIndex
        });
        return { toggled: true, changed: true, isHeaven: Boolean(isHeaven) };
      }

      // Drag already updated state live as it crossed 0.5; spring animation settles position
      return { toggled: false, changed: false, isHeaven: drag.isHeaven };
    }

    cancelBeadDrag() {
      this.dragState = null;
    }

    getMedallionY() {
      return this.top + this.height + 46;
    }

    hitTestStepButton(px, py) {
      const my = this.getMedallionY();
      const offsetX = 52;
      const r = 18;
      for (let i = 0; i < this.rods.length; i++) {
        const rod = this.rods[i];
        const dxMinus = px - (rod.x - offsetX);
        const dy = py - my;
        if (dxMinus * dxMinus + dy * dy <= r * r) {
          return { rodIndex: i, delta: -1 };
        }
        const dxPlus = px - (rod.x + offsetX);
        if (dxPlus * dxPlus + dy * dy <= r * r) {
          return { rodIndex: i, delta: 1 };
        }
      }
      return null;
    }

    stepRod(rodIndex, delta) {
      const rod = this.rods[rodIndex];
      if (!rod) return false;
      this.setRodDigit(rodIndex, this.getRodDigit(rod) + delta);
      return rod.heavenActive;
    }

    hitTestBead(px, py) {
      for (let r = 0; r < this.rods.length; r++) {
        const rod = this.rods[r];
        const hy = this.getHeavenBeadY(rod, rod.heavenPos);
        if (this._insideEllipse(px, py, rod.x, hy, this.beadRx + 8, this.beadRy + 6)) {
          return { rodIndex: r, isHeaven: true, earthIndex: -1 };
        }
        for (let b = 0; b < this.earthCount; b++) {
          const ey = this.getEarthBeadY(b, rod.earthPos[b]);
          if (this._insideEllipse(px, py, rod.x, ey, this.beadRx + 8, this.beadRy + 6)) {
            return { rodIndex: r, isHeaven: false, earthIndex: b };
          }
        }
      }
      return null;
    }

    toggleBead(hit) {
      if (!hit) return null;
      const rod = this.rods[hit.rodIndex];
      if (!rod) return null;

      if (hit.isHeaven) {
        rod.heavenActive = !rod.heavenActive;
        return true;
      }

      const idx = hit.earthIndex;
      if (idx < rod.earthActiveCount) {
        // Clicking an active bead slides it and those below it down
        rod.earthActiveCount = idx;
      } else {
        // Clicking an inactive bead slides it and those above it up
        rod.earthActiveCount = idx + 1;
      }
      return false;
    }

    _insideEllipse(px, py, cx, cy, rx, ry) {
      const dx = (px - cx) / rx;
      const dy = (py - cy) / ry;
      return dx * dx + dy * dy <= 1;
    }
  }

  CompassAbacus.CompassEntity = CompassEntity;
  CompassAbacus.AbacusEntity = AbacusEntity;
})(window);
