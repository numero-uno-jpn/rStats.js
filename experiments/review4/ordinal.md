# Part "ordinal": review of 1.49.2

Run any script with `fnm exec --using=v24.19.0 -- node <file>` in this folder (`h.mjs` = loaders, seeded data).

| id | file:line | fault | status | severity | kind |
|---|---|---|---|---|---|
| O1 | clm.ts clmFit (`scaleCentring`, `singular = !(eMin > sqrt(eps) eMax)`), clmCore.ts clmEvaluate with `sCentre` | scale covariate far from 0 (year, date) + location `offset()` whose mean is not about 0: code 1 "Hessian is numerically singular", every SE, z, p, Wald and profile limit NaN | confirmed | high | new |
| O2 | emmOrdinal.ts, clmm branch (`nonEstimableBy(train, ...)`) with clmm.ts (column dropped without intercept) | emmeans/pairs/jointTests of `clmm("y ~ 0 + g ...")`: estimable means NaN, and jointTests gives a wrong p-value | confirmed | high | new |
| O3 | clmm.ts `far` (threshold 1000 half-ranges) | product or square with a covariate 200 to 1000 half-ranges from 0 (year, date): SE wrong (7 % to 50-fold too small) or NaN; correct just above the threshold | confirmed | high | incomplete |
| O4 | clm.ts clmFit (location, `nominal`, `scale` product terms are centred column by column only) | `date*trt` in clm: SEs NaN, code 1 (with a warning) for a date range of 30 days; `scale: "~ z*h"`, `nominal: "~ z*h"` at +45000 the same | confirmed | medium | incomplete |
| O5 | emmGrid.ts mixedModel null basis (`fixedRows(data)` without `weighted()`) | lmer, glmer with a cell of weight 0 only: estimable cells NaN (repaired for lm and glm) | confirmed | medium | incomplete |
| O6 | clm.ts, `outOfRange && centring !== undefined ? rowsDisordered(...)` | scale covariate far from 0 with a numeric `nominal`: the order at nominal = 0 is no longer asked, a valid fit becomes "fit is invalid" (-3) | confirmed | medium | new branch (1.49.1 failed there too) |
| O7 | clm.ts doc of `clm`, code -3 | `nominal: "~ z*h"`: code 0 at z, -3 at z + 30 with the same fit; the doc says a change of origin alone does not do this | confirmed | low | incomplete / claim |

## O1  `node f1.mjs`, `node a3.mjs`, `node h1.mjs`
clm("y ~ x + offset(o)", d, {scale: "~ z"}), z = 2015..2022, o about 5 (a log exposure), n = 200:
- new: logLik -186.02613, code 1, all SE NaN, clmConfint all NaN
- old: same logLik and coefficients, code 0, SE 0.210691 0.216348 0.181223 0.0000945797
- new with o - 5: code 0, the old SEs to 6 digits
Why old is right: a constant in the offset goes into the thresholds (theta - x b - o), so o and o - 5 are one model with one
SE for the slope, zeta and the thresholds. The maximum is right (checked by brute force, a2.mjs).
Frequency of code != 0 in 15 data sets (old: 0 in every case); ratio = |middle| / half-range of z:
offset mean 3: 5 at ratio 300, 15 at 600; mean 5: 2 at 100, 14 at 200, 15 at 300; mean 8: 9 at 50, 15 at 100.
Cause: in the centred coordinates the offset enters times gamma = exp(-sum centre_t zeta_t), so the information on zeta is
about (offset x centre)^2 and the eigenvalue ratio of the unscaled Hessian passes sqrt(eps). The Hessian should be judged
after scaling to a unit diagonal, or the mean offset be moved to the thresholds, or the uncentred result be kept where it converged.

## O2  `node h1.mjs` (end), `node c1.mjs`
d = ordData(1,120):
- clmm("y ~ 0 + g + x + (1|s)"): emmeans "g": new [NaN, NaN, NaN]; old [-0.1915, -0.02562, -0.6199]; the same model with an
  intercept, "y ~ x + g + (1|s)" (logLik -149.277 both): [-0.1915, -0.02562, -0.6199] in both versions. All modes are NaN.
  jointTests: empty; right 0.3863 (g), 2.66e-6 (x).
- clmm("y ~ 0 + g + (1|s)"): emmeans [-0.1769, -0.08965, NaN], the third is -0.4914; jointTests p for g 0.8332; right 0.628
  (old, df 2). No warning.
- clmm("y ~ 0 + g*h + (1|s)"): third mean NaN, joint p 0.7737/0.6858/0.7756 for 0.6814/0.5354/0.4214 (y ~ g*h + (1|s)).
Cause: the last level's column is now dropped because of the thresholds' constant, but the null basis is made from the design
WITHOUT a constant column, where the dropped column is independent of the kept ones. The clm and polr branches add it ([1, ...r]).

