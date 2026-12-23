# Second reading: format

| id | file:line (lib/src/format) | summary | status | severity |
|---|---|---|---|---|
| F1 | families.ts:332 | emmGrid layout ignores the offset | confirmed | high |
| F2 | families.ts:332 | emmGrid layout prints a number for a non-estimable row | confirmed | high |
| F3 | families.ts:325-348 | emmGrid layout ignores type = "response": link-scale values | confirmed | high |
| F4 | families.ts:393 | arima with `fixed`: s.e. shifted to the wrong coefficients | confirmed | high |
| F5 | report.ts:172 | report() calls a Wilcoxon location shift / pseudomedian interval a "CI for mean difference" (two-sample) | confirmed | high |
| F6 | generic.ts:56,90 | survreg with 2 coefficients: the two log-likelihoods are labelled by the coefficient names | confirmed | medium |
| F7 | families.ts:228 | robust/cluster coxph: table shows naive se(coef) beside robust z; robust se not shown | confirmed | medium |
| F8 | families.ts:288-313, locale.ts:38 | rma test="knha": headed "z value", F statistic written "QM(df = 2)" | confirmed | medium |
| F9 | locale.ts:38, generic.ts:90 | rma.mv: `p` (number of coefficients) labelled "p-value"; QMdf tabled beside sigma² | confirmed | medium |
| F10 | report.ts:368 | report(survdiff with rho = 1) says "Log-rank test" | confirmed | medium |
| F11 | report.ts:365 | report(fisherTest) is a TypeError; the Fisher branch (142) is unreachable | confirmed | medium |
| F12 | generic.ts (aovSummary with Error strata) | format() shows no ANOVA numbers, even with full | confirmed | medium |
| F13 | families.ts:69 | `digits` rounds the confidence level (97.5 -> "98 percent", 99.9 -> "100 percent") | confirmed | medium |
| F14 | report.ts:61 | report() prints an exact test's achieved level unrounded ("96.1181640625% CI") | confirmed | low |
| F15 | shape.ts:49 | a grid variable named like pXxx is printed as a p-value ("< 0.0001") | confirmed | low |
| F16 | report.ts:368-372 | report(glm fit) is a TypeError although the guide lists glm coefficients (glmSummary works) | confirmed | low |

## Details
F1. `m = glm("y ~ g + offset(log(e))", d, {family:"poisson"}); format(emmeans(m,"g"))` (or refGrid(m)).
Output a 0.7758, b 0.4626, c 0.4855. emmSummary: 2.152, 1.838, 1.861 (difference = mean log e = 1.376).
Cause: est = linfct·bhat; the grid's `offset` field is not added.

F2. `lm("y ~ a*b")` with the cell r:v empty; `format(refGrid(m))` prints "r v 9.75 SE 0.921"; emmSummary of the same grid gives NaN (nonEst).
Cause: estimability is judged only by NaN in bhat·L; the grid's estimability basis is not used.

F3. `format(emmeans(poissonFit,"g",{type:"response"}))` prints column emmean 2.064, 1.91, 1.872; format(emmSummary(...)) prints rate 7.875, 6.75, 6.5.
Cause: the layout does not look at the requested type / transformation. (F1-F3 are best fixed by building the layout from emmSummary.)

F4. `arima(s,{order:[2,0,0],fixed:[0,null,null]})`: varCoef is 2x2 (free ar2, intercept). format prints s.e. ar1 0.1046, ar2 0.3776, intercept NaN;
expected ar1 0 (fixed), ar2 0.1046 = sqrt(0.01094), intercept 0.3776. Cause: diag(varCoef) indexed by coefficient number, `mask` ignored.

F5. `report(wilcoxTest(a,b,{confInt:true}))` -> "W = 54.00, p = .310, 96.592319378% CI for mean difference [-5.00, 2.00]."
The interval is for the location shift (median of pairwise differences), not a mean difference. Cause: /difference/ matches "difference in location".
(Paired: "(pseudo)median" falls to plain "CI", which is fine.)

F6. `format(survreg("Surv(t,s) ~ x", d))` ends with a table "log-likelihood / (Intercept) -50.34 / x -31.79": these are the null and fitted log-likelihoods.
Cause: any vector whose length equals coefNames' is labelled with them.

F7. `coxph("Surv(t,s) ~ x + cluster(c)", d)`: coef -0.8485, se(coef) 0.197, z -11.03 (= coef/0.0769, the robustSe).
R prints both se(coef) and robust se; here the one that gives z, p and the CI is absent.

F8. `format(rma(yi,vi,{mods,test:"knha"}))`: column "z value" with p 0.3135 for 1.208 (that is t with 3 df; the z p-value is 0.227);
"QM(df = 2) = 2.559, p = 0.4043" is an F(2, 1). Cause: header and message test only x.test === "t".

F9. `format(rmaMv(yi,V,{random:"~1|a/b",data}))` lists "p-value 0.04454" and later "p-value 1" (= p, one coefficient),
and a table "sigma² | levels | names | df of QM" with df of QM = 1, NaN against the two variance components.

F10. `report(survdiff(t,s,g,{rho:1}))` -> "Log-rank test: χ²(2) = 10.50, p = .005." With rho = 1 it is the Peto-Peto test
(the result carries no rho, so report cannot tell; the result would need it).

F11. `report(fisherTest([[3,1],[2,5]]))` -> TypeError "The result shape is not supported". htest() has a branch for it,
but dispatch requires a numeric `statistic`, which Fisher's test has not.

F12. `format(aovSummary(aov("y ~ g + Error(s)",d)),{full:true})` prints only stratum, column names, row names and "table [1]" / "[2]".
(report() on the same object gives the F tests.)

F13. `format(tTest(a,b,{confLevel:0.975}),{digits:2})` -> "98 percent confidence interval"; 0.999 -> "100 percent". R prints 97.5 whatever digits.

F14. `report(wilcoxTest(a,b,{paired:true,confInt:true}))` -> "96.1181640625% CI [-7.00, 3.50]".

F15. `format(emmSummary(refGrid(lm("y ~ g*pA",d),{at:{pA:[0.00001,0.05]}})))` shows the covariate 0.00001 as "< 0.0001".

F16. `report(glm("bin ~ x",d,{family:"binomial"}))` -> TypeError.

## Coverage
Read completely: index, number, sense, exponentiation, ir, shape, generic, walk, render, families, report, report/en+ja, warningCatalog's matching code.
Only checked by script: locale/ja..zh catalogs (keys and placeholders against en; the messages used by the layouts exist; the only missing labels are 9
identical abbreviations), warnings/*.ts (every id and the placeholders of the pattern ids the script could parse, 164: no fault). The wording of the translations was not reviewed.
Run: format, print, toBlocks, resolveText, translateWarning, report, the locales, on about 90 result kinds.
Not covered: netleague/netposet/netrank output, timeROC, mediation, matching/weightit, qcc, io results, cuminc beyond one case (blank cells where a curve
has no event at a time another has: not counted as a fault).
No finding in: number.ts, exponentiation.ts, render.ts, the meta / subgroup / metainf / metacum / trimfill / netsplit layouts.

Confirmed: high 5, medium 8, low 3.
