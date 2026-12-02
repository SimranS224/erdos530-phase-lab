# Phase Lab — interactive companion to Erdős #530

A self-contained browser visualization of the key random-phase collision lemma
in Edgar Arakelyan's note. It is an explanatory companion, not a proof or peer
review.

It demonstrates three facts from the manuscript:

1. With independent uniform `theta` and `eta`, every distinct pair has collision
   probability `w^2 / m`.
2. Removing the phase makes the probability depend on the selected pair.
3. Substituting the exact `1/(4m)` collision rate at `w=1/2` into the same
   extraction bound moves the optimum from `c=3` and `1/(3 sqrt(3))` to
   `c=3/4` and `2/(3 sqrt(3))`.
4. The occupied-fibre stress test uses the repository's exact conditional
   identity `E[H|theta] = m sum min(gap, 1/(2m))` to compare intervals,
   squares, separated clusters and seeded random sets against both the proved
   pair baseline and the explicitly non-rigorous Poisson reference.

Run locally:

```sh
python3 -m http.server 8771 -d experiments/erdos530/phase-lab
```

Verify the browser math helpers:

```sh
node experiments/erdos530/phase-lab/test.js
```

## Attribution and scope

The 0.385 theorem is due to Dohyun Park. Edgar's note independently rederives it
and proposes extensions, with the prior compression/common-phase work credited
in the manuscript. The interface repeats that attribution and labels the new
extensions as pending expert check.
