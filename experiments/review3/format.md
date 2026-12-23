# Part "format": report

All paths are under `lib/src/`. "old" = checked with old.mjs (1.49.1). Scripts: b1..b21.mjs in this folder (`node bN.mjs [old]`).
The numbers of the result objects are right in all of these; the printed label, row or scale is wrong.

| id | file:line | what | status | severity | new / older |
|---|---|---|---|---|---|
| F1 | format/families.ts:72 (htest) with htest/equivalence.ts:167 | `format(tost(...))` prints the 90% interval as "95 percent confidence interval" (every default call) | confirmed | high | older |
| F2 | format/generic.ts:27 | rma.mv with as many coefficients as variance components: sigma², number of levels and component names stand on the coefficient rows | confirmed | high | older |
| F3 | format/generic.ts:27 | survreg/tobit with `strata()`: the scales are labelled with coefficient names when their numbers agree | confirmed | medium | older (1.49.2 fixed only loglik) |
| F4 | format/generic.ts (one table from equal lengths) | clogit and crr: log coefficients beside exponentiated limits, headed "coefficients ... lower upper" | confirmed | medium | older |
| F5 | format/walk.ts:66-70, generic.ts:34,68 | rq, rlm, polr: a coefficient named messages/notes/warnings (also usedRows, dataUsage, varUnits, confLevel) is left out; treat, se, sd are printed as "treatment", "standard error", "standard deviation" | confirmed | medium | older (`p` was fixed in 1.49.2) |
| F6 | format/report.ts:329,375 | `report(clogit)` calls the odds ratio "HR" | confirmed | medium | older |
| F7 | meta/metaother.ts:341,385 with format/exponentiation.ts:14 | metainc, metacont ROM, metaprop, metacor, metarate do not keep `sm`: the "auto" back-transformation never applies; the log ratio is shown as "TE" | confirmed | medium | older |
| F8 | format/families.ts:398 | t statistics headed "z value" (p is from t) in rma.mv and rma.glmm with test "t", and robustRma; the F there is headed QM | confirmed | medium | older (1.49.2 fixed only the rma layout) |
| F9 | format/generic.ts:27 | glmer summary with 5 fixed effects: the residual quantiles (min, 1Q, median, 3Q, max) are a column on the coefficient rows | confirmed | medium | older |
| F10 | format/generic.ts:27 | robustRma with 2 coefficients (always): cluster.sizes = (min, max) stands on the rows intrcpt and x | confirmed | medium | older |
| F11 | format/families.ts:410 | emmGrid of a factor named SE or df: internals printed, no estimates, no message | confirmed | medium | **new in 1.49.2** |
| F12 | format/generic.ts:356 | a matrix named P with values in [0, 1] (`lu().P`, `makeArima().P`) is printed as p-values: 0 becomes "< 0.0001" | confirmed | low | older |
| F13 | format/generic.ts (columns) | metabias: the bias and its standard error are both headed "estimate" | confirmed | low | older |
| F14 | format/generic.ts:27 | crr `covariateDimensions`, netmeta `treatments` (3 studies, 3 treatments), cancor xcenter/ycenter, princomp sd/center/scale: unrelated vectors joined in one table | confirmed | low | not checked |
| F15 | format/report.ts:208,289,340 | `String.replace` with a name containing `$$` or `$&`: "US$$" is written "US$", "a$&b" is written "a{term}b" | confirmed | low | older |
| F16 | format/report.ts:138 | `report()` never says that a test is one-sided when there is no interval; a simulated chi-square test gives "χ²(NA)" | confirmed | low | not checked |
| F17 | format (netmeta) | netmeta with sm "OR": the league matrices are odds ratios, the study table's "estimate" stays log OR, unmarked | confirmed | low | not checked |

## Evidence

