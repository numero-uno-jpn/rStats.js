# How R's smoothers behave (1.30.0 draft, preliminary research)

R 4.6.2 (x86_64), found in `experiments/smooth130-log.md` (section numbers in brackets). Clean room: help pages, papers
(Cleveland, Grosse and Shyu 1992; Cleveland and Grosse 1991; Green and Silverman 1994; Friedman 1984; Tukey 1977; Härdle and
Steiger 1995) and output of exported functions only. See the clean-room doubt at the top of the log.

Conventions of rStats.js: camelCase, an options object, formula + data frame for model functions (`lm(formula, data)`) and
vector forms, results with a `warnings` array (the library does not print warnings). New module suggestion: `src/smoothing/`
with an entry `rstats/smoothing`; `lowess` and `supsmu` stay where they are and are re-exported.

## Per function: R's behaviour, proposed API, reuse

### runmed, smoothEnds [log 1]
Behaviour: identical results of both algorithms; k truncated to integer, even k -> k + 1, k = 0 -> 1, k > n -> largest odd <= n
(warnings in R); endrule median (default) / keep / constant; NA via +/-Big alternating for interiors and na.rm medians at the
ends; Inf as data. API: `runmed(x, k, { endrule?, naAction? }): number[]` (+ `k` used in the result object if the owner wants the
attribute), `smoothEnds(y, k = 3)`. Reuse: none needed (a sorted window); smoothEnds is used by runmed. na.omit: see Choice 6.

### smooth [log 2]
Kinds 3RS3R (default), 3RSS, 3RSR, 3R, 3, S; twiceit; endrule Tukey / copy; do.ends. Rules in log 2.1-2.6. API:
`tukeySmooth(x, { kind?, twiceit?, endrule?, doEnds? }): { y, iter?, changed? }` (name avoids clashing with the word `smooth`).

### ksmooth [log 3]
Box (half width 0.5 bw, closed) and normal (sd 0.3706506 bw, cut at 4 sd inclusive) Nadaraya-Watson; sorted x.points, NA where
empty. API: `ksmooth(x, y, { kernel?, bandwidth?, rangeX?, nPoints?, xPoints? }): { x, y }`. Easy, direct implementation (reproduced to 5e-15).

### isoreg [log 4]
PAVA via cumulative sums; yf, yc, iKnots, isOrd, ord, fitted. API: `isoreg(x, y?): { x, y, yf, yc, iKnots, isOrd, ord?, fitted }`.
Optional extension: weights.

### supsmu [log 6]
Exists (stl.ts) and agrees with R to 1e-13 for span "cv" / numeric / bass. To add: `wt`, `periodic`; fixes: window =
min(2k + 1, n); rStats.js should drop non-finite cases like R; ties (see Choice 8). Bass is not capped at 10.

### smooth.spline [log 7]
Reproduced from output to 1e-12: basis (cubic B-splines on the knots = floor(seq(1, nx, length.out = nknots)) of the sorted unique x
scaled to [0, 1], boundary knot x4), penalty with kappa = 0.333, ratio over diagonals 3..nk-3, lambda = r 256^(3 spar - 1), banded
solve, leverages (diagonal of the hat matrix), criteria (7.3), Brent search of spar on [-1.5, 1.5] (tol 1e-4, eps 2e-8, tol1 = eps|x| +
tol/3), nknots rule, tolerance grouping, predict with deriv 0-3 and linear extrapolation. API:
`smoothSpline(x, y, { w?, df?, spar?, lambda?, cv?, allKnots?, nknots?, dfOffset?, penalty?, controlSpar?, tol? })` returning
`{ x, y, w, yin, lev, df, lambda, spar, ratio, crit, cvCrit, penCrit, iter, fit: { knot, nk, coef, min, range }, fitted, residuals }`
and `predictSmoothSpline(fit, x, { deriv? })`; `nknotsSmspl(n)`. Reuse: `chol`/`solve` (dense is enough for nk <= ~210; a banded
Cholesky is easy), `optimize` needs R's `eps` (a small private Brent is simpler), B-spline basis shared with 1.33.0 (`splineDesign`).

