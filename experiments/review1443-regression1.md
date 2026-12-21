# Review 1.44.3: regression, first half (rq, nls, selfStart, rlm, glmNb, betareg, tobit, multinom)

Branch dev/review-1.44.3 at 78d0045e, dist built from it. Scripts in
`~/.claude/jobs/e76da9c2/tmp/review-reg1/` (t*.mjs for rStats.js, r*.R for R 4.6.2 in rstats-oracle-amd64; every R
file passed scripts/r-experiment-check.mjs first).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| G1 | src/models/nls.ts:236, 770 | A self-starting model's start comes from the parameter's *name* (Asym, xmid, Vm, K, R0, ...), not its position in the SS call: `SSlogis(x, a, m, s)` (data ×1000), `SSmicmen(conc, V, Km)`, `SSasymp(t, a, b, c)`, `SSfpl(x, lo, hi, m, s)` fail, and `SSmicmen(conc, K, Vm)` puts Vm's start on K. R fits all of them | confirmed | medium |
| G2 | src/models/nls.ts:767 | The self-start uses the first data variable of the expression as x: for `SSfol(Dose, Time, ...)` that is Dose, so the start depends on Dose's size and ignores Time's. Dose 0.402 or 402, or Time in minutes, gives "singular gradient". R fits them | confirmed | medium |
| G3 | src/models/nls.ts:814 | A missing weight (NaN or null) is an error ("weights must be finite and non-negative"), even on a row whose response is missing. R's na.omit drops the row and fits | confirmed | medium |
| G4 | src/models/multinom.ts:589 | `multinomPredict` with newdata after a formula with `factor(g)`: "object 'factor(g)' not found" (it looks up the term's name as a column). R predicts | confirmed | medium |
| G5 | src/models/multinom.ts:296 | A response level that only rows of weight 0 have is kept (no "group is empty" warning). Its coefficients have no maximum (they go to -Inf), but the fit says `converged: true` with no warning: coefficient -22.8, SE 9.2e4. nnet also keeps the level and does not warn | confirmed | medium |
| G6 | src/models/nls.ts:970 | `nlsPredict` with newdata that lacks a predictor column returns NaN for every row and does not raise an error. R returns something unrelated (the fit's 8 fitted values for 2 new rows) | confirmed | low |
| G7 | src/models/nls.ts:845 | `lower`/`upper` without `algorithm: "port"` is an error. R warns "upper and lower bounds ignored unless algorithm = "port"" and fits | confirmed | low |
| G8 | src/models/multinom.ts (n in multinomSummary) | Rows of weight 0 count in `n`, so with them Cox-Snell and Nagelkerke differ from the same fit with those rows dropped (0.0620 against 0.0674). D0744 says n is "the rows the model uses" | suspected (by design?) | low |

## Confirmed findings

### G1
```js
nls("y ~ SSlogis(x, a, m, s)", d2)           // d2 = x*1000, y*1000 of the getInitial doc example
// ERR singular gradient: singular gradient matrix; parameters are not locally identifiable
nls("y ~ SSlogis(x, Asym, xmid, scal)", d2)   // {"Asym":10025.43,"xmid":5018.80,"scal":1324.96}
nls("rate ~ SSmicmen(conc, V, Km)", m)        // ERR step factor reduced below minFactor
nls("rate ~ SSmicmen(conc, K, Vm)", m)        // ERR step factor reduced below minFactor
nls("y ~ SSasymp(t, a, b, c)", ad)            // ERR singular gradient ...
nls("y ~ SSfpl(x, lo, hi, m, s)", d)          // ERR singular gradient ...
```
R: `a 10025.433, m 5018.804, s 1324.961`; `V 207.28134, Km 0.05677579`; `K 207.28134, Vm 0.05677579`;
`a 9.4997314, b 0.6043398, c -1.2075911`; `lo -0.0911, hi 10.0783, m 5.0045, s 1.3595`.
(`getInitial` with renamed parameters at unit scale works, through `unitScale`. A self-start whose start does not
fail can still converge to another local minimum.)

### G2
```js
// Theoph subject 1: Time, conc; Dose constant
nls("conc ~ SSfol(Dose, Time, lKe, lKa, lCl)", { Dose: 4.02, ... })   // lKe -2.91961, lKa 0.57516, lCl -3.91586
nls(..., { Dose: 0.402, ... })                                          // ERR singular gradient ...
nls(..., { Dose: 402, ... })                                            // ERR singular gradient ...
nls(..., { Dose: 4.02, Time: Time*60, ... })                            // ERR singular gradient ...
getInitial(same formula, Time*60)                                       // lKe -7.01396, lKa -3.51919, lCl -8.01020 (works)
```
R: Dose 0.402 gives `-2.9196142 0.5751612 -6.2184417`, Dose 402 gives `-2.9196142 0.5751612 0.6893136`, Time×60 gives
`-7.013959 -3.519183 -8.010201`.

### G3
```js
nls("rate ~ Vm * conc / (K + conc)", data, { start, weights: [NaN,1,1,1,1,1,1,1] })
// ERR weights must be finite and non-negative   (same with null, and with rate[0] = null as well)
```
R: `weights = c(NA, 1, ...)` gives `Vm 212.98268, K 0.06685264`, the fit without row 1 (rStats.js gives
212.98275 / 0.066853 when the row is dropped). tobit, rlm and betareg drop a row whose weight is NaN.

### G4
```js
const f = multinom("y ~ factor(g)", { y: yy, g: [1,2,3,1,2,3,1,2,3,1,2,3] });
multinomPredict(f, { newdata: { g: [1, 2] }, type: "probs" })
// ERR object 'factor(g)' not found        (same with g as strings)
```
R: `predict(m, newdata = data.frame(g = c(1, 2)), type = "probs")` gives `0.2517081 0.9998666`.
(betaregPredict and rqPredict with `factor(g)` work.)

### G5
```js
multinom("y ~ x", { y: ["d","b","c","a",...], x }, { weights: [0,1,1,2,1,...] })
// converged true, iter 22, warnings []
// coefficients d: [-22.8059, 0.0895]; fitted P(d) row 1 = 5.8e-11
// multinomSummary: se d = [91971.8, 12848.7], p = [0.9998, 0.99999]
```
R (nnet): it also keeps level d with no warning and stops at `d -5.242, -1.828` (convergence 0). The other two
levels' coefficients are those of the fit without d (rStats.js -0.27769 / 0.09307, R -0.27742 / 0.09303).

### G6
```js
nlsPredict(fit, { newdata: { x: [0.1, 0.5] } })    // fit uses conc
// [null, null]   (NaN, no error)
```
R: `predict(fit, newdata = data.frame(x = c(.1, .5)))` returns the 8 fitted values of the fit, not an error. Neither is
useful. An error ("object 'conc' not found") would be the safe answer.

### G7
```js
nls("rate ~ Vm * conc / (K + conc)", data, { start, upper: 205 })
// ERR lower and upper bounds are supported only by algorithm 'port'
```
R: `Warning: upper and lower bounds ignored unless algorithm = "port"`, then `Vm 207.2809411, K 0.0567753`.

## Checked and consistent with R (no finding)
- tobit: response Inf (same error as R), -Inf, weight NaN (row dropped), weight 0 and negative (survreg's errors),
  weights of the wrong length, `left: -Infinity`, two limits, weight 2 = duplicated row, naAction "exclude".
- rlm: weight 0 against the row dropped, for wtMethod "inv" and "case" and MM (all agree with R to R's acc), weight
  NaN dropped, init "lts", Hampel, bisquare c = 3, Huber with c (ignored, as R, though R also warns "some of ... do not
  match"), scaleEst "Huber" = "proposal 2" (as MASS), k NaN, init of the wrong length.
- betareg: precision-formula variable NA (rows dropped in both parts), naAction exclude padding, weight NaN, weight 0
  (coefficients, n, nobs, logLik, residuals and summary quantiles equal R's), precision factor of strings in newdata,
  newdata NA rows (NaN at their positions), `factor(g)` in predict.
- rq: rqPredict and rqPredictInterval with null/NaN in newdata (NaN in place), several tau, duplicated tau, weight 0
  with naAction "exclude", weight NaN, method "fn" with weights.
- glmNb: naAction omit/exclude (same lengths and padding as glm), weight 0 against the row dropped (theta, dfResidual,
  twoLogLik equal).
- nls: rows of weight 0 against dropped (coefficients, plinear, nlsConfint), start with an extra or missing parameter
  (errors), a self-start with NA in x, Inf in newdata (NaN, as R).
- multinom: weight 0 against the row dropped (coefficients, deviance), naAction exclude padding of predictions.
- No input changed in place: data and options unchanged after two calls of rq, rlm, betareg, tobit, multinom, glmNb
  and nls. No call ran for long.

Confirmed findings: 7
