# dist-1: src/distributions nt, tukey, nbeta, mvt, nchisq, bvnorm, birthday, multinomial

All findings were run against stage1/lib/rstats.mjs. I=Infinity, C=[[1,.5],[.5,1]].

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| 1 | mvt.ts:611,640 (592) | qmvnorm/qmvt with sigma of small variance: absolute root tolerance, wrong or negative quantile | confirmed | high |
| 2 | mvt.ts:400 | pmvt, 2 dims, df<1: NaN with an infinite limit; 0 with finite limits at df <= 0.05 | confirmed | high |
| 3 | birthday.ts:91 | pbirthday/qbirthday(k=2) with many classes: lgamma difference cancels (negative probability, 0.52 for 2e-5) | confirmed | high |
| 4 | mvt.ts:172 (148) | a matrix that is not positive semidefinite gives a number, no error | confirmed | medium |
| 5 | mvt.ts:578 | qmvt at small df: quantile beyond 2^60 is returned as 7.25e21 | confirmed | medium |
| 6 | mvt.ts:265 | pmvt, lattice (3+ dims), small df: chi factor underflows to 0, -Inf*0 = NaN drops points | confirmed | medium |
| 7 | mvt.ts:341-351 | pmvt, 3+ dims, very large finite df (>= 1e16): wrong | confirmed | medium |
| 8 | mvt.ts:110 | symmetry test is relative per element: rounding noise beside a 0 entry is "not symmetric" | confirmed | low |

## 1. Quantile with small variances
    qmvnorm(0.95,{sigma:[[1e-24]]})                      -> -5.708e-12   expected 1.960e-12
    qmvnorm(0.95,{sigma:[[1e-18]]})/1e-9                 -> 1.960047     expected 1.959964 (2 dims: 2.23775 vs 2.23648)
    qmvt(.975,10,{sigma:[[1e-24]],tail:'lower.tail'})    -> 1.71e-11     expected qt(.975,10)*1e-12 = 2.23e-12
Why: the quantile scales with the standard deviation (sd 1e-6..1e20 do give 1.959964*sd). Cause: mvtQuantile solves on the original
scale with tolerances 1e-3*max(1,|hi|) and 1e-10*max(1,|hi|) and a first bracket width 3e-3, all absolute for |c| < 1.
Solving for c/max(sd) would remove it.

## 2. Bivariate t, df < 1
    pmvt([-I,-I],[0,0],0.5,{corr:C})   -> NaN      expected 1/4+asin(.5)/(2 pi) = 1/3 at every df
    pmvt([-I,-I],[1,1],0.9,{corr:C})   -> NaN      expected about 0.62 ([-50,-50] gives 0.617421); NaN also at df 0.6, 0.99
    pmvt([-1,-1],[1,1],0.05,{corr:C})  -> {value:0,error:0}; also df 0.01, 0.04
      expected about 0.08: pmvt([-1,-1,-I],[1,1,I],.05,3x3 with .5) gives 0.0801, marginal pt(1,.05)-pt(-1,.05)=0.103
Cause: bivariateT integrates over t=log S down to about -745/df. exp(t) underflows to 0, so rect has Infinity*0 = NaN
limits; with finite limits the adaptive rule over a range of width about 745/df misses the part where rect is not 0.

## 3. Birthday problem, many classes
    pbirthday(2e5,{classes:1e13})   -> -0.00433   expected 0.0019980  (1-exp(-n(n-1)/2c - n^3/6c^2))
    pbirthday(2e5,{classes:1e15})   -> 0.52298    expected 2.0000e-5
    qbirthday(0.5,{classes:2**64})  -> 447216755377   expected about 5.06e9 (sqrt(2 c ln 2))
    qbirthday(0.5,{classes:2**53})  -> 637699105      expected about 1.117e8
    qbirthday(0.5,{classes:1e12})   -> 1177253        expected 1177411
