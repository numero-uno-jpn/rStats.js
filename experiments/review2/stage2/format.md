# Stage 2: readable output (lib/src/format)

## Findings

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | families.ts:332 | format(emmeans grid) ignores the grid's offset: estimates differ from emmSummary | confirmed | high |
| F2 | families.ts:332-343 | format(emmeans grid) prints numbers for non-estimable means | confirmed | high |
| F3 | generic.ts:90-125 | unrelated vectors of the same length are tabled together: log-likelihoods, lda's svd, shown on coefficient / variable rows | confirmed | high |
| F4 | locale.ts:38 (+ each language), sense.ts | a property `p` that is a count or a proportion is labelled "p-value" | confirmed | high |
| F5 | report.ts:172 | report() of a two-sample Wilcoxon test says "CI for mean difference" | confirmed | high |
| F6 | report.ts:365 | report(fisherTest(...)) throws "not supported" although htest() has a Fisher branch | confirmed | medium |
| F7 | families.ts:723 | meta summary drops tau², tau, I², H entirely when a CI limit is NaN (every k = 2) | confirmed | medium |
| F8 | families.ts:356 | format(emmGrid) drops the grid's warnings | confirmed | medium |
| F9 | families.ts:332, 340 | format(emmeans(..., type "response")) prints link-scale values as "emmean", with no note | confirmed | medium |
| F10 | generic.ts (columns rule) | binomDiffEquivalenceTest: the two CI limits are put on the rows of the two one-sided tests | confirmed | medium |
| F11 | report.ts:81 | report() prints the level as "95.3463203463% CI" | confirmed | low |
| F12 | families.ts:69 | stated confidence level is rounded with `digits` (97.5 -> "98 percent"; 99.999 -> "100") | confirmed | low |
| S1 | report.ts meta() | "RR = 0.35, SE = 0.30": the SE is of log RR, next to the back-transformed RR, unmarked (format's pooled table too) | suspected | low |
| S2 | report.ts number() | "t = -0.00", "p = 1.000", "[-0.00, 0.00]"; tiny-scale data give "CI [0.00, 0.00]" | suspected | low |

## Details

F1. `const y=[...]; fit=glm("cnt ~ g + offset(log(ex))",{cnt,g,ex},{family:"poisson"}); format(emmeans(fit,["g"]))`
gives a -0.8755, b -0.5978, c -0.2989; format(emmSummary(...)) of the same grid gives 1.609, 1.887, 2.186.
Also `format(emmeans(lm("y ~ g",d),["g"],{offset:100}))` gives 5, 6.6, 8.9 (means are 105...). Cause: `est = L·bhat`, no `+ x.offset[i]`
(emmeans.ts:1172 adds it). Grids linearised through the offset (emmeans.ts:1161) are affected by the same line (not run).

F2. 2x2 lm with the cell (b,v) empty. format(emmeans(fit,["g","h"])) shows `b v 7.157 0.6228`; emmSummary shows NaN.
With specs ["g"]: b = 5.061 vs NaN; ["h"]: v = 6.411 vs NaN. Cause: only a NaN in bhat gives "nonEst"; estimability (nullBasis) is not tested.

F3. (a) `coxph(time,status,[[x1,x2],...])`: table with rows 1, 2 and columns coefficients, log-likelihood, means, se, z, p, lower, upper:
"log-likelihood -19.98" on coefficient 1 and "-16.08" on coefficient 2. They are loglik = [null, fitted], of the model, not of the rows.
(b) `survreg("Surv(time,c) ~ x",d)` and `tobit("y ~ x",d)`: a table "(Intercept) -23.83 / x -20.81" under "log-likelihood" (again null and fitted).
(c) `lda([[x,z]...],g3)`: columns `svd _center _scale ...` on rows x1, x2: svd[0], svd[1] belong to LD1, LD2, not to variables.
(lda's internal _center, _tol, _means, _scaling, ... are also printed.)
Cause: any two numeric vectors of one length make a table as soon as a name array has that length.

F4. `ssizeEpi({x1,x2,failureFlag},0.8,2)` -> "p-value  0.5833": p is the proportion with x1 = 1 (same for powerEpi, numDEpi).
`selectionDesign({p:0.2,D:0.15,k:3,n:40})` -> "p-value 0.2" (the inferior arms' response rate).
`rmaMv(yi,vi,{random:{study:[1,1,2,2,3,3]}})` -> a line "p-value 1" below the real "p-value 0.0004472": p is the number of coefficients.
`rmaGlmm(..., {model:"UM.FS"})` likewise ("p-value 0.01659" and later "p-value 1"). Every language ("p 値" etc.).
Cause: labels.p = "p-value"; no sense for a count/proportion in sense.ts; rmaMv/rmaGlmm do not match the rma family, which consumes p.

F5. `report(wilcoxTest(x,y,{confInt:true,alternative:"less"}))` -> "W = 33.00, p = .996, 95.3463203463% CI for mean difference (−∞, 1.60]."
The interval is for the difference in location (Hodges-Lehmann), not of means. Cause: `/difference/i` matches estimateNames "difference in location".
All eight languages use the same branch.

F6. `report(fisherTest([[3,9],[10,2]]))` -> TypeError "The result shape is not supported by report()."; expected "OR = 0.08, p = .012, 95% CI [...]"
(the branch at report.ts htest()). Cause: dispatch requires `isNum(result.statistic)`; Fisher has none, so the branch is unreachable.

F7. `format(metacont([20,30],[5,6],[2,1],[22,28],[4,5],[2,1.5]))`: no heterogeneity table; tau² = 0, I² = 0 appear nowhere and no
"Not shown" note (the layout marks all keys used). lower.I2/upper.I2/lower.H/upper.H are NaN for k = 2, and `het.every(isFinite)` drops all 12 values.

F8. `em=regrid(emmeans(separatedBinomialGlm,["g"]))`: em.warnings has "glm.fit: ... data may be separated"; format(em) shows the table and no warning
(format(emmSummary(em)) shows it). Cause: `used: new Set(Object.keys(x))` and no warningBlocks tail.

F9. `format(emmeans(glmBinomial,["g"],{type:"response"}))` -> "emmean 19.57, 0, -1.386" (logits); emmSummary of it gives "probabilities 1, 0.5, 0.2".
Neither format says the scale. Run.

F10. `binomDiffEquivalenceTest(20,50,22,50,{margin:0.2})`: table columns statistic, p-values, confidence interval:
row 1 "1.644 0.05007 -0.2001", row 2 "-2.464 0.006862 0.1221". The last column is [lower, upper] of one interval, not a value per test.

F11. F5's output; percent() keeps 10 decimals.
F12. `format(tTest(x,y,{confLevel:0.975}),{digits:2})` -> "98 percent confidence interval:".

## Outside my part (seen, not examined)
- wilcoxTest paired exact, x=[5.1,4.9,6.2,5.8,5.5,6.1], y=[4.1,4.5,5,4.8,4.2,5.3], confInt: confLevel 1 ("100 percent confidence interval"),
  while [min, max] of the Walsh averages of 6 differences covers 1 - 2/64 without ties.
- metaSubgroup(metagen(..., {methodRandomCi:"HK", level:0.9, levelMa:0.99}), groups) threw "refit3 is not a function" (in the bundle).

## Coverage
Read completely: generic.ts, families.ts, shape.ts, walk.ts, sense.ts, number.ts, exponentiation.ts, render.ts, ir.ts, index.ts,
report.ts (from line 25), report/{8 languages}. locale.ts: most of it. warningCatalog.ts: head and translation code only.
Not read: the text of the language files ja..pt and warnings/*. Checked by script instead: placeholders of 427 warning templates and of the
format messages in every language, numbers in translated warnings, a filled sample of 153 placeholder templates against the patterns
(no pattern matched a wrong id; 12 samples matched nothing, because of my sample values as far as I saw, not all verified), the alternative
and limit words in 7 languages. No meaning error found there; a full translation review was not done.
Run: format/report on well over 60 results (htest family, lm/glm/anova/aov strata/manova, coxph/survreg/tobit/survdiff/survfit/cuminc/crr,
mixed, polr/clm/nls/rlm/rq/lda, emmeans, meta*/netmeta/rma*, power and sample size, diagnostics, ROC). print() itself was not run
(it is format() plus the developer hints). Not covered: forecast, arima, prcomp, medpolish, rArray layouts, markdown tables, East Asian widths.

Confirmed: high 5, medium 5, low 2.
