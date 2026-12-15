# Analysis guide 4: survival analysis

English | [日本語](../ja/guide/04-survival.md)

Time-to-event data bring their own questions: what share of patients is still at risk at each time, whether a
covariate's effect fades with time, and what to do when patients come in clusters (litters, centres, families). R
answers them with survival (`survfit`, `coxph`, `cox.zph`, `survSplit`, `tmerge`, frailty terms), coxme (Cox models
with random effects), survminer's tables and emmeans; rStats.js has the same in `@numero-uno-jpn/rstats/tests`,
`/mixed`, `/plot` and `/emmeans`. The data are survival's `lung` (advanced lung cancer, 228 patients), `veteran`
(the Veterans' Administration lung cancer trial, 137 patients) and `rats` (300 rats in 100 litters of three).

(Every number below is R 4.6.2's with survival, coxme 2.2.22 and emmeans 2.0.4, and `test/guide04.test.ts` checks
that rStats.js gives it; the data are in `test/fixtures/survival126.json`.)

```js
import { survfit, survdiff, coxph, coxZph, survSplit, tmerge } from "@numero-uno-jpn/rstats/tests";
import { coxme, coxmeAnova } from "@numero-uno-jpn/rstats/mixed";
import { emmeans, pairs, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { survPlotData, survTableData, coxphForestData } from "@numero-uno-jpn/rstats/plot";
```

## 1. Kaplan-Meier curves and the risk table

| R | rStats.js |
| --- | --- |
| `km <- survfit(Surv(time, status) ~ sex, data = lung)` | `const km = survfit("Surv(time, status) ~ sex", lung)` |
| `summary(km, times = c(0, 180, 365, 730), extend = TRUE)` | `survTableData(km, { times: [0, 180, 365, 730] })` |
| `survdiff(Surv(time, status) ~ sex, data = lung)` | `survdiff(lung.time, lung.status, lung.sex)` |

The array forms (`survdiff`, `survfit`, `coxph`, `survreg`, `clogit`, `survivalROC`, `rmst2`) read the status as
`Surv()` does: 0/1 (1 an event), 1/2 (2 an event; the coding when the largest value is 2, as lung's) or true/false
(true an event). Another value is an error naming the values found (R's `Surv()` makes it NA with a warning, as the
formulas here do).

```js
const rows = survTableData(km, { times: [0, 180, 365, 730] }).layers.rows;
rows.map((r) => r.nRisk);   // [138, 89, 35, 7, 90, 71, 30, 6]   (men, then women)
rows.map((r) => r.nEvent);  // [0, 49, 36, 24, 0, 14, 22, 14]    (deaths since the time before)
rows.map((r) => r.surv);    // [1, 0.64447, 0.33609, 0.078124, 1, 0.84240, 0.52646, 0.18723]
km.median;                  // 270 days for men, 426 for women
survdiff(...).chisq;        // 10.327 on 1 df, p = 0.0013112 (the log-rank test)
```

These are the numbers survminer prints under a survival plot: the patients at risk at each time, the deaths and
censored in each interval (`nEvent`, `nCensor`) and their running totals (`cumEvent`, `cumCensor`, survminer's
"cumulative events" table). `survPlotData(km)` gives the steps of the curves themselves. A year after diagnosis 34 %
of the men and 53 % of the women were alive.

## 2. Hazard ratios

| R | rStats.js |
| --- | --- |
| `fit <- coxph(Surv(time, status) ~ age + sexf + ecog, data = l)` | `const fit = coxph("Surv(time, status) ~ age + sexf + ecog", l)` |
| `summary(fit)$conf.int` | `fit.lower`, `fit.upper` (with `Math.exp(fit.coefficients)`) |
| `ggforest(fit)` (survminer) | `coxphForestData(fit)` |
| `emmeans(fit, ~ ecog, type = "response")` | `emmSummary(emmeans(fit, "~ ecog"), { type: "response" })` |

(`l` is lung without the one patient with a missing ECOG score, with `ecog` and `sexf` as factors: 227 patients, 164
deaths.)

```js
fit.coefficients.map(Math.exp);  // age 1.0109, sexf2 0.57936, ecog1 1.5069, ecog2 2.4677, ecog3 7.0607
fit.lower; fit.upper;            // sexf2: 0.41663 to 0.80565; ecog2: 1.5782 to 3.8587
fit.p;                           // age 0.24637, sexf2 0.0011762, ecog2 7.4795e-5
const e = emmeans(fit, "~ ecog");
emmSummary(pairs(e), { type: "response" }); // ecog0 / ecog2: ratio 0.40523, p = 0.00043456 (Tukey)
```

Women die at 58 % of the rate of men of the same age and ECOG score, and each step of the ECOG score raises the
hazard. emmeans works on the log hazard-ratio scale (the linear predictor without an intercept, averaged over sex at
the mean age); with `type: "response"` its pairs are hazard ratios. `coxphForestData(fit)` has a row per coefficient
with the hazard ratio, its limits and the p-value, a reference row for each factor's first level and the number of
patients of each level: what ggforest draws.

## 3. Effects that change over time

The proportional hazards model assumes that a covariate multiplies the hazard by the same factor at all times.
`coxZph` tests it (R's `cox.zph`) on the veteran trial:

```js
const fv = coxph("Surv(time, status) ~ karno + age + trt", veteran);
coxZph(fv);   // karno: chisq 12.003, p = 0.00053116; age 2.0995, p = 0.14735; trt 0.28355; GLOBAL 19.102 on 3 df
```

The Karnofsky score's effect is not constant. Two remedies: a **time-transformed covariate**, whose effect changes
smoothly with time, or **splitting the follow-up** into periods with an effect each.

| R | rStats.js |
| --- | --- |
| `coxph(Surv(time, status) ~ karno + tt(karno) + age + trt, data = veteran, tt = function(x, t, ...) x * log(t + 20))` | `coxph("Surv(time, status) ~ karno + tt(karno) + age + trt", veteran, { tt: (x, t) => x.map((v, i) => v * Math.log(t[i] + 20)) })` |
| `v2 <- survSplit(Surv(time, status) ~ ., data = veteran, cut = c(60, 120), episode = "timegroup")` | `const v2 = survSplit("Surv(time, status) ~ .", veteran, { cut: [60, 120], episode: "timegroup" })` |
| `coxph(Surv(tstart, time, status) ~ karno * strata(timegroup) + age + trt, data = v2)` | `coxph("Surv(tstart, time, status) ~ karno * strata(timegroup) + age + trt", v2)` |

```js
tt.coefficients;   // karno −0.12578, tt(karno) 0.021380 (SE 0.0066725), age −0.0043079, trt 0.029251
v2.time.length;    // 253 rows: each patient's follow-up cut at 60 and 120 days
split.coefficients; // karno −0.049176; karno:strata(timegroup)timegroup=2 0.038145, =3 0.041546
```

With tt the log hazard ratio of one Karnofsky point is −0.12578 + 0.02138 log(t + 20): −0.042 at a month, +0.0015 at
a year. The split model gives the same picture by periods: −0.049 in the first 60 days, −0.011 from 60 to 120 days
and −0.0076 after. The tt function is called once with the covariate and the event times at which the patients are at
risk (as R's); the fit is R's, the data split at every event time.

## 4. Clustered data: frailty terms and coxme

The rats come from 100 litters; rats of a litter share their genes and their mother, so their times are not
independent. A **frailty** (a random effect per litter on the log hazard) accounts for it:

| R | rStats.js |
| --- | --- |
| `coxph(Surv(time, status) ~ rx + frailty(litter), data = rats)` | `coxph("Surv(time, status) ~ rx + frailty(litter)", rats)` |
| `coxph(Surv(time, status) ~ rx + frailty(litter, distribution = "gaussian"), data = rats)` | the same formula; `fit.frailty` has θ, the df, the term's test |
| `coxme(Surv(time, status) ~ rx + (1 \| litter), data = rats)` | `coxme("Surv(time, status) ~ rx + (1 \| litter)", rats)` |
| `anova(coxph(Surv(time, status) ~ rx, rats), fit)` | `coxmeAnova(coxph("Surv(time, status) ~ rx", rats), fit)` |

```js
const g = coxph("Surv(time, status) ~ rx + frailty(litter)", rats);
g.coefficients;        // [0.72708] (the drug's log hazard ratio, SE 0.31826)
g.frailty.theta;       // 2.0204 (the gamma frailty's variance, by the marginal likelihood)
g.frailty.iLoglik;     // −217.55 (the printout's I-likelihood); df of the term 47.666
const m = coxme("Surv(time, status) ~ rx + (1 | litter)", rats, { sparse: false });
m.coefficients;        // [0.73100] (SE 0.31796)
m.varCorr[0].variance; // [1.3530] (the variance of the litters' log hazards; sd 1.1632)
m.loglik;              // [−225.2822, −218.4299, −197.5292] (null, integrated, penalized)
coxmeAnova(coxph("Surv(time, status) ~ rx", rats), m).rows[1]; // chisq 8.4710 on 1 df, p = 0.0036085
```

The drug doubles the hazard of a tumour (exp(0.731) = 2.08) once the litters are accounted for, and the litters
differ a lot: a litter one standard deviation above the mean has a hazard exp(1.163) = 3.2 times the average. The
likelihood-ratio test against the model without the litters (8.47 on 1 df) uses coxme's integrated likelihood.

coxme maximises the integrated partial likelihood to the optimum (R's search stops at a relative change of 1e−5:
1.35299 with the exact approximation). With 50 or more litters R uses a sparse approximation of the information by
default (its variance is then 1.3174); rStats.js does the same (`sparse: [50, 0.02]`), and `sparse: false`, as here,
gives the exact Laplace approximation (R: `sparse = c(1000, .02)`). Random slopes are `(1 + x | g)`, nested groups `(1 | centre/trt)`.

Times closer than about 1.5e−8, absolutely or relative to the times' mean size (`0.1 + 0.2` and `0.3`, but also
1e−8 and 2e−8), are one time for `coxph` and `survfit`, which merge them as R's survival does (`timefix`), and two
times for `coxme`, which compares times exactly as R's coxme does. Where such times are meant as ties, round them
before the fit; where they are not (times in very small units), rescale them, or give `coxph` the option
`control: { timefix: false }` (R's `coxph.control(timefix = FALSE)`).

## 5. A time-dependent covariate with tmerge

Doses or lab values that change during follow-up are entered as (start, stop] intervals. `tmerge` builds them from a
base data set and a data set of the changes:

```js
const base = { id: [1, 2, 3, 4], futime: [10, 20, 15, 8], status: [1, 0, 1, 0] };
const lab = { id: [1, 2, 2, 3], day: [4, 3, 12, 6], dose: [1, 2, 3, 1] };
const t1 = tmerge(base, base, { id: "id", ops: { death: { type: "event", time: "futime", value: "status" } } });
const t2 = tmerge(t1, lab, { id: "id", ops: { dose: { type: "tdc", time: "day", value: "dose", init: 0 } } });
t2.tstart; // [0, 4, 0, 3, 12, 0, 6, 0]
t2.tstop;  // [4, 10, 3, 12, 20, 6, 15, 8]
t2.dose;   // [0, 1, 0, 2, 3, 0, 1, 0]
t2.death;  // [0, 1, 0, 0, 0, 0, 1, 0]
```

R's calls are `tmerge(base, base, id = id, death = event(futime, status))` and
`tmerge(t1, lab, id = id, dose = tdc(day, dose, 0))`. The result fits with `coxph("Surv(tstart, tstop, death) ~
dose", t2)`; `tmergeCounts(t2)` gives R's counts of where the new times fell (within an interval, at its end, before
or after the follow-up).

See also: [the differences from R](../differences-from-r.md#design-choice-survival-analysis) and
[oracle/survival126-behaviour.md](../../oracle/survival126-behaviour.md).

---

Previous: [3. Ordinal responses](03-ordinal-responses.md) · [Contents](README.md) · Next: [5. Meta-analysis](05-meta-analysis.md)
