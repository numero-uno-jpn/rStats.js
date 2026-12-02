# check134-qnbinom: qnbinom near the largest double (log, in time order)

1.34.0, the check of 2026-12. Bug found by group D (`briefs/check-2026-12/D-done.ja.md`): with prob = 0.04,
`qnbinom(0.5, size)` was NaN for size 7.2e306 to 7.33e306 and Infinity for 7.34e306 to 7.49e306, although the median
(about 24 size) is below the largest double.

## 1. Reproduction (rStats.js, before the fix)

- size 5e306 and 7e306: 1.2000000000000001e308 and 1.68e308 (right). 7.2e306, 7.3e306: NaN. 7.34e306 to 7.49e306:
  Infinity. 7.5e306: Infinity (right: 24 size is beyond the doubles). Both tails alike.
- The NaN is not from the starting value: `pnbinom(y, 7.2e306, { prob: 0.04 })` is NaN from y = 0.999 · 24 size up,
  exactly where size + y passes the largest double. `dnbinomRaw` returns NaN where size + x overflows (deliberate,
  review 55 DIST-008, tested in review55.test.ts), and `pnbinomRaw` beyond 2^53 uses it. So the integer search cannot
  evaluate the distribution function at the answer: any search ends in NaN.
- The Infinity is the starting value: g / -log(1 - prob) is about prob / 2 = 2 % above the quantile and overflows
  first; `quantileRaw` took that as the quantile's overflow (`y0 === Infinity ... return Infinity`).
- A sweep of qnbinom with prob 0.9 to 1e-5 and mu, the mean from 0.5 to 1 times the largest double: NaN for every prob
  wherever size + quantile overflows (prob 0.5, 0.2, 0.04, 0.01, and mu alike), Infinity for prob < 0.05 near the top.
  So the bug is wider than prob 0.04: any size + quantile above the largest double.

## 2. The other discrete quantiles (same sweep)

- qpois: the Cornish-Fisher start cannot overflow (lambda <= MAX, sigma z far below it; a non-finite start falls back
  to lambda) and ppois has no size + x. Infinity only where the answer is beyond the doubles (checked: lambda = MAX
  with an upper tail; lambda = 0.999999 MAX with log p = -1e300 upper, about 1.9e304 above lambda). Not affected.
- qgeom: closed form; r = log u / log q is non-finite only where the answer is beyond the doubles. Not affected.
- qbinom: the support ends at n <= MAX, the start is finite. It gives NaN for `qbinom(0.5, 1e17, 0.3)` up to
  `qbinom(0.5, 9e307, 0.3)` (but not for prob 0.5), because `pbinomRaw` beyond 2^53 returns NaN where n - x is not
  exact (deliberate, rule 7). Not this pattern; not changed.
- qhyper, qsignrank, qwilcox: bounded supports below 2^53 (beyond it NaN by rule 7, or the memory limit). Not affected.

## 3. Design

Rule 3: keep the search; take another path only where it gives no finite answer. The distribution function cannot be
used where size + y overflows (and is NaN there by design), so the other path must not need it:

- NB is infinitely divisible and its cumulant generating function is linear in size. With Y ~ NB(size / k, prob),
  k Y has the same mean and k times the variance. Where the search fails with size >= 2^960, the mean and size are
  both huge (size (1 - prob) = mean prob >= 2^959), so the standard deviation is below 2^-479 of the mean: both
  quantiles are the double at or above the mean, unless a double is within the transition window (for |log p| <= 1e100
  about 1.5e50 standard deviations, i.e. 2^-310 relative, against a spacing of 2^-53). At a double equal to the mean
  both distribution functions are 1/2 within 2^-470, so the decision is the same.
- Deep in a tail (log p of -1e280, for instance) the window is wide and k Y with the same log p is wrong; there
  log P[X <= y] = k log P[Y <= y / k] + O(log size) (Chernoff), so Y takes log p / k.
- k = 4 rather than 2: size / 4 + y / 4 stays finite up to twice the quantile, so the search for Y has room to step
  past its answer.

## 4. Trials

