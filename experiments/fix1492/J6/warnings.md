# New or changed warnings and errors

Errors where there was a result:
- arima (forecastArima, predictions through them): collinear regressors.
- dmTest: "Variance of DM statistic is zero." also where the constant difference is not exact in floating point.
- lda: "variable ... appears to be constant within groups" also when it is constant up to rounding.
- isoMDS: a matrix that is not symmetric.
- naiveBayes(matrix, y, { naAction: "fail" }): an incomplete row.

Results where there was an error:
- arima with a non-integer frequency; ses and holt with a simple start and a missing first value; kmeans with typed-array centers.

Warnings:
- thetaf: "the series has values at or below 0: the seasonal adjustment is additive, not multiplicative".
- ets, forecastArima, autoArima, stlm with lambda: "N negative value(s) has/have no Box-Cox transform with this 'lambda' and is/are treated as missing".
- holt, hw with damped and a simple start: hw now warns too ("Damped methods require optimal initialization."), and both use the optimal start.
- naiveBayes predictions: "class 'b' has fewer than two values of 'u', so no standard deviation: its density is not known and it is not predicted".
- classIntervals "fixed" with fixedBreaks: the warning about n and the number of distinct values is gone.
