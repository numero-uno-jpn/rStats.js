1. powerTransform: lambda at the maximum of the likelihood to full precision; car's optim stops up to about 1.4e-6 away
   (a = (1:40)^2 + 5: car 0.3445756453, here 0.3445742800; mpmath agrees with here). se from the exact second
   derivative (mtcars$mpg 0.5307460402, car 0.5307460515; interval ends differ by 2e-5). car's `value` is the negative
   log-likelihood without -n/2 (log 2 pi + 1); `logLik` has it. car stops without convergence for yjPower of c(1, 3)
   (probe2.txt); here lambda 0. Only one variable (car: also several, and a model formula).
2. yjPower: (exp(lambda log(1 + x)) - 1) / lambda for every lambda != 0; car takes the logarithm within about 1e-6 of 0 and 2.
   (From car's help; not probed at the edge.)
3. naKalman: same treatment as na_kalman (R's StructTS + tsSmooth, a missing first value set to the first observed one
   for the model; probe3.txt). Values within 3e-7 of the request's imputeTS 3.4 values (C trend 8.79272519 against
   8.79272547: the optimisers' tolerance; the likelihood's exact maximum is 8.7927789, higher by 2.3e-9 in
   log-likelihood, from restarts). The warning (optim code 52) R gives for series C does not occur here. The "found
   from the output" rule was checked on series A and B (two shapes of leading gap) and on R's StructTS, not by running
   imputeTS (not in the image); seasonal (BSM) series are compared with R's StructTS only, not with na_kalman.
   Note: the first observed value counts as an extra observation at time 1, so fillings before the first observation
   lean towards it (c(NA, 2, 4, 6, 8, 10, 12) gives 1.97, a straight line 0).
4. naKalman of a series whose observed values are all equal fills that value (structTS itself refuses a constant series).
