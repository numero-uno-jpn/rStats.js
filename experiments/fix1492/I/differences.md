# Block I: departures from R

## dunnettTest, two-sided p-value (new departure; error of R: confirmed)
PMCMRplus 1.9.x `dunnettTest` gives p = min(1, 2 P(max_i T_i >= |t|)); the two-sided Dunnett probability is
P(max_i |T_i| >= |t|), T multivariate t with correlations sqrt(lambda_i lambda_j), lambda_i = n_i / (n_i + n_0).
rStats.js gives the latter (exact integral), as `glhtDunnett` and multcomp.
Example (dunnett.R, dunnett.out; x = 0.9,1.4,0.2,1.8,1.1,0.4,2.0,1.3,0.7,1.0,1.6,0.5,1.2,0.8, groups a b c a b c ...):
PMCMRplus 0.838653, 0.005589; multcomp 0.777203, 0.005587; rStats.js 0.777, 0.0056 (before 0.8387, 0.0056).
Three groups of four with nearly equal means: PMCMRplus 1, 1; multcomp 0.99966, 0.99966.
Evidence for "confirmed": multcomp, written by mvtnorm's authors, disagrees with PMCMRplus on the same data by far more
than its integration error, and PMCMRplus's value is 1 for data whose probability is below 1. PMCMRplus's source and
its help page's formula were not examined. D0127 (Dunnett-type p-values) should mention the two-sided formula too.

## metareg, moderator vector
The coefficient of a vector moderator is named "mods" (as rma's vector); R's meta names it after the variable.

## Horizons (predictArima, predictAr, predictHoltWinters, kalmanForecast)
A number of steps that is not a whole number (>= 1; >= 0 for kalmanForecast) is an error; R's predict functions accept
some of these and give empty results (predict.Arima(n.ahead = -1) was not run here). The forecast-package functions,
tsCV and the simulation counts keep R's truncation of a fraction, which their comments state.
