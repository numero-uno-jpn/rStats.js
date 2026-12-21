# Audit: fixed coding of binary and categorical inputs (2026-12-16, read-only, main 59c30f05)

Requested by rStats Studio: let callers say which value means "1" (event / case / positive / treated). Paths are
relative to the repository. String sorting is by code point everywhere (src/htest/groups.ts:39, src/models/modelFrame.ts:6).

## 1. Inputs with a fixed coding

| Area | Function | Argument | file:line | Accepted today | Other codings | R convention |
|---|---|---|---|---|---|---|
| Survival | survdiff (arrays) | status | models/survival.ts:224 | 0/1 | RangeError "'status' must be 0 (censored) or 1 (event)" (booleans, 1/2 too) | Surv |
| Survival | survfit (arrays) | status | models/survival.ts:556, 564 | 0/1 | TypeError "'status' must contain numbers"; RangeError | - |
| Survival | survfit, coxph, survreg, coxme formulas (Surv parser) | event in Surv() | models/survivalFormula.ts:121-131, 96 | 0/1; 1/2 (all in {1,2}, some 2); logical; expression (status == 2, status == "dead") | other numbers NA + warning "Invalid status value, converted to NA"; strings: TypeError "Surv(): the event must be numeric or logical" | Surv |
| Survival | coxph (arrays), survfitCoxph | status | models/coxph.ts:1240-1244 | 0/1 | right-censored: RangeError; **counting process (start given): other values (2 too) dropped with a warning, so 1/2 data turns 1 = censored into events** | - |
| Survival | survreg (arrays) | event | models/survreg.ts:1104, 1159-1240 | Number(); 0/1 or 1/2 if any 2; interval codes 0-3 with type | dropped with warning | Surv |
| Survival | survSplit (formula) | status in Surv() | models/survSplit.ts:155-158 | 0/1, logical, 1/2 | other numbers copied; **strings silently NaN** | Surv |
| Survival | tmerge | ops[k].value | models/survSplit.ts:468 | copied | no validation | - |
| Survival | rmst2 | status | models/rmst2.ts:383-386, 437-456 | 0/1; 1/2 per arm | omitted with warning; **default-tau rule counts raw 1 as event even in a 1/2 arm** | survRM2 |
| Survival | rmst2 | arm | models/rmst2.ts:428-434, 461, 471 | 0/1 or boolean | RangeError | - |
| Survival | cuminc | status + cencode | models/competingRisks.ts:179, 195-201 | any labels; cencode default 0 | string statuses without cencode: censoring label becomes a cause (as cmprsk) | cmprsk |
| Survival | crr | status, failcode, cencode | models/competingRisks.ts:568, 578, 603-610 | failcode 1, cencode 0 | errors | cmprsk |
| Survival/ROC | timeROC, seSpPPVNPV | delta, cause | htest/timeROC.ts:237, 619-624 | non-negative integers, 0 censored, cause 1 | other values: competing risks (as timeROC) | timeROC |
| Survival/ROC | survivalROC | status | htest/timeROC.ts:1652 | 0/1 | RangeError "'status' must be 0 or 1" | - |
| Survival | clogit (arrays) | y | models/clogit.ts:192 | 0/1 numbers | RangeError; booleans rejected | clogit |
| Power | ssizeCT, powerCT | pilot.status, pilot.group | htest/sampleSize.ts:629, 631 | 0/1; "C"/"E" | RangeError | epiR |
| Power | ssizeEpi, powerEpi, numDEpi | pilot.x1, pilot.failureFlag | htest/sampleSize.ts:853, 855 | 0/1 | RangeError | - |
| Binomial | glm (matrix), svyglm | y | models/glmFamily.ts:691 | [0,1] or [s, f] rows | RangeError; booleans/strings rejected | - |
| Binomial | glm (formula) | response | models/glm.ts:854-858 (levels option l.109) | [0,1]; boolean; strings: first level = failure | >2 levels collapse first vs rest (as R) | binomial()$initialize |
| Binomial | glmer (formula) | response | models/glmerStructure.ts:131, 143-146 | as glm formula | as glm | - |
| Binomial | geeglm | response | models/modelMatrix.ts:426 | numeric | TypeError | - |
| Binomial | glmnet, cvGlmnet | y | models/glmnet.ts:570, 1146-1149, 1414-1417 | [0,1]; 2 classes, second sorted = 1 | RangeError | - |
| Binomial | btm | options.outcome | models/bradleyterry.ts:168, 207-209 | Number(), 1 = player1 won | **strings silently NaN** | BradleyTerry2 |
| Causal | mediate | treat | causal/mediate.ts:58-61, 370 | numeric; treatValue/controlValue | error | mediation |
| Causal | moderatedMediation | treat, moderator | causal/mediationProcedures.ts:244-251, 311-320 | larger = treated | - | - |
| Causal | match | tr | causal/match.ts:121-129 | 1/true, 0/false | RangeError | Matching |
| Causal | weightit | tr | causal/weightit.ts:89-95, 334 | 0/1/boolean | RangeError | WeightIt |
| Causal | balTab | tr; binary covariates | causal/balance.ts:104-108; 203-213 | tr 0/1/boolean; covariate: larger = indicator | RangeError | cobalt |
| Causal | trimWeights | options.treat | causal/weightit.ts:482 | === true or === 1 is treated | **anything else silently control** | - |
| Causal | weightSummary | w.treat | causal/weightit.ts:577 | truthy | silent | - |
| Causal | tableOneSmd | group | causal/balance.ts:305-306 | exactly 2 values | RangeError | tableone |
| ROC | roc, rocTest, multiclassRoc | response | htest/roc.ts:151-166, 330-361 | first two sorted levels, first = control | >2 levels: warning, others dropped (as pROC) | pROC levels |
| Binary tests | cochranQTest | y | htest/rankTests.ts:318 | 0/1 (NaN missing) | RangeError | - |
| Other | tTest etc. with y ~ g | g | htest/testFormula.ts:133 | first sorted level is x | >2: Error | R |
| IO | readTable, readCsv | text columns | io/delim.ts:478, 527, 902 | tryLogical TRUE/T/FALSE/F | - | read.table |

