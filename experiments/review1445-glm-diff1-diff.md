# Review 1.44.3 (GLM-5.3 Flash): diff1

the change from origin/main, chunk 1. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff1-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/internal/nullableOptions.ts:364 | The new NaN-as-NA check in checkOptions is applied to every numeric option, but NAN_OPTIONS omits several whole distribution families (dbinom/pbinom/qbinom/rbinom, dpois/ppois/qpois/rpois, dgeom/pgeom/qgeom/rgeom, dhyper/phyper/qhyper/rhyper, dsignrank/psignrank/qsignrank/rsignrank, dwilcox/pwilcox/qwilcox/rwilcox, dkumar/pkumar/qkumar/rkumar, and rmultinom), so a NaN parameter there now throws a RangeError even though the change's own rule says a distribution's parameter NaN must propagate (R returns NA). | medium | not_confirmed |
| H1 | src/internal/nullableOptions.ts:364 | The new NaN-as-NA check rejects NaN for wpCorrelation's and wpRmanova's solved-quantity options (r, f, n, power, alpha), which are NULLABLE_OPTIONS (null = solve for that quantity) and are the same kind of parameter whose NaN the change's own sweep allows elsewhere (e.g. powerTTest delta, powerAnovaTest groups, pwrTTest d are all in NAN_OPTIONS). | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### H1
The new NaN-as-NA check rejects NaN for wpCorrelation's and wpRmanova's solved-quantity options (r, f, n, power, alpha), which are NULLABLE_OPTIONS (null = solve for that quantity) and are the same kind of parameter whose NaN the change's own sweep allows elsewhere (e.g. powerTTest delta, powerAnovaTest groups, pwrTTest d are all in NAN_OPTIONS).

Expected: A NaN passed for the quantity to be solved/estimated is the same missing value as the null the library already accepts for those options, and the sweep treats a solved quantity's NaN as legitimate for the power*/pwr* functions; wpCorrelation({r: NaN}) and wpRmanova({f: NaN}) should behave like the null form (solve for it / propagate as a model parameter), not throw a RangeError from checkOptions.

```js
const out = {};
try { T.wpCorrelation({ n: 50, power: 0.8, r: null }); out.nullR = 'accepted'; }
catch (e) { out.nullR = e.constructor.name + ': ' + e.message; }
try { T.wpCorrelation({ n: 50, power: 0.8, r: NaN }); out.nanR = 'accepted'; }
catch (e) { out.nanR = e.constructor.name + ': ' + e.message; }
try { T.wpRmanova({ n: 40, f: NaN, alpha: 0.05 }); out.nanF = 'accepted'; }
catch (e) { out.nanF = e.constructor.name + ': ' + e.message; }
return out;
```
Output:
```
{"nullR":"accepted","nanR":"RangeError: option 'r' of wpCorrelation is NaN (R's NA); leave it out for its default","nanF":"RangeError: option 'f' of wpRmanova is NaN (R's NA); leave it out for its default"}
```
R:
```r
library(WebPower)
print(wp.correlation(n = 50, r = NULL, power = 0.8))
print(wp.correlation(n = 50, r = NA, power = 0.8))
```
```
Power for correlation

     n         r alpha power
    50 0.3838074  0.05   0.8

URL: http://psychstat.org/correlation

[stderr] Loading required package: MASS
Loading required package: lme4
Loading required package: Matrix
Loading required package: lavaan
This is lavaan 0.7-3
lavaan is FREE software! Please report any bugs.
Loading required package: parallel
Loading required package: PearsonDS
Error in h(simpleError(msg, call)) : 
  error in evaluating the argument 'x' in selecting a method for function 'print': exactly one of n, r, power, and alpha must be NULL
Calls: print -> wp.correlation
Execution halted
```
Verdict: The output shows wpCorrelation with r: null accepted but r: NaN throwing "RangeError: option 'r' of wpCorrelation is NaN (R's NA)", and likewise wpRmanova with f: NaN throwing, exactly the inconsistent treatment of a solved-quantity NaN the finding describes.

Confirmed by the model: 1 of 2
