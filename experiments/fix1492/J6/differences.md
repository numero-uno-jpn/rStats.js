# New or changed departures from R

R 4.6.2 with the packages of the oracle image; the outputs are in 01-ts.txt to 05-more.txt. Each is registered in the test named.

- S2 survfit (survival): se(rmean) of a robust curve is that of the jackknife; R's is not. Registered for that field only: debug144-survival, fuzz135-survival, fuzz1351-tests-surv, survfitCoxph, survival2.fixture; checked by test/helpers/survfitJackknife.ts.
- T2 predict.HoltWinters, multiplicative: psi_0 = 1. R takes alpha + gamma (1 - alpha): AirPassengers half-width 19.75 at h = 1 where 1.96 sd of the residuals is 21.79. test/statsTs.test.ts adds the missing term to R's limits and compares. (Beside D0799.)
- T4 ets: sigma2 divides by the observed values less the parameters; R by the length less them. test/tsEdge120.test.ts; forecast.stlm case 449 (limits only) in fuzz1351-timeseries-fcstl.
- T8 arima: R's likelihood of a differenced model depends on the level of the series (its prior of the past levels). predict.Arima case 173 (D1235's kind).
- T5 arima: collinear regressors are an error that names them.
- H1 thetaf: values at or below 0 in a seasonal series: additive adjustment and a warning. R divides by the multiplicative factors.
- L7 terasvirta.test, white.test type "F": residual degrees of freedom n - 2 lag - 1 - df; R n - lag - df. test/tseries.test.ts converts R's F and p; test/tsEdge120.test.ts.
- M3 supsmu: the leave-one-out residual at a point of leverage 1 is the residual of the point before; the last two values equal R's. Other values with tied x: D0909.
- MV4 predict.naiveBayes: log densities where a density underflows and neither threshold nor eps is given; e1071 puts 0.001. Registered in test/helpers/cluster138.ts where threshold 0.001 given restores R's classes.
- MV5 mjca, lambda "indicator" with supcol: colpcoord and colcor of supplementary categories are those of an active twin; ca multiplies by the singular value once more. test/mjca.test.ts takes the factor out of R's values (mjca_wg93_supcol_indicator). (The remark of D1529 on this case no longer holds.)
- MV8 naiveBayes: a class with one row gives NaN as in R, now with a warning; a declared class without rows has posterior 0 (test/cluster138.test.ts compares with the fit without that class).
- MV3 classIntervals "fixed" with fixedBreaks: the breaks are kept; classInt drops them where the default n reaches the number of distinct values. Registered (with a check that ours are the given breaks) in test/helpers/cluster138.ts, for both fuzz files.
- MV11 Ckmeans.1d.dp: values of weight 0 are not counted when k is chosen; in R they are (05-more.txt: 5 clusters where the data without them give 1).
- MV12 isoMDS: a matrix that is not symmetric is an error; MASS accepts it.
- D0808 and D0810 no longer apply to dm.test: its two cases (728, 750) now give R's error.
