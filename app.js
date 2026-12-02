"use strict";

const M = window.PhaseLabMath;
const $ = (id) => document.getElementById(id);
const values = [0, 1, 3, 7];

function readInputs() {
  const a = Number.parseInt($("aInput").value, 10);
  const b = Number.parseInt($("bInput").value, 10);
  const m = Math.max(1, Number.parseInt($("mInput").value, 10));
  const w = Math.min(0.5, Math.max(0.01, Number.parseFloat($("wInput").value)));
  const samples = Number.parseInt($("samplesInput").value, 10);
  return { a, b, m, w, samples };
}

function percent(value) {
  return `${(100 * value).toFixed(value < 0.001 ? 4 : 3)}%`;
}

function runExperiment() {
  const { a, b, m, w, samples } = readInputs();
  if (a === b) {
    $("experimentNote").textContent = "Choose two distinct points: the lemma is about distinct pairs.";
    return;
  }
  const phase = M.estimatePair(a, b, m, w, samples, true, 530);
  const plain = M.estimatePair(a, b, m, w, samples, false, 530);
  const expected = M.phasedPrediction(m, w);
  $("phaseEstimate").textContent = percent(phase.probability);
  $("phaseExpected").textContent = `prediction ${percent(expected)} · ±${percent(2 * phase.standardError)}`;
  $("plainEstimate").textContent = percent(plain.probability);
  $("biasRatio").textContent = phase.probability ? `${(plain.probability / phase.probability).toFixed(2)}×` : "—";
  const sigma = phase.standardError ? Math.abs(phase.probability - expected) / phase.standardError : 0;
  $("experimentNote").innerHTML = `The phased estimate is <strong>${sigma.toFixed(2)} standard errors</strong> from <code>w²/m</code>. Change the pair: the blue prediction stays fixed, while the orange estimate can move because <code>η = 0</code> singles out special points and additive patterns.`;
  updateSnapshot();
}

function updateSnapshot() {
  const { m, w } = readInputs();
  const theta = Number.parseFloat($("thetaSlider").value);
  const eta = Number.parseFloat($("etaSlider").value);
  $("thetaOutput").value = theta.toFixed(3);
  $("etaOutput").value = eta.toFixed(3);
  const cards = M.snapshot(values, m, w, theta, eta);
  const retainedLabelCounts = {};
  cards.filter((x) => x.retained).forEach((x) => { retainedLabelCounts[x.label] = (retainedLabelCounts[x.label] || 0) + 1; });
  $("fibreStrip").innerHTML = cards.map((x) => {
    const classes = ["point-card", x.retained ? "retained" : "rejected", retainedLabelCounts[x.label] > 1 && x.retained ? "collision" : ""].join(" ");
    return `<article class="${classes}"><strong>a = ${x.a}</strong><dl><dt>{xₐ}</dt><dd>${x.fractional.toFixed(3)}</dd><dt>label</dt><dd>${x.label}</dd><dt>status</dt><dd>${x.retained ? "keep" : "drop"}</dd></dl></article>`;
  }).join("");
}

function drawCurve() {
  const svg = $("curve");
  const width = 900, height = 430;
  const margin = { left: 64, right: 24, top: 26, bottom: 55 };
  const minC = 0.28, maxC = 4.2, minY = 0, maxY = 0.43;
  const x = (c) => margin.left + (c - minC) / (maxC - minC) * (width - margin.left - margin.right);
  const y = (v) => height - margin.bottom - (Math.max(minY, v) - minY) / (maxY - minY) * (height - margin.top - margin.bottom);
  let markup = "";
  [0, .1, .2, .3, .4].forEach((value) => {
    markup += `<line class="gridline" x1="${margin.left}" y1="${y(value)}" x2="${width - margin.right}" y2="${y(value)}"/><text class="svg-label" x="${margin.left - 10}" y="${y(value) + 5}" text-anchor="end">${value.toFixed(1)}</text>`;
  });
  [0.5, 1, 2, 3, 4].forEach((value) => {
    markup += `<line class="gridline" x1="${x(value)}" y1="${margin.top}" x2="${x(value)}" y2="${height - margin.bottom}"/><text class="svg-label" x="${x(value)}" y="${height - 24}" text-anchor="middle">${value}</text>`;
  });
  markup += `<line class="axis" x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}"/><text class="svg-label" x="${width / 2}" y="${height - 4}" text-anchor="middle">c = m / n</text>`;
  function path(phased) {
    const points = [];
    for (let i = 0; i <= 300; i += 1) {
      const c = minC + i / 300 * (maxC - minC);
      points.push(`${i ? "L" : "M"}${x(c).toFixed(2)},${y(Math.max(0, M.coefficient(c, phased))).toFixed(2)}`);
    }
    return points.join(" ");
  }
  markup += `<path class="curve-phased" d="${path(true)}"/><path class="curve-old" d="${path(false)}"/>`;
  const p = M.optimum(true), old = M.optimum(false);
  markup += `<circle class="optimum-dot" fill="#2357ff" cx="${x(p.c)}" cy="${y(p.value)}" r="8"/><text class="svg-label" x="${x(p.c) + 13}" y="${y(p.value) - 12}">c = 3/4</text>`;
  markup += `<circle class="optimum-dot" fill="#ff6b35" cx="${x(old.c)}" cy="${y(old.value)}" r="8"/><text class="svg-label" x="${x(old.c) + 13}" y="${y(old.value) - 12}">c = 3</text>`;
  svg.innerHTML = markup;
}

