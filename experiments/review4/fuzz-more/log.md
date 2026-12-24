# The seven functions added to rstats-fuzz: differences judged by hand (2026-12-24)
- stl robust (tsTools#32): R's answers at every outer iteration are the same from any origin, and so are ours; the series has even length: the median of R Bugzilla 19370 (D0800). stl32.R
- arima#6, ARIMA(1,1,2) near 100002: R 77.262 (logLik), ours 76.347. The series less 100000, and the ARMA of its differences, give 76.347 in R too. 1.49.1 gave R's. arima6.R
- rma#12 (yi near 1e-6), limit of tau2: R's search has an absolute tolerance (1e-4) and ends at 100; in units 1e5 times smaller R gives ours. rma12.R
- rq rank intervals: #42 the statistic, computed from its definition, crosses 1.65 at our limits and is 3.2 to 5.7 at R's (R gives ours with the ties broken by 1e-7); #2 R changes with the origin of y; #38, #47 the same two steps, another interpolation between them with tied y (the rule of the nine paths, rqPolish.ts). rq-rank.R, rq-interp.R

## 5000 seeds of each (R's answers: run 51460306676 of rstats-fuzz)
- arima without a mean beside a unit root: the log-likelihood of R (and of 1.49.1) is off by 10 and more. Ours is the likelihood written out for AR(1) (9 of 9 cases, arima-ar1-exact.mjs) and ARMA(1,1) (25 of 26 to 0.0005; #3136, 1 - phi = 8e-14, is 1.4 short, with a warning; arima-arma11-exact.mjs).
- polr: our standard errors equal those of our clm in all 4958 cases with a result (polr-clm-se.mjs); R's are from differences. The errors of ours are separated data (D0104).
- clm, profile limits: 7 cases refitted with the coefficient held: our limits lie on the level (3.8415), R's at 2.99 to 3.70 (its spline). clm-limits-held.mjs
- clm#233, #438: NaN without a warning: repaired (R5).
- fligner: equal distances from the medians, ranked by R as they are rounded. ansari: R's own error 'cint' not found.
- rq se = "nid" with a group of one or two: no density: ours an error or NaN, R 1e30.
- The rest (rma 15, arima 119, clm 40, rq 30, tsTools 1, groupTest 1 of 5000 each), the likelihoods compared at both answers: rma#852, 2621, 2853, 3051, 3151, 3649 (ML): R stays at tau2 = 0, a lower maximum (by 0.5 to 15); #1366, #1649: R's scoring does not converge, ours is the maximum. arima#64, #483, #586 (far origin), #88, #158 (CSS, missing values): ours is higher at the same data moved to 0.
- Left, ours lower than R: ARMA(2,2) and similar, 0.005 to 1.8 (arima#63, #686, #1958, #2037, #2143): another maximum. Of about 3800 ML fits R is lower than ours in 570, ours lower than R in about 20.
- Left, time: clmConfint with a scale factor whose groups lack a category, n = 60: 26 to 54 s (clm#372, #2280, #2324).
