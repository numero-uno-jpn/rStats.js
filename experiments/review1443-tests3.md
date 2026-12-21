# Review 1.44.3: hypothesis tests, third part (src/htest: multipleComparisons, conoverNemenyi, williams, pairwise, scheffe, pAdjust, dunnett, free1way, grubbs, effectSize)

Base a592a61a (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-tests3/ (p1-p9.mjs, r1-r5.R with their .txt outputs).
R: rstats-oracle-amd64:4.6.2 (stats, survival, PMCMRplus); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| V1 | src/htest/free1way.ts:606, 173 (keep, levelsOf) | A missing group given as `NaN` is not dropped: `keep` only tests `null`/`undefined`, so `NaN` becomes a group "NaN" (sorted first, so it is also the reference level). With one `NaN` label the fit has 3 coefficients, the wrong reference and a separation warning. R drops the row (na.omit) | confirmed | high |
| V2 | src/htest/free1way.ts:601, 621, 642 (blocks) | A missing block (`null`, `undefined` or `NaN`) is not dropped: `String(null)` = "null" (or "NaN") becomes a block of its own. With 3 missing blocks the fit has 3 strata and another estimate and log-likelihood. R drops those rows | confirmed | high |
| V3 | src/htest/free1way.ts:643 (`isE = ev === undefined \|\| ev[i]!`) | A missing `event` (`null`/`undefined`) is read as false, i.e. a censored time, instead of dropping the row. The result is that of `event: false` at that row. R (`Surv(y, ev)` with an NA status) drops the row | confirmed | high |
| V4 | src/htest/free1way.ts:591, 600 | A missing weight (`null` → NaN through naOptions) throws "weights must be non-negative". R drops the row and fits the rest | confirmed | medium |
| V5 | src/htest/free1way.ts:617 (nbins quantiles) | With `nbins`, the class breaks are the quantiles of every non-missing y, also of rows that are dropped afterwards for a missing group (the comment's rule "also those of weight 0" is right for weights only). R takes the quantiles after removing rows with a missing group, so the classes and the fit differ | confirmed | high |
| V6 | pAdjust.ts:89; free1way.ts:635, 690, 793; williams.ts:323; pairwise.ts:143, 146, 206, 271; multipleComparisons.ts:234, 261, 346; effectSize.ts:103; grubbs.ts:166 | Number (and some logical) options given as `null` silently become the default through `??` (the pattern of T4/U2 in parts 1 and 2). `pAdjust(p, {n: null})` adjusts with n = number of p; `free1way(..., {mu: null})` tests mu = 0; `shirleyWilliamsTest({nperm: null})` uses 10000; `cohensD({mu: null})` uses 0. R stops: `p.adjust(n = NA)` "n >= lp is not TRUE", `free1way(mu = NA)` "NA/NaN gradient evaluation". (`free1way({nbins: null})` does throw, as R) | confirmed | medium |

## Confirmed findings

### V1
```js
const y = [1.2,3.4,2.2,2.1,4.5,3.3,1.9,3.1,4.8,2.5,2.6,3.9], g = [1,1,1,1,2,2,2,2,3,3,3,3];
T.free1way(y, [NaN, ...g.slice(1)])   // levels ["NaN","1","2","3"], coef [57.60, 58.59, 59.30], logLik -25.618, warning "groups are separated"
T.free1way(y.slice(1), g.slice(1))    // coef [0.9923, 1.6954], logLik -25.618
T.free1way(y, ["a",...,"c", NaN])     // levels with "NaN", 3 coefficients
```
R: `gN <- g; gN[1] <- NA; free1way(y ~ gN)` gives `0.9923486 1.695398`, logLik `-25.61768` (the row dropped).

### V2
```js
const b = [1,2,1,2,1,2,1,2,1,2,1,2]; bN = b with null at rows 2, 5, 10
T.free1way(y, g, {blocks: bN})          // coef [1.599, 3.300], logLik -14.713, nBlocks 3
T.free1way(y, g, {blocks: [NaN, 2, 1, ...]}) // NaN block: likewise a block "NaN"
T.free1way(rows 2,5,10 dropped, {blocks}) // coef [1.866, 50.9], logLik -7.371, nBlocks 2
```
R: `bN[c(2,5,10)] <- NA; free1way(y ~ g | bN)` gives `1.865672 49.4239 -7.371284` (the second coefficient is the documented separated case; the first and logLik match the dropped rows).

### V3
```js
const ev = [T,T,F,T,T,T,F,T,T,T,T,F]; evN = ev with null at row 5
T.free1way(y, g, {event: evN})              // coef [2.1586, 1.9496], logLik -18.834
T.free1way(y, g, {event: ev with false@5})  // coef [2.1586, 1.9496], logLik -18.834 (the same)
T.free1way(row 5 dropped, {event})          // coef [1.5784, 2.0178], logLik -17.792
```
R: `evN[5] <- NA; free1way(Surv(y, evN) ~ g)` gives `1.578384 2.017818 -17.79215`.

### V4
```js
const wt = [1,2,1,1,2,1,1,1,2,1,1,1];
T.free1way(y, g, {weights: wt with null@5})   // RangeError: weights must be non-negative
T.free1way(row 5 dropped, {weights})          // coef [0.26082, 2.27545], logLik -28.637
```
R: `wN[5] <- NA; free1way(y ~ g, weights = wN)` gives `0.2608209 2.275453 -28.63695`.

### V5
```js
const gq = g with null at row 9;
T.free1way(y, gq, {nbins: 2})            // coef [1.7178, 2.4140], logLik -10.715
T.free1way(row 9 dropped, g, {nbins: 2}) // coef [2.1239, 2.1239], logLik -10.696
```
R: `gq[9] <- NA; free1way(y ~ gq, nbins = 2)` gives `2.123943 2.123943 -10.69643`.

### V6
```js
T.pAdjust([0.01,0.02,0.03], {n: null})          // [0.03, 0.04, 0.04]
T.free1way(y, g, {mu: null}).coefficients       // [1.6589, 2.3093] (mu = 0)
T.shirleyWilliamsTest(x, g, {method: "boot", nperm: null}).pValue  // runs 10000 permutations
T.cohensD([1,2,3,5], undefined, {mu: null}).value // 1.6102 (mu = 0)
T.pairwiseTTest(x, g, {paired: true, poolSd: null})   // runs (poolSd taken as !paired)
```
R: `p.adjust(c(0.01,0.02,0.03), n = NA)`: "n >= lp is not TRUE". `free1way(y ~ g, mu = NA)`: "NA/NaN gradient evaluation".

## Checked and consistent
- Inputs left unchanged: all 19 one-way multiple-comparison functions, pAdjust, free1way, cohensD, frdAllPairsConoverTest and kendallW were called with deeply frozen data and options, and none wrote to them. No state is kept between calls.
- pAdjust: NaN/null kept in place and n = number of non-NaN (BH, hommel); n < count, negative n and NaN n are errors; ambiguous abbreviations error as in R; empty p.
- Pairwise layout: row/column labels and lower-triangle cells agree with the groups (adjustLower and pairwise.ts table adjust the same cells as R's pairwise.table). pairwisePropTest with a missing count numbers the remaining groups 1, 2, 3 as R. pairwiseTTest with a group whose values are all missing drops the group (R returns NA for every pair: the documented design of groups.ts).
- dunnTest with missing labels: chi2 equals kruskalTest on the cleaned data; comparison labels and Z in step.
- Friedman-type post hoc (frdAllPairsConover/Nemenyi, frdManyOneNemenyi): a missing value in the long or matrix form is a clear error; R also stops (with "length of 'dimnames'..." / "arguments imply differing number of rows"). Dropping a block by hand matches R.
- Infinite data in tukeyTest, gamesHowellTest, pairwiseTTest, scheffeTest give NaN as R's PMCMRplus/pairwise.t.test do; williamsTest/scheffe error (R errors too).
- tamhaneT2Test list form: an empty group is dropped and the others keep their list positions as labels.
- Many groups: dunnettTest with k = 20/50/100 takes 7 s/41 s/251 s, but R's dunnettTest takes 27.5 s/159 s for k = 20/50 (emulated amd64), so not 10x slower. kwManyOneDunnTest k = 100: 1 s.
- grubbsTest two-sided rule, n = 2 warning, constant sample; cohensD paired with unequal lengths is an error.

Confirmed findings: 6
