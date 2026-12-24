# robustord: review of the third round (clm, clmm, emmOrdinal, nls, polr, rq, rqPolish)

| id | file:line | finding | status | severity | age |
|---|---|---|---|---|---|
| R1 | clm.ts profileLimits (`reach`, `stopsShort`), clmCore.ts newtonFit | clmConfint (profile) takes 10 to more than 60 s on ordinary small data when the same factor is in scale and nominal (8 of 93 random data sets above 9 s; 1.49.1 and mid below 0.8 s) | confirmed | medium-high | new in this round |
| R2 | same | clmConfint with a scale covariate far from 0 (scale ~ year, n = 85 to 107): 7 to more than 18 s, then infinite limits; epoch seconds with x * g + x^2: one slope 10 s | confirmed | medium | mid is slow too; 1.49.1 returned NaN at once |
| R3 | rq.ts rqFarModel (`if (c.dependent ...) return undefined`) | x + x^2 with origin/spread above about 1.5e6 (epoch seconds within 20 minutes): the design is called dependent, the code falls back to the raw columns: SE 5e-9 or NaN, F = 4e13 or negative, interval of width 0, no warning | confirmed | medium | new for nid and F: mid within 5 to 40 % in most cases; 1.49.1 stops with an error in the fit |
| R4 | clm.ts profileLimits (`failed` is not used with `follows`) | a limit whose search stopped short is returned without a warning: LR 1.05 (1.05 to 15) instead of 3.84 | confirmed | low | incomplete (1.49.1 gave the estimate itself, worse) |
| R5 | clm.ts profileLimits (upper scale limit) | where the LR has an asymptote below 3.84 the limit returned is a finite number (21.3, LR 0.65) where the likelihood breaks down in rounding; other data give Infinity with the warning | confirmed | low | incomplete, as 1.49.1 |
| R6 | rqPolish.ts tiedRankLimit | limits of tied data depend on the sign of a covariate (x or -x: 158 of about 491 tied data sets change a limit), and one limit in 2242 (-3) is one that no small noise gives | confirmed | low | new (mid: -1.288) |
| R7 | clm.ts independentColumns | integer x = 1e8 + 0..30 and epoch milliseconds within 30 s: dropped without the warning that repairs.md promises; clmm warns, polr keeps the column | confirmed | low | incomplete |
| R8 | clmm.ts | random slope (x &#124; id): a boundary maximum is returned that is not the highest; adding a constant to x changes logLik (-91.029 to -90.930) and predictions by up to 17 % | confirmed | medium | older (same in mid and 1.49.1) |

Data are made by the scripts in this folder (seeded, no outside data). Run them with `fnm exec --using=v24.19.0 -- node <file>`.

## Evidence
R1. `node hang.mjs` (seed 117 of clm1.mjs): clm("y ~ g", {link: "probit", threshold: "symmetric", scale: "~ h", nominal: "~ h"}), n = 143, 4 levels, converged (code 0). parm gc: old 1.85 s, mid 1.75 s, new 60.5 s, the same limits (-0.82533, 0.51380) to 9 digits; parm hv did not end within a further 100 s (old: error after 17 ms). `node drive.mjs ./prof2.mjs 1 400 9000 90` (y ~ x or x + z, scale and nominal ~ h): 8 of 93 above 9 s: seeds 18, 21, 22, 33, 61, 90, 91, 93. `node to.mjs`: old and mid need 0.2 to 0.7 s for each of these (three of them with limits, five with an error). Seed 33 (n = 46, logit, flexible): 6.6 + 18.8 s. Suspected reason: a search stopping short is an exception in `reach`, which halves the way up to 6 deep, twice at each level; each search is up to 200 Newton steps of up to 60 halvings. It is not a wrong number, but it blocks a browser page.

R2. `node t33.mjs 23 '[1990,1]' n`: gc 13.0 s (mid 16.4 s). `'22 [1990,1]'`: 5.6 + 6.8 s (mid the same). `28 [45000,10]` and `29 [45000,10]`: no answer in 18 s, new and mid. `node slow.mjs 1 n` (y ~ g * x + I(x^2), probit, 1.7e9 + 86400 v): x 10.1 s, limits right there (mid was quick and wrong).

R3. `node rq12.mjs`: rq("y ~ x + I(x^2)", tau 0.4), n = 40, x = origin + 0..20. The fit does not depend on the origin; SE 0.00677 and F 27.186 at origins 0 to 2e7. The right value is therefore the one at origin 0.

| origin | new SE | mid SE | new F | mid F |
|---|---|---|---|---|
| 2e7 | 0.0067748 | 0.0068785 | 27.1857 | 26.37 |
| 3e7 | NaN | 0.0071512 | -2.1e13 | 24.40 |
| 5e7 | 5.3e-9 | 0.0076793 | 4.4e13 | 21.16 |
| 1e8 | NaN | 0.01206 | -1.0e15 | 8.65 |
| 1.5e8 | 2.6e-10 | 0.0061 | 1.9e16 | 33.3 |

`node rq11.mjs`: x = 1.7e9 + 60 v (epoch seconds, 20 minutes): t NaN, F -6.7e12, interval (-32.8, 56.6) instead of (11.34, 12.42); mid t -5.27, F 27.76. No warning in any of them. Interval and the test over several tau are as wrong in mid. The coefficient itself is still right (-0.0353).

R4. `node lr33.mjs`, `node to2.mjs 18|33|91`. The LR is found by refitting without x and with offset(b x). Seed 18: the limit is 0.00784, LR there 1.05. Seed 33: limit 0.00167, LR there 15.0 (3.84 is passed at 0.00224). Seed 91: 0.00739, 3.84 is passed at about 0.0011. The LR jumps at 0+ (in the group h = 1 the scale can go to 0 and leave its slope free), so the right limit is at 0 or just above it; no warning is given.

R5. `node to.mjs`: seed 75, sca.h upper limit 21.31: LR 0.6455848 at b = 10 to 25, 610 at 30 (rounding). Seed 67: 23.7, LR 2.8296 from 15 to 25. The limit is Infinity, as given for seed 228 of prof.mjs (LR 2.69).

R6. `node rq9.mjs`, line `xneg T: 158`: x -> -x must give the interval mirrored; example seed 4 there, 4 against 3.36994. Rows are sorted by x to assign the noise. `node rq3.mjs`: y ~ x + g, tau 0.25, n = 28: lower limit of gc -3; in 2000 noises of 1e-6 the limits are -1.3844 (946) and -1.2883 (1054), never -3; five of the nine paths end at -3 after an exchange that leaves the statistic as it is.

R7. `node drop.mjs`: "y ~ x" at 1e8: clm logLik -141.66847, coefficient NaN, no warning; polr -140.63395; clmm warns.

R8. `node c49.mjs`, seed 53: clmm("y ~ 0 + x + (x | id)", probit). x -> x + c only changes the parametrisation of (x | id), so the maximum is the same: -91.02946 at c = 0 (with "a variance parameter is at its bound 0"), -90.93022 at c = -1.5, 1990, 1.7e12. Also seeds 24 and 31 of clmm.mjs (3 of 53 data sets).

## Tested without a fault
- rq on ordinary data (150 designs, factors, interactions, weights, no intercept): nid, ker, intervals, both anovas equal 1.49.1 to 1e-6. Origins 1990 and 45000 with squares, cubes, products: nid, ker, intervals, both anovas equal the centred design; about 3 to 7 % of the designs differ, all with a factor besides x^2; most show another estimate, so another of several solutions. That is inferred, not checked one by one. Epoch milliseconds with a spread of hours to days: right.
- Rank limits: row order (400 tied sets, none changed where the solution is unique), units of x and y, origin; 2241 of 2242 limits are among those of 25 small noises. Untied data as 1.49.1.
- clm on ordinary data (390 fits, 5 links, 5 thresholds, scale, nominal, weights, offset, aliased columns): summary, Wald, slice, anova I to III, convergence, predictions with SE and limits, nominal and scale tests, emmeans in 7 modes, contrasts, emtrends: as 1.49.1. Grid weights and the no-intercept test of rqAnova differ, but not from this round.
- clmConfint: 2025 limits on ordinary data checked by refitting; 5 off, none of them new (1.49.1 gives the same limit or a worse one): seed 255 (cauchit) has an LR that is not monotone; the others were not followed up (two look like a refit that failed, two are 0.006 and 0.03 below 3.84). Far from 0 (4 origins): right.
- Far from 0, clm and polr: predictions, limits, tests, emmeans, contrasts, emtrends equal the centred fit (1160 comparisons, none off; 3 data sets stopped by the 12 s limit, see R2). clmSlice at 1990 and 45000 against the definition.
- clmm: 53 data sets, prediction, anova, emmeans, emtrends, ranef: only R8.
- polr: 324 ordinary fits as 1.49.1.
- Dropped columns: x^2 of dates is kept in location, nominal and scale, logLik equal to the centred fit.
- nls port: 4549 random problems with bounds, 1 stop not at the least value nearby (a corner that meets the conditions of a minimum); no fit that 1.49.1 returned has become an error; none is worse than in 1.49.1. nlsConfint: a wrong finite limit of 1.49.1 is now NaN with a warning; slower on sums of two exponentials with bounds (0.8 to 8 s, mostly from before this round).
- Timing of ordinary calls: about as 1.49.1 except R1.

## Not reached
Bootstrap standard errors of rq; nlsConfint checked against refits; clmm with nAGQ above 1; emmeans mode "scale" far from 0 beyond a few cases; clmAnova types II and III far from 0; multi-start comparison of nls (only a search near the solution and the comparison with 1.49.1).
