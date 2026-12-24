# Common distributions (dist-2)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| D2-1 | lib/src/distributions/summary.ts:325-332, 382, 393-400 | distSummary("kumar"), small a (0.001 <= a <= about 0.02) with b > 1: variance/sd Infinity or NaN, skewness/kurtosis NaN or Infinity | confirmed | medium |

## D2-1
Calls and output:
- distSummary("kumar", {a:0.01, b:100}) -> mean 1.1043803465997e-59, variance Infinity, sd Infinity, skewness NaN, kurtosis NaN
- distSummary("kumar", {a:0.001, b:10}).variance -> NaN
- distSummary("kumar", {a:0.01, b:10}).kurtosis -> Infinity
Expected: finite values, since X is in [0, 1] (all moments are <= 1). E X^r = b B(1 + r/a, b). For a=0.01, b=100 the variance is 2.404856966530e-82 (lbeta, and the product prod i/(i + 2/a) minus mean^2); for a=0.001, b=10 it is 3.4478e-27. a=0.001 with b = 1.5, 2: Infinity for 1.48e-5, 4.99e-7. a=0.005, b=10: Infinity for 3.02e-20.
Same pattern (skewness/kurtosis only) at a=0.02, b=100: kurtosis Infinity.
Cause: kumarSmallA (the lbeta form) is used only for a < 1e-3 (line 382). Above it, for b >= 1, t(s) = a expm1(q(s)/a) reaches about 1e280 in the upper part of the integration range, where the weight e^(s - e^s) is still not 0, so (t - m)**r * ws overflows in centralMoments. D0149 (direct integration) and D0425 (Infinity = infinite moment) do not cover this.
Fix direction: use the lbeta form over a wider range of small a (it does not cancel there).
Not affected in my checks: b = 1 (beta forms), b < 1 (t is bounded), a >= 0.05.

## Other patterns (one line each)
- Unknown option strings: none seen (psmirnov/qsmirnov alternative, distSummary name and keys are checked).
- Different lengths: d/p/q recycle vector parameters by design; psmirnov checks length of z.
- null read as 0: not seen; null positional parameters give NaN, null options throw.

## Minor, not counted
- rsmirnov(2.5, [3,3]) returns 2 values without an error (suspected only; not compared with any definition).
- distSummary("hyper", {m:1e200,n:1e200,k:1e200}).median is NaN because med() swallows qhyper's RangeError (very unusual input).

## Coverage
Run: gen.mjs (every d/p/q family except psmirnov: inverses, p vs sum/derivative of d, both tails, lowerTail/logP, ends, extreme parameters), par.mjs (parameters 0, -1, Inf, NaN, 2.5), st.mjs (30000 random parameter draws for beta, gamma, chisq, f, t, weibull, kumar, with beta/F/t identities: no fault), ds.mjs/ds2.mjs/ku*.mjs (distSummary against quadrature of the quantile function and direct sums: agrees apart from D2-1), s.mjs (psmirnov against full enumeration, 438 cases with ties and all alternatives: agrees; wilcox/signrank cache independent of call order), ex.mjs (dwilcox/pwilcox, dsignrank/psignrank logs against exact BigInt counts: agree to 1e-12).
Read (doc comments stripped): all 27 assigned files; in wilcox.ts lines starting with const were filtered out, in pareto.ts and uniform.ts the wrapper tails were only partly shown. Helpers read: internal/discrete.ts, recycle.ts, dpq.ts, vectorize, naNumber/naOptions.
Not covered: the special functions behind them (incbet, gamma inc, loader, quadpack), ncp branches (other reviewer), r* generators, psmirnov simulate/exact=false beyond a smoke call. No mpmath here, so no independent high-precision check of the deep tails.

No other fault found in the other files.

Confirmed findings: high 0, medium 1, low 0.
