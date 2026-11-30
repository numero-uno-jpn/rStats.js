# Investigation of suspected errors in forecast and MASS, round 3 (rStats.js, 2026-12-01)

The same task as rounds 1 and 2 of https://github.com/numero-uno-jpn/rStats.js/issues/579 for 8 more report candidates:
read the **source code** of the package (the current CRAN version) and decide for each whether it is a bug. A verdict
that is not based on the code you read is not acceptable.

## Where to read

- CRAN packages: the read-only mirror https://github.com/cran/<package> (raw files:
  `https://raw.githubusercontent.com/cran/<package>/master/<path>`). forecast's development repository is
  https://github.com/robjhyndman/forecast (its issues and NEWS too).
- The places to start are given with each item; follow the calls from there.

## Rules (clean room)

rStats.js is written without reading R's or the packages' source. Your report will be read by its developers, so:

1. **Do not quote or paraphrase source code line by line.** No code excerpts, no pseudo-code that follows the source.
   Describe the mechanism in words and mathematical formulas.
2. You may name files, functions and line numbers.
3. You may write R calls of the public API that reproduce the behaviour, with their output.
4. Do not propose patches as code; a fix may be described in words or formulas.

## What to report for each item

- **Source read:** the files (URLs), line ranges and versions you read (required).
- **Verdict:** `bug`, `not a bug` (intended, documented or defensible; say where it is documented) or `undecided`.
- **Mechanism:** where and why it happens (words and formulas), and whether our description is accurate.
- **Status upstream:** fixed in the development version, reported (GitHub issues, NEWS)? Links.
- **Where to report:** the issue tracker or the maintainer's e-mail.
- **Severity:** low / medium / high, one sentence.

## Where to write the answer

New comments on https://github.com/numero-uno-jpn/rStats.js/issues/579, each starting with the line
`Round 3 (source read)`, each item headed by its report id (`### R040: forecast::easter`); a last comment
`### Summary (round 3)` with the table `| Report | Package | Verdict | Source read (file, lines, version) | Fixed or
reported upstream? | Where to report |`. If you cannot post to GitHub, return the same text.

## The items

Our observations come from x86_64 R 4.6.2 with forecast 9.0.2 and MASS 7.3-66 (the outputs below were run there).

### R008: forecast — ets forecasts

Two departures of `forecast.ets()` from the model it fits (Hyndman et al. 2008, *Forecasting with exponential smoothing*): (1) for the class 3 models with a damped trend (M,Ad,M and M,Md,M) the forecast at h = 1 uses the trend term l + b instead of the model's l + phi b (for h >= 2 the damping is applied as in the model); (2) for the models A,N,A and M,N,A the variance of the h-step forecast places the seasonal term of the coefficients c_j at (j + 1) mod m = 0 instead of j mod m = 0, so for quarterly UKgas the 95% half-width at h = 4 is 115.32 instead of 85.52 (35% wider) and the jump of the interval comes one step early. (With a trend, A,A,A etc., the term is placed correctly.) A related point: the in-sample h-step MSE of `ets(opt.crit = "amse")` for damped trends uses l + (phi + phi + phi^2 + ... + phi^(h-1)) b instead of l + (phi + ... + phi^h) b.

Start reading: https://github.com/cran/forecast/tree/master/R (search for `forecast.ets` and the functions computing the forecast mean and variance of ets models, and for `amse`)

Our run:

