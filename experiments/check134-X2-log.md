# 1.34.0 X2: options never compared with R, and polyroot's multiple roots (log)

Agent X2 of the 1.34.0 check (briefs/check-2026-12.ja.md, X2; briefs/check-2026-12/2-tests.ja.md 1c;
briefs/check-2026-12/fix-done.ja.md, the polyroot note). R only in Docker; every script checked with
`node scripts/r-experiment-check.mjs` before it ran; `docker ps` checked for another rstats-oracle container first.
Clean room: only exported functions, their help pages and their outputs.

## 0. The list (2026-12-02 15:40)

Re-ran the check's scripts (briefs/check-2026-12/scripts/listexports.mjs, map2.mjs, opts.mjs) in /tmp on the current
tree: 29 functions, 35 keys are named neither in a test that reads R's values nor in a fixture or experiment JSON (the
brief's 39 keys in 33 functions included the mvtnorm functions' `abseps` and integrate's `absTol`, which the fix of
qmvnorm's sigma and other work have touched since; they are covered here anyway):
icc r0; netleague bracket, separator; pearsonTest nClasses; predictRmaMv gamma2Levels; regtest retFit; rfree1way
strataRatio; pretty shrinkSml; grad / hessian / jacobian zeroTol; nlm steptol; uniroot fLower, fUpper; clmmPredict
conditional; clmNominalTest / clmScaleTest scope; dummyCoef useNa; mleProfile which, maxsteps; forecastEts npaths;
ndiffs / nsdiffs maxD; stlm etsModel; tsclean replaceMissing, iterate; tsoutliers iterate; bs warnOutside; biplotData
variableNames; boxplotData doConf, doOut; funnelPlotData contourCentre; labbePlotData plim; lmDiagnosticsData idN,
cookLevels; plus pmvnorm / pmvt / qmvnorm / qmvt abseps and maxpts, integrate absTol, nlm fscale and ndigit.

## 1. Probe: what R's plotting functions return (15:46, experiments/check134-X2-probe1.R, amd64, exit 0, 15 s)

- metafor's funnel() returns a data frame of the points only (x, y, slab): the contours are drawn, not returned.
- meta's funnel() returns a list (xvals, yvals, ..., contour.levels, col.contour, text.contour): the levels, not the
  contour lines.
- metafor's labbe() returns x, y, cex, pch, col, bg, ids, slab: plim is checkable on cex (plim = c(1, 5) gives cex
  from 1 to 5).
- boxplot.stats(do.conf = FALSE) gives conf = numeric(0); do.out = FALSE gives out = numeric(0).
So contourCentre is compared with the definition (centre +- qnorm((1 + level) / 2) se, computed in R), and plot.lm's
id.n / cook.levels with R's diagnostics (residuals, rstandard, cooks.distance, hatvalues): plot.lm returns nothing.

## 2. The oracle oracle/options134.R (15:50)

