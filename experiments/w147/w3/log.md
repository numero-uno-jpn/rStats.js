# W3 (1.47.0): the UNRESOLVED differences of the randomized comparisons, the log

Branch dev/w147-num (worktree .claude/worktrees/w147num), from 7874444e1. Scratch TypeScript runs with
`experiments/w147/w3/run.sh <file.mts>` (esbuild bundle into $TMPDIR, Node 24); `fx.mts` / `fx.py` read a fuzz1351
experiment's cases as test/helpers/fuzz.ts does. R probes NN-name.R / .txt here, checked with
scripts/r-experiment-check.mjs first. To see the cases of one known difference: its `when` disabled for a moment and
the test run with FUZZ_DUMP=<dir> (the unexpected list).

## num-2: splines of knots about 1e+-300 apart (2026-12-18)

- The predecessor's idea (experiments/check1351-p2-log.md item 28): knotScale also for knot ranges outside
  [2^-100, 2^100]. Done as splineKnotScale (fmm, natural, periodic, hyman; spline and splinefun), k = floor(log2(range)),
  only where the rescaling is exact for every knot (none pushed into the subnormal range). With the old KNOWN disabled:
  22 cases differ from R's recorded values (the 20 of 1.35.1 and two more).
- 01-gen.py writes 01-spline-scaled.R: each case as recorded and on x, xout, xmin, xmax times 2^-k (result back; a
  derivative of order d times 2^(-d k) in steps). c1-spline.mts: 20 of 22 equal to R's rescaled values to 1e-15; 259
  and 309 (third derivatives, k -1014 and -995) NaN where R's are 0: our derivative was brought back by ldexp, whose
  range is +-2046 (0 times an overflowed 2^1521 = NaN); ldexpWide now. A 23rd case (346, R NaN, ours 0) appeared after
  that: R's rescaled value is 0 too.
- R as recorded: NaN or infinities in 11 cases, wrong finite values in the others (the hyman one 2.947e300 at the knot
  whose value is 9.67e299). New D1504 (r-fails); the KNOWN checks each case against R's rescaled values (the test reads
  01-spline-scaled.txt).
- Tests: test/unresolved147.test.ts (new: hyman at 1e300, natural at 2^-700, the third derivative 0, a range inside the
  bounds unchanged). 16 spline/numerics test files pass.
