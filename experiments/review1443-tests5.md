# Review 1.44.3: hypothesis tests, fifth part (sample size and power: power.ts, pwr.ts, sampleSize.ts, sampleSizeExtra.ts, trialSize.ts, gsdesign.ts, webPower.ts, selectionDesign.ts)

Base 8aafaf92 (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-tests5/ (p1-p12.mjs, r1-r6.R).
R: rstats-oracle-amd64:4.6.2 (pwr, epiR, clinfun, powerSurvEpi, TrialSize, WebPower); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| X1 | src/htest/pwr.ts:959-960, 1048-1049 | `pwrAnovaTest` (solve n or k) and `pwrF2Test` (solve v or u) with an effect of 0 (`f: 0`, `f2: 0`) and `power` equal to `sigLevel` return an end of the search interval (n = 1e9, k = 93.43, v = 1, u = 1) with no error. The power does not depend on the quantity there. pwr stops with "f() values at end points not of opposite sign" (u: 1.438). The other pwr functions route this case through `solveSize` and throw; these four solves do not | confirmed | high |
| X2 | src/htest/webPower.ts:176-182 (wpRmanova, solve n) | A target power at or below `alpha` (0.04, 0.05) returns n = 2.00837, where the power is 0.050037, not the target. Just above `ng`, qf(alpha, df1, df2 → 0) overflows to Inf and the power drops to 0 (as in R). The bracket then sees a sign change at that jump, and `rootIn` returns the jump as the root. WebPower stops with "f() values at end points not of opposite sign" | confirmed | high |
| X3 | src/htest/sampleSize.ts:142 (epi, noninferiority) | `epiSsninfb`/`epiSsninfc` with `n` given (power solved) and the true difference on the null side (treat − control + delta ≤ 0) throw "Target power is not reachable". The throw is meant for the n-solve. epiR returns the power (0.000906 for ninfb(0.3, 0.5, 0.1, n = 200); 1.70e-5 for ninfc(3, 5, 2, 1, n = 100)) | confirmed | medium |
| X4 | src/htest/power.ts:184 (powerTTest, solve sigLevel) | The `extendInt: "yes"` search returns a significance level above 1 with no warning (power 0.99999, n 20, delta 1: sigLevel 1.7409678). R returns the same value, with "NaNs produced" warnings. `powerPropTest` warns in the same case ("No significance level [0, 1] ...") | confirmed | medium |
| X5 | power.ts:152-153, 281-282; sampleSize.ts:110-114 (epi: r, alpha, nfractional, sidedTest), 408-412 (powerPaired2x2: sigLevel, strict, nullOddsRatio, errbound), 693, 749, 903, 953, 1002 (powerCT, ssizeCT, powerEpi, ssizeEpi, numDEpi: alpha), 1110 (ph2simon nmax), 1249-1250 (ph2single nsoln, nmax); sampleSizeExtra.ts:39 (alphaOf: powerEpiInt, ssizeEpiInt, powerStratify, ssizeStratify); gsdesign.ts:241-244, 349, 399 (r, sigLevel, power, deltaEb, sd, CPS); selectionDesign.ts:162 (probability) | Options that are never the solved quantity become the default when given as `null`, through `??` (the V6/W5 pattern). Examples: `powerTTest({strict: null})` and `{tol: null}`; `epiSssupb(..., {alpha: null, r: null, sidedTest: null})` → 254 as with the defaults; `powerPaired2x2(.., {sigLevel: null, nullOddsRatio: null, errbound: null})`; `ssizeCT(.., {alpha: null})`; `ssizeStratify(.., {alpha: null})` → 89 (NaN is an error); `gsdesignNormal(.., {sigLevel: null})`, `{power: null}`, `{deltaEb: null}`, `{sd: null}` → the defaults (clinfun cannot solve for them); `gsdesignBinomial({CPS: null})` → corrected; `ph2single({nmax: null})`; `selectionDesign({probability: null})` → 0.9. (`power`/`n`/`sigLevel`/effect-size `null` in the power.*/pwr functions, documented as R's NULL, are not in this list) | confirmed | medium |
| X6 | src/htest/webPower.ts:156, 164 | `wpRmanova({alpha: null})` returns `power: NaN` (and `alpha: null`) with no error. `checkOpenProbability` skips null as "unknown", but alpha is never solved in wpRmanova. alpha NaN is an error. With n solved, the error is the misleading "no sample size above ng gives the power 0.8" | confirmed | medium |
| X7 | src/htest/gsdesign.ts:243, 280 | A `power` below the one-sided level of the boundary (two-sided 0.01, 0.025; one-sided 0.02) gives a negative or zero drift and a tiny sample size with no error: 0.548 (drift −0.370) for power 0.01, and 4.9e-31 (drift −3.5e-16) for 0.025. clinfun returns 0.548 too at 0.01 and stops at 0.025 ("'upper' not specified or contains NA"). The power is not reachable for an effect in the stated direction | confirmed | low |
| X8 | src/htest/sampleSize.ts:63 | The TSDoc of `EpiOptions.nfractional` reads "Round each group size up separately. Default false.". That describes `false`: `true` returns the unrounded (fractional) sizes. Also, `sidedTest` takes any value (7) silently for the equivalence and noninferiority functions, where it is ignored | confirmed | low |

## Confirmed findings

### X1
```js
T.pwrAnovaTest({ k: 3, f: 0, power: 0.05 }).n   // 1000000000
T.pwrAnovaTest({ n: 10, f: 0, power: 0.05 }).k  // 93.427296
T.pwrF2Test({ u: 3, f2: 0, power: 0.05 }).v     // 1
T.pwrF2Test({ v: 50, f2: 0, power: 0.05 }).u    // 1
```
R (pwr): `pwr.anova.test(k=3, f=0, power=0.05)`, `pwr.anova.test(n=10, f=0, power=0.05)` and `pwr.f2.test(u=3, f2=0, power=0.05)` give
`Error: f() values at end points not of opposite sign`; `pwr.f2.test(v=50, f2=0, power=0.05)` gives u 1.4379994.
Fix: route them through `solveSize` (es 0 → the "does not depend on it" error), as pwrTTest and pwr2pTest do (D0403 lists this error for powerAnovaTest's betweenVar = 0).

### X2
```js
for (const power of [0.04, 0.05, 0.0501]) { const n = T.wpRmanova({ ng: 2, nm: 3, f: 0.3, power }).n;
  console.log(power, n, T.wpRmanova({ n, ng: 2, nm: 3, f: 0.3 }).power); }
// 0.04   2.008368605008901  0.05003670859363102   (not 0.04)
// 0.05   2.0083686050089016 0.050036708593631     (not 0.05)
// 0.0501 2.0226364535505006 0.0501
T.wpRmanova({ n: 2.0001, ng: 2, nm: 3, f: 0.3 }).power  // 0 (qf overflows to Inf, as R)
// type 1, ng 3, f 0.2, power 0.04: n 3.00419, power there 0.0500124
```
R (WebPower): `wp.rmanova(ng=2, nm=3, f=0.3, power=0.04)` gives `Error: f() values at end points not of opposite sign`; `wp.rmanova(n=2.0083686, ...)` gives power 0; `qf(0.05, 1, 0.0083686, lower.tail=FALSE)` is Inf.
Fix: require `target > alpha` before the n search, as the f search already does (line 186), or check that the power at the root equals the target.

### X3
```js
T.epiSsninfb(0.3, 0.5, 0.1, { n: 200, power: null })     // RangeError: Target power is not reachable under the specified hypotheses
T.epiSsninfc(3, 5, 2, 1, { n: 100, power: null })        // same
```
R (epiR): `epi.ssninfb(treat=0.3, control=0.5, delta=0.1, n=200, r=1, power=NA, nfractional=FALSE, alpha=0.05)` gives power 0.00090648891 (n.total 200).
`epi.ssninfc(3, 5, sigma=2, delta=1, n=100, ...)` gives power 1.7001542e-05. With n = NA, epiR also stops ("Target power is not reachable. Check the exact specification of the hypotheses.").
Fix: throw only when solving for n.

### X4
```js
T.powerTTest({ n: 20, delta: 1, power: 0.99999, sigLevel: null })  // sigLevel 1.7409678, warnings []
T.powerPropTest({ ... }) // in the same situation pushes "No significance level [0, 1] can be found to achieve the desired power"
```
R: `power.t.test(n=20, delta=1, power=0.99999, sig.level=NULL)` gives sig.level 1.7409678 with 9 warnings "NaNs produced".

### X5
```js
T.powerTTest({ n: 20, delta: 1, strict: null }).power         // 0.8689528 (= strict false)
T.epiSssupb(0.5, 0.3, 0.05, { power: 0.8, alpha: null }).nTotal  // 254 (= alpha 0.05); alpha NaN: error
T.ssizeStratify(0.8, 3, [.5,.5], [.5,.5], 2, [.2,.3], { alpha: null })  // 89; alpha NaN: error
T.gsdesignNormal([0.5, 1], 1, { sigLevel: null }).sampleSize   // 31.639972 (= the defaults); power: null, deltaEb: null, sd: null the same
T.gsdesignBinomial([0.5, 1], 0.3, 0.5, { CPS: null }).sampleSize // 201.4334 (= CPS true)
T.powerPaired2x2(0.3, 0.1, 50, { sigLevel: null, nullOddsRatio: null, errbound: null }) // the defaults
T.selectionDesign({ p: 0.2, D: 0.15, k: 2, probability: null })  // target 0.9
```

### X6
```js
T.wpRmanova({ n: 30, ng: 2, nm: 3, f: 0.3, alpha: null })   // { ..., alpha: null, power: NaN }
T.wpRmanova({ ng: 2, nm: 3, f: 0.3, alpha: null, power: 0.8 })  // "no sample size above ng gives the power 0.8"
T.wpRmanova({ n: 30, ng: 2, nm: 3, f: 0.3, alpha: NaN })    // error: 'alpha' must be strictly between 0 and 1
```

### X7
```js
T.gsdesignNormal([0.5, 1], 1, { power: 0.01 })   // drift -0.37011076, sampleSize 0.54792791
T.gsdesignNormal([0.5, 1], 1, { power: 0.025 })  // drift -3.49e-16, sampleSize 4.88e-31
T.gsdesignNormal([0.5, 1], 1, { power: 0.02, alternative: "one.sided" }) // drift -0.41667, sampleSize 0.69446
```
R (clinfun): `gsdesign.normal(c(0.5,1), 1, power=0.01)` gives sample.size 0.54794462. With `power=0.025` it gives `Error: 'upper' not specified or contains NA`.

### X8
`epiSssupb(0.5, 0.3, 0.05, {power: 0.8, nfractional: true})` returns the unrounded sizes. `epiSsninfb(0.5, 0.5, 0.1, {power: 0.8, sidedTest: 7})` returns 620, the same as sidedTest 1 or 2, with no error.

## Checked and consistent
- powerTTest: n solved below 2 for a power near the level (1.484, 1.287; R the same, D1311). power 1 → n = 1e7 (R the same). One-sided negative delta → no root (error). Tiny solved sigLevel at the 1e-10 end from uniroot's tolerance (R the same). `strict` power.
- powerPropTest: n 0.54 for power 0.04 (R the same); sigLevel at 1e-10 (R the same); p1/p2 warnings.
- powerAnovaTest: the flat cases throw (D0403); power ≤ level errors as R.
- pwr: pwrRTest "less" flips the sign of r in the result (pwr does too: r 0.3 for r −0.3); the solved r for "less" is negative as pwr; pwrRTest r for power = level 0.012689 (pwr the same). The solveEffect/solveSize errors at power ≤ level; pwrChisqTest w = 0; pwrTTest/pwrNormTest n for power below the level or the wrong direction (errors as pwr); pwrF2Test/pwrAnovaTest at tiny denominator df (0.054062, 0.051947 as pwr).
- epiR: superiority with D < delta (power 0.415, n 606/100, equal to epiR's); equivalence n on the null side (788, as epiR); epiSsequc rounding (140 vs 138: D1314).
- WebPower: wpCorrelation's |r| with rho0 ≠ 0 (as WebPower); r solved with rho0; n near 1e7; n solve for power below alpha (5.198, a real root of WebPower's approximation).
- ssizeEpi at power 0, 0.01 and 1 (Inf, 3, Inf, as powerSurvEpi).
- Run times: ph2simon nmax 500/1000 in 8.5 s/38 s (clinfun under emulation: 250 s for 500); powerPaired2x2 npairs 1e5 in 4.3 s; strict minlike at 2000 pairs 46 ms; ssizePaired2x2 (no reach) 55-89 ms; gsdesign with 20 looks in 1.2 s, 50 looks in 5.3 s; selectionDesign k = 100 to n 6283 in 4.8 s, k = 2 to nMax 1e4 in 0.5 s.
- No input arrays are changed in place (ifrac copied; pilot data and strata arrays are only read); no state is kept between calls.

Confirmed findings: 8
