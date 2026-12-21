# 1.30.0 smoothing (preliminary research): the record of the trial and error, in time order

Prefix `smooth130`. Scope: loess (with predict, anova, loess.control, loess.smooth), smooth.spline (with predict), supsmu,
ksmooth, runmed, smooth, smoothEnds, isoreg. Clean room: nobody read the source of R or of any package. What was read
as text (`tools::Rd2txt` on `Rd_db("stats")`, a one-off command, nothing kept): loess, loess.control, predict.loess,
smooth.spline (with `.nknots.smspl`), predict.smooth.spline, supsmu, ksmooth, runmed, smooth, isoreg, smoothEnds,
scatter.smooth (with loess.smooth). `anova.loess` has no page of its own (the Rd conversion of its alias failed, so its
behaviour comes from output only). Everything else is the output of exported functions on designed inputs (R 4.6.2
x86_64, `sh experiments/rx.sh <name>`, all scripts passed the checker unchanged), with my own candidate code in the
scripts or in Python scratch files (not kept). The JSON of every script is next to it.

**Clean-room doubt (to be read by the owner).** Several of the rules below were first *suggested* to me by what I
remember of how these routines are written (the 0.333 of smooth.spline's penalty, the index range 3..nk-3 of its ratio,
the form of the variable z in loess's approximate deltas, the 0.005 margin of the k-d tree, the anchors of
`.nknots.smspl`). I did not look anything up and every one of them was then *tested against R's output* as an
explicit hypothesis (a one-parameter family fitted, a range of indices enumerated, a fine grid scanned), and each was
accepted only where it reproduces R to 1e-12 or better. But the hypotheses were not blind. The owner may prefer to have
those items re-derived by someone who has no such memory (the experiments make that cheap: smooth130-ss-cand4.R,
smooth130-ss-knots.R, smooth130-lo-grid*.R).

## 0. What rStats.js already has (read from `src/`, MIT)

- `lowess` (src/descriptive/lowess.ts, checked against R). No `loess`, `smooth.spline`, `ksmooth`, `runmed`, `smooth`,
  `isoreg`, `smoothEnds`. `supsmu` exists in src/timeseries/stl.ts (written from Friedman 1984, used by `mstl`):
  section 8 shows where it disagrees with R. `stl` has its own private loess helpers (`loessAt`, `smoothJump`): they are
  stl's (jump, no tricube cut-off rule of loess) and not reusable.
- No B-spline basis (`bs`, `ns`, `splineDesign` are planned for 1.33.0); `splinefun` (interp.ts) is interpolation only.
- `optimize` (Brent, src/numerics/integrate.ts) has `tol` but not R's `eps` of smooth.spline's search (see 7.3).
- plot.lm's panel.smooth uses `lowess` (src/plot/models.ts).

## 1. runmed and smoothEnds (smooth130-runmed.R, smooth130-runmed2.R; 2026-12-01)

