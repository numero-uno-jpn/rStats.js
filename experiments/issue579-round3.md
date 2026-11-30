Round 3 (source read)

### R008: forecast — ets forecasts

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/etsforecast.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/etsforecast.R#L65-L190) (dispatch), [R/etsforecast.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/etsforecast.R#L224-L370) (analytical classes); [R/ets.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/ets.R#L1241-L1248) and [src/etscalc.c](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/src/etscalc.c#L30-L120) (multi-step MSE), [src/etscalc.c](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/src/etscalc.c#L250-L310) (damped forecast recursion). Version: forecast 9.0.2.
- **Verdict:** bug (all three reported departures).
- **Mechanism:** In the Class 3 analytical calculation, the observation equation uses the undamped trend in the first forecast, while the transition applies damping only to subsequent steps. Thus the trend contribution is b at h=1 rather than phi b; the required h-step contribution is b times sum(phi^i, i=1..h). In Class 1, the seasonal innovation loading is attached to the wrong seasonal-state coordinate for the no-trend seasonal cases. The state rotation therefore moves the variance contribution to the preceding horizon. Separately, the in-sample AMSE recursion starts with phi and then adds phi^(i+1) after the i-th step; its cumulative trend weights consequently begin phi, 2phi, 2phi+phi^2, rather than phi, phi+phi^2, phi+phi^2+phi^3. The supplied descriptions match these mechanisms.
- **Status upstream:** The Class 3 damping defect is already reported in [forecast issue #1339](https://github.com/robjhyndman/forecast/issues/1339) (open when checked). The development NEWS explicitly records fixes for the ETS(M,Ad,M) damping and the ETS(A,N,A)/ETS(M,N,A) seasonal-disturbance horizon. The development source also changes the AMSE forecast recursion to accumulate successive powers of phi. I found no separate issue for the latter two defects. Development snapshot inspected: [forecast NEWS](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/NEWS.md) and [src/etscalc.c](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/src/etscalc.c#L250-L310).
- **Where to report:** The damping issue is already reported as #1339. If the seasonal-variance or AMSE defects are not covered by the current development changes, use https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; these errors affect forecasts or intervals for specific supported ETS model families and can materially distort the reported values.
Round 3 (source read)

### R009: forecast — croston

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/croston.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/croston.R#L54-L85) and [R/croston.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/croston.R#L151-L167). Version: forecast 9.0.2.
- **Verdict:** bug.
- **Mechanism:** The demand-size and inter-demand-interval smoothers are updated at each non-zero observation, including the last one. However, the forecast method takes its constant future value from the final element of the in-sample fitted sequence. That sequence is aligned to one-step-ahead fitted values; when the last observation is itself non-zero, its final fitted value is the estimate from before that final demand was incorporated. It therefore forecasts from a stale state and is insensitive to the last demand in the reported example. The description is accurate.
- **Status upstream:** The inspected development implementation now stores the final smoothed ratio separately and uses that state for future forecasts, rather than using the last in-sample fitted value: [development R/croston.R](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/R/croston.R#L160-L205) and [forecast.croston_model](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/R/croston.R#L300-L350). This is a source-confirmed development fix; I found no matching issue or explicit NEWS entry.
- **Where to report:** No new report is needed if the development implementation is released; otherwise https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; intermittent-demand series commonly end with a demand observation, in which case the forecast can omit the most recent demand update.
Round 3 (source read)

### R012: MASS — predict.polr

- **Source read:** [MASS 7.3-66 DESCRIPTION](https://github.com/cran/MASS/blob/09cbdbe741b14d88191a14972e7044ed31285746/DESCRIPTION#L1-L18); [R/polr.R](https://github.com/cran/MASS/blob/09cbdbe741b14d88191a14972e7044ed31285746/R/polr.R#L20-L52) (fit and offset handling) and [R/polr.R](https://github.com/cran/MASS/blob/09cbdbe741b14d88191a14972e7044ed31285746/R/polr.R#L215-L237) (prediction). Version: MASS 7.3-66.
- **Verdict:** bug.
- **Mechanism:** The fitting path extracts the formula offset and includes it in the fitted linear predictor. The new-data prediction path reconstructs the design matrix and forms its linear predictor from the matrix and estimated slopes, but does not add the offset stored in the new-data model frame. For a cumulative-link model, the cumulative probabilities should be F(zeta_j - x beta - offset); the implementation instead evaluates F(zeta_j - x beta). Consequently, rows differing only in offset receive identical probabilities. The supplied description is accurate.
- **Status upstream:** No matching fix or public report was found in the inspected MASS source/history. The CRAN mirror is read-only and does not provide the package issue tracker.
- **Where to report:** MASS maintainer Brian Ripley, Brian.Ripley@R-project.org (contact listed in DESCRIPTION).
- **Severity:** medium; predictions are systematically wrong whenever a user supplies a non-zero offset to a fitted ordinal model.
Round 3 (source read)

### R013: forecast — auto.arima stepwise search

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/newarima2.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/newarima2.R#L427-L434), [R/newarima2.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/newarima2.R#L489-L521), and [R/newarima2.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/newarima2.R#L589-L635). Version: forecast 9.0.2.
- **Verdict:** bug.
- **Mechanism:** The search's constant-eligibility flag is established from the differencing orders. When the no-constant null model beats the current best model, the selected AR and MA orders are reset to zero, but the eligibility flag itself is not changed. The following neighbourhood search therefore tests neighbours with the old constant setting, rather than exploring the neighbours of the selected no-constant model. This can omit better models, as in the reported LakeHuron case. The description is accurate.
- **Status upstream:** Fixed in the inspected development version. The development NEWS says the stepwise search now examines models without a constant when the no-constant null model is best: [forecast development NEWS](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/NEWS.md). No new report is needed if that change is released.
- **Where to report:** No report needed for the development fix; otherwise https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; the heuristic can stop at a suboptimal model because a whole neighbourhood is searched under the wrong constant setting.
Round 3 (source read)

### R014: forecast — meanf with missing values

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/mean.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/mean.R#L33-L55) and [R/mean.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/mean.R#L98-L150). Version: forecast 9.0.2.
- **Verdict:** bug.
- **Mechanism:** The mean and standard deviation are calculated after omitting missing observations, but the interval calculation uses the original series length as n. Both the t degrees of freedom (n-1) and the forecast-mean variance factor sqrt(1+1/n) must use the number of observed values, not the vector length. The reported example therefore produces an interval that is too narrow. The description is accurate.
- **Status upstream:** Fixed in the inspected development source: mean_model records the non-missing count, and forecast.mean_model also counts non-missing residuals for its interval calculation: [development R/mean.R](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/R/mean.R#L30-L55) and [development R/mean.R](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/R/mean.R#L98-L155). I found no separate matching issue or NEWS entry.
- **Where to report:** No new report is needed if the development change is released; otherwise https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; missing observations are common in time series, and using the inflated sample size understates forecast uncertainty.
Round 3 (source read)

### R040: forecast — easter(easter.mon = TRUE)

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/calendar.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/calendar.R#L111-L170). Version: forecast 9.0.2.
- **Verdict:** bug.
- **Mechanism:** The function clips the Easter-date helper vector when the observed series begins after March or ends before the final March boundary. It subsequently uses positions in that clipped helper vector as insertion positions in the full time-series dummy vector, without accounting for the removed leading period(s). The fractional shares of the holiday span can therefore be inserted into the wrong months or quarters; for some starts, the insertion lengths also cease to align, producing the reported replacement warning. The description is accurate.
- **Status upstream:** Fixed in the inspected development version. The development NEWS explicitly records correct fractions when Easter crosses two periods and the series starts in April/Q2 or ends in March/Q1: [forecast development NEWS](https://github.com/robjhyndman/forecast/blob/9064461609ad7392043c7d8662d7042b0fc740ca/NEWS.md). The older issue #34 concerns adding calendar variables, not this defect: https://github.com/robjhyndman/forecast/issues/34.
- **Where to report:** No new report is needed if the development fix is released; otherwise https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; incorrect holiday regressors can shift estimated Easter effects to the wrong seasonal periods.
Round 3 (source read)

### R041: forecast — hw(initial = "simple") intervals

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/HoltWintersNew.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/HoltWintersNew.R#L176-L235) (fit object and stored parameters), [R/HoltWintersNew.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/HoltWintersNew.R#L317-L385) (Holt-Winters recursions), [R/HoltWintersNew.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/HoltWintersNew.R#L595-L706) (simple-initialization path), and [R/etsforecast.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/etsforecast.R#L224-L284) (analytical variance calculation). Version: forecast 9.0.2.
- **Verdict:** bug.
- **Mechanism:** In the simple-initialization path, the Holt-Winters recursion uses the conventional trend smoother beta* in b_t = beta* (l_t-l_(t-1)) + (1-beta*) phi b_(t-1). The equivalent ETS recursion parameter is beta_ETS = alpha beta*, because the ETS trend update scales its innovation by beta_ETS/alpha. The fitted object is nevertheless packaged as an ETS object with beta* stored in its beta parameter slot. The analytical ETS variance calculation then uses that stored value as beta_ETS in its trend-innovation loading. Unless alpha is 1, the variance propagation uses the wrong coefficient. The reported parameter-conversion diagnosis is accurate.
- **Status upstream:** I found no matching NEWS entry or issue in the targeted forecast tracker search. The inspected development Holt-Winters path still stores the unconverted beta parameter in the ETS object, and the ETS variance calculation still consumes the stored beta parameter; I found no development fix.
- **Where to report:** https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; prediction intervals can be materially miscalibrated for the simple-initialization Holt-Winters path, especially when alpha is far from 1.
Round 3 (source read)

### R042: forecast — thetaf with seasonal adjustment

- **Source read:** [forecast 9.0.2 DESCRIPTION](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/DESCRIPTION#L1-L3); [R/theta.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/theta.R#L33-L91) and [R/theta.R](https://github.com/cran/forecast/blob/1c1d760831e446756b87b252def310f70bb13b76/R/theta.R#L148-L195). Version: forecast 9.0.2.
- **Verdict:** bug for the prediction-interval width; not a bug for residuals being on the adjusted-model scale.
- **Mechanism:** In the multiplicative seasonal path, the point forecast is reseasonalized by multiplying by the future seasonal index s_h. The standard error used for the interval width is not multiplied by that index. If the adjusted-scale forecast is m_h with standard error se_h, the reseasonalized interval should be centred at s_h m_h with half-width z |s_h| se_h. The current calculation instead uses half-width z se_h. Thus the bounds are wrong whenever the seasonal index differs from one. The reported example is consistent with this. The residuals originate from the SES model fitted to the seasonally adjusted series; they are model-scale residuals, so their not equalling original y minus the reseasonalized fitted values is defensible. The output could document that scale more clearly, but this is not the substantive numerical bug.
- **Status upstream:** The inspected development implementation still reseasonalizes the mean without scaling the standard error, and retains the underlying SES residuals. I found no matching NEWS entry or tracker issue.
- **Where to report:** https://github.com/robjhyndman/forecast/issues.
- **Severity:** medium; seasonal interval widths are systematically wrong in periods with non-unit seasonal indices, potentially understating or overstating forecast uncertainty.
Round 3 (source read)

### Summary (round 3)

The CRAN source versions checked were forecast 9.0.2 and MASS 7.3-66. The development comparison used forecast commit 9064461609ad7392043c7d8662d7042b0fc740ca.

| Report | Package | Verdict | Source read (file, lines, version) | Fixed or reported upstream? | Where to report |
|---|---|---|---|---|---|
| R008 | forecast | bug | R/etsforecast.R 65–190, 224–370; R/ets.R 1241–1248; src/etscalc.c 30–120, 250–310; 9.0.2 | Class 3 damping reported as #1339; development NEWS/source fixes damping and seasonal variance; development C source fixes AMSE recursion | forecast issue tracker for any remaining/release follow-up |
| R009 | forecast | bug | R/croston.R 54–85, 151–167; 9.0.2 | Development source forecasts from the final smoothed ratio; no matching issue/NEWS entry found | forecast issue tracker if not released |
| R012 | MASS | bug | R/polr.R 20–52, 215–237; DESCRIPTION 1–18; 7.3-66 | No matching fix/report found | Brian Ripley, Brian.Ripley@R-project.org |
| R013 | forecast | bug | R/newarima2.R 427–434, 489–521, 589–635; 9.0.2 | Development NEWS records fix for no-constant neighbourhood search | forecast issue tracker if not released |
| R014 | forecast | bug | R/mean.R 33–55, 98–150; 9.0.2 | Development source uses observed count; no matching issue/NEWS entry found | forecast issue tracker if not released |
| R040 | forecast | bug | R/calendar.R 111–170; 9.0.2 | Development NEWS records fix for April/Q2 starts and March/Q1 ends | forecast issue tracker if not released |
| R041 | forecast | bug | R/HoltWintersNew.R 176–235, 317–385, 595–706; R/etsforecast.R 224–284; 9.0.2 | No matching fix or issue found; development path retains parameter mismatch | forecast issue tracker |
| R042 | forecast | bug (interval width); residual scale defensible | R/theta.R 33–91, 148–195; 9.0.2 | No matching fix or issue found; development path retains unscaled seasonal interval width | forecast issue tracker |

For upstream status, I checked the forecast development NEWS/source and targeted GitHub issue searches. “No matching issue/NEWS entry found” is limited to those checks, not an assertion that every historical report channel was exhaustively searched. The reported R outputs are from the supplied round-3 prompt; I did not independently run R 4.6.2 or the packages in this session.