## O3  `node b2.mjs`, `node b3.mjs`, `node b4.mjs`
Last SE divided by the SE of the same data with the origin subtracted (the coefficient of a product does not depend on it):
y ~ z*g + (1|s), z in 0..20 plus c: c = 2000 0.941, 5000 0.366, 9000 0.068, 9900 0.051, 10500 1.000 (code 0 throughout).
y ~ x*z: 0.997, 0.654, 0.148, 0.111, 1.000. y ~ z + I(z^2) (seed 4): 0.873, 0.116, 0.020, then 1.000 at 9900.
- year 2015..2022, "y ~ year*trt + (1|id)", seed 3: SE 0.128289, p 0.0946; with year - 2018 SE 0.119776, p 0.0734.
- dates 45000..45099, seed 3: code 1, SE NaN; with date - 45000 SE 0.00961, p 0.0367. Seed 2: 0.00819 for 0.00851.
The only message besides code 1 is the one on scales. 1.49.1 has the same numbers: the repair starts too late
(it is right wherever it runs).

## O4  `node i1.mjs`, `node a1.mjs`, `node a5.mjs`
clm("y ~ date*trt"), n = 240: dates 45000..45029 or 45000..45013: NaN SE in 6 of 6 data sets, new and old; right with
date - 45000. 100 days: right. new-departures.md says that rStats.js gives "the fit of x at every origin tried" for clm.
scale ~ z*h: at +2000 repaired; at +45000 the maximum is right, SE NaN.

## O5  `node e5.mjs`
lmer("p ~ g*h + (1|s)", weights 0 for all rows of cell b:v). emmeans g,h: new [NaN, NaN, .4182, NaN, NaN, .1905]; without
those rows [.05948, 1.243, .4182, .4939, NaN, .1905]. Weight 0 and no row are one likelihood, so only b:v is not estimable.
glmer the same. (1.49.1 stopped in the fit.) lm and glm now give the right cells.

## O6  `node i1.mjs`
clm("y ~ g", {scale: "~ z", nominal: "~ x"}), z + c: c = 0, 2000: code 0; c = 20000, 45000: code -3 with the same logLik
-147.546076, zeta 0.0647162, SE 0.0209309. At moderate origins the rule is "out of order at x = 0 AND in a row"; in the
branch for thresholds that overflow only the rows are asked. A test at the nominal value 0 in the centred coordinates would agree.
clmNominalTest gives a NaN row there (a4.mjs).

## O7  `node a5.mjs`
seeds 1 and 3, nominal ~ z*h: code 0 at c = 0, -3 at c = 30, 2000 (same logLik and SE). Same as 1.49.1.

## Tested without a fault
- clm: centring of scale and nominal at +5 to +2.46e6 and -2000, links, thresholds, weights, scale offsets, clmPredict (SE,
  intervals), fitted values; with a location offset the maximum against brute force; refit at 8 and at 1 half-ranges (900 fits);
  profile limits against refits with the value held (one far location limit could not be checked: the refit did not converge);
  convergence, slice, anova, scale and nominal tests, except where exp(kappa) overflows (+45000).
- clm nominal terms with calls (log, factor, I, products) against computed columns, Theta included.
- clmm: random slopes in units 1e-5 to 1e4 and origins to 45000, two terms, bounds, links, weights, start, conditional
  predictions; quadrature with slopes of 0 against numerical integration; logical, numeric and nested groups.
- polr: offsets in every form against clm, missing offsets, profile limits in units 1e-200 to 1e200.
- multinom: 400 small data sets, separated or not (the new check changed one, rightly); btm missing and 0/0 contests; loglin typed arrays.
- Clashing names (g with level 2 beside g2): clm, clmm, polr, multinom, lm, glm, lmer, glmer, Cox, aov against renamed data.
- emmeans: weights against duplicated rows for 12 kinds of fit (array, column, missing rows, zero weights); scale far from 0 in
  all modes; `offset` option against `at`; polr's offset argument; counterfactual offsets by brute force; log bases; poly to 40
  levels; tukey to sidak; nested labels; emtrends (degrees, log, response, non-estimable, factor); jointTests with offsets; Cox
  aliased columns and no intercept.

## Not reached
emmprep, option-name checks, multinom with 130000 rows, `nuisance` with weights, regrid with bias adjustment on log bases,
manova grids, format of these results, clmm with more than two crossed slope terms.
Older, not counted: multinom misses about 8 % of the separated small data sets (20 of 241, SE near 5e4, no warning; `node g1.mjs`), as in 1.49.1.