Cause: for more than 1e5 terms, s = lgamma(c) - lgamma(c-top) - top*log(c): terms of size c log c, answer of size n^2/2c.
(1e5 or fewer terms, by the log1p sum, are right.)

## 4. Indefinite matrix
    pmvnorm([-1,-1],[1,1],{corr:[[1,2],[2,1]]})                    -> {value:0.38292, error:6e-17}
    pmvnorm([-1,-1,-1],[1,1,1],{corr:[[1,.9,-.9],[.9,1,.9],[-.9,.9,1]]}) -> {value:0.13372, error:4e-7}
    qmvnorm(0.95,{corr:[[1,3],[3,1]]})                             -> 5.88
Expected an error: no random vector has such a correlation (eigenvalues -1; -0.8). Cause: orderedCholesky treats any pivot
v <= 1e-10, negative ones included, as a zero pivot of a singular matrix. differences-from-r.md has no entry for this.

## 5. Large quantile
    qmvt(0.999,0.1) -> 7.2512e21    expected qt(0.9995,0.1) = 1.6429e29 (one dimension: the same quantity); df 0.05 gives the
    same 7.2512e21 (expected 1.14e59). Cause: the upward bracket search stops after 60 doublings (and continues with g(hi)<0).

## 6. Lattice t at small df
    pmvt([-I,-I,-I],[0,0,0],0.01,{corr: all .5}) -> 0.2440 (error 5e-6)   expected 0.25 (orthant, independent of df)
    df 0.001 -> 0.078; df 1e-4 -> 0.0092
Cause: chi factor s = sqrt(qgamma/df) underflows to 0; intervalOf forms -Infinity*0 = NaN and the point counts as empty.

## 7. Very large df
    pmvt([-1,-I,-I],[1,I,I],df) -> .682689306 (1e16), .68212 (1e17), .60393 (1e18), .000333 (1e100)
    expected pt(1,df)-pt(-1,df) = .682689492. 3-dim orthant with rho .5: .196 (1e18), .00012 (1e100), expected .25.
Cause: in chiFactor logC = (df/2)log(df/2) - lgamma(df/2) and the df-sized terms of logf cancel, so the Hermite slopes are
garbage (two dims is unaffected).

## 8. Symmetry
    pmvnorm([-1,-1],[1,1],{corr:[[1,0],[1e-18,1]]}) -> throws "the matrix must be symmetric"
Expected the value for rho 0: the difference is far below rounding of a computed correlation matrix.
Cause: tolerance 1e-10*max(|v|,1e-300) is 0 in effect when one entry is exactly 0.

## Swept pattern (one line)
qmvnorm(0.95,{corr:I2,tail:'lower'}): unknown tail string is not rejected (mode becomes "probability 1").

## Coverage
Read completely: nt.ts, mvt.ts, nchisq.ts, bvnorm.ts, birthday.ts, multinomial.ts. nbeta.ts and tukey.ts: read with
comment lines removed, and not all of it was displayed (nbeta's head of gammaExpansion, tukey's tail of brent and the exports).
Run against independent calculations: pchisq/dchisq/qchisq(ncp) and pbeta/dbeta/qbeta/pf/df/qf(ncp) against the Poisson
mixture (400 and 300 random cases, agree to 1e-14); extreme-parameter paths by p+q and d against differences; pt/dt/qt(ncp)
by difference and round trip only (3 cases); ptukey/qtukey against own quadrature and the k=2 identity; pbvnorm against
quadrature (600 cases, 7e-15); pmvnorm singular, permuted, mirrored, sigma form; pmvt over df; qmvnorm/qmvt; dmultinom;
pbirthday/qbirthday. No fault found in nt, nchisq, nbeta, tukey, bvnorm, multinomial (nt checked least).
Not covered: exact:true birthday against an independent count; emmeans' use of equicorrelatedExceedance/Quantile.

Confirmed: high 3, medium 4, low 1.