### loess [log 8]
Reproduced: direct surface (all of 1-3 predictors, parametric, drop.square, normalize, weights, span > 1, symmetric family); the 1-D interpolate
surface (fully); exact trace, delta1, delta2, enp, s, se, df, anova. Not reproduced: the 2-D (and higher) interpolate surface, R's
approximate delta1/delta2, `s` of the symmetric family, tie-dominated cells for fc <= 3. API:
`loess(formula, data, options)` and `loess(x, y, options)` with options `{ span?, degree?, family?, weights?, parametric?, dropSquare?,
normalize?, enpTarget?, surface?, statistics?, traceHat?, cell?, iterations? }` -> `{ fitted, residuals, enp, s, oneDelta, twoDelta,
traceHat, span, ... }`; `predictLoess(fit, newdata, { se? })` -> `{ fit, se?, residualScale?, df? }`; `anovaLoess(fit1, fit2, ...)`;
`loessSmooth(x, y, {...})`. Reuse: `solve`, small QR/Cholesky per local fit (weighted LS with <= 15 columns); `lowess` is separate.
Cost: direct is O(n^2) for the fit, the operator matrix O(n^2) memory for exact deltas.

## Choices (to be decided by the owner)

1. **loess with two or more predictors: the default surface.** Facts: R's default interpolate differs from direct by 1.4-6.2% of the y range
   (max), trace by up to 10% (log 8.5); the 1-D interpolation is fully known; the multi-D cell structure and blending not decoded.
   Options: (a) interpolate exact for p = 1; for p >= 2 use direct and document the difference; (b) p >= 2: error unless `surface: "direct"`;
   (c) another research session to decode 2-D (cost: a day of probes; risky because of the T-junction edges). Recommended: (a), and (c)
   only if the owner wants R-exact 2-D.
2. **loess statistics.** R's default approximates delta1, delta2 (-0.06% median, down to -14% / -19% from exact, log 8.4); not recovered
   exactly (n-free function of z). Options: (a) always exact deltas (simple, mathematically right; O(n^2) memory; for n > ~3000 a warning
   or an approximation needed); (b) a table fitted to R's output (z-curves per degree and d; ~1e-4 relative): matches R's se and F to 3-4 digits;
   (c) keep looking for the exact constants. Recommended: (a) with `statistics: "approximate"` accepted and documented as exact; consider (b) if
   matching R's printed numbers matters. Also `traceHat: "approximate"` (not probed) can be answered exactly.
3. **smooth.spline reproduces R's approximations?** R uses 0.333 for 1/3 in the penalty (fits 1e-4 off the exact penalised spline), a ratio over
   diagonals 3..nk-3 instead of the help page's full trace, and returns the fit of the *last* Brent evaluation with the best spar (lambda
   differs 5.5e-4 from the spar relation). Options: (a) replicate all three (matches R's df/lambda/crit to 1e-9; every R comparison works);
   (b) exact versions (fits off by 1e-4; lambda off by factors; `spar` loses its R meaning). Recommended: (a), recorded in the differences
   database as R's internal approximations reproduced (this goes against the standing rule not to imitate R's errors; the reason: spar, df and
   lambda are the user-visible results and (b) cannot be compared with R). If the owner insists on the rule: (b) for kappa and last-vs-best, (a) for the ratio range.
4. **smooth(): R's bookkeeping errors** (S's `changed` flag wrong so later stages are skipped in rare cases; endrule "copy" in compound kinds
   turns do.ends on and a user's do.ends off; 3-flats not split though documented). Recommended: S rule as measured (it is also the documented
   Tukey rule for 2-flats), always apply later stages, copy means copy, do.ends as given; document the three differences. Alternative: reproduce.
5. **runmed na.action = "na.omit"** returns uninitialised garbage in R 4.6.2. Recommended: the documented result (smoother of the non-NA values
   at the non-NA positions, NA elsewhere). Report to R is the owner's.
