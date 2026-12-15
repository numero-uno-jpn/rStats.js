# The demo's Sample datasets tab: the record of the work

The plan: `~/.claude/plans/glowing-kindling-squirrel.md` (the user's approval, 2026-12-15). The demo gets a tab that
lists the 12 datasets of `datasets/` (`datasets/catalog.json`), reads one with `readCsv`, and shows analysis examples on
them that are compared with R through the existing pipeline (`demo/examples.json` -> `scripts/demo-examples.mjs` ->
`demo/examples.R` -> `oracle/demo.R` in Docker -> `demo/r-results.json`; `test/demo.test.ts`). No change to `src/`.
Work on the local branch `dev/datasets-demo` from main 5f5bc45f. All R runs: R 4.6.2 x86_64
(`rstats-oracle-amd64:4.6.2`, through `scripts/oracle.sh`). Clean room: only help pages and R's outputs; no R or GPL
package source was read or printed.

## 1. The mechanism (2026-12-15)

- `demo/datasetSource.js` (new, no DOM): the published URL of the datasets
  (`https://numero-uno-jpn.github.io/rStats.js/datasets/`), the read options by catalog id (only Bank Marketing:
  `naStrings: ["NA", "NaN"]`, R's `na.strings = c("NA", "NaN")`, both written from the one table), the load lines
  (`const d = readCsv(await (await fetch(URL)).text()).data;` and `d <- read.csv(URL)`), `loadDataset` (catalog and
  file fetched once, from the demo's own site) and `resolveFetches` (the [Run] button: the texts of the load line
  fetched first and given to the code as variables, since the code runs as a script without await).
- An example may have `data` (a catalog id). Its `js` is evaluated with `d` (the columns) in scope: `makeRunner`'s run
  takes extra variables. The worker holds these examples until a tab wants them (the Sample datasets tab, or Compare
  with the filter on all tabs or on Sample datasets): no dataset is fetched when the page opens.
- `scripts/demo-examples.mjs`: such an example's R function starts with `d <- read.csv(URL...)`.
  `scripts/demo-display.mjs`: its shown code starts with the JS load line, and its entry has `r` (R's code with the
  read line), which the card's comparison panel shows.
- `oracle/demo.R`: a `read.csv` in the global environment maps the published prefix to `/datasets/` and caches each
  file (the examples of a dataset read it once); `scripts/oracle.sh` mounts `datasets/` read-only (`--network none`
  kept).
- `test/demo.test.ts`: reads the CSV from disk with `readCsv` and the same options for `d`; the shown code's fetch is
  replaced by the file's text, so the shown code itself is checked bit for bit, as before.

## 2. The tab (2026-12-15)

- `demo/datasets.js` (new): the catalog is fetched when the tab is first shown (`show()`, called by `app.js` on
  selecting a tab). One card per dataset: name, rows × columns, real / synthetic, the license link, the description,
  the credit of its NOTICE.md (CC BY's attribution; the citation for Penguins; "made for rStats.js" for the synthetic
  ones), the caution of docs/datasets.md, links to the CSV, metadata.json and NOTICE.md, and [Read]. Reading shows the
  columns (name, type, NA count), the first 20 rows, and the code (JS load line, R `read.csv` + `str(d)`). The examples
  are shown grouped by dataset (`exampleSection(ctx, tab, { group, groupTitle })`, new option).
- i18n: `tab.datasets` and 48 `datasets.*` keys in English and Japanese. CSS: `.dataset-grid`, `.dataset-card` and
  the example groups.
- After the first screenshots: the cards of the examples named `readCsv(…)` (the first call of the shown code, the load
  line); now the first call after it. The empty code blocks before a dataset is read are hidden. The license link no
  longer breaks between "CC0" and "1.0".

## 3. The examples (2026-12-15)

Drafted 28 examples in JS first (a scratch harness against `dist/`, outside the repository) to find the fields of the
results; then R once in Docker (`DEMO_ONLY=missing`, 28 computed, about 33 s; no R errors). The R snippets passed
`scripts/r-experiment-check.mjs` (checked as a scratch file of `local(...)` calls) before the run.

Changes while drafting (before R ran):
- Penguins: Tukey's lwr / upr left out (they come from R's `qtukey`, about 4 digits, D0005); of the adjusted p only
  Chinstrap–Adelie (0.88), the other two are 1e-56 and 1e-76, where R's `ptukey` upper tail is not reliable (D0005).
- Metro: the holiday column marks only the 00:00 row of a holiday (61 rows, all at hour 00), so `holiday` would be
  confounded with the hour; the regression uses the weekend (from the date, UTC) instead. The repeated times are
  consecutive (40 575 unique = 40 575 kept by "differs from the previous row"), so the JS filter equals R's
  `!duplicated()`.
- Numerical stress: `near_constant` is the same value 1e+12 in all 256 rows (the generator's perturbation does not
  survive the CSV's precision; metadata says "near_constant_base"), so its variance is exactly 0 in both: dropped from
  the example. This is a property of the dataset file, not of the library; reported to the user.
  `cor(x, x_almost_duplicate)` is 1 to the last digit: dropped too. The example keeps mean / sd / variance of the
  1e-150 and 1e+150 columns, their covariance (5482.67) and correlation.

R's comparison (largest relative error per example): 25 of 28 within 1e-12 at once (most 1e-16 to 1e-13). The three
others:
- `ds-wine-polr` 1.2e-9: coefficients and cut-points; the deviance agrees to 2e-15 (R's 3e-11 lower, at the level of
  the sum's rounding). R's `optim` (BFGS, reltol 1e-14) stops when the deviance changes by less than 1.4e-10, and near
  the optimum the deviance changes with the square of the parameters' error: both are converged iterations. tol 1e-8
  (the repository's limit for a tolerance without a tolNote); the reason in the title.
- `ds-student-lm` 6.8e-12, only the intercept's p-value (1.1e-141): t ≈ 33 with 645 df, where
  d log p / d log t ≈ −(df + 1) t² / (df + t²) ≈ −406, and the intercept's standard error differs by 1.6e-14 (the
  last digits of the QR): 406 × 1.6e-14 = 6.5e-12, as observed. The other 13 values within 1.6e-14. tol 1e-11, the
  reason in the title.
- `ds-longitudinal-lmer` 1.9e-5 (the random-effect correlation; fixed effects 4e-8 to 2.4e-7, variance components
  up to 1.9e-5): lme4 stops its optimiser near the optimum; rStats.js's REML criterion 1985.8515011504 is lower than
  lme4's 1985.8515011533 (by 2.9e-9). tol 1e-4 with the tolNote of the existing lmer examples.

No example was dropped for a disagreement with R; no suspected library bug.

The 28: penguins-anova (aov, aovSummary, TukeyHSD), penguins-simpson (lm × 2), penguins-welch (tTest formula),
iris-manova (manova, manovaSummary), iris-lda (lda formula, ldaPredict), iris-prcomp (prcomp scale), wine-welch
(tTest), wine-lm (lm), wine-polr (polr), student-lm (lm), student-aov2 (aov, aovSummary), bank-chisq (chisqTest of
two factors with NA), bank-glm (glm binomial, glmSummary), bank-roc (glm, roc, ciAuc), metro-acf (acf), metro-lm (lm
with a 24-level factor), cancer-glm-roc (glm, glmSummary, roc, ciAuc), cancer-prcomp (prcomp), survival-logrank
(survdiff), survival-km (survfit formula, its table), survival-cox (coxph formula), longitudinal-lmer (lmer),
meta-rma (rma REML and FE, predictRma), meta-mh (rmaMh), stress-rank (lm with an aliased coefficient), stress-scale
(mean, sd, variance, cov, cor), air-lm (lm: 2.0, 0.035, 0.012), air-stl (stl, periodic, frequency 24).

## 4. Tests (2026-12-15)

- `test/demo.test.ts`: a test that each dataset example names a catalog dataset, is on the datasets tab, and that its
  shown JS and R start with the load line (Bank with its NA strings). 528 of 528 pass with `test/demoCodeFormat.test.ts`.
- `test/browser/demo.mjs`: `testDatasets` (12 cards with CSV / NOTICE / license links and the six UCI credits;
  Penguins 344 × 8 with 20 rows shown and NA counts sex 11, bill_length_mm 2; the code with the published URL; the file
  fetched from the demo's own site; Bank's job with 288 NA and R's `na.strings`; 12 groups; all 28 examples "pass"; an
  example's [Run] from its load line gives its htest; R's code in the comparison reads the file; Japanese and back);
  the main run checks that no `/datasets/` URL is requested in the first 2 s after ready. The responsiveness check
  leaves the held examples out (they stay pending until a tab wants them). 360 px and screenshots include the tab.
- First browser run: two checks failed because the shown code is laid out by Prettier (the load line on several lines,
  a comma after the URL): the checks now compare without white space, and `FETCH_TEXT` accepts the comma (the [Run]
  of an example card had failed to replace the fetch for the same reason).
- `npm run test:browser` (build, run.mjs 16 / 16, demo.mjs 1613 / 1613).

## Afterwards: near_constant regenerated (2026-12-15, the user's request)

The generator now writes `near_constant` as 1e12 + 0, 0.5, ..., 3 ((row_id - 1) mod 7 times 0.5): steps exact in
binary64 (spacing 2^-13 near 1e12) and written exactly by repr, so the column is no longer constant. The other columns
and the other synthetic datasets are unchanged (checked by diffing the CSV without column 5). rStats.js's `variance`
gives 1.0018229166666666, equal to the exact rational value. The metadata's descriptions of tiny_scale and huge_scale
were wrong (3.125e-152 to 8e-150, 3.125e147 to 8e149) and now give the real ranges (1e-150 to 2.56e-148, 1e150 to
2.56e152). No demo example used near_constant, so r-results.json is unchanged; test/demo.test.ts passes (526).
