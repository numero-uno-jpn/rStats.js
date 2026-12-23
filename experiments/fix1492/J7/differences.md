# New or changed departures from R

- glm and qr at a small tolerance: an exactly dependent column is dropped. R keeps it where the norm it updates step by step has not reached the tolerance (32 of 100 random data sets with a date beside year, month and day: rank 5, coefficients of 1e13; experiments/fix1492/J7/j7.txt). To report.
- determinant: finite where R's elimination would overflow (R not run).
- D0914 (changed): nlminb also reaches the minimum where R returns the start [0, 0] with convergence 0 (parameters of 1e8 from 0, no scale; optim131edge). nlm still stops there, as R.
- loess with unequal prior weights: one.delta and two.delta, so s, se and the F of anova, are those of the weighted sum of squares (tr of W^(1/2) (I - L) W^(-1/2)); at an infinite span s is lm's sigma. R's are of L itself (s 1.0447 for 1.0549, j7.txt). enp, the fit and the RSS are R's. To report.
- loess, family symmetric, with a gross outlier: a point whose neighbours all have weight 0 is judged by the median of its neighbourhood; R takes the fit there as 0 (up to 0.29 from the clean fit, 0.03 here; j7b.txt).
- sample without replacement: with weights whose remainder is below 1e-6 of the sum the draws can differ from R's, which can draw a weight of 0 (R not run; the algorithm is R's).
- D1623 (changed): a correlation matrix is refused where its smallest eigenvalue is below -0.005 (k - 1); above, rounding is assumed. mvtnorm gives 0 for a singular matrix rounded to 3 or 6 digits (right: 0.94378; j7c.txt). To report.
- pmvt, pmvnorm, pbvnorm: a lower limit above the upper one gives 0 (as before); mvtnorm stops ("at least one element of 'lower' is larger than 'upper'", j7c.txt).
- pweibull, pexp with logP: the logarithm where R gives -Inf (pweibull(1e-5, 1000, log.p = TRUE) = -11512.9; j7c.txt).
- psmirnov, qsmirnov, rsmirnov: a missing value in z is an error; R's psmirnov gives a number (0.2, j7c.txt).
- D0398 is out of date (D7 of the review): the parameters of the d, p and q functions are recycled since 1.48.0 (D0612). Remove it or restrict it to the functions that take scalars only.
