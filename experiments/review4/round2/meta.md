# meta part, review of 1.49.2 (second round)

Scripts are in this folder; run with `fnm exec --using=v24.19.0 -- node <script>`.

| id | file:line | fault | status | severity | age |
|---|---|---|---|---|---|
| M1 | meta/rmaGlmm.ts:725, noncentralHypergeometric.ts:139 | CM.EL, every table at an end of its range (rare events: 1 v 0, 0 v 1, ...): runs 40 s or more, then an arbitrary tau 853, beta 216, no warning. No finite maximum exists | confirmed | high | new (old, mid: "singular matrix" in 3 ms) |
| M2 | same | CM.EL with tau > 1.5: about 36 times slower (15 trials of 300 per arm 0.6 s to 23 s; 1500 per arm 6 s to more than 58 s) | confirmed | medium | new (mid 0.7 s) |
| M3 | meta/rmaMvProfile.ts:63 refitAt (`*Init`) | profileRmaMv and confintRmaMv skip the global search: profile too low, tau2 limit 2.82 instead of about 3.32 | confirmed | medium | incomplete (old, mid the same) |
| M4 | meta/rmaGlmm.ts:305 waldDiagonal | QE.Wld with collinear interior tables: the least-squares path is taken only when invert throws; otherwise rounding noise (2 instead of 1.3829) | confirmed | medium | incomplete (old, mid the same) |
| M5 | models/metaAnalysis.ts:920 `change > 1e-10 * tau2` | effects in large units (1e4 to 1e7): the search for the highest maximum is skipped if the steps are still moving by 1e-5 after 100 iterations | confirmed | medium (0.1-0.2 % of a hard set) | incomplete (old, mid the same there) |
| M6 | internal/newmods.ts:85 | a vector of two predictions is an error whenever the two values happen to fit as one row | confirmed | low | new (old, mid right) |
| M7 | meta/rmaGlmm.ts:652 | moderators that separate the end tables with interior tables at one value: slope arbitrary, se NaN, no warning | confirmed | low | incomplete (old, mid: error at most origins, the same at others) |
| M8 | models/metaAnalysis.ts:952 1e-10 | cubic of a year over 5 years, quartic over 5 to 30, cubic of a day number over 30 to 60 days: still dropped as redundant (with the warning) | confirmed | low | incomplete |
| M9 | meta/rmaMv.ts otherMaxima | a higher maximum still missed: DIAG 1 of 2907, UN with all correlations free about 1 of 800 | confirmed | low | incomplete (much rarer than before) |

## Evidence

**M1** `h2.mjs new A`: `rmaGlmm({measure:"OR",model:"CM.EL",ai:[1,0,2,0,1],n1i:[50,60,40,80,50],ci:[0,1,0,1,0],n2i:[50,60,40,80,50]})`
gives after 39.6 s tau 852.77, beta 216.1, se 4611.5, ll -3.36583, warnings []. Data sets B and C of h2.mjs do not end within 25 s; old and mid give an error at once.
Why wrong: given the total, each first cell is at the end of its range, so its density is a rising (or falling) function of the log odds ratio from 0 to 1, and for tau -> Inf with mu/tau = c its integral tends to Phi(c) or 1 - Phi(c). The supremum is 3 log 0.6 + 2 log 0.4 = -3.36506, above the ll reported and reached only at tau = Inf. The step of the trapezoid rule is at most 0.4 whatever tau, so the time grows with tau.

**M2** `h3.mjs old 300`, `h3.mjs new 300`, ... Same tau (2.26354) and se: 626 ms against 22767 ms.

