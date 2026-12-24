# survmixed: review of the second round (1.49.2)

Run every script here as `./run.sh <seconds> <script> <args>` (the alarm ends the node process).

| id | file:line | what | status | severity | new / incomplete / older |
|---|---|---|---|---|---|
| S1 | emmGrid.ts nullBasisOf (339) / coxModel (266, `constant`) | emmeans of a coxph fit with an aliased covariate and a calendar year + its square: all means NaN, no warning; 1.49.1 gave them | confirmed | medium | new in 1.49.2 for coxph (old right, mid wrong too); older for lm, glm, lmer |
| S2 | coxme.ts (fixed effects; no designBasis) | (year + I(year^2)) * f does not end (> 58 s) at calendar years 2004-2008, or at 20000 / 45000 +-6; milder cases slow and SEs up to 0.6 % off | confirmed | medium | incomplete repair (the sibling of coxph's basis); the hang is in old and mid too |
| S3 | glmer.ts vcov -> emmeans, glmerAnova, glmerPredict | x + I(x^2) far from 0, not far enough for the rank drop: SEs of emmeans/predictions and the sequential F of x^2 off by up to 1.3 %, no warning; coefficients and contrasts right | confirmed | low | incomplete (old: error "did not converge") |
| S4 | lmer.ts 860-907 | the lower of two minima still depends on the unit of x for (x|g) + (x|h) on 12 rows: REMLcrit 27.431 for x, 15.948 (after the exact change) for 1000 x | confirmed | low | incomplete; same in old and mid |
| S5 | mixedConfint.ts profileLimit | profile interval of x in a singular (x|g) fit: upper limit NaN (with the warning "NAs detected in profiling") though the limit exists, between 0.3 and 0.4 | confirmed | low | older (same in old, mid) |
| S6 | coxph.ts 1910-1945 | separated data, (x + I(x^2)) * f with x + 45000: coefficients -1.8e11, one NaN, Wald 1.3e23 and no warning; at 0, 60, 2000 the warning is given | confirmed, about 1 in 250 separated sets | low | new for this input (old warned here); in total rarer than in old (1 against 18 of 250) |
| S7 | coxZph.ts 480 | transform "km" when the first event has one subject at risk (left truncation): the transform is constant at all later events, so the statistic is 0/0; the result is 0, rounding noise (chisq 0.31, p 0.57) or "information is singular", by the origin of x | confirmed | low | older; the message can appear for x + 45000 where mid gave p = 1 |

## Evidence

**S1** `./run.sh 30 f1.mjs`; counts `./run.sh 58 f4.mjs` (20 random sets), `t3.mjs` (39 sets).
year 2000-2019, birth 1930-1969, age = year - birth, f of 2 levels, n = 60; `emmSummary(emmeans(coxph("Surv(t,st) ~ f+year+I(year^2)+age+birth", D), "f"))`:
new and mid emmean [NaN, NaN]; old [16036.6766, 16036.8202], SE [18656.5007, 18656.5445].
Right: birth = year - age is exactly aliased, and the grid's row (the means of year, age, birth) satisfies the same relation, so the mean is estimable; the same model without `birth` gives 16036.6766 and 16036.8202 in all three versions. new: NaN in 19 of 20 and 39 of 39 sets; old: 0. Contrasts are not affected here, but with `x + I(x^2) + I((x-3)^2)` at x + 2000 contrasts over x are NaN too (`t2.mjs`; for that formula old also fails at some origins).
Cause: the null vector is computed from X'X (the condition squared), its error exceeds the 1e-8 of notEstimable; the added constant column brought coxph there.

**S2** `W=5 ./run.sh 58 cy3.mjs new "(year+I(year^2))*f" "(1|g)" 0,2010` (n = 120, 12 groups, years 2004-2008 there: 2010 + (-6..-2)): at 0 102 ms, loglik -363.0733; at 2010 not finished after 58 s. `./run.sh 58 cy.mjs new "(year+I(year^2))*f" "(1|g)" 45000`: not finished after 58 s (old: not after 20 s); 0 and 2000: 0.1 s. `V=1 AS=2000 ./run.sh 35 ce.mjs 4 1 40000`: (x+I(x^2))*f + (1+x|g), x of SD 2 at 2000, not finished in new, mid, old.
Before it hangs: `W=7 ./run.sh 15 cy3.mjs new "year+I(year^2)+I(year^3)" "(1|g)" 0,2010`: 7 s for 0.1 s, SE of a contrast 0.40525 for 0.40757 (the model is the same: loglik equal to 1e-4). coxph fits the same designs exactly.
Not affected: year + I(year^2) alone up to 45000 +-1.5, year * f, year * z, random slopes (1 + year | g).

**S3** `./run.sh 58 gm2.mjs 5 1 40000` (Gamma, x + I(x^2) + (x|g), SD of x 0.5, at 2000): SE of a mean 0.15945 for 0.15744, F of x^2 0.42493 for 0.43078, coefficient and its SE right. `./run.sh 58 g6.mjs`: x at 20000 +-15, F 6.3119 for 6.2935, SE 0.18199 for 0.18213. Right: the value at origin 0, as the model is the same (logLik equal to 5 decimals). Farther away the column x^2 is dropped with the message, as lme4.

**S4** `SEEDS=334 ./run.sh 58 lm2.mjs`: y ~ offset(o) + x * z + (x|g) + (x|h), REML, 12 rows. Own dense evaluation of the REML criterion (log|V| + log|X'V^-1 X| + (n-p) log rss) at the two reported thetas: 27.43143 and 15.94755, equal to the reported ones. So the fit in x stops at the higher minimum, and `every` (the bases) does not find the lower one either. Nearly saturated data. For seed 1080 (12 rows, x * f + (x|g) + (1|g:h)) 23.594 at x, 22.389 at x + 10 and x / 1000; old: an error for x.

**S5** `LIB=new AA=0 PARM=x,.sig02 ./run.sh 35 prof3.mjs 1`: x -0.0296589, NaN. `./run.sh 30 pv2.mjs`: independent ML profile (dense likelihood, 10 random starts): deviance rise 3.84146 at -0.0296589 (the lower limit is right), 2.680 at 0.3, 6.370 at 0.4, rising steadily to 24 at 1.5: the upper limit is where it is 3.8415, between 0.3 and 0.4.

**S6** `./run.sh 58 t2.mjs` (last block), counts `sep.mjs`. Right: the log likelihood is the one at origin 0 to 5e-5, where variables 3 and 4 are infinite and the warning is given.

**S7** `./run.sh 50 f3.mjs`, `./run.sh 58 ms.mjs` (last lines), `./run.sh 30 t134.mjs`. The Schoenfeld residual of an event with one subject at risk is 0, and the transform is constant at all other events: there is no information about a slope.

## Tested without a fault (new against origin 0, tolerance 1e-5 to 1e-4 unless said)

- coxph on ordinary data (cox1.mjs, cox2.mjs; about 1000 random sets; right-censored and start-stop, efron, breslow, exact, strata and strata interactions, factors, offsets, weights, robust and cluster): log likelihoods, score, Wald, robust score, linear predictors, top coefficient, SE, z, all residual types, coxZph (highest term and global), concordance, survfit with newdata (surv, SE, limits), emmeans contrasts, emtrends, for + 60, + 2000, + 45000, x 1000, / 1000 + 45. The change to the basis makes no jump (shifts of 4 to 80 SD, tolerance 1e-6, 250 sets). Cubic terms at 45000 +-0.5 lose digits in x^3 itself.
- tt(), frailty (gamma, gaussian, theta, df, sparse or not; only the df of the likelihood-ratio test depends on the origin, by its definition), init, iter.max 0 and 1, duplicated rows against weight 2, row order, exact aliases, factor level "".
- survreg, tobit, crr (cov2 with tf, cengroup, predictCrr), clogit (exact, breslow), and near collinearity around 0 (coll.mjs, 150 sets, new = old in every field).
- "", null, NaN, undefined in time, start, status, x, cluster, weights, id, strata of coxph, survfit, survreg, coxme, frailty, coxZph, clogit, survSplit, tmerge (all four operations), lmer, glmer: the row is as removed. The order of collapse: true.
- lmer (lm1.mjs, lm1s.mjs): REMLcrit and ML deviance against my own dense likelihood minimised from 8 random starts: equal in 220 sets of 16-40 rows with nested, crossed, several terms, weights, offsets; unit and origin the same in 190 more. On 260 sets of 12-24 rows only nearly saturated fits differ (S4).
- lmer consumers (lm3.mjs): summary df (Satterthwaite, Kenward-Roger), Anova I, II, III, emmeans in both df modes, emtrends, Wald limits, predictions with SE, simulateLmer (useU, and newdata), ranova. The old REML/ML rank drop of x^2 at 2000 and beyond stays (with the message, as lme4).
- Type III hunk (t3a.mjs, t3b.mjs; about 2500 sets): the F are the same for units 1e-6 to 1e6, equal to old wherever no covariate is constant in a level.
- confint by profile: on one set where new and old differ, new is right (own profile: rise 3.84149 at new's sigma 0.502254, 2.874 at old's 0.519841); same limits at 0 and + 2000 in 3 sets, 0 and + 20 in one.
- glmer (45 sets binomial, poisson, Gamma log; 56 Gamma, 43 binomial small sets): same log likelihood in all units and origins (old: 8 of 60 Gamma sets not).
- coxme below and from 50 groups, sparse and exact, (1+x|g), (1+x+z|g), (0+x+z|g), two terms: same at every origin; sparse close to exact.

## Not reached

- clogit's and crr's behaviour for exact aliases far from 0; survfitCoxph with id; survreg with interval data far from 0 (only near collinearity around 0); emmeans of tobit/survreg (not supported by the library).
- coxZph's per-term rows of lower-order terms (they depend on the origin by definition; not compared with an own computation).
- The variances of ranef; confint profile for glmer and for two random terms at far origins (over 30 s a fit); lmerStep, lsMeans and the pushAll changes with very long vectors.
- No independent evaluation of glmer's and coxme's likelihoods (only invariance and old/mid).
