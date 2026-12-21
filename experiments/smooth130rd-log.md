# 1.30.0 re-derivation (smooth130rd): four items of smooth.spline / loess re-measured without remembered constants

Prefix `smooth130rd`. Clean room as in the common rules: no source of R or of any package was read; no help page was read
in this session; every R number below is the output of exported functions (`sh experiments/rx.sh <name>`, scripts passed
the checker unchanged: smooth130rd-nknots.R, smooth130rd-penalty.R, smooth130rd-margin.R). Python (no scipy) was used
only for post-processing of the JSON (scratch, not kept).

Disclosure: before starting I read `experiments/smooth130-log.md` for the data sets and the API facts, so I knew the earlier
claims. The procedures below were designed so that the claims are not inputs: each unknown is a free parameter or a
free table, estimated from R's output, and the earlier value is compared only at the end of each item.

## Item 3. `.nknots.smspl(n)` (done first because it is pure tabulation)

Procedure: call `.nknots.smspl(n)` for n = 1..6000 (smooth130rd-nknots.R; table in the JSON), and check it against what
smooth.spline actually uses: `fit$fit$nk` of fits with n distinct x and a fixed spar for 22 sizes (4, 5, 10, 30, 49, 50, 51,
60, 100, 150, 199, 200, 201, 400, 799, 800, 801, 1500, 3199, 3200, 3201, 4000). Result: nk = table + 2 in every case
(inner knots = table value, plus the two boundary knots), so the table is what the fit uses.

Derivation from the table alone:
1. table(n) = n for n = 1..49; the first deviation is n = 50 (table 49), then a plateau of 50s etc.
2. Slope structure for n >= 50. Attempt A (failed): is the table piecewise *linear* in n? A feasibility search (the constraint
   v <= a + b n < v + 1 on a segment, b by ternary search of the gap) gives maximal segments of length 20-100 only
   (50-96, 97-122, 123-159, ...): no, not linear on long stretches. Attempt B: is log2(table) piecewise linear (v <= 2^(a + b n) < v + 1)?
   Greedy maximal segments from 50: [50, 202], [203, 812], [813, 3200]: three lines. Moving the other way (earliest start of a
   segment that ends at 800 / 3200): [198, 800] and [788, 3200]. So the breaks lie in [198, 202] and [788, 812].
3. Taking the breaks at 200 and 800 (the only round numbers in those windows, and 50 / 200 / 800 / 3200 are the four-fold
   steps) and the end at 3200, the set of feasible lines on each segment was scanned (slope interval, intercept interval) and the
   value 2^L at the segment ends read off:
   - [50, 200]:   slope 0.0066659..0.0066681 (log2 per n); 2^L(50) in [49.9923, 50.0000], 2^L(200) in [99.9921, 100.0000]
   - [200, 800]:  slope 0.00080904..0.00080930; 2^L(200) in [99.9953, 100.0000], 2^L(800) in [139.99999, 140.0085]
   - [800, 3200]: slope 0.00021439..0.00021441; 2^L(800) in [139.99999, 140.0028], 2^L(3200) in [199.99999, 200.0015]
   The intervals of neighbouring segments overlap at 200 and at 800: continuous piecewise-linear log2, with node values
   50, 100, 140, 200 at n = 50, 200, 800, 3200 (each to better than 1e-4 relative at the best end; all intervals contain these).
4. n > 3200: v - 200 against m = n - 3200 (table: 3201 -> 201, 3300 -> 202, 4000 -> 203, 5000 -> 204, 6000 -> 204). Power form
   v = 200 + floor(c m^p): feasible p in [0.19945, 0.2] on a grid of 5e-5; with c = 1 only p = 0.2 (to the grid). A log form
   200 + floor(c ln m + d) is infeasible for every c in [0, 4] (grid 1e-3). So v = 200 + trunc(m^0.2).
