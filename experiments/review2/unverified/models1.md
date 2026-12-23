# Verification of what the earlier model reviewers had not verified

## Findings

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | src/models/lmerHypotheses.ts:362 (ginv of the uncentred X) | lmerAnova Type III (the default, and lmerStep) is silently wrong when a covariate's mean is large relative to its spread | confirmed | high |
| M2 | src/models/gee.ts:408, :488 | geeglm unstructured ignores `waves`: pairs are indexed by row position, so the result depends on row order within a cluster | confirmed | high |
| M3 | src/models/simulateFit.ts:145 | simulateGlm of a glmNb fit with theta = Infinity returns all NaN, no warning | confirmed | medium |
| M4 | src/models/gee.ts:1087-1097 | geeAnova of a fit whose response is coded by `levels` fails ("the response must be numeric") | confirmed | medium |
| M5 | src/models/aovTables.ts:390 | seContrast returns 0 for a response near 1e-200 (rss underflows to a finite 0) | confirmed | medium |
| M6 | lsMeans, lmerAnova (KR), ranova, glmerAnova (cause not traced) | at x or y scaled by 1e±200: NaN, or t = 0 / p = 1, with no warning | confirmed | medium |

### M1
    day = [0,1,2,3] x 6; x = day + 45000 (date serials); g = 6 groups of 4; f = p,q,r cycling
    y = 2 + 1.5*day + (i%3)*0.4 + [0,1,-1,.5,-.5,.2][group] + sin(7i)*0.6
    lmerAnova(lmer("y ~ x + f + (1|g)", d))       -> F_x = 393.31   (at x = day: 347.55)
    lmerAnova(..., {type:"II"})                   -> F_x = 347.55;  lmerSummary t_x^2 = 347.55
Expected 347.55: no interaction, so Type III F of x is t^2 and is invariant to a shift of x. Other data (96 rows, x in 0..3): F_x 73.0 at shift 0 and 2000, 1.39 at shift 20000, 79.6 at 45000; Kenward-Roger at shift 1e7: 89.7 -> 0.00003. With x*1e8 the F of the unrelated factor f is NaN. lmerStep reports the same wrong F (393.31). lm's Anova and clmAnova are not affected.
Cause: typeIII() takes ginv(xt.x); ginv drops singular values below sqrt(eps) x the largest, which the column (1, 45000 + t) crosses, so the hypothesis matrix is built from a rank-deficient inverse. Not in differences-from-r.md (D0384 deals with units in Types I and II only).

### M2
    u = rng(5) (MINSTD), z = normal; 60 clusters, waves 1,2,3,4 (odd c) or 1,3,4 (even c); y = x + 0.6a + z  (repro3.mjs)
    geeglm("y ~ x", D, {id:"id", waves:"t", corstr:"unstructured"})
      rows in wave order:  coef [-0.0022, 1.0082], alpha [.496 .363 .085 .341 .242 -.066], converged, no warning
      rows reversed within clusters: coef [-0.0582, 1.0035], alpha [.211 .345 .098 .482 .299 .213]
Expected identical: with waves given, the order of the rows carries no information, and alpha is per pair of occasions (exchangeable and ar1 are invariant here). In a balanced design reversed rows give the alphas in the reverse order; with a missing occasion the waves (1,3,4) are pooled as positions (1,2,3), sometimes running to the 0.99 clamp and non-convergence.
Cause: correlationMatrix and pairMoments use pairIndex(j, k, maxSize) of positions within the cluster; `waves` is used for ar1 only.

### M3
    nb = glmNb("y ~ x", {x:[1..8], y:[1,3,2,6,8,12,20,33]})   // theta = Infinity, "no overdispersion" warning
    simulateGlm(nb, {seed:1})[0]  -> [NaN x 8], warnings []
Expected Poisson draws (D1410/D1417: theta = Infinity is the Poisson fit). rnegbin(3, 5, Infinity) is NaN too.

### M4
    h = geeglm("y ~ x + t", {..., y: "yes"/"no"}, {id:"id", family:"binomial", levels:{y:["no","yes"]}}); geeAnova(h)
    -> Error: the response must be numeric
Cause: refitForAnova passes fit.model.data (the raw strings) without the `levels` option.

### M5
    y*1e-200, g three groups: seContrast(lm("y ~ g", d), [isA, isB]) -> 0; expected 0.755e-200 (y*1e200 gives 0.755e200; confint of the same fit is right).
Cause: residualSigma takes sqrt(fit.rss/df) whenever rss is finite, so an underflowed 0 never reaches the scaled branch.

### M6
96 rows, y ~ x + f + (1|g). x*1e-200: lsMeans stdError NaN, tValue 0, pValue 1. y*1e200: lsMeans stdError NaN, KR error "the matrix contains NaN or infinite values", ranova LRT NaN with pValue 0; y*1e-200: ranova pValue 1. x*1e+-200: glmerAnova F NaN. Satterthwaite F and ganova are right where not listed.