**M3** `i2.mjs`: 12 estimates, `~ inn | id`, CS, REML. Fit: ll -17.0788, cut of the 95 % interval -18.9996. confintRmaMv ub 2.8186; profile ll there -18.99954.
Own likelihood (Cholesky of the full M, constant 0.5 log k; it equals the library's ll at the fit) maximised over rho on a grid: at tau2 = 2.8186 it is -18.65678 at rho = -1, above the cut, so 2.8186 is inside the interval; -18.785 at 3, -19.056 at 3.4: the limit is near 3.32. `rmaMv(..., {tau2: 2.8186})` without a start finds the higher value itself. `t7.mjs`: profile at tau2 0.399 -19.8551, own supremum -19.7245.
The refits give `*Init`, which turns the new search off. 4 of 961 intervals in i1.mjs, 10 of 467 profiles of tau2 in t6.mjs.

**M4** `w2.mjs`: ai 10,8,7,2,0; ci 9,11,11,0,2; all arms 20; mods year 1998,1998,1998,2000,2016. QE.Wld: 2 (p 0.572) for the year as it is, 1.38291 (p 0.710) for year - 1990, - 1998 or - 2000. Right: 1.38291: the tables at the ends have weight 0, the three others share one year, so the statistic is their weighted sum of squares about the weighted mean; computed from my own conditional estimates 1.382910319. Second data set: 4 for year - 2000, 0.67278 at the other origins. The singular matrix is inverted to noise without an exception. In w1.mjs (made for this case) 8494 of 22018 are wrong with the year as given, 2017 of 22018 with year - 2000.

**M5** `f1.mjs`: y = c(0.907,1.123,-0.693,-6.535,-1.595,0.443,-0.633,-0.382,1.814), v = c(0.358,6.96,0.0229,13.8,1.28,0.26,0.141,0.000223,0.529), ML. tau2 0, estimate -0.3832, se 0.0148 (ll -6.4568). With y * 1e6, v * 1e12: tau2/1e12 = 0.3733, estimate/1e6 = -0.1103, se/1e6 = 0.2885 (ll -6.8699, lower by 0.41). The likelihood of the scaled data is the same up to a constant, so the first is right for both; rmaMv gives 0 for both. After 100 iterations the change is above 1e-5 but below 1e-10 tau2: neither `highest(next)` nor `highestMaximum` is reached. t3.mjs: 5, 7, 12, 10 of 7138 fits at 1e4, 1e5, 1e6, 1e7. metagen: none.

**M6** `n1.mjs`: `rma(y, v, {mods: a.map(x => [x, 2*x])})`, `predictRma(f, {newmods: [5, 2]})` gives two predictions, `[1, 2]` an error (old and mid 0.1565, 0.22026, equal to those of the model of a alone). The same for `[1, z]` where a column of 1 is given beside the added intercept, and `[z, 1]` for `[a, 1]` with intercept false. Also predictRmaMv. The message tells what to do.

**M7** `f1.mjs`, last lines: ai 12,7,8,2,2; ci 6,5,5,0,0; arms 20; year 2019,2019,2019,2008,2005; EE. Slope -3.04, -3.15 or -3.12 by the origin, se NaN, warnings []. Both end tables are at the upper end and lie on one side of the only year of the interior ones, so the likelihood rises for slope -> -Inf: no estimate exists. The new error is given only where every table is at an end.

**M8** `d1.mjs`: number of simulated designs whose polynomial loses a column, e.g. year 2000, degree 3, 5 years 14/51; degree 4, 10 years 60/60, 30 years 21/60; day 45000, degree 3, 30 days 60/60 but 10 days 0/60. 2010^4 = 1.6e13 is exact in a double, and the points are more than the degree, so the columns are independent. The fit is that of the lower degree, with the warning.

**M9** `t4.mjs 3 DIAG`: ll -11.02505 against -10.97546 at tau2 (1.1012, 0, 1.5504), from my own likelihood. `t4.mjs 4 UN`, fourth example: -15.17618 against -15.12415. (Three other UN examples are the fixed correlation 0 of levels that never meet, no fault.)

## Tested without a fault

- highestMaximum in rma: 25060 random fits (REML, ML, moderators, units 1e-4 to 1e4) against a dense grid of my own likelihood: one miss, which is M5; mid 4540, old 4915 misses.
- rmaMv, two sigma2, nested, ID, CS, HCS, DIAG, AR, HAR, UN against Nelder-Mead from 9 starts on my own likelihood (4860 for two sigma2); CAR, SPEXP, SPGAU, GEN, two inner terms, id + CS under permuted rows, units and origin of the moderator. Time 3 to 7 times the old, below 1.5 s for k = 240.
- designCoordinates in rma, rmaMv, robustRma, predictions, QP and PL intervals, QM, QE, btt, user weights, knha: polynomials of years against the centred ones, 2 to 4 degrees, differences at most 2e-5 where the model is well determined (old: an error for all). PL up to 5e-2 on a bound of 1e-4. The robust results differ only with 1 or 2 residual degrees of freedom.
- newmods: constant column first, middle, last, dropped columns, one row, one column, typed arrays, square matrices, formulas, NaN; predictRma, predictRmaMv, with robust, after metareg.
- pWeightedChisq, 1 to 8 weights: 1673 cases against sums of exponentials (pairs of equal weights) with one weight integrated: at most 9e-14; old 3e-5. 9 to 11 weights: 4e-9, as before.
- rmaGlmm CM.EL with at least one interior table: 315 random fits (35 with tau 1.3 to 1.7) against my own integral: no higher maximum above 1e-5, standard errors within 2e-3; no jump at 1.5. The origin of a year: the same slope and se (a quadratic: QM 0.5441 and 0.5424).
- metacum, metainf: 543 data sets, common and random, equal proportions, against a direct fit of the studies.
- trimfill side: both sides, one data set.

## Not reached

anova of fits; emmprep with dropped columns; cvvc; control.stepadj, given thresholds and `*Init` in rma beyond reading; subnormal and extreme scales of varianceGrid; residualSquares with two or more moderators; robust with one residual degree of freedom.
