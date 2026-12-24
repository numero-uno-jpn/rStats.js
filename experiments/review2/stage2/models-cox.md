# Cox models review (lib/src/models)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| C1 | concordance.ts:126,136 | a missing status (NaN/null) is counted as a censoring, the row is not dropped | confirmed | high |
| C2 | concordance.ts:136 | a time censored at Infinity is silently dropped (also for a coxph fit, which uses it) | confirmed | medium |
| C3 | frailty.ts:304,442-447 (coxph.ts:1091) | frailty fit with a constant or aliased covariate: coefficient 0 (or split), se Infinity, df and p NaN | confirmed | medium |
| C4 | clogit.ts:193,216 | confLevel outside (0,1) accepted: NaN limits without error | confirmed | medium |
| C5 | concordance.ts:131 | negative case weights accepted, a number is returned | confirmed | medium |
| C6 | coxph.ts:1097 | frailty formula fit silently ignores `init` and `control` | confirmed | low |
| C7 | survfitCoxph.ts:381,392 | newdata far out in the risk direction: surv NaN before the first event (Inf*0) | confirmed | low |
| C8 | coxphResiduals.ts:79,93 | on a tt() fit, martingale/deviance/schoenfeld/partial return one row per split row, documented as unsupported | confirmed | low |
| C9 | concordance.ts:136 | a NaN stratum is not dropped: counted in `n`, in no pair | confirmed | low |
| S1 | concordance.ts:124-128 | array form does not merge times equal up to rounding (coxph, survfit and concordance(fit) do) | suspected | low |
| S2 | coxZph.ts:181 | runs on a tt() fit (on the split data) although score residuals are refused there | suspected | low |

## Confirmed

**C1** `t=[1,2,2,3,3,4,5,6]; x=[5,3,3,4,6,2,2,1]; concordance(t,[NaN,1,0,1,1,0,1,1],x)` (same with null)
Output: concordance 0.1923, n 8, concordant 2, discordant 10. Expected: n 7, row dropped (`concordance(t.slice(1),...)` gives the same counts with n 7). The code's comment says "rows with a missing value are dropped (R's na.omit)".
Cause: the `missing` test looks at t, score, w, g, not s; a NaN status fails `s === 1` and passes `s[j] !== 1`.

**C2** `concordance([...t,Infinity],[...s,0],[...x,9])` with s=[1,1,0,1,1,0,1,1]
Output: 0.175, n 8. With 1e9 for Infinity: 0.3654, n 9. Expected: the same as 1e9 (a censoring after every event is comparable with all events). coxph documents a censoring at Inf as at risk throughout; a fit with n = 9 gives concordance(fit).n = 8.
Cause: `!Number.isFinite(t[i])` treats Infinity as missing.

**C3** `d={t:[5,3,8,1,9,4,7,2,6,10,11,12], s:[1,1,0,1,0,1,1,0,1,1,1,1], x:[1.2,.3,-.5,2,.7,.1,-1,.4,.9,-.2,.5,.6], g:[1,1,1,1,2,2,2,2,3,3,3,3], c: all 2}`
`coxph("Surv(t,s) ~ x + c + frailty(g, theta=1)", d)`
Output: coefficients [0.626, 0], se [0.588, Infinity], logtest {3.88, df NaN, p NaN}, warnings [].
With c = 2*x and the default theta: [0.584, 0.00699], se [Inf, Inf], and a "coefficient may be infinite" warning.
Expected: as coxph without frailty (`~ x + c` gives [0.598, NaN], df 1): NaN for the aliased column, finite df and p.
Cause: the dropped pivot is not detected (factorStructured puts Number.MIN_VALUE there); coefDf is Infinity/Infinity.

**C4** `clogit([1,0,1,0,1,0,1,0], [[1],[0],[2],[1],[3],[0],[1],[0]], [1,1,2,2,3,3,4,4], {confLevel:95})`
Output: lower [NaN], upper [NaN] (also with 1.5). Expected: an error, as coxph ("'confLevel' must be between 0 and 1").
Cause: no range check before qnorm((1+confLevel)/2).

