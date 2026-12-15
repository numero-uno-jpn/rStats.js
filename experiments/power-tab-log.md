# power-tab: the demo's Sample size and power tab

The log of the work on the demo's "Sample size and power" tab (id `power`; the plan of 2026-12-15): a form for each row
of the table of the analysis guide's chapter 15, section 7, the examples of the sample sizes and powers gathered on the
tab, and the R check of every form's R code. In time order, failed attempts included. Branch dev/power-tab from main
5363b4fb (local only). No change to src/.

## 1. The mechanism (2026-12-15)

- demo/areas.js: `AREAS.power` (entries `@numero-uno-jpn/rstats`, the guide's chapter 15 as an extra link) and the table
  of the menus of EZR and ReactiveStat (`POWER_MENUS` of demo/powerForms.js) in the tab's intro card.
- demo/app.js: the tab after "tests", `NEEDS.power = "powerTTest"`; `ctx.crossTab` replaces `ctx.smoothingNames`:
  { smoothing: the smoothing area's own names, power: `POWER_NAMES` of the loaded build }.
- demo/examples.js: `inTab` generalized from the smoothing tab to any tab of `ctx.crossTab`; "power" added to `TABS`
  (the Compare tab's filter).
- demo/areaForms.js: the engine gained three optional parts for these forms: a spec's `title` (the list shows
  forms.<id>.title instead of the id), an input's `when(d)` (shown only for some choices of the selects, such as the
  inputs of "solve for power"; a hidden input is not read) and a select's `optionI18n` (translated options).
- demo/examples.json: the `tab` of the nine examples became "power" (power-stats, power-pwr, pwr-proportions,
  pwr-anova-f2-r, mcnemar-exact-power, survival-sample-size-and-power, trialsize-comparison-trials,
  webpower-rmanova-correlation, trial-designs-power). `scripts/demo-examples.mjs --check` and
  `scripts/demo-display.mjs --check` pass unchanged (neither depends on the tab).
- `POWER_NAMES` is every sample size and power function: the 54 of the plan (stats 3, pwr 14 with its effect sizes,
  TrialSize 13, WebPower 2, epiR 8, clinfun 2, powerSurvEpi 9, exact2x2 and its search 2, the selection design) and
  gsdesign's 3, powerRocTest and powerFree1wayTest. So the tab also shows, besides the two named in the plan
  (roc-partial-var-power, free1way-power-133), five examples of the tests tab that the plan's list of moved examples
  did not name: pwr-chisq, trial-design-sample-sizes, gsdesign, selection-design and simon-two-stage-design. They stay
  on the tests tab (reported to the owner: move them too, or keep them as they are).
- A first try named two forms `survival` and `survivalNI`: forms.survival.title is already the title of the survival
  tab's forms. Renamed to `survCurves` and `survNI`.

## 2. Forms 1 to 5 (phase2, propCI, oneProp, twoProps, propNI)

- The forms take their R calls from the guide's R column and from the R of the examples (epiR's functions with every
  argument written out, as the examples do). TrialSize's beta is written `1 - power` in both languages, so that the
  R and the JS code compute the same double.
