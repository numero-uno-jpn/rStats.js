# Review: nt, tukey, nbeta, mvt, nchisq, bvnorm, birthday, multinomial

(file:line relative to lib/src/distributions/)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | birthday.ts:91 | pbirthday (coincident 2, n > 100001, huge classes) returns negative values, -Infinity or values 1000x wrong; qbirthday wrong by up to 40x+ | confirmed | high |
| F2 | mvt.ts:801 | equicorrelated (Dunnett) double integral fails for large finite df: emmeans dunnettx p values and critical values wrong for n above about 1e5 | confirmed | high |
| F3 | mvt.ts:148,172 | pmvnorm/pmvt/qmvnorm accept a matrix that is not positive semidefinite (even rho = 2) and return a number | confirmed | medium |
| F4 | mvt.ts:400 | bivariate pmvt with df < 1 and an infinite limit returns NaN | confirmed | medium |
| F5 | mvt.ts:398-403 | bivariate pmvt with small df (<= 0.05) returns 0 with error 0 | confirmed | medium |
| F6 | nbeta.ts:528-539 | pbeta/pf (ncp > 0) with a huge shape (df2 about 2e15..1e16) are flat near the mean: wrong by up to 5% | confirmed | medium |
| F7 | mvt.ts:789 | equicorrelated exceedance truncates X at +-12: tiny Dunnett p values (|t| >= 13) wrong, up to 100% | confirmed | low |
| F8 | birthday.ts:76 | pbirthday(exact: true) small probabilities are 1 - result: rounding noise | confirmed | low |
| F9 | mvt.ts:400 | bivariate pmvt: relative accuracy far below the documented "about 1e-13" for small rectangles | confirmed | low |
| F10 | tukey.ts:515 | ptukey upper logP wrong when log P is beyond about -1e7 | confirmed | low |
| F11 | tukey.ts:555,677 | range CDF taken as 1 from w >= 20: wrong for absurd nranges / nmeans; NaN at nmeans 1e30; nmeans >= 1e8 takes tens of seconds | confirmed | low |
| S1 | mvt.ts:115 | a `corr` with diagonal != 1 is silently standardised as a covariance (pmvnorm(-1,1, corr=diag(4)) = 0.1466) | suspected | low |

## Confirmed

F1. `pbirthday(100002, {classes:1e15})` -> -44.68 (expected 5.00014e-6, = -expm1(sum log1p(-i/c))).
`pbirthday(1e6,{classes:1e18})` -> -Infinity (4.999994e-7). `pbirthday(1e6,{classes:1e15})` -> 0.8437 (0.00049987).
`pbirthday(100002,{classes:1e12})` -> 0.008205 (0.004988). `qbirthday(0.5,{classes:1e18})` -> 46346334145
(about sqrt(2c ln 2) = 1.1774e9); `qbirthday(0.01,{classes:2**64})` -> 4.47e11 (6.09e8).
Cause: for top > 1e5, `lgamma(c) - lgamma(c-top) - top*log(c)` subtracts terms of size c log c; all digits of the small result are lost. Needs e.g. a series in top/c or a log-gamma difference.

F2. `lm("z ~ A")`, 3 groups, n = 1e6, `emmSummary(contrast(emmeans(fit,"A"),"trt.vs.ctrl"),{infer:[true,true]})`:
p = 0.2681, 0.00959; half-width/SE 2.278. `adjust:'mvt'` gives 0.2541, 0.00750 and df=Inf critical value is 2.212 (n=3000 both methods agree to 1e-9).
`equicorrelatedExceedance(1,df,2)` against 2 pt(-2,df): relative error 6e-8 at df 5e4, 1.5e-4 at 1e5, -2e-2 at 3e5, 18% at 1e6, about -100% at 1e8; `equicorrelatedQuantile(1,1e8,.05)` = 4.0 (1.96).
Cause: the outer range is v = log s up to `hi = 12*sd + 1` (sd = 1/sqrt(2 df)) with 32 panels of width about 0.031, while the density has width sd (7e-4 at df 1e6). hi should be about log1p(12 sd) or 12 sd.
The existing test compares with a finer grid only for df <= 90 and Inf.

F3. `pmvnorm([-1,-1],[1,1],{corr:[[1,2],[2,1]]})` -> {value 0.3829, error 6e-17}; `corr:[[1,.9,.9],[.9,1,-.9],[.9,-.9,1]]` (indefinite) -> 0.1337; `qmvnorm(0.95,{corr:[[1,1.5],[1.5,1]]})` -> 2.94.
Expected an error: these are no correlation matrices. Cause: a negative pivot (`v <= eps`) is treated as a zero pivot (singular), never as indefinite; |corr| <= 1 is not checked (the 2-D t falls to the same path).

F4. `pmvt([-Infinity,-Infinity],[0,0],0.5,{corr:[[1,.5],[.5,1]]})` -> NaN (expected 1/3, the orthant probability, independent of df); `pmvt([1,1],[Inf,Inf],0.9,...)` -> NaN. df >= 1 works.
Cause: the t = log S range reaches below -745, so s = exp(t) = 0 and `a[0]*s` = -Infinity*0 = NaN.

