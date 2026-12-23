# Review: Cox-family files (second reading)

Paths are under stage1/lib/src/models/. Scripts t1-t8.mjs and lib.mjs (brute-force partial likelihood) are in this folder.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| C1 | clogit.ts:237-250 | exact clogit does not scale the columns: covariates in different units give a NaN ("aliased") coefficient and a wrong other one, no warning | confirmed | high |
| C2 | survfitCoxph.ts:283 | `init` is not rescaled with the columns in the internal refit: wrong curves | confirmed | high |
| C3 | concordance.ts:136 | a row with missing status (null/NaN) is counted as censored, not dropped | confirmed | high |
| C4 | frailty.ts:~290-440 | at theta = 0 the variance of the fixed coefficients still carries the frailty block (penalty Hessian set to 1): SE, coef df, logtest df/p wrong | confirmed | high |
| C5 | penalizedCox.ts:512, frailty.ts | collinear covariates with a frailty() term: coefficients 0, df -1.7e291, logtest 0, no warning | confirmed | high |
| C6 | coxph.ts:1260-1270 | tt() fit, default robust variance (non-integer weights): clusters are the split rows, not the subjects | confirmed | high |
| C7 | coxph.ts:1270 | tt() fit: rsq and maxrsq use the number of split rows while `n` is the original | confirmed | medium |
| C8 | coxph.ts:1435 | tt() fit with `robust: true` (no cluster) throws "one of cluster or id is needed" | confirmed | medium |
| C9 | coxph.ts:1091-1105 | frailty fit: confLevel not validated (95 gives NaN limits) | confirmed | medium |
| C10 | coxph.ts:1097 | frailty fit ignores `init`, `control` and a `cluster()` term silently | confirmed | medium |
| C11 | frailty.ts (fitFrailty) | frailty fit accepts start >= stop (and an event at Infinity), which plain coxph rejects | confirmed | medium |
| C12 | clogit.ts:216 | method "exact" does not validate confLevel (approximate does) | confirmed | medium |
| C13 | concordance.ts:131-136 | negative weights accepted | confirmed | medium |
| C14 | concordance.ts:120-140 | arrays form: no timefix (near-tied times differ from coxph); NaN stratum kept and counted in n; time censored at Infinity dropped | confirmed | low |
| S1 | coxphResidualsMore.ts:143 | deviance with weighted: true takes log(1 - w(1 - H)): NaN (11 of 40 rows, weights 1-3) | suspected | medium |
| S2 | concordance.ts (fit form) | a fit with `cluster` gives the same var as without: the clusters are not used | suspected | low |
| S3 | coxphResiduals.ts (collapse: true) | right-censored fit clustered by `id` (robust since 1.46.0): "no cluster or id". The doc says counting-process only, so perhaps meant | suspected | low |

## Confirmed findings

### C1
```js
// 25 sets, 5 rows, 2 cases; x2 = x with column 1 times 1e6
clogit(y, x, s).coefficients   // [0.4711712, 0.0102507]  (gradient of the brute-force likelihood is 0)
clogit(y, x2, s).coefficients  // [0.4712043/1e6, null], warnings []
```
A change of units must only rescale the coefficient. In t1.mjs, 1e7 turns (3.110, 1.214) into (2.705, null); method "breslow" is unaffected. Cause: the information is factored with a pivot tolerance of 2^-39 times the largest pivot on unscaled columns (coxph scales them first). A ratio of spreads near 1e6, such as yen income beside a 0/1 column, is enough.

### C2
```js
const o = {init: [0.5, 0.5], control: {iterMax: 0}, newdata: [[1, 1]]};
survfitCoxph(time, status, x, o).surv[0]     // 0.8569 0.7656 0.5027 (equals a hand Breslow/Efron baseline)
survfitCoxph(time, status, x100, {...o, init: [0.005, 0.5], newdata: [[100, 1]]}).surv[0]  // 0.9092 0.8492 0.6650
// column times 0.001 (init 500): 0 0 0 0
```
With `{init: [500, .5], control: {iterMax: 2}}` the curve starts [1, 1] instead of 0.945. A formula fit with init and iterMax 0 does the same. Cause: `coxph(time, status, scaledX, coxOptions)` passes `init` in the old units.

### C3
```js
concordance([1..8], [1,1,null,1,1,0,1,1], [8,6,7,5,3,4,2,1])  // 0.0952, n 8
// with row 3 removed: 0.0526, n 7
```
The code's comment says rows with a missing value are dropped, and coxph on the same data uses 7. `missing` does not look at the status; a NaN status fails `s[i] === 1` and acts as censored.