6. **Warnings** (even k, k > n, invalid df, Chernobyl, pseudoinverse): Recommended: follow the library convention (a `warnings` array in the result,
   R's texts), and errors with R's texts where R errors.
7. **Where R's behaviour is an accident**: ksmooth with length(y) != length(x) (reads past y) -> error; smoothEnds on n < 3 -> data unchanged;
   smooth.spline lambda = 0 (df 67 for n = 30) -> error or interpolation (Recommended: error "smoothing parameter value too extreme"); predict.smooth.spline with NA x
   (R: "vector size cannot be NA") -> NaN. Recommended as stated.
8. **supsmu with tied x**: the average of the full running-lines fit over tie groups is exact in the middle and at the end of the data, not at the start, with weights, and
   R orders y inside a tie. Options: (a) average of the full fit (documented, exact in most cases); (b) more probes. Recommended: (a) now.
9. **loess interpolation with tie-dominated cells (fc <= 3)**: unresolved (cars with span 0.3: 0.8 in the fit); default fc = floor(0.2 n span) is >= 5 for n span >= 25. Recommended: implement the rule found, record as a limit.
10. **loess family = "symmetric": `s`** not found (best candidate 2.6% off). Options: report s from the biweight weighted residuals with R's delta? use my candidate? Recommended: candidate (Cleveland's pseudovalue scale), documented as approximate; the fitted values, trace, deltas are exact.
11. **loess span > 1**: R uses sqrt(span) for any number of predictors (help says span^(1/p)). Recommended: R's (measured), documented.
12. **loess interpolate and huge x offsets** (R off by 0.1 at x + 1e12): Recommended: centre x first (exact), documented.
13. **Module layout and docs page**: a new `smoothing` entry (chapter "Smoothing" for the analysis guide) vs adding to `descriptive`/`timeseries`. Recommended: new entry, with supsmu and lowess re-exported.

## Scope questions

- Include loess for 2-4 predictors at all (direct only)? cost small (the direct code is dimension free); the interpolate part is the risk (Choice 1).
- anova.loess, predict se: cheap given exact deltas; include. loess.smooth: trivial (one line); include. scatter.smooth is a plot: out (plot data via `loessSmooth`).
- smooth.spline `cv = TRUE` with ties, `keep.stuff`, `auxM`: leave out (cv with ties is path-sensitive, Brent's path differs from R's at flat objectives: 7.3).
- `control.spar` options: include (cheap). `.nknots.smspl`: include (tabulated formula verified n = 1..6000).
- isoreg weights, `as.stepfun`, plot methods: weights optional, rest out. runmed/smooth `ts` attributes: out (arrays).
- Order of work: (1) runmed, smoothEnds, ksmooth, isoreg, smooth (small, exact); (2) supsmu additions and fix; (3) smooth.spline (B-spline basis, banded
  solve, Brent, criteria; moderate); (4) loess direct + 1-D interpolate + exact stats + predict + anova + loess.smooth; (5) the decisions on 2-D interpolation / approximate deltas.

## Size and difficulty

About 13 exported functions. Easy: runmed, smoothEnds, ksmooth, isoreg, loessSmooth. Medium: smooth, supsmu additions, smooth.spline (basis + penalty + search + predict), loess direct / 1-D interpolate / stats / anova. Hard / open: loess 2-D interpolation, approximate deltas, symmetric `s`, tie-heavy kd cells, supsmu ties.

## Re-derivation (smooth130rd)

The four rules that the first session had first suggested from memory were re-measured from R's output only (design and every
attempt in `experiments/smooth130rd-log.md`; scripts `experiments/smooth130rd-{nknots,penalty,margin}.R` with their JSON). All four
are confirmed; none of the constants was used as an input.