Tables (diagnosticTests, oddsRatio, binomTest [s, f], propTest, cbind(s, f)) have a fixed layout but no value coding.

## 2. Existing level-choosing options

- roc / rocTest `levels: [control, case]` (as.character comparison), `direction`; multiclassRoc `levels` (order).
- crr `failcode` (1), `cencode` (0); cuminc `cencode` (0).
- timeROC / seSpPPVNPV `cause` (1); censoring code 0 fixed.
- mediate `treatValue` / `controlValue` (1/0); moderatedMediation also `wLow` / `wHigh`.
- `levels: Record<string, string[]>` (factor(x, levels=)) on glm, glmer, multinom, polr, clm, clmm, lda, naiveBayes, modelMatrix: on a binomial response the first level is failure. lda `groupLevels`, jonckheereTest `levels`.
- balTab `levels`, `binary`; btm `refcat`; netmeta `referenceGroup`; match / weightit `estimand`.
- Survival formulas: `Surv(time, status == "dead")` is the only way to choose the event label today.

## 3. Array path vs formula path

- survfit: arrays 0/1 only; formula 0/1, 1/2, logical, expressions (invalid -> NA + warning).
- coxph / survfitCoxph: arrays 0/1; counting-process arrays miscode 1/2 silently.
- survreg: arrays 0/1, 1/2, booleans, interval codes; formula right-censored only.
- glm: matrix [0,1] or two columns; formula adds logical, strings, levels.
- survdiff, clogit, survivalROC, timeROC, cuminc, crr, rmst2: arrays only.
- glmnet accepts strings (second sorted = 1); glm matrix rejects strings.
