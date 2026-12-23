# causalpower: review of the second round of 1.49.2

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| C1 | src/causal/mediationProcedures.ts columnsBehind, checkEffects (alone), checkTerms | mediator or treatment written as a call of two columns, I(w/h^2), I(M - base), log(M/tot): a covariate that shares only the second column (I(w0/h^2), log(base)*g) gives the error "has the term ... besides"; sobelTest, mediationMonteCarlo, moderatedMediation | confirmed | medium | new; mid and old right |
| C2 | src/htest/power.ts refined() | powerPropTest with p2 (or p1) unknown and small proportions: the root on the wrong side of the given proportion (p2 < p1, p1 > p2), outside the documented [p1, 1] / [0, p2], no warning, although a root exists inside | confirmed | medium | incomplete (mid, old: p2 = p1, power 0.025) |
| C3 | src/multivariate/ckmeans.ts stats() (z0 = first value) | range of k: a cluster of equal values that begins with a value of weight 0 gets a variance of 1e-33 for 0, BIC 200 for 0.7, too many clusters | confirmed | medium | incomplete (mid, old wrong too) |
| C4 | src/multivariate/sammon.ts parseD, table branch | { values, rows, cols }: diagonal repaired, symmetry still compared exactly; the same matrix as an array is accepted, and isoMDS takes the table | confirmed | medium | incomplete |
| C5 | src/causal/moderation.ts columnAsPredictor | simSlopes / johnsonNeyman, pred "I(x - z)" with moderator z: error "no single slope"; the slope in that column at fixed z exists | confirmed | low-medium | new (old right, mid TypeError) |
| C6 | src/internal/checkOptions.ts notOptions (callers with `argument`) | mapValues / Map.forEach with frdAllPairsConoverTest, frdManyOneNemenyiTest: error, while map() passes | confirmed | low | new (old right, mid the same error) |
| C8 | src/multivariate/ckmeans.ts splitOf | equal values, one of weight 0, fall in different clusters by the order of the rows | confirmed | low | older |
| C9 | src/distributions/f.ts hugeDf1 | the limit forms n/q in doubles: pf loses digits for df2 >= 1e20 (1e-7 at 1e20, 2e-5 at 1e25, 3e-3 at 1e30) where old and mid were right | confirmed | low | new; mid right |
| C10 | src/distributions/f.ts qf | qf(0.5, 1e30, 1e25) = 1.0000000000054574, whose pf is 1 | confirmed | low | older |
| C11 | src/internal/checkOptions.ts notOptions | pnorm(1, 5, [1, 2]) (R: 3.2e-5, 0.023) gives pnorm(1): any number followed by any array passes, though the arguments would show that array[index] is not the value | confirmed | low | older, documented rule |

All calls: `fnm exec --using=v24.19.0 -- node evidence.mjs` in this folder; output below.

Why the expected values are right
- C1: the same models with the ratio (or difference) computed beforehand as a column are the same least squares fits; all three versions then give the value mid and old gave for the call. The covariate does not contain the mediator, so the coefficient is not an effect "at 0" of anything.
- C2: power.ts says p2 is searched in [p1, 1] and p1 in [0, p2]; bisection of the library's own power in that interval gives the root printed. refined() tries x0 / (1 + h) before x0 (1 + h) and does not stop at lower and upper; R's root was the end p1 itself. In a grid of p1 1e-5..0.01, n 1e4..1e8, power .2-.9, 105 of 480 answers had p2 < p1. With p1 unknown, answers above p2 also come without the warning where no p1 in [0, p2] exists.
- C3: the documentation says that over a range the k chosen is that without the values of weight 0; the call without those rows chooses 2 clusters. Random data of one decimal with weights 0: 40 of 17820 differ (0 for whole numbers).
- C4: the array form of the same matrix, and rounding of 1e-16 only.
- C5: the column x - z as a variable u gives old's numbers.
- C8: only the order of two rows with x = 9 differs.
- C9: for df1 = 1e36 or more, F = n / chi2_n with n = 1e25 is normal to 1e-12 about 1 with sd sqrt(2/n).
- C10: the median must have pf 0.5; it is within 1e-24 of 1.