```r
> fit <- forecast::ets(AirPassengers, model = "MAM", damped = TRUE)
> fit$method
[1] "ETS(M,Ad,M)"
> st <- fit$states[nrow(fit$states), ]
> phi <- fit$par[["phi"]]
> c(R_forecast_h1 = forecast::forecast(fit, h = 1)$mean[1], model_l_plus_phi_b = (st[["l"]] + phi * st[["b"]]) * st[["s12"]], l_plus_b = (st[["l"]] + st[["b"]]) * st[["s12"]])
     R_forecast_h1 model_l_plus_phi_b           l_plus_b 
          441.8018           441.7692           441.8018 
> fit2 <- forecast::ets(UKgas, model = "ANA")
> fc2 <- forecast::forecast(fit2, h = 8, level = 95)
> half_R <- as.numeric(fc2$upper - fc2$mean)
> cj <- function(j, k) fit2$par[["alpha"]] + fit2$par[["gamma"]] * ((j + k) %% 4 == 0)
> half_model <- qnorm(0.975) * sqrt(fit2$sigma2 * cumsum(c(1, cj(1:7, 0)^2)))
> half_shifted <- qnorm(0.975) * sqrt(fit2$sigma2 * cumsum(c(1, cj(1:7, 1)^2)))
> round(rbind(R = half_R, model = half_model, shifted = half_shifted), 4)
           [,1]    [,2]    [,3]     [,4]     [,5]     [,6]     [,7]    [,8]
R       81.7373 83.0161 84.2754 115.3212 116.2311 117.1339 118.0298 141.872
model   81.7373 83.0161 84.2754  85.5163 116.2311 117.1339 118.0298 118.919
shifted 81.7373 83.0161 84.2754 115.3212 116.2311 117.1339 118.0298 141.872
```

### R009: forecast — croston

`croston()` forecasts from the state before the last observation: its forecast equals the last fitted value, so series that differ only in the last observation (0, 4 or 100) give the same forecast. The method (Croston 1972) updates the demand size and interval estimates with the last observation when it is a demand.

Start reading: https://github.com/cran/forecast/tree/master/R (search for `croston`)

Our run:

```r
> f <- function(last) forecast::croston(ts(c(0, 2, 0, 0, 3, 0, 1, 0, 0, last)), h = 1)$mean[1]
> c(last_0 = f(0), last_4 = f(4), last_100 = f(100))
   last_0    last_4  last_100 
0.9521531 0.9521531 0.9521531 
> fitted(forecast::croston(ts(c(0, 2, 0, 0, 3, 0, 1, 0, 0, 4)), h = 1))[10]
[1] 0.9521531
```

### R012: MASS — predict.polr

`predict.polr()` drops the offset of the formula for `newdata`: the fit uses `offset(off)`, but the predicted probabilities for two rows that differ only in `off` are the same, and equal to those with offset 0. `lm` and `glm` use the newdata offset.

Start reading: https://github.com/cran/MASS/blob/master/R/polr.R (`predict.polr` and how it builds the model frame of newdata)

Our run:

```r
> d <- mtcars
> d$gearO <- factor(d$gear, ordered = TRUE)
> d$off <- d$qsec / 10
> fit <- MASS::polr(gearO ~ wt + offset(off), data = d)
> nd <- data.frame(wt = c(3, 3), off = c(0, 2))
> predict(fit, newdata = nd, type = "probs")
          3        4          5
1 0.8054428 0.176469 0.01808816
2 0.8054428 0.176469 0.01808816
> eta <- coef(fit)[["wt"]] * nd$wt + nd$off
> cbind(plogis(fit$zeta[1] - eta), plogis(fit$zeta[2] - eta) - plogis(fit$zeta[1] - eta), 1 - plogis(fit$zeta[2] - eta))
          [,1]      [,2]       [,3]
[1,] 0.8054428 0.1764690 0.01808816
[2,] 0.3590859 0.5211055 0.11980857
> predict(lm(mpg ~ wt + offset(off), data = d), newdata = nd)
      1       2 
19.4599 21.4599 
```

### R013: forecast — auto.arima stepwise search

`auto.arima()`'s stepwise search: when the initial model ARIMA(0,d,0) without a constant becomes the best, the neighbours searched next appear to take the constant flag of the previous best model, so the neighbours without the constant are skipped. For LakeHuron the search stops at ARIMA(0,1,0), AICc 220.26, while ARIMA(2,1,1) (AICc 213.51) is reached by the published stepwise algorithm (Hyndman and Khandakar 2008: the neighbours of the current best model). In our replays of R's traces outside R, the stale-flag rule explained 16 of 16 traces of designed series, the published rule 13 of 16.

Start reading: https://github.com/cran/forecast/tree/master/R (search for `auto.arima` and its stepwise search)

Our run:

