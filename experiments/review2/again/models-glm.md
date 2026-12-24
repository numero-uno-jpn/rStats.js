# Second reading: glm, glmFamily, glmNb, glmConfint, glmAnova, gee, svyglm, simulateFit

Paths are under scratchpad/stage1/lib/src/models/. Scripts a.mjs-h.mjs are in this folder.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| G1 | gee.ts:102 | geeglm silently ignores any formula offset() other than offset(v) / offset(log(v)) | confirmed | high |
| G2 | gee.ts:408, 489 | corstr "unstructured" indexes alpha by row position in the cluster, not by waves | confirmed | high |
| G3 | gee.ts:1087-1098 | geeAnova refits drop `levels`: a numeric column made a factor by levels is tested as numeric | confirmed | high |
| G4 | svyglm.ts:131-179 | rows with missing x/y are dropped by glm but still counted in n; dispersion NaN, SE/df/p wrong | confirmed | high |
| G5 | gee.ts:1158-1169 | geeQIC: quasipoisson, quasibinomial, inverse.gaussian, quasi give Q = 0 silently | confirmed | high |
| G6 | svyglm.ts:159-163 | svyglm with an aliased or constant column throws a TypeError | confirmed | medium |
| G7 | gee.ts:1087-1098 | geeAnova(fit) of a fit with levels on the response: "the response must be numeric" | confirmed | medium |
| G8 | glmNb.ts:888-895 | glmNbAnova compares fits of different responses (same n) without error | confirmed | low |
| G9 | simulateFit.ts:81, 108 | simulateLm / simulateGlm (gaussian) on y ~1e200 return all NaN without warning (rss overflows) | confirmed | low |

## G1 offset() ignored
d = {y, x, id, tt}, Poisson; geeglm("y ~ x + offset(sqrt(tt))", d, {id:"id", family:"poisson"}).coefficients
-> [2.314, -0.505], identical to "y ~ x". glm with the same formula: [-0.351, 0.103] (independence GEE must equal glm).
Same for offset(tt/10) and offset(log(tt+1)). offset(log(tt)) is right.
Cause: the regex takes only a name or log(name) out of the formula; anything else reaches design(), whose d.offset
geeglm never reads. geeAnova and geePredict inherit it.

## G2 unstructured and waves
y=[1,2,4, 2,2,5, 3,5,6, 1,4,4, 2,3,7, 4,4,8], id = rows of 3, wv = 1,2,3; "y ~ 1", corstr "unstructured", waves "wv".
As given: coef 3.929, alpha [0.450, -0.454, -0.115]. Rows 1 and 3 of clusters 0, 2, 4 swapped (waves travel with them):
coef 3.847, alpha [0.115, -0.456, 0.199]. Expected identical: waves identifies the positions (independence,
exchangeable, ar1 are invariant in a.mjs). A cluster missing a wave likewise puts pair (1,3) into alpha (1,2).
Cause: pairIndex(j, k, maxSize) uses the positions j, k within the cluster in correlationMatrix and pairMoments;
waves is read only for ar1.

## G3 geeAnova and levels on a predictor
data y, x, id, dose in {1,2,3}; f = geeglm("y ~ dose + x", data, {id, family:"poisson", levels:{dose:[1,2,3]}});
geeAnova(f).values -> dose row [Df 1, X2 304.8]. Expected Df 2, X2 392.97 (what the same call gives with dose as
strings "d1".."d3", an identical model). The x row agrees, the dose row is of another model.
Cause: refitForAnova builds options without fit's levels (they are not stored in fit.model). The last prefix is the fit
itself, so only earlier terms are affected.

## G4 svyglm with a missing value
x=[[1],[2],[NaN],[4],[5],[6],[7]], y=[1,3,2,5,4,7,9], weights [1,2,1,3,1,2,1].
-> se [0.4646, 0.1175], p [0.5385, 0.000215], dfResidual 5, dispersion NaN.
Expected, as the same call with row 3 removed gives: se [0.4712, 0.1192], p [0.5507, 0.000714], dfResidual 4, dispersion 0.611.
D1315 says the complete rows are taken "and n their number"; the doc comment says rows must be complete, yet no error.
Cause: n = w.length of all rows; scaled[i] (all rows) is paired with mu[i] (kept rows), and the loop to n reads
pearson[n-1] = undefined.

## G5 geeQIC
Same data and fit: family "poisson" Q = -10.72, QIC 25.72; family "quasipoisson" (same coefficients, same CIC) Q = 0,
QIC 4.28. binomial Q = -79.87; quasibinomial Q = 0. inverse.gaussian log: Q = 0.
Expected: the quasi-likelihood of the variance function, or an error. D1265 does not cover a returned Q of 0.
Cause: the if/else chain has gaussian, binomial, poisson, Gamma only; q stays 0.

## G6 svyglm aliased column
svyglm([[1,2],[2,4],[3,6],[4,8],[5,10],[6,12],[7,14]], [1,3,2,5,4,7,9], {weights:[1,2,1,3,1,2,1]})
-> "Cannot read properties of undefined (reading '2')". Also for a constant column beside the intercept.
Expected NaN for the aliased column (as glm), or a clear error. Cause: vcovHC's matrix has no row for the aliased
column while ec and p count it (dfResidual = n - p would also need the rank).

## G7 geeAnova and levels on the response
geeAnova(geeglm("f ~ x + g", data, {id, family:"binomial", levels:{f:["n","y"]}})) -> Error "the response must be
numeric"; the same model with f coded 0/1 gives the table. Cause: as G3.

## G8 glmNbAnova
one = glmNb(x-less, y2), a = glmNb(x, y) with y2 = y + (i % 5): glmNbAnova(one, a) returns LR 32.3, p 1.3e-8.
glmAnova refuses the same ("not all fitted to the same response"). Also geeAnova(full, reduced) accepts a reduced
model of another response (only term labels and rows are checked).

## G9 simulate at 1e200
simulateLm(lm("y~x",{x, y: [1,3,2,5,4,7].map(v=>v*1e200)}), {seed:1}) -> six NaN, no warning; simulateGlm the same.

## Coverage
Read completely: glm.ts, glmFamily.ts, glmConfint.ts, glmAnova.ts, svyglm.ts, simulateFit.ts; gee.ts and glmNb.ts
with comment lines filtered out.
Ran: glm, glmSummary, glmResiduals (through other checks and padding), glmHatvalues, glmRstandard, glmCooksDistance,
glmPredict, glmConfint, glmAnova, negativeBinomial, glmNb, glmNbAnova, thetaMl, thetaMd, thetaMm, geeglm, geeVcov,
geeSummary, geePredict, geeAnova, geeQIC, svyglm, simulateLm, simulateGlm.
Checked and right: integer weights = replicated rows (glm, glmNb, theta*); change of units of x (1e±200); 12
family/link combinations: confidence limits against independent offset refits, score of the deviance ~0, anova
deviance against a direct fit; svyglm against geeglm independence sandwich; predict with new data, factor levels,
contrasts, offsets; no fault found in glm, glmFamily, glmConfint, glmAnova.
Not covered: separated data and boundary fits, extreme families/links, gee jack/fij against an independent
computation, userdefined/fixed zcor, glmNb's multiple-maxima paths.

Confirmed: high 5, medium 2, low 2.
