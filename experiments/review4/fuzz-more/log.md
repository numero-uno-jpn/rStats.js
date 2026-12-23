# The seven functions added to rstats-fuzz: differences judged by hand (2026-12-24)
- stl robust (tsTools#32): R's answers at every outer iteration are the same from any origin, and so are ours; the series has even length: the median of R Bugzilla 19370 (D0800). stl32.R
- arima#6, ARIMA(1,1,2) near 100002: R 77.262 (logLik), ours 76.347. The series less 100000, and the ARMA of its differences, give 76.347 in R too. 1.49.1 gave R's. arima6.R
- rma#12 (yi near 1e-6), limit of tau2: R's search has an absolute tolerance (1e-4) and ends at 100; in units 1e5 times smaller R gives ours. rma12.R
- rq rank intervals: #42 the statistic, computed from its definition, crosses 1.65 at our limits and is 3.2 to 5.7 at R's (R gives ours with the ties broken by 1e-7); #2 R changes with the origin of y; #38, #47 the same two steps, another interpolation between them with tied y (the rule of the nine paths, rqPolish.ts). rq-rank.R, rq-interp.R