```r
> m <- forecast::auto.arima(LakeHuron)
> c(forecast::arimaorder(m), aicc = m$aicc)
       p        d        q     aicc 
  0.0000   1.0000   0.0000 220.2579 
> forecast::Arima(LakeHuron, order = c(2, 1, 1))$aicc
[1] 213.5061
> forecast::Arima(LakeHuron, order = c(1, 1, 0))$aicc
[1] 220.5817
> forecast::Arima(LakeHuron, order = c(0, 1, 0))$aicc
[1] 220.2579
```

### R014: forecast — meanf

`meanf()` with a missing value: the interval uses n = the length of the series including the NA (in the t quantile's degrees of freedom and in sqrt(1 + 1/n)) instead of the number of observed values.

Start reading: https://github.com/cran/forecast/tree/master/R (search for `meanf`)

Our run:

```r
> y <- c(1, 3, 2, NA, 4, 5)
> f <- forecast::meanf(y, h = 1, level = 95)
> c(R = f$upper[1] - f$mean[1], observed_n = qt(0.975, 4) * sd(y, na.rm = TRUE) * sqrt(1 + 1 / 5), length_n = qt(0.975, 5) * sd(y, na.rm = TRUE) * sqrt(1 + 1 / 6))
         R observed_n   length_n 
  4.390104   4.808944   4.390104 
```

### R040: forecast — easter(easter.mon = TRUE)

`easter(easter.mon = TRUE)` places the shares of the Easter days (Good Friday to Easter Monday) in the wrong periods when the series starts in some periods, with the warning "number of items to replace is not a multiple of replacement length": started in 2012 Q1, Q2 2012 gets 1, Q1 2013 0.75, Q2 2013 0.25 (right: Easter 2013 was 31 March, Easter Monday 1 April); started in 2012 Q2, the same quarters get 0.75, 0.25, 0.75; started in 2013 Q2, Q2 2013 gets 1. Monthly series are affected the same way.

Start reading: https://github.com/cran/forecast/tree/master/R (search for `easter`)

Our run:

```r
> forecast::easter(ts(rep(1, 8), start = c(2012, 1), frequency = 4), easter.mon = TRUE)
     Qtr1 Qtr2 Qtr3 Qtr4
2012 0.00 1.00 0.00 0.00
2013 0.75 0.25 0.00 0.00
> forecast::easter(ts(rep(1, 8), start = c(2012, 2), frequency = 4), easter.mon = TRUE)
     Qtr1 Qtr2 Qtr3 Qtr4
2012      0.75 0.00 0.00
2013 0.25 0.75 0.00 0.00
2014 0.00               
Warning message: number of items to replace is not a multiple of replacement length
> forecast::easter(ts(rep(1, 4), start = c(2013, 2), frequency = 4), easter.mon = TRUE)
     Qtr1 Qtr2 Qtr3 Qtr4
2013         1    0    0
2014    0               
```

### R041: forecast — hw(initial = "simple") intervals

`hw(initial = "simple")`: the fit runs the Holt-Winters recursions with the Holt-Winters smoothing parameter beta* (beta_ets = alpha beta*), and the intervals (and, for multiplicative seasonality, the mean, which carries the variance) use the ets variance formula with that beta* in the place of beta_ets. At R's estimates the fitted values agree with the ets recursions only with beta_ets = alpha beta*, and R's intervals agree (to 2e-14) only when the unconverted beta* is put into the ets variance.

Start reading: https://github.com/cran/forecast/tree/master/R (search for `hw` and its `initial = "simple"` path, and for the ets variance it uses)

### R042: forecast — thetaf with a seasonal adjustment

`thetaf()` with a seasonal adjustment: the intervals are the reseasonalised mean plus or minus the width computed on the seasonally adjusted scale (the mean is multiplied by the seasonal index, the width is not; for example 426.29 = 440.08 - 1.2816 x 10.756), and the residuals are on the adjusted scale, not y - fitted. Is this the intended definition, or should the bounds be reseasonalised too?

Start reading: https://github.com/cran/forecast/tree/master/R (search for `thetaf`)
