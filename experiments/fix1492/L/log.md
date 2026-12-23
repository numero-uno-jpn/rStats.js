# Block L: claude-code-work #12 (powerTransform, yjPower, boxCoxLambda) and #13 (naKalman), in order of time

1. Read the two requests. No source of car, imputeTS or forecast was read.
2. probe1.R: the check script refuses imputeTS; car::yjPower runs in rstats-oracle-amd64:4.6.2. imputeTS was not run.
   (00-packages.R in this folder was here before the work and is refused by the check for the same reason; not used,
   not committed.)
3. probe2.R/.txt: car::powerTransform and summary on the requests' samples and on small ones (n = 2, 3, ties, a huge
   value). car's yjPower of c(1, 3) stops without converging (code 52).
4. Which initialisation gives na_kalman's values with a missing first value (a scratch test on structTS/kalmanSmooth):
   tried the series with leading NAs trimmed, x[1] = first observed, mean, 0 and all leading NAs filled. Only "x[1] =
   first observed value, the other NAs kept, smoothed values at every NA" reproduces both tables (A and B, trend and
   level); "all leading filled" is right for A only (B has two leading NAs). Trimmed with the diffuse start: A trend
   6.50 9.90 16.11 (na_kalman 5.83 9.35 16.19).
5. Better likelihood than the fit's? Restarts with other starting values and factr 1: A, B, C gain at most 2e-8 in
   log-likelihood (C: 2.3e-9, values move by 5e-5); 15 random trend/level/BSM series: at most 1e-4 (one BSM case). Not
   worth a second fit: naKalman uses structTS's. A first, larger version of this probe (75 series, BSM of period 12)
   ran for minutes while holding the test lock; stopped and made smaller.
6. probe3.R/.txt: R's own StructTS + tsSmooth on x with x[1] filled gives imputeTS's numbers (to the 9 digits printed
   for A, B level; C trend 8.792725465 = na_kalman's 8.79272547, code 0 in StructTS). rStats.js: 8.79272519.
7. powerTransform: the profile likelihood written in u = log x - mean(log x), analytic first and second derivatives,
   global search on an asinh grid. mp_pt.py (mpmath): first grid too narrow, then nan from (x^l - 1)/l swallowing x^l/l
   at 200 digits for large negative l; with x^l/l and |k| <= 42 every case agrees to 1e-12 or better. car differs from
   the maximum by up to 1.4e-6 in lambda (sample a).
8. One test expected car's interval to 1e-5; car's numerical Hessian is 4e-5 off (mpmath agrees with rStats.js).
9. spec:scaffold also rewrote about 160 contracts left stale by earlier blocks (test references, warning evidence).
   Only the files of this block are kept; the rest was restored.
10. fuzzCoverage: the three functions are exempt from the covering arrays with a reason (as the new functions of
    1.48.0), factors written. specLocales fails on the missing locale texts (left for the merge).

## Decisions
- powerTransform: missing values left out (dataUsage); Box-Cox with a value <= 0: RangeError; Infinity: RangeError;
  fewer than 2 different values: RangeError; exactly 2 different values: the maximum exists and is returned with a
  warning. logLik is the full Gaussian one (car's `value` is -logLik - n/2 (log 2 pi + 1)).
- yjPower: exact at lambda 0 and 2 (car: the logarithm within about 1e-6 of them).
- naKalman: no missing value: a copy, no fit; fewer than 3 observed (all missing included): RangeError; all observed
  equal: filled with that value, with a warning; Infinity: RangeError. Returns a number array as naInterp; warnings go
  to the handler. Options only `type` and `frequency`.