- Probe 1 (before coding, size 4e306 prob 0.5, 3e306 prob 0.04, 1e300 prob 0.3, where the direct search works):
  compared q(log p) with 2 q(log p; size / 2) ("h1") and 2 q(log p / 2; size / 2) ("h2") for log p = -0.7 · 10^k.
  h1 equals the direct result up to k = 270 (1e300 prob 0.3: up to 260) and fails beyond; h2 fails at k = 0
  (4e306 prob 0.5: the mean is a double and log F at it is O(1), so halving log p moves the answer by one double) and
  equals the direct result from k = 1 on. So log p is kept up to |log p| = 1e100 and divided beyond: both are right in
  between by a wide margin.
- Implementation: `quantileRaw` renamed `quantileSearch` (unchanged), and a new `quantileRaw` that calls it and, for a
  non-finite result with size >= 2^960, returns 4 times the search for size / 4 (log p / 4 where log p < -1e100).
  The `y0 === Infinity` early return stays (it is right below size 2^960, and the wrapper redoes it above).
- After the fix: size 7.2e306 to 7.49e306 give 24 size within one double; 7.5e306 Infinity.
- Exact check: the mean size (1 - prob) / prob in BigInt rationals and the smallest double at or above it. The two
  remaining Infinity results of the sweep (size 7.490388061926316e306 prob 0.04, 1.8158516513760765e306 prob 0.01)
  have an exact mean above the largest double (the mean printed as 1.7976931348623155e308 had been rounded): right.
- Random sweep: 516 parameter sets (prob log-uniform from 1e-6 to 1 or uniform), mean 0.9 to 1.01 times the largest
  double, p in {1e-300, 1e-10, 0.3, 0.5, 0.7, 1 - 1e-10}, both tails: 3096 calls, all equal to the double at or above
  the exact mean (228 of them Infinity); mu parametrisation within one double of mu. 2.5 s.
- Deep tails in the overflowing range (size 7.3e306 prob 0.04, 1.7e308 prob 0.5, 1e292 prob 9e-17, log p from -1e-300
  to -1e305, both tails): equal to 16 times the search for size / 16 (log p / 16 beyond 1e100) everywhere, and equal to
  the double above the mean up to |log p| = 1e200.
- First version of the tests failed in two places, both in the test: prob 0.5 makes the mean a double (the "mean is not
  a double" assertion, the rule needs another p there), and with mu the mean is mu up to the rounding of
  size / (size + mu) in double-double (1e-32 relative, far above the standard deviation): mu or the double above it.
  Replaced prob 0.5 by 0.4 / 0.45 / 0.55 and checked mu as "mu or the next double". Also a test size whose mean
  passed the largest double was in the "pnbinom can be evaluated" list (2e306 prob 0.01); replaced by 1.75e306.
- test/issue236.test.ts expected the median of NB(1e308, mu 1e308) to be NaN "as qnbinom"; it is now 1e308 (the mean is
  a double, P[X <= 1e308] = 1/2 within 1e-150). Expectation updated.
- Timing of the new path where the answer is Infinity (it now runs a second search): about 2.8 ms per call.

## 5. R (experiments/check134-qnbinom.R, output .txt)

R 4.6.2 (amd64 image): `qnbinom(0.5, size, prob = 0.04)` is NaN for every size from 5e306 to 7.5e306 (also 5e306
and 7e306, where rStats.js was already finite), both tails; `qnbinom(0.5, 1.4e308, prob = 0.45)`,
`qnbinom(0.5, 7.3e306, mu = 24 * 7.3e306)` and `qnbinom(0.5, 1e308, mu = 1e308)` are NaN with "NaNs produced";
`qnbinom(0.5, 1.2e308, prob = 0.55)` is 9.8181818181818176e307 (the same as rStats.js). `pnbinom(1.752e308, 7.3e306,
prob = 0.04)` is NaN (as rStats.js), `pnbinom(1.68e308, 7e306, prob = 0.04)` 0.5. So rStats.js now differs from R
in the range 7.2e306 to 7.49e306 (and already did at 5e306 to 7.1e306, which the differences database does not
record yet).
