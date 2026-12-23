# rs: lib/src/random and lib/src/smoothing

Scripts: a.mjs ... i.mjs in this folder (seeds inside). R was not run; statements on R are from memory where marked.

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| RS1 | smoothing/loess.ts:686, predictLoess (`fit.s * sqrt(sum l^2)`) | `se` ignores the prior weights: should be s sqrt(sum l_i^2 / w_i) | confirmed | high | older |
| RS2 | smoothing/loess.ts:550-553, robustness loop (`if NaN return 1`, and the early `break`) | family "symmetric" with one gross outlier: NaN, or silently the outlier itself (1e8), where 1.49.1 was right | confirmed | high | NEW in 1.49.2 |
| RS3 | smoothing/loess.ts:797, loessSmooth grid | the last point of the grid passes max(x) by one ulp: its y is NaN, no warning (7-20 % of data with one decimal) | confirmed | high | older |
| RS4 | smoothing/loess.ts:731, anovaLoess `rss` | the RSS ignores the weights, while oneDelta and s belong to the weighted RSS: wrong F and p | confirmed | high | older |
| RS5 | smoothing/loess.ts:600, s / oneDelta | with unequal or zero weights oneDelta is not the df of the weighted RSS: s too small | confirmed (R probably the same, not checked) | medium | older |
| RS6 | smoothing/ppr.ts:108, solve() | ridge 1e-10 x largest diagonal: predictors whose sds differ by >= 3e5 lose the direction | confirmed | medium | older |
| RS7 | smoothing/loess.ts:482, enpTarget | the number of local parameters does not subtract `dropSquare` | confirmed | medium | older |
| RS8 | smoothing/ksmooth.ts:98, box kernel | observations at exactly half a bandwidth are in or out by rounding: depends on the unit of x | confirmed (R may do similar) | low | older |
| RS9 | random/sample.ts:278, probSampleNoReplace | without replacement, an item of weight 0 can be drawn (tiny weights), and tiny weights lose their ratio | confirmed (R's algorithm, probably the same) | low | older |
| RS10 | smoothing/ppr.ts:190, formula + weights | full-length weights with a row dropped for NaN: "one value per case" error; loess takes them | confirmed | low | older |

## Evidence
**RS1** (c.mjs, i.mjs). Weights all 4 give the same model as no weights, so the se must be equal. n = 40: `predictLoess(loess(x,y),[3,5],{se:true}).se` = 0.10731, 0.10891; with `weights: all 4` 0.21461, 0.21782 (twice). Definition: s^2 estimates sigma^2 in var(y_i) = sigma^2/w_i, so var(sum l_i y_i) = sigma^2 sum l_i^2/w_i. Simulation, weights 4 and 16, 800 replicates: sd of the prediction 0.0922, mean se 0.3361. (From memory R divides L^2 by the weights.)

**RS2** (g, h, i.mjs). x = 1..100, y = sin(x/10) + N(0, 0.1), y[50] = 99999, `{family:"symmetric", span:.3}`: 12 fitted values NaN and others wrong by up to 39.8; the warning speaks only of the NaN. 1.49.1: at most 0.015 from the fit of the clean data. y[50] = 1e9: fitted 1.04e8 around it, NO warning (1.49.1: 0.015). `surface:"direct"`, y[50] = 9999: NaN (1.49.1: 0.024). Also through loessSmooth. Right value: the fit of the data without the bad y, which a biweight fit must be near (all its neighbours are clean). By iterations at x = 46: new 5193, NaN, 6121, NaN, 6122, NaN; old 5193, 11.1, -0.88, -0.93.
Causes: (a) in the first Gaussian fit all points near the outlier have large residuals and get weight 0, so the outlier's vertices have no estimate; NaN residuals then get robustness weight 1, the outlier among them, so it comes back at full weight and the loop alternates. (b) `6 med < 1e-7 mean|r|` stops at the Gaussian fit when the outlier is > 1e8 times the noise. In 1.49.1 the empty fit was 0, which gave the outlier a large residual, and the next round recovered (also with y + 100). With random x (n = 60, span .4, 60 data sets) both versions fail at times: outlier 9999, direct: new NaN in 12 and off by > 1 in 18; old bad in 14.

**RS3** (d, g.mjs). `loessSmooth([-3.5,0.7,-2.3,-1.3,1.1,-1,-0.4,-4.3],[2,3,1,2,5,1,0,1],{evaluation:5})`: x ends at 1.1000000000000005, y at NaN. `predictLoess(loess(same, span 2/3, degree 1, symmetric),[1.1])` = 4.652701254336859, and the same call with x*10 gives 4.65270125433686. lo + (hi - lo) can round above hi, and predictLoess is NaN beyond the range. Defaults, n = 30, x ~ N(20,5) to one decimal: 33 of 500; n = 8: 76 to 100 of 400. The last point must be hi itself.

**RS4** (c, d.mjs). Degree 1 and 2, span 1e9, direct = weighted lm (fits equal to 1e-14), weights 1 and 25: anovaLoess rss = 8.758, 8.768 (the larger model has the LARGER rss, impossible for nested least squares); the weighted RSS of lm are 22.460, 22.457. F = 0.105 (p NaN) for lm's 0.0039 (p 0.951; the two F would differ a little anyway by RS5). Default surface, spans 1 and .5: rss 15.57, 2.29 for s^2 oneDelta = 124.69, 27.77. pValue NaN there too, without a warning: with these weights oneDelta(a) - oneDelta(b) or the twoDelta difference is negative (RS5).

Mild weights 1 to 4 (j.mjs, n = 60, spans 1 and .4; rss, F, p, then the same formula with the weighted RSS): `[ 45.60609845172278, 33.2641930187296 ] 4.594734454508828 0.0014537806891627486 weighted 105.94732394850062 62.281347108595234 8.682411740400408 0.000004597082091551299`.

**RS5** (c, d.mjs). The same weighted straight line (n = 30): s = 0.8608, oneDelta 30.31 (more than n!); lm's sigma 0.8956 on 28 df. Half the weights 0: s = 0.1978 for lm's 0.3006. E(sum w r^2) = sigma^2 tr(W (I-L) W^-1 (I-L)'), which is tr((I-L)'(I-L)) only for equal weights; rows of weight 0 must not count. Default loess, true sigma 1, weights 1 and 25: mean s^2 = 0.869.

**RS6** (d, f, i.mjs). y = sin(3(a+b)) + noise, a, b uniform, a multiplied by k, supsmu, nterms 1: gof 0.228 for k = 1..1e5, 23.14 for k = 1e6 (total SS 41.7). gof more than 5 times that of k = 1: 0/15 at 1e5, 10/15 at 3e5, 12/15 at 1e6. Example: a population (sd 1e6) with a proportion. A rescaled column only rescales alpha, so the model space is the same. "spline" survived 1e8 but failed for k = 1e-6 (25.8 for 0.63). Fix: scale the matrix to a unit diagonal, or standardise the columns.

**RS7** (e.mjs). `loess(x,y,{enpTarget:4,dropSquare:[0]})` has the local model 1, x: that of `{enpTarget:4,degree:1}`. Spans 0.9 and 0.6, enp 2.50 and 3.35 for a target of 4. The documentation's own rule is span = 1.2 k / target, k the local parameters (2 here, not 3).

**RS8** (g.mjs). x = .1,...,.9, y = 0 0 0 9 0 0 9 0 0, bandwidth .2, at x: 0 0 0 4.5 3 3 4.5 0 0; x*10 with bandwidth 2: 0 0 3 3 3 3 3 3 0, the documented closed window.

**RS9** (b, g.mjs). `sampleInt(5,{size:4,prob:[.3,.3,.4,1e-15,0]})`: index 4 (weight 0) in 2530 of 20000 draws; never possible. prob [.3,.3,.4,1e-17,3e-17]: index 3 drawn 0 of 20000, right 5000 (1:3). totalMass is updated by subtraction and keeps a rounding residue of 1e-16. At 1e-12: 4 of 20000; ordinary weights: 0.

**RS10** (f.mjs). `ppr("y~a+b",{y with one NaN,a,b},{nterms:1,weights: length n})` throws "'weights' must have one value per case".

## Read and tested without a fault
All 27 files read completely, and the diff.
- Generators (200000 draws, KS or chi-square against the library's own p/d functions): beta (13 shape pairs, .001 to 1e6), gamma (.01 to 1e12), noncentral chi-square, t, F and beta, exp, Weibull, logistic, Cauchy, log-normal, inverse gamma, Kumaraswamy, Pareto, triangular, Laplace, arcsine, Poisson (.01 to 1e5), binomial (13 cases, up to n > 2^31 and p 1e-17), hypergeometric (13), geometric, negative binomial, rnegbin, signed rank, rank sum; normal and uniform under the 7 x 3 kinds, with state restore.
- sample (weighted inclusion probabilities, Walker, permutations under both kinds), rmultinom, mvrnorm (2 and 3 dimensions, singular), rWishart, r2dtable (exact distribution and large totals), streams (the documented values).
- 1.49.2 changes of the generators: same draws as 1.49.1 for vector parameters.
- loess: equal to lm at infinite span (quadratic, dropSquare, parametric, weights); units, origin and order of rows, order and units of two predictors, formula with missing y, x and weight against rows removed; new = old on the ordinary random fits that ran (up to 300).
- smoothSpline: optimal for its criterion, units, order, weight scale, zero-weight row, weights against duplicates at equal lambda, derivatives, constant and linear y. runmed against brute force, reversal, affine maps; tukeySmooth reversal and affine maps (6 kinds); isoreg against an own PAVA; ksmooth normal kernel units. ppr: gof = RSS, predict = fitted, order, weight scale, formula with NaN.

Not faults: reversing x changes the default loess by up to 0.1 (rule of the k-d tree cuts) and smoothSpline by up to 0.03 (R's diagonals and knot choice); ppr weights 2 against duplicated rows differ by 0.02 (supsmu's spans count rows).

## Not reached
simulated check of rinvgauss (read only); rsignrank/rwilcox above 2^24; loess with 3 or 4 predictors; the s of the symmetric family with weights; anovaLoess of symmetric fits or more than two models; smoothSpline with cv and ties; runmed's na options beyond reading; the Knuth, Super-Duper and other kinds against R's values.
