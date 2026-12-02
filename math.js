(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PhaseLabMath = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function mod(value, modulus) {
    return ((value % modulus) + modulus) % modulus;
  }

  function stateFor(a, m, w, theta, eta) {
    const x = a * m * theta + eta;
    const floor = Math.floor(x);
    const fractional = x - floor;
    return {
      a,
      x,
      floor,
      fractional,
      retained: fractional < w,
      label: mod(floor, m),
    };
  }

  function collides(a, b, m, w, theta, eta) {
    const left = stateFor(a, m, w, theta, eta);
    const right = stateFor(b, m, w, theta, eta);
    return left.retained && right.retained && left.label === right.label;
  }

  function mulberry32(seed) {
    let value = seed >>> 0;
    return function () {
      value += 0x6d2b79f5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function estimatePair(a, b, m, w, samples, withPhase, seed) {
    const random = mulberry32(seed || 530);
    let count = 0;
    for (let i = 0; i < samples; i += 1) {
      const theta = random();
      const eta = withPhase ? random() : 0;
      if (collides(a, b, m, w, theta, eta)) count += 1;
    }
    const probability = count / samples;
    const standardError = Math.sqrt(Math.max(probability * (1 - probability), 0) / samples);
    return { count, samples, probability, standardError };
  }

  function phasedPrediction(m, w) {
    return (w * w) / m;
  }

  function coefficient(c, phased) {
    if (!(c > 0)) return NaN;
    const collisionTerm = phased ? 1 / (8 * Math.pow(c, 1.5)) : 1 / (2 * Math.pow(c, 1.5));
    return 1 / (2 * Math.sqrt(c)) - collisionTerm;
  }

  function optimum(phased) {
    return phased
      ? { c: 3 / 4, value: 2 / (3 * Math.sqrt(3)) }
      : { c: 3, value: 1 / (3 * Math.sqrt(3)) };
  }

  function snapshot(values, m, w, theta, eta) {
    return values.map((a) => stateFor(a, m, w, theta, eta));
  }

  function conditionalOccupancy(values, m, theta) {
    if (!values.length) return 0;
    const points = values.map((a) => mod(a * theta, 1)).sort((a, b) => a - b);
    const h = 1 / (2 * m);
    let covered = 0;
    for (let i = 0; i < points.length; i += 1) {
      const next = i + 1 < points.length ? points[i + 1] : points[0] + 1;
      covered += Math.min(next - points[i], h);
    }
    return m * covered;
  }

  function estimateOccupancy(values, m, samples, seed) {
    const random = mulberry32(seed || 530);
    let sum = 0;
    let sumSquares = 0;
    for (let i = 0; i < samples; i += 1) {
      const value = conditionalOccupancy(values, m, random());
      sum += value;
      sumSquares += value * value;
    }
    const mean = sum / samples;
    const variance = Math.max(0, sumSquares / samples - mean * mean);
    return { mean, standardError: Math.sqrt(variance / samples), samples };
  }

  function occupancyProxy(occupancy, m, n) {
    return occupancy / Math.sqrt(m * n);
  }

  function poissonProxy(c) {
    return Math.sqrt(c) * (1 - Math.exp(-1 / (2 * c)));
  }

  return { mod, stateFor, collides, estimatePair, phasedPrediction, coefficient, optimum, snapshot,
    conditionalOccupancy, estimateOccupancy, occupancyProxy, poissonProxy };
});