5. Verification on the whole table with a double-precision implementation (python): v = n (n < 50); trunc(2^(L0 + (L1 - L0)
   (n - n0)/(n1 - n0))) with L = log2 of 50, 100, 140, 200 on the three segments (50-199, 200-799, 800-3199); 200 + trunc((n - 3200)^0.2)
   for n >= 3200. **No mismatch for n = 1..6000.** The detail n = 50 -> 49 (and 3200 -> 200 via the power branch) is a floating-point
   effect of 2^log2(50) falling just below 50; the implementation must use exactly this form (log2, linear, 2^, trunc), not a
   rounded interpolation.

Comparison with the earlier claim: **agrees** (same anchors 50/100/140/200 at n = 50/200/800/3200, same exponent 0.2, same
truncation, same table), with the anchors now determined by the data to 1e-4 (relative) at best and the breaks to within
+-2 (200) and +-12 (800), the exact break values chosen as the round numbers (the table is reproduced exactly with them).

## Item 1. The penalty matrix of smooth.spline

Procedure (smooth130rd-penalty.R). B-spline basis: `splineDesign` on R's returned knots `fit$fit$knot` (x scaled to [0, 1]
with fit$fit$min / range) at the unique x; weights `fit$w`, response `fit$yin`. Penalty from the definition: on one knot interval
B'' is linear, B''_i = a_i + s_i (t - t0), so the integral of B''_i B''_j over an interval of length h is
h a_i a_j + (a_i s_j + a_j s_i) h^2/2 + s_i s_j h^3/3. I computed a_i, s_i from `splineDesign(derivs = 2)` at two points per
interval (exact, B'' linear) and gave each of the three terms a free coefficient: Omega = alpha Oaa + beta Oas + gamma Oss
(exact: alpha = beta = 1, gamma = 1; the s s term is "kappa s_i s_j h^3" with kappa = gamma / 3).
Estimation, two independent ways, no earlier constant used:
(a) **Linear least squares from R's own coefficients.** R's cubic-spline coefficients cf and lambda satisfy
    X'W(yin - X cf) = lambda Omega cf; the right side is linear in (alpha, beta, gamma), the left is known: 3 unknowns, nk equations.
