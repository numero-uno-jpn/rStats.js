# Analysis guide 10: spectra and state-space models

English | [日本語](../ja/guide/10-spectra-state-space.md)

A time series can be described by the cycles in it (its spectrum) or by a model of how it evolves (ARMA processes,
state-space models). R has both in stats: `spec.pgram`, `spectrum`, `cpgram` and `fft` for spectra; `ARMAacf`,
`ARMAtoMA`, `acf2AR` and `arima.sim` for ARMA processes; `StructTS`, `tsSmooth` and the Kalman functions for
state-space models. rStats.js has them in `@numero-uno-jpn/rstats/timeseries`. The data are R's `ldeaths` (monthly
deaths from lung diseases in the UK, 1974 to 1979), `lh` (a hormone measured every 10 minutes) and `Nile` (the
yearly flow of the Nile, 1871 to 1970).

(Every number below is R 4.6.2's, and `test/guide10.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide10.json`.)

```js
import {
  specPgram, spectrum, cpgram, fft, armaAcf, armaToMa, acf2Ar, arimaSim, structTS, tsSmooth, kalmanForecast, boxTest,
} from "@numero-uno-jpn/rstats/timeseries";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";
```

## 1. Which cycles: the periodogram and smoothed spectra

| R | rStats.js |
| --- | --- |
| `spec.pgram(ldeaths, spans = c(3, 3))` | `specPgram(ld, { spans: [3, 3], frequency: 12 })` |
| `spectrum(ldeaths, method = "ar")` | `spectrum(ld, { method: "ar", frequency: 12 })` |
| `spec.pgram(ldeaths, taper = 0, detrend = FALSE)` | `specPgram(ld, { taper: 0, detrend: false, frequency: 12 })` |

```js
const s = specPgram(ld, { spans: [3, 3], frequency: 12 });
s.freq;                // 1/6, 1/3, 1/2, ..., 6 cycles per year (36 frequencies)
s.spec[0];             // the smoothed spectrum of the (first) series: largest at 1 cycle per year
s.df; s.bandwidth;     // 6.55 degrees of freedom, bandwidth 0.173
const a = spectrum(ld, { method: "ar", frequency: 12 });
a.order;               // 10 (chosen by AIC): the AR spectrum peaks at 1.01 cycles per year
```

The deaths follow the seasons: the spectrum has one dominant peak at one cycle per year. `specPgram` smooths the raw
periodogram with modified Daniell kernels (`spans`), tapers 10 % of each end and removes a linear trend; the spectrum
of several series (an array of columns) adds their squared coherency and phase. The raw periodogram is |fft|² / (n f):
at one cycle per year it is 885 383 both from `specPgram(ld, { taper: 0, detrend: false, frequency: 12 })` and from
`fft` of the centred series. `spectrum(..., { method: "ar" })` fits an autoregression (order by AIC) and gives its
spectrum, smoother than the periodogram.

## 2. Is it white noise: the cumulative periodogram

| R | rStats.js |
| --- | --- |
| `cpgram(lh)` (a plot) | `cpgram(lh)` (the numbers of the plot) |

```js
const c = cpgram(lh);
c.crit;   // 0.275: white noise stays within ±0.275 of the diagonal (95 %)
// the largest distance of c.cum from the diagonal j / m: 0.436, so lh is not white noise
```

The cumulative periodogram of white noise rises along the diagonal; a series with more power at low frequencies (as the
autocorrelated hormone level) rises faster and leaves the band. (rStats.js leaves out the Nyquist frequency of an even
length and keeps every Fourier frequency of an odd one; R's plot keeps one point more or fewer for half of the lengths,
for lh the Nyquist: m = 24 and a band of ±0.269. See docs/differences-from-r.md.)

## 3. ARMA processes

| R | rStats.js |
| --- | --- |
| `ARMAacf(ar = c(1.5, -0.75), lag.max = 8)` | `armaAcf([1.5, -0.75], [], { lagMax: 8 })` |
| `ARMAacf(..., pacf = TRUE)` | `armaAcf(..., { pacf: true })` |
| `ARMAtoMA(ar = c(1.5, -0.75), ma = 0.4, lag.max = 6)` | `armaToMa([1.5, -0.75], [0.4], 6)` |
| `acf2AR(acf)` | `acf2Ar(acf)` |
| `set.seed(123); arima.sim(list(ar = c(1.5, -0.75)), n = 6)` | `setSeed(123); arimaSim({ ar: [1.5, -0.75] }, 6)` |

```js
armaAcf([1.5, -0.75], [], { lagMax: 8 });  // 1, 0.857, 0.536, 0.161, -0.161, -0.362, -0.422, -0.362, -0.226
armaAcf([1.5, -0.75], [], { lagMax: 4, pacf: true });  // 0.857, -0.75, then 0: an AR(2)
armaToMa([1.5, -0.75], [0.4], 6);          // the ψ weights 1.9, 2.1, 1.725, 1.0125, 0.225, -0.422
acf2Ar(armaAcf([1.5, -0.75], [], { lagMax: 3 }))[1];  // [1.5, -0.75, 0]: Durbin-Levinson recovers the AR(2)
setSeed(123);
arimaSim({ ar: [1.5, -0.75] }, 6);         // 1.767, 2.936, 2.676, 1.346, 0.791, 0.094 (R's values)
```

The theoretical autocorrelations of this AR(2) decay as a damped cycle (its characteristic roots are complex, see
`polyroot` in guide 9); the partial autocorrelations stop after lag 2. `armaToMa` gives the moving-average (ψ) weights
of the response to one shock, and `arimaSim` simulates the process with R's random stream after `setSeed`.

## 4. A local level model: StructTS and the Kalman filter

The Nile's flow as a level that wanders (variance of its steps) plus noise (variance of the observations).

| R | rStats.js |
| --- | --- |
| `fit <- StructTS(Nile, type = "level")` | `const fit = structTS(nile, { type: "level" })` |
| `fitted(fit)`, `tsSmooth(fit)` | `fit.fitted.level`, `tsSmooth(fit).level` |
| `KalmanForecast(3, fit$model)` | `kalmanForecast(3, fit.model)` |
| `Box.test(residuals(fit), lag = 10, type = "Ljung-Box")` | `boxTest(fit.residuals, { lag: 10, type: "Ljung-Box" })` |

```js
const fit = structTS(nile, { type: "level" });
fit.coef;      // level 1469, epsilon 15099: the observations are much noisier than the level's steps
fit.loglik;    // -643.2
fit.fitted.level;       // the filtered level: 1120 (1871), 1133 (1898), 1037 (1899), ..., 798 (1970)
tsSmooth(fit).level;    // the smoothed level: 1112, 1000 (1898), 951 (1899), ..., 798
kalmanForecast(3, fit.model);  // 798.4 for each year ahead, variances 20 600, 22 069, 23 538
boxTest(fit.residuals, { lag: 10, type: "Ljung-Box" });  // 13.38, p = 0.20: no autocorrelation left
```

The filtered level uses the data up to each year and reacts to the drop of 1898 one year late; the smoothed level
uses all the data and puts the drop where it happened. The forecast of a local level is flat, with a variance that grows
by the level's variance each year. `structTS` fits the series in its own units, so a series in other units (scaled by
1e−100, or shifted by 1e8) gives the same variances, scaled; `makeArima`, `kalmanLike`, `kalmanRun`, `kalmanSmooth`
and `kalmanForecast` work on any state-space model.

---

Previous: [9. Optimisation and likelihood](09-optimisation.md) · [Contents](README.md) · Next: [11. Splines, ANOVA tables, free1way and resistant methods](11-splines-anova-free1way.md)
