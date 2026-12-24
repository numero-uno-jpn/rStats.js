# Second reading: emmeans, emmGrid, emmLinalg, emmRma (lib/src/models/)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| E1 | emmGrid.ts:251 (nullBasisOf, 291) | coxph with an aliased column: estimability is wrong (no-data cell shown as 0 with SE 0, observed cells NaN; or everything NaN) | confirmed | high |
| E2 | emmGrid.ts:1327-1333, 267, 226 | grid frequencies ignore weights of polr, clm, coxph fits: proportional/cells/outer averaging is wrong | confirmed | high |
| E3 | emmeans.ts:2485, 2526/2553 | emtrends with maxDegree >= 2 reports the covariate shifted by -floor(D/2)*h | confirmed | high |
| E4 | emmeans.ts:896-897 | contrasts with nested factors take the contrast levels from the first by group only; later emmeans/contrast is wrong or crashes | confirmed | medium |
| E5 | emmeans.ts:2496-2540 | emtrends regrid:"response" on a rank-deficient fit: all trends NaN | confirmed | medium |
| E6 | emmGrid.ts:569, 624 | lm/glm with an aliased column caused by zero weights: estimable means and contrasts are NaN | confirmed | medium |
| E7 | emmeans.ts:2505-2509 (divided, rowsOfDegree) | emtrends var:"log(x)", maxDegree 2: nonzero quadratic trend for y linear in log(x) | confirmed | medium |
| E8 | emmeans.ts:1686 | emmTest(pairs, joint:true) with a model offset throws because of rounding in the offsets | confirmed | medium |
| S1 | emmGrid.ts:1197-1199 | `at` on a covariate kept as a factor (0/1), even at its own values, drops it from the frequencies: refGrid weights and proportional means change | suspected (R may do the same) | medium |
| S2 | emmGrid.ts mixedModel (no rowWeights) | lmer/glmer prior weights are not in the grid frequencies (lm/glm's are) | suspected | medium |

All runs use `lib/rstats.mjs`.

## E1 coxph, aliased column
d: t = 1+((i*11)%23), e = i%6?1:0, 8 rows each of cells (a1,b2), (a2,b1), (a2,b2); (a1,b1) empty.
`emmeans(coxph("Surv(t,e) ~ A*B", d), ["A","B"])`
Got: emmean [0, NaN, NaN, NaN], SE [0, NaN, NaN, NaN] (rows a1b1, a2b1, a1b2, a2b2).
Expected: a1b1 NaN (no data), the three observed cells finite. `lm("t ~ A*B", d)` on the same design gives exactly that.
Also `coxph("Surv(t,e) ~ g + x1 + x2")` with x2 = x1+5: emmeans and pairs are all NaN; p-q is the same -0.4392 as without x2 and is estimable.
Cause: coxModel drops the intercept from the rows, then nullBasisOf regresses the aliased column on the kept ones with no constant. A dependence that needs the constant (A2:B2 = A2+B2-1) gives a vector that is not a null vector. Include the constant (or centre the columns).

## E2 weights of ordinal and Cox fits
3 outcome levels in a 2x2 design; aggregated rows with `weights` = counts, against the expanded rows.
`emmeans(polr("y ~ A + B", ag, {weights}), "A", {weights:"proportional"})` (clm the same; counts in t3.mjs)
Got: emmean [-0.5694, 0.7588]; expanded data, same fit: [-0.4816, 0.8466].
coxph, ties "breslow" (t15.mjs): identical coefficients [-1.856, -2.617]; refGrid weights [2,2,2,2] against [16,3,2,14]; emmeans [-1.308, -3.165] against [-1.196, -3.052].
Expected: equal, since frequency weights are the data repeated (lm and glm do this).
Cause: ordinalModel and coxModel never set `rowWeights`, so line 1331 counts 1 per row.

## E3 emtrends grid values
`f = lm("y ~ g*poly(x,2)", d)` (x 1..6 per group)
`emtrends(f, ["g","x"], {var:"x", maxDegree:D, at:{x:[3,5]}, deltaVar:0.5}).grid.x`
D=1: [3,3,5,5]. D=2: [2.5,2.5,4.5,4.5]. D=3: [2.5,...]. D=4: [2,2,4,4].
Expected [3,3,5,5] for every D (the points asked for in `at`). Without `at` the reported mean of x is off too.
Cause: `out` is built from grids[0], which is the grid at x0 - floor(D/2)h when D >= 2; x0(r) (used for the steps and for g'(x)) is read from it as well.

## E4 nested contrasts
routes oral {a,b}, iv {c,d,e}, 3 rows each; `f = lm("y ~ route + route:drug", d, {levels:{route:["oral","iv"]}})`
`p = pairs(emmeans(f, "drug", {by:"route"}))` gives a-b=-4.667; c-d=-2, c-e=-10.667, d-e=-8.667.
`p.variables` contrast levels: ["a - b","c - d"] (c-e and d-e are missing).
`emmeans(p, "route")`: estimate [-4.667, -2]. Expected iv = (-2-10.667-8.667)/3 = -7.11.
Without `levels` (iv first): levels ["c - d","c - e"], emmeans(p,"route") has no oral row and gives -6.33 for iv; `contrast(p,"identity",{by:"contrast"})` throws "Cannot read properties of undefined (reading 'rows')".
Cause: `nPer = out.length / groups.length` (here 2) assumes equal group sizes; indexIn then gets -1.

## E5 emtrends on the response scale, empty cell
`f = glm("y ~ A*B + x", D, {family:"poisson"})`, cell (a2,b2) empty (t9.mjs; binomial the same, t1.mjs)
`emtrends(f, ["A","B"], {var:"x", regrid:"response"})`: [NaN,NaN,NaN,NaN].
regrid "log" and no regrid give three finite values and, for "log", NaN only for a2b2. `emmeans(..., {regrid:"response"})` likewise.
Expected: finite for the three observed cells.
Cause: the response branch keeps NaN in `bhat` and in the covariance for the non-estimable row; every identity row then forms 0*NaN. regrid() zeroes them (BUG-emmixed-8), this branch does not.

## E6 zero weights
d: y=[5,7,6,9,11,10,8,12,13], g = aaa bbb ccc; `lm("y ~ g", d, {weights:[1,1,1,1,1,1,0,0,0]})` (coefficients [6,4,NaN])
`emmeans(f,"g")`: [NaN, 10, NaN]. Expected [6, 10, NaN]; `pairs` a-b should be -4, got NaN. glm (poisson) the same.
Cause: nullBasisOf uses all rows of the model matrix (fit.x, fit.model.x), including weight-0 rows on which the aliased column is not dependent. Drop rows of weight 0 first.

## E7 quadratic trend of a transformed variable
x=[1,2,3,4,5,6,8,10,12,15], y = 2+3*log(x); `emtrends(lm("y ~ log(x)",d), "~1", {var:"log(x)", maxDegree:2, at:{x:[2,5,10]}})`
Got: linear 3, quadratic -1.494 (SE 9e-17). Expected quadratic 0 (y is linear in log(x); `var` is documented to use the chain rule).
Cause: the second divided difference is taken in x and divided by g'(x)^2; the term in g'' is missing. Differencing in g(x) would be exact.

## E8 joint test with an offset
d: g with 3, 5, 4 rows, h u/v, o constant 0.9 (t16.mjs)
`emmTest(pairs(emmeans(lm("y ~ g + h + offset(o)",d),"g",{weights:"cells"})), {joint:true})`
Throws "linearly dependent rows need null = 0 (and no offsets)". The means' offsets are [0.8999999999999999, 0.9000000000000001, 0.9], so those of the differences are about 1e-16. Offsets 0, 0.1, 100000.3 work (F = 10.3514 each, as expected for any constant offset); 7.7 throws. glm's `offset` argument does it too (t6.mjs).
Cause: `off.some(o => Math.abs(o) > 0)`; it needs a tolerance relative to the offsets.

## S1
`lm("y ~ A + z")`, z 0/1, unbalanced. `emmeans(f,"A",{weights:"proportional"})` = [4.410, 13.756]; with `at:{z:[0,1]}` = [5.641, 14.987], refGrid weights [6,6,6,6] (sum 24 for n = 12).

## Known patterns (one line each)
- emmSummary: an unknown name in `by` is silently dropped (emmeans.ts:1287); emmTest {joint:true, by:"Z"} throws a TypeError.

## Outside my part, seen in passing
Nothing to report (rma's error for NaN yi is documented, D1057).

## Coverage
Read completely: emmeans.ts, emmGrid.ts, emmLinalg.ts, emmRma.ts. (emmOrdinal.ts not in the assignment, not read.)
Run against an independent value or identity: refGrid, emmeans (weights, nuisance, at, by, nesting), contrast (pairwise, poly to 16 levels, nested), pairs (reverse/side mirrors with delta), emmSummary, emmConfint, emmTest (row-wise, joint), jointTests (against type III F by hand: agrees), regrid, counterfactual grid (binomial with 0/1 weights, against hand means: agrees), emtrends, emmprep.
Not covered: multivariate (manova) grids, multLevs, ordinal modes other than latent, mvt/tukey quantile values themselves, bias adjustment, covReduce formulas, coxme.

Confirmed: high 3, medium 5, low 0.