First check: refused for a list key `args` and a parameter `ma` (forecast's ma()), and `unclass`; renamed to `opts`,
`margs`, and the basis as matrix(as.numeric(.)). Then passed.

## 2 (cont.). Running the oracle (15:52-16:22)

- Run 1 (amd64, 9 min): killed (exit 137, the container's 1.5 GB) during the mvtnorm section: pmvnorm with abseps
  1e-9 and maxpts 1e7, then qmvnorm with abseps 1e-6 and maxpts 1e6 (each quantile many probabilities). Reduced to
  abseps 1e-7 / maxpts 1e6 (later 1e5) and qmvnorm / qmvt abseps 1e-4; progress messages added per section.
- Run 2: `anxiety` not found (irr's data are not attached); run 3: `irr::anxiety` is not an export; then
  `data("anxiety", package = "irr")`.
- To find the remaining errors fast, experiments/check134-X2-dev.R (the oracle without the mvtnorm section, output
  experiments/check134-X2-dev.json; amd64, exit 0, 55 s). Its output showed: my perl rename of `args = ` had also
  changed `method.args =` into `method.opts =` (all numDeriv cases errors): restored. integrate's first integrand
  (exp(-x) cos 5x on (0, 4)) converged in one subdivision, so abs.tol changed nothing: sin(30x) exp(-x) on (0, 10)
  instead (15 subdivisions by default, 9 with abs.tol 1e-2). pretty(c(1, 1 + 1e-9)) does not depend on shrink.sml;
  c(100, 100) and c(0, 0) do (80/95/50 and -1/-0.5): both kept. stlm(etsmodel = "MAdN") warns "The ETS model must be
  non-seasonal. I'm ignoring the seasonal component specified." and fits ETS(M,A,N).
- Run 4 (16:06): complete. jsonlite's `digits = NA` writes 15 significant digits: changed to `digits = I(17)` (a last
  digit mattered in the hat values and the funnel contours). The numDeriv case with d = 1e-3 and zero.tol 1e-8 has
  steps of 1e-9 for x1 = 1e-6: both R and rStats.js return noise there (f11 = 4273 for 9; the off-diagonal differs by
  3e-7 between them): replaced by d = 0.05. pmvt's case with abseps 1e-7 and maxpts 1e6 took 10 s in rStats.js (its
  maxpts counts points per shift, 12 shifts: 12 times mvtnorm's budget for the same number): abseps 1e-5, maxpts 1e5.

## 3. Comparisons and what they found (16:00-16:25)

Agree with R (to 1e-12 or the stated tolerance): numDeriv zeroTol/eps/d/r (grad, jacobian, hessian 1e-15..1e-13);
uniroot fLower/fUpper (root to 5e-15, the same iterations and estim.prec; the same-sign error); integrate absTol
(value 1e-16, the same subdivisions; abs.error to its rounding at 1e-14); pmvnorm/pmvt abseps and maxpts (within the
sum of the two error estimates; R randomised); qmvnorm/qmvt abseps (the probability at R's quantile within 2 abseps of
p, at rStats.js's within abseps); icc r0 (1e-15); pearsonTest nClasses (1e-15); predictRmaMv gamma2Levels (1e-15,
numeric and named levels, with tau2Levels; an unknown level an error in both); rfree1way strataRatio (draws to 4e-16,
groups and blocks); netleague bracket and separator (exact strings); pretty shrinkSml (exact); clmNominalTest /
clmScaleTest scope (1e-8 / 1e-13); clmmPredict conditional (against R's fit's ranef by the model's formula, 3e-6);
mleProfile which (index); ndiffs maxD; nsdiffs maxD (seas); stlm etsModel (the same models, log-likelihood at least
R's); tsoutliers iterate (non-seasonal 1, 2, 4; seasonal 3); tsclean iterate / replaceMissing (non-seasonal); bs
warnOutside (basis and warning); boxplotStats / boxplotData doConf, doOut; labbePlotData plim (cex to 3e-15);
lmDiagnosticsData idN (R's order of |residuals|, |rstandard|, cooks.distance) and cookLevels (r = sqrt(D p (1-h)/h)
with R's rank, up to R's largest hat value); funnelPlotData contourCentre (centre +- qnorm((1 + level)/2) se);
biplotData variableNames (R's column names).

Found and fixed:
- **forecastEts's simulated intervals** (npaths): the mean agreed, the intervals differed at the level of the
  simulation (1.3e-2 with 100 paths, 4e-4 with 5000). Probe 2 (experiments/check134-X2-probe2.R, amd64, exit 0):
  with one path R's interval ends are the simulated value, and e1 = y1 / (l b) - 1 = -0.02122 = rnorm(1) after
  set.seed(1) times sigma: the same draws in the same order as rStats.js (rStats.js with one path: equal to 1e-15).
  So the quantile: of the nine types, type 8 reproduces R's 80 % and 95 % limits for 100, 1000 and 5000 paths to
  5e-15 (type 7, which rStats.js used: 1.3e-2 .. 4e-4; type 9: 2e-3 .. 2.5e-5). Changed to type 8.
- **regtest**: (a) on an rma fit R refits with the fit's method and test (DL: zval -0.838 vs rStats.js's REML
  -0.803; knha: a t test with dfs 11): now the fit's; (b) predictor "ninv" took 1 / (i + 1) for want of sample sizes.
  R (probe 2): plain vectors give "No sample size information available to use this predictor."; with ni (or the ni
  attribute of escalc's yi) 1 / ni. Now an option `ni`, and that error without it. (c) model "lm" regressed yi / sei
  on (1, 1 / predictor), right for "sei" only; now on (predictor / sei, 1 / sei) (for "sei" the same columns, the same
  bits): "vi" and "ninv" now agree with R to 1e-15.
- **dummyCoef useNa** with treatment contrasts: the whole interaction was NaN; R has NA only in the cells that use the
  aliased coefficient (c:v), 0 in the others. A column that is 0 in a cell now adds nothing (no change of bits
  elsewhere: adding +0 or -0 to a sum that starts at +0).

Differences kept (knownDifference in the test, entries proposed):
- nlm: steptol 0.01 / 0.3 and ndigit 4 stop early in both with the same code (2, 2, 3) at different points (rStats.js's
  iterations are its own: 42 to R's 23 by default). Converged cases agree to 1e-5.
- pearsonTest(nClasses = 3): no degrees of freedom; R statistic 0.4 with p 0, rStats.js an error (design rule 1).
- netleague: netmeta's defaults are bracket "[" and separator "; " (rStats.js "(" and " to ").
- mleProfile: which by name fails in R ("subscript out of bounds"); maxsteps: R's first step on each side is the plain
  one, then it continues with smaller steps (13 points for rStats.js's 5 with maxsteps 2, del 0.5; optim131-log 156).
- nsdiffs(test = "ocsb", maxD = 2): R 1, rStats.js 2: the OCSB lag by AIC (D0804): on the seasonal difference lag 3
  gives -1.71 (above the critical -1.89), lag 2 (R's) -1.92.
- stlm(etsModel = "MAdN"): an error; R warns, replaces the third letter and fits ETS(M,A,N).
- regtest(model = "lm", retFit = TRUE): R returns the lm fit, rStats.js none.
- pmvnorm / pmvt maxpts: points per shift (12 shifts) in rStats.js, all function values in mvtnorm.

## 4. tsoutliers' first pass with adjacent outliers (16:12-16:18, unresolved)

USAccDeaths with 10, 40, 41 scaled by 1.6, 0.5, 0.55: R's tsoutliers(iterate = 1) flags 10 and 40, iterate = 2 also
41; rStats.js flags 41 in the first pass. Probe 3 (experiments/check134-X2-probe3.R, amd64, exit 0): R's own robust
mstl, seasadj and supsmu give the remainder of 41 as -3950.4 against the fence -1222.8, the same numbers as rStats.js
(so the documented first pass, log tsmeta120 58, would flag it). Probe 4 (experiments/check134-X2-probe4.R, amd64,
exit 0): candidates (supsmu on time(x), the plain remainder, a non-robust mstl) all flag 10, 40, 41; R flags [40, 41]
for the pair alone, [10, 40] for the three, and nothing for three adjacent outliers (40, 41, 42) where every candidate
flags 3 to 6 points. R's first pass is not the documented rule when outliers are adjacent; not resolved (no further
probes: the rule is in forecast's code, which is not read). Recorded as a knownDifference.
The same cause probably makes tsclean of that series with missing values (replaceMissing false) differ by 3e-3.

## 5. polyroot's multiple roots (15:52-16:05, 16:15-16:20)

- The method of minRootModulus (src/timeseries/arima.ts) for every root: the eigenvalues within 5 % of each other's
  modulus (single linkage; an 8-fold root spreads by eps^(1/8) = 1.1e-2, neighbours 0.77 of that apart) form groups;
  m of a group (all, then fewer, those nearest the group's centroid) are one m-fold root when at the root w of the
  (m-1)-th derivative (Newton from their centroid) the Taylor coefficients 0..m-2 are below 4 (n+1) eps times the same
  with absolute values; then all m are w. The rest keep the eigenvalue + 3 Newton steps.
- First run: (1 - 0.9z)^2 gives 1.1111111111111112 twice (was 1.11111109621 and 1.11111112601), (1 - 0.9z)^3 three
  times, (z+1)^8 -1.0000000000000002 eight times, (z^2 - 2z + 2)^2 1 +- 1.0000000000000004i twice, the double root next
  to -3.33 exact; 0.9 / 0.900001 resolved (8.9e-11).
- Bits elsewhere: 20000 random polynomials of degree 2..13 (coefficients over 6 decades): all roots bitwise equal to
  the old code; z^50 - 1 and z^200 - 1 equal; degree 100 as fast.
- oracle/polyroot134.R (arm64, exit 0; Rmpfr for the quadratics' exact roots, as helpers134): 30 cases. R gives the
  centres of real multiple roots (2e-11 for the eight-fold), but splits complex double / triple roots by 7e-9 .. 3e-8
  and is 1e-8 .. 1e-7 off for multiple roots next to other roots (non-conjugate pairs); rStats.js is within 2e-15 of
  the built roots in all of them. Close roots: merged below about 2e-7 relative (0.9 / 0.90000001 and 0.9 / 0.9000001,
  as R), resolved above, within 16 eps / gap of the exact roots (R slightly better at 1e-4: 3e-13 to our 4e-13); the
  cubic with roots 1 and 1.000001: rStats.js 6e-10 from the built roots, R 5.6e-8 and complex.
- First version of the test failed on these (expectations, not the code): the complex multiple roots added to R's
  inaccurate list; the merge threshold is 2e-7 (n = 2: (gap / 2)^2 <= 12 eps 3.24), not 3e-8.