function buildFamily(kind, n) {
  if (kind === "squares") return Array.from({ length: n }, (_, i) => i * i);
  if (kind === "two-clusters") {
    const half = Math.floor(n / 2);
    return [...Array.from({ length: half }, (_, i) => i), ...Array.from({ length: n - half }, (_, i) => 6 * n + i)];
  }
  if (kind === "random") {
    const random = M.estimatePair ? (() => { let x = 530; return () => { x = (1664525 * x + 1013904223) >>> 0; return x / 4294967296; }; })() : Math.random;
    const pool = new Set();
    while (pool.size < n) pool.add(Math.floor(random() * n * n));
    return Array.from(pool).sort((a, b) => a - b);
  }
  return Array.from({ length: n }, (_, i) => i);
}

function runOccupancy() {
  const family = $("familyInput").value;
  const n = Math.max(12, Math.min(240, Number.parseInt($("nInput").value, 10)));
  const c = Number.parseFloat($("cInput").value);
  const m = Math.max(1, Math.round(c * n));
  const set = buildFamily(family, n);
  const estimate = M.estimateOccupancy(set, m, 12000, 530);
  const actual = M.occupancyProxy(estimate.mean, m, n);
  const pair = Math.max(0, M.coefficient(m / n, true));
  const poisson = M.poissonProxy(m / n);
  $("cOutput").value = c.toFixed(2);
  $("actualProxy").textContent = actual.toFixed(4);
  $("pairProxy").textContent = pair.toFixed(4);
  $("poissonProxy").textContent = poisson.toFixed(4);
  $("actualError").textContent = `± ${(2 * estimate.standardError / Math.sqrt(m * n)).toFixed(4)} · m=${m}`;
  const min = set[0], span = Math.max(1, set[set.length - 1] - min);
  $("setPreview").innerHTML = set.map((value) => `<i title="${value}" style="height:${8 + 82 * (value - min) / span}%"></i>`).join("");
  const lift = actual - pair;
  $("occupancyPrompt").innerHTML = lift > 0.015
    ? `This structure sits <strong>${lift.toFixed(4)}</strong> above the pair guarantee at this modulus. The shareable research question is whether that occupancy surplus can be bounded uniformly for adversarial sets—or converted into a better extraction without assuming independent fibres.`
    : `This structure is close to the pair guarantee at this modulus. Try another family or ratio. A true improvement needs a uniform argument over the worst finite set, not a favorable simulation.`;
}

function copyResult() {
  const { a, b, m, w } = readInputs();
  const text = `A tiny interactive companion to Edgar Arakelyan’s Erdős #530 note: adding one random phase makes every distinct pair collide with the same exact probability w²/m. For (a,a′)=(${a},${b}), m=${m}, w=${w}, the prediction is ${percent(M.phasedPrediction(m, w))}. The visualization also shows why that sharpens the extraction constant from 1/(3√3) to 2/(3√3).`;
  navigator.clipboard.writeText(text).then(() => { $("copyStatus").textContent = "Copied"; }).catch(() => { $("copyStatus").textContent = "Copy failed"; });
}

$("runButton").addEventListener("click", runExperiment);
["thetaSlider", "etaSlider", "mInput", "wInput"].forEach((id) => $(id).addEventListener("input", updateSnapshot));
$("copyButton").addEventListener("click", copyResult);
$("occupancyButton").addEventListener("click", runOccupancy);
$("cInput").addEventListener("input", () => { $("cOutput").value = Number.parseFloat($("cInput").value).toFixed(2); });
drawCurve();
runExperiment();
runOccupancy();