- **F1** (b19) `tost(x1, x2, {epsilon: 0.5})` prints "95 percent confidence interval: -0.4457 0.4031". `tTest(x1, x2, {confLevel: .9}).confInt` = [-0.4457, 0.4031]; at .95 it is [-0.5283, 0.4856]. The library's own comment (equivalence.ts:56-81, 100) says it is the 1 - 2 alpha = 90% interval; `confLevel` 0.95 is kept as R's attribute (D0496 names the fields, not the printed text). From memory, not run: R prints "95 percent two one-sided confidence interval (TOST interval)", so R at least marks it; ours calls it a plain 95% interval. tTOST stores 0.9 and is right.
- **F2** `rmaMv(yi, vi, {data, mods: '~ x', random: '~ 1 | dist/st'})`: rows intrcpt / x; columns beta, se, z, p, CI, then sigma² 0.008333 / 0.1228, levels 3 / 12, names dist / dist/st. 0.1228 is the variance of dist/st, not of x. With unequal numbers sigma² has its own table named by s.names, which is right. One moderator with a two-level random term is a common model.
- **F3** `survreg('Surv(t,s) ~ x1 + strata(sex)')`: "scale: (Intercept) 0.9615, x1 0.6933"; they are the scales of the strata f and m (`strataLevels`).
- **F4** (b15) clogit: coefficient -0.7093, lower 0.2172, upper 1.115; the interval does not contain the coefficient. exp(-0.7093) = 0.492 is inside. crr: -0.4175, 0.4765, 0.9104 (there an exp(coef) column follows, but the limits are not marked).
- **F5** (b9, b11, b12) `rq('y ~ p + messages + sd + model')` has messages 0.1779 in `coefficients`; the text shows (Intercept), p, "standard deviation -0.1816", model. `rlm('y ~ treat + se')` shows "treatment 1.12", "standard error 0.06968", which reads as the standard error of treatment. In polr, "notes" is lost. lm, glm and nls are right.
- **F6** (b15) `clogit(...)`: "For coefficient 1, HR = 0.49, CI [0.22, 1.11]". exp(b) of a conditional logistic model is an odds ratio. The level is also missing (the result has none).
- **F7** metainc (default IRR): "TE -0.4126 [-0.7437; -0.08152]", report "TE = ..."; exp gives IRR 0.662 [0.475; 0.922]. metabin OR/RR and metagen with sm are transformed and named. The FormatOptions text says auto "exponentiates known ratio measures". No entry found in differences-from-r.md.
- **F8** (b21) `rmaGlmm({..., test: 't'})`: "z value -2.32, p 0.06805"; for a z it would be 0.020; 0.068 is t on 5 df. rmaMv test 't': "z value 2.308, p 0.06905". robustRma: "z value 0.9247, p 0.4527" (t on 2 df). "QM" with df "1, 5" is an F.
- **F9** rows (Intercept), x1..x4 with "residual quantiles" -1.646, -0.8039, 0.4147, 0.6856, 2.061.
- **F10** (b21) clusters of 2, 2, 3, 1: rows intrcpt / x show cluster.sizes 1 / 3. Defined as [min, max] at meta/rmaRobust.ts:79,217.
- **F11** (b13) `format(emmeans(lm('y ~ SE + df'), ['SE','df']))`: 1.49.1 printed the six means and SEs; 1.49.2 prints emmGrid yes, weights, offset, bhat, ... because emmSummary throws ("the variable 'SE' has the name of a column ...; rename it") and the layout's error is swallowed (walk.ts, `catch { break }`). The new error is right for emmSummary; format should show it.
- **F12** (b10) `lu([[1,2],[3,4]]).P` = [[0,1],[1,0]] prints "< 0.0001 1 / 1 < 0.0001".
- **F13** (b17) estimate [2.913, 2.189], statistic 1.331 = 2.913 / 2.189: the second is the standard error.
- **F15** (b14) report of coxph with levels "US$$" and "a$&b{ci}".
- Also seen, low: cohensD's `ci: 0.95` is labelled "confidence interval"; tTOST's text leaves out the estimate and the 90% interval (they are in the object); `*` in names is not escaped in Markdown; cumulRmaMh's order counts from 0.
- Suspected, no live case found: in an unnamed square matrix the row names are reused for the columns (generic.ts, `r === c`).

## Read and tested without finding a fault

- Read completely: number, exponentiation, sense, shape, ir, index, walk, render, generic, families, report, and the 8 report/*.ts. Read of format.diff: families, generic, number, sense, and the short added lines of the 7 language files.
- Output of about 760 documentation examples produced, about 490 read.
- Numbers: 0, -0, NaN, ±Inf, 1e±300, 999999.7, 9999.95, digits 1 to 15; p at 0, 1e-320, 1e-4, 0.00099999, 0.0005, 0.04996, 0.05, 1; levels 0.5 to 0.9999999. (p = 0.04996 is reported as "p = .050", usual rounding.)
- One-sided and two-sided tests at 90% (t, paired, Welch, Wilcoxon, Fisher, prop, binom, var, ansari, cor, Mantel-Haenszel, z, Brunner-Munzel) in English and Japanese: direction, level and limits right.
- lm, aov, glm (aliased, quasi, nb), multinom, manova, coxph (cluster, 90%, aliased), survfit and survfitCoxph (strata x newdata), survdiff, rma (z, t, knha), metabin/metagen/metacum/metainf/trimfill, netsplit, emmeans, lmer with random slopes, ARIMA (fixed too), forecast (levels in either order), post hoc tests, cuminc, Bland-Altman, icc, ciAuc.
- Wide characters, `|`, line breaks, a level called "NA", a column called "constructor", with dropped rows.
- Languages: 112 messages x 8, placeholders equal, all read, none opposite. 434 warnings x 8: English equals the template, none missing, and placeholders agree except a repeated {encoding} dropped in translation. Japanese and Spanish of all warnings with a direction word read: none opposite.

## Not reached

- The warnings in zh, ko, de, fr, pt were compared by program only (placeholders, numbers, duplicates), not read. Numbers written as words were listed only partly.
- The about 710 labels were read only for duplicates and for direction/correction/pairing terms, in 7 languages.
- `full: true` output, metaSubgroup's text, aovEz (my calls failed), cohenKappa, mleSummary and tsumTOST's text.
- F14, F16, F17 were not run with old.mjs. No R was available: statements about R are from memory.
