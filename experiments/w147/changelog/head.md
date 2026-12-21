## 1.47.0 - Unreleased

The release that finishes, for now, what was known to be left undone (the plan briefs/w147/completion-plan.ja.md and
its triage): warnings in eight languages and result sentences (`report`); the faults and differences of numbers that
the comparisons with R had left open; the UNRESOLVED differences of the randomized comparisons, each fixed, recorded
with its reason in the differences database, or narrowed; every option and option value of the comparisons' list
compared with R (a new area, `gaps`); and the descriptions of the specification rStats-CS. An independent review of the
change (claude-haiku-5.5) found six faults, fixed before the release (experiments/review147-haiku-summary.md). The log
is experiments/w147-log.md with one log per part under experiments/w147/.

### Added

- `report(result, options)` creates APA-style result sentences for hypothesis tests, ANOVA, linear/GLM coefficients, meta-analysis, log-rank tests and Cox models. It supports eight locales, text/Markdown, explicit effect-size results, and explicit common/random pooling for meta-analysis.
- `format()`, `toBlocks()` and `print()` accept `exponentiate: "auto" | "always" | "never"` for meta-analysis effect estimates and confidence limits. The deprecated `backtransf` option remains an alias; specifying both is an error.
- **Warning translation at the display boundary.** `translateWarning()` translates exact catalogued warning messages in the eight built-in locales; `format()`, `print()` and `toBlocks()` translate only warning lists. Unknown messages and all source result/handler warnings remain unchanged. The catalogue also holds the warnings that a run of the whole test suite emitted without a translation (227 shapes, `npm run warning:audit`).

### Changed

- `glmSummary` retains the fitted family, null and residual deviances, their degrees of freedom, AIC and iteration count; `format()` prints these fit statistics after the coefficient table, with quasi-family AIC shown as `NA`.
- `format()` displays `timepoints()` results as separate estimate and variance tables, preserving the numeric result and rendering its NaN cells as `NA` only in the display.
- `metainf()` and `metacum()` results retain the actual usable-study count for each step; `format()` uses it in cumulative labels and prints heterogeneity fields as `.` when fewer than two studies are usable.
- `CoxphResult` retains the confidence level used to calculate its exponentiated coefficient intervals so `report()` does not assume 95%.
- The texts of `format` in its six other languages were reviewed (wording and terms); the Chinese uses half-width parentheses and colons, and its alternative hypothesis joins a Chinese name without spaces (真实的 rho 不等于 0), as the Japanese.
@@W1NUM2_META@@
@@NLS_GEE@@
- `glmnet` (multinomial): the intercepts sum to 0, as R's (an unpenalised constant; the probabilities are unchanged).
@@LM_SPEED@@

### Fixed

- **`forecastFromArima` accepts stats `arima` fits directly.** The forecast-only Box-Cox fields are normalised to no transformation for stats fits, and `forecast()` uses the same path; this prevents an omitted `lambda` from being treated as a transformation and producing `NaN`. Its input check lets sigma2 overflow to Infinity and the state follow the series' scale (a series near 2^1000).
- `dnbinom` with `mu`: a size so large that size + x loses x is the Poisson's to O(1/size) (`dnbinom(1e100, 1e300, { mu: 1e100, log: true })` was -3.6e34; now -116.048, where R gives +5e-101).
- `qccGroups` with every sample label missing is an error, as R's (it gave an empty result); `ranktest`'s `reported()` is given the fit it received, not the inner rank correlation.
- `dataUsage`: the rows of the survival formulas' `Surv` event, `strata()`, `cluster()` and `frailty()` whose value is not among the levels given are `notInLevels` (they were `missing`); `survfit`'s formula form records the rows left out for a group or a missing id with their variable.
- `rlm` with a column above about 1.27e308 in magnitude: the power of 2 that scales the columns for the covariance (and, from this release, the fit and its stopping criterion) is at most 2^1023 (it was 2^1024 = Infinity, so that the column became 0 and the fit "singular").
@@REST@@

### Differences from R and the comparisons

- New entries D1495 to D1554 in differences/ (docs/differences-from-r.md): R's own faults that the comparisons found (rStats.js computes the right values), deliberate differences, and the differences left unexplained, each with its experiments.
@@DIFFS@@
- D1547: the far-tail p-value of Grubbs' test type 10 is R's cancellation (issue #551); D0616 corrected (`glm` takes formulas since 1.15.0).

### Repository (not in the npm package)

@@REPO@@
- rStats-CS: every result field has a description (the fields documented as `/** @internal text */` now put the text before `@internal`); a default stated for some cases only ("default X for A, else Y", "Default 1 with robust, otherwise 2") or followed by more of an expression ("Default 2^-39", "default 1/2") is no default (20 options read wrongly before, among them the meta functions' `methodTauCi`, `stl`'s `inner` and `outer`, `coxph`'s `control.tolerChol` and `escalc`'s `add`; found by rstats-ui's round trip); the judgement fields of 188 contracts and the `when` of the 401 catalogued warnings filled by `llm-fill` and `scripts/rstats-cs/fill-warning-when.mjs`.
- The documents (README in English and Japanese, llms.txt, the analysis guide's chapter 12 on warnings in other languages, `report` and `exponentiate`), the glossary and the Japanese API reviewed and brought up to date.