- At the defaults the guide's numbers are shown: Simon's minimax r1 4, n1 18, r 10, n 33 and optimal n1 13, n 43, EN
  20.58; power.prop.test 72.39, pwr.2p.test 70.85, TwoSampleProportion.Equality 69.66; TwoSampleProportion.NIS 157.66.
  epiSssimpleestb(0.15, 0.2) is 545 (TSDoc's example) and pwrPTest's default is the pwr-proportions example (38.33).
- The TrialSize functions return a bare number and report their warnings (the null side, D1451) only to the warning
  handler: the forms collect them with setWarningHandler around run() and show them above the table.
- twoProps in "solve for power" shows power.prop.test only for equal groups (it has one n).

## 3. Forms 6 to 10 (selection, meanCI, twoMeans, meanNI, paired)

- selection: R has no function; its R code is the sum over every outcome of oracle/guide15.R (as the selection-design
  example), with the search for the smallest n. At the defaults 44 and 0.9028 (the guide).
- meanCI: epiSssimpleestc(200, 30, 10, { N: 278, error: "absolute" }) = 31 (TSDoc's example) at the defaults.
- twoMeans: power.t.test 63.77 and TwoSampleMean.Equality 62.79 at the defaults, 0.6969 for n = 50 per group (the
  guide); pwr.t.test (equal groups) next to them; for the power, pwr.t2n.test with unequal groups.
- meanNI: TwoSampleMean.NIS 137.39 and .Equivalence 190.31 at the defaults (the guide).
- paired: power.t.test(type = "paired") and pwr.t.test(type = "paired"); pwr's one-sided test is "greater".
- A first version named a variable `t` in the R code (it hides R's t()); renamed `ttest`.

## 4. Forms 11 to 15 (survCurves, survNI, mcnemar, correlation, anova)

- survCurves: two input groups, for TrialSize's exponential survival (hazards, accrual, gamma) and for Freedman's
  method (pE, pC, RR), since the two families take different quantities; "solve for power" has Freedman's powerCT only
  (TrialSize gives sizes). At the defaults TwoSampleSurvival.Equality 40.23 (gamma 0) and powerCT 0.6205 (the guide).
- gamma = 0 (uniform entry): TrialSize gives NaN (D1450). The R code then passes gamma = 1e-6 with a comment, as R's
  help does with a small gamma; rStats.js's limit is 2.6e-9 (relative) from R's value there (TSDoc: 40.229260007 at
  0 and 40.229258954 at 1e-5, linear in gamma), within the default tolerance.
- survNI: a select of the hypothesis (non-inferiority, the default; equivalence; equality) runs the Cox function and
  the exponential-survival function of that hypothesis. Defaults: Cox.NIS(0.05, 0.2, log 1, 0.5, 0.8, -0.2) = 772.82;
  equality with HR 2 gives Cox.Equality's 81.68 (the guide).
- mcnemar: McNemar.Test 58.63 at the defaults (the guide); exact2x2 has no sample size function, so the R code
  searches n = 1, 2, ... with powerPaired2x2 (as the trial-designs-power example), as ssizePaired2x2 does.
- correlation: wp.correlation 83.95 and pwr.r.test 84.07, power 0.5729 at n = 50 (the guide); the regression's F test
  (W) has its own u and f2, since a correlation and a regression of several predictors are different designs.
- anova: power.anova.test with the variances and pwr.anova.test with f = sqrt((k − 1)/k · between/within), the same
  noncentrality, so both give the same n (11.93 for the power-stats example's 4 groups, 1 and 3) up to their root
  finders; wp.rmanova 205.02 at the defaults (the guide).
- Variables named `aov` and `rm` would hide R's functions: `oneway` and `rmanova`.

## 5. The R check (scripts/demo-power-forms.mjs, oracle/demopower.R, test/demoPowerForms.test.ts)

- Each form's `check` has inputs (overrides of the defaults: both "solve for" choices where there are two, the other
  hypotheses of survNI, other alternatives, unequal groups, other levels), `js(result, d)` and `r(d)`. The generator
  writes, for each of the 53 cases, the R code the form shows and the check's expression literally into
  oracle/demopower.R (no parse or eval in R); `node scripts/r-experiment-check.mjs oracle/demopower.R` passed before
  the run. The fixture keeps each case's program, so that the test sees a fixture older than the forms.
- Run: `sh scripts/oracle.sh demopower` (rstats-oracle-amd64:4.6.2, `--network none`), about 8 minutes under
  emulation; every case ran in R (no error), R 4.6.2 x86_64.
- First comparison at 1e-8: 51 of 56 tests passed. The 5 failures were two known differences:
  - meanCI/1 (no N): epiSssimpleestc's unrounded size 59.714069 against R's 59.713719 (5.9e-6). D1077: without N,
    epiR takes N = 1e7, rStats.js the infinite population (about n / 1e7 off); the rounded sizes agree (60). Tolerance
    1e-5 for the unrounded size of a case without N only.
  - mcnemar (all 4 cases): powerPaired2x2's power 2.7e-7 to 5.2e-7 (absolute) from R's; npairs and McNemar.Test
    agree. D0663: exact2x2 leaves out tails up to errbound (1e-6) and rStats.js is within errbound of it. Tolerance
    1e-6 absolute (the errbound) for the exact power only.
- The errors of every other number (relative): TrialSize, epiR, pwr's closed forms, clinfun and the selection design
  below 8e-15; power.t.test and pwr.t.test (root finders) up to 1.6e-12; gamma = 0 in TrialSize's survival 2.6e-9
  (R at gamma = 1e-6, D1450); WebPower's solved n up to 2.1e-8 (wp.rmanova, anova/2) and pwr's anova n 5.7e-10.
  WebPower's n get D1453's tolerance (uniroot's, absolute 1.3e-4), written once as `{ abs: 1.3e-4 }`; the first
  version used 1e-4 relative, changed to the absolute tolerance the difference is about. All 56 tests pass.
- No form disagrees with R beyond a known difference: no suspected library bug.

## 6. The browser test and the screenshots

- test/browser/demo.mjs: testPower (the menu table's 17 rows, the 15 forms in order, the guide's numbers at the
  defaults and, solving for power, 0.6969, 0.6205 and 0.5729; every choice of "solve for" and of survNI's hypothesis
  without an error; the target power hidden when solving for power; the twoMeans JS code in the [Run] modal; a bad
  number shown and cleared; the 9 examples and the cross-tab ones; the moved examples gone from the tests and
  survival tabs; Japanese). "power" was added to the 360 px and the screenshot tab lists.
- First run: 16 failures. The view's textContent runs the table cells together ("35110.0343574"), so the guide's
  numbers were not found: the test reads the cells apart. The other selects can meet inputs with no answer, as in R:
  oneProp and correlation with an alternative against the direction of the effect (pwr's "f() values at end points not
  of opposite sign"; wpCorrelation: no n reaches the power), wp.rmanova's between or interaction effect with one group
  (D1452). The test asks those choices for a result or a shown message (never an uncaught error), and the choices of
  "solve for" and of the hypothesis for a result. The selection form has no `power` input (its target is the
  probability): the hidden-input check is for forms with one.
- Full `npm run test:browser`: 16 / 16 and 16 / 16 (run.mjs), demo 1796 / 1796.
- Screenshots (English light, Japanese dark, 390 px; /tmp only, not committed): no page errors and no sideways scroll.
  Two fixes from them: the menu table was right-aligned in the monospace font of the number tables (a class
  `power-menus`: left, the text font, wrapping), and inputs hidden by `when` left holes in the two-column rows; the
  engine now lays out only the inputs shown, again only when the set shown changes (a select), not while typing.
  The form, area and language parts of the browser test passed again after the change (355 / 355).