## Hunks tested without a fault
- power.ts, pwr.ts: about 6000 solved quantities of 13 functions (every unknown, all alternatives, types, units 1e-9..1e9, levels to 1e-6), put back: the power asked for, but for C2. Errors only where pwr's power is not monotone (pwrRTest n below about 20, pwrAnovaTest k): as old. Targets 0.06 to 1 - 1e-10 as well.
- sobelTest: 60 pairs of formulas (20 interactions that must be refused, 35 covariate terms that must pass), sameAsLevel; moderatedMediation: 8.
- simSlopes, johnsonNeyman: 33 models against models with the dummy or transformed column (weights, HC3, binomial, offset).
- ckmeans, classIntervals (fisher, jenks): 2500 data sets against the exhaustive dynamic programme, with weights 0, far groups, 1e15; order of rows and unit.
- lowess: 4000 data sets against the definition (ties, f 0.1 to 1, iter 0 to 4), units and + 1000; rank: naLast x ties; mqcc newdata in all shapes; fromRows, pivotLonger, pivotWider; naiveBayes posteriors against logs (300 fits); isoMDS; smoothRoc and varRoc (1500 curves); nlminb and L-BFGS-B never outside the bounds (1500 boxes); pf, qf, noncentral pf up to df 1e300 but for C9, C10; every exported function with one data argument as callback of map, forEach, mapValues, Map.forEach.

## Not reached
- Values of the power functions by simulation (only consistency; the power formulas are not in the diff). powerStratify and powerEpiInt tolerances (hunk not in the diff).
- mediationMonteCarlo's draws; lda/qda (not in the diff); classIntervals bclust; p/q/d functions as callbacks only by example; sammon and isoMDS beyond acceptance of the matrix.