1. Penalty: the integral of B''_i B''_j over a knot interval, h a_i a_j + (a_i s_j + a_j s_i) h^2/2 + kappa s_i s_j h^3 (B'' = a + s (t - t0)),
   with free coefficients on the three terms, estimated from R's coefficients and lambda (linear least squares) and by 1-D fit of R's fitted
   values on 37 fits: alpha = beta = 1 (1e-11) and **kappa = 0.333000000 +- 1e-8** (not 1/3: the exact value is rejected by 4-10 orders of
   magnitude of the objective). Agrees with the earlier claim.
2. Ratio: of the 49 windows of diagonal indices (a + 1)..(nk - b), a, b = 0..6, only **3..nk-3 (1-based)** fits, to 1e-15 on 27 fits
   (nk 10..120); the nearest other window is off by 0.2, the full trace by tens of % to a factor 14. Uses the kappa = 0.333 penalty.
   Agrees.
3. `.nknots.smspl(n)`: from the table n = 1..6000 (and `fit$fit$nk` = table + 2 on 22 fits): n for n < 50; log2-linear (continuous) with node
   values 50, 100, 140, 200 at n = 50, 200, 800, 3200 (each determined by the data to about 1e-4 relative; the breaks lie in [198, 202] and
   [788, 812]); 200 + trunc((n - 3200)^0.2) for n >= 3200 (a log form is infeasible; the power is 0.2 to the 5e-5 grid). The formula
   trunc(2^(L0 + (L1 - L0)(n - n0)/(n1 - n0))), L = log2(.), reproduces all 6000 entries. Agrees.
4. k-d tree: the outer vertices are at min - 0.005 range and max + 0.005 range: **0.0050000000** (1e-9) at both ends on 9 designed sets
   (range 1..1e4, offsets up to 2e6, degree 1 and 2, spans 0.25..0.75), by solving for the vertex position where an own local fit
   matches the single cubic Hermite blend of an unsplit tree (`cell = 100`). Agrees.

## Decisions (2026-12-01)

The clean-room doubt: the owner chose to re-derive the five items from R's output by a procedure that does not rely on
memory; four were needed (the approximate-delta variable z is not, Choice 2 being exact statistics) and all four agree
(log `experiments/smooth130rd-log.md`, section above). Choices 1 to 3 decided by the owner, 4 to 13 delegated to Claude
(reviewed one by one):

1. (owner) loess: R's interpolate surface for one predictor; "direct" for two or more, documented.
2. (owner) loess statistics: always exact; `statistics: "approximate"` accepted and documented as exact.
3. (owner) smooth.spline: R's three approximations reproduced (0.333, the ratio over 3..nk-3, the last evaluation),
   recorded in the differences database as R's internal approximations reproduced.
4. smooth(): the correct forms (S as measured, later stages always applied, copy copies, do.ends as given); the three
   differences documented.
5. runmed na.omit: the documented result; R's garbage a report candidate.
6. Warnings: a `warnings` array with R's texts; errors with R's texts where R errors.
7. R's accidents: as recommended (ksmooth length mismatch an error; smoothEnds on n < 3 unchanged; lambda = 0 the error
   "smoothing parameter value too extreme"; predict with NaN x gives NaN).
8. supsmu with tied x: the average of the full fit over tie groups, documented.
9. Tie-dominated loess cells (fc <= 3): the rule found, the limit recorded.
10. loess symmetric family `s`: Cleveland's pseudovalue scale, documented as approximate (the fit itself exact).
11. **loess span > 1: span^(1/p), the help page's definition** (not as recommended: R uses sqrt(span) for every p, which
    differs from its own help page for p != 2; by the owner's rule R's errors are not imitated); a difference documented
    and a report candidate.
12. loess interpolate with huge offsets: x centred first, documented.
13. A new entry `/smoothing`, with `supsmu` and `lowess` re-exported.

Scope as recommended: loess with 2 to 4 predictors (direct); anova, predict's se and loessSmooth included, scatter.smooth
as plot data out; smooth.spline's cv with ties, keep.stuff and auxM out, control.spar and nknots included; isoreg weights
as an option; plot methods and ts attributes out. Order of work as proposed.
