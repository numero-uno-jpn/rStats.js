# Review 1.44.3: meta-analysis (src/models/metaAnalysis.ts, src/meta/*.ts)

Base f9a1ea77 (dev/review-1.44.3), dist rebuilt. Scripts and R files: ~/.claude/jobs/e76da9c2/tmp/review-meta/ (t1-t12.mjs, r1-r10.R).
R: rstats-oracle-amd64:4.6.2 (metafor, meta, netmeta); each R file passed scripts/r-experiment-check.mjs first.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| K1 | src/models/metaAnalysis.ts:1646 | `predictRma` with a numeric-vector `newmods` for a model with 2+ moderators: each element becomes a row `[1, z]`, then the intercept is added again (`[1, 1, z]`): wrong predictions, and as many of them as there are elements. metafor takes the vector as one row | confirmed | high |
| K2 | src/models/metaAnalysis.ts:846 (buildDesign) | A NaN, null or ±Inf in a moderator (matrix or vector) makes `independentColumnIndices` treat the whole column as redundant. It is dropped with "Redundant predictors dropped from the model." and every study is kept. Affects `rma`, `rmaMv` (whose NA-row omission then never applies), `rmaGlmm` and `metareg`. metafor drops the study (rma: by the D1335 policy it should be an error) | confirmed | high |
| K3 | src/meta/metaextra.ts:478 | `trimfill(m)` does not take `methodRandomCi` (HK) or `levelMa` from `m`, so the filled analysis is classic at 95 %. meta's trimfill inherits both | confirmed | high |
| K4 | src/meta/metaextra.ts:327 (and metagen.ts: MetaResult has no levelMa) | `metainf` and `metacum` ignore the fit's `levelMa`, so their intervals are 95 %. meta uses `x$level.ma` | confirmed | high |
| K5 | src/meta/metaextra.ts:132 | `metaSubgroup(..., {tauCommon: true})` estimates the common tau2 with `options.methodTau ?? "REML"` and ignores `overall.methodTau`. With a DL fit you get the REML tau2 (0 instead of 0.00527) and the wrong subgroup random effects and Q.b | confirmed | high |
| K6 | src/models/metaAnalysis.ts:1748 | `regtest(fit)` on an `rma` fit with moderators refits with `mods: z` only, so the fit's moderators are lost (z 2.661 where R gives 2.847) | confirmed | high |
| K7 | src/models/metaAnalysis.ts:1725 | `regtest` predictor is not checked at run time: any other value (metafor's "ni", "sqrtninv") is taken as "vi" silently. R's "ni" gives z 0.689, rStats.js gives 2.656 | confirmed | medium |
| K8 | src/meta/netmeta.ts:220/402 | `netmeta`'s `referenceGroup` is not checked against the treatments: an unknown one ("Z") is stored, and `netsplit` silently changes its labels to the no-reference form "A:B", "A:C". netmeta stops with "Admissible values for argument 'reference.group' ..." | confirmed | medium |
| K9 | src/meta/metaextra.ts:236 | `metabias` with `counts` (Harbord, Peters) does not check the lengths of the counts: short counts give a finite statistic from fewer studies, and long ones are ignored | confirmed | medium |
| K10 | src/meta/metaextra.ts:271 | `metareg(m, mods)` does not check the number of rows of `mods`: extra rows are ignored silently, and too few give a raw TypeError "t[l] is not iterable" | confirmed | medium |
| K11 | src/models/metaAnalysis.ts:768 | A formula `mods` with an NA in `data`: the frame drops the row, then the wrong error "variable lengths differ between yi and mods" follows, for `rma` and also for `rmaMv` (which omits NA rows for yi/V/matrix mods; metafor's rma.mv fits k = 7 with "1 row with NAs omitted") | confirmed | medium |
| K12 | src/meta/rmaMv.ts:1019 | `rmaMv` `slab` length is not checked: a short `slab` gives `null` labels silently (rmaMh checks it) | confirmed | low |
| K13 | src/meta/rmaMv.ts:1189 (rmaGlmm.ts:523 the same) | `btt` out of range (0 or > p) gives a raw TypeError "Cannot read properties of undefined", not metafor's message | confirmed | low |
| K14 | src/meta/metaextra.ts:389 | `baujat` returns x and y only for the studies with weight, without labels or indices. After a seTE of 0 the values no longer line up with the studies by position (R's baujat fails to plot that case, so R cannot be compared) | suspected | low |

## Confirmed findings

### K1
```js
const g=T.rma(yi,vi,{mods:{columns:[x1,x3]}});           // 2 moderators
T.predictRma(g,{newmods:[3,1]}).pred, T.predictRma(g,{newmods:[[3,1]]}).pred
// [ 0.26181894816522505, 0.21467218332272492 ] 0.3127625716104395
```
R: `predict(g, newmods=c(3,1))$pred` gives `0.3127626` (one row), the same as the matrix form.

### K2
```js
const x=[1,2,NaN,4,5,6,7,8];
T.rma(yi,vi,{mods:x})            // ["intrcpt",[[0.3936638]],8,["Redundant predictors dropped from the model."]]
T.rma(yi,vi,{mods:[1,2,null,...]}), {mods:[1,2,Infinity,...]}   // the same
T.rmaMv(yi,vi,{mods:x,random:"~ 1 | id",data:{id}})   // beta [0.3936637], k 8, "Redundant predictors dropped..."
T.metareg(metagen(...), x.map(z=>[z]))                 // intercept only, k 8
T.rmaGlmm({measure:"OR",...,mods:[1,NaN,3,4,5]})      // beta [-0.6557], "Redundant predictors dropped..."
```
R: `rma(yi,vi,mods=x)` gives intrcpt 0.08900, mods 0.06785, k = 7 ("1 study with NAs omitted"). `rma.mv(..., mods=~x)` gives 0.08900 and 0.06784 with k = 7. With Inf, R stops with "infinite or missing values in 'x'".

### K3
```js
const m=T.metagen(TE,se,{methodTau:"DL",methodRandomCi:"HK",levelMa:0.9});
T.trimfill(m).meta  -> lower.random 0.1626086, upper 0.4753091, methodRandomCi "classic"
T.trimfill(m,{methodRandomCi:"HK",levelMa:0.9}).meta -> 0.1624651, 0.4754526
```
R: `trimfill(metagen(TE,se,method.tau="DL",method.random.ci="HK",level.ma=0.9))` gives k0 2, lower 0.1624651, upper 0.4754526, method.random.ci "HK".

### K4
```js
T.metainf(m).lower                    // 0.2991564 0.250701 ...   (95 %)
T.metacum(m,{pooled:"random"}).lower  // ... last 0.2018135        (95 %)
T.metainf(m,{levelMa:0.9}).lower      // 0.3205940 0.2713677 (= R)
```
R: `metainf(m)$lower` gives 0.3205940 0.2713677 ..., and `metacum(m, pooled="random")$lower` ends at 0.2371735 (m's own HK 90 % interval).

### K5
```js
const sg=T.metaSubgroup(T.metagen(TE,se,{methodTau:"DL"}),g,(r)=>T.metagen(pick(TE,r),pick(se,r),{methodTau:"DL"}),{tauCommon:true});
// tau2.w [0,0]  TE.random.w [0.2522676,0.4605144]  Q.b.random 2.853269
// with {tauCommon:true, methodTau:"DL"}: [0.00527193,..] [0.2634210,0.4624026] 2.174286 (= R)
```
R: `metagen(TE,se,method.tau="DL",subgroup=g,tau.common=TRUE)` gives tau2.w 0.00527193, TE.random.w 0.26342105 and 0.46240264, Q.b.random 2.17428613.

### K6
```js
const f=T.rma(yi,vi,{mods:[1..10]}); T.regtest(f).zval   // 2.661032309579945
```
R: `regtest(rma(yi,vi,mods=x))$zval` gives 2.846723 (the test of sei with x kept in the model).

### K7
```js
T.regtest(yi,vi,{predictor:"ni",ni:[10,...,100]}).zval  // 2.6564269987187847
T.regtest(yi,vi,{predictor:"vi"}).zval                   // 2.6564269987187847
```
R: `regtest(yi,vi,predictor="ni",ni=...)$zval` gives 0.6887672.

### K8
```js
netsplit(netmeta(TE,se,t1,t2,st,{referenceGroup:"A"}))["direct.common"].comparison  // B:A C:A B:C
netsplit(netmeta(TE,se,t1,t2,st,{referenceGroup:"Z"}))["direct.common"].comparison  // A:B A:C B:C, referenceGroup "Z"
```
R: `netmeta(..., reference.group="Z")` stops with "Admissible values for argument 'reference.group': 'A' - 'B' - 'C' (unmatched value: 'Z')".

### K9
```js
const m=T.metabin(e1,n1,e2,n2,{sm:"OR"});   // 6 studies
T.metabias(m,{method:"Harbord",counts:{e1:e1.slice(0,5),...}})  // statistic -1.7553, p 0.1775, warnings []
T.metabias(m,{method:"Peters",counts:{e1:[...e1,1],...}}).statistic  // -2.6086 (= the correct-length value)
```

### K10
```js
T.metareg(T.metagen(TE,se),[[1],[2],[3]])                 // TypeError t[l] is not iterable
T.metareg(T.metagen(TE,se),[[1],...,[9]])  (8 studies)    // fits with rows 1-8, no error
```

### K11
```js
T.rma(yi,vi,{mods:"~ x",data:{x:[1,2,NaN,4,5,6,7,8]}})                // RangeError variable lengths differ between yi and mods
T.rmaMv(yi,vi,{mods:"~ x",data:{x,id},random:"~1|id"})                // the same
```
R: `rma.mv(yi,vi,mods=~x,random=~1|id)` gives intrcpt 0.08900308, x 0.06784430, k 7, "1 row with NAs omitted from model fitting."

### K12
```js
T.rmaMv(yi,vi,{random:"~ 1 | id",data:{id},slab:["a","b"]}).slab   // ["a","b",null,null,null,null,null,null]
```

### K13
```js
T.rmaMv(yi,vi,{mods:[1..8],random:"~ 1 | id",data:{id},btt:[3]})  // TypeError Cannot read properties of undefined (reading '2')
... btt:[0]                                                         // TypeError ... (reading '-1')
```

## Checked and consistent with R (no finding)
- `predictRma` with a full-width `newmods` row on a fit with a dropped redundant column gives 0.2637174 and 0.2146722, the same as R.
- `escalc` OR/RR/RD/PETO with `to` only0/all/if0all and zero cells (yi and vi equal to R's to 5 digits), the ai/ci/n1i/n2i form and `drop00`.
- `rma` level carried to `predictRma`; knha and weights in `predictRma`; a constant moderator (dropped as redundant, intercept only).
- `rma` with a vi moderator: tau2 0 where R stops at 6e-7 (already D0806).
- No input changed in place: rma (mods rows, weights, control), rmaMv (formula data, random, struct, slab), robustRma, predictRmaMv, vcalc, rmaMh, netmeta (with NaN), metagen results after metainf/metacum/trimfill/metabias/baujat/metareg, rma results after predict/confint/regtest/robust.
- `rmaMv` NA in yi: rows and slab dropped together (slab follows keepIdx). `robustRma` requires the cluster of the rows used (as documented).
- `netmeta` with a NaN TE: the comparison is left out with netmeta's warning, and its parallel arrays are filtered together.
- `rmaMh`/`rmaPeto` input checks (lengths, slab length, missing counts) and drop00 bookkeeping; `metabin` weights put back with `spread` on the kept index set.
- Read only, no runs: metagen with seTE 0 (weights spread back to the right studies), metapropGlmm with a missing count (values put back by index), vcalc length checks.

Confirmed findings: 13