## Output of evidence.mjs
```

# C1 BMI as I(w/h^2), baseline BMI as covariate
  new ERROR the outcome model has the term 'I(w0/h^2)' besides 'I(w/h^2)': the coefficient of 'I(w/h^2)', which sobelTest takes for its effect, is then 
  mid -0.21699124876854628
  old -0.21699124876854628

# C1 the same with the two ratios as columns
  new -0.21699124876854628
  mid -0.21699124876854628
  old -0.21699124876854628

# C1b change score, covariate log(w0)*g
  new ERROR the outcome model has the term 'log(w0):g' besides 'I(w - w0)': the coefficient of 'I(w - w0)', which sobelTest takes for its effect, is the
  mid -1.1579311528001446
  old -1.1579311528001446

# C1b columns
  new -1.1579311528001446
  mid -1.1579311528001446
  old -1.1579311528001446

# C2 powerPropTest p2 {"n":1000000,"p1":0.00001,"power":0.5}
  new 0.000002947544028739475 power 0.5 
  mid 0.00001 power 0.024999999999999984 
  old 0.00001 power 0.024999999999999984 

# C2 powerPropTest p2 {"n":10000000,"p1":0.0001,"power":0.8}
  new 0.00011292694815275909 power 0.8000000000000014 
  mid 0.00019702054537259616 power 1 
  old 0.00019702054537259616 power 1 

# C2 powerPropTest p2 {"n":1000000,"p1":0.0001,"power":0.2}
  new 0.00008479790353214425 power 0.2 
  mid 0.0001 power 0.024999999999999984 
  old 0.0001 power 0.024999999999999984 

# C2 powerPropTest p2 {"n":100000,"p1":0.001,"power":0.2}
  new 0.0011644424118865372 power 0.19999999999999996 
  mid 0.0011861003068821072 power 0.2417738974944021 
  old 0.0011861003068821072 power 0.2417738974944021 

# C2 powerPropTest p2 {"n":1000000,"p1":0.001,"power":0.5}
  new 0.0010895461854596067 power 0.4999999999999993 
  mid 0.0010898453740068963 power 0.5025563826156103 
  old 0.0010898453740068963 power 0.5025563826156103 
  in [p1,1]: 0.00002089383058453704 0.00011292694815275906 0.00011645253664490838 0.0011644424118865372 0.0010895461854596067

# C2 p1, p2 = 1e-4, n 1e5, power .2 one-sided
  new 0.00013928962671941022 
  mid 0.0001 
  old 0.0001 
  in [0,p2] 0.00006716090668831286

# C5 simSlopes I(x - z)
  new ERROR the slope of 'I(x - z)' depends on 'x', 'z' itself through the term 'z': the model has no single slope
  mid ERROR Cannot read properties of undefined (reading '0')
  old [ 0.7832778147901398, 1.1591472351765488 ]

# C5 column
  new [ 0.7832778147901398, 1.1591472351765488 ]
  mid [ 0.7832778147901398, 1.1591472351765488 ]
  old [ 0.7832778147901398, 1.1591472351765488 ]

# C6 mapValues(frdAllPairsConoverTest)
  new ERROR frdAllPairsConoverTest: options or groups must be an array or an object, not the string "a"
  mid ERROR frdAllPairsConoverTest: options or groups must be an array or an object, not the string "a"
  old [[0.8106963057413731,null],[0.4328056826731474,0.8106963057413731]]

# C6 map index
  new method,statistic,pValue,rowNames,colNames,pAdjustMethod,warnings,dataUsage,dist,parameter
  mid method,statistic,pValue,rowNames,colNames,pAdjustMethod,warnings,dataUsage,dist,parameter
  old method,statistic,pValue,rowNames,colNames,pAdjustMethod,warnings,dataUsage,dist,parameter

# C7 fromRows ["",NaN]
  new ERROR column 'a' mixes string and number values
  mid ERROR column 'a' mixes string and number values
  old ERROR column 'a' mixes string and number values

# rank naLast false
  new [ 2, 3, 1 ]
  mid [ 2, 3, 1 ]
  old [ 2, 3, 1 ]

# sameAsLevel B
  new [ 0.1748475445706275, 0.1748475445706275 ]
  mid ERROR the mediator model's response must be 'factor(B)1'
  old [ 0.1748475445706275, 0.1748475445706275 ]

# C3 ckmeans range, weights 0
  new 3,2,1,3,3,1,1 bic -8.16,6.51,200.74,190.59
  mid 3,2,1,3,3,1,1 bic -8.16,6.51,200.74,190.59,NaN
  old 3,2,1,3,3,1,1 bic -8.04,7.20,201.59,198.72,NaN

# C3 rows of weight 0 removed
  new 2,1,1,2,1 bic -8.16,6.51,0.73,-9.43
  mid 2,1,1,2,1 bic -8.16,6.51,0.73,-9.43
  old 2,1,1,2,1 bic -8.16,6.51,0.73,-9.43

# C4 sammon matrix
  new 0.03895478192107608
  mid ERROR dissimilarity matrix diagonal must be zero
  old ERROR dissimilarity matrix diagonal must be zero

# C4 sammon table
  new ERROR dissimilarity matrix must be finite and symmetric
  mid ERROR dissimilarity matrix diagonal must be zero
  old ERROR dissimilarity matrix diagonal must be zero

# C4 isoMDS table
  new 0
  mid ERROR dissimilarity matrix must be symmetric
  old ERROR invalid dissimilarity object

# C8 ties and weight 0, order 1/2
  new [ '1,1,1,2,2', '1,1,2,2,2' ]
  mid [ '1,1,1,2,2', '1,1,2,2,2' ]
  old [ '1,1,1,2,2', '1,1,2,2,2' ]

# C9 pf(1-4.4e-13,1e36,1e25) (normal 0.16260)
  new 0.16257907464659854
  mid 0.16259997478118082
  old 0.16259997478118082

# C9 pf(1+1e-15,1e40,1e30) (normal .78379)
  new 0.7870221846336395
  mid 0.7837867678452195
  old 0.7837867678452195

# C10 qf(.5,1e30,1e25) and its pf
  new [ 1.0000000000054574, 1 ]
  mid [ 1.0000000000054574, 1 ]
  old [ 1.0000000000054574, 1 ]

# C11 pnorm(1,5,[1,2])
  new 0.8413447460685429
  mid 0.8413447460685429
  old 0.8413447460685429
```