F5. `pmvt([-1,-1],[1,1],0.05,{corr:I})` -> {value 0, error 0}; expected 0.07816 (own integral of E[(2 Phi(S)-1)^2]); df 0.01: 0 for 0.02388; df 0.001: 0 for 0.003558. df >= 0.1 agrees to 1e-14. df = 0.05 3-D (lattice) works.
Cause: the range of t is about -745/df wide and the adaptive rule never sees the narrow region where rect(e^t) > 0.

F6. `pf(2,10,2.002e15,{ncp:10})` -> 0.518704; expected `pchisq(20,10,{ncp:10})` = 0.546071 (df2 -> Inf limit; also what df2 = 1e17 gives). pf(1.99..2.001, ...) all return the same 0.5187044013820994.
`pf(26,40,3e16,{ncp:1000})` -> 0.51209 (0.50621); `pf(1.25,2,2.002e15,{ncp:.5})` -> 0.63618 (0.62814). pbeta the same for b > 1e15.
Cause: method "integral" (shape > 1e15, small ncp): the integrand has a step of relative width 1/sqrt(b); the first interval width from the two-sided curvature probe (h0, fall) is far wider than the step and the Kronrod rule misses it.

F7. `equicorrelatedExceedance(1,Inf,q)/(2 pnorm(-q)) - 1`: q=13: -5e-5; 15: -3%; 17: -53%; 20: -99.9%. Same for finite df (df 1000, q 20: -49%). Cause: `integrate(..., -12, 12)` in inner(); the mass is near x = q/sqrt(2).

F8. `pbirthday(5,{classes:1e20,coincident:5,exact:true})` -> 3.33e-16 (expected 1e-80 = c^-4); `pbirthday(3,{classes:1e6,coincident:3,exact:true})` -> 1.0000889e-12 (1e-12). Cause: `return 1 - result[n]`.

F9. `pmvt([3,3],[3.000001,3.000001],5,{corr rho .5})` -> 2.53557e-15, error 8e-20; density x area = 2.53630e-15 (relative error 3e-4). `pmvt([-8,6],[-7,7],1e6,{rho .9})` -> 3.6e-29 (error 2e-30), where pmvnorm in 3-D with an independent third variable gives 2.45e-188 for the normal. Cause: the integrand pbvnorm is accurate only to 1e-15 absolute (alternating sum of orthants).

F10. `ptukey(1e200,2,1e5,{lowerTail:false,logP:true})` -> -45441405.97; exact log 2 + pt(q/sqrt2) = -45441404.21 (checked with the leading tail term). q=1e50: off 0.11; df 1e6, q 1e20: off 0.13; df 1000, q 1e200: off 0.0025. Exact to 1e-9 for |log P| up to about 6e6. Cause not isolated (logIntegrate).

F11. `ptukey(19.999,3,Inf,{nranges:1e50})` = 1 but `ptukey(21,3,Inf,{nranges:1e50})` = 6.8e-10 (CDF decreasing); `nranges:1e18, q 12` -> 1 (about 9e-29; W**r on a rounded W also costs eps*nranges in general); `ptukey(19.999,1e30,Inf)` = NaN; `qtukey(.5,1e16,30)` and ptukey at nmeans 1e8 took 17 to 46 s per group of calls.

## Three swept patterns
Not specifically probed in these files; pbvnorm/pmvt/pmvnorm check lengths, dmultinom checks lengths; null handling goes through naNumber(s) in ptukey, qtukey, pbvnorm, pmvt, pbirthday, dmultinom (converted, not read as 0).

## Coverage
Read completely: nt.ts, tukey.ts, nbeta.ts, mvt.ts, nchisq.ts, bvnorm.ts; birthday.ts and multinomial.ts with comment lines stripped. Helpers (poissonMixture, noncentral, invert, quadpack, igam) were not read.
Run: pt/dt/qt (ncp): 330 reference values and 1120 round trips, no fault (nt.ts: no finding). pchisq/dchisq/qchisq (ncp): 360 reference values against own Poisson mixture, continuity across the Bessel switches, k=1 closed form, 480 quantiles, no fault (nchisq.ts: no finding). pbeta/dbeta/pf/df (ncp): 720 reference values, switches, 280 quantiles (only F6). ptukey/qtukey: reference values, k=2 identity against pt, 120 round trips. pmvnorm/pmvt/qmvnorm, singular 4-D cases (30 random, correct), equicorrelated functions and emmeans dunnettx. pbirthday/qbirthday. dmultinom: a few checks, no fault (multinomial.ts: no finding). bvnorm.ts: no finding beyond its documented absolute accuracy.
Not covered: qmvt accuracy in 3+ dimensions against an independent value; pbvnorm near |rho| = 1; dnt/dnbeta at parameters beyond 1e20.

Confirmed: high 2, medium 4, low 5.
