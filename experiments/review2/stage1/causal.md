# Causal inference review (lib/src/causal)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| C1 | mediate.ts:200-206 (rowsWith) | mediate / moderatedMediation("mediate"): I(), and other derived terms of the treatment or mediator, stay at their observed values | confirmed | high |
| C2 | mediate.ts:165 | offset() written in the formula passes the "no offsets" guard and is left out of the predictions | confirmed | high |
| C3 | mediate.ts:433-446 | boot: true with any transformed term (exp(C), log(C), I(), offset()) crashes with a TypeError | confirmed | medium |
| C4 | mediationProcedures.ts:376, 401-432 | method "monteCarlo" accepts logistic models and returns link-scale products, no error or warning | confirmed | medium |
| C5 | mediationProcedures.ts:413-420 | monteCarlo ignores a treatment x mediator interaction in ACME and ADE, silently | confirmed | medium |
| C6 | balance.ts:322-326 | tableOneSmd: a NaN/null group is an error unless levels.group is given, although missing values are documented as left out | confirmed | low |
| S1 | moderation.ts:148-175 | simSlopes/johnsonNeyman: other interactions with pred (X:C, X:W:C) are evaluated at C = 0; interactions centres non-focal predictors by default | suspected | medium |
| S2 | moderation.ts:163, 278 | "mean-plus-minus" is unweighted for a weighted lm; interactions probably uses the weighted mean/SD | suspected | low |

## C1
p3.mjs: n = 100, m = lm("M ~ X + W"), y = lm("Y ~ X + M + I(M^2) + W"), mediate(..., sims 2000).
- Output: d0 = d1 = 1.43.
- Expected about 3.16: mean over units of b_M (M1 - M0) + b_M2 (M1^2 - M0^2). 1.43 is only the linear part.
- p1.mjs: y = Y ~ X + M + I(X*M) + C gives d0 = d1 = 2.909, z0 = -1.176. The identical model Y ~ X*M + C gives d0 = 2.908, d1 = 3.918, z0 = -0.112. INT is also false for I(X*M).
- I(M^2) gives exactly the numbers of a precomputed column M2, which mediate cannot know to update.
- Cause: rowsWith replaces only the frame variable with the given index; "I(M^2)" is a separate, already evaluated variable. poly(M,2) and log(M) instead error "'M' is not a variable of the outcome model" (wrong error).

## C2
p6.mjs: mediate(lm("M ~ X + offset(X)", d), lm("Y ~ X + M", d), d, {treat:"X", mediator:"M", sims:2000}).
- Output: d0 = 1.072, tau = 1.002. With "M ~ X": d0 = 2.289, tau = 2.220.
- Expected: equal. It is the same model (slope 0.88 + offset 1 = 1.88).
- p2.mjs, logit outcome, K = 100 constant: "M ~ X + offset(K)" or "Y ~ X + M + offset(K)" gives d0 of 2e-20 / 1e-43 instead of 0.233.
- Cause: the guard looks only at options.offset. design().offset is never added in mediatorRows / outcomeMeans. D0752 says offsets are not supported, so an error is due.

## C3
mediate(lm("M ~ X + exp(C)", d), lm("Y ~ X + M + exp(C)", d), d, {treat:"X", mediator:"M", boot:true, sims:50})
- Output: TypeError "Cannot read properties of undefined (reading '20')".
- Expected: a result, as boot: false gives, or a clear error.
- Cause: the resample is built from data[v] for every terms.variables entry, including "exp(C)", which is not a column.

## C4
p2.mjs: moderatedMediation(lm("M ~ X*W"), glm("Y ~ X*W + M*W", binomial), d, {..., method:"monteCarlo"})
- Output: indirectLow 1.003, warnings [].
- The outcome is binary and the mean ACME on the probability scale is about 0.23, so 1.0 is a log-odds product, not an effect on the outcome.
- Expected: an error. The docstring says "monteCarlo" is for linear models; isLinearFit is used only to choose the default.

## C5
p3.mjs: m = lm("M ~ X*W"), y = lm("Y ~ X*M + M*W + X*W"), wLow 0, wHigh 1.
- monteCarlo: indirectLow 1.69, directLow 8.97, totalLow 10.66.
- method "mediate" on the same models: 2.72, 11.65, 14.37.
- Expected: ACME average = a (b_M + b_XM (t0+t1)/2); ADE includes b_XM E[M]. The code uses only the terms with W.
- The formula is documented, but the interaction is neither rejected nor warned about. sobelTest and mediationMonteCarlo likewise use the main coefficient only (p2: sobelTest accepts Y ~ X*M).

## C6
tableOneSmd([1,2,3,4,5,6], [0,0,0,1,1,NaN])
- Output: "'group' must have exactly two levels".
- Expected: the unit left out, as happens with levels.group given.
- Cause: the NaN filter applies only when options.levels.group is defined.

## S1 (run, expectation from the package's help, not confirmed)
p3.mjs: simSlopes(lm("Y ~ X*W + X*C")) gives 2.01, 6.36, 10.72. With C shifted by -5 it gives 10.29, 14.64, 18.99. interactions' default centered = "all" would make the two equal. differences-from-r.md says nothing about it.

## Minor observations (not counted)
- balTab accepts negative weights and returns numbers.
- balTab silently ignores a levels key that names no covariate.
- moderatedMediation("monteCarlo") with a moderator in neither model returns index 0.
- mediate with treatValue == controlValue fails with "missing values and NaN's not allowed if 'na.rm' is FALSE" (from the 0/0 proportion).

## Checked and found consistent
- match against a brute-force version: 400 random data sets, ATT/ATC/ATE, M 1-2, with and without caliper, and weight balance of pairs: 0 mismatches.
- weightit: all methods, estimands and cbps links: exact balance (cbps, ipt, ebal, ATO), group weight sums, age x 1e200 (same weights), age x 1e-6 + 1e8 (differences consistent with input rounding), separation warnings.
- trimWeights and weightSummary; mediate with factor covariates and missing values (NaN rows omitted).

## Coverage
- Read completely: weightit.ts, balance.ts, match.ts, moderation.ts, mediate.ts, mediationProcedures.ts, scale.ts.
- Run: weightit, trimWeights, weightSummary, balTab, tableOneSmd, match, matchWeights, mediate, sobelTest, moderatedMediation, simSlopes. mediationMonteCarlo and johnsonNeyman were read but not probed directly.
- Not covered: the doc-comment examples; comparison with R; "subset" (lm has no such option). Helpers were opened only for design/rowsOf.
- Scripts: p1.mjs to p6.mjs in this folder.

Confirmed: high 2, medium 3, low 1.