## Every entry of the coverage notes

| entry (note) | result |
|---|---|
| stepAIC, extractAIC (lm) | verified: formulas and exhaustive own search; 1e-14 |
| step with aliased columns, scale > 0 | verified against own search |
| aovSummary, proj, replications, confint, alias | verified against own least squares / counts; 1e-15 |
| seContrast | verified 1e-16; fault M5 at 1e-200 |
| huge/tiny scales (lm) | verified except M5 |
| poly against textbook basis | verified by own Gram-Schmidt, 2e-16 |
| thetaMd, thetaMm | verified: equations solved to 1e-14 |
| geePredict, geeSummary, geeVcov | verified against own GEE, 1e-13; M4 found in geeAnova |
| gee userdefined/fixed zcor, jackknife (jack, fij), robust/naive | verified against own GEE and brute deletion, 5e-14; weights 5e-16; M2 with waves |
| survey strata | nothing to verify (svyglm has no strata) |
| start values, separation (glm) | verified: same solution from 3 starts; a far start errors; warnings on separation |
| glmNb log-likelihood | verified by direct NB likelihood; gradient < 1e-8 |
| simulated draws | verified by 20000 draws (mean |z| < 2.7, var within 2%): lm weighted, gaussian, poisson, binomial; glmNb fault M3 |
| emm averaging weights, unbalanced (5 kinds) | verified by hand weights, 7e-16 |
| emm adjust / one-sided / equivalence / noninferiority p and CI | verified by formulas 2e-16; mvt by 2e5 simulations, 6e-4 |
| emm nesting, manova, coxme, emmprep | verified (cell means, multivariate LS, coefficients, weighted means); 1e-15 |
| regrid, bias adjustment, emtrends response | verified 3e-16; trends differ 5e-4 as a forward difference must |
| emmTest tail, jointTests | verified against anova F |
| emm plot functions (src/plot) | verified behaviourally: arrows match Tukey in 2000/2000 balanced pairs (1997/2000 unbalanced), emmip = cell means |
| letters display | nothing to verify (none exists) |
| rqPredictInterval, rqAnova | verified: own nid covariance and Wald, 4e-8; direct = fits at tau +- h exactly |
| rq se nid / ker / boot | verified 4e-8 / 4e-15 / own bootstrap within 7% |
| nls plinear profile, port with several bounds | verified by direct minimisation, 1e-12 |
| rlm summary/vcov | verified 8e-16 (3 psi, no/case/inv weights) |
| splineBasis | verified by own Cox-de Boor 4e-16; ns natural and linear outside |
| psi functions on extreme input | verified (read: Inf gives weight 0, NaN stays NaN) |
| clmAnova I-III | verified by own Doolittle/Wald |
| clmSlice, clmConvergence | verified 6e-14; numerical Hessian 1.5e-6 |
| clmm ranef condVar, several terms | verified by own Laplace (ll 3e-7, modes 5e-10, condVar 6e-7); true multi-dimensional integral not done |
| disconnected Bradley-Terry | run: aliased player NaN (as glm); no fault |
| qvcalc, worstErrors | verified by perturbation/random contrasts (30 covariances) |
| betareg residual types | verified 4e-14; sweighted2 differs 0.8-2.6% from a phi^2-information hat: the library's hat uses phi (a definition choice, not counted) |
| separated/degenerate inputs | run: errors or warnings, except polr on separated data (no warning; documented D0984, not counted) |
| glmer AGQ, non-canonical links (with 1-obs group) | verified by numerical integration, 3e-6 |
| glmer correlated/crossed | verified against own Laplace, 1e-13 (not a full integral) |
| conditional variances (lmer/glmer) | nothing to verify: ranef exposes none |
| extreme-scale branches (mixed) | run: M6, M1 |
| confint boot | verified against own parametric bootstrap (600 each, within MC error) |
| glmerAnova, glmerSummary | verified: own RX effects, z, p, AIC, BIC, quantiles, 2e-15 |
| lsMeans | verified 3e-16 (and KR option run) |
| mixedControl options | run: documented as no effect; identical results |
| coxme sparse approximation (60 levels) | verified by own penalised partial likelihood, 2e-12 |
| coxme ties at tiny scales, iterMax | verified (identical; warnings on 1, 2) |
| coxmePredict | verified = x beta + b |
| penalizedCox.ts | verified through gaussian frailty (strata, weights, Efron, start-stop, sparse or not), beta 1e-12, se 6e-11 (not read) |
| glmnetCoef interpolation | verified 7e-17 |
| dfmax / pmax | partly: truncated path equals the full path exactly; the stopping rule itself has no independent reference |
| TukeyHSD | verified by ptukey/qtukey formula, 2e-16 |

Scripts are in this folder (lm, gee*, th, em*, rq, rlm, nls, sp, cat, cs, cm, bt, br, gm*, ga, ls, sc*, t3, cx, fr, gn, tk, repro*.mjs).

Confirmed: 2 high, 4 medium, 0 low.
