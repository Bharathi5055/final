/**
 * Compass Abacus — Mathematical Engine
 * Provides exact place-value bead mapping, multi-column addition/subtraction
 * with carry/borrow tracking, safe expression evaluation, and automatic
 * answer validation tied directly to physical bead positions.
 */
(function (root) {
  "use strict";

  const CompassAbacus = (root.CompassAbacus = root.CompassAbacus || {});

  const DEFAULT_RODS = 5;
  const MAX_VALUE = Math.pow(10, DEFAULT_RODS) - 1; // 99999

  function placeValueForIndex(rodIndex, rodCount) {
    const count = rodCount || DEFAULT_RODS;
    return Math.pow(10, count - 1 - rodIndex);
  }

  function clampValue(value, rodCount) {
    const max = Math.pow(10, rodCount || DEFAULT_RODS) - 1;
    const n = Math.floor(Number(value) || 0);
    return Math.max(0, Math.min(max, n));
  }

  /**
   * Convert a single decimal digit (0..9) to its exact soroban bead state.
   */
  function digitToBeadState(digit) {
    const d = ((Math.floor(Number(digit) || 0) % 10) + 10) % 10;
    return {
      heavenActive: d >= 5,
      earthActiveCount: d % 5
    };
  }

  /**
   * Convert a soroban rod's physical bead state to its exact decimal digit (0..9).
   */
  function beadStateToDigit(rod) {
    if (!rod) return 0;
    const heaven = rod.heavenActive ? 5 : 0;
    const earth = Math.max(0, Math.min(4, Math.floor(Number(rod.earthActiveCount) || 0)));
    return heaven + earth;
  }

  /**
   * Compute total numeric value and per-column breakdown strictly from bead positions.
   */
  function computeFromRods(rods) {
    const count = rods.length;
    let total = 0;
    const columns = [];

    for (let i = 0; i < count; i++) {
      const rod = rods[i];
      const placeValue = placeValueForIndex(i, count);
      const digit = beadStateToDigit(rod);
      const contribution = digit * placeValue;
      total += contribution;

      columns.push({
        index: i,
        placeValue: placeValue,
        digit: digit,
        heavenValue: rod.heavenActive ? 5 : 0,
        earthValue: Math.max(0, Math.min(4, Math.floor(Number(rod.earthActiveCount) || 0))),
        contribution: contribution
      });
    }

    return {
      total: total,
      formatted: String(total).padStart(count, "0"),
      columns: columns
    };
  }

  /**
   * Decompose an integer into exact soroban bead states across all columns.
   */
  function decomposeToBeads(value, rodCount) {
    const count = rodCount || DEFAULT_RODS;
    const safe = clampValue(value, count);
    const states = new Array(count);
    let rem = safe;

    for (let i = count - 1; i >= 0; i--) {
      const digit = rem % 10;
      rem = Math.floor(rem / 10);
      states[i] = Object.assign({ digit: digit, placeValue: placeValueForIndex(i, count) }, digitToBeadState(digit));
    }
    return states;
  }

  /**
   * Multi-column addition with explicit carry tracking per column.
   */
  function add(baseValue, delta, rodCount) {
    const count = rodCount || DEFAULT_RODS;
    const max = Math.pow(10, count) - 1;
    const a = Math.max(0, Math.floor(Number(baseValue) || 0));
    const b = Math.max(0, Math.floor(Number(delta) || 0));
    const rawSum = a + b;
    const overflow = rawSum > max;
    const result = Math.min(max, rawSum);

    const carries = new Array(count).fill(false);
    let carry = 0;
    let ra = a;
    let rb = b;
    for (let i = count - 1; i >= 0; i--) {
      const sumDigit = (ra % 10) + (rb % 10) + carry;
      if (sumDigit >= 10) {
        carries[i] = true;
        carry = 1;
      } else {
        carry = 0;
      }
      ra = Math.floor(ra / 10);
      rb = Math.floor(rb / 10);
    }

    return {
      operation: "add",
      a: a,
      b: b,
      result: result,
      overflow: overflow,
      carries: carries,
      beadStates: decomposeToBeads(result, count)
    };
  }

  /**
   * Multi-column subtraction with explicit borrow tracking per column.
   */
  function subtract(baseValue, delta, rodCount) {
    const count = rodCount || DEFAULT_RODS;
    const a = Math.max(0, Math.floor(Number(baseValue) || 0));
    const b = Math.max(0, Math.floor(Number(delta) || 0));
    const rawDiff = a - b;
    const underflow = rawDiff < 0;
    const result = Math.max(0, rawDiff);

    const borrows = new Array(count).fill(false);
    let borrow = 0;
    let ra = a;
    let rb = b;
    for (let i = count - 1; i >= 0; i--) {
      const diffDigit = (ra % 10) - (rb % 10) - borrow;
      if (diffDigit < 0) {
        borrows[i] = true;
        borrow = 1;
      } else {
        borrow = 0;
      }
      ra = Math.floor(ra / 10);
      rb = Math.floor(rb / 10);
    }

    return {
      operation: "subtract",
      a: a,
      b: b,
      result: result,
      underflow: underflow,
      borrows: borrows,
      beadStates: decomposeToBeads(result, count)
    };
  }

  /**
   * Safe addition & subtraction expression evaluator (no eval).
   * Example: "8765 + 4580 - 1000" -> { value: 12345, valid: true, steps: [...] }
   */
  function evaluateExpression(expr) {
    if (typeof expr !== "string") {
      return { valid: false, value: 0, steps: [], error: "Expression must be text" };
    }
    const cleaned = expr.replace(/,/g, "").replace(/\s+/g, "");
    if (!cleaned || !/^[+-]?\d+([+-]\d+)*$/.test(cleaned)) {
      return { valid: false, value: 0, steps: [], error: "Only integer + and - expressions are supported" };
    }

    const tokens = cleaned.match(/[+-]?\d+/g) || [];
    let running = 0;
    const steps = [];

    for (let i = 0; i < tokens.length; i++) {
      const num = parseInt(tokens[i], 10);
      if (i === 0) {
        running = num;
        steps.push({ op: "start", operand: num, result: running });
      } else if (num >= 0) {
        const res = add(running, num);
        running = res.result;
        steps.push({ op: "+", operand: num, result: running, carries: res.carries, overflow: res.overflow });
      } else {
        const res = subtract(running, Math.abs(num));
        running = res.result;
        steps.push({ op: "-", operand: Math.abs(num), result: running, borrows: res.borrows, underflow: res.underflow });
      }
    }

    return { valid: true, value: running, steps: steps, error: null };
  }

  /**
   * Automatically validate the physical abacus bead positions against a target answer.
   */
  function validateAnswer(rods, targetValue) {
    const count = rods.length;
    const target = clampValue(targetValue, count);
    const actual = computeFromRods(rods);
    const targetBeads = decomposeToBeads(target, count);

    const columnMatches = [];
    let mismatchCount = 0;
    for (let i = 0; i < count; i++) {
      const match = actual.columns[i].digit === targetBeads[i].digit;
      columnMatches.push(match);
      if (!match) mismatchCount += 1;
    }

    const difference = target - actual.total;
    const isExactMatch = difference === 0 && mismatchCount === 0;

    let hint = "Exact match!";
    if (difference > 0) {
      hint = `Add ${difference}`;
    } else if (difference < 0) {
      hint = `Subtract ${Math.abs(difference)}`;
    }

    return {
      isExactMatch: isExactMatch,
      actualValue: actual.total,
      targetValue: target,
      difference: difference,
      columnMatches: columnMatches,
      actualFormatted: actual.formatted,
      targetFormatted: String(target).padStart(count, "0"),
      hint: hint
    };
  }

  /**
   * Verify that an abacus entity's live bead positions match its reported value.
   */
  function verifyBeadConsistency(abacus) {
    const computed = computeFromRods(abacus.rods);
    return {
      consistent: computed.total === abacus.getValue(),
      computedTotal: computed.total,
      reportedTotal: abacus.getValue()
    };
  }

  CompassAbacus.MathEngine = Object.freeze({
    MAX_VALUE: MAX_VALUE,
    placeValueForIndex: placeValueForIndex,
    clampValue: clampValue,
    digitToBeadState: digitToBeadState,
    beadStateToDigit: beadStateToDigit,
    computeFromRods: computeFromRods,
    decomposeToBeads: decomposeToBeads,
    add: add,
    subtract: subtract,
    evaluateExpression: evaluateExpression,
    validateAnswer: validateAnswer,
    verifyBeadConsistency: verifyBeadConsistency
  });
})(window);
