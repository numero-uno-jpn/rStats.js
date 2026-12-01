# How R's spectra, kernels, state-space models, arima.sim and ARMA tools behave (1.32.0, draft)

R 4.6.2 (x86_64) behaviour found in `experiments/ts132-log.md` (sections in brackets) and the proposed rStats.js API.
Clean room: R's help pages, the books and papers named, and the output of exported functions only.
Literature: Bloomfield (1976, spectra, bandwidth, taper corrections), Brockwell and Davis (1991, kernels, ARMAacf, df),
Durbin and Koopman (2001, Kalman filter and smoother), Harvey (1989, structural models), Gardner, Harvey and Phillips
(1980, AS 154), Singleton (1979, fft), Venables and Ripley (2002, cpgram), Stephens (1970, the band).

## What exists in src/timeseries (reuse)

- `src/internal/fft.ts`: radix-2 complex fft only (used by density). Needs a general-length fft (see Choice 1).
- `statsTs.ts`: `tsFilter` (stats::filter), `ar` (yule-walker, burg, ols, mle; aic, order.max), `diffinv`, `boxTest`, `decompose`, `arima0`.
- `forecastUtils.ts`: `specAr` (500 points, no frequency scaling, no order or method options, no ar-fit input): to be replaced by the full `specAr`.
- `arima.ts`: `expandArma`, `stationaryCovariance` (closed form and doubling: the Pn of makeARIMA), `minRootModulus` (exported: the arima.sim burn-in), a private
  specialised `kalman` (ARMA + differencing, F < 1e4 rule: not reusable for general models), `predictArima`.