**C5** `concordance(t,s,x,{weights:[-1,1,1,1,1,1,1,1]})`
Output: concordance 0.25, concordant 1, discordant 4. Expected: an error (coxph: "Invalid weights, must be >0"); the pair weights of row 1 are negative counts.

**C6** `coxph("Surv(t,s) ~ x + frailty(g)", d, {init:[3]})` and `{control:{iterMax:0}}`
Output: both identical to the fit without options (coef 0.5978). Expected: the options honoured, or an error as for `robust` and `ties:"exact"`.
Cause: frailtyFormulaFit passes only start, strata, weights, ties to fitFrailty.

**C7** `t=[1,5,3,8,9,4,7,2]; s=[0,1,0,1,0,1,1,1]; x=[[.3],[1.2],[-.5],[2],[.7],[.1],[-1],[.4]]; survfitCoxph(t,s,x,{newdata:[[-1e4]]})`  (beta = -0.187)
Output: surv [NaN,0,0,0,0,0,0,0]. Expected surv[0] = 1: no event yet, the cumulative hazard is 0.
Cause: rz = exp(1870) = Infinity, times H = 0.

**C8** `f=coxph("Surv(t,s) ~ x + tt(x)", {t:[5,3,8,1,9,4,7,2,6,10], s:[1,1,0,1,0,1,1,0,1,1], x:[1.2,.3,-.5,2,.7,.1,-1,.4,.9,-.2]}, {tt:(v,u)=>v.map((a,i)=>a*Math.log(u[i]))})`
`coxphResiduals(f,{type:"martingale"}).length` is 41 with f.n = 10; "score" throws "not supported".
The doc says the fit must not have a tt() term. Perhaps the split-row values are intended (as linearPredictors); then the documentation is what is wrong.
Cause: the martingale family reads fit.coxZphData (split data) and never checks for tt.

**C9** `concordance(t,s,x,{strata:[NaN,1,1,1,1,1,1,1]})` gives n 8; null would be dropped (n 7). The counts are right.

## Suspicions
S1: `concordance([0.3,0.1+0.2,1,2],[1,1,1,1],[1,2,3,4])` gives 6 concordant pairs; with [0.3,0.3,...] 5 and a tiedY.
S2: whether cox.zph should run on a tt() fit I could not decide without R.

## Swept patterns (one line each)
- concordance: `reverse:"no"` is taken as true (no boolean check).

## Checked and found right
- coxph: loglik and zero score against a brute-force partial likelihood (Breslow, Efron, exact; strata, weights, delayed entry); offset expression in linear predictors; tt() with strata and weights against brute force; aliased column in plain coxph.
- coxphResiduals: score, Schoenfeld and martingale sums 0; dfbeta cross-product equals robust var; collapse with cluster/id (formula and arrays).
- coxZph: identity transform equals the score test of the tt() model (strata, weights, Efron and Breslow).
- survfitCoxph: surv and stdErr against a brute-force computation (strata, start, weights, both ties); strata order of the formula form.
- penalizedCox + frailty (gamma, gaussian; sparse and not; Efron/Breslow; start): gradient of the penalised likelihood 0 at the solution; em theta is a local maximum of the I-likelihood.
- clogit exact against enumeration; concordance counts and IJ variance (numeric derivative) with weights and strata.
- tiedTimes.ts: no fault found.

## Coverage
Read completely: coxph.ts, coxphResiduals.ts, coxphResidualsMore.ts, coxZph.ts, survfitCoxph.ts (the header and option types partly from preview), concordance.ts, clogit.ts, frailty.ts, penalizedCox.ts, tiedTimes.ts.
Ran: coxph, coxphResiduals, coxZph, survfitCoxph, concordance, clogit.
Not covered: frailty's aic, df and reml choice of theta against an independent computation; coxZph with time transforms other than identity and with `terms`; scaledsch and partial values independently; extreme scales (1e200/1e-200); timing; emmeans on Cox fits; coxme.

Confirmed: high 1, medium 4, low 4.
