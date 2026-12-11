# 1.44.0: pbeta at b = 1.4 (the log of the experiments)

## 2026-12-11: the defect found in wp.rmanova, its cause and the fix (an agent, in the worktree pbeta144)

Starting point (experiments/ssize144-log.md, stage 2 item 4): wp.rmanova's powers at df1 = 2.8 were 2.6e-11 and
1.5e-10 from the accurate value; rStats.js's pbeta(x, a, 1.4) was off by about 7e-11 relative (b = 1.5 accurate), so
its central qf and noncentral pf too. R and mpmath (40 digits) agreed. Branch dev/pbeta-1.44 from dev/ssize-1.44
(49e96cab). References below: mpmath 1.4.1 at 50-60 digits, the positive-term series of 1 - I_x(a, b) = I_y(b, a)
in the frame of the small parameter (as scripts/mpmath/smallb.py), recomputed with 60 + |log10 L| digits where the
lower tail L is the difference from 1.

Probes, in order:

1. pbeta(x, 25.9, b) at the x of the case (x = 51.8/(2.8 q + 51.8), q = R's qf(0.05, 2.8, 51.8, upper)) for
   b = 1.3 ... 3.4: only b = 1.4 is off (lower tail -6.8e-11, upper 3.6e-12); 1.35, 1.45, 1.5 are within 1e-15.
2. b around 1.4: 1.399 and 1.401 are right, 1.3999999, 1.4 ± 1 ulp and 1.4000001 are off by the same -6.811e-11.
   A constant error in a narrow band of b looked like a switch, not a loss of digits. Other a: the error is 4.6e-10
   at a = 15, 7.5e-11 at 25, 9e-12 (of a lower tail of 2e-6) at a = 100. x from 0.75 to 0.99 also off.
3. The dispatch: a = 25.9 >= 15 and b = 1.4 <= 40, so the expansion for large a (src/special/incbetLargeA.ts) on
   its J side (u = 3.7 above the median of Gamma(1.4, 1)). betaIncLargeA called directly gives the same wrong value.
   lbeta and lgamma at b = 1.4 are right (against mpmath).
4. Hypothesis: stirlerr(1.4) (Loader's exponent) off. Wrong: stirlerr agrees with mpmath to 1e-17 at 1.399 to 1.401.
5. Hypothesis: the stopping tests of the sum Σ p_n J_n are fooled by a coefficient p_n that vanishes at b = 1.4
   (p_2 = c (5c - 2)/360 with c = b - 1 is 0 at c = 2/5). An instrumented copy of the module (in /tmp) printed the
   terms: at b = 1.4 they are 0.293, 1.74e-4, 0 and the sum stopped on "term <= EPS sum" at n = 2; at b = 1.3999,
   0.293, 1.74e-4, -1.6e-11 and the next term 2.0e-11 is larger, so it stopped on "the terms grow" at n = 3; at
   b = 1.399 it ran to n = 6 (terms -1.6e-10, 2.0e-11, -3.2e-14, ...). The term after the zero, p_3 J_3 = 2.0e-11 of
   a sum of 0.293, is the error. Confirmed.
6. The other zeros: experiments/pbeta144-pn-zeros.py (p_n as exact polynomials in b, n <= 30, b in (0, 40]) lists
   the real zeros: p_2 at 1.4, p_4 at 1.8, p_6 at 1.98899, p_7 at 2.0008 and 2.53111, p_9 at 2.87878, p_12 at
   3.64755, ..., and from n = 7 on zeros next to every integer from 2 (where (sinh(w)/w)^(b-1) is entire and the p_n
   are tiny anyway). None below b = 1 other than b = 1 itself (all p_n = 0), so pt (b = 1/2) is not affected.
7. Extent before the fix (pbeta, both tails and logs, a from 15 to 1e4, u from 0.15 to 40 times the median, b on each
   zero and at offsets 1e-9 to 1e-2). A first pass gave errors of 1 at b >= 3.6 with u = 40 x median: the reference,
   not pbeta (L = 1 - U at 60 digits for L below 1e-60); with the digits raised they were within 1e-15. Then:
   b = 1.4 and 1.8 only, on the J side only (the H side, u below the median, is within 1.7e-15 everywhere: its
   omitted terms carry 1/(b)_(2n) and stay below an ulp). The error grows with l = -log x (y = 1 - x): at b = 1.4,
   2.8e-10 (y = 0.1) and 1.3e-9 (y = 0.2) at a = 15, 2.8e-10 at a = 30, y = 0.2, 1.1e-10 at a = 100, 8e-11 at
   a = 300 and 1000, y = 0.2; 6.6e-14 at a = 100, y = 0.05; below 1e-15 at y = 0.01. At b = 1.8 up to 3.8e-14
   (a = 15, y = 0.2). The zeros of p_6 and beyond cost nothing measurable (the terms there are below EPS already).
   The fixture below adds y = 0.25: 3.0e-9 at a = 15, b = 1.4.
8. Is the "terms grow" test ever reached by a decreasing series? An instrumented scan of 7311 J-side cases (a from 15
   to 1e5, b = k/10 + 0.0123 up to 40, u from 0.3 to 10 times the median) stopped on it 0 times: in the region of the
   expansion (b + 2n)/(2 pi T) stays below about 0.7 for n <= 30, so the series does not turn divergent there.

Cause: both stopping tests took one term as the size of the rest, and near a zero of p_n that term is far below its
neighbours. "|t_n| <= EPS sum" (EPS = 2^-56) stopped at the zero itself; "|t_n| > |t_(n-1)|" stopped one term after it
(the term after the zero is larger than the one at the zero). Either way p_(n+1) J_(n+1) and the rest were dropped.
The H side chose its number of terms N by the first n with |p_n| (l/2)^(2n) <= EPS, the same single-coefficient test.

Fix (src/special/incbetLargeA.ts, the published formulas only):

- J side: a term below EPS sum ends the sum only when the next term is below EPS sum too; that next term is then not
  added, so wherever the terms simply decrease the sum is the same, term for term, as before. The growth test compares
  with the larger of the last two terms (past a zero the term is larger than the one at the zero but not than the one
  before it; a divergent series would exceed both).
- H side: N stops where |p_n| (l/2)^(2n) and |p_(n+1)| (l/2)^(2n+2) are both below EPS (one coefficient of lookahead,
  computed only when the first test passes). Defensive: no measured error on this side.

After the fix:

- The probes of 7 and 8 again: worst error 1.4e-15 (J side), 1.7e-15 (H side), 6.3e-16 (the a, y scan).
- Bits elsewhere: the old and new betaIncLargeA on 705556 random cases (both tails, log and linear; a from 15 to
  1.5e7, b integer, half-integer, continuous and on a 0.1 grid, u from 0.01 to 10 times max(b, 1)): 456 differ, all
  at b = 1.4 (392) and b = 1.8 (64), the defect itself. The H-side probes are bit-identical.
- Width of the band (old against new, b = b0 ± 10^e, e from -12 to -2): b0 = 1.4, a = 15, y = 0.25: 2.9e-9 within
  3.2e-4 of 1.4; a = 100, y = 0.1: 1.8e-12 within 1.8e-5; a = 15, y = 0.05 and a = 1000, y = 0.01: unchanged.
  b0 = 1.8, a = 15, y = 0.25: 3.7e-14 within 5.6e-4. The zeros of p_6 and p_7: unchanged.
- qf(0.05, 2.8, 51.8, upper): old 2.844635062668552 (2.1e-11), new 2.8446350627295303 (R 2.844635062729532);
  pf(.., ncp = 1.75, upper) at it: old 0.1673209767674051, new 0.16732097676302854 (the Poisson mixture
  0.16732097676302821, 2e-15). qf(0.01, ...): old 4.313520058885246, new 4.3135200591370975 (R 4.3135200591370992).

Regression cases: oracle/pbetaPnZeros.R (fixtures pbetaPnZeros, 1440 cases, and pfPnZeros, 128 cases; a reference
for every case from ref_betainc at 256 bits and more, test/beta.test.ts at 1e-14). b on 7/5 and 9/5 and at offsets
0, -1e-6, 5e-5, ±2e-4, ±1e-3 (inside and outside the band), the zeros of p_6 and p_7, controls 1.5 and 1.75; a = 15,
25.9, 100, 1000; 1 - x = 0.01 (the H side for a = 15 and 25.9) to 0.25; pf with df1 = 2.8, 3.6, df2 = 30, 51.8,
200, and R's qf(0.05) and qf(0.01) at df 2.8 and 51.8. Before the fix: largest errors 3.0e-9 (pbeta) and 1.8e-9 (pf),
281 and 70 cases changed by the fix; after: 1.3e-15 and 8.4e-16. R is within 4.5e-14 of the references there (90
pbeta cases beyond 1e-14, among them the controls b = 1.5 and 1.75: R's own accuracy, not this defect), so those
cases pass by the references. The exception for wp.rmanova's cases 4721 and 4723 (1e-9) in test/ssize144.test.ts is
removed; they pass at 1e-12.

Tests:

- Node 24, the full suite: 9 failures, all outside this change and already failing on dev/ssize-1.44 (1.44.0's stage 4
  is not done: demo, formatAll, fuzzCoverage x5, rIndexDoc for the new functions), after test/thresholds.test.ts's
  line anchor in incbetLargeA.ts moved from :226 to :242 (the first run failed there).
- Node 22, the full suite: the same 8 plus the 4 known of test/precleanroomBits.test.ts.
- Which existing results changed: the full suite again with a temporary copy of the module that also replays the old
  stopping rules and logs every input where the sum (J side) or N (H side) differs (reverted afterwards): 553 calls,
  all on the J side, all at b = 1.4 and 1.8 or the offsets of the new fixtures (the new fixtures and wp.rmanova's
  df1 = 2.8 cases of test/ssize144.test.ts); no H side change and no other b anywhere in the suite.
- Linux x86_64 (Docker, Node 22.23.5, scripts/linux-test.sh): test/beta, nbeta, nbinom, audit, audit_q,
  distributionProperties, fuzz1351-distributions-dpq, thresholds and ssize144: 9 files passed (407 tests, 34 skipped).
