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
