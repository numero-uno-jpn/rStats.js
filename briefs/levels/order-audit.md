# Audit: category order and reference level (3+ levels, and the order of 2 levels), 2026-12-16, main 59c30f05, read only

(The full report of the audit agent is kept in the main session's context; this is the summary for the work.)

## Existing order/reference options
- `levels: Record<string,string[]>` (factor(x, levels=)) via modelFrame in lm, aov (formula), glm, glmNb, glmer, lmer, rq, multinom,
  polr, clm, clmm, lda (formula), modelMatrix: unlisted values become missing (row dropped; naAction "fail" errors); duplicates are a
  RangeError; empty listed levels behave differently by function (dropped silently / kept as a 0 column / warning / error).
  Numbers matched by their printed text (15 digits), booleans "TRUE"/"FALSE"; levels on a numeric column make it a factor.
- factor(x, levels = c(...)) in formulas (design formulas, test formulas, survival formulas); not in naiveBayes.
- jonckheereTest `levels` (unlisted: RangeError), lda `groupLevels`, naiveBayes `levels` (unlisted ignored), loglm / balTab / btm
  `levels` (unlisted: RangeError), xtabs `levels` (unlisted: missing), multiclassRoc `levels`, btm `refcat`, netmeta
  `referenceGroup`, contrast `ref`/`reverse`/`exclude`/`include`, lblTest `rowScores`/`colScores`, propTrendTest `score`, asFactor
  `levels`, cuminc `cencode`, crr `failcode`/`cencode`, `contrasts` (no base=).

## Inputs with no order control (selection)
- many-to-one tests (dunnettTest, kwManyOneDunnTest, manyOneUTest, kwManyOneConoverTest, glhtDunnett, frdManyOneNemenyiTest): control =
  1st sorted label, no option (glhtDunnett's TSDoc says otherwise).
- all-pairs tests (pairwiseTTest/WilcoxTest, TukeyHSD, kwAllPairs*, dunnTest, tukeyTest, gamesHowell, dscf, scheffeTest, tamhaneT2):
  pair direction from sorted labels.
- williamsTest/shirleyWilliamsTest (control = 1st sorted; string doses CP "0","10","5"), free1way, aov(x, g), pageTest (x,g,b),
  survdiff/survfit arrays `group` (U16 sort; 2 and "2" not merged), cuminc groups/causes, chisqTest(x, y), mcnemarTest(x, y) (each
  sorted then paired by position), kappa2, tapply/split/aggregate, qccGroups, mjca, glmnet multinomial, naiveBayes classes,
  two-sample formula tests (`y ~ g`: 1st sorted level is x; only factor() in the formula changes it).

## Candidate defects (to verify against R)
1. lda `groupLevels` leaving out an observed class: those rows are left out of the class means but counted in n (wrong fit, no warning).
2. naiveBayes and glmnet multinomial sort numeric classes as strings (1, 10, 2).
3. qccGroups reorders sample IDs (S1, S10, S2), changing the run rules.
4. rmaMv AR/HAR uses the sorted position of string inner levels as time.
5. (feature) the control group cannot be chosen in the PMCMR-style many-to-one tests.
6. contrast silently ignores `ref` for trt.vs.ctrl1 / trt.vs.ctrlk.
7. jonckheereTest accepts an empty listed level silently.
Also: string sorts that are not CP in survival.ts, survivalFormula.ts:28, coxme, qccTools, netmeta, btm, mjca; numbers sorted as
strings in naiveBayes, glmnet, loglm, kappa2 (kappa2 on purpose, as irr).
