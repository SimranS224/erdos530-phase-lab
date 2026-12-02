"use strict";
const assert = require("node:assert/strict");
const M = require("./math.js");

assert.equal(M.mod(-1, 5), 4);
assert.equal(M.stateFor(0, 5, 0.5, 0.3, 0).retained, true);
assert.equal(M.phasedPrediction(5, 0.5), 0.05);
assert.ok(Math.abs(M.optimum(true).value - 0.3849001794597505) < 1e-14);
assert.ok(Math.abs(M.optimum(false).value - 0.19245008972987526) < 1e-14);
assert.ok(Math.abs(M.coefficient(0.75, true) - M.optimum(true).value) < 1e-14);
assert.ok(Math.abs(M.coefficient(3, false) - M.optimum(false).value) < 1e-14);

for (const pair of [[0, 1], [1, 3], [3, 7], [-4, 4]]) {
  const result = M.estimatePair(pair[0], pair[1], 5, 0.5, 1_000_000, true, 530 + pair[0] * 13 + pair[1]);
  const expected = M.phasedPrediction(5, 0.5);
  assert.ok(Math.abs(result.probability - expected) < 5 * result.standardError,
    `${pair} estimate ${result.probability} differs from ${expected}`);
}

const special = M.estimatePair(0, 1, 5, 0.5, 1_000_000, false, 530);
assert.ok(Math.abs(special.probability - 0.1) < 5 * special.standardError);
assert.equal(M.conditionalOccupancy([7], 5, 0.123), 0.5);
const occupancy = M.estimateOccupancy(Array.from({ length: 32 }, (_, i) => i), 24, 20_000, 530);
assert.ok(occupancy.mean <= 16 + 1e-12);
assert.ok(occupancy.mean <= 24 + 1e-12);
assert.ok(M.occupancyProxy(occupancy.mean, 24, 32) >= M.coefficient(24 / 32, true) - 0.03);
console.log("phase-lab checks passed");
