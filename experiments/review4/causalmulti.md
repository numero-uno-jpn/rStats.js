# causalmulti: review of the 1.49.2 changes

Every hunk of diff/causalmulti.diff was read. Scripts are in this folder (u.mjs = helper, N = new, O = old); run with `fnm exec --using=v24.19.0 -- node x.mjs`.

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| C1 | src/causal/moderation.ts:175 | simSlopes, johnsonNeyman: a factor, string or boolean predictor (`pred: "Trtreated"`, `"XbTRUE"`, `"factor(X)1"`) is now "the model has no coefficients"; 1.49.1 was right | confirmed | medium | new |
| C2 | src/causal/moderation.ts:195 | simSlopes: `pred: "log(M)"`, `"scale(X)"`, `"I(X - 5)"` is now an internal TypeError; 1.49.1 was right | confirmed | medium | new |
| C3 | src/causal/mediationProcedures.ts (checkEffects) | sobelTest: the interaction check misses a mediator (or treatment) named by a call: `Y ~ X * log(M)`, `Y ~ scale(X) * scale(M)` still return the effect at X = 0 without a word | confirmed | high | incomplete |
| C4 | src/causal/mediationProcedures.ts (checkResponse) | sobelTest: mediator `"factor(M)1"` with the model `M ~ X` is refused ("response must be 'factor(M)1'"); 1.49.1 was right | confirmed | medium | new |
| C5 | src/multivariate/ckmeans.ts (bic) | `estimateK: "BIC 3.4.12"` with weights of 0: BIC Infinity, one cluster per value chosen; weights of 0 still count | confirmed | medium | incomplete |
| C6 | src/causal/mediationProcedures.ts (alone) | sobelTest: `Y ~ X + M + I(M^2)` accepted; the result depends on the origin of M | confirmed | medium | incomplete |
| C7 | src/multivariate/naiveBayes.ts (naiveBayesPredict) | the logarithm is used only for a density of exactly 0; a subnormal one (about 38.5 sd) is up to 25 % off and depends on the unit | confirmed | low | incomplete |
| C8 | src/multivariate/isoMDS.ts (readD) | "must be symmetric" is an exact comparison: a hand-made cosine matrix that differs in the last bit is refused | confirmed | low | incomplete (1.49.1 refused every matrix) |
| C9 | src/multivariate/ckmeans.ts (bic) | default BIC: weights {0, 2} still choose another k than without the zero rows (equal weights are "no weights" only when no 0 is among them) | confirmed | low | incomplete |
| C10 | src/multivariate/ckmeans.ts (prefixSums) | not the optimal partition with two or more far values, or groups far apart on both sides | confirmed | low | incomplete |
| C11 | src/optim/nlminb.ts | `par` can lie one unit in the last place outside `lower`/`upper` (without `scale`) | confirmed | low | older |

## Evidence

Data of C1 to C4 and C6 are built in last.mjs and fin.mjs.

C1 (last.mjs). Tr = "treated"/"control", X = the same as 1/0, `modxValues: [4,5,6]`.
`simSlopes(lm("Y ~ X*W",d),d,{pred:"X",modx:"W",...})` : 2.27367, 2.36587, 2.45807 in both versions.
`simSlopes(lm("Y ~ Tr*W",d),d,{pred:"Trtreated",modx:"W",...})` : 1.49.1 gives the same three numbers; 1.49.2 RangeError "the model has no coefficients 'Trtreated' and 'Trtreated:W'". johnsonNeyman the same (1.49.1 bounds -3.9028, 35.2186). `pred: "Tr"` is an error too, so no spelling is left. Right value: treatment contrasts make the column of Tr the column X, the same model. mod1.mjs shows it for a boolean ("XbTRUE") and "factor(X01)1". Cause: `find` demands `part.factor === undefined`. Not in new-changes.md.

C2 (last.mjs, mod1.mjs). `simSlopes(lm("Y ~ log(M)*W",d),d,{pred:"log(M)",modx:"W",...})`: 1.49.2 "TypeError: Cannot read properties of undefined (reading '0')" (`data[pred]` where pred is no column); 1.49.1 2.95521, 3.59371, 4.23220 = what both versions give for the column lM = log(M).

C3 (last.mjs). A = lm("log(M) ~ X"), B = lm("Y ~ X * log(M)").
`sobelTest(A,B,{treat:"X",mediator:"log(M)"}).ab` = 0.23327, no warning, in both versions. With the column lM = log(M) (the same model) 1.49.2 gives the intended error "the outcome model has an interaction". The indirect effect is a (b + b3 x) = 0.3374 * 0.6913 = 0.233 at X = 0 and 0.3374 * (0.6913 + 0.7634) = 0.491 at X = 1; mediate gives 0.235 and 0.490. Cause: `reads` holds the columns of the data ("M"), `variableOf` returns the call ("log(M)"), so `reads.includes` is never true. The same with `scale(X) * scale(M)` (med2.mjs: ab 1.41397, no error). mediationMonteCarlo is saved for `X * log(M)` only because the plain X is in the interaction.

C4 (fin.mjs). M 0/1. `sobelTest(glm("M ~ X",d,{family:"binomial"}), lm("Y ~ X + factor(M)",d), {treat:"X",mediator:"factor(M)1"})`: 1.49.2 RangeError "the mediator model's response must be 'factor(M)1'"; 1.49.1 ab 1.55248, equal to `Y ~ X + M` with mediator "M" in both versions (the column factor(M)1 is M).