Whole behaviour table (k = 1, 3, ..., 13 on n = 13 data; endrule median, keep, constant; both algorithms; NA, NaN, Inf; the
help page's x15 example; large k; error and warning texts):

1. The two algorithms give identical results in every case (also with Inf and with the NA handling). The default
   algorithm switch is therefore invisible: one implementation suffices (a sliding sorted window or a two-heap median).
2. `k` is converted by `as.integer` (3.7 -> 3 without warning, 4.2 -> 4 -> even), an even k becomes k + 1 with the warning
   "'k' must be odd!  Changing 'k' to 5"; k = 0 becomes 1 (same warning); a negative k is the error "'k' must be positive";
   k > n becomes the largest odd number <= n with "'k' is bigger than 'n'!  Changing 'k' to 13" (k = 14: both
   warnings; n = 1 or 2 with k = 3: k = 1 and the data unchanged). A missing k is the R error for a missing argument.
   The attribute `k` holds the odd k used. n = 0 returns numeric(0).
3. Result y[j] = median(x[j-k2..j+k2]) for k2 < j <= n - k2; the ends by `endrule`:
   keep: y[j] = x[j] at both ends; constant: the median of the first k2... values, i.e. the ends all equal
   y[k2+1] (checked: k = 5, n = 13 gives y[1..2] = y[3] and y[12..13] = y[11]); median (default): symmetric medians of
   subsequently smaller odd windows (window 2j - 1 at position j <= k2) and at the very first and last value Tukey's
   end-point rule median(x[1], y[2], 3 y[2] - 2 y[3]) (see smoothEnds, section 2). Short vectors: n = 3, k = 3 gives
   `c(5,5,5)` from `c(5,1,9)` (median / constant) and `c(5,5,9)` with keep.
4. Integer and logical input give a double; character input: NA with "NAs introduced by coercion". Scale 1e-300 and 1e300
   and a shift of 1e15 are exact (medians pick data values; with an even number nothing is averaged for odd k).
5. NA / NaN / Inf. `na.action = "+Big_alternate"` (default): the NAs are replaced by +B, -B, +B, ... from the left for the
   running medians of the *interior*; the *ends* (endrule median / keep / constant) are then computed from the original
   x with the equivalent of median(*, na.rm = TRUE): e.g. x = c(NA, 3, 8, ..., NaN) with k = 3 gives first = median(sm2,
   3 sm2 - 2 sm3) = 13 (the NA left out), not an expression with B. With "keep" an NA stays NA at the ends. "-Big_alternate"
   starts with -B. "fail": the error `runmed(x, .., na.action="na.fail"): have NAs starting at x[2]`. All NA: `NaN NA NA ...`
   (the first and last NaN). Inf and -Inf are treated as data (medians of +-Inf are Inf).
6. **R error (candidate difference): `na.action = "na.omit"` returns garbage.** The help page says the result is
   `runmed(x[!is.na(x)], k, ..)`; in R 4.6.2 the result has the length of x, NA at the NA positions, and the other values
   are shifted and wrong (smooth130-runmed2.R: k = 3, endrule median: x without NA gives 5 5 8 2 4 4 6 6 10 11 11 but
   the result is `0 NA 1 8 2 4 NA 4 6 6 10 11 11`), the first element is uninitialised memory (1.36e-312, different on each
   run: `repeat_first`). With leading / trailing NA and with one NA the values are again shifted. Recommended: the
   documented value (the smoother of the non-NA values), put back at the non-NA positions with NA elsewhere (the evident
   intention); an all-NA input after omission is the error "bandwidth/span of running medians is larger than n".
7. smoothEnds(y, k = 3): k must be odd >= 1 ("bandwidth 'k' must be >= 1 and odd!"); k = 1 returns y; the interior of y is
   not changed; positions 2..k2 get symmetric medians of windows 3, 5, ..., k, then the end points by Tukey's rule on the
   *smoothed* neighbours; `smoothEnds(runmed(y, 7, "keep"), 7)` equals `runmed(y, 7)` (the help page's identity, checked).
   Missing values: median with na.rm (the NA at position 2 gives 6.5 = median(5, 8)); a vector shorter than k - 1 or n <
   2 gives the internal errors "argument is of length zero" / "only 0's may be mixed with negative subscripts"
   (n = 1, 2 with k = 3; k = 21 on n = 13): R's errors are accidents; Recommended: for n < 3 the data unchanged (as runmed
   does), for k > n the largest odd k <= n as runmed does.

## 2. smooth (Tukey's smoothers) (smooth130-tukey.R, smooth130-tukeyS.R, smooth130-tukeyC.R, smooth130-tukeyS2.R)

509 + 124 + 516 + 40 recorded outputs; candidate code in Python (not kept) compared with all of them.

1. `3` (one pass of running medians of 3): interior med3; ends: copy, or Tukey's rule y1 = med3(x1, y2, 3 y2 - 2 y3),
   y_n likewise, *from the original x* (matches 28/28 cases). `3R`: repeat the interior pass (ends copied) until nothing
   changes, then the end rule once (28/28). Attribute `iter`: the number of passes (R counts 1 for kind "3" when n >= 3 and
   0 when n < 3; for 3R at least 1 when the end rule changed an end).
2. `S` (splitting): looking at the *original* x (not at already split values), for every 2-flat x[i] = x[i+1] with
   x[i-1] != x[i] != x[i+2] that is a peak or valley, i.e. (x[i-1] - x[i]) (x[i+2] - x[i+1]) > 0, both neighbours
   on the same side: y[i] = med3(x[i], x[i-1], 3 x[i-1] - 2 x[i-2]) and y[i+1] = med3(x[i+1], x[i+2], 3 x[i+2] - 2 x[i+3]).
   The flat is skipped unless the four neighbours exist (i - 2 >= 1 and i + 3 <= n), unless `do.ends = TRUE`, when a missing
   outer neighbour is replaced by the inner one (3 x - 2 x = x). **n <= 4: nothing happens, also with do.ends.** The rule
   reproduces all 124 + 40 designed outputs exactly. **Flats of 3 (and longer) are never split, although the help page says
   "stretches of length 2 or 3"** (smooth130-tukeyS.R: peak3, valley3, step3 unchanged) - recorded as the R behaviour.
   `endrule` has no effect on S.
3. The attribute `changed` of kind S is *wrong in R*: it is TRUE or FALSE by a rule that is not "something changed"
   (smooth130-tukeyS2.R: S on `4 4 4 4 2 2 3 3 2 2 3 3 1 0` changes six values and reports `changed = FALSE`); parity of the
   number of changed flats fits most but not all cases (8 of 158 do not). Not resolved (a quirk of the bookkeeping).
4. Compound kinds: `3RS3R` = 3R, S, 3R; `3RSS` = 3R, S, S; `3RSR` = 3R then (S, 3R) repeated until nothing changes;
   with `endrule = "Tukey"` the Tukey rule is applied in every 3R. These reproduce R in 42 of 43 designed vectors and
   300 of 300 random values; the one miss (rnd6 of smooth130-tukeyC.R) is the R error of item 3: after the S step R
   returns the 3R result unchanged although S changed values (R's S flag is FALSE there, the later stages are skipped).
   Candidate difference; Recommended: always apply S and the following stage.
5. **`endrule = "copy"` in compound kinds is not copy in R**: the 3R stages copy the ends, but the S stage runs with
   do.ends = TRUE, and a user `do.ends = TRUE` then *switches it off* (effective do.ends = not user's, for copy only; for
   Tukey the do.ends value is without effect in all 43 + 43 cases). The attribute `endrule` of compound results shows the
   *other* rule ("copy" after a Tukey call and the reverse). Candidate difference (R's integer coding of endrule and
   do.ends mixed up); Recommended: copy means copy, do.ends as given, and document.
6. `twiceit`: S(x) + S(x - S(x)) (checked on all kinds). `kind` is matched partially only where unique ("3R" works, "3RS"
   is the error 'arg' should be one of "3RS3R", "3RSS", "3RSR", "3R", "3", "S"); NA or NaN: "attempt to smooth NA values";
   logical: "attempt to smooth non-numeric values"; Inf is allowed (medians); n = 0 returns numeric(0); ts input
   keeps its attributes and class c("tukeysmooth", "ts"). `3RSR` always terminated in the tests (n = 300, iter 9).
   Scale 1e-300 / 1e300 exact (medians and 3 a - 2 b of the same magnitude).

## 3. ksmooth (smooth130-ksmooth.R)

Two-point designs (points at 0 and d, evaluation at 0: fit = w(d) / (w(0) + w(d))) give the kernel shape:

1. box: weight 1 for |x - x0| <= 0.5 bandwidth (closed: the boundary point is included, +1e-12 is not), 0 outside.
2. normal: weight exp(-0.5 (d / s)^2) with **s = 0.3706506 bandwidth (the literal constant 0.3706506, not
   0.25 / qnorm(0.75) = 0.37065055...)**, estimated by the shape at 11 distances: 0.3706506000000000 +- 4e-15) and cut
   off at **d <= 4 s = 1.4826024 bandwidth** (the point at exactly 4 s is included, +1e-12 excluded).
3. Nadaraya-Watson: sum(w y) / sum(w); NA where no point has weight (box: empty window; normal: all beyond 4 s). All
   outputs (unsorted x, tied x, 500 random points, box and normal) agree with a direct implementation to 5e-15.
4. x.points: sorted (`c(9,2,5,2)` gives x 2 2 5 9), NA entries dropped, Inf gives NA; n.points ignored when x.points is
   given; otherwise `seq(range.x[1], range.x[2], length.out = n.points)` (default max(100, n)); n.points = 1 gives
   range.x[1]; range.x reversed gives a decreasing grid (the claim "guaranteed increasing" fails). bandwidth = 0: box
   returns the mean of the points exactly at x0, normal returns NA; negative or NA bandwidth: NA; a vector bandwidth
   uses its first element; bandwidth 1e9: the mean. Scale 1e-8 and 1e8 and shift 1e9: consistent.
5. R oddities: `length(y) != length(x)` is *not* an error (reads beyond y: garbage / NA; Recommended: error); NA in y
   gives NA fits where the window reaches it (normal: all); n = 0 gives NA; missing y is the error from xy.coords
   ("numeric y must be supplied. For density estimation use density()"); kernel is matched partially ("n" works).

## 4. isoreg (smooth130-isoreg.R)

PAVA (the greatest convex minorant of the cumulative sums). Components: `x`, `y`, `yf` (fit in the order of sorted x), `yc`
(cumsum with a leading 0, length n + 1), `iKnots` (the 1-based indices where a block ends), `isOrd` (is x already
*strictly* increasing: ties give FALSE), `ord` (order(x), stable, absent when isOrd) and `fitted()` in the original order.
Ties in x: the y values are taken in the order of `order(x)` (stable); the pooled block fits do not depend on the order
inside a tie when the tie lies within one block, but `yf` inside a tie can (ties_a vs ties_b both gave the same because
the tie fell in a block; the example of the help page, `yf[iKnots]` equal to the tapply means, holds). Errors: "missing values
not allowed"; "non-finite sum(y) == inf is not allowed" (also -inf, and 1e308 + 1e308); "'x' and 'y' lengths differ".
n = 0 and n = 1 work (`yc` 0 or `0 5`); a decreasing y gives one block (iKnots = n); scale 1e+-300 and a shift of 1e15 exact
(yc is a cumsum: the fits of the shifted data are blocks means of the *data*, not of yc differences: no loss seen).
Logical and integer y accepted; x = a two-column matrix or a list is split as xy.coords does; `isoreg(y)` uses x = 1:n.
R's note: no weights ("patches are welcome"); rStats.js may add them (weighted PAVA) as an extension, Scope question.

## 5. ksmooth boundary and the normal cutoff (smooth130-isoreg.R, last block)

(done together with isoreg): normal kernel cut-off boundary: included at exactly 4 * 0.3706506 * bw, excluded at +1e-12.

## 6. supsmu: the existing rStats.js implementation against R (smooth130-supsmu.R, smooth130-supsmu-ties.R)

Experiment 6 compared `src/timeseries/stl.ts` supsmu (via `dist/timeseries.js`) with R on 60 random points:
cv, bass 1-10, span 0.05-0.9, span + bass: all within 8e-14. Disagreements:

1. **span = 1 and small n**: R uses the window min(2k + 1, n) with k = max(2, floor(span n / 2 + 0.5)); for span = 1 (and
   n = 4 with the cv spans, or n even with large span) that is the *whole sample* (global least squares line, checked 7e-16);
   rStats.js clamps k <= floor((n - 1) / 2) so the window is one point smaller for even n: 3.2e-2 off at span = 1,
   3.4e-1 off at n = 4. A bug fix in the existing function (window = min(2k + 1, n)).
2. **Weights** (`wt`): the window is still counted in *points*; inside it the least squares line is weighted
   (weights multiply, sums weighted): reproduces R to 4e-15 for numeric span, with a 0 weight too (a zero weight point
   stays in the window and the output; rStats.js has no weights). Error text: "number of weights must match number of
   observations."; wt negative: accepted (no error).
3. **periodic = TRUE**: x must lie in [0, 1] (error "'x' must be between 0 and 1 for periodic smooth", also below 0); the
   running lines window wraps around: data replicated as x - 1, x, x + 1 (window of m = min(2k+1, n) points centred
   on the point in the middle copy): reproduces R to 4e-15 (numeric span). With span "cv" not separately tested (the
   same wrap is expected for all three spans).
4. **Ties in x**: R returns the *unique* x sorted (duplicates removed). Result = the running-lines fit on all n points
   (ties adjacent, in the order x then y?) averaged over each tie group: exact (4e-15) for a pair or a triple in the middle
   and at the end (pair_mid, pair_mid_s5, triple, pair_last); **not exact** for ties at the start (pair_first, two_pairs),
   with weights (pair_mid_w, 9e-2) and the within-tie y order matters in R as if y were sorted inside a tie
   (pair_unsorted_y gave the result of the sorted y: 8e-1 off when taken in input order). Rule not found for those cases
   (tried: pooled means with unit weights and with count weights, the average of the full run, the first of the group).
5. span: numeric outside [0, 1] and non-numeric non-"cv" strings: "'span' must be between 0 and 1." (also -0.1, 1.5);
   `bass` outside [0, 10] accepted (bass = 12 gives a different, larger-than-documented smoothing: rStats.js caps?
   differs by 1.5 at bass = 12: R's alpha uses bass without capping); y missing: R's missing-argument error; n = 0:
   "'y' must be numeric vector"; n = 1, 2: the data; n = 3: the global line; NA/NaN/Inf in x, y or wt: the cases are dropped
   (the output x has fewer values; the help page promises a warning, none was captured by my handler: `warnings` is empty
   in the JSON; looked at `na_y`, `na_x`, `inf_y`, `na_wt`).
6. A constant y gives the constant; all x equal gives one x (mean y); a perfect line is reproduced.
7. Scale and shift of x: relative error 1e-13 (1e8 x scale, 1e8 shift 4e-6 in the *existing* rStats.js on a shifted x:
   the shifted comparison 'shift_x' 3.96e-6 and 'shift_y' 1.06e-6 come from R's own rounding at 1e8 (R is not shift-
   invariant there: the difference to the unshifted fit is of that size in R as well, not checked further).

## 7. smooth.spline

### 7.1 What the fit returns (smooth130-ss-basic.R, 2026-12-01)

Defaults: all.knots FALSE, nknots = .nknots.smspl, cv FALSE (GCV), df.offset 0, penalty 1, tol = 1e-6 IQR(x), control.spar
low -1.5, high 1.5, tol 1e-4, eps 2e-8, maxit 500. Components found: `x` unique x (sorted), `y` fit at them, `w` the weights
pooled over ties and **scaled to sum n (the number of observations with positive weight, not the sum of the weights)**,
`yin` the weighted mean of y over each tie group, `tol` (7e-6 for cars), `data`, `n`, `lev` leverages at the unique x,
`cv`, `cv.crit`, `pen.crit`, `crit`, `df`, `spar`, `ratio`, `lambda`, `iparms` (icrit 1 GCV, 2 CV, 3 df, 0 none; ispar;
iter; ...), `fit` (knot, nk, min, range, coef), `auxM`, `no.weights`, `call`. fitted() and residuals() are on the original
data (cars: 50 values); with keep.data = FALSE they error ("need result of smooth.spline(keep.data = TRUE)").

### 7.2 The fit at a given lambda (smooth130-ss-cand1..5.R)

Attempt 1 (cand1): B-spline basis (cubic, knots = scaled unique x with the boundary knot repeated 4 times: the returned `fit$knot`
has 0 0 0 0 then the inner knots then 1 1 1 1; nk = number of inner knots + 2) and the penalty matrix of the help page,
Sigma_ij = integral B_i'' B_j'' (exact, 2-point Gauss on each knot interval since B'' is piecewise linear) and
lambda = r 256^(3 spar - 1), r = tr(X'WX) / tr(Sigma). Result: **ratio r off by a factor of 14 (n = 30), 1.8 (cars)**; the fit
at my lambda wrong. Attempt 2 (cand2): with R's own coefficients and weights, the elementwise ratio of X'W(y - X c) to
Sigma c is nearly constant: it equals R's *reported lambda* within 1-2%, so lambda is the penalty scale and my Sigma is
roughly right. Attempt 3 (cand3): with R's lambda my fit is within 1e-4 of R's but **not exact** (best_obj 5e-10 even after
rescaling lambda): R's Sigma is slightly different from the exact integral. Attempt 4 (cand4), **the designed probe**:
B'' is linear on each knot interval, so the integral of a product of two of them is
h (a_i a_j + (a_i s_j + a_j s_i) h / 2 + kappa s_i s_j h^2) with kappa = 1/3 exactly; I fitted kappa (lambda fixed at R's value)
by matching R's fitted values: **kappa = 0.333000000 (0.33299999976, 0.33299999998, 0.33300000058, 0.33300000024 on four
data sets; objective 1e-20; 1/3 gives 6e-8..2e-6)**. R uses 0.333, not 1/3 (relative 1e-3 in that term: R inaccuracy, fits
1e-4 off the exact penalised spline). With this Sigma the ratio was matched by enumerating every contiguous index range
a..b of the diagonals: **r = sum(diag(X'WX)[3..nk-3]) / sum(diag(Sigma)[3..nk-3])** (1-based; hits [3, 29] for nk = 32, [3, 18]
for nk = 21, [3, 7] for nk = 10; the two equal-spaced cases also [4, 30]). The help page says tr / tr over all of them: R
differs from its help page (and the choice defines what `spar` means). Attempt 5 (cand5): all together: coefficients to 5e-13,
leverages 3e-10, df 1e-10, ratio and lambda exact, on n = 30, weights, cars (ties), cars with weights, nknots = 10.

### 7.3 Criteria and the search for spar (cand5, cand6, trace)

- pen.crit = **pooled** weighted RSS, sum over unique x of w_k (yin_k - f_k)^2 (3097.07 for cars spar 0.5, not the RSS of the
  original data 9861.85; the help page's "sum(w * residuals^2)" with the unique-x residuals).
- `crit` for GCV (cv = FALSE): (sum_i w_i (y_i - f(x_i))^2 / n) / (1 - (df.offset + penalty df) / n)^2 with the **original data**
  and the original normalised weights (checked 3e-12: cars 256.3095911469; the pooled formula gives 80.5). For CV (cv = TRUE)
  `crit` = sum_k w_k ((yin_k - f_k) / (1 - lev_k))^2 / nx (nx unique x; 406.8956 for cars) and `cv.crit` (the PRESS reported)
  = weighted.mean(((y_i - f_i) / (1 - lev_k w_i / w_k))^2, w_i) over the original data (248.0161). For df: crit = 3 +
  (df0 - df)^2. With cv = FALSE `cv.crit` is the GCV above (the same number as crit at fixed spar). With df given cv is
  ignored; with spar or lambda *and* df given the df is ignored for the fit but `crit` is still 3 + (df0 - df)^2 (quirk).
- The search: Brent's golden section / parabolic minimiser on [low, high] with tol1 = eps |x| + tol / 3 (the trace shows
  "initial tol1 = 3.334042e-05" = 2e-8 * 0.354 + 1e-4 / 3), first point -1.5 + 0.381966 * 3 = -0.35410197 (as `optimize`).
  smooth130-ss-trace.R captured the trace (`control.spar = list(trace = TRUE)`, via capture.output). My implementation of Brent's
  fmin (smooth130-ss-cand6.R) reproduces the number of iterations (11, 10, 14, 33, 16, 11, 9, 10, 39 for GCV, CV, df 5, df 2,
  df 29, cars GCV, cars df 10, weighted GCV, penalty 2) and spar to 1e-10 (relative 6e-11, rounding of the objective), the other
  values in the next item. The exception: **cars with cv = TRUE (ties)**: iterations 30 (R) vs 27, spar 1.4779 vs 1.4346; the
  objective is flat there (df about 2, spar at the upper bound) and an objective differing in the 9th digit changes Brent's path:
  not reproducible bit for bit.
- **What R returns is not the best point**: `spar` is the best x, `crit` the objective at the best x, but `lambda`, `df`, `lev`,
  the fit, `pen.crit` and `cv.crit` belong to the *last point evaluated* (x +- tol1 around the best): lambda differs from
  ratio * 256^(3 spar - 1) by +-5.55e-4 relative in 11 of 13 searches (0 in the others where the last point was the best), the
  df of a df-search is 5.00056 for the target 5 where crit - 3 = 1.126e-9 would give 5.0000336. Candidate difference (R
  bookkeeping); the fit at the best spar would differ from R's by about 1e-5.
- Degenerate and extreme data: a perfect line or constant y: GCV drives the criterion to 1e-28 (rounding), the chosen
  spar (0.109, 0.125) is arbitrary; noise-only data: spar 1.4998 (the upper bound), df 2; df = nx works (spar -1.08, crit 3).
  `spar` outside [-1.5, 1.5] is allowed when given (spar 3: warning "smoothing parameter value too large\nsetting df = 1  __use
  with care!__", df 1); `lambda` = 0 gives garbage (df 67 for n = 30), lambda < 0 or 1e12 "smoothing parameter value too
  extreme", Inf "NA/NaN/Inf in foreign function call (arg 15)", spar NA the same. control.spar low > high: one iteration,
  spar 0.618; unknown names are ignored; maxit 3 stops after 4 evaluations.

### 7.4 Knots (smooth130-ss-knots.R)

- `.nknots.smspl(n)` = n for n < 50, otherwise **trunc of 2^(a1 + (a2 - a1)(n - 50)/150) for n < 200, 2^(a2 + (a3 - a2)(n - 200)/600)
  for n < 800, 2^(a3 + (a4 - a3)(n - 800)/2400) for n < 3200 and 200 + (n - 3200)^0.2 beyond, with a1..a4 = log2(50, 100, 140,
  200)**; checked against R for n = 1..6000: no mismatch (the table: 49 -> 49, 50 -> 49 (the float 2^log2(50) is below 50),
  100 -> 62, 200 -> 99, 800 -> 140, 3200 -> 200, 10000 -> 205, 1e6 -> 215). The anchors are the marks of the help page's own
  figure (n0 = 50, 200, 800, 3200; 100 and 200 knots).
- Inner knots with all.knots = FALSE: the sorted unique x with index **floor(seq(1, nx, length.out = nknots))**, scaled to [0, 1];
  checked on 6 sizes x up to 9 values of nknots, and ties (80 x 3): all exact. nknots < 4: errors ("NA lev[]; probably
  smoothing parameter 'spar' way too large!" for 3), nknots > nx: "cannot use more inner knots than unique 'x' values". A function
  nknots(nx) is allowed. Numeric all.knots (strictly increasing, within [0, 1], inner only: `c(0, .2, ..)`): used as the inner
  knots with the boundary repeated; not covering [0, 1]: "numeric 'all.knots' must cover [0,1] (= the transformed data-range)";
  repeated: "Numeric 'all.knots' must be strictly increasing".
- Tolerance grouping: x within tol are one value, **represented by the smallest** of them (sorted first; the first in input
  order is not used), y and w pooled (weighted mean y, summed w). tol_group: `5` and `4.999999998` became `4.999999998`.
  tol = 0 or negative or non-finite: "'tol' must be strictly positive and finite" (also for n = 1 or constant x, where
  IQR(x) = 0); tol larger than the spread: "need at least four unique 'x' values".

### 7.5 predict (smooth130-ss-predict.R)

predict(fit, x, deriv): inside [min, max] the B-spline derivative of the fit (deriv 0, 1, 2 to 1e-13 against splineDesign
derivatives of fit$fit coef/knot, divided by range^deriv; deriv 3 the same except at x = max where R gives the value of the last
piece (1.5927), not 0); outside: linear with the boundary value and slope (deriv 0), the boundary slope (deriv 1), and 0 for
deriv 2, 3 (and 0 for deriv >= 4, which is accepted); NA in x: error "vector size cannot be NA" (!); +-Inf: -Inf (the
extrapolated line, even for +Inf: value Inf * slope), empty x gives empty; deriv negative: "'deriv' must be a non-negative
integer". predict() without x returns the original unique x.

### 7.6 Edge cases (smooth130-ss-edge.R)

Needs at least four unique x: "need at least four unique 'x' values" (n = 2, 3; 3 distinct of 10); n = 1 or constant x gives the tol
error. NA/Inf in x or y: "missing or infinite values in inputs are not allowed"; NA in w: "missing value where TRUE/FALSE needed";
negative w: "all weights should be non-negative"; all zero: "some weights should be positive"; length mismatch: "lengths of 'x' and
'w' must match" / "'x' and 'y' lengths differ"; zero weights are allowed (those x stay knots). df <= 1 or > nx or negative:
warning "not using invalid df; must have 1 < df <= n := #{unique x} = 30" and GCV is used; both spar and lambda:
"must not specify both 'spar' and 'lambda'" (also `spar = NULL, lambda = NULL`... the same error: the default is checked
oddly); df with spar: spar wins; cv = "a": treated as NA (df NA, no leverages); cv = NA: no lev, df NA, crit 0, spar goes to
1.49996 (the search is meaningless). Scale: x * 1e+-8 same spar/df to 1e-11; y * 1e8: crit scales; shift 1e8 in x: df
changes at 1e-9. n = 2000 default: nk = 169, df 13.44, 14 iterations. Integer and character y (coerced) accepted.

## 8. loess (one predictor first)

### 8.1 Output of every statistic (smooth130-lo-basic.R)

Fits on cars and a smooth data set: degree 0, 1, 2; span 0.3 ... 2; surface interpolate / direct; statistics approximate /
exact; family; cell; iterations; enp.target. Exact relations found:

- `enp` = one.delta + 2 trace.hat - n (the equivalent number of parameters, tr(L'L)): 44.30154 + 2 * 5.23878 - 50 = 4.7791
  (checked on every fit); R's `summary` prints it rounded.
- `s` (residual scale) = sqrt(sum(w r^2) / one.delta) (15.2949592875652 for cars; w the user weights; scaling w by 100 scales
  s by 10). One.delta is the *approximate* one in the default fit, so s depends on the approximation.
- predict.loess(se = TRUE): fit as the surface; **se.fit = s * sqrt(sum_j L_pred,j^2)** (L the operator row of the prediction point,
  its norm as 4.30863873 against 4.30863873244906 for x = 9), `residual.scale` = s, `df` = one.delta^2 / two.delta (44.6179
  for cars); checked to 1e-9 with my own operator (interpolation and direct). With surface interpolate the prediction is NA
  outside [min(x), max(x)] (3 and 25.5 for cars, also 3.999999 and 25.000001), with direct the extrapolation is allowed.
- family = "symmetric": **iterations = 4 means the initial Gaussian fit plus 3 robustness iterations** (iterations 1 gives the
  Gaussian fit, 2 one robust round...); each round: residuals of the previous fit, m = median |r|, weights (1 - (r / 6m)^2)^2 for
  |r| < 6m else 0, refit with these times the user weights. Checked to 8.5e-14 (direct; with 1, 2, 4, 5 rounds the fit is off
  by 2.5, 0.8, 0.45, 0.65). The *statistics* (trace.hat, one.delta, two.delta, enp) of a symmetric fit are those of the first (Gaussian,
  unweighted) operator: 44.30154 as for the Gaussian fit. `s` is **different** (13.47 for the symmetric cars fit, 15.29 for
  Gaussian) and uses pseudovalues (Cleveland): Q = s^2 one.delta = 7757.78 for the direct fit; my candidates
  (psi'-normalised c = n / sum psi'(u) = 1.5964 times the biweight weights times the residuals: Q' = 7559 with the weights of the
  last round, 7199 with weights of the final residuals) are 2.6% and 7.8% off: **rule for s not found.**
- Warnings: degree 0 with statistics exact and interpolate: 19 times "degree must be at least 1 for vertex influence matrix"
  (the vertex slopes of a degree 0 fit are taken as 0 for the interpolation: the fit is reproduced, see 8.3; with exact
  statistics the vertex influence matrix is not available and the deltas of that fit differ); span 2 degree 0 "Chernobyl! trL<k
  1.1619" (twice) when the trace of the hat matrix is below the number of local parameters k (the approximate delta formula
  leaves its range); trL > n: "Chernobyl! trL>n 5".

### 8.2 The direct surface (smooth130-lo-basic.R + Python candidates, lo.py scratch)

Local regression at x0: q = floor(n span + 1e-5) nearest points, h = the q-th smallest distance, tricube weights
(1 - (d / h)^3)^3 for d < h (the q-th point has weight 0), times the user weights, weighted least squares polynomial of the degree in
(x - x0), value = the intercept. Reproduces R's direct fits to 7e-14 for span <= 1, degrees 0, 1, 2, weights (fractional, zero:
the zero weight points still count in q and n), 2 and 3 predictors, parametric, drop.square.
- **span > 1**: h = (largest distance) * **sqrt(span)** for 1, 2 and 3 predictors (3.8e-15; span^(1/p) (the help page) is off by 3e-3 to
  1.5e-2 for p = 1 and p = 3; for p = 2 sqrt(span) = span^(1/p)). The factor is searched by scanning (best f = 1.2245 = sqrt(1.5),
  1.4140 = sqrt(2)). R differs from its help page for p != 2.
- **normalize**: every predictor divided by its 10%-trimmed standard deviation, where the trimming removes **ceil(0.1 n)** from
  each end (n = 33: 4, 57: 6, 64: 7: floor and round fail on n = 33 and 64: 7e-3), divisor n - 1 or n irrelevant (a common factor).
  With the scales equal normalize makes no difference to the distances only up to the common factor.
- **parametric = "a"**: the distance ignores the parametric variables (and the 10%-trimmed normalisation still uses all);
  the local polynomial keeps *all* terms including the parametric variable's own (conditionally parametric fit);
  **drop.square = "a"**: drops only the squared term a^2 (not the cross term a b) for degree 2; parametric for all predictors is the
  error "specified parametric for all predictors"; parametric given by name, number or logical vector all work; 1 to 4
  predictors ("only 1-4 predictors are allowed" for 5); numbers 8.7e-15 reproduce every variant in smooth130-lo-misc.R.
- Weights: multiplied into the tricube weights; w * 100 changes only s (by 10); a zero weight keeps the point in the
  neighbourhood count q; NA, negative weights: accepted without error (R). degree 0 with 2 predictors: warning Chernobyl.

### 8.3 The interpolation surface in one predictor: fully identified (smooth130-lo-grid.R, grid2, kd1..kd8 scratch)

The predictions on a fine grid are piecewise cubic with a jump in the second derivative at the cell boundaries (fourth
differences locate them); the following reproduces R to 1e-14 on 28 data sets and 40 small ones (n = 10..400, degree 0-2,
span 0.2-0.75, cell 0.05-1, equally spaced and random x, with ties for fc >= 5):
1. fc = floor(n span cell) (R's documented rule; fc = 0 and 1 allowed).
2. The k-d tree over the sorted x. Bounding interval [min - 0.005 range, max + 0.005 range] (the margin was found by scanning:
   0.005 exactly: 1.2e-14 at 0.005, 3e-3 at 0 and 0.01; both ends equal). A cell holding the points with ranks l..u is a leaf when
   it has <= fc points; otherwise it is cut at the data value **x[m], m = floor((l + u) / 2)** (1-based within the cell's points;
   **the cut is at the data value, not at the midpoint of x[m] and x[m+1]**: vertices were found at x[k] +- 1e-6), points <= the cut go left. For
   fc = 0 a cell of one point is cut once more at its own value (this puts a vertex at max(x)); the cut is refused if it is not
   strictly inside the cell (v <= lower bound or v >= upper bound), which ends the recursion.
3. Ties: if x[m] = x[m + 1] within the cell, the cut moves to the *nearest boundary between different values* (distance in ranks
   from m; at equal distance **the right one**), cut at the value on its left; no boundary: leaf. cars (fc = 7, 5): exact (9e-14).
4. At every vertex (the cuts and the two ends) the local regression (q nearest points of the vertex, tricube, the same degree)
   gives the value a0 and the slope a1 (the coefficient of (x - v)); degree 0: slope 0 (reproduces R to 5.8e-15).
5. In a cell [a, b]: cubic Hermite interpolation with the values and slopes at a and b (t = (x - a) / (b - a); standard basis
   2t^3 - 3t^2 + 1, t^3 - 2t^2 + t, -2t^3 + 3t^2, t^3 - t^2, the slopes times b - a).
   The fitted values at the data points are this interpolant. The vertices are *not* x-equivariant at huge shifts: R's
   interpolate fit with x + 1e12 is off by 0.096 from the unshifted fit (direct: exact) (smooth130-lo-anova.R): 1e8 shift 1e-9.
6. The operator of the interpolated surface is linear in y: each vertex value and slope is a row operator; the hat matrix L is
   assembled from them. Its **exact** trace, one.delta = tr((I - L)'(I - L)) and two.delta = tr(((I - L)'(I - L))^2) reproduce R's
   `statistics = "exact"` and `trace.hat = "exact"` to 1e-10 (cars degree 1 and 2, spans 0.5 and 0.75, interpolate and direct:
   trace 5.2387806129, d1 44.34925664, d2 43.94994928 for degree 2 span 0.75).
7. Not reproduced: tied x with a cell dominated by ties for fc <= 3 (cars span 0.3: R's vertices are 7, 8, ..., 20, 22, 24; mine add 4 and
   23: 8.4e-1 off in the fit). R does not cut at the smallest value (cars: 4; round data: 0) nor at 23 (cell {22, 23, 24 x 4}). I
   tried: nearest-boundary with both tie preferences, cutting by value (points <= v), refusing cuts at the bounds. Not found.

### 8.4 The approximate statistics (smooth130-lo-delta.R, smooth130-lo-delta2.R)

The default (statistics = "approximate", trace.hat exact for n < 500?) computes the trace exactly (checked: trace.hat of the default
equals my exact trace) and **one.delta, two.delta by an approximation** (Cleveland and Grosse 1991: an interpolation formula for
delta1, delta2 as a function of the trace, n, degree and the number of predictors, to avoid the O(n^2) cost). Measured:
- Against the exact deltas on 160 fits (n = 30..250, uniform / clustered / equally spaced x, 1 and 2 predictors, degree 1-2, span
  0.2-2): delta1_apx / delta1_exact - 1 between -14.3% and +0.05% (median -0.06%), delta2 between -18.8% and +1.8% (median
  -0.15%); the worst cases are small spans (trace large relative to n): n = 30, span 0.2, degree 2: -7.0%; clustered x -8.4%.
  With span >= 0.5 the error is mostly < 0.7% (n = 100, degree 2: -0.2%).
- Is it a function of (n, trace, degree, d) alone? With z = (sqrt(k / trL) - sqrt(k / n)) / (1 - sqrt(k / n)), k = the number of
  local parameters (degree 1: d + 1; degree 2: (d + 1)(d + 2)/2; degree 0: 1) - the variable I first remembered - the quantities
  c1 = (n - delta1) / trL and c2 = (n - delta2) / trL are, for each (degree, d), **one smooth curve of z independent of n and
  design** (n = 40, 100, 400; equal and uniform x; interpolate and direct; the curves agree to 2e-4 .. 4e-4 in c, which is the linear
  interpolation error of my 36-point sweep): so the approximation is f(z; degree, d), *not recovered exactly* (the constants of a table are
  needed; 36 points per curve gave 4e-4).
- Consequences: se.fit, s, df of predict, the F tests of anova and enp depend on the approximation (s changes with the
  square root of one.delta: up to 7% in the extreme cases).

### 8.5 Two predictors: the default surface is not reproduced (smooth130-lo-2d.R)

n = 60..300, spans 0.3-2, degree 1-2, normalize on and off, one predictor on a scale 10 times the other. Interpolate vs direct:
max |difference| on a 41 x 41 grid 1.4% to 6.2% of the range of y (mean 0.3% to 1%); at the data points up to 4.7%; trace.hat differs by up to
10% (degree 2 span 0.3: 24.5 against 27.0) and one.delta by up to 4%. So the default of R is *not* approximately direct for two
predictors. I did not decode the cell structure and the blending in 2-D (the cuts need the choice of the dimension, the
vertices of a cell, the treatment of the vertices of a finer neighbour on a shared edge and the blending functions inside a cell:
the 1-D Hermite cell is a special case). An outline of what is to be tried is in the behaviour document.

### 8.6 anova.loess (smooth130-lo-anova.R)

anova(fit1, fit2, ...): the models ordered as given (rows), the ENP column is round(enp, 2), the RSS column sum(residuals^2);
**F = ((RSS_a - RSS_b) / (delta1_a - delta1_b)) / (RSS_b / delta1_b)**, where b is the model with the larger ENP (smaller delta1;
`anova(fb, fa)` gives the same F and p-value, with the larger-ENP row first? The table lists the model order of the call with the
F in the second row), numerator df (delta1_a - delta1_b)^2 / (delta2_a - delta2_b), denominator df delta1_b^2 / delta2_b,
p = pf(F, df_num, df_den, lower.tail = FALSE) (exact to 1e-15: 0.156482799050803 for cars). With three models the F of each row compares
it with the previous (rows 2 and 3; p 6.1e-05, 0.519). One model: "no models to compare"; different data sizes are allowed
(no check). The heading attribute is "Model 1: loess(formula = ..., data = ..., ...)".

### 8.7 enp.target, errors, edge cases (smooth130-lo-misc.R)

enp.target = 3, 4, 6, 8 (degree 2, one predictor) gave span = 1.2, 0.9, 0.6, 0.45, i.e. span = 3.6 / enp.target; degree 1, enp.target 4: span 0.6 (= 2.4 / enp.target). The resulting enp differs from the target (3.27 for 3). The constants for degree 0 and for more predictors were not probed. Both span and enp.target: warning "both 'span' and 'enp.target' specified: 'span' will be used".
Errors: span <= 0 "span is too small"; degree 3 "'degree' must be 0, 1 or 2"; family / surface strings the match.arg message;
NA in y or x of a data frame: rows removed (na.action = omit; n = 49); Inf in x "NA/NaN/Inf in foreign function call (arg 2)"; fewer
data than parameters: a fit with warnings ("span too small.   fewer data values than degrees of freedom.", "pseudoinverse used at
0.18256", "neighborhood radius 0.15805", "reciprocal condition number  0", "There are other near singularities as well."); constant x:
warnings about all data on the boundary of the neighbourhood and a fit; ties_x (5 values with 10 each) works; two unique x: fit with
the pseudoinverse warnings; `y ~ 1`: "invalid 'x'"; iterations = 0: "as.integer(iterations) > 0L is not TRUE"; statistics = "none": enp =
-n (-50), s = Inf, one.delta 0, trace 0 and predict(se = TRUE) gives Inf; weights NA / negative accepted.

### 8.8 loess.smooth (smooth130-lo-smooth.R)

loess.smooth(x, y, span = 2/3, degree = 1, family = "symmetric", evaluation = 50) = predict(loess(y ~ x, span, degree, family),
seq(min(x), max(x), length.out = evaluation)) exactly (difference 0); scatter.smooth only plots it.

## 9. Order of the attempts that failed (for the record)

- Tukey S: first guess (reading y of earlier flats): 10 of 124 wrong; reading the original x: 124 of 124.
- Tukey compounds with copy: the guess that copy gives copy end rules in all stages: 5 of 14; the search over (rule of stage 1,
  rule of stage 3, do.ends) found copy + do.ends = TRUE (and the inversion with the user's do.ends).
- smooth.spline ratio: full traces (factor 14 off); index ranges: 3..nk-3.
- smooth.spline Sigma: exact integral (1e-4 off); kappa fit: 0.333.
- smooth.spline `crit`: pooled GCV (80.5, wrong); original-data GCV (right); CV: pooled mean (154.6, wrong) times n/nx (right).
- loess direct, span > 1: h = max d * span (3.4 off), span^(1/p) (off for p = 1, 3), sqrt(span) (right).
- loess normalize: floor / round of 0.1 n (wrong for n = 33, 64), ceil (right).
- loess interpolation: margin 0 (3e-3 off), 0.01 (3e-3), 0.005 (1e-14); average of x[m], x[m+1] for the cut (not used after the vertices
  were seen at data values); the tie rule: nearest boundary with preference left (cars 2e-1 off) vs right (9e-14).
- loess robust: 1 or 2 or 4 or 5 rounds (wrong), 3 rounds (right) for iterations = 4.
- loess s for symmetric: unsuccessful (see 8.1).

## Implementation notes (2026-12-01, while implementing in src/smoothing; found from the recorded outputs)

- runmed's end rule "median" is smoothEnds of the vector with the data at the ends and the medians inside (R's endrule
  "keep"): its windows 3, 5, ... include interior medians (k = 7 position 10: median(6, 7, 0, 12, 11) = 7, not the data's
  10). A median that is +-B (a window of mostly missing values) is missing, also for the end rules after it.
- smooth's iter: kind "3" counts 1 when the pass changed something (0 otherwise); 3RS3R counts the first 3R's passes,
  1 when S changed something, and the second 3R's passes; 3RSR counts the first 3R's passes plus every (S, 3R) cycle,
  the last unchanged one too (16 of 16 against R, other counts 6 to 9 of 16). Kind "3" with n = 3 does not apply the
  end rule (n3: 4 3 3), n >= 4 does.
- isoreg: tied x values are one point of the minorant (ties_b, with y in another order inside the ties, gives the
  fits of ties_a), and R's `ord` takes tied x by decreasing y (ties_b: 1 3 2 6 5 4 7), which its `yc` follows; a block
  ends at the first of equal slopes (help4: knots 4 5 6 9 10, two blocks of the same fit).
- ksmooth: a missing x makes every value NA, an infinite evaluation point gives NA; a decreasing range.x gives NA
  everywhere (rStats.js: an error).
- Edge checks of the implementation (2026-12-01): loess's local fits were ill-conditioned for x scaled by 1e-8 or 1e8
  (degree 2: the columns differ by the radius squared; fits 6 to 8 off) - the local cross-product matrix is now scaled to
  a unit diagonal before its (pseudo-)inverse: x scaled by 1e+-8 within 2e-13, y scaled within 5e-15, x shifted by 1e8
  and 1e12 exact (x centred first, Choice 12; R is 0.096 off at 1e12). A constant x uses the direct surface (the fitted
  value the mean). loess's statistics through L = H G (the Hermite weights on the vertices' operators) in O(n^2 m): n =
  1500 in 0.5 s (9.6 s before); smooth.spline's leverages from the inverse once: n = 5000 in 1 s (9 s before).

## 10. Found while writing the analysis guide's chapter 8 (2026-12-01, session 52)

Every number of the chapter on R's `cars` and `Nile` was compared with rStats.js (test/guide08.test.ts). Three cars
results differed; all three were already items of the differences, and two probes give their causes:

- **loess's default statistics** (enp 4.7791 in R, 4.8268 in rStats.js): R's default approximates one.delta (D0902); with
  `statistics = "exact"` every statistic agrees to 1e-10, and the fitted values and trace of the default fit agree.
- **smooth.spline with cv = TRUE** (D0911; spar 1.4779 in R, 1.4494 in rStats.js, df 2.0000096 and 2.0000152):
  smooth130-ss-largespar.R gives df - 2 for spar 1.20, 1.21, ..., 1.50 (cars). The two agree to 3e-6 relative at 1.20 and
  part steadily, -1e-4 at 1.32, -1e-2 at 1.45, -7 % at 1.50 (rStats.js lower); lambda is the same to 3e-16. The penalty
  annihilates constants and lines to 1.3e-16 relative (measured), but times lambda (about 1e4) that rounding is a
  perturbation of the null space comparable to df - 2 near 1.5: both R and rStats.js are rounding-limited there (R's
  values are not smoother; an extrapolation of df - 2 ~ 1 / lambda from 1.30 gives 6.6e-6 at 1.50, R 6.74e-6, rStats.js
  6.28e-6). The CV criterion is flat there (349.0315226 at R's spar, 349.0315486 at rStats.js's by R), so Brent's
  search ends elsewhere. Not pursued (a conditioning limit, not a rule).
- **supsmu with tied x and span "cv"** (cars: up to 8.5 % off): smooth130-supsmu-cars.R: fixed spans 0.05, 0.2, 0.3, 0.5
  with the ties agree with R to 1e-14, and "cv" on x made distinct agrees to 7e-14; so the difference is the cross-
  validation with ties. smooth130-supsmu-trace.R (`trace = TRUE`, documented on the help page) prints for each call of
  the running-lines smoother the sums (sxx, sxy) of its last window. The smooths of the cross-validated residuals of
  the midrange (119.561) and woofer (84.0842) agree with |y - fit| / (1 - h); that of the tweeter (span 0.05, five
  points) does not (R 164.617; the formula 72.34, a refit without the point 95.41, windows extended to whole tie groups
  58.68, shrunk to whole groups NaN). Two candidates missed: stopped (D0909 updated with this).