### C4
```js
coxph("Surv(time,status) ~ x", d).se                                            // [0.40273]
coxph("Surv(time,status) ~ x + frailty(g, theta=0)", d).se                      // [0.41954]
coxph("Surv(time,status) ~ x + frailty(g, distribution='gaussian')", d)         // theta 0, same inflated SE
```
theta = 0 is the model without the term (stated in frailty.ts), so the SEs must be equal; coefficients are, SEs are not (other data: 0.2615 vs 0.2685, coefDf 0.992). Cause: with theta = 0 b is held at 0 by zeroing its step, but its rows and columns stay in the penalized information with Hessian 1, so var(beta) is the Schur complement over them. The default REML lands at theta = 0 whenever there is no heterogeneity.

### C5
```js
coxph("Surv(time,status) ~ x + z + frailty(g, theta=0.5)", {...d, z: x.map(v => 2*v)})
// coefficients [0,0], se [null,null], frailty.df -1.68e291, logtest.statistic 0, warnings []
```
Without the frailty: [1.3058, NaN]. Cause: factorStructured replaces a non-positive pivot with Number.MIN_VALUE and nothing checks `singular`. With a lone constant column the coefficient is 0 (not NaN) with SE NaN; on other data the split between x and 2x was arbitrary with SE NaN.

### C6
```js
coxph("Surv(time,status) ~ x + tt(x)", d, {tt, weights: w}).robustSe                  // [0.59795, 0.28479]
coxph("Surv(time,status) ~ x + tt(x) + cluster(id)", d, {tt, weights: w}).robustSe    // [0.57580, 0.26785]  id = 1..n
```
The pieces of one subject are not independent; a unique id per subject must not change the default. Cause: without f.cluster, fitCoxph takes each split row as a cluster.

### C7
```js
const a = coxph("Surv(time,status) ~ x + tt(x)", d, {tt});
a.n            // 60
a.rsq.rsq      // 0.0328;  1 - exp(-2*(a.loglik[1]-a.loglik[0])/a.n) = 0.2169
```
The documented formula is 1 - exp(-logtest / n). Cause: `fit.n` is overwritten after rsq (and maxrsq) were computed.

### C8
`coxph("Surv(time,status) ~ x + tt(x)", d, {tt, robust: true})` throws "one of cluster or id is needed"; the same without tt() returns a robust SE. Cause: the split data have `start`, which triggers the counting-process rule.

### C9 - C11
- `coxph(frailty formula, d, {confLevel: 95}).lower` -> [NaN] (plain coxph: RangeError).
- `{control: {iterMax: 0}, init: [5]}` -> coefficient 0.6629, the converged value. `+ cluster(id)` -> usedRobust false, SE unchanged, no error or warning (`robust: true` is rejected).
- rows with start = time + 3 -> a fit (0.4597), where coxph without frailty throws "stop time must be > start time"; an event at time Infinity is also accepted.

### C12
`clogit(y, x, s, {confLevel: 95}).lower` -> [NaN, NaN]; with `method: "breslow"` -> RangeError.

### C13, C14
- `concordance(t, s, x, {weights: [-1,1,...]})` -> 0.1667, no error (coxph rejects such weights).
- `concordance([0.1+0.2, 0.3, 1, 2], [1,0,1,1], ...)` gives discordant 3; with `[0.3, 0.3, ...]` 4. coxph and concordance(fit) merge the two.
- `strata: [1,1,1,NaN,2,2,2,2]` -> n 8 (NaN !== NaN, the row pairs with nothing).
- `concordance([1,2,3,Infinity], [1,1,1,0], x).n` -> 3; the censored subject should be comparable with all earlier events.

## Checked and found right
Against a brute-force partial likelihood (Efron and Breslow, weights, strata, right-censored and counting process): coxph coefficients, loglik and variance; martingale and unweighted deviance residuals; score and Schoenfeld sums; scaledsch mean; coxZph per-column and global statistics (identity transform); survfitCoxph surv and stdErr (without init); concordance(fit) value. coxph exact = clogit exact; clogit exact gradient and variance; gaussian frailty gradient, loglik, and (sparse=FALSE) SE and df at fixed theta; weights = replication for frailty (Breslow) and tt.

## Coverage
Read completely: coxph.ts, coxZph.ts, coxphResiduals.ts, coxphResidualsMore.ts, penalizedCox.ts, frailty.ts, clogit.ts, survfitCoxph.ts, concordance.ts, tiedTimes.ts.
Run: coxph, coxZph, coxphResiduals, clogit, survfitCoxph, concordance; penalizedCox, frailty and tiedTimes through them.
Not covered: the lazy path of penalizedCox (more than 400 frailty levels); frailty "em"/"aic"/"df" optima against an independent criterion; coxZph "km"/"rank" values; tt coefficients against a hand-split fit; coxme.ts (not in this part).

Confirmed: high 6, medium 7, low 1.
