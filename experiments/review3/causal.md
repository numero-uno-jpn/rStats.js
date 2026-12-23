# causal: third reading of 1.49.2

D = generated data of u.mjs, `data()` (n = 60, X 0/1, W ~ N(3,1), Z ~ N(5,1), C ~ N(0,1), M, Y, B). Scripts t1..t7.mjs.

| id | place | fault | state | severity | age |
|---|---|---|---|---|---|
| C1 | moderation.ts:223 heldAt | the column of a factor's level (`G2`) is taken for a numeric data column of the same name: slope -42.6 for 3.23 | confirmed | high (needs a name clash) | NEW in 1.49.2 |
| C2 | mediationProcedures.ts:101 checkNoInteraction | sobelTest / mediationMonteCarlo with X:Z in the mediator model, M:W or X:Z in the outcome model: the effect at Z = 0; sign and p depend on Z's origin; no error (only X:M is refused) | confirmed | high | older; missed sibling of the 1.49.2 fix |
| C3 | moderation.ts:180 parts | simSlopes / johnsonNeyman: I(X*Z), I(X*W^2), I(X^2) are left out of the slope without a word | confirmed | high | older; missed sibling of the 1.49.2 fix |
| C4 | mediationProcedures.ts:363 indicatorName | moderatedMediation monteCarlo: "0"/"1" strings with contr.sum or contr.helmert: `W1` is not the indicator of "1"; low and high exchanged, sign of the index reversed | confirmed | medium | changed in 1.49.2 (before: index 0, also wrong) |
| C5 | moderation.ts:249 jn | modrange and allSig count rows of weight 0 | confirmed | medium | older |
| C6 | moderation.ts:169 | binomial fit by cbind(s, f): moderator mean and SD unweighted; the same model as proportion + weights gives other default values | confirmed | low | difference new (1.49.2 weights the other form) |
| C7 | mediate.ts:528 INT | INT false for I(X*M), which is an interaction and which 1.49.2 now evaluates as one | confirmed | low | older |
| C8 | mediationProcedures.ts coefficient | sobelTest, mediationMonteCarlo, moderatedMediation(monteCarlo) do not check that the mediator model's response is the mediator (mediate does) | confirmed (first and third run) | low | older |
| C9 | moderation.ts:180 | a factor level holding ":" ("9:00") that interacts with the predictor: an error; 1.49.1 does not have this code | confirmed (error) | low | NEW |
| C10 | mediate.ts rowsWith | log(M), sqrt(M) with a normal mediator model: simulated M below 0, error text "missing values and NaN's not allowed if 'na.rm' is FALSE" does not name the cause | confirmed | low | NEW (1.49.1: another error) |

## Evidence
C1 (t4, t6): `d = {...D, G: strings "1","2","3" by i%3, G2: Z*10}`; `simSlopes(lm("Y~X*W+X*G",d),d,{pred:"X",modx:"W"}).estimate[1]`: new -42.62, 1.49.1 3.2337, new without the unused column G2 3.2337. A column that is not in the model cannot change the slope. Documented rule: a factor is held at its reference level (0 for column G2). Cure: look at the factors (xlevels) before `data[part]`.

C2 (t1, t6): `sobelTest(lm("M~X*Z"), lm("Y~X+M+Z"), {treat:"X",mediator:"M"})`: ab -0.607, p 0.68; with Z - 5: ab 1.867, p 3e-6. The same model (a reparametrisation, equal fitted values), so the test must not differ. mediate on the same fits: 1.727 [1.02, 2.51], p 0 in either origin. `Y~X+M*W`: 1.112 (p 0.027) against 1.409 (p 2e-5) with W - 3. mediationMonteCarlo: 1.112 [0.21, 2.24] against 1.409 [0.80, 2.12]; direct effect with `Y~X*Z+M`: 0.780 [-1.84, 3.39] against 1.647 [0.91, 2.38]. By the reason 1.49.2 gives for X:M ("the effect at 0 only") these should be refused too (I(X*Z) as well: same numbers). moderatedMediation refuses X:Z.

C3 (t1, t6, t7): `lm("Y~X*W+Z+X:Z")` 3.1535, the same model written `lm("Y~X*W+Z+I(X*Z)")` 0.6142 (Z + 100: -53.39). `lm("Y~X*W+I(W^2)+I(X*W^2)")` at W = 3: 1.0168; derivative from its coefficients b_X + 3 b_XW + 9 b_XW2 = 2.8010. With I(X^2): the slope at X = 0 (-0.600, p 0.72; X centred 0.860, p 0.0008). X:I(W^2) is an error, so only the I() of the predictor passes. (termVariables/columnsOf, used by sobelTest, finds these.) What interactions gives was not run.

C4 (t3, t4): W = "0"/"1", `contrasts:{W:"contr.sum"}`: indirectLow 1.574, indirectHigh 1.383, index -0.191. W as numbers, booleans, or strings with the default contrasts: 1.383, 1.774, 0.391. A contrast is a parametrisation: effects cannot depend on it. contr.sum's column W1 is +1 for "0" and -1 for "1". contr.helmert: 1.574, 1.774, 0.200. The same for X: 1.383 becomes -0.691.

C5 (t6): W[0] = 1000 with weight 0: modrange [0.78, 1000], allSig false; row removed: [0.78, 5.80], true; bounds equal (0.432, 13.05). moderatedMediation leaves such rows out since 1.49.2.

C6 (t7): cbind(s,f)~X*W: values 2.007, 3.100, 4.192; p~X*W with weights n: 2.185, 3.185, 4.185; one row per trial: mean 3.185. Coefficients are equal, so the slopes at a given value are too.

C7: `mediate(lm("M~X"), lm("Y~X+M+I(X*M)"), ...).INT` false; d0 1.837 and d1 1.495 differ.

C8: sobelTest(lm("Z~X"), lm("Y~X+M"), mediator "M") gives -0.103; moderatedMediation(lm("Z~X*W"), ...) -0.186.

## Read and tested without a fault
All seven files and the whole diff were read.
- weightit: 4 methods, all estimands and links: exact balance of cbps/ipt/ebal, sums, invariance to unit (1e-6), origin (2000, 1e9), column order, row order; an outlier in row 1; separation and empty cells warn; stabilize.
- balTab against the definition (4 estimands, raw/std, weights × 1e-5, units); tableOneSmd (units, missing, level names, equal to balTab); weightSummary; trimWeights (at below and above 1, lower, NaN).
- match against brute force, 200 samples for each of 12 settings, and after a change of unit and origin.
- mediate: closed form with M^2 (1.757, exact 1.754), covariates option, origin and unit of covariates (bootstrap 1e-13; draws the same in distribution), treat coded 2020/2021, missing row = row removed, HC3 SE, poly, no intercept, rare factor levels, BCa.
- moderatedMediation: origin of W, number = boolean = "0"/"1", weight 0 = row removed, HC3, binary outcome by mediate.
- simSlopes: slopes and HC3 SEs equal a refit with centred covariates (lm, weighted, glm; three-way terms); bounds give p = 0.05; missing rows; unit and origin of W, Z, Y. With W near 1e6 and SD 1 the SEs lose digits (2.6e-5 relative); from 1e8 a clear error (aliased).
A two-level string covariate that loses a level in a bootstrap resample is an error (contrasts), not a wrong number.

## Not reached
Ties and random tie-breaking of match against a distribution; dataUsage; formatted output; typed-array and `levels` options beyond a few calls; probit mediator, binomial mediator models; weights against repeated rows except weight 0, equal trials (C6) and the SD rule of D1612; values against R (no R used).
