New
- mcreg, warning: "the covariance of x and y is 0 in {k} of the {nsamples} resamples: the Deming slope is not defined there, and they are left out" (Deming, WDeming, bootstrap)
- mcreg, RangeError: "the covariance of x and y is 0 in more than half of the resamples: the Deming slope is not defined there"
- powerPropTest, RangeError: "No p1 in [0, 1] can be found to achieve the desired power", "No p2 in [0, 1] can be found to achieve the desired power" (a value outside [0, 1] before)
Changed condition
- powerPropTest, warnings "No p1 in [0, p2] ..." and "No p2 in [p1, 1] ...": now with a root in [0, 1] on the other side of the known proportion (before: with a value outside [0, 1])
- mcreg, "There were too many resamples with undetermined regression coefficients!": resamples with constant x or y only, not those with covariance 0
- mcreg, "the covariance of x and y is 0: the Deming slope is not defined": also for data in decimals
- predictRmaMv, "Need to specify 'newmods' argument for a model with moderators.": not where newmods is given
- sobelTest, mediationMonteCarlo, moderatedMediation: the errors for an interaction ("use mediate") also for I(X * M) and I(M * G) beside I(M - C), and for X:M where C is no term; also for X:C beside I(M - C) where C is no term
Translations of these texts (src/locales) are not written.
