# Analysis guide 8: smoothing

English | [日本語](../ja/guide/08-smoothing.md)

A scatterplot often needs a curve that follows the data without a model of its shape: how stopping distance grows
with speed, or where the level of a series changes. R has several smoothers in stats (`loess`, `smooth.spline`,
`supsmu`, `ksmooth`, `runmed`, `smooth`, `isoreg`); rStats.js has them in `@numero-uno-jpn/rstats/smoothing`. The data
are R's `cars` (the speed of 50 cars and the distance they took to stop, many speeds tied) and `Nile` (the yearly flow
of the Nile at Aswan, 1871 to 1970).

(Every number below is R 4.6.2's, and `test/guide08.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide08.json`.)

```js
import {
  loess, predictLoess, anovaLoess, loessSmooth, smoothSpline, predictSmoothSpline, runmed, tukeySmooth, ksmooth, supsmu,
  isoreg,
} from "@numero-uno-jpn/rstats/smoothing";
```

## 1. Local regression (loess)

Each point of the curve is a weighted least-squares fit (a quadratic by default) to the nearest 75 % of the data.

| R | rStats.js |
| --- | --- |
| `lo <- loess(dist ~ speed, cars)` | `const lo = loess("dist ~ speed", cars)` |
| `predict(lo, data.frame(speed = c(5, 10, 15, 20, 25, 30)), se = TRUE)` | `predictLoess(lo, [5, 10, 15, 20, 25, 30], { se: true })` |
| `anova(loess(dist ~ speed, cars, degree = 1), lo)` | `anovaLoess(loess("dist ~ speed", cars, { degree: 1 }), lo)` |
| `loess.smooth(speed, dist, evaluation = 5)` | `loessSmooth(speed, dist, { evaluation: 5 })` |

```js
const lo = loess("dist ~ speed", cars);
lo.traceHat; lo.enp; lo.s;   // 5.24; 4.83 equivalent parameters, residual standard error 15.3
const p = predictLoess(lo, [5, 10, 15, 20, 25, 30], { se: true });
p.fit;  // 7.80, 21.9, 41.2, 56.5, 95.3, NaN: no value beyond the data (the fastest car went 25 mph)
p.se;   // 7.56, 4.11, 4.71, 4.04, 8.30, NaN
anovaLoess(loess("dist ~ speed", cars, { degree: 1 }), lo);  // F = 0.832, p = 0.41: local lines are enough
loessSmooth(speed, dist, { evaluation: 5 }).y;  // 4.96, 19.2, 34.8, 54.3, 84.4 (the curve of scatter.smooth)
```

R's default fit computes the curve on a k-d tree and interpolates between its vertices; rStats.js does the same, so
the fitted values are R's. Its statistics differ slightly: R approximates the residual degrees of freedom
(Cleveland and Grosse's formula; enp 4.78 and s 15.29 here), while rStats.js computes them exactly, as R does with
`control = loess.control(statistics = "exact")` (the numbers above). With `surface: "direct"` the curve is fitted at
every point and extrapolates (168 and 277 feet at 30 and 35 mph), which shows why the interpolating surface stops at
the data.

## 2. Smoothing splines

A cubic spline with a penalty on its roughness; the penalty is chosen by generalized cross-validation, or set by the
equivalent degrees of freedom.

| R | rStats.js |
| --- | --- |
| `ss <- smooth.spline(speed, dist)` | `const ss = smoothSpline(speed, dist)` |
| `smooth.spline(speed, dist, df = 10)` | `smoothSpline(speed, dist, { df: 10 })` |
| `predict(ss, c(5, 15, 25, 30))$y` | `predictSmoothSpline(ss, [5, 15, 25, 30])` |
| `predict(ss, c(5, 15, 25), deriv = 1)$y` | `predictSmoothSpline(ss, [5, 15, 25], { deriv: 1 })` |

```js
const ss = smoothSpline(speed, dist);
ss.df; ss.spar; ss.lambda;   // 2.64 degrees of freedom (spar 0.780, lambda 0.111): almost a straight line
smoothSpline(speed, dist, { df: 10 }).spar;  // 0.354: a wiggly curve with 10 degrees of freedom
predictSmoothSpline(ss, [5, 15, 25, 30]);    // 4.99, 40.2, 84.1, 108: a straight line beyond the data
predictSmoothSpline(ss, [5, 15, 25], { deriv: 1 });  // 3.33, 3.81, 4.79 feet per mph: the distance grows faster at speed
```

GCV prefers a nearly straight line here, though the slope still rises from 3.3 to 4.8 feet per mph over the range.
rStats.js reproduces R's internal choices (the scale of `spar`, the knots, the search), so `spar`, `lambda` and `df`
mean what they mean in R. With tied x values (as here) R warns that `cv: true` (leave-one-out cross-validation) is
doubtful; near a straight line its criterion is so flat that R and rStats.js stop at different `spar` (2.0000096 and
2.0000152 degrees of freedom), so the example uses GCV.

## 3. Robust smoothers of a series

The flow of the Nile fell around 1898, when the building of the first Aswan dam began: the mean is 1098 for
1871 to 1898 and 850 from 1899 on.
Running medians follow such a step without rounding it off, and ignore single outliers.

| R | rStats.js |
| --- | --- |
| `runmed(Nile, 7)` | `runmed(nile, 7).y` |
| `smooth(Nile)` | `tukeySmooth(nile).y` |
| `smooth(Nile, twiceit = TRUE)` | `tukeySmooth(nile, { twiceit: true }).y` |

```js
// 1896 to 1905: the data, then running medians of 7, then Tukey's 3RS3R
nile.slice(25, 35);            // 1220, 1030, 1100, 774, 840, 874, 694, 940, 833, 701
runmed(nile, 7).y.slice(25, 35);       // 1150, 1100, 1030, 874, 874, 840, 833, 840, 833, 833
tukeySmooth(nile).y.slice(25, 35);     // 1220, 1100, 1030, 840, 840, 840, 840, 833, 833, 833
```

`runmed` takes the median of every window of k values (k odd) and Tukey's end rules at the ends. `tukeySmooth`
(R's `smooth`) repeats running medians of 3 until nothing changes, splits two-point plateaus and repeats again
(`kind: "3RS3R"`, the default); `twiceit` adds the smooth of the residuals ("twicing").

## 4. Kernels, the super smoother and isotonic regression

| R | rStats.js |
| --- | --- |
| `ksmooth(speed, dist, "normal", bandwidth = 5, x.points = c(5, 10, 15, 20, 25))` | `ksmooth(speed, dist, { kernel: "normal", bandwidth: 5, xPoints: [5, 10, 15, 20, 25] })` |
| `supsmu(speed, dist, span = 0.3)` | `supsmu(speed, dist, { span: 0.3 })` |
| `isoreg(speed, dist)` | `isoreg(speed, dist)` |

```js
ksmooth(speed, dist, { kernel: "normal", bandwidth: 5, xPoints: [5, 10, 15, 20, 25] }).y;  // 9.84, 23.8, 40.4, 54.2, 85.5
const su = supsmu(speed, dist, { span: 0.3 });  // one value per distinct speed (19 of them)
su.y.slice(0, 3);                                // 6.24, 13.3, 15.6 at 4, 7 and 8 mph
const ir = isoreg(speed, dist);
ir.yf;      // 6, 6, 13, 13, 13, 13, 23.2, ..., 60, 60, 92, 92, 92, 92, 92: a step function that never decreases
ir.iKnots;  // 2, 4, 6, 15, 19, 31, 43, 45, 50: where its steps end
```

`ksmooth` is the Nadaraya-Watson kernel average (the bandwidth puts the kernel's quartiles at ±0.25 bandwidth).
`supsmu` is Friedman's running-lines smoother; with its default span `"cv"` it chooses among three spans point by point,
but with tied x values R's choice differs from rStats.js's (a rule not found; a fixed span, as here, is R's), so use a
fixed span when x has ties. `isoreg` fits the least-squares step function that never decreases, by pooling adjacent
violators: the stopping distance as a function of speed when it is assumed only to grow.

---

Previous: [7. Influence, contingency tables, principal components and two distributions](07-influence-tables-components.md) · [Contents](README.md) · Next: [9. Optimisation and likelihood](09-optimisation.md)
