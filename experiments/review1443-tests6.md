# Review 1.44.3: hypothesis tests, last part (equivalence, method comparison, agreement: tostExtra.ts, tTOST.ts, equivalence.ts, mcreg.ts, polycor.ts, iccPsych.ts, blandAltman.ts, blandAltmanMore.ts, agreement.ts)

Base 4ee896fa (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-tests6/ (p1-p16.mjs, r2-r13.R).
R: rstats-oracle-amd64:4.6.2 (psych, irr, mcr, polycor, TOSTER, BlandAltmanLeh, equivalence, all installed); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| Y1 | src/htest/agreement.ts:389-426 (cronbachAlpha) | A constant item gives psych's warning "Item =  had no variance and was deleted ..." but the item is not removed. rawAlpha is computed with it (0.689 where psych gives 0.919), stdAlpha, G6 and averageR are NaN (psych 0.942, 0.891, 0.891), and alphaDrop has an entry for the constant item, with 0 in the other places (psych: 2 entries, 1.214 and 0.654). No fixture has a constant item at an ordinary scale | confirmed | high |
| Y2 | src/htest/polycor.ts:622-640 (polyserial) | A constant `x`, or an `x` with ±Infinity, returns `rho: NaN` with no warning and no error (two-step). With `stdErr: true` the same input throws the unrelated "'rho' must be in [-1, 1]". polycor stops ("missing value where TRUE/FALSE needed", after cor's "the standard deviation is zero") | confirmed | medium |
| Y3 | src/htest/tTOST.ts:212-339, 526-573 (tTOST, paired, one sample constant) | Paired data where one sample is constant (1 − r is 0/0). With `rmCorrection: true` (also with `eqboundType: "SMD"`) the error is the root finder's "lower < upper  is not fulfilled". With `smdCi: "goulet"` the SMD estimate is finite (0.8665), but its SE and interval are NaN, with no warning. TOSTER stops ("object 'Best.Low' not found", after "the standard deviation is zero") or gives NA for the SMD. logTOST adds the "the standard deviation is zero" warning in this case. tTOST adds no warning | confirmed | medium |
| Y4 | agreement.ts:172, 277, 278; iccPsych.ts:385, 394; blandAltman.ts:144, 146, 148; blandAltmanMore.ts:105, 107, 433; mcreg.ts:1044, 1048, 1056, 1060-1065; equivalence.ts:126, 137, 143, 144, 284; tTOST.ts:384, 386; tostExtra.ts:169, 178, 427, 429, 431; polycor.ts:484, 627 | Options given as `null` become their defaults through `??` or destructuring (the V6/W5/X5 pattern). Examples: `kappamFleiss({exact: null})`, `icc({r0: null, confLevel: null})`, `ICC({confLevel: null, lmer: null})`, `blandAltman`/`blandAltmanRegression`/`blandAltmanRepeated({two: null, mode: null, confLevel: null})` → 1.96, `mcreg({methodCi: null, confLevel: null, errorRatio: null, nsamples: null, nnested: null, iterMax: null, threshold: null, nBins: null})`, `tost({epsilon: null, paired: null, varEqual: null, confLevel: null})` → epsilon 1, `binomDiffEquivalenceTest({alpha: null})` → 0.05, `tTOST`/`logTOST`/`wilcoxTOST({alpha: null, mu: null})` → 0.05/0, `logTOST({null: null, paired: null})`, `wilcoxTOST({paired: null})`, `polychor`/`polyserial({ML: null, stdErr: null})`. (`alpha: null` in tost and ICC, `R: null` and `eqb: null` already throw.) | confirmed | medium |
| Y5 | src/htest/tostExtra.ts:203 (logTOST) | The MET note is filtered out of tTOST's warnings and added back only if `options.hypothesis === "MET"`. An abbreviation accepted by matchChoice ("ME", "M") runs the MET test (`hypothesis: "MET"` in the result) without the note. TOSTER's `log_TOST(hypothesis = "ME")` prints it | confirmed | low |
| Y6 | src/htest/polycor.ts:451-480 | `polychor(table, undefined, {ML: true})` ignores the third argument: the options come only from the second argument on the table form. It returns the two-step 0.8588 (ML 0.8565) with no error, where the vector form takes the options from the third argument. (Not a TS overload; JS callers only) | confirmed | low |
| Y7 | src/htest/agreement.ts:367, 424 | With 2 items, `alphaDrop` is [NaN, NaN] (raw alpha of one item, k/(k − 1) with k = 1). psych's `alpha.drop$raw_alpha` gives numbers (0.8333, 0.9615 for the example below). This is not in differences/ and no fixture has 2 items | confirmed | low |

## Confirmed findings

### Y1
```js
T.cronbachAlpha([[1,2,3],[2,2,4],[3,2,4],[4,2,5],[2,2,3]])
// {"rawAlpha":0.68918919,"stdAlpha":NaN,"G6":NaN,"averageR":NaN,"alphaDrop":[0,0.91891892,0],
//  "warnings":["Item =  had no variance and was deleted but still is counted in the score"]}
```
R (psych):
```
x <- matrix(c(1,2,3, 2,2,4, 3,2,4, 4,2,5, 2,2,3), ncol=3, byrow=TRUE); a <- alpha(x)
 raw_alpha std.alpha   G6(smc) average_r ...
 0.9189189 0.9423821 0.8910421 0.8910421
a$alpha.drop$raw_alpha   # [1] 1.2142857 0.6538462
```
Fix: drop the constant items (`keep` of alphaWarnings) before computing every quantity, as the warning says.

### Y2
```js
const x=[0.3,1.2,-0.5,2.2,0.8,1.9,-1.1,0.1,1.4,0.6], y=[1,2,1,3,2,3,1,1,2,2];
T.polyserial(x.map(()=>1), y)                                  // {"rho":NaN,"warnings":[]}
T.polyserial(x.map((v,i)=>i===3?Infinity:v), y)               // {"rho":NaN,"warnings":[]}
T.polyserial(x.map((v,i)=>i===3?Infinity:v), y, {stdErr:true}) // ERR 'rho' must be in [-1, 1]
```
R (polycor): `polyserial(rep(1,10), y)` and `polyserial(x2, y)` (x2[4] = Inf) give
`Error in if (abs(rho) > maxcor) { : missing value where TRUE/FALSE needed` (the first one after `Warning: In cor(x, y) : the standard deviation is zero`).

### Y3
```js
const x=[1.1,1.3,1.2,0.9,1.5,1.4,1.0], y=[1,1,1,1,1,1,1];
T.tTOST(x,y,{paired:true, eqb:0.5, rmCorrection:true})          // ERR lower < upper  is not fulfilled
T.tTOST(x,y,{paired:true, eqb:0.5, rmCorrection:true, eqboundType:"SMD"}) // same error
T.tTOST(x,y,{paired:true, eqb:0.5, smdCi:"goulet"}).smd
// {"label":"Hedges's g(z)","estimate":0.86651375,"se":NaN,"confInt":[NaN,NaN],"df":12}, warnings []
```
R (TOSTER): `t_TOST(x, y, paired=TRUE, eqb=0.5, rm_correction=TRUE)` gives
`Error in get_ncp_t2(...) : object 'Best.Low' not found` with `In cor(i1, i2) : the standard deviation is zero`.
`smd_ci="goulet"` gives `Hedges's g(z) NA NA NA NA` (the Raw row and the TOST rows as rStats.js).

### Y4
```js
T.tost(x, y, {epsilon:null, paired:null, varEqual:null, confLevel:null}).epsilon    // 1
T.blandAltman(x, y, {two:null, mode:null, confLevel:null}).two                     // 1.96
T.mcreg(x, y, {methodCi:null}).methodCi                                            // "analytical"
T.mcreg(x, y, {methodReg:"Deming", confLevel:null, errorRatio:null, nsamples:null}).confLevel // 0.95
T.ICC([[1,2],[3,3],[4,6],[2,2]], {confLevel:null, lmer:null}).confLevel            // 0.95
T.binomDiffEquivalenceTest(5,10,6,10,{margin:0.2, alpha:null}).alpha               // 0.05
T.wilcoxTOST(x, y, {eqb:0.2, alpha:null, mu:null, paired:null}).confLevel         // 0.9
T.kappamFleiss([[1,2],[2,2],[1,1]], {exact:null}).value                            // 0.3333 (Fleiss)
T.polychor([[3,2],[1,4]], {ML:null, stdErr:null}).rho                              // two-step
```

### Y5
```js
const x=[1.1,1.3,1.2,0.9,1.5,1.4,1.0], y=[1.0,1.2,1.25,1.0,1.3,1.35,1.1];
T.logTOST(x,y,{hypothesis:"MET", eqb:1.05}).warnings  // ["MET test may have higher error rates ..."]
T.logTOST(x,y,{hypothesis:"ME",  eqb:1.05}).warnings  // []
T.logTOST(x,y,{hypothesis:"ME",  eqb:1.05}).hypothesis // "MET"
```
R (TOSTER): `log_TOST(x, y, hypothesis = "ME", eqb = 1.05)` prints "MET test may have higher error rates than a nil
two-tailed test. Consider wider equivalence bounds." and the TOST rows of MET (lower p 0.7736, upper p 0.6483).
Fix: test the matched hypothesis (`r.hypothesis === "MET"`), not the option as given.

### Y6
```js
const tab=[[3,1,0],[1,2,1],[0,1,3]];
T.polychor(tab, {ML:true}).rho             // 0.85648407
T.polychor(tab, undefined, {ML:true}).rho  // 0.85876134 (two-step; ML ignored)
```

### Y7
```js
T.cronbachAlpha([[1,2],[2,3],[3,3],[4,5],[2,2]])
// rawAlpha 0.9433962, stdAlpha 0.944671, G6 0.8951436, averageR 0.8951436 (as psych), alphaDrop [NaN, NaN]
```
R (psych): `alpha(cbind(c(1,2,3,4,2), c(2,3,3,5,2)))$alpha.drop$raw_alpha` gives `[1] 0.8333333 0.9615385`.
Either match psych or put the NaN in differences/.

## Checked and consistent

- ICC (psych) with missing ratings: an all-NaN column, an all-NaN row and one missing cell match psych's ICC values and
  variance components (n and k counted as psych does); the REML path takes 1.4 s for 50 × 200 with 5 % missing.
- icc (irr): all 8 combinations of model/type/unit with r0 0.3 and confLevel 0.9 match irr (value, F, df2, p, bounds).
- kappa2: the levels sorted as character (1, 10, 2) for the squared weights match irr (0.2857, z 0.668); rows with a
  missing rating are dropped; one level and all equal ratings give NaN as irr does.
- blandAltman with mode 2, two 2 and confLevel 0.9 matches BlandAltmanLeh (limits and all six interval ends).
- mcreg with naRm and seeded bootstraps (Deming BCa, PaBa quantile, WDeming Student, TS nested tBoot, errorRatio 2)
  matches mcr to 7 digits; rngSeed restores the global stream afterwards; rngSeed 1.5 is 1 as in R.
- polychor: the options are honoured on the vector, typed-array and table forms; zero rows and columns are removed
  with polycor's warnings; 200 × 200 categories take 9 s with ML (400 parameters; R's optim is slower), 0.2 s
  otherwise.
- wilcoxTOST with mu, eqb in either order, lowEqbound above highEqbound, eqb with lowEqbound/highEqbound: as TOSTER or
  as differences/ describes (mu applied as in tTOST); glass with one sample and rmCorrection with two samples are
  ignored, as TOSTER does.
- Length checks: paired tTOST, logTOST, wilcoxTOST, bootTTOST, tost and blandAltman with arrays of different lengths throw.
- No input is changed in place (20 calls over all the functions, with NaN and null in the data).
- binomDiffEquivalenceTest with the Wald variance 0 (0/10 vs 0/10): infinite statistics, as its documentation says.

Confirmed findings: 7.