C5 (ck2.mjs). `ckmeans([7,2,6,0,5,7,4,9,2,7,7,6,0,4,3,8,2,7,7,2,0,7,2],[1,9],{y:[0,0,0,1,0,1,0,1,0,0,3,2,2,0,2,0,2,0,2,0,1,0,1],estimateK:"BIC 3.4.12"})`: 9 clusters, BIC of k = 9 Infinity. Without the rows of weight 0: 2 clusters (1.3333, 7), BIC -88.70. The value should be the latter: new-changes.md says that values of weight 0 "no longer count". Over 477 random integer samples with half of the weights 0, k differs in 181 (1.49.1: 229); with the default "BIC" in 3 (179). Cause: k is limited by the distinct values, not by those of positive weight, and a cluster of weight 0 has the density 1 / (n (b - a)), or no terms.

C6 (last.mjs). `sobelTest(lm("M ~ X"), lm("Y ~ X + M + I(M^2)"), {treat:"X",mediator:"M"}).ab` = 0.1236; with M + 100 in both models -6.27. The models are the same up to the origin, so an effect must not change. checkEffects refuses only terms that read a second variable. The same for log(M) beside M, and I(X^2) beside a numeric X.

C7 (nb.mjs). Classes a: x = -1, 0, 1; b: -0.9, 0.1, 1.1 (both sd 1). `naiveBayesPredict(fit,{x:[38.55]},{type:"raw"})`: P(a) = 0.025974; exact 1 / (1 + exp(-(38.45^2 - 38.55^2)/2)) = 0.020836. All x times 1e6: 0.020836. Cause: `p === 0` instead of p below 2^-1022.

C8 (mv2.mjs, "cos"). `isoMDS(c2)` with c2[a][b] = 1 - sum(a b)/|a|/|b|: "dissimilarity matrix must be symmetric"; `isoMDS(asDist(c2))` gives stress 7.796. The two triangles differ only by the order of the two divisions.

C9 (ck2.mjs). `ckmeans([5,9,8,8,4,1,8,5,1,3,0],[1,9],{y:[0,2,0,0,2,0,2,0,0,0,2]})`: 2 clusters (2, 8.5); without the zero rows 1 cluster (5.25).

C10 (ck.mjs, brute-force dynamic programme with sums centred in each cluster). `ckmeans([-1e9,1e9,9.2,46.9,6.4,69.6,33.8,57.3,36.3],4,{y:[3,1,1,2,2,2,1,3,2]})`: within sum of squares 1713.46, the best is 1577.69. Three groups at -1e8, 0, 1e8 with unit spread: 43 of 150 samples not optimal. 1.49.1 is the same in these.

C11 (op5.mjs). lower -10.804509767331183, par -10.804509767331185: 2e-15 below the bound, in about 0.4 % of random bounded quadratics; the same in 1.49.1. An objective with log(x - lower) would be NaN there.

Judgement, no fault claimed: naiveBayes with a predictor constant in one class (sd 0, replaced by 0.001) now gives that class posterior 0 for any other value (0.0274 before, mv.mjs "sd0"); this follows the documented change, but the 0.001 is in the unit of the variable.

## Tested without finding a fault

- mediate: X*M against I(X*M), log(C) against its column, poly raw / orthogonal / I(M^2), scale(M), factor levels "2" beside a variable G2, sum, helmert and given levels, intercept: false, missing rows against removed rows, covariates inside a call, logistic outcome; quasi-Bayesian and bootstrap (med1.mjs, med2.mjs).
- moderatedMediation: boolean, "0"/"1" and sum contrasts against 0/1, HC3, aliased columns, weight 0 against removed rows.
- simSlopes with plain numeric pred: 17 formulas against differences of predict() (equal but for sum contrasts of a factor, held at the mean of the levels as documented); weights of 0; G "2" against G2.
- match: 2976 random sets with ties, ATT/ATC/ATE, M 1 and 2, calipers: decimals equal to integers, units 1e-6, +2000, sign (1.49.1 differed in 100).
- balTab, weightit, trimWeights, weightSummary, tableOneSmd: equal to 1.49.1 on ordinary data; weights times 1e±170, typed arrays, row order, blanks.
- ckmeans with one far value; classIntervals 10 styles against 1.49.1, fixed breaks, blanks, infinite values, dpih; mjca row distances and inertias (sums, norms, twin of a supplementary variable); caCoord; kmeans; dist; manova with blanks; lda (units, +45000, blank label, CV, named newdata).
- qr (6000 random, near-dependent columns), eigen (ordinary matrices keep their bits, tiny scales), determinant (499 at extreme scales), kappa, chol pivot, prcomp, svd use.
- nlminb, nlm, optim BFGS/CG: about 5000 regressions and 40000 bounded quadratics; no result worse than 1.49.1, many better; CG value = f(par) (it was not in 1213 of 1500); objectives with a NaN domain.
- splinefun monoH.FC: 15000 monotone samples stay monotone; polyroot 3000; grad; barylag.

## Not reached

- mediate with bca intervals and robustSE together with calls; probit mediators.
- weightit links other than logit; balTab with string or boolean treatment levels.
- cancor, cmdscale, sammon, princomp, varimax, promax, expm, ode, integrate and approx: their hunks hold only the generated option checks or copies of arguments; read, not run (cmdscale and sammon ran once).
- Exact strata and units: match has no such option.
