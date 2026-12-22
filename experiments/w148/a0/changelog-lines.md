# A0 (Claude): CHANGELOG lines

## Added
- `report` takes the summary of a fit with `Error()` strata (`aovSummary`): the F tests of every stratum, each term named with its stratum ("For time in the id:time stratum, F(2, 8) = ..."), and an effect-size table of the same fit matched by its rows' strata (`groups`), so a term in two strata gets its own effect in each (RB2 of 1.47.0's review). The phrase in the eight locales.

## Changed
- `lmer` warns "REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, so they, sigma and the fixed effects are not uniquely determined" when n − p = 1 under REML (D1551; lme4 warns "Hessian is numerically singular" on such fits).

## Fixed
- `nsdiffs` warns as forecast when its test fails ("The chosen seasonal unit root test encountered an error when testing for the first difference. ... 0 seasonal differences will be used. ..."): a series too short for the test, an internal missing value for "ocsb", fewer than two periods for "seas". It had been silent since 1.20.0's log 107.
- The TSDoc of `naOmit` and `aggregate` had duplicate `@param` tags (from ChatGPT c1 of 1.47.0, archive/chatgpt-w147-c1).

## Demo
- The demo falls back to the previous release when the files of its release do not load within 30 s (as when jsDelivr did not answer for four chunks of 1.42.0), and says so on the status line.

## Repository
- `scripts/api-ja-extract.mjs`: a key that moves to another category keeps its translation, the file of a category that no longer exists is removed, and the script stops when a key is in two files (1.47.0's Pages build of the Japanese API stopped on other.json's leftovers).

## Warnings (to catalogue in P9: 8 languages, when, contracts)
- models.lmer: "REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, so they, sigma and the fixed effects are not uniquely determined" (src/models/lmer.ts; when: lmer under REML with n − p = 1 and at least one random-effect parameter)
- timeseries.nsdiffs: "The chosen seasonal unit root test encountered an error when testing for the {nth} difference.\nFrom {function}(): {message}\n{D} seasonal differences will be used. Consider using a different unit root test." (src/timeseries/stl.ts; when: nsdiffs' test fails: a short series, an internal missing value for "ocsb", fewer than two periods for "seas"). Inner messages of rStats.js's own: "{n} values are too few for the test with up to 3 lags (more than m + 5 = {limit} are needed)".
