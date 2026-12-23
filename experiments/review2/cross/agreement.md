# Review r3: agreement between functions (non-regression)

Run programs with `fnm exec --using=v24.19.0 -- node X.mjs` in this folder. `repro.mjs` shows F1-F11 in one run.

| id | function | one line | status | severity |
|----|----------|----------|--------|----------|
| F1 | dunnettTest | two-sided p = min(1, 2 P(max T >= \|t\|)): p 1 where the Dunnett p is 0.928, 0.814 vs 0.759; glhtDunnett differs (documented in TSDoc as PMCMRplus's) | suspected | medium |
| F2 | cusum, ewma, qcc (and charts built on qcc) | a Float64Array sample gives all NaN statistics / centre, no error | confirmed | medium |
| F3 | kappamFleiss | rows as Float64Array give value -0.5 and NaN p (0.495, p 0.003 with arrays), no warning | confirmed | medium |
| F4 | specPgram, spectrum | a matrix of Float64Array rows is read as one series: other frequencies and spectrum, no error | confirmed | medium |
| F5 | dist, hclust, isoMDS, cor, cov, prcomp on cmdscale(...).points | cryptic TypeError (dist(cmdscale(d)$points) is ordinary R) | confirmed | low |
| F6 | p/q/d functions and tests | a non-object in the options position is ignored: pnorm(1.96,5,2) = 0.975 (N(0,1)), pchisq(3,1,false) lower tail | suspected | low |
| F7 | predictArima, predictAr | nAhead not a positive number (-1, or an object {nAhead:3}) returns pred [] with no error | confirmed (-1) | low |
| F8 | bartlettTest | (x, g), as kruskalTest/flignerTest/leveneTest accept, gives "at least 2 observations in each group" | confirmed | low |
| F9 | TukeyHSD | TukeyHSD(aov fit), R's usual call, throws "list2.map is not a function" | confirmed | low |
| F10 | metareg | a moderator vector (accepted by rma and rmaMv mods) throws "mods[i].some is not a function" | confirmed | low |
| F11 | bs | Float64Array x gives an all-NaN basis without error (typed number[] only) | suspected | low |
| F12 | powerTTest (also pwr*) | solved sigLevel at small levels is loose: put back, power 0.1520 for target 0.1545, level 0.000971 for 0.001 (R's tolerance, stated in pwr.ts) | suspected | low |

## F1 dunnettTest
    x=[0.9,1.4,0.2,1.8,1.1,0.4,2.0,1.3,0.7,1.0,1.6,0.5,1.2,0.8]; g = "abc"[i%3]
    dunnettTest(x,g).pValue  -> [[0.8387],[0.0056]];  glhtDunnett -> [0.7772, 0.0056]
Second data set (k8.mjs): t = 0.3235, 0.6353, df 11, n 5,5,4: dunnettTest 1, 0.814; pmvt 0.92826, 0.75863; Monte Carlo of the definition
(400000) 0.9281, 0.7585; glhtDunnett agrees with those. Cause: src/htest/multipleComparisons.ts:358
(`2 * pDunnettUpper(|v|, lambda, df, false)`; `pDunnettUpper(|v|, lambda, df, true)` is the two-sided probability).
Conservative; nearly equal for small p. The owner's rule is not to imitate R's errors, so it should be decided again.
The same construction should be checked in kwManyOneDunnTest / other single-step many-to-one (manyOneNormalP uses the two-sided one: fine).

## F2-F4, F11 typed arrays
docs/api-reference.md: "A sample is an array of numbers (or a Float64Array)"; linalg/matrix.ts MatrixInput allows Float64Array rows.
    cusum(Float64Array.from([10.1,9.8,10.3,10.0,9.7,10.4,12.5,9.9])).statistics -> NaN x 8 (array: numbers)
    ewma(...) -> NaN x 8;  qcc(..., {type:"xbar.one"}).center -> NaN
    kappamFleiss(M.map(r=>Float64Array.from(r))) -> {value:-0.5, pValue:NaN}
    specPgram(S.map(r=>Float64Array.from(r))).freq.length -> 16 (1 with arrays; a different analysis)
Causes: src/descriptive/qcc.ts:194 (`d.map(v => [num(v)])` on a Float64Array returns a Float64Array, so every group becomes NaN),
src/htest/agreement.ts:203 (`ratings.flat()` does not flatten typed rows), src/timeseries/spectrum.ts:185 (`Array.isArray(x[0])`).
Declared TS types of these are number[] (QccData, Ratings), so TS users are stopped for some; JS users get wrong numbers.
Worth a grep for `.flat()` and `Array.isArray(x[0])`. icc with typed rows was right.

## F5
    const pts = cmdscale(dist([[1,2],[4,6],[0,1],[5,5]])).points;  dist(pts) -> TypeError Cannot read properties of null (reading 'length')
points is {rows:null, cols:null, values}; the input reader takes it for a data frame. `.values` works.

## F6
    pnorm(1.96,5,2) -> 0.97500 (pnorm(1.96,{mean:5,sd:2}) -> 0.06426); pchisq(3,1,false) -> 0.91674
    chisqTest(t,false), fisherTest(t,"less") likewise ignored. internal/checkOptions.ts:23 returns for non-objects.
TS rejects these; plain JS callers porting R code get another number silently.

## F7-F10 (repro.mjs)
predictArima(fit,{nAhead:3}) and predictArima(fit,-1) -> {pred:[],se:[]}.

## Covered
1. Equivalences (random data with ties and scales 1e-200..1e200): t/oneway/aov/lm/TukeyHSD/tukeyTest/gamesHowell/tamhane/dunnett/glht (2 groups)/
pairwiseT/Scheffe; KW/Wilcoxon/Dunn/Nemenyi/DSCF/manyOneU/pairwiseWilcox; brunnerMunzel estimate, ROC AUC, effect sizes;
Friedman/formula/sign test, quade 2 groups, Cochran Q/Friedman/McNemar/Stuart-Maxwell, chisq/prop/MH (hand), rmaMh/mantelhaen,
logrank/coxph exact score, kappa2/Fleiss/ICC/alpha by hand, TOST against one-sided t. No other disagreement.
2. Null size: ~75 tests (t, rank, scale, normality, outlier, k-sample, post hoc FWER, tables, survival, correlation, agreement, time series).
Coverage: t, wilcoxTest, varTest, corTest, cohensD/hedgesG, BM, ICC, fisher, oddsRatio, MH, binomDiffCI, binomRatioCI, propTest, binomTest,
ciAuc, survfit, rmst2; exact symmetry/nesting of binomCI, binomDiffCI, binomRatioCI, oddsRatio. Nothing wrong (grubbsTest default 10.9 % is R's one-sided p).
3. Round trips of powerTTest/Prop/Anova, pwr*, wpCorrelation, wpRmanova; simulation of powers (t, anova, corr, prop, McNemar, epi*), gsdesignNormal,
ph2single, ph2simon (brute force), selectionDesign, TrialSize allocation for k != 1, ssize*/power* back.
4. d/p/q/r of 30 families: p(q), tails, logs, integral/sum of d, r against p on 1e5 draws.
5. Weighted vs repeated, KM = ecdf, survSplit, rmst area, crr, metagen/rma, metainf/metacum/escalc/netmeta two arms, prcomp/princomp/kmeans/ca/
cmdscale/lda/cancor/mahalanobis/pAdjust, acf/ar/arima/forecast/ljung/fft/holtWinters.
6. CSV readers round trip (4000 random tables, 4 readers), null vs NaN and Float64Array across all exports with simple signatures and ~80 data-frame
analyses, matrix rows as Float64Array; format/report of about 100 test results.

## Not covered
xlsx/SPSS/SAS/Stata round trips (there are no writers in the exports; only CSV was generated); tsibble-like timeseries options, most smoothing,
linalg, optimisation; plot data; emmeans; regression models (other reviewer); extreme distribution parameters; power of free1way, ROC, Cox-type
(powerEpi/CT) by simulation; metaSubgroup/metareg against separate analyses (only signatures tried); format/report of model results.

## Count
high 0, medium 4 (F1 suspected; F2, F3, F4 confirmed), low 8.
