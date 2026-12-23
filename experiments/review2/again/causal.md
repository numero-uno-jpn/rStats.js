# Review of lib/src/causal/

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| C1 | mediate.ts:175-207 | mediate: terms computed from the mediator/treatment (I(M^2), I(X*M)) are not recomputed; wrong effects; boot: true crashes | confirmed | high |
| C2 | mediationProcedures.ts:409-419 | moderatedMediation (monteCarlo): boolean (or "0"/"1" string) moderator gives index 0 | confirmed | high |
| C3 | mediationProcedures.ts:414-421 | moderatedMediation (monteCarlo): X:M (also I(M^2), X:M:W) in the outcome model silently ignored | confirmed | high |
| C4 | moderation.ts:145-170, 282 | simSlopes/johnsonNeyman: covariates interacting with pred are not mean-centred; slope is at covariate = 0 | confirmed (basis: help page from memory) | medium |
| C5 | mediate.ts:165,183 | mediate: offset() in the formula passes the "no offsets" check and is left out of predictions | confirmed | medium |
| C6 | balance.ts:124,267-273; weightit.ts:584 | balTab/weightSummary: weights near 1e±160..1e±200 give wrong variance ratio, NaN ESS | confirmed | medium |
| C7 | weightit.ts:464 (and 498) | trimWeights with a count and a NaN/null weight returns a wrong cap, no error | confirmed | medium |
| C8 | mediate.ts:175-184 | mediate rejects models fitted with intercept: false, with a misleading message | confirmed | medium |
| C9 | balance.ts:169-199 | balTab accepts negative or missing `weights` | confirmed | low |
| S1 | moderation.ts:200-201 | modrange/mean±SD include rows of prior weight 0 (and ignore prior weights) | suspected | low |

## Details (scripts a.mjs, b.mjs, c.mjs, i.mjs in this folder)
n = 200 data for C1: X 0/1, C uniform(-.5,.5), M = 1+X+C+noise, Y = M^2+0.5X+small noise; m = lm("M ~ X + C").

C1. y = lm("Y ~ X + M + I(M^2) + C"); setSeed(1); mediate(m,y,data,{treat:"X",mediator:"M",sims:200}) → d0 = d1 = -0.0157.
Expected about mean(M(1)^2 - M(0)^2) = 2^2 - 1^2 = 3 (y's I(M^2) coefficient is 1.005). With boot:true: TypeError "Cannot read properties of undefined (reading '67')" (also with I(C^2), a plain covariate function).
Cause: rowsWith replaces only the variables named exactly treat/mediator; the frame variable "I(M^2)" keeps observed values. The boot resample reads data["I(M^2)"].

C2. Wb boolean; m = lm("M ~ X*Wb"), y = lm("Y ~ X*Wb + M*Wb"); moderatedMediation(m,y,data,{treat:"X",mediator:"M",moderator:"Wb"}) → index 0, indirectLow = indirectHigh = 1.904, no warning.
Same data with Wb as 0/1 numbers: index 6.97, low 1.90, high 8.87.
Cause: coefficients are "X:WbTRUE"; find() looks for "X:Wb", returns -1, at() counts it as 0. twoValues accepts booleans through Number().

C3. m = lm("M ~ X + W"), y = lm("Y ~ X*M + W") (data with a 1.5*X*M effect); wLow .2, wHigh .8.
monteCarlo: indirectLow 3.28, directLow 1.24, totalLow 4.52. method "mediate": 6.21, 7.32, 13.53.
Expected: the two forms agree; the X:M term belongs to both ACME (treated) and ADE. ACME(w)=a(b1) / ADE=c1 drop it. Should include it or raise an error.

C4. lm("Y ~ X*W + X*C"); simSlopes(fit,data,{pred:"X",modx:"W"}).estimate → [1.66, 2.28, 2.90];
with C replaced by C+100 (same model, same fit): [-26.96, -26.34, -25.72], SE 36.5. A change of origin of a covariate must not change the reported simple slopes under sim_slopes' default (centered = "all": non-focal predictors are mean-centred, per its help page as I recall it). Same for X*W*C. The result equals the slope at C = 0. Cause: b1 + b3*w only; no other interaction terms of pred enter. The doc comment states that formula but claims equivalence to sim_slopes; not in differences-from-r.md.

C5. Mb binary, O = 3; m = glm("Mb ~ X + offset(O)", binomial), y = lm("Y ~ X + Mb"); mediate(..., sims:2000).d0 → 0.073.
Expected (p1 - p0)*b = (0.735-0.52)*1.043 = 0.224. Cause: only options.offset is checked; linkinv(x·a) omits the formula offset. Should raise the documented "offsets are not supported".

C6. balTab(tr,{a,b},{weights:w}) → vRatioAdj[a] 1.02475, ESS 24.54/21.09.
weights*1e-200 → vRatioAdj 1.01763 (wrong), ESS NaN; *1e160 → vRatioAdj NaN, ESS NaN. weightSummary ess (and coefOfVar at 1e200) NaN.
Expected: all scale-free in the weights; D0731 states balTab gives the same values near 1e-200. Cause: sum of wi*wi and sw*sw over/underflow; weights not rescaled.

C7. trimWeights([5,NaN,3,9,1],{at:1}) → [3,NaN,3,3,1].
Expected an error (as at:0.9, "missing values and NaN's not allowed"), or with the finite values a cap of 5. Cause: sort((a,b)=>a-b) with NaN leaves the array unordered.

C8. m = lm("M ~ X + C",data,{intercept:false}) → mediate: "the data do not give the mediator model's rows and columns (pass the data it was fitted on)". The data are right: design() is built without options.intercept (the refit would pass it).

C9. balTab(tr,{a},{weights: w with every 5th negated}).diffAdj → 0.784, no error; a null weight → NaN, no error.

## Coverage
Read completely: all 7 files of src/causal/ (balance, match, mediate, mediationProcedures, moderation, scale, weightit).
Ran every public function: matchWeights (via balTab), match, balTab, tableOneSmd, weightit, trimWeights, weightSummary, mediate, sobelTest, mediationMonteCarlo, moderatedMediation, simSlopes, johnsonNeyman.
Checked and found right: match against a brute-force implementation (3 estimands, M 1/2, caliper); weightit balance, group sums and mirrored estimands for 4 methods and 4 links; row/column order and units; Yang-Dalton SMD by hand; linear and probit mediation against analytic values; bootstrap point = a*b; Johnson-Neyman bounds give |t| = critical value (const and HC3), units and sign; Monte Carlo vs Sobel.
Known patterns (unknown option string / array lengths / null as 0): nothing seen in these functions.
Not covered: BCa levels against an independent computation; helpers (glm, lm, mvrnorm, quantile) not read.

Confirmed: 3 high, 5 medium, 1 low.