(b) **1-D minimisation**: with alpha = beta = 1, minimise over kappa the squared mismatch of the fitted values at the unique x
    between my penalised fit (lambda = R's) and R's `fit$y` (optimize, tol 1e-15).
Data sets (37 fits): random x with n = 8, 12, 20, 30, 60, 100, 200, 500 (nk 10..120), each at spar 0.3, 0.7 and at lambda = 1e-4
(given directly, so lambda is not an output); x range 1e-3 and 4000 wide at offset 1000; equally spaced n = 30 with nknots 8;
cars (ties, 19 unique x) with and without weights; all.knots = TRUE; nknots = 15 and 40 with n = 300 (spar 0.4, 1.1).

Results:
- (a): alpha = 1 and beta = 1 to 1.6e-11 (max over 34 fits other than the badly scaled x in 1000..5000), gamma / 3 = **0.33300000** (max |gamma/3 - 0.333| = 6.8e-12).
  The relative residual of the linear fit is 1e-14..1e-10 (1e-7 on the badly scaled x in 1000..5000, 4000 wide, which has
  conditioning loss): the family (Oaa, Oas, Oss) contains R's penalty to numerical precision.
- (b): kappa = 0.333000000 on all sets, spread: mean 0.3330000005, sd 7.6e-9 (min 0.33299998, max 0.33300004 on the worst-
  conditioned set); objective at the optimum 1e-17..1e-21, at kappa = 0.333 the objective is 1e-20..1e-31 (equal to the optimum),
  at the exact 1/3 it is 5e-10..2e-6: **1/3 is rejected by 4-10 orders of magnitude of the objective**.
- Determined to: 8-9 digits (about 1e-8 absolute); candidate values 0.333 and 1/3 differ by 3.3e-4, so the data separate them by
  4 orders of magnitude of the digits. 0.3330000 +- 1e-8.
Failed attempts: none for the estimation (it worked at the first run); the linear estimate (a) of kappa alone (alpha, beta fixed
at 1, a column of 3 Oss c) gave 0.3329999992 with sd 4e-9, the same.

Comparison with the earlier claim: **agrees** (kappa = 0.333, 9 digits; the exact 1/3 rejected), and it adds that the other two
terms are exact (alpha = beta = 1 to 1e-11).

## Item 2. The ratio r linking spar and lambda

Procedure (same script): r_R = lambda / 256^(3 spar - 1) for fits with spar given (lambda reported by R; checked against the
returned `ratio` component, the same value), 27 fits with spar given of sizes nk 10..120, 2 of them equally spaced. For each
window of diagonal indices (a + 1) .. (nk - b), a, b = 0..6 (a = b = 0 is the full trace; 49 windows, 1-based), r(a, b) =
sum over the window of diag(X'WX) / sum of diag(Omega), with Omega built as in item 1 with kappa = 0.333 (the estimate of item 1)
and, as a check, with the exact 1/3. The score is the max over the data sets of |r(a, b) / r_R - 1|.
Results (kappa = 0.333): **only (a, b) = (2, 3), i.e. the 1-based indices 3 .. nk - 3, fits: max error 1.1e-15 over all 27 data
sets.** The next best windows: (2, 2) 0.20, (2, 4) 0.25, (2, 5) 0.47, (2, 6) 0.52; the full trace (0, 0): about 1 (tens of %
to a factor 14 depending on n). With the exact 1/3 the same window has max error 2.7e-3 (so the ratio uses the same Omega as the
fit). The equally spaced sets alone (not enough to pick the window uniquely; the earlier log found [4, nk - 2] also fitted
there) are separated by the others.
Comparison: **agrees** (indices 3 .. nk - 3 in 1-based terms; the help page's full trace is wrong for what R does), exact to 1e-15.

## Item 4. The k-d tree's bounding interval in loess (one predictor)

Procedure (smooth130rd-margin.R). Design: `cell = 100` makes the number of points in a leaf (fc = floor(n span cell)) exceed n, so the
root cell is a leaf: no cut, the only vertices are the two outer ones, and predictions on [min x, max x] are one cubic Hermite
blend of their local fits. I predicted at 61 points, fitted the cubic by least squares (max residual 2e-16..7e-15: it is a
single cubic), and for each end looked for the position v outside the data where **my own** local regression (the q = floor(n
span) nearest points of v, tricube weights of distance / (q-th smallest distance), polynomial of the degree, coefficients value
a0 and slope a1) has value and slope equal to the cubic's value and slope at v. The unknown is the margin m, v = min - m R (or max + m R),
R = range; a grid scan m in [0, 0.03] (601 points) then `optimize` (tol 1e-14) on the squared mismatch of the (value, slope).
Data: 9 sets: random x n = 100, 100, 60, 200, 200, 40, 120 with ranges 10, 10, 1, 10, 10^4, 3, 1 and offsets 0, 0, 0, 1000, -5000, 0,
2e6; spans 0.25..0.75; degree 1 and 2; equally spaced n = 80; a gap data set (n = 13, x up to 40, span 0.999).
Results: **both ends, every set: margin = 0.0050000000** (the grid minimum was at 0.00500 in all 18 cases; refined optimum
0.0050000000 to 1e-10; 0.0049999998 at offset 2e6 where x itself has only 1e-10 relative resolution). The mismatch at the optimum is
1e-20..1e-31; at margin 0 or 0.01 it is 1e-7..1e-2. The margin is a fraction of the range (the same 0.005 for ranges 1, 3, 10 and
10^4), independent of span, degree and offset. The same local-regression code (my definition of the vertex fit) reproduces R's
value and slope at the vertices, which also confirms that the vertex values are the direct local fits.
Failed attempts: none (the first run worked). Not covered here: multi-cell trees (the earlier log's fine-grid scan with the margin
0.005 reproduces the interior vertices to 1e-14 on 68 data sets; my probe only identifies the outer ones).
Comparison: **agrees** (0.005 of the range at each end, to 1e-9).

## Notes on the work
Time order: item 3 (tabulation, a first Python greedy that was quadratic and timed out; rewritten with bisection, 3 s), then items 1 and 2
(one script), then item 4. Python post-processing scripts are scratch in /tmp.
