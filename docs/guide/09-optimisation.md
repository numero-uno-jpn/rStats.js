# Analysis guide 9: optimisation and likelihood

English | [日本語](../ja/guide/09-optimisation.md)

When no ready-made function fits the model, the analysis is written as a function to minimise: a negative
log-likelihood, a sum of squares, a criterion with constraints. R has general minimisers in stats (`nlm`, `nlminb`,
`constrOptim`, besides `optim`), `stats4::mle` for likelihoods with their profiles, and self-starting models that find
their own starting values for `nls`; rStats.js has them in `@numero-uno-jpn/rstats/numerics` and `/regression`. The data
are R's `precip` (the yearly precipitation of 70 US cities) and `Puromycin`, and the examples of the help pages of
`constrOptim` and `mle`.

(Every number below is R 4.6.2's, and `test/guide09.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide09.json`.)

```js
import { nlm, nlminb, constrOptim, polyroot } from "@numero-uno-jpn/rstats/numerics";
import { mle, mleSummary, mleConfint, getInitial, nls, SSmicmen } from "@numero-uno-jpn/rstats/regression";
import { dgamma, dpois } from "@numero-uno-jpn/rstats/distributions";
import { solve } from "@numero-uno-jpn/rstats/linalg";
```

## 1. A likelihood minimised two ways

A gamma distribution for the precipitation, by maximum likelihood: the shape and rate must be positive. `nlm` works
without constraints, so it is given the logarithms of the parameters; `nlminb` takes the bounds itself.

| R | rStats.js |
| --- | --- |
| `nll <- function(p) -sum(dgamma(precip, p[1], p[2], log = TRUE))` | `const nll = (p) => -sum(precip.map((v) => dgamma(v, p[0], { rate: p[1], log: true })))` |
| `nlm(function(q) nll(exp(q)), c(0, 0), hessian = TRUE)` | `nlm((q) => nll(q.map(Math.exp)), [0, 0], { hessian: true })` |
| `nlminb(c(1, 1), nll, lower = c(1e-8, 1e-8))` | `nlminb([1, 1], nll, { lower: [1e-8, 1e-8] })` |

```js
const a = nlm((q) => nll(q.map(Math.exp)), [0, 0], { hessian: true });
a.estimate.map(Math.exp);  // shape 4.717, rate 0.1352 (code 1: the gradient is close to 0)
a.minimum;                 // 288.46
solve(a.hessian).map((row, i) => Math.sqrt(row[i]));  // 0.163, 0.172: standard errors of log(shape) and log(rate)
const b = nlminb([1, 1], nll, { lower: [1e-8, 1e-8] });
b.par; b.objective;        // 4.7171, 0.13522; 288.46
```

The two agree: shape 4.72 and rate 0.135 (a mean of 34.9 inches). On the log scale the curvature (the hessian) gives
standard errors directly, 16 % and 17 % of the parameters. Both minimisers stop at their tolerances: `nlm` within its
gradient tolerance of the exact optimum (here R's estimate is 1.6e-5 from it, rStats.js's 1.4e-7), `nlminb` within
about 1e-7. Badly scaled parameters need help, as in R: `typsize` for `nlm`, `scale` (about 1 / the parameter's size)
for `nlminb`.

## 2. Linear inequality constraints

`constrOptim` minimises subject to `ui %*% theta >= ci` with a logarithmic barrier around `optim`; the start must be
strictly inside. The quadratic programme of its help page:

| R | rStats.js |
| --- | --- |
| `constrOptim(c(2, -1, -1), fQP, gQP, ui = t(Amat), ci = bvec)` | `constrOptim([2, -1, -1], fQP, ui, [-8, 2, 0], { grad: gQP })` |

```js
const fQP = (b) => -5 * b[1] + 0.5 * (b[0] ** 2 + b[1] ** 2 + b[2] ** 2);
const gQP = (b) => [b[0], b[1] - 5, b[2]];
const ui = [[-4, -3, 0], [2, 1, 0], [0, -2, 1]];  // R's t(Amat): one row per constraint
const c = constrOptim([2, -1, -1], fQP, ui, [-8, 2, 0], { grad: gQP });
c.par;              // 0.4762, 1.0476, 2.0952 (the exact solution: 10/21, 22/21, 44/21)
c.value;            // -2.381
c.outerIterations;  // 3
```

The solution lies on the second and third constraints. The barrier keeps it slightly inside the region (about `mu`
= 1e-4 away), so the last digits differ from the exact solution on the boundary.

## 3. A likelihood with its profile: stats4::mle

`mle` minimises a negative log-likelihood written with named parameters, and gives the standard errors, the
likelihood's profile and intervals from it. The example of R's help: counts falling with x as ymax / (1 + x / xhalf).

| R | rStats.js |
| --- | --- |
| `fit <- mle(LL)` (starts as LL's defaults) | `const fit = mle(LL, { start: { ymax: 15, xhalf: 6 } })` |
| `summary(fit)` | `mleSummary(fit)` |
| `confint(fit)` | `mleConfint(fit, { method: "spline" })` (R's), `mleConfint(fit)` (exact) |

```js
const LL = (p) => -sum(y.map((v, i) => dpois(v, p.ymax / (1 + x[i] / p.xhalf), { log: true })));
const fit = mle(LL, { start: { ymax: 15, xhalf: 6 } });
fit.coef;                 // ymax 24.99, xhalf 3.057
mleSummary(fit).stdError; // 4.22, 1.03; -2 log L = 57.21, AIC 61.21
mleConfint(fit, { method: "spline" });  // ymax 17.88 to 34.62, xhalf 1.662 to 6.479 (R's interpolation)
mleConfint(fit);          // ymax 17.882 to 34.619, xhalf 1.6614 to 6.4784 (the exact roots)
```

The profile intervals are asymmetric (ymax 24.99 − 7.1, + 9.6), which the standard error alone would not show. R
interpolates the profile between its grid points; rStats.js's default solves for the exact points where the
likelihood-ratio statistic reaches the χ² quantile, and `method: "spline"` gives R's interpolation.

## 4. Self-starting models

A nonlinear model needs starting values; the self-starting models of R (`SSlogis`, `SSmicmen`, `SSasymp`, … ten in all)
find their own. `Puromycin`: the rate of an enzymatic reaction against the substrate concentration, for the treated
cells, with the Michaelis-Menten model Vm conc / (K + conc).

| R | rStats.js |
| --- | --- |
| `getInitial(rate ~ SSmicmen(conc, Vm, K), data = treated)` | `getInitial("rate ~ SSmicmen(conc, Vm, K)", treated)` |
| `nls(rate ~ SSmicmen(conc, Vm, K), data = treated)` | `nls("rate ~ SSmicmen(conc, Vm, K)", treated)` |
| `SSmicmen(c(0.02, 0.1, 1), 212.7, 0.0641)` | `SSmicmen([0.02, 0.1, 1], 212.7, 0.0641).value` |

```js
getInitial("rate ~ SSmicmen(conc, Vm, K)", treated);  // Vm 212.68, K 0.06412
const fm = nls("rate ~ SSmicmen(conc, Vm, K)", treated);  // the same: standard errors 6.95 and 0.00828, sigma 10.93
SSmicmen([0.02, 0.1, 1], 212.7, 0.0641).value;  // 50.58, 129.6, 199.9 (with .gradient, the derivatives)
```

The maximum rate is 213 counts/min² and half of it is reached at 0.064 ppm. rStats.js's starting values are the
least-squares fit itself (R's routines reach it to about 1e-7), and they do not depend on the units of x and y: the
same fit for concentrations in ppm or in 1e-100 ppm.

## 5. The roots of a polynomial

`polyroot` gives the complex roots of z[0] + z[1] x + … + z[n] x^n. An AR(2) process x_t = 1.5 x_(t−1) − 0.75 x_(t−2) + e_t
is stationary when the roots of 1 − 1.5 z + 0.75 z² lie outside the unit circle:

| R | rStats.js |
| --- | --- |
| `polyroot(c(1, -1.5, 0.75))`, `Mod(...)` | `polyroot([1, -1.5, 0.75])` (`re`, `im`) |

```js
const r = polyroot([1, -1.5, 0.75]);  // 1 ± 0.5774i
r.re.map((v, i) => Math.hypot(v, r.im[i]));  // 1.1547, 1.1547: outside the unit circle, so stationary
```

The complex pair means that the autocorrelations oscillate as they decay. rStats.js returns the roots sorted by modulus,
then argument (R's order is that of its algorithm, roughly by modulus).

---

Previous: [8. Smoothing](08-smoothing.md) · [Contents](README.md) · Next: [10. Spectra and state-space models](10-spectra-state-space.md)