- `acf.ts`: acf, pacf, ccf (direct sums). `src/optim`: `optim` with L-BFGS-B, numerical gradient, bounds, ndeps, factr, pgtol, lmm (R's algorithm: reproduces StructTS to 1e-6, log 6).
- `src/random`: `rnorm`, `runif`, `setSeed` (R's streams), so arima.sim can match R draw for draw.
- Not present: fft, mvfft, nextn, convolve, spec.pgram, spec.taper, spectrum, cpgram, kernel, kernapply, df.kernel, bandwidth.kernel, StructTS, KalmanLike/Run/Smooth/Forecast,
  makeARIMA, tsSmooth, tsdiag, arima.sim, ARMAacf, ARMAtoMA, acf2AR.

## Proposed API (names in rStats.js's style; arrays, options objects)

Time series are plain arrays; a series' frequency is an option `frequency` (default 1) because there is no ts class (as `decompose`, `holtWinters`). Complex numbers: `{ re: number[], im: number[] }`.

- `fft(z, { inverse? })`, `mvfft(columns, { inverse? })` (columns as arrays), `fftND(array, dims)` optional; `nextn(n, { factors? })`;
  `convolve(x, y, { conj?, type?: "circular" | "open" | "filter" })` (type spelled out in full; no partial matching).
- `specTaper(x, { p? })`; `specPgram(x, { spans?, kernel?, taper?, pad?, fast?, demean?, detrend?, frequency?, naAction? })` returning
  `{ freq, spec, coh, phase, kernel, df, bandwidth, nUsed, origN, method, taper, pad, detrend, demean }` (`spec` an array for one series, an array of columns for several); `spectrum(x, { method: "pgram" | "ar", ... })`;
  `specAr(x, { nFreq?, order?, method?, frequency?, fit? })`; `cpgram(x, { taper?, frequency? })` returning plot data `{ freq, cum, band: [[x0, y0, x1, y1], [..]], crit }`.
- `kernel(name | coef, { m?, r?, name? })` returning `{ coef, m, name }`; `kernelValue(k, i)` (the `[` method) and `kernelCoefficients(k)` (full -m..m); `dfKernel(k)`, `bandwidthKernel(k)`; `kernapply(x, k, { circular? })` for arrays, columns and kernels.
- `structTS(x, { type?, frequency?, init?, fixed?, optimControl? })` returning `{ coef, coefNames, loglik, loglik0, code, residuals, fitted, model0, model, data }`; `tsSmooth(fit)`; `tsdiag(fit, { gofLag? })` returning `{ stdResiduals, acf, acfBand, pValues }` (plot data).
- `makeArima(phi, theta, delta, { kappa?, ssInit? })`, `kalmanLike(y, mod, { nit?, update? })`, `kalmanRun(...)`, `kalmanSmooth(...)`, `kalmanForecast(nAhead, mod, { update? })`; state-space model as `{ T, Z, h, V, a, P, Pn, ...}` (matrices as arrays of rows).
- `arimaSim(model, n, { randGen?, innov?, nStart?, startInnov?, sd? })` (model `{ ar?, ma?, order? }`); `armaAcf(ar, ma, { lagMax?, pacf? })`, `armaToMa(ar, ma, lagMax)`, `acf2Ar(acf)`.

## fft, nextn, convolve (log 1)

- DFT, `y[h] = sum z[k] exp(-2 pi i (k-1)(h-1)/n)`, inverse with `+`, not divided; works for every length including 0 (empty) and 1; complex input; mvfft by columns; NA gives all NA; Inf the Inf pattern.
- R's accuracy for primes is ~1e-13 relative (1e-15 for smooth lengths) and its time quadratic (100003: 149 s). Rebuilding R's Singleton fft is not needed: any correct fft agrees within 1e-12 relative (see Choice 1).
- nextn: smallest product of the factors >= n; R's oddities (nextn(0) = 1, nextn(10.5) = 10, non-coprime factors) in Choice 2.
- convolve: see log 1: circular and open compute `r[k] = sum x[k-m+i] y[i]` (a correlation: the usual convolution is `convolve(x, rev(y), "open")`); `conj = FALSE` gives the usual circular convolution; filter is the middle `n - m + 1` values of open.
  Direct summation is exact for short inputs; use fft above a size threshold (outputs differ ~1e-15 from R's: tests with an absolute tolerance).

## kernel, kernapply, df.kernel, bandwidth.kernel (log 2)

- daniell: 1/(2m+1); modified.daniell: 1/(2m), last 1/(4m); m vector = convolution of the kernels (m total = sum); dirichlet and fejer: formulas in log 2 (Dirichlet `sin((r + 1/2) theta)/sin(theta/2)`, Fejer `(sin(r theta/2)/sin(theta/2))^2 / r`, theta = 2 pi k / (2m+1), normalised); coefficient validation `coef[0] + 2 sum = 1`.
- `dfKernel = 2 / sum(k^2)`; `bandwidthKernel = sqrt(sum((1/12 + i^2) k_i))` (NaN where negative, R warns).
- kernapply: `r[i] = sum_j k[j] x[i+j]`, n - 2m values (circular: n); x shorter than the kernel errors; NA anywhere gives NA everywhere in R (fft); kernels convolve.

## spec.pgram family (log 3)

All formulas were rebuilt to 3e-16: detrend (default) = residuals of the regression on 1 and t, else demean; split cosine bell taper (spec.taper, p in [0, 0.5]); pad `N = N0 + floor(N0 * pad)` then `nextn` if fast;
`spec_j = |fft_j|^2 / (N0 * frequency * u2)`, `u2 = 1 - 5 p / 4` (p the taper proportion); zero frequency replaced by `(I_1 + I_{N-1})/2` (complex for cross-spectra: real part); circular smoothing over the whole length with `kernel("modified.daniell", spans %/% 2)` (spans win over kernel);
`df = dfKernel(k) / (u4 / u2^2)`, `u4 = 1 - 93 p / 64`; `bandwidth = bandwidthKernel(k) * frequency / N` (raw: kernel of m = 0); coh and phase from the smoothed cross-spectra, `phase = Arg(P_ij)`, columns `i + (j-1)(j-2)/2`.
spec.ar: `var.pred / |1 - sum a_k e^{-2 pi i f k}|^2 / frequency` at `seq(0, 0.5, length = nFreq) * frequency` (includes 0). cpgram: demean, taper, `|fft|^2/n`, drop the last point when the number of points is even, cumulative share, band `1.358 / (sqrt(m) + 0.12 + 0.11/sqrt(m))`, m = points - 1.

## StructTS and the Kalman functions (log 6, 7)

- Model (Harvey): level `m' = m + xi`; trend adds slope; BSM adds `s_t = -s_{t-1} ... - s_{t-f+1} + omega` (state size 2 + f - 1 for BSM). Parameters: level, (slope), (seas), epsilon.
- Estimation exactly as R, reproduced in the prototype to 1e-6: variances divided by `vx = var(x)/100`, start 1 each, bounds [0, Inf), L-BFGS-B with R's defaults on `0.5 (S1 + S2)/N`; `a0 = (x_1, 0, ...)`, `P0 = 1e6 vx` in **every** matrix entry, prediction before each observation (nit = -1).
- `loglik = -0.5 (n/N)(S1 + S2) - 0.5 N log(2 pi)`; `loglik0 = -0.5 (n/N)(S1+S2) + n log(2 pi)`; residuals `v/sqrt(F)`; fitted: filtered states (level, slope, seasonal); `tsSmooth` = smoothed first states of model0 with nit = -1.
- KalmanLike: `Lik = 0.5 (log(ssq/nu) + sumlog/nu)`, `s2 = ssq/nu`; prediction when `l > nit` (nit = -1 every step; 0: first step uses the model's Pn); KalmanRun: standardised residuals and filtered states; KalmanSmooth: fixed-interval (Durbin-Koopman); KalmanForecast: `pred = Z a`, `var = Z P Z' + h` unscaled; update attributes.
- makeARIMA: fields and Pn in log 7 (reuse `stationaryCovariance`; kappa 1e6 on the differencing states).
- tsdiag: standardised residuals, acf (10 log10 n lags, band +- 1.96/sqrt(n)), Ljung-Box p-values at lags 1..gofLag (default 10), fitdf 0.

## arima.sim (log 9)

n.start = p + q + (p > 0 ? ceiling(6 / log(minroots)) : 0). Draws: n.start burn-in draws first (`rand.gen(n.start, ...)`), then n innovations (`rand.gen(n, ...)`); x = [burn-in, innov]; MA applied first (filter sides 1 with (1, ma), first q set to 0),
then the AR recursion, drop the burn-in, then `diffinv` of order d (output n + d with d leading zeros). With `innov` given the burn-in draws are still consumed. Errors and texts in log 9.

## Choices (to be decided by the owner)

1. **fft algorithm for any length** (R: Singleton mixed radix; primes quadratic, relative error up to 3e-13 at 1e5). Facts: rStats.js has only radix-2. Options: (a) mixed radix for 2, 3, 4, 5 and small factors plus Bluestein's chirp-z for large prime factors (O(n log n), error ~1e-15 relative); (b) a direct DFT for primes (quadratic, as R, accuracy depends on angle reduction); (c) always zero-pad (changes results: no).
   Recommended: (a) with exactly reduced twiddle angles (`(k h) mod n`), documented as agreeing with R to 1e-12 relative (R is the less accurate one for large primes); the user should know results are not bit-identical.
2. **nextn oddities**: R returns 1 for 0 and negatives, truncates 10.5 to 10, accepts non-integer factors (2.5 acts as 2) and gives non-minimal results for non-coprime factors. Recommended: nextn(0) = 1 kept, negative and non-integer n an error, factors validated (integers >= 2), the true smallest product (document the non-coprime difference).
3. **convolve "filter" corners** (m = 1 drops two values, n = m = 1 returns empty, y longer gives empty). Recommended: the correct middle part (length n - m + 1 whenever m <= n; error for m > n), reported to R as a candidate (the owner reports).
4. **convolve's convention**: R's `convolve(x, y)` is a correlation. Recommended: exactly R's (names say so in docs), plus no extra function.
5. **kernapply and NA/Inf** (fft spreads NA to every value in R). Recommended: direct sums, NA only where a window touches an NA (Inf likewise), documented difference; error `x shorter than kernel` as R.
6. **bandwidth.kernel NaN with a negative sum** (Dirichlet kernels): R warns and returns NaN. Recommended: NaN (as R) without a warning channel; document.
7. **spec.pgram scaling overflow** (1e160 data gives Inf in R). Recommended: scale internally by a power of two (as ar/arima in rStats.js), so that 1e200 data works; difference documented.
8. **spec.pgram edge cases** (n = 1 error "subscript out of bounds"; one-column ts matrix gives a recycling warning; `na.action` names). Recommended: n = 1 a clear error; the NA policy as an option `naAction: "fail" | "omit" | "pass" | "contiguous"` (default "fail", R's na.fail); the odd R message texts not imitated.
9. **cpgram plot data only** (R draws). Recommended: return the plotted numbers (log 5) and, for n = 1..3, an error; dropping the last point for even point counts exactly as R.
10. **StructTS reproduction of R's digits**: only R's default start gives R's coefficients to 4 digits (the optimiser stops at 1e7 eps); the prototype with rStats.js's L-BFGS-B matches R to 1e-6 relative. Recommended: implement R's objective and start exactly (tests with rtol 1e-4 on variances, 1e-8 on loglik); document that other starts end at slightly different points.
11. **StructTS with missing values: the n/N factor** (R's loglik is inflated by n/N, e.g. -642.118 versus the Gaussian -625.528 for Nile with 3 NA; the optimum is the same). Recommended: report R's `loglik` and `loglik0` as R (so results compare), and add `logLikGaussian` (the true value); candidate report to R's authors by the owner.
12. **StructTS with an unreasonable `fixed` / `init`** (length not checked; `init = c(0, 0)` returns (0, 0) with code 0; "all parameters were fixed" for a wrong length; var 0 errors with "L-BFGS-B needs finite values of 'fn'"). Recommended: validate lengths (error naming the expected number of parameters), R returns the degenerate fit for `init = 0`? No: recommended a RangeError for non-positive start values when the series has variance (documented), a clear error for constant series.
13. **StructTS multimodality** (UKgas BSM: 6 of 20 random starts end at worse optima with code 0). Recommended: R's single default start only; no multi-start (not R's behaviour); document the risk and offer `init` as R does. Optional later: `multiStart` option (not R).
14. **KalmanLike/Run/Smooth `nit` > 0** (semantics not found). Recommended: support nit = -1 and 0 only (what arima and StructTS use); other values a RangeError ("nit must be -1 or 0").
15. **Kalman functions' model checks** (R checks nothing: wrong sizes recycle or crash, makeARIMA accepts nonstationary phi with Pn negative or Inf, unknown SSinit silently Gardner). Recommended: validate shapes (clear errors), makeArima errors for nonstationary phi (|root| <= 1 with no differencing) and for unknown ssInit; document.
16. **arima.sim details**: R accepts a short `innov` (NA padded), misspelled model names, rand.gen returning n+1; n = 5.7 truncated. Recommended: errors for short `innov` and for unknown model element names; n must be a positive integer (non-integer error); the stream and the n.start rule exactly R's (verified by 12 cases).
17. **ARMAacf / ARMAtoMA / acf2AR corners**: R crashes on `ARMAacf(0.8, lag.max = 0, pacf = TRUE)`, returns two values with an NA name for `lag.max = 0` (acf), does not check stationarity (ARMAacf(1.1) = 1.1^k), accepts non-positive-definite acf in acf2AR (garbage), pacf unnamed. Recommended: `lagMax = 0` gives (1) for the acf and an empty array for the pacf; stationarity errors for armaAcf only where the solution does not exist (|root| <= 1 for the AR polynomial: error "ar part not stationary"); acf2Ar errors when a Durbin-Levinson step has |pacf| >= 1; the R crash reported by the owner.
18. **tsdiag**: R draws. Recommended: return the three data sets (std residuals, acf with its band, Ljung-Box p-values with fitdf 0); not the plot.

## Scope questions

- **Include the multivariate pgram (coh, phase)**: moderate cost (cross-spectra with the real-part zero-frequency rule); recommended yes (the owner asked).
- **spec.pgram `kernel` for `dirichlet`/`fejer`**: free once `kernel` exists; yes.
- **fftND (arrays > 2 dims)**: low use; recommended `fft` and `mvfft` only, 2-d `fft2` optional later.
- **KalmanLike nit > 0, SSinit "Rossignol2011"**: Rossignol equals Gardner for stationary models (1e-16) and the nonstationary results are nonsense in both: recommended accept the option and use one algorithm.
- **StructTS on mts, `tsSmooth` on Arima**: R errors; not included.
- **Order of work**: (1) fft/nextn/convolve (general-length fft, tests against direct DFT); (2) kernels, kernapply; (3) specTaper, specPgram (univariate, then multivariate), spectrum, cpgram, specAr; (4) armaAcf, armaToMa, acf2Ar, arimaSim; (5) Kalman core (makeArima, kalmanLike/Run/Smooth/Forecast); (6) structTS, tsSmooth, tsdiag; (7) docs and fixtures from `experiments/ts132-*.json`.
- **Size estimate**: ~25 functions; fft (hard-ish: Bluestein, tests), StructTS and Kalman (medium: the prototype is 40 lines; the oracle fixtures exist), the rest easy; one new file per family under `src/timeseries` plus a spectra entry.

## Decisions (2026-12-01)

The owner delegated the decisions to Claude, each reviewed one by one. As recommended, except 11:

1. fft: mixed radix plus Bluestein for large prime factors, exactly reduced twiddle angles; agreement with R to 1e-12
   relative documented (R is the less accurate one for large primes).
2. nextn: nextn(0) = 1; negative and non-integer n an error; factors validated; the true smallest product.
3. convolve "filter": the correct middle part (m <= n), an error for m > n; R's corners a report candidate.
4. convolve: exactly R's convention (a correlation), documented.
5. kernapply: direct sums, NA only where a window touches it; R's "x shorter than kernel" error.
6. bandwidthKernel: NaN as R, documented.
7. specPgram: internal scaling by a power of two (no overflow at 1e160).
8. specPgram: a clear error for n = 1; `naAction: "fail" | "omit" | "pass" | "contiguous"` (default "fail").
9. cpgram: the plotted numbers, as R (the last point dropped for an even count); an error for n <= 3.
10. StructTS: R's objective and default start exactly; tests with rtol 1e-4 on the variances, 1e-8 on loglik.
11. **StructTS with missing values: `loglik` is the true Gaussian log-likelihood** (not as recommended: R's value is
    inflated by n/N, an error by the owner's rule "R の誤りは模倣しない"); R's scaling documented in the differences
    database and a report candidate. The fitted variances are the same either way.
12. StructTS: lengths of `fixed`/`init` validated; non-positive start values an error where the series has variance; a
    clear error for a constant series.
13. StructTS: R's single default start only; `init` as R; the multimodality documented.
14. Kalman functions: nit -1 and 0 only (a RangeError otherwise).
15. Kalman functions and makeArima: shapes validated; nonstationary phi and unknown ssInit errors.
16. arimaSim: errors for a short `innov`, unknown model names and non-integer n; R's stream and n.start rule exactly.
17. armaAcf etc.: lagMax 0 gives (1) and an empty pacf; "ar part not stationary" where no solution exists; acf2Ar errors
    when |pacf| >= 1; R's crash a report candidate.
18. tsdiag: the three data sets, not the plot.

Scope as recommended: multivariate pgram (coherency, phase) included; dirichlet and fejer kernels included; fft and mvfft
only (no N-d); SSinit "Rossignol2011" accepted with one algorithm; StructTS on mts and tsSmooth on Arima out. Order of
work as proposed.

Notes from the implementation (2026-12-01):

- 7: the scaling is implemented, but its gain is small: R's Inf at 1e160 data is where the spectrum itself (about the
  square of the data) is beyond the range of doubles; only intermediate overflow is removed. 1e200 data cannot work.
- The degrees of freedom include the padding factor N0 / N (the research note said the padding does not enter df; R's
  output says it does: experiments/ts132-log.md 3, correction).
- StructTS: the UKgas "trend" fit ends with L-BFGS-B code 52 here (0 in R) at the same variances, as the prototype did.
